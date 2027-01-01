// The trail to the bunker: who moves how far, and what sabotage does to them.
export const TRAIL = 40, FIRST = 5, LAST = 1, SABS = 2, SAB_BACK = 2, SAB_MAX = 4, CAP = 10;
// ranking: groups of pids, best first; a group is a tie and shares its best spot
export function stepsFor(ranking, double = false) {
  const n = ranking.flat().length, out = {};
  let place = 0;
  for (const tie of ranking) {
    const s = n < 2 ? FIRST : Math.round(FIRST - ((FIRST - LAST) * place) / (n - 1));
    for (const pid of tie) out[pid] = s * (double ? 2 : 1);
    place += tie.length;
  }
  return out;
}
export function applySabotage(players, picks) {
  const hits = [], lost = {}, used = new Set();
  for (const { from, to } of picks) {
    const a = players.get(from), b = players.get(to);
    if (!a || !b || a === b || a.sabs <= 0 || used.has(from)) continue;
    used.add(from);
    a.sabs--;
    const moved = Math.min(SAB_BACK, SAB_MAX - (lost[to] || 0), b.step);
    b.step -= moved;
    lost[to] = (lost[to] || 0) + moved;
    hits.push({ from, to, moved });
  }
  return { hits };
}
export const leaders = (players) => {
  const all = [...players.values()], top = Math.max(...all.map((p) => p.step));
  return all.filter((p) => p.step === top).map((p) => p.pid);
};
// Keeps only the taps that count: never more than CAP inside any one second. Times in ms, in order.
export function fairTaps(times) {
  const ok = [];
  for (const t of times) if (ok.length < CAP || t - ok[ok.length - CAP] >= 1000) ok.push(t);
  return ok;
}
export const mashWinner = (taps) =>
  Object.entries(taps).map(([pid, t]) => [pid, fairTaps(t)]).sort((a, b) => b[1].length - a[1].length || (a[1].at(-1) ?? 0) - (b[1].at(-1) ?? 0))[0][0];
