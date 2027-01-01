// Hot Potato. A ticking battery. Flick it at somebody, or tap as it lands to swat it straight back. Two blasts and you're toast.
import { baseRun } from './base.js';
export const RX = 206, RY = 88, CX = 320, CY = 212, FLY = 0.5, SWAT = 0.24, TIRED = 0.9;
const TAU = Math.PI * 2;
export default {
  id: 'potato', name: 'HOT POTATO', verb: 'FLICK IT!', control: 'flick', death: 'boom',
  twists: [
    { id: 'plain', name: 'LOOSE BATTERY', tip: 'FLICK IT AT SOMEBODY. TAP RIGHT AS IT LANDS TO SWAT IT BACK.' },
    { id: 'pack', name: 'FAMILY PACK', tip: 'THERE IS AN EXTRA BATTERY. WATCH YOUR BACK.' },
    { id: 'returns', name: 'NO RETURNS', tip: "YOU CAN'T THROW IT TO WHOEVER THREW IT TO YOU." },
    { id: 'carousel', name: 'CAROUSEL', tip: 'THE FLOOR IS SPINNING. AIM FAST.' },
  ],
  create({ pids, rng, lag = 0, twist = 'plain' }) {
    let i = 0; const run = baseRun(pids, 'boom', () => ({ a: Math.PI / 2 + (TAU * (i++ + (pids.length > 4 ? 0 : 0.5))) / pids.length, strikes: 0, hot: false, aim: false, ax: 0, ay: 0, swat: -9, last: 0 }));
    Object.assign(run, { twist, cells: [], spin: 0 }); let next = [1, 2.5, 4];
    run.pos = (p) => { const a = run.actors[p].a + run.spin; return { x: CX + Math.cos(a) * RX, y: CY + Math.sin(a) * RY }; };
    const want = () => Math.min(run.living().length - 1, (run.living().length > 4 ? 2 : 1) + (twist === 'pack' ? 1 : 0));
    const free = () => run.living().filter((p) => !run.cells.some((c) => c.at === p || c.to === p));
    // who a flick from p is pointing at
    run.target = (p, ax, ay, c) => {
      const me = run.pos(p), others = run.living().filter((q) => q !== p), ok = twist === 'returns' && others.length > 1 ? others.filter((q) => q !== c?.by) : others; let best = null, top = -2;
      for (const q of ok) { const o = run.pos(q), dx = o.x - me.x, dy = o.y - me.y, k = (dx * ax + dy * ay) / (Math.hypot(dx, dy) * Math.hypot(ax, ay) || 1); if (k > top) { top = k; best = q; } } return best;
    };
    const toss = (c, from, to) => { Object.assign(c, { at: null, from, to, by: from, left: run.t, lands: run.t + FLY }); run.emit('toss', { pid: from, to }); };
    run.step = (dt, inputs) => {
      run.t += dt; if (twist === 'carousel') run.spin += dt * (0.35 + run.t * 0.008);
      for (const p of pids) {
        const a = run.actors[p], v = inputs[p] || {}; if (!a.alive) { a.hot = false; continue; }
        a.aim = !!v.hold; if (v.hold) { a.ax = v.ax; a.ay = v.ay; }
        // swatting tires you out, so tapping like crazy doesn't work
        // on a slow TV the swat comes in just after the catch, and still counts
        if (v.taps > 0 && a.hot && lag) { const c = run.cells.find((q) => q.at === p); if (c?.by && run.t - c.got < lag && run.t - a.last > TIRED && run.actors[c.by].alive) { a.last = run.t; run.emit('swat', { pid: p }); toss(c, p, c.by); continue; } }
        if (v.taps > 0 && !a.hot) { if (run.t - a.last > TIRED) a.swat = run.t; a.last = run.t; }
        const c = run.cells.find((q) => q.at === p); if (!c || !v.shot || Math.hypot(v.shot.ax, v.shot.ay) < 0.1 || run.t - c.got < 0.12) continue;
        const to = run.target(p, v.shot.ax, v.shot.ay, c); if (to) toss(c, p, to);
      }
      const hands = free(); while (next.length && run.t > next[0] && run.cells.length < want() && hands.length) {
        next.shift(); const least = hands.sort((a, b) => run.actors[a].strikes - run.actors[b].strikes || rng() - 0.5), p = rng() < 0.5 ? least[0] : hands[Math.floor(rng() * hands.length)]; hands.splice(hands.indexOf(p), 1);
        const life = (5 + rng() * 3.4) * (pids.length < 4 ? 1.3 : 1) * Math.max(0.45, 1 - run.t / (pids.length < 5 ? 110 : 60)); run.cells.push({ at: p, got: run.t, by: null, from: null, born: run.t, fuse: run.t + life, life }); run.emit('cell', { pid: p });
      }
      for (const c of run.cells) {
        if (c.at === null && run.t >= c.lands) {
          const a = run.actors[c.to]; if (!a.alive) { const q = run.living().find((x) => x !== c.from) || c.from; c.to = q; c.lands = run.t + 0.2; continue; }
          if (run.t - a.swat < SWAT && run.actors[c.from].alive) { const me = c.to; a.swat = -9; run.emit('swat', { pid: me }); toss(c, me, c.from); continue; }
          c.at = c.to; c.to = null; c.got = run.t; if (run.t > c.fuse) c.late = (c.late || 0) + 1; run.emit('catch', { pid: c.at });
        }
        // always a moment to react after a catch, though a little less each time it's passed on past its fuse
        if (c.at !== null && run.t > c.fuse && run.t - c.got > Math.max(0.35, 0.85 - 0.1 * (c.late || 0))) {
          c.gone = true; const p = c.at; run.emit('blast', { pid: p }); if (run.actors[p].strikes++) run.kill(p); else run.emit('zap', { pid: p }); next.push(run.t + 1.3);
        }
      }
      run.cells = run.cells.filter((c) => !c.gone); for (const p of pids) run.actors[p].hot = run.cells.some((c) => c.at === p);
      if (run.living().length === 1) run.cells = []; run.settle();
    };
    return run;
  },
  bot(run, pid, rng) {
    const b = (run.bots[pid] ??= { cell: null, got: 0, seen: null, cool: 0.5 + rng() * 0.9 }), c = run.cells.find((q) => q.at === pid), me = run.pos(pid);
    const fly = run.cells.find((q) => q.to === pid); if (fly && b.seen !== fly.left) { b.seen = fly.left; b.swat = rng() < 0.3 ? fly.lands - 0.02 - rng() * 0.3 : 0; }
    if (fly && b.swat && run.t > b.swat) { b.swat = 0; return { taps: 1 }; }
    if (!c) { b.cell = null; return {}; }
    if (b.cell !== c || b.got !== c.got) { const L = run.living().filter((q) => q !== pid && (run.twist !== 'returns' || q !== c.by || run.living().length < 3)); Object.assign(b, { cell: c, got: c.got, who: L[Math.floor(rng() * L.length)], at: run.t + b.cool * (0.6 + rng()) }); }
    const o = run.pos(b.who || pid), d = Math.hypot(o.x - me.x, o.y - me.y) || 1, v = { hold: 1, ax: (o.x - me.x) / d, ay: (o.y - me.y) / d }; return run.t > b.at ? { ...v, shot: { ax: v.ax, ay: v.ay } } : run.t > b.at - 0.35 ? v : {};
  },
};
