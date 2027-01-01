// Controller state as a tiny string: seq|hold|taps|tilt|swipes|dir|ax|ay|shots. Presses are counters, so a lost update never loses one.
const DIRS = ['U', 'R', 'D', 'L'], r2 = (n) => Math.round((n || 0) * 100) / 100, unit = (n) => Math.max(-1, Math.min(1, n));
export const blank = () => ({ seq: 0, hold: 0, taps: 0, tilt: 0, swipes: 0, dir: 'U', ax: 0, ay: 0, shots: 0 });
export const pack = (s) => [s.seq, s.hold ? 1 : 0, s.taps, r2(s.tilt), s.swipes, DIRS.indexOf(s.dir), r2(s.ax), r2(s.ay), s.shots].join('|');
export const unpack = (str) => {
  const v = String(str).split('|').map((x) => (x === '' ? NaN : Number(x)));
  if (v.length !== 9 || v.some((n) => !Number.isFinite(n)) || !DIRS[v[5]] || [2, 4, 8].some((i) => v[i] < 0 || !Number.isInteger(v[i]))) return null;
  return { seq: v[0], hold: v[1] ? 1 : 0, taps: v[2], tilt: unit(v[3]), swipes: v[4], dir: DIRS[v[5]], ax: unit(v[6]), ay: unit(v[7]), shots: v[8] };
};
export const HOLD_MS = 1300; // a phone silent this long lets go of everything
const COUNT = ['taps', 'swipes', 'shots'];
// The TV's view of every controller. Its own counters only go up by real presses, whatever the phone's do.
export function createPads() {
  const inputs = {}, raw = {}, heard = {};
  return {
    inputs,
    take(pid, str, now) {
      const n = unpack(str), was = raw[pid];
      if (!n || (was && n.seq <= was.seq)) return;
      const o = inputs[pid] || { taps: 0, swipes: 0, shots: 0 }, next = { ...n };
      // First message ever: a starting point, not a press. A smaller count: the phone reloaded and began again.
      for (const k of COUNT) next[k] = o[k] + (!was ? 0 : n[k] < was[k] ? n[k] : n[k] - was[k]);
      inputs[pid] = next; raw[pid] = n; heard[pid] = now;
    },
    tick(now) { for (const pid in inputs) if (now - heard[pid] > HOLD_MS) inputs[pid].hold = inputs[pid].tilt = 0; },
  };
}
