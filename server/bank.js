'use strict';
// Paid questions are stored encrypted, because this repository may be public. BANK_KEY opens them on the server only.
const crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const FILE = path.join(__dirname, 'bank.enc');
const seal = (data, key) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', Buffer.from(key, 'base64'), iv); const body = Buffer.concat([c.update(JSON.stringify(data), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), body]); };
const open = (buf, key) => { const d = crypto.createDecipheriv('aes-256-gcm', Buffer.from(key, 'base64'), buf.subarray(0, 12)); d.setAuthTag(buf.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString('utf8')); };
function load(key) { if (!key || !fs.existsSync(FILE)) return null; try { return open(fs.readFileSync(FILE), key); } catch { console.error('BANK_KEY does not open bank.enc; paid content is off'); return null; } }
module.exports = { FILE, seal, open, load };
