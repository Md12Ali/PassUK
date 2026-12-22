'use strict';
const express = require('express'), helmet = require('helmet'), compression = require('compression');
const cfg = require('./config'), pages = require('./pages'), extra = require('./extra');
module.exports = function build({ db, bank, stripe, mail }) {
  const app = express(), acc = require('./accounts')(db, mail), pay = stripe && db ? require('./payments')(db, stripe) : null, b = cfg.business;
  const sale = !!(pay && cfg.stripeHook && bank && b.name && b.address && b.email); // nothing can be sold until all of this is in place
  app.set('trust proxy', 1); app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'blob:'], connectSrc: ["'self'"], objectSrc: ["'none'"], baseUri: ["'none'"], frameAncestors: ["'none'"], formAction: ["'self'"] } }, referrerPolicy: { policy: 'strict-origin-when-cross-origin' } }));
  app.get('/healthz', async (req, res) => { try { if (db) await db.query('select 1'); res.json({ ok: true, accounts: !!db, content: !!bank, sale }); } catch { res.status(503).json({ ok: false }); } });
  app.post('/api/stripe/webhook', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
    if (!pay || !cfg.stripeHook) return res.sendStatus(503); let ev; try { ev = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], cfg.stripeHook); } catch { return res.sendStatus(400); }
    await pay.event(ev); res.json({ received: true });
  });
  app.use(compression());
  const api = express.Router();
  api.use((req, res, next) => { // changes must come from our own pages
    res.set('cache-control', 'no-store'); if (['GET', 'HEAD'].includes(req.method)) return next();
    const o = req.headers.origin, same = o && (() => { try { return new URL(o).host === req.headers.host; } catch { return false; } })(); // a malformed Origin is refused, not a server error
    if (!req.is('application/json') || (o && !same)) return res.status(403).json({ error: 'origin' }); next();
  }, express.json({ limit: '64kb' }));
  api.get('/config', (req, res) => res.json({ accounts: !!db, reset: mail.on(), sale, pence: cfg.pence, days: cfg.days, count: bank ? Object.values(bank.q).reduce((n, q) => n + q.length, 0) : 0 }));
  api.get('/bank', acc.need, acc.paid, (req, res) => bank ? res.json(bank) : res.status(503).json({ error: 'off' }));
  api.post('/checkout', acc.need, async (req, res) => { if (!sale) return res.status(503).json({ error: 'notsale' }); if (req.body?.consent !== true) return res.status(400).json({ error: 'consent' }); res.json({ url: await pay.checkout(req.user) }); });
  api.use(acc.router); api.use((req, res) => res.status(404).json({ error: 'none' })); app.use('/api', api);
  app.get('/robots.txt', (req, res) => res.type('text').send(cfg.launched ? `User-agent: *\nDisallow: /api/\nSitemap: ${cfg.url}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n'));
  app.get('/sitemap.xml', (req, res) => res.type('xml').send(pages.sitemap()));
  app.get('/', (req, res) => res.set('cache-control', 'no-cache').type('html').send(pages.home.en));
  app.use((req, res, next) => { const p = req.path.replace(/(.)\/$/, '$1'), h = extra.list; if (req.method !== 'GET' || !Object.hasOwn(h, p)) return next(); res.set('cache-control', 'no-cache').type('html').send(h[p]); });
  app.get('/:page', (req, res, next) => { const p = req.params.page; if (Object.hasOwn(pages.LEGAL, p)) return res.type('html').send(pages.legal(p)); if (p !== 'en' && Object.hasOwn(pages.home, p)) return req.path.endsWith('/') ? res.set('cache-control', 'no-cache').type('html').send(pages.home[p]) : res.redirect(301, `/${p}/`); next(); });
  app.use(express.static(pages.PUB, { index: false, setHeaders: (res, f) => res.setHeader('cache-control', /[\\/](fonts|vendor)[\\/]/.test(f) ? 'public, max-age=31536000, immutable' : 'no-cache') }));
  app.use((req, res) => res.status(404).type('html').send('<!DOCTYPE html><meta charset="utf-8"><title>Not found</title><p style="font:18px system-ui;padding:40px">This page does not exist. <a href="/">Go to PassUK</a></p>'));
  app.use((err, req, res, next) => { if (err.status && err.status < 500) return res.status(err.status).json({ error: 'bad' }); console.error(err); if (res.headersSent) return next(err); res.status(500).json({ error: 'server' }); });
  return app;
};
