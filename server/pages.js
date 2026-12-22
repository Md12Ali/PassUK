'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), cfg = require('./config');
const PUB = path.join(__dirname, '..', 'public'), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const box = { window: {} }; vm.createContext(box); vm.runInContext(fs.readFileSync(path.join(PUB, 'content.js'), 'utf8'), box);
const P = box.window.PASSUK; for (const f of fs.readdirSync(path.join(PUB, 'i18n'))) vm.runInContext(fs.readFileSync(path.join(PUB, 'i18n', f), 'utf8'), box);
const LANGS = Object.keys(P.langs), at = l => cfg.url + (l === 'en' ? '/' : `/${l}/`);
const raw = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').replace(/(src|href)="(content\.js|app\.js)"/g, '$1="/$2"').replace(/url\(fonts\//g, 'url(/fonts/');
const pick = k => raw.match(new RegExp(`data-t="${k}"[^>]*>([^<]*)<`))[1];
const alt = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${at(l)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${at('en')}">`;
const EN = {}; for (const m of raw.matchAll(/data-t="(\w+)"[^>]*>([^<]*)</g)) EN[m[1]] = m[2].replace(/&amp;/g, '&');
const EN_JSON = `<script type="application/json" id="en">${JSON.stringify(EN).replace(/</g, '\\u003c')}</script>\n`;
const home = {};
for (const l of LANGS) { // each language gets its own address, title and text, so search engines can find it
  const u = P.t[l]?.ui || {}, title = 'PassUK: ' + (u.h1 || pick('h1')), desc = u.h2 || pick('h2');
  home[l] = raw.replace('<html lang="en">', `<html lang="${l}" dir="${P.rtl.includes(l) ? 'rtl' : 'ltr'}">`).replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${at(l)}">${alt}<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${at(l)}"><meta name="passuk-server" content="${l}">${cfg.launched ? '' : '<meta name="robots" content="noindex">'}`)
    .replace(/(<(\w+)[^>]*data-t="(\w+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, a, _t, k, _x, z) => u[k] ? a + esc(u[k]) + z : m).replace(/(href)="(privacy|terms|refunds)"/g, '$1="/$2"').replace(/href="((?:guides|contact|courses\/)[\w-]*)"/g, (m, p) => `href="${l === 'bn' ? '/bn' : ''}/${p}"`).replace(/(<script src="|<link rel="[\w-]+" href=")(?!\/|https?:|data:)/g, '$1/').replace('<script src="/content.js">', EN_JSON + '<script src="/content.js">');
}
const b = cfg.business, who = b.name ? `${esc(b.name)}, ${esc(b.address)}` : 'The business name and address will be added here before the pass goes on sale', mail = b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : 'the contact email that will be added here before launch';
const price = '£' + (cfg.pence / 100).toFixed(2);
const LEGAL = {
  privacy: ['Privacy', `<p>PassUK is run by: ${who}. This is the controller of your data. Contact: ${mail}.</p>
<h2>What we keep and why</h2><ul><li><b>Your email and a scrambled form of your password</b>, so you can sign in. We never see the password itself.</li><li><b>Which questions you got right or wrong</b>, so your progress follows you.</li><li><b>When you signed in and when you changed device</b>, to keep each account to one device.</li><li><b>What you paid and when</b>, for tax records. Stripe takes the card payment. We never receive your card number.</li></ul><p>We use the first three to provide the service you asked for. We keep payment records because the law requires it.</p>
<h2>Why we are allowed to use it</h2><p>To run the account and the service you asked for, we rely on the contract between us. To keep payment and tax records, we rely on a legal duty. To keep the service safe, for example by limiting repeated guesses at your password, we rely on our legitimate interest.</p>
<h2>Cookies</h2><p>We use two cookies. One keeps you signed in and one remembers this device. Both are needed for the service. There are no advertising or tracking cookies.</p>
<h2>Who else handles the data</h2><p>Our web host and database, Stripe for payments, and an email provider for sign-in codes. Our web host is in Frankfurt, Germany. Some providers may process data outside the UK; where they do, they rely on approved safeguards.</p>
<h2>Security</h2><p>All pages use an encrypted connection. Passwords are stored only as a scrambled form that cannot be turned back into the password. The session token is stored only in scrambled form too.</p>
<h2>Children</h2><p>PassUK is for adults and learners aged 17 and over. We do not knowingly collect data from anyone younger. If you think a younger person has given us data, contact us and we will delete it.</p>
<h2>If there is a data breach</h2><p>If something happens that puts your data at serious risk, we will tell you and the Information Commissioner’s Office as the law requires.</p>
<h2>How long</h2><p>We keep your account until you delete it. Payment records stay for six years after the end of the tax year, without your account details.</p>
<h2>Your rights</h2><p>You can download or delete your data from your account at any time. You can also ask us to correct it or object to how we use it. If you are unhappy, you can complain to the Information Commissioner’s Office at <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk</a>.</p>`],
  terms: ['Terms', `<p>PassUK is run by: ${who}. Contact: ${mail}.</p>
<h2>What you get</h2><p>The pass costs ${price} and opens all practice questions, mock tests and speaking tasks for ${cfg.days} days. It is one payment. It does not renew, and we do not keep your card.</p>
<h2>What it is not</h2><p>PassUK is an independent study service. It is not connected to DVSA, the Home Office or any test provider, and our questions are not the official ones. We cannot promise that you will pass. Please study the official books as well.</p>
<h2>One person, one device</h2><p>An account is for one learner and works on one device at a time. You can move to a new device up to ${cfg.maxMoves} times in 30 days. Please do not share your password. We may close an account that is shared or misused, after telling you why.</p>
<h2>Fair use</h2><p>You may use the questions for your own study. Please do not copy or resell them.</p>
<h2>Translations</h2><p>Translations are there to help you understand. If a translation and the English text differ, follow the English text.</p>
<h2>Your legal rights</h2><p>Nothing here takes away your rights as a consumer. If the service is faulty or not as described, you have rights under the Consumer Rights Act 2015. The law of England and Wales applies. If you live in Scotland or Northern Ireland you can also use your local courts.</p>`],
  refunds: ['Refunds', `<p>Contact for refunds: ${mail}.</p>
<h2>Changing your mind</h2><p>UK law normally gives you 14 days to cancel an online purchase. The pass opens straight away, so before you pay we ask you to agree to that and to accept that this 14-day right then ends.</p>
<h2>If something is wrong</h2><p>If the pass does not work, or is not as we described it, tell us. We will put it right, or give you some or all of your money back, as the law requires.</p>
<h2>How we pay you back</h2><p>Refunds go to the card you paid with. We make the refund without undue delay, and in any case within 14 days of the day we agree to it. Your bank may take a few more days to show it. When a refund is complete, the pass closes.</p><p>There is nothing to cancel, because the pass never renews.</p>
<h2>Test fees and bookings</h2><p>PassUK is not a test booking service. The official test fee is paid to the test provider, and any refund of that fee is handled by the provider, not by us.</p>
<h2>How to ask</h2><p>Email ${mail} with the address you signed up with and the payment you want refunded. We will reply to confirm what happens next.</p>`]
};
const font = raw.match(/@font-face\{font-family:'Anek Bangla'[^}]*\}/)[0];
const legal = k => { const [t, body] = LEGAL[k]; return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>PassUK: ${t}</title>${cfg.launched ? '' : '<meta name="robots" content="noindex">'}<style>${font}:root{color-scheme:light dark}body{margin:0;background:light-dark(#fff,#121614);color:light-dark(#17201c,#eef3ef);font:17px/1.6 "Anek Bangla",system-ui,sans-serif}main{max-width:720px;margin:auto;padding:28px 18px 70px}h1{font-size:46px;line-height:1.05;margin:34px 0 14px}h2{font-size:24px;line-height:1.2;margin:30px 0 6px}a{color:light-dark(#14614a,#86d3b5)}.plate{display:inline-block;background:#ffd21f;color:#15140f;border:2px solid #15140f;border-radius:6px;padding:3px 12px 1px;font-weight:800;font-size:22px;text-decoration:none}nav{display:flex;gap:18px;margin-top:44px;flex-wrap:wrap}li{margin:6px 0}</style></head><body><main><a class="plate" href="/">PassUK</a><h1>${t}</h1>${body}<nav><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/refunds">Refunds</a></nav></main></body></html>`; };
module.exports = { font, PUB, LANGS, home, legal, LEGAL, sitemap: () => `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...LANGS.map(at), ...Object.keys(require('./extra').list).map(p => cfg.url.replace(/\/$/, '') + p)].map(u => `<url><loc>${u}</loc></url>`).join('')}</urlset>` };
