import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trapById } from '../../src/core/traps/index.js';
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const DT = 1 / 60, { delivery, vacuum, human, drones } = trapById, AB = ['a', 'b'];
const go = (r, until, f = () => ({})) => { const ev = []; while (!until(r) && r.t < 95) { r.step(DT, f(r)); ev.push(...r.ev.splice(0).map((e) => ({ ...e, t: r.t }))); } return ev; };
test('Delivery: leaning all the way walks you off, and mirror sends you the other way', () => {
  for (const [twist, side] of [['plain', 1], ['mirror', -1]]) { const r = delivery.create({ pids: AB, rng: seeded(4), twist }); r.actors.b.x = -side * 40; go(r, () => r.over, () => ({ a: { tilt: 1 }, b: {} })); assert.ok(!r.actors.a.alive); assert.equal(r.actors.a.side, side); }
});
test('Delivery: the belt speeds up, turns around, and says so first', () => {
  const r = delivery.create({ pids: AB, rng: seeded(4) }), slow = r.fast(); let last = r.dir, warned = -9, turns = 0;
  while (r.t < 40) { for (const p of AB) Object.assign(r.actors[p], { x: p === 'a' ? -20 : 20, alive: true }); r.step(DT, {}); for (const e of r.ev.splice(0)) if (e.k === 'turn') warned = r.t; if (r.dir !== last) { last = r.dir; turns++; assert.ok(r.t - warned >= 0.8, `${r.t - warned}`); } }
  assert.ok(turns >= 4); assert.ok(r.fast() > slow * 2);
});
test('Delivery: a bump moves both people, and a box knocks you toward the machine', () => {
  let r = delivery.create({ pids: AB, rng: seeded(4) }); r.actors.a.x = -5; r.actors.b.x = 2; r.step(DT, { a: { tilt: 1 } }); assert.ok(r.actors.a.kick < 0 && r.actors.b.kick > 0);
  r = delivery.create({ pids: AB, rng: seeded(4) }); r.actors.a.x = 0; r.actors.b.x = 60; r.t = 1; r.belt = 15; r.dir = 1; r.boxes.push({ x: 0, at: 1, hit: {} }); r.step(DT, {}); assert.ok(r.actors.a.kick > 0); assert.equal(r.actors.b.kick, 0);
});
const hitOnce = (f, lag = 0) => { const r = vacuum.create({ pids: AB, rng: seeded(4), lag }); go(r, () => r.t > 5.2, f); return r.actors.a.strikes; };
test('Robo Vac: stand there and get zapped, jump and you are fine', () => { assert.ok(hitOnce(() => ({})) >= 1); assert.equal(hitOnce((r) => ({ a: { taps: r.eta('a') < 0.2 ? 1 : 0 } })), 0); });
test('Robo Vac: a hair late is forgiven, plus the TV delay, and no more', () => {
  const late = (by, lag) => hitOnce((r) => ({ a: { taps: r.actors.a.owed !== null && r.t - r.actors.a.owed >= by ? 1 : 0 } }), lag);
  assert.equal(late(0.06, 0), 0); assert.ok(late(0.15, 0) >= 1); assert.equal(late(0.15, 0.1), 0);
});
test('Robo Vac: beeps before every turn, and the second arm shows up after 25 seconds', () => {
  const r = vacuum.create({ pids: AB, rng: seeded(9) }); let last = r.dir, warned = -9, n = 0; const keep = () => { for (const p of AB) r.actors[p].safe = 999; };
  while (r.t < 40) { keep(); r.step(DT, {}); for (const e of r.ev.splice(0)) { if (e.k === 'turn') warned = r.t; if (e.k === 'grow') assert.ok(r.t >= 25); } if (r.dir !== last) { last = r.dir; n++; assert.ok(r.t - warned >= 0.8); } assert.equal(r.arms, r.t > 25.02 ? 2 : r.arms); }
  assert.ok(n >= 3);
});
test('Mind Your Head: the red arm only gets people who jump', () => {
  const run = (jump) => { const r = vacuum.create({ pids: AB, rng: seeded(4), twist: 'high' }); r.swap = 999; r.high = true; go(r, () => r.t > 9, () => ({ a: { taps: jump && r.eta('a') < 0.2 ? 1 : 0 } })); return r.actors.a.strikes; };
  assert.equal(run(false), 0); assert.ok(run(true) >= 1);
});
const answer = (twist, f) => { const r = human.create({ pids: AB, rng: seeded(6), twist }), kinds = []; go(r, () => r.over || r.round > 24, () => { const q = r.q; if (!q || q.done || r.t < q.from + q.look + 0.1) return {}; if (kinds.length < r.round) kinds.push(q.kind); return { a: { swipe: f(q, r.actors.a) }, b: {} }; }); return { r, kinds }; };
test("Prove You're Human: right answers live through every twist, tricks wait for round six", () => {
  for (const w of human.twists) { const { r } = answer(w.id, (q, a) => q.need[a.got]); assert.ok(r.actors.a.alive && !r.actors.a.strikes, w.id); assert.ok(!r.actors.b.alive || w.id === 'x'); }
  const r = human.create({ pids: AB, rng: seeded(6) }), kinds = new Set(); for (let i = 0; i < 5; i++) { r.ask(); assert.equal(r.q.kind, 'go'); } for (let i = 0; i < 60; i++) { r.ask(); kinds.add(r.q.kind); } assert.deepEqual([...kinds].sort(), ['go', 'none', 'opposite']);
});
test("Prove You're Human: the clock goes from 2 seconds to 0.6, and waits for a late TV", () => {
  const r = human.create({ pids: AB, rng: seeded(6) }); assert.equal(r.window(0), 2); assert.equal(r.window(60), 0.6);
  const L = human.create({ pids: AB, rng: seeded(6), lag: 0.3 }); go(L, () => L.q && L.t > L.q.until + 0.2); assert.ok(!L.q.done); L.step(DT, { a: { swipe: L.q.need[0] } }); go(L, () => L.q.done); assert.equal(L.actors.a.mark, 'yes'); assert.equal(L.actors.b.mark, 'no');
});
test('Memory Test: two quick swipes in a row both count', () => { const r = human.create({ pids: AB, rng: seeded(6), twist: 'memory' }); go(r, () => r.q && r.t > r.q.from + r.q.look); for (const d of r.q.need) r.step(DT, { a: { swipe: d } }); assert.equal(r.actors.a.did, 'yes'); });
const zone = (twist) => { const r = drones.create({ pids: AB, rng: seeded(6), twist }); r.step(DT, {}); return r; };
test('Drone Zone: shots fly opposite the pull, half a second apart', () => {
  const r = zone(); r.step(DT, { a: { shot: { ax: 0.5, ay: 0.5 } } }); assert.ok(r.shots[0].vx < 0 && r.shots[0].vy < 0);
  r.step(DT, { a: { shot: { ax: 0, ay: 1 } } }); assert.equal(r.shots.length, 1); while (r.t < 0.6) r.step(DT, {}); r.step(DT, { a: { shot: { ax: 0, ay: 1 } } }); assert.equal(r.shots.length, 2);
});
test('Drone Zone: you only hit your own, each new one is faster, and two visits is a pickup', () => {
  const r = zone(); while (r.t < 2) r.step(DT, {}); const a = r.actors.a, b = r.actors.b, was = a.drones[0].dur;
  r.shots.push({ p: 'b', x: a.drones[0].x, y: a.drones[0].y, vx: 0, vy: 0, t: 0 }); r.step(DT, {}); assert.equal(a.kills + b.kills, 0);
  r.shots = [{ p: 'a', x: a.drones[0].x, y: a.drones[0].y, vx: 0, vy: 0, t: 0 }]; r.step(DT, {}); assert.equal(a.kills, 1); assert.ok(a.drones[0].dur < was);
  const ev = go(r, () => r.over); assert.ok(ev.some((e) => e.k === 'zap')); assert.ok(ev.some((e) => e.k === 'die'));
});
