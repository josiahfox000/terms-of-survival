// Smile! Hold to run while Poppy's eye looks away. Moving while it watches is the last thing you do.
import { baseRun, ties, LIMIT } from './base.js';
export const FAR = 100, SPEED = 5.4, GRACE = 1 / 3, TURN = 0.3;
export default {
  id: 'smile', name: 'SMILE!', verb: 'HOLD TO RUN', control: 'hold', death: 'ash',
  tip: 'RUN WHILE SHE LOOKS AWAY. FREEZE WHEN SHE LOOKS AT YOU.',
  create({ pids, rng, lag = 0 }) {
    const run = baseRun(pids, 'ash', (p) => ({ x: 0, moving: false, done: 0 }));
    // eye: away -> (fake -> away) -> watch -> away. `until` is when the current look ends.
    run.eye = { s: 'away', from: 0, until: 2.2 + rng() };
    const next = () => {
      const e = run.eye, hurry = Math.min(1, run.t / 45);
      if (e.s === 'away' && rng() < 0.3 && run.t > 6 && !e.faked) return { s: 'fake', dur: 0.55, faked: true };
      if (e.s === 'away') return { s: 'watch', dur: 1.1 + rng() * 1.3 };
      return { s: 'away', dur: e.s === 'fake' ? 0.5 + rng() * 1.2 : (1.5 + rng() * 2.3) * (1 - hurry * 0.35), faked: e.s === 'fake' };
    };
    run.step = (dt, inputs) => {
      run.t += dt;
      const e = run.eye;
      if (run.t >= e.until) {
        const n = next();
        run.eye = { s: n.s, from: run.t, until: run.t + n.dur, faked: n.faked };
        run.emit('eye', { s: n.s });
      }
      const caught = run.eye.s === 'watch' && run.t - run.eye.from > GRACE + lag;
      for (const p of pids) {
        const a = run.actors[p];
        a.moving = a.alive && !a.done && !!inputs[p]?.hold;
        if (!a.moving) continue;
        if (caught) { run.kill(p); a.moving = false; continue; }
        a.x = Math.min(FAR, a.x + SPEED * dt);
        if (a.x >= FAR) { a.done = run.t; run.emit('safe', { pid: p }); }
      }
      if (run.t >= LIMIT || pids.every((p) => !run.actors[p].alive || run.actors[p].done)) run.over = true;
    };
    run.ranking = () => {
      const A = run.actors, pick = (f) => pids.filter((p) => f(A[p]));
      return [
        ...ties(pick((a) => a.done).map((p) => [p, -A[p].done])),
        ...ties(pick((a) => a.alive && !a.done).map((p) => [p, A[p].x]), 0),
        ...ties(pick((a) => !a.alive).map((p) => [p, A[p].x]), 0),
      ];
    };
    return run;
  },
  // Robots react like people: usually in time, now and then a hair late.
  bot(run, pid, rng) {
    const b = (run.bots[pid] ??= { eye: null, nerve: 0.5 + rng() * 0.5 });
    if (b.eye !== run.eye) {
      b.eye = run.eye;
      b.react = 0.13 + rng() * 0.16 + (rng() < 0.13 ? 0.12 : 0);
      b.scared = rng() < b.nerve * 0.7;
      b.early = rng() < 0.3 ? 1.8 + rng() : 99;
    }
    const since = run.t - run.eye.from;
    if (run.eye.s === 'watch') return { hold: since < b.react ? 1 : 0 };
    if (run.eye.s === 'fake') return { hold: since > b.react && b.scared ? 0 : 1 };
    return { hold: since > b.react + 0.1 && since < b.early ? 1 : 0 };
  },
};
