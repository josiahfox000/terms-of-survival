// Lights Out. A robot hunts by sound. The closer it is, the quieter you have to creep. Loud people bring it over.
import { baseRun, race, LIMIT } from './base.js';
export const FAR = 100, SPEED = 9.8, BACK = 10;
export default {
  id: 'lights', name: 'LIGHTS OUT', verb: 'SLIDE TO CREEP', control: 'creep', death: 'nabbed',
  twists: [
    { id: 'plain', name: 'POWER OUTAGE', tip: 'SLIDE UP TO GO FASTER. WHEN THE ROBOT IS CLOSE, GO SLOW.' },
    { id: 'toys', name: 'TOYS EVERYWHERE', tip: 'SQUEAKY TOYS! CREEP OVER THEM OR THEY GIVE YOU AWAY.' },
    { id: 'storm', name: 'THUNDERSTORM', tip: 'THUNDER COVERS YOUR FOOTSTEPS. WHEN IT RUMBLES, RUN!' },
    { id: 'pair', name: 'IT BROUGHT A FRIEND', tip: 'THERE ARE TWO OF THEM. LET SOMEBODY ELSE BE LOUD.' },
  ],
  create({ pids, rng, twist = 'plain' }) {
    const run = baseRun(pids, 'nabbed', () => ({ x: 0, v: 0, moving: false, noise: 0, ear: 0, done: 0, strikes: 0, stun: 0, toys: twist === 'toys' ? [18, 36, 54, 72, 88].map((x) => x + rng() * 9 - 4) : [], squeak: -9 }));
    const bot = (x) => ({ x, dir: -1, to: 20 + rng() * 60, think: 0, hunt: null });
    Object.assign(run, { twist, hunters: twist === 'pair' ? [bot(45), bot(90)] : [bot(65)], clap: 6 + rng() * 2, clapEnd: 0, rung: false });
    run.loud = () => run.t >= run.clap && run.t < run.clapEnd;
    // how loud you can be at x: a whisper next to it, nearly anything far away
    run.limit = (x) => { const d = Math.min(...run.hunters.map((h) => Math.abs(h.x - x))); return Math.min(1.1, 0.16 + Math.max(0, d - 5) * 0.026 * (1 - run.t / 200)); };
    run.step = (dt, inputs) => {
      run.t += dt;
      if (twist === 'storm') { if (!run.rung && run.t > run.clap - 1) { run.rung = true; run.emit('flash'); } if (run.clapEnd < run.clap && run.t >= run.clap) { run.clapEnd = run.clap + 1.9; run.emit('thunder'); } if (run.clapEnd >= run.clap && run.t > run.clapEnd) { run.clap = run.t + 4 + rng() * 4; run.rung = false; } }
      const cover = run.loud(); let top = null, most = 0.35;
      for (const p of pids) {
        const a = run.actors[p]; if (!a.alive || a.done) { a.moving = false; continue; }
        const go = run.t < a.stun ? 0 : Math.max(0, Math.min(1, inputs[p]?.tilt || 0)); a.v += (go - a.v) * Math.min(1, dt * 9); if (go === 0 && a.v < 0.03) a.v = 0;
        const was = a.x; a.x = Math.min(FAR, a.x + SPEED * (twist === 'storm' ? 0.68 : 1) * a.v * dt); a.moving = a.v > 0.04;
        for (const y of a.toys) if (was < y && a.x >= y && a.v > 0.4) { a.squeak = run.t; run.emit('squeak', { pid: p }); }
        a.noise = cover ? 0 : a.v + (run.t - a.squeak < 0.45 ? 0.9 : 0); const over = a.noise - run.limit(a.x);
        a.ear = Math.max(0, Math.min(1, a.ear + (run.t < a.stun + 0.6 ? -1 : over > 0 ? 0.55 + over * 2.4 : -0.9) * dt));
        if (a.ear >= 1) { a.ear = 0; a.v = 0; if (a.strikes++) { run.kill(p); continue; } Object.assign(a, { stun: run.t + 1.4, x: Math.max(0, a.x - BACK) }); run.emit('zap', { pid: p }); continue; }
        if (a.noise > most) { most = a.noise; top = p; }
        if (a.x >= FAR) { a.done = run.t; run.emit('safe', { pid: p }); }
      }
      run.hunters.forEach((h, i) => {
        if (top && i === 0) { h.to = run.actors[top].x; h.hunt = top; } else { h.hunt = null; if (Math.abs(h.to - h.x) < 2 || run.t > h.think) { const L = run.living().filter((p) => !run.actors[p].done); h.think = run.t + 3 + rng() * 2; h.to = L.length && rng() < 0.55 ? run.actors[L[Math.floor(rng() * L.length)]].x + (rng() - 0.3) * 30 : rng() * 100; h.to = Math.max(4, Math.min(97, h.to)); } }
        const d = h.to - h.x; if (Math.abs(d) > 1) h.dir = Math.sign(d); h.x += Math.sign(d) * Math.min(Math.abs(d), (h.hunt ? 13 : 9) * dt);
      });
      if (run.t >= LIMIT || pids.every((p) => !run.actors[p].alive || run.actors[p].done)) run.over = true;
    };
    run.ranking = () => race(run, pids);
    return run;
  },
  bot(run, pid, rng) {
    const a = run.actors[pid], b = (run.bots[pid] ??= { next: 0, v: 0, nerve: 0.8 + rng() * 0.28 }); if (run.t < b.next) return { tilt: b.v }; b.next = run.t + 0.2 + rng() * 0.25;
    const toy = a.toys.some((y) => y > a.x - 0.5 && y - a.x < 3); b.v = run.loud() ? 1 : Math.max(0.1, Math.min(0.85, run.limit(a.x) * b.nerve + (rng() - 0.5) * 0.14)); if (toy && rng() < 0.9) b.v = Math.min(b.v, 0.36); if (a.ear > 0.45) b.v = rng() < 0.85 ? 0 : b.v; return { tilt: b.v };
  },
};
