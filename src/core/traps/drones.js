// Drone Zone. A slingshot each, and a drone in your color that wants to take you away. Positions are TV pixels.
import { baseRun } from './base.js';
export const RELOAD = 0.5, SHOT = 420, REACH = 15, GUN = 242, TOP = 24;
export default {
  id: 'drones', name: 'DRONE ZONE', verb: 'PULL AND SHOOT', control: 'aim', death: 'droned',
  twists: [
    { id: 'plain', name: 'AIR MAIL', tip: 'PULL BACK AND LET GO. YOU CAN ONLY HIT YOUR OWN COLOR.' },
    { id: 'windy', name: 'WIND ADVISORY', tip: 'THE WIND BENDS YOUR SHOTS. CHECK THE FLAG.' },
    { id: 'twins', name: 'BUY ONE, GET ONE', tip: 'TWO DRONES EACH. SHOOT THE CLOSER ONE FIRST!' },
    { id: 'dodgy', name: 'DODGY DRONES', tip: 'THEY HOP SIDEWAYS. SHOOT RIGHT AFTER A HOP.' },
  ],
  create({ pids, rng, twist = 'plain' }) {
    let i = 0; const wide = Math.min(118, 560 / pids.length);
    const run = baseRun(pids, 'droned', () => ({ x: 320 + (i++ - (pids.length - 1) / 2) * wide, strikes: 0, kills: 0, load: 0, ax: 0, ay: 0, aim: false, drones: [], carry: 0 }));
    Object.assign(run, { twist, shots: [], wind: 0, gust: 0 });
    const spawn = (a, wait = 0) => a.drones.push({ x0: Math.max(30, Math.min(610, a.x + (rng() * 2 - 1) * 190)), from: run.t + wait, dur: Math.max(2, 7.2 * 0.91 ** a.kills * (1 - run.t / 260)) * (twist === 'twins' ? 1.45 : 1), wig: 8 + Math.min(34, a.kills * 4), ph: rng() * 6, hop: 0, hops: 0, x: -99, y: -99 });
    for (const p of pids) { spawn(run.actors[p], 0.5); if (twist === 'twins') spawn(run.actors[p], 3); }
    const place = (a, d) => {
      const k = Math.max(0, (run.t - d.from) / d.dur), e = k ** 1.25;
      if (twist === 'dodgy') { const h = Math.floor(k * d.dur / 1.05); if (h !== d.hops) { d.hops = h; d.to = (rng() * 2 - 1) * 75; } d.hop += ((d.to || 0) - d.hop) * 0.2; }
      d.x = d.x0 + (a.x - d.x0) * e + Math.sin(run.t * 3 + d.ph) * d.wig * (1 - e) + d.hop * (1 - e); d.y = TOP + (GUN - TOP) * e; d.k = k;
    };
    run.step = (dt, inputs) => {
      run.t += dt;
      if (twist === 'windy') { if (run.t > run.gust) { run.gust = run.t + 5 + rng() * 3; run.want = (rng() < 0.5 ? -1 : 1) * (90 + rng() * 190); run.emit('gust'); } run.wind += (run.want - run.wind) * dt * 2; }
      for (const p of pids) {
        const a = run.actors[p], i = inputs[p] || {}; if (!a.alive) continue;
        a.aim = !!i.hold; if (i.hold) { a.ax = i.ax; a.ay = i.ay; }
        const s = i.shot, len = s && Math.hypot(s.ax, s.ay);
        if (s && len > 0.1 && run.t >= a.load) { a.load = run.t + RELOAD; run.shots.push({ p, x: a.x, y: GUN, vx: (-s.ax / len) * SHOT, vy: (-s.ay / len) * SHOT, t: 0 }); run.emit('shoot'); }
        for (const d of a.drones) place(a, d);
      }
      for (const s of run.shots) {
        s.t += dt; s.vx += run.wind * dt * 2; s.x += s.vx * dt; s.y += s.vy * dt; const a = run.actors[s.p];
        const hit = a.alive && a.drones.find((d) => run.t > d.from && Math.hypot(d.x - s.x, d.y - s.y) < REACH);
        if (hit) { s.gone = true; a.kills++; a.drones.splice(a.drones.indexOf(hit), 1); spawn(a, 0.35); run.emit('pop', { pid: s.p, x: hit.x, y: hit.y }); }
      }
      run.shots = run.shots.filter((s) => !s.gone && s.x > -20 && s.x < 660 && s.y > -20 && s.y < 380);
      for (const p of run.living()) { const a = run.actors[p], d = a.drones.find((q) => q.k >= 1); if (!d) continue; if (a.strikes++) { run.kill(p); continue; } a.drones.splice(a.drones.indexOf(d), 1); a.kills = Math.max(0, a.kills - 2); spawn(a, 1.2); run.emit('zap', { pid: p }); }
      run.settle();
    };
    return run;
  },
  bot(run, pid, rng) {
    const a = run.actors[pid], b = (run.bots[pid] ??= { next: 1 + rng(), off: 0.1 + rng() * 0.05, ax: 0, ay: 1 });
    const d = [...a.drones].filter((q) => q.k > 0.05).sort((x, y) => y.k - x.k)[0];
    if (!d) return {};
    const t = Math.hypot(d.x - a.x, d.y - GUN) / SHOT, vx = b.d === d ? (d.x - b.x) / Math.max(0.01, run.t - b.t) : 0; if (b.d !== d || run.t - b.t > 0.1) Object.assign(b, { vx, d, x: d.x, t: run.t });
    const ang = Math.atan2(d.y + ((GUN - TOP) / d.dur) * t - GUN, d.x + (b.vx || 0) * t * 0.7 - run.wind * t * t - a.x);
    if (run.t < b.next) return { hold: 1, ax: -Math.cos(ang) * 0.8, ay: -Math.sin(ang) * 0.8 };
    b.next = run.t + 0.75 + rng() * 0.7; const z = ang + (rng() + rng() - 1) * b.off * 2.4; return { hold: 1, ax: -Math.cos(z), ay: -Math.sin(z), shot: { ax: -Math.cos(z), ay: -Math.sin(z) } };
  },
};
