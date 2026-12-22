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
// tr/<language>.txt: one line per question, id|question|why. The question is empty for the English course, which stays in English.
const all = Object.values(out.q).flat().map(q => q[0]), tdir = path.join(dir, 'tr');
if (fs.existsSync(tdir)) for (const f of fs.readdirSync(tdir).filter(f => f.endsWith('.txt'))) {
  const t = out.tr[f.slice(0, -4)] ||= {}; for (const line of fs.readFileSync(path.join(tdir, f), 'utf8').split('\n').filter(Boolean)) { const [id, q, why, extra] = line.split('|'); if (!all.includes(id) || !why || extra !== undefined || (!q && id[0] !== 'E')) throw Error(`${f}: ${line}`); t[id] = [q || 0, 0, why.trim()]; }
  const miss = all.filter(id => !t[id]); if (miss.length) console.log(`${f}: ${miss.length} questions still explained in English only`);
}
fs.writeFileSync(FILE, seal(out, key)); console.log(Object.entries(out.q).map(([k, v]) => k + ' ' + v.length).join(', '), '| speaking', out.speaking.length, '| languages', Object.keys(out.tr).join(' '));
