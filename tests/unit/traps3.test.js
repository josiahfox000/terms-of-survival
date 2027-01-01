import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trapById } from '../../src/core/traps/index.js';
import { SWAT, CX, CY } from '../../src/core/traps/potato.js';
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const DT = 1 / 60, { potato, lights, raft, nap } = trapById, P4 = ['a', 'b', 'c', 'd'];
const go = (r, until, f = () => ({})) => { const ev = []; while (!until(r) && r.t < 95) { r.step(DT, f(r)); ev.push(...r.ev.splice(0).map((e) => ({ ...e, t: r.t }))); } return ev; };
const held = (twist, n = 4) => { const r = potato.create({ pids: P4.slice(0, n), rng: seeded(5), twist }); go(r, () => r.cells.length); return { r, c: r.cells[0], p: r.cells[0].at }; };
const flick = (r, from, to) => { const a = r.pos(from), b = r.pos(to); return { [from]: { shot: { ax: b.x - a.x, ay: b.y - a.y } } }; };
test('Hot Potato: a flick goes to the person it points at, and only the holder can throw', () => {
  for (const to of P4) { const { r, c, p } = held(); if (to === p) continue; go(r, () => r.t - c.got > 0.2); r.step(DT, flick(r, P4.find((q) => q !== p), p)); assert.equal(c.at, p); r.step(DT, flick(r, p, to)); assert.equal(c.to, to); go(r, () => c.at); assert.equal(c.at, to); }
});
test('Hot Potato: a well-timed tap swats it back, mashing does not', () => {
  for (const mash of [false, true]) { const { r, c, p } = held(), to = P4.find((q) => q !== p); go(r, () => r.t - c.got > 0.2); r.step(DT, flick(r, p, to)); let back = false; go(r, () => c.at || c.to === p, () => { const tap = mash || (r.lands, c.lands - r.t < SWAT * 0.5); return { [to]: { taps: tap ? 1 : 0 } }; }); back = c.to === p; if (!mash) assert.ok(back); }
  const { r, c, p } = held(), to = P4.find((q) => q !== p); go(r, () => r.t - c.got > 1.5, () => ({ [to]: { taps: 1 } })); r.step(DT, { ...flick(r, p, to), [to]: { taps: 1 } }); go(r, () => c.at || c.to === p, () => ({ [to]: { taps: 1 } })); assert.equal(c.at, to);
});
test('Hot Potato: holding it costs a strike, then the game; nobody blows up the instant they catch it', () => {
  const r = potato.create({ pids: ['a', 'b'], rng: seeded(5) }), ev = go(r, () => r.over); assert.ok(ev.some((e) => e.k === 'zap')); assert.ok(ev.some((e) => e.k === 'die'));
  const h = held(), to = P4.find((q) => q !== h.p); h.c.fuse = h.r.t + 0.6; go(h.r, () => h.r.t - h.c.got > 0.2); h.r.step(DT, flick(h.r, h.p, to)); go(h.r, () => h.c.at); const t = h.r.t; go(h.r, () => h.r.actors[to].strikes); assert.ok(h.r.t - t >= 0.7);
});
test('No Returns: it cannot go back to whoever threw it', () => { const { r, c, p } = held('returns'), to = P4.find((q) => q !== p); go(r, () => r.t - c.got > 0.2); r.step(DT, flick(r, p, to)); go(r, () => c.at); go(r, () => r.t - c.got > 0.2); r.step(DT, flick(r, to, p)); assert.ok(c.to && c.to !== p); });
const dark = (twist, at = 30) => { const r = lights.create({ pids: ['a', 'b'], rng: seeded(5), twist }); r.hunters.forEach((h) => { h.x = at; }); return r; };
test('Lights Out: sprinting next to the robot gets you caught, creeping does not, and far away you can run', () => {
  const near = (v) => { const r = dark('plain'); go(r, () => r.t > 2.5, () => { r.hunters[0].x = r.actors.a.x + 3; return { a: { tilt: v } }; }); return r.actors.a.strikes; }; assert.ok(near(1) >= 1); assert.equal(near(0.12), 0);
  const r = dark('plain'); go(r, () => r.t > 3, () => { r.hunters[0].x = 90; return { a: { tilt: 0.8 } }; }); assert.equal(r.actors.a.strikes, 0);
});
test('Lights Out: the robot heads for the loudest person', () => { const r = dark('plain', 80); go(r, () => r.t > 3, () => ({ a: { tilt: 1 }, b: {} })); assert.ok(r.hunters[0].x < 65); });
test('Thunder hides every sound', () => { const r = dark('storm'); go(r, () => r.loud()); const t = r.t; go(r, () => !r.loud(), () => { r.hunters[0].x = r.actors.a.x; return { a: { tilt: 1 } }; }); assert.ok(r.t - t > 1.5); assert.equal(r.actors.a.strikes, 0); });
test('Group Project: weight on one side tips it that way, and somebody who just leans goes in', () => {
  const r = raft.create({ pids: P4, rng: seeded(5) }); for (const p of P4) r.actors[p].x = 70; go(r, () => r.t > 0.7); assert.ok(r.lean > 0.05); const q = raft.create({ pids: P4, rng: seeded(5) }); go(q, () => !q.actors.a.alive || q.t > 12, () => ({ a: { tilt: 1 } })); assert.ok(!q.actors.a.alive);
});
test('A secret deal pays one step when somebody else falls in, and never for falling in yourself', () => {
  const mk = () => { const r = raft.create({ pids: P4, rng: seeded(5) }); r.actors.a.deal = 99; return r; };
  let r = mk(); r.actors.b.x = 150; r.step(DT, {}); assert.deepEqual(r.bonus, { a: 1 }); assert.ok(!r.actors.a.deal); r = mk(); r.actors.a.x = 150; r.step(DT, {}); assert.deepEqual(r.bonus, {});
});
const ward = (twist, n = 3, lag = 0) => nap.create({ pids: P4.slice(0, n), rng: seeded(5), twist, lag });
test('Nighty Night: you take turns in order, and a tap when it is not your turn does nothing', () => {
  const r = ward(), turns = []; go(r, () => turns.length === 7, () => { if (r.state === 'aim' && turns.length === r.turn) turns.push(r.who); const o = P4.find((p) => p !== r.who); return { [o]: { taps: 1 }, ...(r.state === 'aim' && r.t - r.from > 0.3 && { [r.who]: { taps: 1 } }) }; });
  assert.deepEqual(turns.slice(0, 3), r.order); assert.deepEqual(turns.slice(3, 6), r.order);
});
test('Nighty Night: the meter swings all the way both ways, right is a wallop and left is a love tap', () => {
  const r = ward(); go(r, () => r.state === 'aim'); let lo = 1, hi = 0; for (let t = r.t; t < r.t + 4; t += DT) { const m = r.meter(t); lo = Math.min(lo, m); hi = Math.max(hi, m); } assert.ok(lo < 0.01 && hi > 0.99); assert.ok(r.power(1) >= r.power(0) * 8);
});
test('Nighty Night: four phases, and only the person who lands the last whack wins', () => {
  const r = ward(), seen = new Set(); go(r, () => r.over, () => { seen.add(r.phase()); return r.state === 'aim' && r.meter() > 0.8 ? { [r.who]: { taps: 1 } } : {}; }); assert.deepEqual([...seen].slice(0, 4), [0, 1, 2, 3]);
  assert.equal(r.hit.pid, r.winner); assert.deepEqual(r.ranking()[0], [r.winner]); assert.equal(r.living().length, 1); const g = r.gains(); assert.equal(g[r.winner], 5); assert.equal(Object.values(g).filter((x) => x === 2).length, 2);
});
test('Light Sleeper: a tiny tap wakes him up', () => { const r = ward('light'); r.sleepy = 40; go(r, () => r.state === 'aim'); r.step(DT, { [r.who]: { taps: 1 } }); go(r, () => r.state !== 'swing'); assert.ok(r.sleepy < 40); });
const { bombs } = trapById;
const sky = (twist) => bombs.create({ pids: P4, rng: seeded(5), twist }), lanes = (s) => s.bombs.map((b) => b.lane).sort((a, b) => a - b), toward = (r, x) => ({ tilt: Math.max(-1, Math.min(1, (x - r.actors.a.x) / 4)) });
test('Incoming: what goes up comes down in the same spots, a few seconds later', () => {
  for (const twist of ['plain', 'ripple', 'double', 'mirror']) { const r = sky(twist); go(r, () => r.state === 'show'); const up = r.shows.map(lanes), t = r.t, down = []; go(r, () => down.length === up.length || r.t > 30, () => { if (r.state === 'fall' && r.drops !== down.at(-1)) down.push(r.drops); return {}; }); assert.ok(r.t - t > 3); assert.deepEqual(down.map((d) => [...d].sort((a, b) => a - b)), twist === 'mirror' ? up.map((u) => u.map((l) => 9 - l).sort((a, b) => a - b)) : up); }
});
test('Incoming: one hit is bye bye, standing in the gap is safe', () => {
  const r = sky('plain'); go(r, () => r.state === 'boom' && r.wave === 1, () => { const c = r.coming(); if (!c) return {}; const gap = [...Array(10).keys()].find((l) => !c.includes(l)); r.actors.b.x = c[0] * 10 + 5; return { a: toward(r, gap * 10 + 5) }; }); assert.ok(r.actors.a.alive); assert.ok(!r.actors.b.alive);
});
test('Incoming: somebody with a perfect memory can reach the gap every time', () => {
  for (const twist of ['plain', 'double', 'mirror', 'ripple']) { const r = sky(twist); go(r, () => r.t > 40 || !r.actors.a.alive, () => { r.actors.b.alive = true; r.over = false; const c = r.coming(); if (!c || r.state === 'show' || r.state === 'boom') return {}; const g = [...Array(10).keys()].filter((l) => !c.includes(l)).map((l) => l * 10 + 5).sort((x, y) => Math.abs(x - r.actors.a.x) - Math.abs(y - r.actors.a.x))[0]; return { a: toward(r, g) }; }); assert.ok(r.actors.a.alive, twist); }
});
