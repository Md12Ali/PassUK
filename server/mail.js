'use strict';
const cfg = require('./config');
const on = () => !!(cfg.resendKey && cfg.mailFrom);
async function send(to, subject, text) {
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + cfg.resendKey, 'content-type': 'application/json' }, body: JSON.stringify({ from: cfg.mailFrom, to, subject, text }) });
  if (!r.ok) throw new Error('mail failed ' + r.status);
}
module.exports = { on, send };
