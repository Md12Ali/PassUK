'use strict';
const crypto = require('node:crypto'), { promisify } = require('node:util'), express = require('express'), { rateLimit } = require('express-rate-limit');
const cfg = require('./config'), scrypt = promisify(crypto.scrypt), DAY = 864e5;
const sha = s => crypto.createHash('sha256').update(s).digest('hex'), rnd = () => crypto.randomBytes(32).toString('base64url');
const hash = async p => { const salt = crypto.randomBytes(16); return salt.toString('hex') + ':' + (await scrypt(p, salt, 64, { N: 32768, maxmem: 64 << 20 })).toString('hex'); };
const same = async (p, h) => { const [s, k] = h.split(':'); return crypto.timingSafeEqual(await scrypt(p, Buffer.from(s, 'hex'), 64, { N: 32768, maxmem: 64 << 20 }), Buffer.from(k, 'hex')); };
const cookies = q => Object.fromEntries((q.headers.cookie || '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const fail = (res, code, error) => res.status(code).json({ error });
const email = v => { v = typeof v === 'string' ? v.trim().toLowerCase() : ''; return v.length < 255 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? v : null; };
const goodPass = v => typeof v === 'string' && v.length >= 10 && v.length <= 200;

module.exports = function accounts(db, mail) {
  const r = express.Router(), opt = { httpOnly: true, secure: cfg.prod, sameSite: 'lax', path: '/' };
  const slow = rateLimit({ windowMs: 15 * 60e3, limit: 20, standardHeaders: true, legacyHeaders: false, message: { error: 'slow' } });
  // Limits guessing at one account from many addresses: 15 tries in 15 minutes for each email address, per route.
  const byEmail = rateLimit({ windowMs: 15 * 60e3, limit: 15, standardHeaders: true, legacyHeaders: false, message: { error: 'slow' }, skip: req => !email(req.body?.email), keyGenerator: req => req.path + ':' + email(req.body?.email) });
  let dummy; hash(rnd()).then(h => dummy = h);
  const has = u => cfg.freeAccess.includes(u.email) || !!u.access_until && new Date(u.access_until) > new Date();
  const show = u => ({ email: u.email, access: has(u), until: u.access_until });

  async function user(req) {
    const t = cookies(req).pu_s; if (!t || !db) return null;
    return (await db.query('select u.* from sessions s join users u on u.id = s.user_id where s.token = $1 and s.expires_at > now()', [sha(t)])).rows[0] || null;
  }
  const need = async (req, res, next) => { req.user = await user(req); req.user ? next() : fail(res, 401, 'signin'); };
  const paid = (req, res, next) => has(req.user) ? next() : fail(res, 402, 'pass');

  // One signed-in device for each account: opening a session closes every other one.
  async function open(req, res, u, c) {
    const device = cookies(req).pu_d || rnd(), token = rnd();
    await c.query('delete from sessions where user_id = $1', [u.id]);
    await c.query('insert into sessions (token, user_id, device, expires_at) values ($1, $2, $3, $4)', [sha(token), u.id, sha(device), new Date(Date.now() + 90 * DAY)]);
    res.cookie('pu_s', token, { ...opt, maxAge: 90 * DAY }); res.cookie('pu_d', device, { ...opt, maxAge: 365 * DAY });
  }
  async function code(u, purpose, subject) {
    const n = String(crypto.randomInt(1e6)).padStart(6, '0');
    await db.query('insert into codes (user_id, purpose, code, expires_at) values ($1, $2, $3, $4) on conflict (user_id, purpose) do update set code = $3, expires_at = $4, tries = case when codes.expires_at < now() then 0 else codes.tries end', [u.id, purpose, sha(u.id + n), new Date(Date.now() + 15 * 60e3)]); // asking again does not give a fresh set of guesses
    await mail.send(u.email, subject, `Your PassUK code is ${n}\n\nIt works for 15 minutes. If you did not ask for it, you can ignore this email.`);
  }
  async function check(u, purpose, n) {
    const row = (await db.query('update codes set tries = tries + 1 where user_id = $1 and purpose = $2 and expires_at > now() and tries < 5 returning code', [u.id, purpose])).rows[0];
    if (!row || row.code !== sha(u.id + String(n || '').trim())) return false;
    await db.query('delete from codes where user_id = $1 and purpose = $2', [u.id, purpose]); return true;
  }

  r.use((req, res, next) => db ? next() : fail(res, 503, 'off'));
  r.get('/me', async (req, res) => { const u = await user(req); res.json({ user: u ? show(u) : null }); });
  r.post('/register', slow, async (req, res) => {
    const e = email(req.body?.email); if (!e) return fail(res, 400, 'email'); if (!goodPass(req.body.password)) return fail(res, 400, 'password');
    const u = (await db.query('insert into users (email, pass) values ($1, $2) on conflict do nothing returning *', [e, await hash(req.body.password)])).rows[0];
    if (!u) return fail(res, 409, 'exists'); await db.tx(c => open(req, res, u, c)); res.status(201).json({ user: show(u) });
  });
  r.post('/login', slow, byEmail, async (req, res) => {
    const e = email(req.body?.email), p = typeof req.body?.password === 'string' ? req.body.password.slice(0, 200) : '';
    const u = e && (await db.query('select * from users where email = $1', [e])).rows[0], ok = await same(p, u?.pass || dummy || await hash('x'));
    if (!u || !ok) return fail(res, 401, 'wrong');
    const now = (await db.query('select device from sessions where user_id = $1 and expires_at > now()', [u.id])).rows[0], mine = cookies(req).pu_d, other = now && (!mine || now.device !== sha(mine));
    if (other) {
      if ((await db.query("select count(*)::int n from moves where user_id = $1 and at > now() - interval '30 days'", [u.id])).rows[0].n >= cfg.maxMoves) return fail(res, 429, 'moves');
      if (mail.on()) { if (!req.body.code) { await code(u, 'move', 'Move PassUK to a new device'); return res.status(202).json({ code: true }); } if (!await check(u, 'move', req.body.code)) return fail(res, 401, 'code'); }
    }
    await db.tx(async c => { if (other) await c.query('insert into moves (user_id) values ($1)', [u.id]); await open(req, res, u, c); }); res.json({ user: show(u) });
  });
  r.post('/logout', async (req, res) => { const t = cookies(req).pu_s; if (t) await db.query('delete from sessions where token = $1', [sha(t)]); res.clearCookie('pu_s', opt); res.json({ user: null }); });
  r.post('/forgot', slow, byEmail, async (req, res) => { if (!mail.on()) return fail(res, 503, 'nomail'); const e = email(req.body?.email), u = e && (await db.query('select * from users where email = $1', [e])).rows[0]; if (u) await code(u, 'reset', 'Reset your PassUK password'); res.json({ code: true }); });
  r.post('/reset', slow, byEmail, async (req, res) => {
    const e = email(req.body?.email); if (!goodPass(req.body?.password)) return fail(res, 400, 'password'); const u = e && (await db.query('select * from users where email = $1', [e])).rows[0];
    if (!u || !await check(u, 'reset', req.body.code)) return fail(res, 401, 'code'); await db.query('update users set pass = $2 where id = $1', [u.id, await hash(req.body.password)]); await db.tx(c => open(req, res, u, c)); res.json({ user: show(u) });
  });
  r.get('/progress', need, async (req, res) => res.json((await db.query('select data from progress where user_id = $1', [req.user.id])).rows[0]?.data || {}));
  r.put('/progress', need, async (req, res) => {
    const d = {}; for (const [k, v] of Object.entries(req.body || {}).slice(0, 6000)) if (/^[A-Za-z]\d{1,4}$/.test(k) && (v === 0 || v === 1)) d[k] = v;
    await db.query('insert into progress (user_id, data) values ($1, $2) on conflict (user_id) do update set data = $2, updated_at = now()', [req.user.id, d]); res.json({ ok: true });
  });
  r.get('/export', need, async (req, res) => { const id = req.user.id, q = async s => (await db.query(s, [id])).rows; res.attachment('passuk-my-data.json').json({ account: { ...show(req.user), created: req.user.created_at }, progress: (await q('select data from progress where user_id = $1'))[0]?.data || {}, payments: await q('select pence, days, consent_at, paid_at, refunded_at from payments where user_id = $1') }); });
  r.delete('/account', slow, need, async (req, res) => { if (!await same(String(req.body?.password || ''), req.user.pass)) return fail(res, 401, 'wrong'); await db.query('delete from users where id = $1', [req.user.id]); res.clearCookie('pu_s', opt); res.json({ user: null }); });
  return { router: r, need, paid, has };
};
