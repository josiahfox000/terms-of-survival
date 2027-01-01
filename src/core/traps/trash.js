// Trash Day. Mash to hold the ceiling up. It only gets heavier.
import { baseRun } from './base.js';
import { CAP } from '../trail.js';
export const LIFT = 0.035, FALL = 0.13, HEAVIER = 0.004, HUSH = 0.4, WARN = 1.4;
export default {
  id: 'trash', name: 'TRASH DAY', verb: 'MASH!', control: 'mash', death: 'pancake',
  twists: [
    { id: 'plain', name: 'REGULAR PICKUP', tip: 'TAP AS FAST AS YOU CAN TO HOLD THE CEILING UP.' },
    { id: 'surge', name: 'HEAVY LOADS', tip: 'WHEN THE TRUCK DUMPS, IT GETS WAY HEAVIER. SAVE SOME ENERGY!' },
    { id: 'pass', name: 'SHARING IS CARING', tip: 'ONCE YOURS IS ALL THE WAY UP, EXTRA TAPS DROP YOUR NEIGHBOR.' },
    { id: 'quiet', name: 'QUIET HOURS', tip: 'RED LIGHT MEANS STOP TAPPING, OR IT SLAMS DOWN.' },
  ],
  create({ pids, rng = Math.random, lag = 0, twist = 'plain' }) {
    const run = baseRun(pids, 'pancake', () => ({ h: 1, taps: [], push: 0, hurt: 0 }));
    run.twist = twist;
    // the next special moment: a truckload, or a red light. It starts at `from`, and the TV warns WARN seconds before.
    const plan = (t) => { const from = t + 4.5 + rng() * 3.5; return { from, until: from + (twist === 'surge' ? 2.4 : 1.6 + rng() * 1.2), rung: false }; };
    run.beat = twist === 'surge' || twist === 'quiet' ? plan(0) : null;
    run.on = () => !!run.beat && run.t >= run.beat.from;
    run.weight = () => (FALL + HEAVIER * run.t) * (twist === 'surge' ? (run.on() ? 1.8 : 0.88) : 1);
    run.step = (dt, inputs) => {
      run.t += dt;
      const b = run.beat;
      if (b && !b.rung && run.t >= b.from - (twist === 'surge' ? WARN : 0)) { b.rung = true; run.emit('beat', { s: twist }); }
      if (b && run.t >= b.until) { run.beat = plan(run.t); if (twist === 'quiet') run.emit('beat', { s: 'go' }); }
      const red = twist === 'quiet' && run.on(), strict = red && run.t - run.beat.from > HUSH + lag;
      for (const p of pids) {
        const a = run.actors[p];
        if (!a.alive) continue;
        a.taps = a.taps.filter((x) => run.t - x < 1);
        a.push = Math.max(0, a.push - dt * 5);
        for (let i = inputs[p]?.taps || 0; i > 0 && a.taps.length < CAP; i--) {
          a.taps.push(run.t);
          a.push = 1;
          if (strict) { a.h -= 0.09; a.hurt = run.t; continue; }
          if (twist === 'pass' && a.h > 0.985) { const q = run.neighbor(p); if (q) { run.actors[q].h -= 0.02; run.actors[q].hurt = run.t; } }
          a.h = Math.min(1, a.h + LIFT);
        }
        if (!red) a.h -= run.weight() * dt;
      }
      for (const p of pids) { const a = run.actors[p]; if (a.alive && a.h <= 0) { a.h = 0; run.kill(p); } }
      run.settle();
    };
    // whoever is still alive on your right, wrapping around
    run.neighbor = (p) => { const L = run.living(), i = L.indexOf(p); return L.length > 1 ? L[(i + 1) % L.length] : null; };
    return run;
  },
  bot(run, pid, rng) {
    const b = (run.bots[pid] ??= { rate: 5.2 + rng() * 3, next: 0.2 + rng() * 0.3, beat: null });
    if (run.twist === 'quiet' && run.on()) {
      if (b.beat !== run.beat) { b.beat = run.beat; b.react = 0.2 + rng() * 0.3; }
      if (run.t - run.beat.from > b.react) { b.next = run.beat.until + 0.1 + rng() * 0.3; return { taps: 0 }; }
    }
    if (run.t < b.next) return { taps: 0 };
    b.next = run.t + (0.75 + rng() * 0.5) / (b.rate * (run.twist === 'surge' && run.on() ? 1.2 : 1) * (1 - run.t / 400));
    return { taps: 1 };
  },
};
