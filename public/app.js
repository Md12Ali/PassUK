// Page logic: language, practice questions, mock tests, hazard clips, stopping distances, junction lesson.
(() => {
'use strict';
const P = window.PASSUK, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const load = (k, d) => { try { return localStorage.getItem('passuk-' + k) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('passuk-' + k, v); } catch { } };
const ROOT = new URL('.', document.currentScript.src).href, HOST = $('meta[name=passuk-server]');
const EN = $('#en') ? JSON.parse($('#en').textContent) : {}; if (!$('#en')) $$('[data-t]').forEach(e => EN[e.dataset.t] = e.textContent);
const COURSES = ['theory', 'life', 'eng'];
let me = null, cfg = null, view = 'in', pending = null, say = ['', false];
let l = 'en', c = load('course', 'theory'), show = load('tr', '1') === '1'; if (!COURSES.includes(c)) c = 'theory';

/* ---------- language ---------- */
const add = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = ROOT + src; e.onload = ok; e.onerror = no; document.body.append(e); });
const D = () => P.t[l], u = k => D()?.ui[k] ?? EN[k] ?? P.ui[k] ?? k;
const num = s => l === 'bn' ? String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(s);
const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => num(o[k]));
const both = (en, tr, tag = '') => `<span lang="en" dir="ltr">${en}</span>${l !== 'en' && show && tr && tr !== en ? `<span class="tr" dir="auto">${tr}</span>` : ''}`;
async function setLang(k) {
  if (!P.langs[k]) k = 'en';
  if (k !== 'en' && !P.t[k]) { try { await add('i18n/' + k + '.js'); } catch { k = 'en'; } }
  l = k; save('lang', k); const h = document.documentElement; h.lang = k; h.dir = P.rtl.includes(k) ? 'rtl' : 'ltr'; $('#lang').value = k;
  if (HOST) history.replaceState(null, '', (k === 'en' ? '/' : `/${k}/`) + location.search + location.hash);
  $$('[data-t]').forEach(e => e.textContent = u(e.dataset.t)); if (HOST) $$('a[href$="/guides"], a[href$="/contact"]').forEach(a => a.setAttribute('href', (k === 'bn' ? '/bn/' : '/') + a.getAttribute('href').split('/').pop())); topics(); draw(); film(); stop(); hazardText(); words(); account(); price();
}
$('#lang').innerHTML = Object.entries(P.langs).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('#lang').addEventListener('change', e => setLang(e.target.value));

/* ---------- questions ---------- */
let bank = null, topic = '', sets = {}, stats = {}; try { stats = JSON.parse(load('stats', '{}')); } catch { }
const ALL = k => bank ? [...P[k].q, ...bank.q[k]] : P[k].q, TQ = q => D()?.q[q[0]] || bank?.tr[l]?.[q[0]] || framed(q);
// Generated questions carry a template and its detail, so the question is translated here and the detail stays in English, as in the exam.
const framed = q => { if (l === 'en' || !q[9]) return null; const [t, x] = q[9], f = u('t_' + t); return f === P.ui['t_' + t] ? null : [fill(f, { x: x ?? '' }), t === 'tf' ? [u('tt'), u('ff')] : q[4][0] === 'True' ? [u('tt'), u('ff')] : 0, bank.fb[l === 'bn' ? q[8] : ''] || 0]; };
const group = q => q[8] || q[0], onePer = a => { const seen = new Set(); return a.filter(q => !seen.has(group(q)) && seen.add(group(q))); };
// With the pass, practice comes in sets of 20: questions not seen yet, then the ones answered wrongly.
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const makeSet = k => { const rank = q => stats[q[0]] === undefined ? 0 : stats[q[0]] ? 2 : 1; const r = shuffle(ALL(k).filter(q => !topic || q[1] === topic)).sort((a, b) => rank(a) - rank(b)); return onePer(r).slice(0, 20); };
const Q = k => sets[k] ||= bank ? makeSet(k) : P[k].q;
let syncing = 0; const note = (q, ok) => { stats[q[0]] = ok ? 1 : 0; save('stats', JSON.stringify(stats)); if (me) { clearTimeout(syncing); syncing = setTimeout(() => call('PUT', 'progress', stats).catch(() => { }), 1500); } };
const qtext = q => q[3] || P.ui.signq, qtr = q => q[3] && q[3] !== P.ui.signq ? TQ(q)?.[0] : u('signq');
const optEn = (q, j) => q[3] ? q[4][j] : P.sign[q[4][j]], optTr = (q, j) => q[3] ? TQ(q)?.[1]?.[j] : D()?.sign[q[4][j]];
const why = q => TQ(q)?.[2] || q[5], tname = (k, id) => D()?.n[id]?.[0] || P[k].topics.find(t => t[0] === id)[1];
const pic = q => !q[6] ? '' : PICTURES.html(q[6].includes(':') ? q[6] : 's:' + q[6], u);
const opt = (q, j) => /^s:/.test(optEn(q, j)) ? PICTURES.html(optEn(q, j), u) : both(optEn(q, j), optTr(q, j));
// After the answer: what a listening clip said, and a picture or moving scene that explains it.
const after = q => (q[6]?.startsWith('say:') ? PICTURES.html('said:' + q[6].slice(4), u) : '') + PICTURES.html(q[7] || PICTURES.free[q[0]], u);
const ans = {}, pos = {}; for (const k of COURSES) { ans[k] = []; pos[k] = 0; }
let reading = false, les = null, mock = null, clock = 0, roadAt = {};
const CAR = '<svg viewBox="0 0 52 28" aria-hidden="true"><path d="M4 5q22-6 40 0 5 3 5 9t-5 9q-18 6-40 0-3-9 0-18z" fill="#ffcb05"/><path d="M31 5.500q5 8.500 0 17l-5-2v-13zM10 6.500q-2 7.500 0 15l4-2v-11z" fill="#1d2a36"/></svg>';
function road(cells, to, key) {
  $('#steps').innerHTML = cells.map(k => `<i class="${k}"></i>`).join('') + CAR; const car = $('#steps svg');
  car.style.left = (roadAt.key === key ? roadAt.to : to) + '%'; car.style.setProperty('--x', to > 92 ? '-110%' : '6px'); roadAt = { key, to };
  requestAnimationFrame(() => requestAnimationFrame(() => car.style.left = to + '%'));
}
const options = (q, a, reveal) => `<div class="opts">${q[4].map((_, j) => `<button type="button" data-o="${j}" ${reveal ? 'disabled' : ''} aria-pressed="${a === j}" class="${reveal ? (j === q[2] ? 'y' : j === a ? 'n' : '') : a === j ? 'pick' : ''}"><b>${reveal && j === q[2] ? '✓' : reveal && j === a ? '✕' : 'ABC'[j]}</b><span>${opt(q, j)}</span></button>`).join('')}</div>`;
const extras = q => `${'speechSynthesis' in window ? `<button type="button" class="btn" id="hear">${u('hear')}</button>` : ''}${l !== 'en' && (q[3] ? qtr(q) : 1) ? `<label><input type="checkbox" id="showtr" ${show ? 'checked' : ''}>${u('show')}</label>` : ''}`;
const mockSize = () => bank && c === 'theory' ? [50, 57] : [Math.min(24, P[c].q.length), P[c].mockMin];
function facts() {
  const x = P[c]; $('#exam').innerHTML = x.exam.map(([k, v, m]) => `<div><dt>${u(k)}</dt><dd>${P.ui[v] ? u(v) : /^[A-Z]/.test(v) ? v : `<bdi>${num(v)}</bdi>`}${m ? ' ' + u(m) : ''}</dd></div>`).join('');
  $('#examnote').textContent = D()?.note[c] || x.note; $('#mockgo').hidden = !x.mockMin || !!mock; if (x.mockMin) { const [n, m] = mockSize(); $('#mockgo').innerHTML = `${u('mock')}<small>${num(n)} ${u('qs').toLowerCase()}, ${num(m)} ${u('min')}</small>`; }
}
function draw() {
  $('#tabs').innerHTML = COURSES.map(k => `<button type="button" id="tab-${k}" data-k="${k}" aria-pressed="${k === c}" ${mock ? 'disabled' : ''}>${u(P[k].key)}${bank ? ` <bdi class="cnt">${num(ALL(k).length)}</bdi>` : ''}</button>`).join('');
  $('#practice').dataset.course = c; $('#mode').innerHTML = ['pm', 'rc'].map(k => `<button type="button" data-m="${k}" aria-pressed="${(k === 'rc') === reading}" ${mock ? 'disabled' : ''}>${u(k)}</button>`).join(''); facts(); speaking(); const T = $('#topic'); T.hidden = !bank || !!mock || reading; if (bank) { T.innerHTML = `<option value="">${u('allt')}</option>` + P[c].topics.map(x => `<option value="${x[0]}">${tname(c, x[0])}</option>`).join(''); T.value = topic; } if (mock) return drawMock(); $('#steps').hidden = reading && !(les && les.quiz); if (reading && !(les && les.quiz)) return les ? drawLesson() : drawLessons();
  const qs = Q(c), i = pos[c], n = qs.length, a = ans[c];
  road(qs.map((q, j) => a[j] == null ? '' : a[j] === q[2] ? 'y' : 'n'), a.filter(v => v != null).length / n * 100, c);
  if (i >= n) return les ? lessonEnd(qs, a) : result(qs, a, false);
  const q = qs[i], p = a[i], d = p != null;
  $('#q').innerHTML = `${pic(q)}<h3>${both(qtext(q), qtr(q))}</h3>${options(q, p, d)}${d ? `<div class="why" dir="auto"><strong>${u(p === q[2] ? 'ok' : 'no')}</strong>${why(q)}${l !== 'en' && c !== 'eng' && !TQ(q) ? `<small class="tr">${u('notr')}</small>` : ''}</div>${after(q)}` : ''}<div class="row">${d ? `<button type="button" class="btn go" id="next">${u(i === n - 1 ? 'done' : 'next')}</button>` : ''}${extras(q)}</div>`; PICTURES.settle($('#q'));
}
$('#q').addEventListener('click', e => { const s = e.target.closest('[data-scene]'), b = e.target.closest('[data-say]'); if (s) PICTURES.click(s, u); if (b) { const t = new SpeechSynthesisUtterance(b.dataset.say); t.lang = 'en-GB'; t.rate = .92; speechSynthesis.cancel(); speechSynthesis.speak(t); } });
function drawMock() {
  const m = mock, n = m.qs.length, q = m.qs[m.i]; road(m.a.map(v => v == null ? '' : 'did'), m.i / n * 100, 'mock');
  $('#q').innerHTML = `<div class="clock"><span>${num(m.i + 1)} / ${num(n)}</span><span>${u('left')} <b id="clock" dir="ltr"></b></span></div>${pic(q)}<h3>${both(qtext(q), qtr(q))}</h3>${options(q, m.a[m.i], false)}<div class="row">${m.i ? `<button type="button" class="btn" id="back">${u('back')}</button>` : ''}<button type="button" class="btn go" id="mnext">${u(m.i === n - 1 ? 'done' : 'next')}</button><button type="button" class="btn quiet" id="leave">${u('leave')}</button></div>`; tock();
}
const tock = () => { if (!mock) return; const s = Math.max(0, Math.round((mock.end - Date.now()) / 1000)), e = $('#clock'); if (e) e.textContent = num(`${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); if (!s) finish(); };
function begin() { const [n, min] = mockSize(), qs = onePer(shuffle([...ALL(c)])).slice(0, n); reading = false; les = null; mock = { qs, a: qs.map(() => null), i: 0, end: Date.now() + min * 6e4 }; clock = setInterval(tock, 500); draw(); $('#practice').scrollIntoView(); }
function finish() { const m = mock; clearInterval(clock); mock = null; m.qs.forEach((q, j) => m.a[j] != null && note(q, m.a[j] === q[2])); pos[c] = 0; ans[c] = []; sets = {}; draw(); road(m.qs.map((q, j) => m.a[j] === q[2] ? 'y' : 'n'), 100, 'done'); result(m.qs, m.a, true); }
function result(qs, a, real) {
  const n = qs.length, bad = qs.filter((q, j) => a[j] !== q[2]), s = n - bad.length, need = Math.ceil(P[c].pass * n - 1e-9), weak = [...new Set(bad.map(q => q[1]))];
  $('#q').innerHTML = `<h3>${fill(u('score'), { s, t: n })}</h3>${real ? `<p class="verdict ${s >= need ? 'y' : 'n'}">${u(s >= need ? 'passed' : 'failed')} <span dir="ltr">(${num(need)} / ${num(n)})</span></p>` : ''}${weak.length ? `<h4>${u('weak')}</h4><ul class="weak">${weak.map(t => `<li>${tname(c, t)}</li>`).join('')}</ul>` : ''}${real && bad.length ? `<details class="bad"><summary>${u('review')}</summary>${bad.map(q => `<div><p>${both(qtext(q), qtr(q))}</p><p class="right"><b>✓</b> <span>${opt(q, q[2])}</span></p><p dir="auto">${why(q)}</p></div>`).join('')}</details>` : ''}<div class="row"><button type="button" class="btn" id="again">${u(bank ? 'newset' : 'again')}</button>${bank ? '' : `<a class="btn go" href="#pricing">${u('full')}</a>`}</div>`;
}
/* read and check: a few facts to read, then a quiz on the same facts */
const SIZE = 8;
function lessons() {
  const by = {}; const put = (t, x) => (by[t] ||= []).push(x);
  for (const q of ALL(c)) if (!q[8] && !/^say:/.test(q[6] || '')) put(bank ? q[1] : 'all', { id: q[0], q });
  if (bank) for (const [id, k, t, text, p] of bank.cards) if (k === c) put(t, { id, text, p });
  return (bank ? P[c].topics : [['all']]).filter(t => by[t[0]]).map(t => { const a = by[t[0]], out = []; for (let i = 0; i < a.length; i += SIZE) out.push(a.slice(i, i + SIZE)); if (out.length > 1 && out.at(-1).length < 4) { const x = out.pop(); out.at(-1).push(...x); } return [t[0], out]; });
}
const lname = t => t === 'all' ? u(P[c].key) : tname(c, t); let pool = {}; const known = x => (x.q ? [x.q] : pool[x.id] || []).some(q => stats[q[0]] === 1);
function drawLessons() {
  pool = {}; for (const q of ALL(c)) if (q[8]) (pool[q[8]] ||= []).push(q);
  $('#q').innerHTML = `<p class="soft">${u('rc2')}</p>` + lessons().map(([t, ls], k) => `<details class="lt" ${k ? '' : 'open'}><summary>${lname(t)}<bdi class="cnt">${num(ls.length)}</bdi></summary><div class="ll">${ls.map((x, i) => { const n = x.filter(known).length; return `<button type="button" data-les="${t}:${i}" class="${n === x.length ? 'y' : ''}">${fill(u('ls'), { n: i + 1 })}<small>${fill(u('kn1'), { a: n, b: x.length })}</small></button>`; }).join('')}</div></details>`).join('');
}
const openLesson = (t, i) => { les = { t, i, list: lessons().find(x => x[0] === t)[1], quiz: false }; draw(); $('#practice').scrollIntoView(); };
function drawLesson() {
  const x = les.list[les.i];
  $('#q').innerHTML = `<h3>${lname(les.t)} · ${fill(u('ls'), { n: les.i + 1 })}</h3><ol class="cards">${x.map(f => { const q = f.q, tr = l === 'bn' && !q && bank.fb[f.id]; return `<li>${q ? `${pic(q)}<p><b>${both(qtext(q), qtr(q))}</b></p><p class="right"><b>✓</b> <span>${opt(q, q[2])}</span></p><p class="soft" dir="auto">${why(q)}</p>${PICTURES.html(q[7] || PICTURES.free[q[0]], u)}` : `${/^s:/.test(f.p) ? PICTURES.html(f.p, u) : ''}<p><b>${both(f.text, tr)}</b></p>${/^s:/.test(f.p) ? '' : PICTURES.html(f.p, u)}`}</li>`; }).join('')}</ol><div class="row"><button type="button" class="btn go" id="ck">${u('ck')}</button><button type="button" class="btn" id="al">${u('al')}</button></div>`; PICTURES.settle($('#q'));
}
function quiz() { les.quiz = true; sets[c] = shuffle(les.list[les.i].map(f => f.q || pool[f.id][Math.random() * pool[f.id].length | 0])); ans[c] = []; pos[c] = 0; draw(); $('#practice').scrollIntoView(); }
function lessonEnd(qs, a) {
  const s = qs.filter((q, j) => a[j] === q[2]).length, more = les.i < les.list.length - 1;
  $('#q').innerHTML = `<h3>${fill(u('score'), { s, t: qs.length })}</h3>${s < qs.length ? `<ul class="weak">${qs.filter((q, j) => a[j] !== q[2]).map(q => `<li dir="auto">${why(q)}</li>`).join('')}</ul>` : ''}<div class="row">${more ? `<button type="button" class="btn go" id="nl">${u('nl')}</button>` : ''}<button type="button" class="btn" id="rag">${u('rag')}</button><button type="button" class="btn" id="ck">${u('ck')}</button><button type="button" class="btn quiet" id="al">${u('al')}</button></div>`;
}
$('#mode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; reading = b.dataset.m === 'rc'; les = null; sets = {}; ans[c] = []; pos[c] = 0; draw(); });
$('#q').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.les) { const [t, i] = b.dataset.les.split(':'); return openLesson(t, +i); }
  if (b.id === 'ck') quiz(); else if (b.id === 'al') { les = null; sets = {}; draw(); } else if (b.id === 'rag') openLesson(les.t, les.i); else if (b.id === 'nl') openLesson(les.t, les.i + 1);
});
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pick(b.dataset.k); $('#tab-' + c).focus(); } });
const pick = k => { if (mock) finish(); c = k; topic = ''; les = null; sets = {}; for (const x of COURSES) { if (bank) { ans[x] = []; pos[x] = 0; } } save('course', k); draw(); };
$('#topic').addEventListener('change', e => { topic = e.target.value; sets[c] = null; ans[c] = []; pos[c] = 0; draw(); });
$$('.board a[data-c]').forEach(a => a.addEventListener('click', () => pick(a.dataset.c)));
$('#mockgo').addEventListener('click', begin);
$('#q').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const id = b.id;
  if (b.dataset.o) { if (mock) { mock.a[mock.i] = +b.dataset.o; drawMock(); } else { const q = Q(c)[pos[c]]; ans[c][pos[c]] = +b.dataset.o; note(q, +b.dataset.o === q[2]); draw(); } ($('#next') || $('#mnext'))?.focus({ preventScroll: true }); }
  else if (id === 'next') { pos[c]++; draw(); } else if (id === 'again') { sets[c] = null; ans[c] = []; pos[c] = 0; draw(); }
  else if (id === 'mnext') { if (mock.i === mock.qs.length - 1) finish(); else { mock.i++; drawMock(); } } else if (id === 'back') { mock.i--; drawMock(); } else if (id === 'leave') finish();
  else if (id === 'hear') { const q = mock ? mock.qs[mock.i] : Q(c)[pos[c]], s = new SpeechSynthesisUtterance(qtext(q).replace('___', 'blank') + ' … ' + q[4].map((_, j) => optEn(q, j)).filter(o => !/^s:/.test(o)).join('. ')); s.lang = 'en-GB'; s.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(s); }
});
$('#q').addEventListener('change', e => { if (e.target.id === 'showtr') { show = e.target.checked; save('tr', show ? '1' : '0'); draw(); } });

/* ---------- topics ---------- */
function topics() {
  $('#cs').innerHTML = COURSES.map(k => `<div class="route ${k}"><h3>${HOST ? `<a href="${l === 'bn' ? '/bn' : ''}/courses/${{ theory: 'driving-theory', life: 'life-in-the-uk', eng: 'english-b1-b2' }[k]}">${u(P[k].key)}</a>` : u(P[k].key)}</h3><div class="stopsl">${P[k].topics.map(([id, name, fact]) => `<details><summary>${both(name, D()?.n[id]?.[0])}</summary><p ${k === 'eng' ? 'lang="en" dir="ltr"' : 'dir="auto"'}>${k === 'eng' ? fact : D()?.n[id]?.[1] || fact}</p></details>`).join('')}</div></div>`).join('');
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
/* account and pass */
async function call(method, path, body) { const x = await fetch('/api/' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) }); const d = await x.json().catch(() => ({})); if (!x.ok) throw d.error || 'net'; return d; }
const price = () => { if (cfg) $('#cost').textContent = '£' + (cfg.pence / 100).toFixed(2); $('#agree').hidden = !(cfg?.sale && me && !me.access); };
const day = d => new Intl.DateTimeFormat(l === 'en' ? 'en-GB' : l, { dateStyle: 'long' }).format(new Date(d));
function account() {
  const e = $('#acc'), f = (id, k, type, auto) => `<label for="${id}">${u(k)}<input id="${id}" type="${type}" autocomplete="${auto}" ${type === 'email' ? 'inputmode="email"' : ''} required></label>`; const m = $('#amsg'); m.textContent = say[0] && u(say[0]); m.className = say[1] ? 'bad' : '';
  if (!cfg) { e.innerHTML = `<p class="sub soft">Could not load your account just now. Please refresh the page.</p>`; return; }
  if (!cfg.accounts) { e.innerHTML = `<p class="sub soft">${u('er_off')}</p>`; return; }
  if (me) { e.innerHTML = `<p class="sub"><bdi>${me.email.replace(/[<>&"]/g, '')}</bdi></p><p class="sub"><b>${me.access ? me.until ? fill(u('act'), { d: day(me.until) }) : u('paidok') : u('noa')}</b></p><div class="row" style="margin-top:18px">${me.access ? '' : `<a class="btn go" href="#pricing">${u('r7')}</a>`}<button type="button" class="btn" data-a="out">${u('so')}</button></div><details><summary>${u('mine')}</summary><div class="row" style="margin-top:12px"><a class="btn" href="/api/export" download>${u('ex')}</a></div><form data-f="del">${f('dpw', 'sure', 'password', 'current-password')}<button class="btn">${u('del')}</button></form></details>`; return; }
  const V = { in: ['si', f('aem', 'em', 'email', 'username') + f('apw', 'pw', 'password', 'current-password')], up: ['su', f('aem', 'em', 'email', 'username') + f('apw', 'pw', 'password', 'new-password')], move: ['si', f('acd', 'cd', 'text', 'one-time-code')], ask: ['go', f('aem', 'em', 'email', 'username')], reset: ['sv', f('acd', 'cd', 'text', 'one-time-code') + f('apw', 'np', 'password', 'new-password')] }[view];
  e.innerHTML = `<form data-f="${view}">${V[1]}<div class="row"><button class="btn go">${u(V[0])}</button>${view === 'in' ? `<button type="button" class="btn quiet" data-a="up">${u('su')}</button>${cfg.reset ? `<button type="button" class="btn quiet" data-a="ask">${u('fg')}</button>` : ''}` : `<button type="button" class="btn quiet" data-a="in">${u('back')}</button>`}</div></form>`;
}
const tell = (k = '', bad = false) => { say = [k, bad]; };
async function enter(d) { me = d.user; pending = null; view = 'in'; tell(); await full(); account(); price(); draw(); }
async function full() {
  if (!me) { bank = null; sets = {}; return; } const mine = await call('GET', 'progress').catch(() => ({})); stats = { ...stats, ...mine }; save('stats', JSON.stringify(stats));
  if (me.access) bank = await call('GET', 'bank').catch(() => null); sets = {}; les = null; for (const k of COURSES) { ans[k] = []; pos[k] = 0; }
}
$('#acc').addEventListener('click', async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'out') { await call('POST', 'logout', {}).catch(() => { }); await enter({ user: null }); } else { view = a; tell(); account(); } });
$('#acc').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.dataset.f, v = id => $('#' + id)?.value, b = e.target.querySelector('button'); b.disabled = true; tell();
  try {
    if (f === 'in' || f === 'up') pending = { email: v('aem'), password: v('apw') };
    if (f === 'in' || f === 'move') { const d = await call('POST', 'login', { ...pending, code: v('acd') }); if (d.code) { view = 'move'; tell('sent'); } else await enter(d); }
    if (f === 'up') await enter(await call('POST', 'register', pending));
    if (f === 'ask') { pending = { email: v('aem') }; await call('POST', 'forgot', pending); view = 'reset'; tell('sent'); }
    if (f === 'reset') await enter(await call('POST', 'reset', { ...pending, code: v('acd'), password: v('apw') }));
    if (f === 'del') await enter(await call('DELETE', 'account', { password: v('dpw') }));
  } catch (x) { tell(P.ui['er_' + x] ? 'er_' + x : 'er_net', true); }
  const keep = v('aem'); account(); if (keep && $('#aem')) $('#aem').value = keep; $('#acc input')?.focus({ preventScroll: true });
});
$('#sub').addEventListener('click', async () => {
  const m = $('#msg'), put = k => { m.textContent = u(k); m.hidden = false; };
  // Sign up first, even before the pass is on sale, so the person can see the account step.
  if (!me) { if (!cfg?.accounts) return put('er_off'); view = 'up'; account(); $('#account').scrollIntoView(); return; }
  if (me.access) return put('paidok'); if (!cfg?.sale) return put('r8'); if (!$('#consent').checked) return put('er_consent');
  try { location.href = (await call('POST', 'checkout', { consent: true })).url; } catch { put('er_net'); }
});
if (!HOST) $$('.legal, .only').forEach(e => e.hidden = true); else {
  navigator.serviceWorker?.register('/sw.js').catch(() => { });
  let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('#install').hidden = false; $('#ios').hidden = true; });
  $('#install').addEventListener('click', async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; $('#install').hidden = true; });
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('#phone').hidden = true;
  const w = new URLSearchParams(location.search); if (COURSES.includes(w.get('course'))) { c = w.get('course'); if (w.has('mock')) addEventListener('passuk-ready', () => P[c].mockMin && begin(), { once: true }); }
}
async function boot() {
  // A single failed request (server restarting after a deploy, or a slow first start) must not switch accounts off for this visit.
  for (let i = 0; i < 4 && !cfg; i++) { try { const c = await call('GET', 'config'); if (typeof c.pence === 'number') cfg = c; } catch { } if (!cfg) await new Promise(r => setTimeout(r, 1500 * (i + 1))); }
  if (cfg?.accounts) me = (await call('GET', 'me').catch(() => ({}))).user || null;
  if (me && new URLSearchParams(location.search).has('paid')) { tell('waitp'); account(); for (let i = 0; i < 12 && !me.access; i++) { await new Promise(r => setTimeout(r, 1500)); me = (await call('GET', 'me').catch(() => ({}))).user || me; } tell(me.access ? 'paidok' : 'waitp'); history.replaceState(null, '', location.pathname + '#account'); }
  if (me) { await full(); draw(); } account(); price(); dispatchEvent(new Event('passuk-ready')); if (location.search.includes('course=')) $('#practice').scrollIntoView();
}

/* speaking tasks, with the pass */
let talk = 0; function speaking() {
  const e = $('#speak'); e.hidden = !(bank && c === 'eng' && !reading); if (e.hidden || mock) { e.innerHTML = ''; return; } if (e.dataset.l === l && e.innerHTML) return; e.dataset.l = l;
  e.innerHTML = `<h2>${u('spk')}</h2><p class="sub soft">${u('spk2')}</p><div class="spk">${bank.speaking.map(([lv, t, q, p, ph]) => `<details><summary lang="en" dir="ltr"><span class="lv">${lv}</span>${t}</summary><div lang="en" dir="ltr"><p><b>${q}</b></p><ul>${p.map(x => `<li>${x}</li>`).join('')}</ul><p>${ph.map(x => `“${x}”`).join(' ')}</p><button type="button" class="btn" data-talk>${u('two')}</button></div></details>`).join('')}</div>`;
}
$('#speak').addEventListener('click', e => { const b = e.target.closest('[data-talk]'); if (!b) return; clearInterval(talk); $$('[data-talk]').forEach(x => x.textContent = u('two')); const end = Date.now() + 12e4, go = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); b.textContent = num(`${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); if (!s) { clearInterval(talk); b.textContent = u('two'); } }; go(); talk = setInterval(go, 500); });
$('#menu').addEventListener('click', e => { const o = $('header').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); }); $('nav').addEventListener('click', () => { $('header').classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); });
const words = () => window.PassUK3D?.journey?.words([u('c1'), u('c2'), u('c3')], ['How are you?', u('reply')]);
document.addEventListener('passuk3d', () => { frame(); });
setLang(HOST && HOST.content !== 'en' ? HOST.content : load('lang', 'en')).then(boot);
const faces = ['800 40px "Anek Bangla"', '600 40px "Anek Bangla"'].flatMap(f => ['A', 'অ', 'ş', 'ع'].map(t => document.fonts.load(f + ',"Vazirmatn Variable"', t)));
Promise.race([Promise.all(faces).catch(() => { }), new Promise(r => setTimeout(r, 2500))]).then(() => add('vendor/three.min.js')).then(() => add('world.js')).catch(() => { }).then(() => { if (!window.PassUK3D?.journey) document.documentElement.classList.add('no3d'); words(); film(); });
})();
