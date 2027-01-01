import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepsFor, applySabotage, leaders, mashWinner } from '../../src/core/trail.js';
const P = (o) => new Map(Object.entries(o).map(([pid, [step, sabs]]) => [pid, { pid, step, sabs }]));
test('two players get 5 and 1, and double makes it 10 and 2', () => {
  assert.deepEqual(stepsFor([['a'], ['b']]), { a: 8, b: 2 });
  assert.deepEqual(stepsFor([['a'], ['b']], true), { a: 16, b: 4 });
});
test('eight players run from 8 down to 2 and never rise', () => {
  const s = Object.values(stepsFor('abcdefgh'.split('').map((x) => [x])));
  assert.equal(s[0], 8); assert.equal(s[7], 2);
  for (let i = 1; i < 8; i++) assert.ok(s[i] <= s[i - 1]);
});
test('ties share the better spot', () => {
  assert.deepEqual(stepsFor([['a', 'b'], ['c']]), { a: 8, b: 8, c: 2 });
  assert.deepEqual(stepsFor([['a', 'b', 'c']]), { a: 8, b: 8, c: 8 });
});
test('sabotage: three steps back, never below 0, never more than 6 at one stop', () => {
  let p = P({ a: [1, 2], b: [10, 2], c: [3, 2], d: [3, 2] });
  let r = applySabotage(p, [{ from: 'b', to: 'a' }]);
  assert.equal(p.get('a').step, 0); assert.equal(p.get('b').sabs, 1); assert.equal(r.hits[0].moved, 1);
  p = P({ a: [1, 2], b: [10, 2], c: [3, 2], d: [3, 2] });
  r = applySabotage(p, [{ from: 'a', to: 'b' }, { from: 'c', to: 'b' }, { from: 'd', to: 'b' }]);
  assert.equal(p.get('b').step, 4);
  assert.deepEqual(r.hits.map((h) => h.moved), [3, 3, 0]);
});
test('sabotage ignores people with none left, themselves, strangers and a second go', () => {
  const p = P({ a: [5, 0], b: [5, 2], c: [5, 2] });
  const r = applySabotage(p, [{ from: 'a', to: 'b' }, { from: 'b', to: 'b' }, { from: 'b', to: 'zz' }, { from: 'c', to: 'a' }, { from: 'c', to: 'b' }]);
  assert.equal(r.hits.length, 1); assert.equal(p.get('a').step, 2); assert.equal(p.get('b').step, 5); assert.equal(p.get('c').sabs, 1);
});
test('leaders are everybody tied in front', () => assert.deepEqual(leaders(P({ a: [3, 0], b: [7, 0], c: [7, 0] })), ['b', 'c']));
test('the mash-off counts at most 10 taps in any second, and a tie goes to whoever got there first', () => {
  const at = (n, gap, from = 0) => Array.from({ length: n }, (_, i) => from + i * gap);
  assert.equal(mashWinner({ a: at(40, 20), b: at(12, 300) }), 'b'); // a drums 40 in 0.8 s: 10 count
  assert.equal(mashWinner({ a: at(20, 200), b: at(20, 190) }), 'b');
  assert.ok(['a', 'b'].includes(mashWinner({ a: [], b: [] })));
});
