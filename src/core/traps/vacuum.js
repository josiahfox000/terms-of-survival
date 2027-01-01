// Robo Vac. Everyone stands in a ring, and the arm comes around. Jump it. One zap is a warning, two is a skeleton.
import { baseRun } from './base.js';
export const AIR = 0.5, LATE = 0.1, WARN = 0.9, PAUSE = 0.5, TAU = Math.PI * 2, SECOND = 25, REST = 0.25;
const wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
export default {
  id: 'vacuum', name: 'ROBO VAC', verb: 'TAP TO JUMP', control: 'tap', death: 'skeleton',
  twists: [
    { id: 'plain', name: 'DEEP CLEAN', tip: 'JUMP THE ARM. IT SPEEDS UP, AND BEEPS BEFORE IT TURNS AROUND.' },
    { id: 'double', name: 'BOTH ARMS', tip: 'IT HAS TWO ARMS FROM THE START. MASHING WILL NOT SAVE YOU.' },
    { id: 'battery', name: 'LOW BATTERY', tip: 'IT SLOWS DOWN, THEN LURCHES. WATCH THE ARM, NOT THE BEAT.' },
    { id: 'high', name: 'MIND YOUR HEAD', tip: 'BLUE ARM: JUMP IT. RED ARM: STAY DOWN!' },
    { id: 'nervous', name: 'FORGOT SOMETHING', tip: 'IT TURNS AROUND CONSTANTLY. LISTEN FOR THE BEEP.' },
  ],
  create({ pids, rng, lag = 0, twist = 'plain' }) {
    let i = 0; const run = baseRun(pids, 'skeleton', () => ({ a: Math.PI / 2 + (TAU * (i++ + (pids.length > 4 ? 0 : 0.5))) / pids.length, up: -9, strikes: 0, safe: 0, owed: null }));
    const gap = () => (twist === 'nervous' ? 2.2 + rng() * 2 : 5 + rng() * 4);
    // the arm starts halfway between two people, so nobody is hit first by surprise
    Object.assign(run, { twist, arm: Math.PI / 2 - (pids.length > 4 ? Math.PI / pids.length : 0), dir: rng() < 0.5 ? -1 : 1, arms: twist === 'double' ? 2 : 1, turn: 4 + gap(), rung: false, off: 2, high: false, swap: 6 + rng() * 2, swapped: false });
    run.speed = () => { // radians a second
      const s = TAU / (twist === 'double' ? Math.max(1.6, 3.6 - run.t * 0.055) : run.arms > 1 ? Math.max(1.6, 2.3 - (run.t - SECOND) * 0.055) : Math.max(twist === 'high' ? 0.95 : 1.3, 2.7 - run.t * 0.05));
      return s * (twist === 'battery' ? 1.12 + 0.5 * Math.sin(run.t * 1.9) + 0.15 * Math.sin(run.t * 4.3) : 1);
    };
    run.inAir = (p) => run.t - run.actors[p].up < AIR;
    const zap = (p) => { const a = run.actors[p]; a.owed = null; if (run.t < a.safe) return; if (a.strikes++) return run.kill(p); a.safe = run.t + 1.3; run.emit('zap', { pid: p }); };
    run.step = (dt, inputs) => {
      run.t += dt;
      if (run.arms === 1 && run.t > SECOND && twist !== 'high') { run.arms = 2; run.off = run.t + 1; run.emit('grow'); }
      if (!run.rung && run.t > run.turn - WARN) { run.rung = true; run.emit('turn', {}); }
      if (run.t > run.turn) { run.dir *= -1; run.rung = false; run.off = Math.max(run.off, run.t + PAUSE); run.turn = run.t + gap(); }
      if (twist === 'high' && run.t > run.swap) { run.high = !run.high; run.off = Math.max(run.off, run.t + PAUSE); run.swap = run.t + (run.high ? 1.6 + rng() * 1.6 : 2.4 + rng() * 2.4); run.emit('swap', { high: run.high }); }
      // while it turns (or starts up) the arm is dark and can't hurt anyone
      const on = run.t >= run.off, move = run.dir * run.speed() * (on ? 1 : 0.25) * dt, was = run.arm; run.arm += move;
      for (const p of pids) {
        const a = run.actors[p]; if (!a.alive) continue;
        const tap = (inputs[p]?.taps || 0) > 0;
        if (tap && run.t - a.up >= AIR + REST) { // a breath between jumps, so mashing isn't a plan
          a.up = run.t; if (a.owed !== null) a.owed = null; }
        if (a.owed !== null && run.t - a.owed > LATE + lag) zap(p);
        if (!on) continue;
        for (let k = 0; k < run.arms; k++) {
          const d0 = wrap(was + k * Math.PI - a.a), d1 = wrap(run.arm + k * Math.PI - a.a);
          if (Math.abs(d0) > 1 || d0 === 0 || d0 * d1 > 0) continue;
          if (run.high) { if (run.inAir(p) && run.t - a.up > 0.06) zap(p); } else if (!run.inAir(p)) a.owed ??= run.t; else run.emit('hop');
        }
      }
      run.settle();
    };
    // seconds until the arm reaches someone
    run.eta = (p) => { let best = 99; for (let k = 0; k < run.arms; k++) { const d = ((((run.actors[p].a - run.arm - k * Math.PI) * run.dir) % TAU) + TAU) % TAU; best = Math.min(best, d / run.speed()); } return best; };
    return run;
  },
  bot(run, pid, rng) {
    const b = (run.bots[pid] ??= { lead: 0.25, slip: 0.09 + rng() * 0.05 });
    if (run.inAir(pid)) { b.set = false; return { taps: 0 }; }
    if (!b.set) { b.set = true; const bad = rng() < b.slip * (1 + run.t / 16); b.lead = bad ? (rng() < 0.5 ? 0.62 : -1) : 0.14 + rng() * 0.24; b.skip = bad; }
    if (run.high) return { taps: b.skip && run.eta(pid) < 0.3 && rng() < 0.12 ? 1 : 0 };
    const e = run.eta(pid);
    if (b.skip && e < 0.05) b.set = false;
    return { taps: run.t >= run.off - 0.1 && e < b.lead ? 1 : 0 };
  },
};
