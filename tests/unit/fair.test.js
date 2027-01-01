// Cheap tricks that used to win, and unfair things that used to happen. They should stay fixed.
import './dict.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trapById, TRAPS } from '../../src/core/traps/index.js';
import { GOAL } from '../../src/core/goals.js';
import { createNight, MS } from '../../src/core/night.js';
import { baseRun } from '../../src/core/traps/base.js';
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }, DT = 1 / 60;
// me against three robots. How often am I alone in first?
const versus = (id, twist, me, games = 60, opts = {}) => { const T = trapById[id], rng = seeded(21), pids = ['me', 'b', 'c', 'd']; let won = 0; for (let i = 0; i < games; i++) { const run = T.create({ pids, rng, twist, ...opts }), mem = {}; while (!run.over) run.step(DT, Object.fromEntries(pids.map((p) => [p, p === 'me' ? me(run, mem, rng) : T.bot(run, p, rng)]))); if (run.ranking()[0].includes('me')) won++; } return won / games; };
const say = (t, s) => { if (process.env.TIMES) console.log(t, s); };
// somebody with normal reflexes: sees things late, and the phone adds a bit
const late = (rng, a, b) => a + rng() * (b - a);
test('Robo Vac: mashing loses, and timing your jumps is worth it', () => {
  for (const w of ['plain', 'double', 'nervous', 'battery']) { const m = versus('vacuum', w, (r, s) => { s.n = (s.n || 0) + 10 * DT; if (s.n < 1) return { taps: 0 }; s.n--; return { taps: 1 }; }), h = versus('vacuum', w, (r, s, rng) => { const e = r.eta('me'); if (r.inAir('me')) { s.at = null; return {}; } s.at ??= 0.27 + (rng() - 0.5) * 0.24; return { taps: r.t >= r.off && e < s.at ? 1 : 0 }; }); say(`vacuum ${w}`, `masher ${m} timer ${h}`); assert.ok(m <= 0.3, `mashing wins ${m} of ${w}`); if (w !== 'battery') assert.ok(h > m, `timing ${h}, mashing ${m} in ${w}`); }
});
test('Incoming!: walking to the gap early and standing there does not work', () => {
  for (const w of ['plain', 'double', 'mirror', 'ripple']) { const v = versus('bombs', w, (r) => { const c = r.coming(); if (r.state !== 'show' || !c) return {}; const a = r.actors.me, free = [...Array(10).keys()].filter((i) => !c.includes(i)).map((i) => i * 10 + 5).sort((x, y) => Math.abs(x - a.x) - Math.abs(y - a.x)); return { tilt: Math.max(-1, Math.min(1, (free[0] - a.x) / 6)) }; }); say(`bombs ${w} early walker`, v); assert.ok(v <= 0.1, `${w}: ${v}`); }
});
test('Smile!: somebody with normal reflexes can make it', () => {
  for (const w of ['plain', 'burst']) { const v = versus('smile', w, (r, s, rng) => { if (s.eye !== r.eye) { s.eye = r.eye; s.react = late(rng, 0.3, 0.53); } const k = r.t - r.eye.from; return { hold: r.eye.s === 'watch' ? k < s.react : k > s.react }; }); say(`smile ${w} person`, v); assert.ok(v > 0.1 && v < 0.9, `${w}: ${v}`); }
});
test('Hot Potato: nobody blows up without a moment to throw', () => {
  const T = trapById.potato, rng = seeded(9); let quick = 0, all = 0;
  for (const w of T.twists) for (let g = 0; g < 30; g++) { const pids = [...'abcdefgh'].slice(0, 2 + (g % 7)), run = T.create({ pids, rng, twist: w.id }); while (!run.over) { const had = {}; for (const c of run.cells) if (c.at) had[c.at] = Math.max(had[c.at] || 0, run.t - c.got); /* some people hold two */ run.step(DT, Object.fromEntries(pids.map((p) => [p, T.bot(run, p, rng)]))); for (const e of run.ev.splice(0)) if (e.k === 'blast') { all++; if ((had[e.pid] ?? 0) < 0.33) quick++; } } }
  assert.ok(all > 300); assert.equal(quick, 0);
});
test('Hot Potato: on a slow TV, a swat just after the catch still counts', () => {
  const at = (lag) => { const r = trapById.potato.create({ pids: ['a', 'b'], rng: seeded(4), lag }); while (!r.cells.length) r.step(DT, {}); const c = r.cells[0], p = c.at, q = p === 'a' ? 'b' : 'a', o = r.pos(q), m = r.pos(p); while (r.t - c.got < 0.2) r.step(DT, {}); r.step(DT, { [p]: { shot: { ax: o.x - m.x, ay: o.y - m.y } } }); while (c.at !== q) r.step(DT, {}); for (let i = 0; i < 5; i++) r.step(DT, {}); r.ev.length = 0; r.step(DT, { [q]: { taps: 1 } }); return r.ev.some((e) => e.k === 'swat'); };
  assert.equal(at(0), false); assert.equal(at(0.15), true);
});
test('Nighty Night: no seat is hopeless and none is a sure thing', () => {
  for (const k of [4, 8]) { const T = trapById.nap, rng = seeded(31), pids = [...'abcdefgh'].slice(0, k), W = Array(k).fill(0), N = 400; for (let i = 0; i < N; i++) { const r = T.create({ pids, rng }); while (!r.over) r.step(DT, Object.fromEntries(pids.map((p) => [p, T.bot(r, p, rng)]))); W[r.order.indexOf(r.winner)]++; } say(`nap seats ${k}`, W.map((x) => Math.round((100 * x) / N)).join(' ')); assert.ok(Math.max(...W) / N < 0.5, W.join()); assert.ok(Math.min(...W) / N > 0.01, W.join()); }
});
test('Cruise Control usually speeds up at the cliff', () => { const rng = seeded(8); let fast = 0; for (let i = 0; i < 200; i++) { const r = trapById.cliff.create({ pids: ['a', 'b'], rng, twist: 'cruise' }); if (r.sway < 0) fast++; for (let s = 0.1; s < r.T; s += 0.1) assert.ok(r.pos(s) > r.pos(s - 0.1)); } assert.ok(fast > 110 && fast < 160, `${fast}`); });
test('every trap says what the goal is', () => { for (const t of TRAPS) assert.ok(GOAL[t.id]?.length > 10 && GOAL[t.id].length < 76, t.id); });
// ---------- the night
const WHO = ['josiah', 'paige', 'rachel', 'jackson', 'benji'];
const stub = (id, twists) => ({ id, name: id, verb: 'GO', control: 'tap', death: 'ash', twists, bot: () => ({}), create({ pids }) { const r = baseRun(pids, 'ash', () => ({})); r.step = (dt) => { r.t += dt; pids.forEach((p, i) => { if (r.t > i + 1) r.kill(p); }); r.settle(); }; return r; } });
const game = (k, traps = [1, 2, 3, 4, 5, 6].map((i) => stub('t' + i))) => { const n = createNight({ rng: seeded(5), traps, most: 6, goal: 999 }); let now = 1000; const g = { n, say: (p, m) => n.intent(p, m, now), run(ms) { for (let t = 0; t < ms; t += 50) n.tick((now += 50), {}); }, until(f) { for (let t = 0; t < 8000; t++) { if (f()) return; n.tick((now += 50), {}); } throw new Error('stuck in ' + n.phase); }, get now() { return now; } }; for (let i = 0; i < k; i++) { g.say('p' + i, { t: 'join' }); g.say('p' + i, { t: 'pick', who: WHO[i] }); } return g; };
const ready = (g, ...L) => L.forEach((p) => g.say(p, { t: 'ready', on: true }));
test('dead people get one guess at the winner, worth a step', () => {
  const g = game(5); ready(g, 'p0', 'p1', 'p2', 'p3', 'p4'); g.until(() => g.n.phase === 'play'); g.say('p4', { t: 'bet', to: 'p3' }); assert.equal(g.n.players.get('p4').bet, null);
  g.until(() => !g.n.run.actors.p0.alive); const me = () => g.n.view().players.find((p) => p.pid === 'p0'); assert.ok(me().mayBet); g.say('p0', { t: 'bet', to: 'p0' }); assert.equal(g.n.players.get('p0').bet, null); g.say('p0', { t: 'bet', to: 'p4' }); g.say('p0', { t: 'bet', to: 'p3' }); assert.equal(g.n.players.get('p0').bet, 'p4'); assert.ok(me().bet && !me().mayBet);
  g.until(() => !g.n.run.actors.p1.alive); g.say('p1', { t: 'bet', to: 'p2' }); g.until(() => !g.n.run.actors.p2.alive); g.say('p2', { t: 'bet', to: 'p4' }); assert.equal(g.n.players.get('p2').bet, null); // only two left: too easy
  g.until(() => g.n.phase === 'results'); assert.equal(g.n.gained.p0, 4); assert.equal(g.n.gained.p1, 4); assert.deepEqual(Object.keys(g.n.guessed), ['p0']); assert.equal(g.n.players.get('p0').bet, null);
});
test('the phone knows who got you last time', () => { const g = game(2); ready(g, 'p0', 'p1'); g.until(() => g.n.phase === 'sabotage'); g.say('p0', { t: 'sab', to: 'p1' }); g.say('p1', { t: 'sab', to: null }); g.until(() => g.n.phase === 'sabshow'); g.until(() => g.n.phase === 'sabotage'); const V = g.n.view().players; assert.equal(V.find((p) => p.pid === 'p1').by, 'p0'); assert.equal(V.find((p) => p.pid === 'p0').by, undefined); });
test('no snitching screen once everybody is out of snitches', () => { const g = game(2); ready(g, 'p0', 'p1'); let times = 0, was = ''; g.until(() => { if (g.n.phase === 'sabotage' && was !== 'sabotage') { times++; g.say('p0', { t: 'sab', to: 'p1' }); g.say('p1', { t: 'sab', to: 'p0' }); } was = g.n.phase; return g.n.phase === 'ending'; }); assert.equal(times, 3); });
test('the winner runs to the bunker before the ending', () => { const g = game(2); ready(g, 'p0', 'p1'); g.until(() => g.n.phase === 'sprint' || g.n.phase === 'ending'); assert.equal(g.n.phase, 'sprint'); assert.ok(g.n.winner); const t = g.now; g.until(() => g.n.phase === 'ending'); assert.ok(g.now - t >= MS.sprint - 60); });
test('space starts without somebody who wandered off, and they can join later', () => { const g = game(3); ready(g, 'p0', 'p1'); g.run(9000); assert.equal(g.n.phase, 'lobby'); g.n.skip(); assert.equal(g.n.phase, 'intro'); assert.ok(!g.n.players.get('p2').seat); g.until(() => g.n.phase === 'teach'); assert.ok(g.n.players.get('p2').seat); });
test('a quick blink of the last living phone does not fast-forward the trap', () => { const slow = (id) => { const t = stub(id); t.create = ({ pids }) => { const r = baseRun(pids, 'ash', () => ({})); r.step = (dt) => { r.t += dt; if (r.t > 60) r.over = true; }; return r; }; return t; }; const g = game(2, [slow('t1')]); ready(g, 'p0', 'p1'); g.until(() => g.n.phase === 'play'); for (const p of ['p0', 'p1']) g.n.presence(p, false, g.now); const t = g.n.run.t; g.run(3000); assert.ok(g.n.run.t - t < 3.2, `${g.n.run.t - t}`); });
test('a new phone can take over for one that died, with the same steps', () => { const g = game(2); ready(g, 'p0', 'p1'); g.until(() => g.n.phase === 'results'); g.n.presence('p1', false, g.now); const s = g.n.players.get('p1'), step = s.step; g.say('p9', { t: 'join' }); g.say('p9', { t: 'pick', who: 'paige' }); assert.equal(g.n.players.get('p9').who, 'paige'); g.until(() => g.n.phase === 'teach'); assert.ok(g.n.players.get('p9').seat); assert.ok(!g.n.players.has('p1')); assert.ok(Math.abs(g.n.players.get('p9').step - step) <= 2); });
test('a twist that needs three people sits out with two', () => { const T = stub('t1', [{ id: 'x', name: 'X', tip: 'X' }, { id: 'y', name: 'Y', tip: 'Y', min: 3 }]); const g = game(2, [T, stub('t2')]); ready(g, 'p0', 'p1'); const seen = new Set(); g.until(() => { if (g.n.phase === 'teach' && g.n.trap.id === 't1') seen.add(g.n.twist.id); return g.n.phase === 'ending'; }); assert.deepEqual([...seen], ['x']); });
