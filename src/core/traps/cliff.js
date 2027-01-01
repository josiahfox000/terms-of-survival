// Self Driving. Your car is headed for a cliff and the computer is fine with that. Tap the brakes as late as you dare. Four drives, closest wins.
import { baseRun, ties } from './base.js';
export const EDGE = 100, DRIVES = 4, READY = 1.5, SHOW = 2.6;
// points for stopping this far from the edge. Going over is worth nothing.
export const points = (gap) => Math.max(0, Math.round((100 - gap * 4) * 10) / 10);
export default {
  id: 'cliff', name: 'SELF DRIVING', verb: 'TAP TO BRAKE', control: 'tap', death: 'recalled',
  twists: [
    { id: 'plain', name: 'TEST DRIVE', tip: 'BRAKE AT THE LAST SECOND. TOO LATE AND YOU GO OVER.' },
    { id: 'fog', name: 'FOG ADVISORY', tip: 'FOG HIDES THE END OF THE ROAD. COUNT IT IN YOUR HEAD.' },
    { id: 'ice', name: 'BLACK ICE', tip: 'YOU SLIDE AFTER YOU BRAKE. TAP A LITTLE EARLY.' },
    { id: 'cruise', name: 'CRUISE CONTROL', tip: 'THE CAR SPEEDS UP AND SLOWS DOWN WHENEVER IT WANTS.' },
  ],
  create({ pids, rng, lag = 0, twist = 'plain' }) {
    const run = baseRun(pids, 'recalled', () => ({ x: 0, braked: 0, stop: 0, fell: 0, gap: null, pts: 0, last: 0, hot: false }));
    Object.assign(run, { twist, drive: 0, state: 'ready', from: 0, next: READY, T: 5, sway: 0 }); const plan = () => { run.T = 6.2 - run.drive * 0.55 + rng() * 1.2; run.sway = twist === 'cruise' ? (rng() < 0.67 ? -1 : 1) * (0.55 + rng() * 0.25) : 0; run.beats = 1 + Math.floor(rng() * 2); }; plan();
    // where the cars are, s seconds into the drive
    run.pos = (s) => { const u = Math.max(0, s) / run.T, e = u ** 1.35; return EDGE * (run.sway ? u - (run.sway * Math.sin(u * 2 * Math.PI * run.beats)) / (2 * Math.PI * run.beats) : e); };
    run.slide = (s) => (twist === 'ice' ? (run.pos(s) - run.pos(s - 0.05)) * 20 * 0.3 : 0);
    const reset = () => { run.drive++; plan(); for (const p of pids) Object.assign(run.actors[p], { x: 0, braked: 0, stop: 0, fell: 0, gap: null, last: 0 }); run.state = 'ready'; run.next = run.t + READY; };
    run.step = (dt, inputs) => {
      run.t += dt;
      if (run.state === 'ready') { if (run.t >= run.next) { run.state = 'go'; run.from = run.t; run.emit('rev'); } return; }
      if (run.state === 'go') {
        const s = run.t - run.from, x = run.pos(s);
        for (const p of pids) {
          const a = run.actors[p]; if (a.braked || a.fell) { if (a.braked && !a.fell) { a.x = Math.min(a.stop, a.x + 90 * dt); if (a.x > EDGE) { a.fell = run.t; a.gap = null; run.emit('over', { pid: p }); } } continue; } a.x = x;
          if (inputs[p]?.taps > 0 && s > 0.3) { const k = s - lag, at = run.pos(k); a.braked = run.t; a.stop = at + run.slide(k); a.x = Math.min(a.stop, at); a.gap = a.stop <= EDGE ? EDGE - a.stop : null; run.emit('brake', { pid: p }); } else if (x > EDGE + (run.pos(s) - run.pos(s - lag))) { a.fell = run.t; run.emit('over', { pid: p }); }
        }
        if (pids.every((p) => run.actors[p].fell || (run.actors[p].braked && run.actors[p].x >= run.actors[p].stop - 0.01)) && s > run.T * 0.5) { run.state = 'show'; run.next = run.t + SHOW; for (const p of pids) { const a = run.actors[p]; a.last = a.gap === null ? 0 : points(a.gap); a.pts += a.last; } run.best = Math.max(...pids.map((p) => run.actors[p].last)); run.emit('score'); }
        return;
      }
      if (run.t >= run.next) { if (run.drive < DRIVES - 1) return reset(); for (const p of run.ranking()[0]) run.actors[p].done = run.t; for (const p of pids) run.kill(p); run.over = true; }
    };
    run.ranking = () => ties(pids.map((p) => [p, run.actors[p].pts]), 0.05); return run;
  },
  bot(run, pid, rng) {
    if (run.state !== 'go') return {}; const b = (run.bots[pid] ??= { drive: -1 }); if (b.drive !== run.drive) { b.drive = run.drive; b.at = rng() < 0.13 ? 105 : 99.5 - Math.abs(rng() + rng() - 1) * (run.twist === 'plain' ? 14 : 20) - rng() * 2; }
    const s = run.t - run.from; return { taps: !run.actors[pid].braked && run.pos(s) + run.slide(s) > b.at ? 1 : 0 };
  },
};
