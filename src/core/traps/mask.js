// Breathe Easy. Toxic gas everywhere and one gas mask. Wear it to score, and every second you keep it is worth more than the last. Punch to steal.
import { baseRun, ties } from './base.js';
export const TIME = 45, WALK = 150, JUMP = 462, G = 1050, REACH = 42, CAP = 15, GRACE = 1.6, BURST = 95;
export const PLATS = [[16, 624, 308], [64, 206, 248], [434, 576, 248], [246, 394, 218], [84, 190, 172], [450, 556, 172], [268, 372, 142]];
// 1 point a second to start, doubling every 3 seconds you hang on
export const rate = (held) => 2 ** (Math.min(CAP, held) / 3);
const clamp = (v) => Math.max(-1, Math.min(1, v));
export default {
  id: 'mask', name: 'BREATHE EASY', verb: 'GET THE MASK', control: 'brawl', death: 'gassed',
  twists: [
    { id: 'plain', name: 'STALE AIR', tip: 'PUNCH WHOEVER HAS THE MASK. KEEP IT ON TO SCORE FASTER AND FASTER.' },
    { id: 'helium', name: 'HELIUM LEAK', tip: 'THE GAS MAKES YOU FLOATY. JUMP WAY HIGHER.' },
    { id: 'pair', min: 4, name: 'BUY ONE GET ONE', tip: 'THERE ARE TWO MASKS. YOU CAN ONLY WEAR ONE.' },
    { id: 'slippery', name: 'ONE SIZE FITS NONE', tip: 'THE MASK POPS OFF IF YOU WEAR IT TOO LONG.' },
  ],
  create({ pids, rng, twist = 'plain' }) {
    const spots = pids.map((_, i) => i).sort(() => rng() - 0.5); let i = 0;
    const run = baseRun(pids, 'gassed', () => ({ x: pids.length < 2 ? 320 : 60 + (520 * spots[i++]) / (pids.length - 1), y: 308, vx: 0, vy: 0, face: 1, ground: true, pts: 0, stun: 0, safe: 0, punch: -9, held: 0, hot: false, drop: 0, tell: { pts: 0 } }));
    const mask = (x) => ({ at: null, x, y: 100, vx: 0, vy: 0, got: 0, free: 0 }); Object.assign(run, { twist, left: TIME, masks: twist === 'pair' && pids.length > 3 ? [mask(150), mask(490)] : [mask(320)] });
    const gv = twist === 'helium' ? 0.45 : 1, fall = (o, dt, drop = false) => { o.vy += G * gv * dt; const was = o.y; o.y += o.vy * dt; o.ground = false; if (o.vy >= 0) for (const [a, b, y] of PLATS) if (o.x > a - 6 && o.x < b + 6 && was <= y + 0.01 && o.y >= y && !(drop && y < 308)) { o.y = y; o.vy = 0; o.ground = true; } if (o.y > 308) { o.y = 308; o.vy = 0; o.ground = true; } };
    run.has = (p) => run.masks.find((m) => m.at === p);
    const take = (m, p) => { if (m.at) run.actors[m.at].held = 0; m.at = p; m.got = run.t; run.actors[p].held = 0; run.emit('grab', { pid: p }); };
    const loose = (m, dir) => { const a = run.actors[m.at]; Object.assign(m, { x: a.x, y: a.y - 40, vx: dir * 130, vy: -300, free: run.t + 0.5 }); a.held = 0; m.at = null; run.emit('pop', {}); };
    run.step = (dt, inputs) => {
      run.t += dt; run.left = Math.max(0, TIME - run.t); const P = pids.map((p) => [p, run.actors[p], inputs[p] || {}]);
      for (const [p, a, v] of P) {
        const ok = run.t > a.stun, go = ok ? clamp(v.tilt || 0) : 0; if (ok) a.vx = go * WALK * (run.has(p) ? 1.08 : 1); else a.vx *= 1 - 3 * dt; if (Math.abs(go) > 0.15) a.face = Math.sign(go); a.go = go;
        if (v.taps > 0) a.want = run.t; if (ok && a.ground && run.t - (a.want ?? -9) < 0.12) { a.vy = -JUMP * (gv < 1 ? 0.86 : 1); a.want = -9; run.emit('hop', { pid: p }); } if (ok && (v.ay || 0) > 0.7 && a.ground && a.y < 308) a.drop = run.t + 0.2;
        a.x = Math.max(24, Math.min(616, a.x + a.vx * dt)); fall(a, dt, run.t < a.drop);
      }
      for (const m of run.masks) { if (m.at) continue; m.x = Math.max(24, Math.min(616, m.x + m.vx * dt)); fall(m, dt); if (m.ground) m.vx *= 1 - 5 * dt; if (run.t > m.free) { const near = P.filter(([p, a]) => !run.has(p) && run.t > a.stun && Math.abs(a.x - m.x) < 22 && a.y - m.y > -20 && a.y - m.y < 62).sort((x, y) => Math.abs(x[1].x - m.x) - Math.abs(y[1].x - m.x)); if (near.length) take(m, near[0][0]); } }
      // punches: whoever is closest in front of you. If they have the mask, now you do.
      for (const [p, a, v] of [...P].sort(() => rng() - 0.5)) {
        if (!v.shot || run.t < a.stun || run.t - a.punch < 0.55) continue; a.punch = run.t; const hits = P.filter(([q, o]) => q !== p && Math.abs(o.x - a.x) < REACH && Math.abs(o.y - a.y) < 44 && ((o.x - a.x) * a.face > -12)), c = hits.sort((x, y) => (run.has(y[0]) ? 1 : 0) - (run.has(x[0]) ? 1 : 0) || Math.abs(x[1].x - a.x) - Math.abs(y[1].x - a.x))[0]; if (!c) { run.emit('swing'); continue; }
        const [q, o] = c, m = run.has(q), dir = Math.sign(o.x - a.x) || a.face; if (m ? run.t - m.got < GRACE : run.t < o.safe) { run.emit('swing'); continue; }
        Object.assign(o, { stun: run.t + (m ? 0.7 : 0.4), safe: run.t + 1.3, vx: dir * 210, vy: -190, ground: false }); run.emit('punch', { pid: p }); if (m) { if (run.has(p)) loose(m, dir); else { take(m, p); for (const [r, c2] of P) if (r !== p && r !== q && Math.hypot(c2.x - a.x, c2.y - a.y) < BURST) Object.assign(c2, { stun: run.t + 0.45, vx: (Math.sign(c2.x - a.x) || 1) * 230, vy: -170, ground: false }); } } // stealing it shoves everybody back, so you get a head start
      }
      for (const m of run.masks) if (m.at) { const a = run.actors[m.at]; a.held += dt; a.pts += rate(a.held) * dt; if (twist === 'slippery' && a.held > 7) loose(m, rng() < 0.5 ? -1 : 1); }
      for (const [p, a] of P) { a.hot = !!run.has(p); const n = Math.floor(a.pts); if (n !== a.tell.pts) a.tell = { pts: n }; }
      if (run.t > TIME - 5 && Math.ceil(run.left) !== run.beep) { run.beep = Math.ceil(run.left); run.emit('tick'); }
      if (run.t >= TIME) { for (const p of run.ranking()[0]) run.actors[p].done = run.t; for (const p of pids) run.kill(p); run.over = true; }
    };
    run.ranking = () => ties(pids.map((p) => [p, run.actors[p].pts])); return run;
  },
  bot(run, pid, rng) {
    const a = run.actors[pid], b = (run.bots[pid] ??= { next: 0, v: {}, slow: 0.14 + rng() * 0.14, side: 1 }); if (run.t < b.next) return { ...b.v, taps: 0, shot: null }; b.next = run.t + b.slow * (0.7 + rng() * 0.6);
    const mine = run.has(pid), v = { tilt: 0, taps: 0, ay: 0, shot: null };
    if (mine) { const foes = Object.entries(run.actors).filter(([p]) => p !== pid).map(([, o]) => o).sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y)), f = foes[0]; if (f && Math.hypot(f.x - a.x, f.y - a.y) < 130) { b.side = Math.sign(a.x - f.x) || 1; if (a.x < 60) b.side = 1; if (a.x > 580) b.side = -1; v.tilt = b.side; if (rng() < 0.3) v.taps = 1; if (Math.abs(f.x - a.x) < REACH && rng() < 0.25) v.shot = { ax: 0, ay: 0 }; } }
    else { const m = [...run.masks].sort((x, y) => Math.abs((x.at ? run.actors[x.at].x : x.x) - a.x) - Math.abs((y.at ? run.actors[y.at].x : y.x) - a.x))[0], o = m.at ? run.actors[m.at] : m, dx = o.x - a.x, dy = o.y - a.y; v.tilt = Math.abs(dx) > 14 ? Math.sign(dx) : dy < -40 ? (rng() < 0.5 ? 0.6 : -0.6) : 0; if (dy < -30 && rng() < 0.5) v.taps = 1; if (dy > 40 && rng() < 0.4) v.ay = 1; if (m.at && Math.abs(dx) < REACH && Math.abs(dy) < 44 && rng() < 0.3) v.shot = { ax: 0, ay: 0 }; }
    b.v = v; return v;
  },
};
