// The night is a race: it ends when somebody reaches the bunker, not after a set number of traps.
import './dict.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNight } from '../../src/core/night.js';
import { TRAPS } from '../../src/core/traps/index.js';
import { TRAIL } from '../../src/core/trail.js';
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
for (const k of [2, 5, 8]) test(`${k} players: about eleven traps, none twice, double on the last stretch, and it stops when somebody gets there`, () => {
  const counts = []; for (let i = 0; i < 6; i++) { const n = createNight({ rng: seeded(40 + i), traps: TRAPS }); let now = 1000, was = ''; const seen = []; n.tick(now); n.demo(k); while (n.phase !== 'ending') { now += 16; n.tick(now, {}); n.drain(); if (n.phase !== was) { was = n.phase; if (was === 'teach') { seen.push(n.trap.id); assert.ok(!n.there()); assert.equal(n.double, n.near() || seen.length === 14); } } } assert.equal(new Set(seen).size, seen.length); assert.ok(n.there() || seen.length === 14); assert.equal(n.players.get(n.winner).step, Math.max(...[...n.players.values()].map((p) => p.step))); counts.push(seen.length); }
  counts.sort((a, b) => a - b); assert.ok(counts[0] >= 8, counts.join()); assert.ok(TRAIL === 60);
});
test('traps skipped one night open the next', () => { const n = createNight({ rng: seeded(3), traps: TRAPS }); let now = 1000; const night = () => { const seen = []; let was = ''; n.demo(2); while (n.phase !== 'ending') { now += 16; n.tick(now, {}); n.drain(); if (n.phase !== was) { was = n.phase; if (was === 'teach') seen.push(n.trap.id); } } n.lobby(); return seen; }; n.tick(now); const a = night(), missed = TRAPS.map((t) => t.id).filter((id) => !a.includes(id)), b = night(); assert.deepEqual(b.slice(0, missed.length).sort(), missed.sort()); assert.equal(new Set(b).size, b.length); });
