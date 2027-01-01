// Nighty Night. A grumpy old robot on a hospital stretcher, and everybody takes turns with a giant hot dog.
// The meter swings from a love tap to a wallop. Whoever lands the whack that finally puts him to sleep wins. Nobody sees the exact number.
import { baseRun, LIMIT } from './base.js';
export const PHASES = 4, SOFT = 3, HARD = 30, WALK = 0.5, TURN = 4.5, HIT = 0.28, REST = 0.7, SNORE = 1.2;
export default {
  id: 'nap', name: 'NIGHTY NIGHT', verb: 'TAP TO WHACK', control: 'tap', death: 'snored',
  twists: [
    { id: 'plain', name: 'BEDTIME', tip: 'LAND THE WHACK THAT PUTS HIM TO SLEEP. BIG HIT OR LOVE TAP?' },
    { id: 'light', name: 'LIGHT SLEEPER', tip: 'TINY TAPS JUST ANNOY HIM AND WAKE HIM UP A LITTLE.' },
    { id: 'espresso', name: 'ESPRESSO', tip: 'THE METER IS SWINGING WAY TOO FAST. GOOD LUCK.' },
    { id: 'menu', name: 'CHEF\'S CHOICE', tip: 'EVERY HOT DOG IS A DIFFERENT SIZE. BIGGER MEANS HARDER.' },
  ],
  create({ pids, rng, lag = 0, twist = 'plain' }) {
    const run = baseRun(pids, 'snored', () => ({ hot: false, hits: 0, last: null })), order = [...pids]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    // more people, more stubborn: everyone should get a couple of turns
    Object.assign(run, { twist, order, turn: -1, who: null, state: 'rest', from: 0, next: 1.2, sleepy: 0, full: (108 + 17 * pids.length) * (0.8 + 0.4 * rng()), hit: null, winner: null, size: 1, laps: 0 });
    run.phase = () => Math.min(PHASES - 1, Math.floor((run.sleepy / run.full) * PHASES)); // 0 wide awake ... 3 nearly gone
    // 0 is all the way left (love tap), 1 is all the way right (wallop)
    run.meter = (t = run.t) => { const k = Math.max(0, t - run.from), sp = (twist === 'espresso' ? 5.6 : 2.7) + Math.min(2, run.turn * 0.12); return 0.5 - 0.5 * Math.cos(k * sp); };
    run.power = (m) => { const late = 1 + Math.max(0, run.t - 45) * 0.03; if (twist === 'light' && m < 0.2) return -9; return (SOFT + (HARD - SOFT) * m ** 1.5) * run.size * late; };
    const begin = () => { run.turn++; run.who = order[run.turn % order.length]; run.size = twist === 'menu' ? [0.55, 1, 1.55][Math.floor(rng() * 3)] : 1; run.state = 'walk'; run.next = run.t + WALK; for (const p of pids) run.actors[p].hot = p === run.who; run.emit('turnof', { pid: run.who }); };
    run.step = (dt, inputs) => {
      run.t += dt; const a = run.actors[run.who];
      if (run.state === 'rest' && run.t >= run.next) begin();
      else if (run.state === 'walk' && run.t >= run.next) { run.state = 'aim'; run.from = run.t; }
      else if (run.state === 'aim' && ((inputs[run.who]?.taps || 0) > 0 || run.t > run.from + TURN)) { const m = run.meter(run.t - lag); run.hit = { pid: run.who, m, power: run.power(m), t: run.t }; run.state = 'swing'; run.next = run.t + HIT; run.emit('swing'); }
      else if (run.state === 'swing' && run.t >= run.next) {
        const was = run.phase(); run.sleepy = Math.max(0, run.sleepy + run.hit.power); a.hits++; a.last = run.hit.m; a.hot = false; run.emit('slap', { pid: run.who, hard: run.hit.m }); run.hit.was = was; run.hit.now = run.phase();
        if (run.sleepy >= run.full) { run.winner = run.who; run.state = 'asleep'; run.next = run.t + SNORE; run.emit('asleep', { pid: run.who }); } else { run.state = 'rest'; run.next = run.t + REST; if (run.phase() > was) run.emit('yawn'); }
      } else if (run.state === 'asleep' && run.t >= run.next) { run.actors[run.winner].done = run.t; for (const p of pids) run.kill(p); run.over = true; }
      if (run.t >= LIMIT && !run.over) { run.winner ??= run.who || order[0]; run.actors[run.winner].done = run.t; for (const p of pids) run.kill(p); run.over = true; }
    };
    // one winner takes the big prize. Everybody else just had a nice visit.
    run.ranking = () => { const w = run.winner || order[0], rest = pids.filter((p) => p !== w); return rest.length ? [[w], rest] : [[w]]; };
    run.gains = () => Object.fromEntries(pids.map((p) => [p, p === run.ranking()[0][0] ? 8 : 3]));
    return run;
  },
  bot(run, pid, rng) {
    if (run.who !== pid || run.state !== 'aim') return {};
    const b = (run.bots[pid] ??= { turn: -1 });
    if (b.turn !== run.turn) { b.turn = run.turn; const ph = run.phase(); b.want = ph === 3 ? 0.9 + rng() * 0.08 : ph === 2 ? (rng() < 0.65 ? 0.25 + rng() * 0.2 : 0.9) : 0.35 + rng() * 0.6; b.wait = 0.5 + rng() * 1.1; b.off = (rng() - 0.5) * 0.2; }
    return { taps: run.t - run.from > b.wait && Math.abs(run.meter() - b.want - b.off) < 0.06 ? 1 : 0 };
  },
};
