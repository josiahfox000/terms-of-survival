import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNight, MS } from '../../src/core/night.js';
import { baseRun } from '../../src/core/traps/base.js';
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// a stand-in trap: people die in the order they sit, one each half second
const stub = (id) => ({ id, name: id, verb: 'GO', control: 'tap', death: 'ash', bot: () => ({ taps: 1 }),
  create({ pids }) { const r = baseRun(pids, 'ash', () => ({ got: 0 })); r.step = (dt, inp) => { r.t += dt; pids.forEach((p, i) => { r.actors[p].got += inp[p]?.taps || 0; if (r.t > 0.5 * (i + 1)) r.kill(p); }); r.settle(); }; return r; } });
const SIX = ['t1', 't2', 't3', 't4', 't5', 't6'].map(stub);
const setup = (people = 2, bots = 0, traps = SIX) => {
  const n = createNight({ rng: seeded(5), traps, most: 6, goal: 999 }); let now = 1000; const who = ['josiah', 'paige', 'rachel', 'jackson', 'benji', 'chloe', 'juliet', 'hutch'];
  const g = { n, get now() { return now; }, inputs: {},
    run(ms, each) { for (let t = 0; t < ms; t += 50) { now += 50; n.tick(now, g.inputs); each?.(); } },
    until(ph, max = 400000) { for (let t = 0; t < max; t += 50) { if (n.phase === ph) return; now += 50; n.tick(now, g.inputs); } throw new Error(`never got to ${ph}, stuck in ${n.phase}`); },
    say: (pid, m) => n.intent(pid, m, now) };
  for (let i = 0; i < people; i++) { g.say('p' + i, { t: 'join' }); g.say('p' + i, { t: 'pick', who: who[i] }); }
  for (let i = 0; i < bots; i++) n.addBots(1);
  return g;
};
const start = (g) => { for (const p of g.n.players.values()) if (!p.bot) g.say(p.pid, { t: 'ready', on: true }); g.until('teach'); };
test('a robot gives up its character to a person, and a person never does', () => {
  const g = setup(1, 7); g.say('p9', { t: 'join' }); g.say('p9', { t: 'pick', who: 'hutch' });
  const all = [...g.n.players.values()];
  assert.equal(all.length, 8); assert.equal(all.find((p) => p.who === 'hutch').pid, 'p9'); assert.equal(new Set(all.map((p) => p.who)).size, 8);
  g.say('p9', { t: 'pick', who: 'josiah' }); assert.equal(g.n.players.get('p9').who, 'hutch');
});
test('one person needs at least one robot', () => {
  let g = setup(1); g.say('p0', { t: 'ready', on: true }); g.run(9000); assert.equal(g.n.phase, 'lobby');
  g = setup(1, 1); start(g);
});
test('every trap once, the sixth is double, and no sabotage after it', () => {
  const g = setup(2, 1); start(g); const seen = [], phases = [];
  let last = ''; while (g.n.phase !== 'ending') { g.run(50); if (g.n.phase !== last) { last = g.n.phase; phases.push(last + g.n.round); if (last === 'play') { seen.push(g.n.trap.id); assert.equal(g.n.double, seen.length === 6); } } }
  assert.deepEqual([...seen].sort(), ['t1', 't2', 't3', 't4', 't5', 't6']); assert.notDeepEqual(seen, ['t1', 't2', 't3', 't4', 't5', 't6']);
  assert.equal(phases.filter((p) => p.startsWith('sabotage')).length, 5); assert.ok(!phases.includes('sabotage5'));
  assert.ok(g.n.winner);
});
test('teaching lasts ten seconds', () => { const g = setup(2); start(g); const t = g.now; g.until('count'); assert.ok(Math.abs(g.now - t - 10000) <= 100); });
test('sabotage: 12 seconds or until all picked, and the room is never told the target', () => {
  const g = setup(3); start(g); g.until('sabotage'); let t = g.now;
  g.say('p0', { t: 'sab', to: 'p1' }); const v = g.n.view();
  assert.equal(v.players.find((p) => p.pid === 'p0').picked, true); assert.ok(!JSON.stringify(v).match(/"to"|target/));
  g.say('p0', { t: 'sab', to: 'p2' }); // first answer stands
  g.say('p1', { t: 'sab', to: null }); g.run(200); assert.equal(g.n.phase, 'sabotage');
  g.say('p2', { t: 'sab', to: null }); g.run(1500); assert.notEqual(g.n.phase, 'sabotage'); assert.ok(g.now - t < 3000);
  assert.deepEqual(g.n.hits.map((h) => [h.from, h.to]), [['p0', 'p1']]);
  g.until('sabotage'); t = g.now; g.until('sabshow', 20000); 
}, );
test('with nobody answering, sabotage closes at 12 seconds', () => { const g = setup(2); start(g); g.until('sabotage'); const t = g.now; while (g.n.phase === 'sabotage') g.run(50); assert.ok(Math.abs(g.now - t - 12000) <= 100); });
test('robots go for whoever is in front', () => {
  const g = setup(2, 1); start(g); g.until('sabotage'); g.n.players.get('p0').step = 20; g.say('p0', { t: 'sab', to: null }); g.say('p1', { t: 'sab', to: null }); g.run(4000);
  const b = [...g.n.players.values()].find((p) => p.bot); if (b.sabs < 3) assert.equal(g.n.hits[0].to, 'p0');
});
test('somebody who drops mid-trap is played by a robot and comes back with their own steps', () => {
  const g = setup(3); start(g); g.until('sabotage'); const p = g.n.players.get('p1'); p.step = 9; p.sabs = 1;
  g.n.presence('p1', false, g.now); g.until('play'); g.run(300); assert.ok(g.n.run.actors.p1.got > 0);
  g.until('sabotage'); const s = p.step; g.n.presence('p1', true, g.now); g.say('p1', { t: 'join' });
  assert.equal(g.n.players.get('p1').step, s); assert.ok(p.sabs <= 1); assert.equal(g.n.players.get('p1').who, 'paige');
});
test('a late joiner starts at the next trap, level with last place, with one sabotage, even over a robot', () => {
  const g = setup(2, 6); start(g); g.until('play'); g.say('late', { t: 'join' }); g.say('late', { t: 'pick', who: 'hutch' });
  assert.ok(!g.n.run.actors.late); g.until('sabotage'); for (const p of g.n.players.values()) p.step = p.bot && p.who === 'hutch' ? 30 : 12; g.n.players.get('p1').step = 4;
  g.say('p0', { t: 'sab', to: null }); g.say('p1', { t: 'sab', to: null });
  for (const p of g.n.players.values()) if (p.bot) p.sabs = 0;
  g.until('teach'); const q = g.n.players.get('late');
  assert.equal(q.step, 4); assert.equal(q.sabs, 1); assert.equal([...g.n.players.values()].filter((p) => p.who === 'hutch').length, 1); assert.equal(g.n.players.size, 8);
  g.until('play'); assert.ok(g.n.run.actors.late);
});
test('a tie for first is settled by mashing', () => {
  const g = setup(2); start(g); g.until('results'); while (g.n.round < 5) g.run(50); g.until('results');
  g.n.players.get('p0').step = g.n.players.get('p1').step = 20; g.inputs = { p0: { taps: 0 }, p1: { taps: 0 } };
  g.until('mashoff'); g.run(8600 + MS.sprint, () => { g.inputs.p1 = { taps: g.inputs.p1.taps + (Math.floor(g.now / 50) % 4 === 0 ? 1 : 0) }; });
  assert.equal(g.n.phase, 'ending'); assert.equal(g.n.winner, 'p1');
});
test('play again keeps the people and starts everybody at the house', () => {
  const g = setup(2, 1); start(g); g.until('ending'); g.run(3000); g.say('p0', { t: 'again' });
  assert.equal(g.n.phase, 'lobby'); assert.equal(g.n.players.size, 3); for (const p of g.n.players.values()) { assert.equal(p.step, 0); assert.equal(p.sabs, 3); }
  start(g);
});
test('once every real person is out, the robots are sped up', () => {
  const g = setup(1, 7); start(g); g.until('play'); while (g.n.run.actors.p0.alive) g.run(50);
  const t = g.now; while (g.n.phase === 'play') g.run(50); assert.ok(g.now - t < 1200, `${g.now - t}`);
});
test('old taps do not count when a trap starts', () => {
  const g = setup(2); g.inputs = { p0: { taps: 500 } }; start(g); g.until('play'); g.run(200); assert.equal(g.n.run.actors.p0.got, 0);
  g.inputs = { p0: { taps: 503 } }; g.run(100); assert.equal(g.n.run.actors.p0.got, 3);
});
test('a frozen TV does not skip ahead inside a trap', () => {
  const g = setup(2); start(g); g.until('play'); const t = g.n.run.t; g.n.tick(g.now + 60000, {}); assert.ok(g.n.run.t - t <= 0.26);
});
test('everybody dying at once still gives everybody steps', () => {
  const T = stub('x'); T.create = ({ pids }) => { const r = baseRun(pids, 'ash', () => ({})); r.step = (dt) => { r.t += dt; if (r.t > 1) pids.forEach(r.kill); r.settle(); }; return r; };
  const g = setup(3, 0, [T]); start(g); g.until('results'); for (const p of g.n.players.values()) assert.equal(p.step, 8);
});
test('with only two traps a night is still six rounds, never the same trap twice running, never the same twist until all are used', () => {
  const two = [stub('a'), stub('b')].map((t) => ({ ...t, twists: [1, 2, 3, 4].map((i) => ({ id: t.id + i, name: t.id + i })) }));
  const g = setup(2, 0, two); start(g); const seen = []; let r = -1;
  while (g.n.phase !== 'ending') { if (g.n.round !== r) { r = g.n.round; seen.push([g.n.trap.id, g.n.twist.id]); } g.run(50); }
  assert.equal(seen.length, 6); assert.equal(new Set(seen.map((s) => s[1])).size, 6); for (let i = 1; i < 6; i++) assert.notEqual(seen[i][0], seen[i - 1][0]);
});
test('with nine traps, a night is six different ones, and the three it skipped are in the next night', () => {
  const nine = Array.from({ length: 9 }, (_, i) => stub('n' + i)), g = setup(2, 0, nine), night = () => { start(g); const ids = g.n.order.map((t) => t.id); g.until('ending'); g.run(3000); g.say('p0', { t: 'again' }); return ids; };
  const a = night(), b = night(); assert.equal(a.length, 6); assert.equal(new Set(a).size, 6); assert.equal(new Set(b).size, 6); for (const t of nine) assert.ok(a.includes(t.id) || b.includes(t.id), `${t.id} never came up`);
});
