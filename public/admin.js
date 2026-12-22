// Admin page: talks to /api/admin/* on the same site. The server decides who is an admin.
(() => {
'use strict';
const $ = s => document.querySelector(s), msg = $('#msg');
const say = (t, bad) => { msg.textContent = t; msg.className = bad ? 'bad' : 'ok'; };
const day = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
async function api(method, path, body) {
  const r = await fetch('/api/admin/' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw d.error || 'net';
  return d;
}
const cell = (tr, text) => { const td = document.createElement('td'); td.textContent = text; tr.append(td); };
async function users() {
  const rows = await api('GET', 'users?q=' + encodeURIComponent($('#q').value.trim()));
  const body = $('#users tbody'); body.replaceChildren();
  for (const u of rows) { const tr = document.createElement('tr'); cell(tr, u.email); cell(tr, day(u.access_until)); cell(tr, day(u.created_at)); body.append(tr); }
}
async function payments() {
  const rows = await api('GET', 'payments');
  const body = $('#pays tbody'); body.replaceChildren();
  for (const p of rows) { const tr = document.createElement('tr'); cell(tr, day(p.paid_at)); cell(tr, '£' + (p.pence / 100).toFixed(2)); cell(tr, String(p.days)); cell(tr, p.email || '—'); cell(tr, p.refunded_at ? day(p.refunded_at) : 'no'); body.append(tr); }
}
async function start() {
  try { await users(); await payments(); $('#panel').hidden = false; say('Signed in as admin.'); }
  catch (e) { say(e === 'signin' ? 'Sign in on the PassUK home page first, with the admin email. Then open this page again.' : e === 'admin' ? 'This account is not an admin.' : 'Could not load the admin page (' + e + ').', true); }
}
$('#find').addEventListener('click', () => users().catch(e => say('Search failed (' + e + ').', true)));
$('#grant').addEventListener('submit', async e => {
  e.preventDefault();
  try { const r = await api('POST', 'grant', { email: $('#ge').value, days: +$('#gd').value }); say(`Access given to ${r.email} until ${day(r.access_until)}.`); await users(); }
  catch (x) { say(x === 'none' ? 'No account with that email yet. The person must sign up first.' : 'Could not give access (' + x + ').', true); }
});
$('#revoke').addEventListener('click', async () => {
  try { const r = await api('POST', 'revoke', { email: $('#ge').value }); say(`Access removed for ${r.email}.`); await users(); }
  catch (x) { say(x === 'none' ? 'No account with that email.' : 'Could not remove access (' + x + ').', true); }
});
start();
})();
