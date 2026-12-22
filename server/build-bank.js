'use strict';
// Usage: BANK_KEY=... node server/build-bank.js <folder with theory.js, life.js, english.js, speaking.js>
const fs = require('node:fs'), path = require('node:path'), { FILE, seal } = require('./bank');
const dir = path.resolve(process.argv[2] || 'bank-source'), key = process.env.BANK_KEY;
if (!key || Buffer.from(key, 'base64').length !== 32) { console.error('Set BANK_KEY to 32 random bytes in base64'); process.exit(1); }
const SEE = fs.existsSync(path.join(dir, 'pictures.js')) ? require(path.join(dir, 'pictures.js')) : {}; // pictures for older questions, by id: [with the question, after the answer]
const out = { q: {}, tr: {}, speaking: require(path.join(dir, 'speaking.js')) };
for (const [course, file, p] of [['theory', 'theory.js', 'T'], ['life', 'life.js', 'L'], ['eng', 'english.js', 'E']]) out.q[course] = [file, file.replace('.js', '2.js')].filter(f => fs.existsSync(path.join(dir, f))).flatMap(f => require(path.join(dir, f))).map(([topic, q, opts, why, bq, bw, before = '', after = ''], i) => {
  const id = p + (i + 1), at = (i * 7 + 2) % 3, order = [1, 2]; if (i % 2) order.reverse(); order.splice(at, 0, 0); // right answer is written first in the source, then moved
  if (bw) (out.tr.bn ||= {})[id] = [bq || 0, 0, bw]; const v = SEE[id] || []; return [id, topic, at, q, order.map(j => opts[j]), why, before || v[0] || '', after || v[1] || ''];
});
// facts/*.txt: tables that become several questions each, plus reading cards. Row: [..., group, template] so the site can translate the frame.
out.cards = []; out.fb = {}; let g = 0;
if (fs.existsSync(path.join(dir, 'facts'))) { const n = { theory: 0, life: 0, eng: 0 }, P = { theory: 'G', life: 'H', eng: 'J' }; for (const f of require('./make-questions')(path.join(dir, 'facts'))) {
  const group = 'f' + ++g; if (f.text) out.cards.push([group, f.course, f.topic, f.text, f.pic]); if (f.bn) out.fb[group] = f.bn;
  for (const q of f.qs) { if (!q.pre && !q.o[0].startsWith('s:') && !/^(True or false|Which statement|Which of these)/.test(q.q) && out.q[f.course].some(x => x[3] === q.q)) continue; // already asked in the hand-written set
    const k = n[f.course]++, at = q.at ?? (k * 5 + (k / 3 | 0)) % 3, w = q.o.map((_, j) => j); if (q.at == null) { const rest = k % 2 ? [2, 1] : [1, 2]; rest.splice(at, 0, 0); w.splice(0, 3, ...rest); } out.q[f.course].push([P[f.course] + (k + 1), f.topic, at, q.q, w.map(j => String(q.o[j])), q.why || f.text, q.pre || '', q.post || '', group, q.tm || 0]); }
} }
// tr/<language>.txt: one line per question, id|question|why. The question is empty for the English course, which stays in English.
const all = Object.values(out.q).flat().map(q => q[0]), tdir = path.join(dir, 'tr');
if (fs.existsSync(tdir)) for (const f of fs.readdirSync(tdir).filter(f => f.endsWith('.txt'))) {
  const t = out.tr[f.slice(0, -4)] ||= {}; for (const line of fs.readFileSync(path.join(tdir, f), 'utf8').split('\n').filter(Boolean)) { const [id, q, why, extra] = line.split('|'); if (!all.includes(id) || !why || extra !== undefined || (!q && id[0] !== 'E')) throw Error(`${f}: ${line}`); t[id] = [q || 0, 0, why.trim()]; }
  const miss = all.filter(id => !t[id] && !/^[GHJ]/.test(id)); if (miss.length) console.log(`${f}: ${miss.length} questions still explained in English only`);
}
fs.writeFileSync(FILE, seal(out, key)); console.log(Object.entries(out.q).map(([k, v]) => k + ' ' + v.length).join(', '), '| speaking', out.speaking.length, '| languages', Object.keys(out.tr).join(' '));
