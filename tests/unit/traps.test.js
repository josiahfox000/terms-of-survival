import './dict.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRAPS, trapById } from '../../src/core/traps/index.js';
import { ties, LIMIT } from '../../src/core/traps/base.js';
export const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const DT = 1 / 60, { smile, trash } = trapById;
const play = (run, f) => { while (!run.over && run.t < 100) run.step(DT, f(run)); return run; };
test('deaths a tenth of a second apart tie, and a chain of them does not', () => {
  assert.deepEqual(ties([['a', 5], ['b', 5.1], ['c', 4.95], ['d', 9]]), [['d'], ['b', 'a'], ['c']]);
  assert.deepEqual(ties([['a', Infinity], ['b', Infinity], ['c', 1]]), [['a', 'b'], ['c']]);
});
for (const T of TRAPS) for (const w of T.twists) test(`${T.id} ${w.id}: robots always finish it, it lasts, and nobody is favored`, () => {
  const wins = {}, rng = seeded(7), pids = ['a', 'b', 'c', 'd'], times = [];
  for (let i = 0; i < 200; i++) {
    const run = T.create({ pids, rng, lag: 0, twist: w.id });
    play(run, () => Object.fromEntries(pids.map((p) => [p, T.bot(run, p, rng)])));
    assert.ok(run.over && run.t <= LIMIT + 0.1); times.push(run.t);
    assert.deepEqual(run.ranking().flat().sort(), pids);
    if (run.ranking()[0].length === 1) wins[run.ranking()[0][0]] = (wins[run.ranking()[0][0]] || 0) + 1;
  }
  times.sort((a, b) => a - b); if (process.env.TIMES) console.log(T.id, w.id, 'seconds: short', times[20].toFixed(0), 'middle', times[100].toFixed(0), 'long', times[180].toFixed(0));
  assert.ok(times[100] >= 30, `middle one only lasts ${times[100]}`);
  for (const p of pids) assert.ok((wins[p] || 0) <= 80, `${p} won ${wins[p]}`);
});
const watching = (lag) => { const r = smile.create({ pids: ['a', 'b'], rng: seeded(3), lag }); while (r.eye.s !== 'watch') r.step(DT, {}); return r; };
const holdFor = (r, s) => { while (r.t - r.eye.from < s) r.step(DT, { a: { hold: 1 } }); };
test('Smile!: a third of a second to stop, plus the TV delay', () => {
  let r = watching(0); holdFor(r, 0.3); r.step(DT, {}); assert.equal(r.actors.a.strikes, 0);
  r = watching(0); holdFor(r, 0.4); assert.equal(r.actors.a.strikes, 1);
  r = watching(0.2); holdFor(r, 0.5); assert.equal(r.actors.a.strikes, 0);
});
test('Smile!: a fake turn never kills', () => {
  const r = smile.create({ pids: ['a', 'b'], rng: seeded(11) }); let fakes = 0;
  while (r.t < 89) { const s = r.eye.s; if (s === 'fake') fakes++; r.step(DT, { a: { hold: s !== 'watch' ? 1 : 0 } }); if (r.eye.s === 'fake') assert.equal(r.actors.a.strikes, 0); if (r.over) break; }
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
test('Trash Day: no taps is gone in 8 seconds, faster lasts longer, nobody lasts the whole clock', () => {
  const r = masher({ none: 0, slow: 4, fast: 7, max: 10, max2: 9.9 });
  const at = (p) => r.actors[p].diedAt ?? r.t;
  assert.ok(at('none') < 8); assert.ok(at('fast') > at('slow') + 5); assert.ok(r.t < LIMIT);
});
test('Trash Day: drumming 20 a second is no better than 10', () => {
  const r = masher({ a: 20, b: 10 });
  assert.ok(Math.abs((r.actors.a.diedAt ?? r.t) - (r.actors.b.diedAt ?? r.t)) < 1.5);
});
test('Smile!: one look costs one strike however long you hold, the second look is the end', () => {
  const r = watching(0); let looks = 0, last = null;
  while (r.actors.a.alive && r.t < 80) { if (r.eye.s === 'watch' && r.eye !== last) { last = r.eye; looks++; } r.step(DT, { a: { hold: 1 } }); assert.ok(r.actors.a.strikes <= looks); }
  assert.ok(!r.actors.a.alive); assert.equal(looks, 2);
});
test('Freshly Mopped: letting go the moment she turns is still safe', () => {
  const r = smile.create({ pids: ['a', 'b'], rng: seeded(3), twist: 'mopped' }); while (!r.over && r.t < 60) { const e = r.eye; r.step(DT, { a: { hold: e.s !== 'watch' || r.t - e.from < 0.25 ? 1 : 0 } }); }
  assert.equal(r.actors.a.strikes, 0); assert.ok(r.actors.a.done);
});
test('Sharing Is Caring: extra taps push the neighbor down', () => {
  const go = (twist) => { const r = trash.create({ pids: ['a', 'b'], twist, rng: seeded(2) }); let k = 0; while (r.t < 4) r.step(DT, { a: { taps: ++k % 6 === 0 ? 1 : 0 } }); return r.actors.b.h; };
  assert.ok(go('pass') < go('plain') - 0.1);
});
test('Quiet Hours: tapping on red hurts, stopping does not', () => {
  const r = trash.create({ pids: ['a', 'b'], twist: 'quiet', rng: seeded(2) }); let k = 0; while (!r.on()) r.step(DT, { a: { taps: ++k % 7 === 0 ? 1 : 0 }, b: { taps: k % 7 === 0 ? 1 : 0 } });
  const a = r.actors.a.h, b = r.actors.b.h; while (r.on()) r.step(DT, { a: { taps: ++k % 7 === 0 ? 1 : 0 } });
  assert.ok(r.actors.a.h < a - 0.15); assert.ok(r.actors.b.h > b - 0.02);
});
