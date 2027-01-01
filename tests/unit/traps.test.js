import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRAPS, trapById } from '../../src/core/traps/index.js';
import { ties, LIMIT } from '../../src/core/traps/base.js';
export const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const DT = 1 / 60, { smile, trash } = trapById;
const play = (run, f) => { while (!run.over && run.t < 70) run.step(DT, f(run)); return run; };
test('deaths a tenth of a second apart tie, and a chain of them does not', () => {
  assert.deepEqual(ties([['a', 5], ['b', 5.1], ['c', 4.95], ['d', 9]]), [['d'], ['b', 'a'], ['c']]);
  assert.deepEqual(ties([['a', Infinity], ['b', Infinity], ['c', 1]]), [['a', 'b'], ['c']]);
});
for (const T of TRAPS) test(`${T.id}: robots always finish it, inside 60 seconds, and nobody is favored`, () => {
  const wins = {}, rng = seeded(7), pids = ['a', 'b', 'c', 'd'];
  for (let i = 0; i < 200; i++) {
    const run = T.create({ pids, rng, lag: 0 });
    play(run, () => Object.fromEntries(pids.map((p) => [p, T.bot(run, p, rng)])));
    assert.ok(run.over && run.t <= LIMIT + 0.1);
    assert.deepEqual(run.ranking().flat().sort(), pids);
    if (run.ranking()[0].length === 1) wins[run.ranking()[0][0]] = (wins[run.ranking()[0][0]] || 0) + 1;
  }
  for (const p of pids) assert.ok((wins[p] || 0) <= 80, `${p} won ${wins[p]}`);
});
const watching = (lag) => { const r = smile.create({ pids: ['a', 'b'], rng: seeded(3), lag }); while (r.eye.s !== 'watch') r.step(DT, {}); return r; };
const holdFor = (r, s) => { while (r.t - r.eye.from < s) r.step(DT, { a: { hold: 1 } }); };
test('Smile!: a third of a second to stop, plus the TV delay', () => {
  let r = watching(0); holdFor(r, 0.3); r.step(DT, {}); assert.ok(r.actors.a.alive);
  r = watching(0); holdFor(r, 0.4); assert.ok(!r.actors.a.alive);
  r = watching(0.2); holdFor(r, 0.5); assert.ok(r.actors.a.alive);
});
test('Smile!: a fake turn never kills', () => {
  const r = smile.create({ pids: ['a', 'b'], rng: seeded(11) }); let fakes = 0;
  while (r.t < 59) { const s = r.eye.s; if (s === 'fake') fakes++; r.step(DT, { a: { hold: s !== 'watch' ? 1 : 0 } }); if (r.eye.s === 'fake') assert.ok(r.actors.a.alive); if (r.over) break; }
  assert.ok(fakes > 0); assert.ok(r.actors.a.done);
});
test('Smile!: finishers in order, then the living by distance, then the dead by distance', () => {
  const r = smile.create({ pids: ['a', 'b', 'c', 'd', 'e', 'f'], rng: seeded(1) });
  Object.assign(r.actors.a, { done: 30 }); Object.assign(r.actors.b, { done: 25 });
  Object.assign(r.actors.c, { x: 10 }); Object.assign(r.actors.d, { x: 50 });
  Object.assign(r.actors.e, { x: 90, alive: false, diedAt: 5 }); Object.assign(r.actors.f, { x: 20, alive: false, diedAt: 50 });
  assert.deepEqual(r.ranking(), [['b'], ['a'], ['d'], ['c'], ['e'], ['f']]);
});
const masher = (rates) => { const pids = Object.keys(rates), acc = {}; const r = trash.create({ pids }); play(r, () => Object.fromEntries(pids.map((p) => { acc[p] = (acc[p] || 0) + rates[p] * DT; const n = Math.floor(acc[p]); acc[p] -= n; return [p, { taps: n }]; }))); return r; };
test('Trash Day: no taps is gone in 8 seconds, faster lasts longer, nobody lasts the minute', () => {
  const r = masher({ none: 0, slow: 4, fast: 7, max: 10, max2: 9.9 });
  const at = (p) => r.actors[p].diedAt ?? r.t;
  assert.ok(at('none') < 8); assert.ok(at('fast') > at('slow') + 5); assert.ok(r.t < 60);
});
test('Trash Day: drumming 20 a second is no better than 10', () => {
  const r = masher({ a: 20, b: 10 });
  assert.ok(Math.abs((r.actors.a.diedAt ?? r.t) - (r.actors.b.diedAt ?? r.t)) < 1.5);
});
