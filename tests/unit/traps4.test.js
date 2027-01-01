import './dict.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trapById } from '../../src/core/traps/index.js';
import { makeBoard, solve, trace, isWord } from '../../src/core/words.js';
import { rate } from '../../src/core/traps/mask.js';
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const DT = 1 / 60, { letters, mask, cliff } = trapById, P = ['a', 'b', 'c', 'd'], go = (r, until, f = () => ({})) => { const ev = []; while (!until(r) && r.t < 95) { r.step(DT, f(r)); ev.push(...r.ev.splice(0)); } return ev; };
const B = [...'CATSXDOGSXLIONXXZZZZXZZZZ'];
test('A word is a chain of touching letters, each used once', () => { assert.equal(trace(B, [0, 1, 2]), 'CAT'); assert.equal(trace(B, [0, 2, 1]), null); assert.equal(trace(B, [0, 1, 0]), null); assert.equal(trace(B, [0, 1, 99]), null); assert.equal(trace(B, 'nope'), null); assert.equal(trace(B, [0, 6, 2]), 'COT'); });
test('Real words count, nonsense and rude ones do not', () => { for (const w of ['CAT', 'PLANET', 'HOUSES']) assert.ok(isWord(w), w); for (const w of ['XQZ', 'CATX', 'SHIT']) assert.ok(!isWord(w), w); });
test('Every board has plenty to find', () => { const rng = seeded(3); for (let i = 0; i < 25; i++) { const { board, words } = makeBoard(rng); assert.equal(board.length, 25); assert.ok(words.size >= 50, `only ${words.size}`); assert.ok(Math.max(...[...words.keys()].map((w) => w.length)) >= 6); for (const [w, path] of words) assert.equal(trace(board, path), w); } assert.ok(solve(B).has('LION')); });
const exam = (twist) => { const r = letters.create({ pids: P, rng: seeded(5), twist }); r.board = B; r.gold = twist === 'gold' ? 1 : -1; return r; };
test('Last Words: longest wins, a tie goes to whoever was first, and a shorter word never replaces yours', () => {
  const r = exam('plain'); r.step(DT, { a: { word: [5, 6, 7] }, b: { word: [0, 1, 2] } }); r.step(DT, { c: { word: [5, 6, 7, 8] }, d: { word: [0, 1, 2, 3] } }); r.step(DT, { c: { word: [0, 1, 2] }, a: { word: [20, 21, 22] } }); assert.match(r.actors.a.tell.say, /NOT A WORD/); assert.equal(r.actors.c.best.w, 'DOGS'); r.actors.d.best.at += 1; assert.deepEqual(r.ranking()[0], ['c']); assert.deepEqual(r.ranking()[1], ['d']); go(r, () => r.over); assert.ok(r.t > 30 && r.t < 40); assert.deepEqual(r.living(), ['c']);
});
test('The gold letter is worth two, and nothing counts after the bell', () => { const r = exam('gold'); r.step(DT, { a: { word: [0, 1, 2] }, b: { word: [5, 6, 7, 8] } }); assert.deepEqual(r.ranking()[0], ['a']); go(r, () => r.state === 'show'); r.step(DT, { b: { word: [10, 11, 12, 13] }, c: { word: [0, 1, 2, 3] } }); assert.equal(r.actors.c.best, null); });
const ring = (twist = 'plain', n = 2) => { const r = mask.create({ pids: P.slice(0, n), rng: seeded(5), twist }); return r; }, wear = (r, p) => { Object.assign(r.masks[0], { at: p, got: -9 }); };
test('Breathe Easy: the mask scores faster and faster, and losing it starts you over', () => {
  assert.equal(rate(0), 1); assert.equal(rate(3), 2); assert.equal(rate(9), 8); const r = ring(); wear(r, 'a'); r.actors.b.x = 600; r.actors.a.x = 40; go(r, () => r.t > 3); const one = r.actors.a.pts; go(r, () => r.t > 6); assert.ok(r.actors.a.pts - one > one * 1.8); assert.equal(r.actors.b.pts, 0);
});
test('Breathe Easy: a punch in range steals it, one from across the room does not', () => {
  const r = ring(); wear(r, 'a'); Object.assign(r.actors.a, { x: 300 }); Object.assign(r.actors.b, { x: 500, face: -1 }); r.step(DT, { b: { shot: {} } }); assert.equal(r.masks[0].at, 'a'); r.actors.b.x = 330; r.actors.b.punch = -9; r.step(DT, { b: { shot: {} } }); assert.equal(r.masks[0].at, 'b'); assert.ok(r.actors.a.stun > r.t); r.actors.a.stun = 0; r.step(DT, { a: { shot: {} } }); assert.equal(r.masks[0].at, 'b', 'a moment to get away first');
});
test('Breathe Easy: you can jump to every platform', () => { const r = ring(); Object.assign(r.actors.a, { x: 130 }); r.masks[0].x = 600; for (const y of [248, 172]) { r.step(DT, { a: { taps: 1 } }); go(r, () => r.actors.a.ground); assert.equal(r.actors.a.y, y); } r.step(DT, { a: { ay: 1 } }); go(r, () => r.actors.a.ground && r.actors.a.y > 172); assert.equal(r.actors.a.y, 248); });
const drive = (r, at) => go(r, () => r.state === 'show' || r.over, () => Object.fromEntries(Object.entries(at).map(([p, x]) => [p, { taps: r.state === 'go' && r.pos(r.t - r.from) >= x ? 1 : 0 }])));
test('Self Driving: closer is better, over the edge is nothing, never braking is nothing', () => { const r = cliff.create({ pids: P, rng: seeded(5) }); drive(r, { a: 97, b: 80, c: 100.5 }); const A = r.actors; assert.ok(A.a.last > A.b.last && A.b.last > 0); assert.equal(A.c.last, 0); assert.equal(A.d.last, 0); assert.ok(A.d.fell); });
test('Self Driving: four drives add up, and TV delay is taken off', () => { const r = cliff.create({ pids: P, rng: seeded(5), lag: 0.2 }); let n = 0; while (!r.over) { const k = r.drive; drive(r, { a: 99, b: 90, c: 85, d: 70 }); n++; go(r, () => r.drive !== k || r.over); } assert.equal(n, 4); assert.deepEqual(r.ranking()[0], ['a']); const q = cliff.create({ pids: ['a'], rng: seeded(5), lag: 0.2 }); go(q, () => q.state === 'go' && q.pos(q.t - q.from - 0.2) >= 99); q.step(DT, { a: { taps: 1 } }); assert.ok(q.actors.a.gap !== null && q.actors.a.gap < 1.2); });
test('Black Ice: you keep sliding after the tap', () => { const r = cliff.create({ pids: ['a', 'b'], rng: seeded(5), twist: 'ice' }); drive(r, { a: 99, b: 80 }); assert.ok(r.actors.a.fell); assert.ok(r.actors.b.stop > 83); });
test('Breathe Easy: the top ledge, where the mask starts, can be reached from the floor', () => { const r = ring(); Object.assign(r.actors.a, { x: 320 }); Object.assign(r.masks[0], { at: 'b' }); for (const y of [218, 142]) { r.step(DT, { a: { taps: 1 } }); go(r, () => r.actors.a.ground); assert.equal(r.actors.a.y, y); } });
test('Making a letter board is quick enough not to freeze the TV', () => { const rng = seeded(9), t = performance.now(); for (let i = 0; i < 20; i++) makeBoard(rng); const ms = (performance.now() - t) / 20; console.log(`board: ${ms.toFixed(0)} ms`); assert.ok(ms < 250, `${ms} ms`); });
test('Breathe Easy: stealing shoves the crowd back, and somebody usually gets a good long run', () => {
  const r = ring('plain', 4); wear(r, 'a'); Object.assign(r.actors.a, { x: 300 }); Object.assign(r.actors.b, { x: 330, face: -1 }); Object.assign(r.actors.c, { x: 360 }); r.step(DT, { b: { shot: {} } }); assert.ok(r.actors.c.stun > r.t && r.actors.c.vx > 0);
  const long = []; for (const n of [4, 8]) for (let i = 0; i < 30; i++) { const pids = [...'abcdefgh'].slice(0, n), rng = seeded(i * 7 + 3), q = mask.create({ pids, rng, twist: 'plain' }); let top = 0; while (!q.over) { q.step(DT, Object.fromEntries(pids.map((p) => [p, mask.bot(q, p, rng)]))); for (const p of pids) top = Math.max(top, q.actors[p].held); } long.push(top); }
  const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1]; console.log(`longest run, middle game: 4 players ${mid(long.slice(0, 30)).toFixed(1)}s, 8 players ${mid(long.slice(30)).toFixed(1)}s`); assert.ok(mid(long.slice(30)) > 4);
});
