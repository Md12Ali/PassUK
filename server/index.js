'use strict';
const cfg = require('./config'), mail = require('./mail');
(async () => {
  let db = null; try { db = await require('./db').connect(cfg.db); } catch (e) { console.error('Database not available, accounts are off:', e.message); if (cfg.db) process.exit(1); }
  const bank = require('./bank').load(cfg.bankKey), stripe = cfg.stripeKey ? new (require('stripe'))(cfg.stripeKey) : null;
  if (db) setInterval(() => db.query('delete from sessions where expires_at < now(); delete from codes where expires_at < now()').catch(() => { }), 6 * 36e5).unref();
  const s = require('./app')({ db, bank, stripe, mail }).listen(cfg.port, '0.0.0.0', () => console.log(`PassUK on ${cfg.port} | accounts ${db ? 'on' : 'off'} | paid content ${bank ? 'on' : 'off'} | Stripe ${stripe ? 'on' : 'off'} | email ${mail.on() ? 'on' : 'off'}`));
  process.on('SIGTERM', () => s.close(() => process.exit(0)));
})();
