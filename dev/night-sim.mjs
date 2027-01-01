// Whole nights, robots only, no drawing: how long do they take, and does anything get stuck?
import { createNight } from '../src/core/night.js';
import { TRAPS } from '../src/core/traps/index.js';
import '../tests/unit/dict.js';
const mins = [], wins = {};
for (let i = 0; i < 30; i++) { const n = createNight({ traps: TRAPS }); let now = 1000; n.tick(now); n.demo(8); const seen = new Set(); while (n.phase !== 'ending' && now < 3e6) { now += 16; n.tick(now, {}); n.drain(); n.view(); if (n.trap) seen.add(n.trap.id); } if (n.phase !== 'ending' || seen.size !== 6) throw new Error(`stuck in ${n.phase} with ${[...seen]}`); mins.push(now / 60000); }
mins.sort((a, b) => a - b); console.log('30 nights finished, all six traps each. Minutes:', mins[0].toFixed(1), 'to', mins[29].toFixed(1));
