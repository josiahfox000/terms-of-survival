// Group Project. One raft, everybody's weight. Stay balanced together... unless Poppy makes you an offer.
import { baseRun } from './base.js';
export const EDGE = 100, WALK = 74, DEAL = 9, MAXDEALS = 2;
const clamp = (v, k = 1) => Math.max(-k, Math.min(k, v));
export default {
  id: 'raft', name: 'GROUP PROJECT', verb: 'TILT TO WALK', control: 'tilt', death: 'splash',
  twists: [
    { id: 'plain', name: 'TEAM BUILDING', tip: 'WALK TO THE HIGH SIDE. CHECK YOUR PHONE FOR SECRET DEALS!' },
    { id: 'cargo', name: 'HEAVY LUGGAGE', tip: 'CRATES LAND ON THE RAFT AND TIP IT. BALANCE THEM OUT.' },
    { id: 'storm', name: 'ROUGH WATER', tip: 'BIG WAVES! THE ARROW SHOWS WHICH SIDE GOES DOWN.' },
    { id: 'leak', name: 'FALLING APART', tip: 'THE ENDS OF THE RAFT KEEP BREAKING OFF.' },
    { id: 'greedy', min: 3, name: 'PERFORMANCE BONUS', tip: 'SECRET DEALS EVERYWHERE. TRUST NOBODY.' },
  ],
  create({ pids, rng, twist = 'plain' }) {
    const order = pids.map((_, k) => k).sort(() => rng() - 0.5); let i = 0;
    const run = baseRun(pids, 'splash', () => ({ x: pids.length < 2 ? 0 : -48 + (96 * order[i++]) / (pids.length - 1), tilt: 0, deal: 0 }));
    Object.assign(run, { twist, lean: 0, spin: 0, edge: EDGE, crates: [], wave: 0, surge: null, bonus: {}, paid: [] });
    let offer = twist === 'greedy' ? 4 : 8, drop = 4, swell = 4; const ph = rng() * 6;
    run.slide = () => 34 + run.t * (twist === 'cargo' || twist === 'storm' ? 1.5 : 1.9); // how fast a fully tipped raft slides you
    run.step = (dt, inputs) => {
      run.t += dt; const live = run.living(), before = live.length, rough = 0.5 + run.t * (twist === 'cargo' || twist === 'storm' ? 0.05 : 0.075);
      if (twist === 'leak') run.edge = Math.max(50, EDGE - Math.max(0, run.t - 5) * 1);
      if (twist === 'storm' && run.t > swell) { run.surge = { dir: rng() < 0.5 ? -1 : 1, from: run.t + 1.1, until: run.t + 2.3 }; swell = run.t + 4.5 + rng() * 2.5; run.emit('swell', { dir: run.surge.dir }); }
      if (twist === 'cargo' && run.t > drop) { drop = run.t + 4.2 + rng() * 2.5; run.crates.push({ x: (rng() < 0.5 ? -1 : 1) * (25 + rng() * 40), at: run.t + 1, until: run.t + 6, thud: false }); }
      for (const c of run.crates) if (run.t >= c.at) { if (!c.thud) { c.thud = true; run.emit('thud'); } c.x += run.lean * run.slide() * 0.35 * dt; }
      run.crates = run.crates.filter((c) => run.t < c.until && Math.abs(c.x) < run.edge + 4);
      let load = live.reduce((s, p) => s + run.actors[p].x, 0) / Math.max(2.2, live.length) / 100; for (const c of run.crates) if (run.t >= c.at) load += (c.x / 100) * 0.55;
      run.wave = (Math.sin(run.t * 0.9 + ph) + 0.6 * Math.sin(run.t * 1.7 + ph * 2)) * 0.42 * rough; const s = run.surge, push = s && run.t >= s.from && run.t < s.until ? s.dir * (1.5 + run.t * 0.03) : 0;
      run.spin += (load * 3.4 + run.wave + push - run.lean * 2.6 - run.spin * 1.7) * dt; run.lean = clamp(run.lean + run.spin * dt); if (Math.abs(run.lean) === 1) run.spin = 0;
      for (const p of live) { const a = run.actors[p]; a.tilt = clamp(inputs[p]?.tilt || 0); a.x += (a.tilt * WALK + run.lean * run.slide()) * dt; if (Math.abs(a.x) > run.edge) { a.side = Math.sign(a.x); run.kill(p); } }
      // a deal pays if anybody else gets wet while it's open and you're still dry
      const fell = before - run.living().length;
      if (fell) for (const p of run.living()) { const a = run.actors[p]; if (a.deal > run.t) { a.deal = 0; run.bonus[p] = (run.bonus[p] || 0) + 1; run.paid.push({ pid: p, t: run.t }); run.emit('paid', { pid: p }); } }
      for (const p of pids) { const a = run.actors[p]; if (!a.alive || a.deal < run.t) a.deal = 0; }
      if (run.t > offer && run.living().length > 2) { offer = run.t + (twist === 'greedy' ? 4 + rng() * 2 : 9 + rng() * 4); const can = run.living().filter((p) => !run.actors[p].deal && (run.bonus[p] || 0) < MAXDEALS); if (can.length) { const p = can[Math.floor(rng() * can.length)]; run.actors[p].deal = run.t + DEAL; run.emit('deal'); } }
      run.settle();
    };
    return run;
  },
  bot(run, pid, rng) {
    const a = run.actors[pid], b = (run.bots[pid] ??= { next: 0, tilt: 0, home: (rng() - 0.5) * 44, skill: 0.72 + rng() * 0.28, greedy: rng() < 0.6, deal: 0 });
    if (run.t < b.next) return { tilt: b.tilt }; b.next = run.t + 0.16 + rng() * 0.2;
    const ahead = run.lean + run.spin * 0.3, evil = a.deal && b.greedy && Math.abs(a.x) < run.edge * 0.5, aim = evil ? Math.sign(run.lean || 1) * run.edge * 0.45 : b.home * (run.edge / 100) - ahead * 55;
    b.tilt = clamp((aim - a.x) / 30 - (run.lean * run.slide()) / WALK + (rng() - 0.5) * 0.5) * b.skill; return { tilt: b.tilt };
  },
};
