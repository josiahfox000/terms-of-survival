// Smile! Hold to run while Poppy's eye looks away. Get caught once and it stings. Twice, and you're ash.
import { baseRun, ties, LIMIT } from './base.js';
export const FAR = 100, SPEED = 4.3, GRACE = 1 / 3, SLIDE = 0.45, STUN = 1.5, BACK = 8;
export default {
  id: 'smile', name: 'SMILE!', verb: 'HOLD TO RUN', control: 'hold', death: 'ash',
  twists: [
    { id: 'plain', name: 'PICTURE DAY', tip: 'RUN WHILE SHE LOOKS AWAY. FREEZE WHEN SHE LOOKS AT YOU.' },
    { id: 'mopped', name: 'FRESHLY MOPPED', tip: 'YOU SLIDE WHEN YOU LET GO, SO STOP EARLY.' },
    { id: 'burst', name: 'BURST MODE', tip: 'SHE TAKES THREE QUICK PHOTOS IN A ROW. SHORT HOPS!' },
    { id: 'belt', name: 'MOVING WALKWAY', tip: 'THE FLOOR DRAGS YOU BACK. YOU RUN FASTER, TOO.' },
    { id: 'opposite', name: 'OPPOSITE DAY', tip: 'RUN WHILE SHE STARES. FREEZE WHEN SHE LOOKS AWAY!' },
  ],
  // eye.s is 'watch' whenever moving gets you zapped. On Opposite Day the drawing is flipped, not the rules.
  create({ pids, rng, lag = 0, twist = 'plain' }) {
    const run = baseRun(pids, 'ash', () => ({ x: 0, v: 0, moving: false, done: 0, strikes: 0, stun: 0, spared: null }));
    run.twist = twist; run.grace = GRACE + (twist === 'mopped' ? SLIDE : 0);
    run.eye = { s: 'away', from: 0, until: 2.2 + rng() };
    let volley = 0;
    const next = () => {
      const e = run.eye, hurry = Math.min(1, run.t / 60);
      if (twist === 'burst') {
        if (e.s === 'away') return { s: 'watch', dur: 0.7 + rng() * 0.4 };
        volley = (volley + 1) % 3;
        return { s: 'away', dur: volley ? 0.7 + rng() * 0.5 : (2.6 + rng() * 2) * (1 - hurry * 0.3) };
      }
      if (e.s === 'away' && rng() < 0.3 && run.t > 6 && !e.faked) return { s: 'fake', dur: 0.55, faked: true };
      if (e.s === 'away') return { s: 'watch', dur: 1.1 + rng() * 1.3 + (twist === 'mopped' ? 0.3 : 0) };
      return { s: 'away', dur: e.s === 'fake' ? 0.5 + rng() * 1.2 : (1.5 + rng() * 2.3) * (1 - hurry * 0.35), faked: e.s === 'fake' };
    };
    run.step = (dt, inputs) => {
      run.t += dt;
      if (run.t >= run.eye.until) {
        const n = next();
        run.eye = { s: n.s, from: run.t, until: run.t + n.dur, faked: n.faked };
        run.emit('eye', { s: n.s });
      }
      const caught = run.eye.s === 'watch' && run.t - run.eye.from > run.grace + lag;
      for (const p of pids) {
        const a = run.actors[p];
        if (!a.alive || a.done) { a.moving = false; continue; }
        const hold = !!inputs[p]?.hold && run.t >= a.stun;
        a.v = hold ? 1 : twist === 'mopped' ? Math.max(0, a.v - dt / SLIDE) : 0;
        a.moving = a.v > 0;
        if (twist === 'belt') a.x = Math.max(0, a.x - SPEED * 0.28 * dt);
        if (!a.moving) continue;
        if (caught && a.spared !== run.eye) {
          a.moving = false; a.v = 0;
          if (a.strikes++) { run.kill(p); continue; }
          Object.assign(a, { stun: run.t + STUN, spared: run.eye, x: Math.max(0, a.x - BACK) });
          run.emit('zap', { pid: p }); continue;
        }
        if (caught) { a.moving = false; a.v = 0; continue; } // already zapped by this look
        a.x = Math.min(FAR, a.x + SPEED * (twist === 'belt' ? 1.5 : 1) * a.v * dt);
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
