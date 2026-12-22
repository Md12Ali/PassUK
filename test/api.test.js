'use strict';
// Runs against a real temporary Postgres and signed Stripe events. No outside service is called.
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), crypto = require('node:crypto');
Object.assign(process.env, { STRIPE_WEBHOOK_SECRET: 'whsec_test', BUSINESS_NAME: 'Test Ltd', BUSINESS_ADDRESS: '1 Test St', CONTACT_EMAIL: 'a@test.example', FREE_ACCESS_EMAILS: 'free@test.example', SITE_URL: 'https://passuk.test' });
let db, srv, base, sent = [], mailOn = false; const Stripe = require('stripe'), stripe = new Stripe('sk_test_x');
const bank = { q: { theory: [['T1', 'x', 0, 'secret?', ['a', 'b', 'c'], 'w']], life: [], eng: [] }, tr: {}, speaking: [] }, mail = { on: () => mailOn, send: async (to, s, t) => sent.push(t) };
let n = 0; stripe.checkout.sessions.create = async o => { assert.equal(o.mode, 'payment'); return { id: 'cs_' + ++n, url: 'https://checkout.stripe.test/' + n }; };
class Phone { jar = {}; async go(m, p, b, h = {}) { const r = await fetch(base + p, { method: m, redirect: 'manual', headers: { ...(b ? { 'content-type': 'application/json' } : {}), cookie: Object.entries(this.jar).map(x => x.join('=')).join('; '), ...h }, body: b && JSON.stringify(b) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); v ? this.jar[k] = v : delete this.jar[k]; } const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; } return { s: r.status, d, h: r.headers }; } }
const hook = async ev => { const body = JSON.stringify({ id: 'evt', object: 'event', ...ev }); return (await fetch(base + '/api/stripe/webhook', { method: 'POST', headers: { 'content-type': 'application/json', 'stripe-signature': stripe.webhooks.generateTestHeaderString({ payload: body, secret: 'whsec_test' }) }, body })).status; };
before(async () => {
  const url = process.env.TEST_DATABASE_URL; assert.ok(url, 'Set TEST_DATABASE_URL to an empty Postgres database');
  db = await require('../server/db').connect(url); srv = require('../server/app')({ db, bank, stripe, mail }).listen(0); await new Promise(r => srv.once('listening', r)); base = 'http://127.0.0.1:' + srv.address().port;
});
after(async () => { srv?.close(); await db?.end(); });
const A = { email: 'Amina@test.example', password: 'long enough 1' }; const a = new Phone(), a2 = new Phone();

test('paid questions are closed without an account and without a pass', async () => {
  assert.equal((await a.go('GET', '/api/bank')).s, 401); assert.equal((await a.go('POST', '/api/register', { ...A, password: 'short' })).d.error, 'password');
  const r = await a.go('POST', '/api/register', A); assert.equal(r.s, 201); assert.equal(r.d.user.email, 'amina@test.example'); assert.equal(r.d.user.access, false); assert.match(r.h.getSetCookie()[0], /HttpOnly/);
  assert.equal((await a.go('GET', '/api/bank')).s, 402); assert.equal((await a2.go('POST', '/api/register', A)).d.error, 'exists');
  assert.ok(!JSON.stringify((await db.query('select * from users')).rows).includes(A.password));
});
test('payment opens the pass once, needs consent and a real signature, and a refund closes it', async () => {
  assert.equal((await a.go('POST', '/api/checkout', {})).d.error, 'consent'); assert.match((await a.go('POST', '/api/checkout', { consent: true })).d.url, /^https:/);
  assert.equal((await fetch(base + '/api/stripe/webhook', { method: 'POST', headers: { 'content-type': 'application/json', 'stripe-signature': 't=1,v1=bad' }, body: '{}' })).status, 400);
  await hook({ type: 'checkout.session.completed', data: { object: { id: 'cs_1', payment_status: 'unpaid' } } }); assert.equal((await a.go('GET', '/api/me')).d.user.access, false);
  const ev = { type: 'checkout.session.completed', data: { object: { id: 'cs_1', payment_status: 'paid', payment_intent: 'pi_1' } } }; assert.equal(await hook(ev), 200); await hook(ev);
  const u = (await a.go('GET', '/api/me')).d.user; assert.equal(u.access, true); assert.equal(Math.round((new Date(u.until) - Date.now()) / 864e5), 90); assert.equal((await a.go('GET', '/api/bank')).d.q.theory[0][3], 'secret?');
  await hook({ type: 'charge.refunded', data: { object: { refunded: true, payment_intent: 'pi_1' } } }); assert.equal((await a.go('GET', '/api/bank')).s, 402);
});
test('one device at a time, three moves in 30 days', async () => {
  assert.equal((await a2.go('POST', '/api/login', { ...A, password: 'wrong password' })).d.error, 'wrong');
  assert.equal((await a2.go('POST', '/api/login', A)).s, 200); assert.equal((await a.go('GET', '/api/me')).d.user, null);
  assert.equal((await a2.go('POST', '/api/login', A)).s, 200); // same phone again is not a move
  assert.equal((await a.go('POST', '/api/login', A)).s, 200); assert.equal((await a2.go('POST', '/api/login', A)).s, 200); assert.equal((await a.go('POST', '/api/login', A)).d.error, 'moves');
  await db.query('delete from moves'); mailOn = true; let r = await a.go('POST', '/api/login', A); assert.equal(r.s, 202); assert.ok((await a2.go('GET', '/api/me')).d.user);
  assert.equal((await a.go('POST', '/api/login', { ...A, code: '000000x' })).d.error, 'code'); r = await a.go('POST', '/api/login', { ...A, code: sent.at(-1).match(/\d{6}/)[0] }); assert.equal(r.s, 200);
});
test('progress, password reset, export and delete', async () => {
  await a.go('PUT', '/api/progress', { t1: 1, T1: 0, bad_key: 1, l2: 9 }); assert.deepEqual((await a.go('GET', '/api/progress')).d, { t1: 1, T1: 0 });
  await a.go('POST', '/api/forgot', { email: A.email }); const code = sent.at(-1).match(/\d{6}/)[0]; assert.equal((await a.go('POST', '/api/reset', { email: A.email, code, password: 'another long one' })).s, 200); assert.equal((await a.go('POST', '/api/reset', { email: A.email, code, password: 'another long one' })).d.error, 'code');
  assert.equal((await a.go('GET', '/api/export')).d.payments.length, 1); assert.equal((await a.go('DELETE', '/api/account', { password: 'nope' })).s, 401); assert.equal((await a.go('DELETE', '/api/account', { password: 'another long one' })).s, 200);
  assert.equal((await db.query('select count(*)::int n from users')).rows[0].n, 0); assert.equal((await db.query('select user_id from payments')).rows[0].user_id, null);
});
test('other sites cannot post, and free-access emails work', async () => {
  const p = new Phone(); assert.equal((await p.go('POST', '/api/login', A, { origin: 'https://evil.example' })).s, 403); assert.equal((await p.go('POST', '/api/login', A, { origin: 'not a url' })).s, 403); assert.equal((await p.go('POST', '/api/register', { email: 'free@test.example', password: 'long enough 2' })).d.user.access, true);
});
test('pages, languages and headers', async () => {
  const p = new Phone(); let r = await p.go('GET', '/ur/'); assert.match(r.d, /<html lang="ur" dir="rtl">/); assert.match(r.d, /noindex/); for (const [, src] of r.d.matchAll(/<(?:script[^>]* src|link rel="(?:manifest|apple-touch-icon)" href)="([^"]+)"/g)) { assert.match(src, /^\//, src + ' must be absolute, or it breaks on language pages'); assert.equal((await p.go('GET', src)).s, 200, src); } assert.match(r.d, /hreflang="pl" href="https:\/\/passuk.test\/pl\/"/); assert.match(r.h.get('content-security-policy'), /script-src 'self'/);
  assert.equal((await p.go('GET', '/bn')).h.get('location'), '/bn/'); for (const x of ['/', '/privacy', '/terms', '/refunds', '/app.js', '/world.js', '/pictures.js', '/vendor/three.min.js', '/healthz']) assert.equal((await p.go('GET', x)).s, 200, x);
  assert.match((await p.go('GET', '/privacy')).d, /Test Ltd/); for (const x of ['/nothing', '/server/bank.enc', '/package.json', '/constructor']) assert.equal((await p.go('GET', x)).s, 404, x); assert.match((await p.go('GET', '/robots.txt')).d, /Disallow: \/$/m);
});
test('course pages, guides and contact open in both languages, and every link on them works', async () => {
  const p = new Phone(), all = Object.keys(require('../server/extra').list), links = new Set(); assert.ok(all.length >= 22);
  for (const x of all) { const r = await p.go('GET', x); assert.equal(r.s, 200, x); assert.doesNotMatch(r.d, /undefined|NaN|\[object/, x); for (const [, h] of r.d.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) links.add(h); }
  for (const h of links) assert.equal((await p.go('GET', h)).s, 200, h); for (const x of ['/sw.js', '/manifest.webmanifest', '/icon-512.png']) assert.equal((await p.go('GET', x)).s, 200, x);
  assert.match((await p.go('GET', '/bn/')).d, /href="\/bn\/guides"/); assert.match((await p.go('GET', '/sitemap.xml')).d, /\/bn\/courses\/driving-theory</);
});
test('asking for a new code does not reset the guesses, and one email gets 15 login tries in 15 minutes', async () => {
  mailOn = true; let k = 0; const ip = () => ({ 'x-forwarded-for': `10.7.${Math.floor(k / 250)}.${++k % 250 + 1}` }); // a new address each time, so only the per-email limit applies
  const C = { email: 'carol@test.example', password: 'long enough 3' }, p = new Phone();
  assert.equal((await p.go('POST', '/api/register', C, ip())).s, 201);
  await p.go('POST', '/api/forgot', { email: C.email }, ip()); for (let i = 0; i < 5; i++) assert.equal((await p.go('POST', '/api/reset', { email: C.email, code: '000000', password: 'another long one' }, ip())).s, 401);
  await p.go('POST', '/api/forgot', { email: C.email }, ip()); const real = sent.at(-1).match(/\d{6}/)[0];
  assert.equal((await p.go('POST', '/api/reset', { email: C.email, code: real, password: 'another long one' }, ip())).s, 401, 'the real code must stop working after five wrong guesses');
  const D = { email: 'dave@test.example', password: 'long enough 4' }; assert.equal((await p.go('POST', '/api/register', D, ip())).s, 201);
  for (let i = 0; i < 15; i++) assert.equal((await p.go('POST', '/api/login', { email: D.email, password: 'wrong password 1' }, ip())).s, 401);
  assert.equal((await p.go('POST', '/api/login', D, ip())).s, 429, 'the right password is also held back for a while');
});
test('admin: only the free-access email can open the admin API; grant and remove work', async () => {
  mailOn = false; let k = 0; const ip = () => ({ 'x-forwarded-for': `10.9.0.${++k}` });
  const adm = new Phone(), usr = new Phone(), U = { email: 'erin@test.example', password: 'long enough 5' };
  assert.equal((await new Phone().go('GET', '/api/admin/users', null, ip())).s, 401);
  assert.equal((await usr.go('POST', '/api/register', U, ip())).s, 201);
  assert.equal((await usr.go('GET', '/api/admin/users', null, ip())).s, 403);
  assert.equal((await adm.go('POST', '/api/login', { email: 'free@test.example', password: 'long enough 2' }, ip())).s, 200);
  assert.ok(Array.isArray((await adm.go('GET', '/api/admin/users', null, ip())).d));
  let r = await adm.go('POST', '/api/admin/grant', { email: U.email, days: 30 }, ip()); assert.equal(r.s, 200);
  assert.equal((await usr.go('GET', '/api/me', null, ip())).d.user.access, true);
  assert.equal((await adm.go('POST', '/api/admin/revoke', { email: U.email }, ip())).s, 200);
  assert.equal((await usr.go('GET', '/api/me', null, ip())).d.user.access, false);
  assert.equal((await adm.go('POST', '/api/admin/grant', { email: 'nobody@test.example', days: 5 }, ip())).s, 404);
  assert.equal((await new Phone().go('GET', '/admin.html', null, ip())).s, 200);
  mailOn = true;
});
test('the bank file only opens with its key', () => { const { seal, open } = require('../server/bank'), k = crypto.randomBytes(32).toString('base64'); assert.deepEqual(open(seal(bank, k), k), bank); assert.throws(() => open(seal(bank, k), crypto.randomBytes(32).toString('base64'))); });
