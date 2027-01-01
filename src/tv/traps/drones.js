// The backyard at night. Your color is your problem.
import { R, disc, grad, line, text, art } from '../gfx.js';
import { drawPerson, drawDeath, tag, chances, drone } from '../people.js';
import { byId } from '../../core/family.js';
import { RELOAD, SHOT, GUN } from '../../core/traps/drones.js';
const Y = 314; let bg, pops = [], seen = null;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 270, ['#070b1e', '#101a3a', '#20305a', '#3c4a78']); for (let i = 0; i < 80; i++) R(g, '#cfe0ff', (i * 83) % 640, (i * 37) % 190, 1, 1); disc(g, '#1b1a28', 560, 46, 25); disc(g, '#e6e8f1', 560, 46, 23); disc(g, '#1b1a28', 560, 46, 16); R(g, '#62f0e0', 552, 40, 4, 5); R(g, '#62f0e0', 564, 40, 4, 5); for (let i = -7; i <= 7; i++) R(g, '#62f0e0', 560 + i, 54 - (i * i) / 16, 1, 2);
  for (let x = 0; x < 640; x += 17) { R(g, '#3a2a30', x, 228, 15, 66); R(g, '#5a4244', x, 228, 2, 66); R(g, '#3a2a30', x + 3, 225, 9, 3); } R(g, '#2c2026', 0, 244, 640, 4); R(g, '#2c2026', 0, 276, 640, 4);
  grad(g, 0, 290, 640, 70, ['#1f4a34', '#173a2a', '#0f261e']); for (let i = 0; i < 150; i++) R(g, '#2c6444', (i * 59) % 640, 292 + ((i * 31) % 64), 1, 3);
}));
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); const pids = Object.keys(run.actors);
  if (seen !== run) { seen = run; pops = []; run.pops = pops; }
  if (run.twist === 'windy') { const s = Math.sign(run.wind), k = Math.abs(run.wind) / 280; for (let i = 0; i < 18; i++) { g.globalAlpha = 0.35; R(g, '#cfe0ff', (((i * 97 + clock * run.wind * 1.4) % 700) + 700) % 700 - 30, 30 + ((i * 53) % 210), 10 + k * 30, 1); g.globalAlpha = 1; } R(g, '#c9ccd8', 319, 14, 2, 34); for (let i = 0; i < 6 + k * 24; i++) R(g, '#ff8a4a', 320 + s * i, 15 + Math.sin(clock * 8 + i * 0.3) * 1.5, 1, 12 - i * 0.25); text(g, 'WIND', 320, 52, '#cfe0ff', 0.5); }
  for (const p of pids) { const a = run.actors[p], c = byId[who(p)].color; if (!a.alive || !a.aim) continue; const len = Math.hypot(a.ax, a.ay); if (len < 0.1) continue;
    let x = a.x, y = GUN, vx = (-a.ax / len) * SHOT, vy = (-a.ay / len) * SHOT; const ready = run.t >= a.load; for (let i = 0; i < 46; i++) { vx += run.wind * 0.04; x += vx * 0.02; y += vy * 0.02; if (i % 3 === 1) R(g, ready ? c : '#6a7090', x - 1, y - 1, 3, 3); } }
  for (const p of pids) {
    const a = run.actors[p], id = who(p), c = byId[id].color; if (!a.alive) { drawDeath(g, 'droned', id, a.x, Y, run.t - a.diedAt + (run.over ? run.late || 0 : 0)); tag(g, id, a.x, Y + 6); continue; }
    const len = Math.hypot(a.ax, a.ay) || 1, ux = a.aim ? a.ax / len : 0, uy = a.aim ? a.ay / len : 1; drawPerson(g, id, a.x, Y, 'push', clock + a.x);
    // a slingshot as wide as they are, held overhead
    const X = Math.round(a.x), W = (x, y, w, h) => { R(g, '#12080f', X + x - 1, y - 1, w + 2, h + 2); R(g, '#b0743c', X + x, y, w, h); }; for (const s of [-22, 19]) W(s, GUN - 8, 4, 30); W(-22, GUN + 12, 45, 4);
    for (const s of [-1, 1]) line(g, '#fff0c8', X + s * 20, GUN - 6, X + ux * 15, GUN + uy * 11, 2); if (run.t >= a.load) { disc(g, '#12080f', X + ux * 15, GUN + uy * 11, 6); disc(g, c, X + ux * 15, GUN + uy * 11, 5); }
    tag(g, id, a.x, Y + 6); chances(g, a, a.x, Y + 16);
  }
  for (const s of run.shots) { const c = byId[who(s.p)].color; disc(g, '#12080f', s.x, s.y, 5); disc(g, c, s.x, s.y, 4); R(g, '#fff', s.x - 1, s.y - 1, 1, 1); }
  for (const p of pids) for (const d of run.actors[p].alive ? run.actors[p].drones : []) if (d.k > 0) { const k = 1.25 + d.k * 0.55; drone(g, d.x, d.y, byId[who(p)].color, clock + d.ph, k); tag(g, who(p), d.x, d.y + 7 * k + 4); if (d.k > 0.8 && Math.floor(clock * 5) % 2) text(g, '!', d.x, d.y - 26, '#ff6a5a', 0.5); }
  for (const q of pops) { const t = clock - (q.at ??= clock); if (t > 0.45) continue; for (let i = 0; i < 10; i++) { const a = i * 0.63; R(g, i % 2 ? '#ffe14a' : byId[who(q.pid)].color, q.x + Math.cos(a) * t * 70, q.y + Math.sin(a) * t * 70 + t * t * 60, 3, 3); } }
}
