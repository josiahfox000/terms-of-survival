// Out for Delivery. Tilt to walk. The belt wants to feed you to a packing machine, and there is one at each end.
import { baseRun } from './base.js';
export const EDGE = 100, WALK = 78, WARN = 0.9, NEAR = 9, FALLING = 1;
const clamp = (v, k = 1) => Math.max(-k, Math.min(k, v));
export default {
  id: 'delivery', name: 'OUT FOR DELIVERY', verb: 'TILT TO WALK', control: 'tilt', death: 'boxed',
  twists: [
    { id: 'plain', name: 'STANDARD SHIPPING', tip: 'STAY ON THE BELT. IT SPEEDS UP AND TURNS AROUND.' },
    { id: 'rush', name: 'RUSH ORDER', tip: 'THE BELT CHANGES ITS MIND ALL THE TIME.' },
    { id: 'fragile', name: 'HANDLE WITH CARE', tip: 'IT IS RAINING BOXES. WATCH FOR THE SHADOWS!' },
    { id: 'mini', name: 'SMALL PACKAGE', tip: 'THE MACHINES KEEP CREEPING CLOSER.' },
    { id: 'mirror', name: 'RETURN TO SENDER', tip: 'TILT LEFT TO GO RIGHT. TILT RIGHT TO GO LEFT.' },
  ],
  create({ pids, rng, twist = 'plain' }) {
    let i = 0; const spots = pids.map((_, k) => k).sort(() => rng() - 0.5);
    const run = baseRun(pids, 'boxed', () => ({ x: pids.length < 2 ? 0 : -60 + (120 * spots[i++]) / (pids.length - 1), v: 0, kick: 0, dizzy: 0, tilt: 0 }));
    const gap = () => (twist === 'rush' ? 1.7 + rng() * 1.5 : 4 + rng() * 3.5);
    Object.assign(run, { twist, belt: 0, dir: rng() < 0.5 ? -1 : 1, turn: 3 + gap(), rung: false, boxes: [], roll: 0, edge: EDGE });
    let drop = 4, bumped = {};
    run.fast = () => (twist === 'mirror' ? 11 : 15) + (twist === 'mini' ? 0.9 : twist === 'rush' ? 2.1 : twist === 'fragile' ? 1.1 : 1.6) * run.t;
    run.step = (dt, inputs) => {
      run.t += dt;
      if (!run.rung && run.t > run.turn - WARN) { run.rung = true; run.emit('turn', { dir: -run.dir }); }
      if (run.t > run.turn) { run.dir *= -1; run.rung = false; run.turn = run.t + gap(); }
      run.belt += clamp(run.dir * run.fast() - run.belt, 150 * dt); run.roll += run.belt * dt;
      if (twist === 'mini') run.edge = Math.max(42, EDGE - Math.max(0, run.t - 4) * 1.15);
      if (run.t > drop) { drop = run.t + (twist === 'fragile' ? 0.55 + rng() * 0.5 : 2.2 + rng() * 1.8) * Math.max(0.55, 1 - run.t / 120); run.boxes.push({ x: (rng() * 2 - 1) * run.edge * 0.85, at: run.t + FALLING, hit: {} }); }
      const live = run.living();
      for (const p of live) {
        const a = run.actors[p]; a.tilt = clamp(inputs[p]?.tilt || 0) * (twist === 'mirror' ? -1 : 1);
        a.v = run.t < a.dizzy ? 0 : a.tilt * WALK; a.kick *= Math.exp(-dt * 4);
        a.x += (a.v + a.kick + run.belt) * dt;
      }
      // a bump knocks both of you back, then you can squeeze past each other
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const a = run.actors[live[i]], b = run.actors[live[j]], d = b.x - a.x, rel = a.v + a.kick - b.v - b.kick, k = live[i] + live[j];
        if (Math.abs(d) > NEAR || d * rel <= 0 || Math.abs(rel) < 25 || run.t < (bumped[k] || 0)) continue;
        bumped[k] = run.t + 0.9; const s = Math.sign(d) || 1, hard = 40 + Math.min(60, Math.abs(rel) * 0.5); a.kick -= s * hard; b.kick += s * hard; run.emit('bump', {});
      }
      for (const b of run.boxes) {
        if (run.t >= b.at) b.x += run.belt * dt;
        if (run.t < b.at || run.t > b.at + 0.25) continue;
        for (const p of live) { const a = run.actors[p]; if (b.hit[p] || Math.abs(a.x - b.x) > NEAR + 3) continue; b.hit[p] = 1; a.dizzy = run.t + 0.55; a.kick += (Math.sign(run.belt) || 1) * 70; run.emit('bonk', { pid: p }); }
      }
      run.boxes = run.boxes.filter((b) => run.t < b.at + 1.5 && Math.abs(b.x) < run.edge + 12);
      for (const p of live) { const a = run.actors[p]; if (Math.abs(a.x) > run.edge) { a.side = Math.sign(a.x); a.x = a.side * run.edge; run.kill(p); } }
      run.settle();
    };
    return run;
  },
  bot(run, pid, rng) {
    const a = run.actors[pid], b = (run.bots[pid] ??= { next: 0, tilt: 0, skill: 0.75 + rng() * 0.25, home: (rng() - 0.5) * 30 });
    if (run.t >= b.next) {
      b.next = run.t + 0.14 + rng() * 0.14; b.belt = run.belt;
      const aim = b.home - run.dir * 22, box = run.boxes.find((x) => run.t < x.at && Math.abs(x.x - a.x) < 16);
      b.tilt = clamp((aim - a.x) / 26 - b.belt / WALK + (rng() - 0.5) * 0.5) * b.skill;
      if (box && rng() < 0.6) b.tilt = a.x > box.x ? 1 : -1;
    }
    return { tilt: b.tilt * (run.twist === 'mirror' ? -1 : 1) };
  },
};
