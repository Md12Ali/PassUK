// Page logic: language, practice questions, mock tests, hazard clips, stopping distances, junction lesson.
(() => {
'use strict';
const P = window.PASSUK, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const load = (k, d) => { try { return localStorage.getItem('passuk-' + k) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('passuk-' + k, v); } catch { } };
const EN = {}; $$('[data-t]').forEach(e => EN[e.dataset.t] = e.textContent);
const COURSES = ['theory', 'life', 'eng'];
let l = 'en', c = load('course', 'theory'), show = load('tr', '1') === '1'; if (!COURSES.includes(c)) c = 'theory';

/* ---------- language ---------- */
const add = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.body.append(e); });
const D = () => P.t[l], u = k => D()?.ui[k] ?? EN[k] ?? P.ui[k] ?? k;
const num = s => l === 'bn' ? String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(s);
const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => num(o[k]));
const both = (en, tr, tag = '') => `<span lang="en" dir="ltr">${en}</span>${l !== 'en' && show && tr && tr !== en ? `<span class="tr" dir="auto">${tr}</span>` : ''}`;
async function setLang(k) {
  if (!P.langs[k]) k = 'en';
  if (k !== 'en' && !P.t[k]) { try { await add('i18n/' + k + '.js'); } catch { k = 'en'; } }
  l = k; save('lang', k); const h = document.documentElement; h.lang = k; h.dir = P.rtl.includes(k) ? 'rtl' : 'ltr'; $('#lang').value = k;
  $$('[data-t]').forEach(e => e.textContent = u(e.dataset.t)); topics(); draw(); film(); stop(); hazardText(); words();
}
$('#lang').innerHTML = Object.entries(P.langs).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('#lang').addEventListener('change', e => setLang(e.target.value));

/* ---------- questions ---------- */
const Q = k => P[k].q, qtext = q => q[3] || P.ui.signq, qtr = q => q[3] ? D()?.q[q[0]]?.[0] : u('signq');
const optEn = (q, j) => q[3] ? q[4][j] : P.sign[q[4][j]], optTr = (q, j) => q[3] ? D()?.q[q[0]]?.[1]?.[j] : D()?.sign[q[4][j]];
const why = q => D()?.q[q[0]]?.[2] || q[5], tname = (k, id) => D()?.n[id]?.[0] || P[k].topics.find(t => t[0] === id)[1];
const SIGN = {
  noentry: '<circle cx="60" cy="60" r="57" fill="#c8202b"/><path fill="#fff" d="M22 49h76v22H22z"/>',
  national: '<circle cx="60" cy="60" r="56" fill="#fff" stroke="#8a8a86" stroke-width="2"/><path stroke="#16181a" stroke-width="17" d="M96 24 24 96"/>',
  nowait: '<circle cx="60" cy="60" r="51" fill="#24539b" stroke="#c8202b" stroke-width="12"/><path stroke="#c8202b" stroke-width="11" d="m26 26 68 68"/>',
  nostop: '<circle cx="60" cy="60" r="51" fill="#24539b" stroke="#c8202b" stroke-width="12"/><path stroke="#c8202b" stroke-width="11" d="m26 26 68 68M94 26 26 94"/>',
  crossroads: '<path fill="#fff" stroke="#c8202b" stroke-width="11" stroke-linejoin="round" d="M60 13 111 103H9z"/><path stroke="#16181a" stroke-width="10" d="M60 42v52M37 72h46"/>',
  closed: '<rect x="8" y="8" width="104" height="104" rx="10" fill="#16181a"/><path stroke="#ff3b3b" stroke-width="14" stroke-linecap="round" d="m32 32 56 56M88 32 32 88"/>'
};
const pic = q => q[6] ? `<svg class="signpic" viewBox="0 0 120 120" role="img" aria-label="Road sign" fill="none">${SIGN[q[6]]}</svg>` : '';
const ans = {}, pos = {}; for (const k of COURSES) { ans[k] = []; pos[k] = 0; }
let mock = null, clock = 0, roadAt = {};
const CAR = '<svg viewBox="0 0 52 28" aria-hidden="true"><path d="M4 5q22-6 40 0 5 3 5 9t-5 9q-18 6-40 0-3-9 0-18z" fill="#ffcb05"/><path d="M31 5.500q5 8.500 0 17l-5-2v-13zM10 6.500q-2 7.500 0 15l4-2v-11z" fill="#1d2a36"/></svg>';
function road(cells, to, key) {
  $('#steps').innerHTML = cells.map(k => `<i class="${k}"></i>`).join('') + CAR; const car = $('#steps svg');
  car.style.left = (roadAt.key === key ? roadAt.to : to) + '%'; car.style.setProperty('--x', to > 92 ? '-110%' : '6px'); roadAt = { key, to };
  requestAnimationFrame(() => requestAnimationFrame(() => car.style.left = to + '%'));
}
const options = (q, a, reveal) => `<div class="opts">${q[4].map((_, j) => `<button type="button" data-o="${j}" ${reveal ? 'disabled' : ''} aria-pressed="${a === j}" class="${reveal ? (j === q[2] ? 'y' : j === a ? 'n' : '') : a === j ? 'pick' : ''}"><b>${reveal && j === q[2] ? '✓' : reveal && j === a ? '✕' : 'ABC'[j]}</b><span>${both(optEn(q, j), optTr(q, j))}</span></button>`).join('')}</div>`;
const extras = q => `${'speechSynthesis' in window ? `<button type="button" class="btn" id="hear">${u('hear')}</button>` : ''}${l !== 'en' && (q[3] ? qtr(q) : 1) ? `<label><input type="checkbox" id="showtr" ${show ? 'checked' : ''}>${u('show')}</label>` : ''}`;
function facts() {
  const x = P[c]; $('#exam').innerHTML = x.exam.map(([k, v, m]) => `<div><dt>${u(k)}</dt><dd>${P.ui[v] ? u(v) : /^[A-Z]/.test(v) ? v : `<bdi>${num(v)}</bdi>`}${m ? ' ' + u(m) : ''}</dd></div>`).join('');
  $('#examnote').textContent = D()?.note[c] || x.note; $('#mockgo').hidden = !x.mockMin || !!mock; if (x.mockMin) $('#mockgo').innerHTML = `${u('mock')}<small>${num(Q(c).length)} ${u('qs').toLowerCase()}, ${num(x.mockMin)} ${u('min')}</small>`;
}
function draw() {
  $('#tabs').innerHTML = COURSES.map(k => `<button type="button" id="tab-${k}" data-k="${k}" aria-pressed="${k === c}" ${mock ? 'disabled' : ''}>${u(P[k].key)}</button>`).join('');
  $('#practice').dataset.course = c; facts(); if (mock) return drawMock();
  const qs = Q(c), i = pos[c], n = qs.length, a = ans[c];
  road(qs.map((q, j) => a[j] == null ? '' : a[j] === q[2] ? 'y' : 'n'), a.filter(v => v != null).length / n * 100, c);
  if (i >= n) return result(qs, a, false);
  const q = qs[i], p = a[i], d = p != null;
  $('#q').innerHTML = `${pic(q)}<h3>${both(qtext(q), qtr(q))}</h3>${options(q, p, d)}${d ? `<div class="why" dir="auto"><strong>${u(p === q[2] ? 'ok' : 'no')}</strong>${why(q)}</div>` : ''}<div class="row">${d ? `<button type="button" class="btn go" id="next">${u(i === n - 1 ? 'done' : 'next')}</button>` : ''}${extras(q)}</div>`;
}
function drawMock() {
  const m = mock, n = m.qs.length, q = m.qs[m.i]; road(m.a.map(v => v == null ? '' : 'did'), m.i / n * 100, 'mock');
  $('#q').innerHTML = `<div class="clock"><span>${num(m.i + 1)} / ${num(n)}</span><span>${u('left')} <b id="clock" dir="ltr"></b></span></div>${pic(q)}<h3>${both(qtext(q), qtr(q))}</h3>${options(q, m.a[m.i], false)}<div class="row">${m.i ? `<button type="button" class="btn" id="back">${u('back')}</button>` : ''}<button type="button" class="btn go" id="mnext">${u(m.i === n - 1 ? 'done' : 'next')}</button><button type="button" class="btn quiet" id="leave">${u('leave')}</button></div>`; tock();
}
const tock = () => { if (!mock) return; const s = Math.max(0, Math.round((mock.end - Date.now()) / 1000)), e = $('#clock'); if (e) e.textContent = num(`${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); if (!s) finish(); };
function begin() { const qs = [...Q(c)]; for (let i = qs.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [qs[i], qs[j]] = [qs[j], qs[i]]; } mock = { qs, a: qs.map(() => null), i: 0, end: Date.now() + P[c].mockMin * 6e4 }; clock = setInterval(tock, 500); draw(); $('#practice').scrollIntoView(); }
function finish() { const m = mock; clearInterval(clock); mock = null; pos[c] = 0; ans[c] = []; draw(); road(m.qs.map((q, j) => m.a[j] === q[2] ? 'y' : 'n'), 100, 'done'); result(m.qs, m.a, true); }
function result(qs, a, real) {
  const n = qs.length, bad = qs.filter((q, j) => a[j] !== q[2]), s = n - bad.length, need = Math.ceil(P[c].pass * n - 1e-9), weak = [...new Set(bad.map(q => q[1]))];
  $('#q').innerHTML = `<h3>${fill(u('score'), { s, t: n })}</h3>${real ? `<p class="verdict ${s >= need ? 'y' : 'n'}">${u(s >= need ? 'passed' : 'failed')} <span dir="ltr">(${num(need)} / ${num(n)})</span></p>` : ''}${weak.length ? `<h4>${u('weak')}</h4><ul class="weak">${weak.map(t => `<li>${tname(c, t)}</li>`).join('')}</ul>` : ''}${real && bad.length ? `<details class="bad"><summary>${u('review')}</summary>${bad.map(q => `<div><p>${both(qtext(q), qtr(q))}</p><p class="right"><b>✓</b> <span>${both(optEn(q, q[2]), optTr(q, q[2]))}</span></p><p dir="auto">${why(q)}</p></div>`).join('')}</details>` : ''}<div class="row"><button type="button" class="btn" id="again">${u('again')}</button><a class="btn go" href="#pricing">${u('full')}</a></div>`;
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pick(b.dataset.k); $('#tab-' + c).focus(); } });
const pick = k => { if (mock) finish(); c = k; save('course', k); draw(); };
$$('.board a[data-c]').forEach(a => a.addEventListener('click', () => pick(a.dataset.c)));
$('#mockgo').addEventListener('click', begin);
$('#q').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const id = b.id;
  if (b.dataset.o) { if (mock) { mock.a[mock.i] = +b.dataset.o; drawMock(); } else { ans[c][pos[c]] = +b.dataset.o; draw(); } ($('#next') || $('#mnext'))?.focus({ preventScroll: true }); }
  else if (id === 'next') { pos[c]++; draw(); } else if (id === 'again') { ans[c] = []; pos[c] = 0; draw(); }
  else if (id === 'mnext') { if (mock.i === mock.qs.length - 1) finish(); else { mock.i++; drawMock(); } } else if (id === 'back') { mock.i--; drawMock(); } else if (id === 'leave') finish();
  else if (id === 'hear') { const q = mock ? mock.qs[mock.i] : Q(c)[pos[c]], s = new SpeechSynthesisUtterance(qtext(q).replace('___', 'blank') + ' … ' + q[4].map((_, j) => optEn(q, j)).join('. ')); s.lang = 'en-GB'; s.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(s); }
});
$('#q').addEventListener('change', e => { if (e.target.id === 'showtr') { show = e.target.checked; save('tr', show ? '1' : '0'); draw(); } });

/* ---------- topics ---------- */
function topics() {
  $('#cs').innerHTML = COURSES.map(k => `<div class="route ${k}"><h3>${u(P[k].key)}</h3><div class="stopsl">${P[k].topics.map(([id, name, fact]) => `<details><summary>${both(name, D()?.n[id]?.[0])}</summary><p ${k === 'eng' ? 'lang="en" dir="ltr"' : 'dir="auto"'}>${k === 'eng' ? fact : D()?.n[id]?.[1] || fact}</p></details>`).join('')}</div></div>`).join('');
}

/* ---------- stopping distances (Highway Code, typical car) ---------- */
const DIST = { 20: [6, 6], 30: [9, 14], 40: [12, 24], 50: [15, 38], 60: [18, 55], 70: [21, 75] }; let grip = 'dry';
function stop() {
  const v = +$('#mph').value, [a, b] = DIST[v], k = { dry: 1, wet: 2, ice: 10 }[grip], tot = (a + b) * k, max = { dry: 100, wet: 200, ice: 1000 }[grip];
  $('#mphv').textContent = num(v) + ' mph'; $('#tot').textContent = (grip === 'dry' ? '' : grip === 'wet' ? '≥ ' : '≤ ') + num(tot) + ' m'; $('#lens').textContent = fill(u('len'), { n: Math.round(tot / 4) }); $('#gripn').textContent = u(grip + 'n');
  const A = $('#think'), B = $('#brake'); A.style.width = (grip === 'dry' ? a : a * k) / max * 100 + '%'; B.style.width = b * k / max * 100 + '%'; $('#split').hidden = grip !== 'dry'; $('#split').textContent = `${u('think')} ${num(a)} m + ${u('brake')} ${num(b)} m`;
  $('#grip').innerHTML = ['dry', 'wet', 'ice'].map(g => `<button type="button" data-g="${g}" aria-pressed="${g === grip}">${u(g)}</button>`).join(''); $('#braking').dataset.g = grip;
}
$('#mph').addEventListener('input', stop); $('#grip').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { grip = b.dataset.g; stop(); $(`[data-g=${grip}]`).focus(); } });

/* ---------- hazard clips ---------- */
const hz = { i: 0, state: 'idle', hits: [], pts: 0, why: 'hwait' }, H3 = () => window.PassUK3D?.hazard;
function hazardText() {
  const b = $('#hgo'), done = hz.state === 'done'; $('#hgo').textContent = u(done ? 'hnext' : 'hstart'); $('#hre').textContent = u('hagain'); $('#hre').hidden = !done; b.hidden = hz.state === 'run';
  $('#hmsg').textContent = hz.state === 'run' ? u('hwait') : done ? (hz.why === 'h0' ? u('h0') : (hz.pts ? fill(u('hs'), { s: hz.pts }) + '. ' : u('hmiss') + ' ') + u(['ha', 'hb', 'hc'][hz.i])) : '';
  $('#flags').innerHTML = hz.hits.map(() => '<i></i>').join(''); $('#hclip').textContent = num(hz.i + 1) + ' / ' + num(3);
}
function runClip() {
  hz.state = 'run'; hz.hits = []; hazardText(); $('#hz').focus({ preventScroll: true });
  H3().play(hz.i, w => { // the scoring window is cut into five equal parts, as in the real test
    const h = hz.hits, spam = h.length > 7 || h.some((t, j) => j > 2 && t - h[j - 3] < 1.1), good = h.find(t => t >= w[0] && t <= w[1]);
    hz.why = spam ? 'h0' : ''; hz.pts = spam || good == null ? 0 : 5 - Math.min(4, Math.floor((good - w[0]) / (w[1] - w[0]) * 5)); hz.state = 'done'; hazardText();
  });
}
const hit = () => { if (hz.state !== 'run') return; hz.hits.push(H3().time()); $('#flags').insertAdjacentHTML('beforeend', '<i></i>'); };
$('#hz').addEventListener('pointerdown', e => { e.preventDefault(); hit(); }); $('#hz').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) hit(); } });
$('#hgo').addEventListener('click', () => { if (!H3()) return; if (hz.state === 'done') hz.i = (hz.i + 1) % 3; runClip(); }); $('#hre').addEventListener('click', runClip);

/* ---------- junction lesson ---------- */
const AT = [0, 4, 7, 11, 15, 20], END = 26, KEY = [[0, 20], [4, 100], [7, 155], [11, 212], [15, 256], [20.3, 256], [26, 540]], way = $('#way'); let now = 0, on = false, lt = 0;
const dist = x => { let i = 1; while (KEY[i][0] < x && i < KEY.length - 1) i++; const [a, p] = KEY[i - 1], [b, q] = KEY[i], f = Math.min(1, (x - a) / (b - a)); return p + (q - p) * (i === 4 ? 1 - (1 - f) ** 1.6 : i === 6 ? f ** 1.5 : f); };
function frame() {
  const s = dist(now), a = way.getPointAtLength(s), b = way.getPointAtLength(s + 1); $('#car').setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90})`);
  const w = Math.max(0, Math.min(1, (now - 14) / 6)); $('#ped').setAttribute('transform', `translate(282 ${254 - w * 152})`); $('#ind').style.opacity = now >= 4 && now < 24 && now * 2.6 % 1 < .6 ? 1 : 0; $('#brk').style.opacity = now >= 11 && now < 20.3 ? 1 : 0;
  const k = AT.findLastIndex(v => now >= v), cap = u('cp' + k); if ($('#cap').textContent !== cap) $('#cap').textContent = cap; $$('#stepsv button').forEach((e, i) => i === k ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')); $('#seek').value = now; window.PassUK3D?.lesson?.set(now, s);
}
function film() { $('#stepsv').innerHTML = AT.map((_, i) => `<button type="button" data-i="${i}">${u('s' + i)}</button>`).join(''); $('#play').textContent = u(on ? 'pause' : 'play'); frame(); }
function tick(m) { if (!on) return; now = Math.min(END, now + Math.min(.1, (m - lt) / 1000)); lt = m; if (now >= END) { on = false; $('#play').textContent = u('play'); } frame(); if (on) requestAnimationFrame(tick); }
const run = v => { const was = on; on = v; $('#play').textContent = u(on ? 'pause' : 'play'); if (on && !was) { lt = performance.now(); requestAnimationFrame(tick); } };
$('#views').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $$('#views button').forEach(x => x.setAttribute('aria-pressed', x === b)); window.PassUK3D?.lesson?.view(b.dataset.v); } });
$('#play').addEventListener('click', () => { if (!on && now >= END) now = 0; run(!on); }); $('#seek').addEventListener('input', e => { run(false); now = +e.target.value; frame(); });
$('#stepsv').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { now = AT[b.dataset.i] + .01; frame(); run(true); } });

/* ---------- the rest ---------- */
$('#sub').addEventListener('click', () => $('#msg').hidden = false);
$('#menu').addEventListener('click', e => { const o = $('header').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); }); $('nav').addEventListener('click', () => { $('header').classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); });
const words = () => window.PassUK3D?.journey?.words([u('c1'), u('c2'), u('c3')], ['How are you?', u('reply')]);
document.addEventListener('passuk3d', () => { frame(); });
setLang(load('lang', 'en'));
const faces = ['800 40px "Anek Bangla"', '600 40px "Anek Bangla"'].flatMap(f => ['A', 'অ', 'ş', 'ع'].map(t => document.fonts.load(f + ',"Vazirmatn Variable"', t)));
Promise.race([Promise.all(faces).catch(() => { }), new Promise(r => setTimeout(r, 2500))]).then(() => add('vendor/three.min.js')).then(() => add('world.js')).catch(() => { }).then(() => { if (!window.PassUK3D?.journey) document.documentElement.classList.add('no3d'); words(); film(); });
})();
