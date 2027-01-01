// What every trap shares: who is alive, who died when, when it ends and who beat whom.
// step(dt, inputs) gets, for each pid, what happened since the last step: { hold, tilt, taps, swipe, shot }
export const LIMIT = 90, TIE = 0.1;
export const idle = () => ({ hold: 0, tilt: 0, taps: 0, swipe: null, shot: null });
export function baseRun(pids, death, extra) {
  const run = {
    t: 0, over: false, ev: [], actors: {}, lastAt: null, bots: {},
    emit: (k, o = {}) => run.ev.push({ k, ...o }),
    living: () => pids.filter((p) => run.actors[p].alive),
    kill(pid) {
      const a = run.actors[pid];
      if (!a.alive || a.done) return;
      a.alive = false;
      a.diedAt = run.t;
      run.emit('die', { pid, death });
    },
    // one left (or none): wait a blink, so two people going together is a tie
    settle() {
      if (run.living().length <= 1) run.lastAt ??= run.t;
      if (run.t >= LIMIT || (run.lastAt !== null && run.t - run.lastAt > TIE)) run.over = true;
    },
    ranking: () => ties(pids.map((p) => [p, run.actors[p].alive ? Infinity : run.actors[p].diedAt])),
  };
  for (const p of pids) run.actors[p] = { alive: true, diedAt: null, ...extra(p) };
  return run;
}
// [pid, score] pairs, higher is better. Scores within `gap` of the best in a group are a tie.
export function ties(list, gap = TIE) {
  const out = [];
  for (const [p, v] of [...list].sort((a, b) => (a[1] === b[1] ? 0 : b[1] - a[1]))) {
    const g = out.at(-1);
    if (g && (g.v === v || g.v - v <= gap + 1e-9)) g.p.push(p);
    else out.push({ v, p: [p] });
  }
  return out.map((g) => g.p);
}
// For races: finishers in order, then the living by distance, then the dead by distance.
export function race(run, pids) {
  const A = run.actors, pick = (f) => pids.filter((p) => f(A[p]));
  return [...ties(pick((a) => a.done).map((p) => [p, -A[p].done])), ...ties(pick((a) => a.alive && !a.done).map((p) => [p, A[p].x]), 0), ...ties(pick((a) => !a.alive).map((p) => [p, A[p].x]), 0)];
}
