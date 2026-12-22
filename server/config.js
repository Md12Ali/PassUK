'use strict';
const e = process.env, list = s => (s || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
module.exports = {
  port: +e.PORT || 3000,
  prod: e.NODE_ENV === 'production',
  url: (e.SITE_URL || e.RENDER_EXTERNAL_URL || 'http://localhost:3000').replace(/\/$/, ''),
  db: e.DATABASE_URL || '',
  bankKey: e.BANK_KEY || '',
  stripeKey: e.STRIPE_SECRET_KEY || '', stripeHook: e.STRIPE_WEBHOOK_SECRET || '',
  pence: +e.PASS_PRICE_PENCE || 1999, days: +e.PASS_DAYS || 90,
  business: { name: e.BUSINESS_NAME || '', address: e.BUSINESS_ADDRESS || '', email: e.CONTACT_EMAIL || '' },
  resendKey: e.RESEND_API_KEY || '', mailFrom: e.MAIL_FROM || '',
  freeAccess: list(e.FREE_ACCESS_EMAILS),
  launched: e.LAUNCHED === '1', // until then search engines are asked to stay away
  maxMoves: 3 // device changes allowed in 30 days
};
