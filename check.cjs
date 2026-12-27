// node check.cjs : plays every possible set of answers and checks the content tables.
const assert = require('assert');
const { TYPES, QUESTIONS, rank, byId } = require('./src/data.js');
const n = QUESTIONS.length, total = 4 ** n, count = {}, mains = {}, sec = {};
for (const { a, who } of QUESTIONS) {
  assert(byId(who) && a.every(x => x[1] !== who), who);
  assert.equal(a.length, 4);
  for (const [, ...ids] of a) {
    assert.equal(new Set(ids).size, 3);
    ids.forEach(id => assert(byId(id), id));
    mains[ids[0]] = (mains[ids[0]] || 0) + 1;
    sec[ids[1]] = (sec[ids[1]] || 0) + 2; sec[ids[2]] = (sec[ids[2]] || 0) + 1;
  }
}
for (const t of TYPES) {
  assert.equal(mains[t.id], 3, t.id);
  assert(byId(t.buddy) && byId(t.clash) && t.buddy !== t.clash && t.buddy !== t.id && t.clash !== t.id, t.id);
}
for (let i = 0; i < total; i++) {
  const id = rank(Array.from({ length: n }, (_, k) => (i >> (2 * k)) & 3))[0];
  count[id] = (count[id] || 0) + 1;
}
for (const t of TYPES) console.log(t.id.padEnd(11), (100 * (count[t.id] || 0) / total).toFixed(1).padStart(5) + '%', 'second/third points', sec[t.id] || 0);
for (const t of TYPES) {
  const p = 100 * count[t.id] / total;
  assert(p > 5 && p < 12, `${t.id} comes up ${p.toFixed(1)}% of the time`);
}
console.log('ok', total, 'plays');
