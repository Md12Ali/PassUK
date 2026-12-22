'use strict';
// Usage: BANK_KEY=... node server/build-bank.js <folder with theory.js, life.js, english.js, speaking.js>
const fs = require('node:fs'), path = require('node:path'), { FILE, seal } = require('./bank');
const dir = path.resolve(process.argv[2] || 'bank-source'), key = process.env.BANK_KEY;
if (!key || Buffer.from(key, 'base64').length !== 32) { console.error('Set BANK_KEY to 32 random bytes in base64'); process.exit(1); }
const out = { q: {}, bn: {}, speaking: require(path.join(dir, 'speaking.js')) };
for (const [course, file, p] of [['theory', 'theory.js', 'T'], ['life', 'life.js', 'L'], ['eng', 'english.js', 'E']]) out.q[course] = require(path.join(dir, file)).map(([topic, q, opts, why, bq, bw], i) => {
  const id = p + (i + 1), at = (i * 7 + 2) % 3, order = [1, 2]; if (i % 2) order.reverse(); order.splice(at, 0, 0); // right answer is written first in the source, then moved
  if (bq) out.bn[id] = [bq, 0, bw]; return [id, topic, at, q, order.map(j => opts[j]), why];
});
fs.writeFileSync(FILE, seal(out, key)); console.log(Object.entries(out.q).map(([k, v]) => k + ' ' + v.length).join(', '), '| speaking', out.speaking.length);
