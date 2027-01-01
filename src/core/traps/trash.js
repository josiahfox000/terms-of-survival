// Trash Day. Mash to hold the ceiling up. It only gets heavier.
import { baseRun } from './base.js';
import { CAP } from '../trail.js';
export const LIFT = 0.035, FALL = 0.13, HEAVIER = 0.006;
export default {
  id: 'trash', name: 'TRASH DAY', verb: 'MASH!', control: 'mash', death: 'pancake',
  tip: 'TAP AS FAST AS YOU CAN TO HOLD THE CEILING UP.',
  create({ pids }) {
    const run = baseRun(pids, 'pancake', () => ({ h: 1, taps: [], push: 0 }));
    run.weight = () => FALL + HEAVIER * run.t;
    run.step = (dt, inputs) => {
      run.t += dt;
      for (const p of pids) {
        const a = run.actors[p];
        if (!a.alive) continue;
        a.taps = a.taps.filter((x) => run.t - x < 1);
        a.push = Math.max(0, a.push - dt * 5);
        for (let i = inputs[p]?.taps || 0; i > 0 && a.taps.length < CAP; i--) {
          a.taps.push(run.t);
          a.h = Math.min(1, a.h + LIFT);
          a.push = 1;
        }
        a.h -= run.weight() * dt;
        if (a.h <= 0) { a.h = 0; run.kill(p); }
      }
      run.settle();
    };
    return run;
  },
  bot(run, pid, rng) {
    const b = (run.bots[pid] ??= { rate: 5.2 + rng() * 3, next: 0.2 + rng() * 0.3 });
    if (run.t < b.next) return { taps: 0 };
    b.next = run.t + (0.75 + rng() * 0.5) / (b.rate * (1 - run.t / 400));
    return { taps: 1 };
  },
};
