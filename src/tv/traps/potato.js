// The garage. Everybody in a ring, and a battery with a bad attitude.
import { R, disc, grad, line, text, art } from '../gfx.js';
import { drawPerson, drawDeath, tag, chances } from '../people.js';
import { byId } from '../../core/family.js';
import { CX, CY } from '../../core/traps/potato.js';
let bg;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 110, ['#2c3a44', '#3b4d58', '#4a5f6a']); for (let y = 14; y < 104; y += 18) { R(g, '#24313a', 190, y, 260, 2); R(g, '#5d7480', 190, y + 2, 260, 1); } R(g, '#1a242b', 186, 8, 4, 100); R(g, '#1a242b', 450, 8, 4, 100);
  for (const [x, c] of [[40, '#c8503c'], [70, '#e0b030'], [100, '#4a90c8'], [520, '#6fae58'], [556, '#c8503c'], [590, '#b8c2d2']]) { R(g, '#1a242b', x - 1, 29, 8, 42); R(g, '#8a5a34', x, 46, 6, 24); R(g, c, x - 5, 30, 16, 14); } R(g, '#1a242b', 24, 76, 130, 5); R(g, '#1a242b', 500, 76, 120, 5);
  grad(g, 0, 108, 640, 252, ['#7c8288', '#6a7076', '#565c62']); R(g, '#20282e', 0, 106, 640, 3); for (const [x, y, r] of [[120, 300, 30], [540, 160, 22], [330, 212, 46]]) { g.globalAlpha = 0.16; disc(g, '#10151a', x, y, r, r * 0.45); g.globalAlpha = 1; }
  for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.283; if (i % 3) R(g, '#e0b030', CX + Math.cos(a) * 262 - 2, CY + 8 + Math.sin(a) * 118 - 1, 6, 3); }
}));
export function battery(g, x, y, hot, t, k = 1) { // hot 0..1
  const on = Math.sin(t * (6 + hot * 34)) > 0, s = k * (1 + (on ? hot * 0.22 : 0)), w = Math.round(13 * s), h = Math.round(22 * s); x = Math.round(x); y = Math.round(y);
  R(g, '#12080f', x - w - 1, y - h - 1, w * 2 + 2, h * 2 + 2); R(g, '#12080f', x - 6, y - h - 6, 12, 6); R(g, '#d8dce8', x - 5, y - h - 5, 10, 5); R(g, on ? '#ff4b3e' : '#2e2a3a', x - w, y - h, w * 2, h * 2); R(g, '#e0a030', x - w, y - h, w * 2, Math.round(h * 0.55)); R(g, '#fff0c8', x - w + 2, y - h, 3, h * 2);
  R(g, '#fff', x - 7, y - 3, 5, 6); R(g, '#fff', x + 3, y - 3, 5, 6); R(g, '#12080f', x - 5, y - 1, 2, 3); R(g, '#12080f', x + 4, y - 1, 2, 3); R(g, '#fff', x - 5, y + 9, 11, 3); if (on && hot > 0.4) for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 9; R(g, '#ffe14a', x + Math.cos(a) * (w + 9), y + Math.sin(a) * (h + 6), 3, 3); }
}
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); const P = Object.keys(run.actors).map((p) => ({ p, a: run.actors[p], ...run.pos(p) })).sort((a, b) => a.y - b.y), hot = (c) => Math.max(0, Math.min(1, (run.t - c.born) / c.life)), late = run.over ? run.late || 0 : 0;
  for (const { p, a, x, y } of P) {
    const id = who(p), Y = y + 22; if (!a.alive) { drawDeath(g, 'boom', id, x, Y, run.t - a.diedAt + late); continue; }
    const flying = run.cells.some((c) => c.to === p); drawPerson(g, id, x, Y, a.hot ? 'carried' : flying ? 'push' : 'stand', clock + x); if (a.swat > run.t - 0.2) for (const s of [-1, 1]) line(g, '#fff', x + s * 16, Y - 46, x + s * 26, Y - 54, 2);
  }
  for (const { p, a, x, y } of P) { tag(g, who(p), x, y + 26); if (a.alive) chances(g, a, x, y + 36); }
  for (const c of run.cells) {
    if (c.at !== null) {
      const o = run.pos(c.at), a = run.actors[c.at], Y = o.y - 52; battery(g, o.x + Math.sin(clock * 30) * hot(c) * 2, Y, hot(c), clock); if (run.twist === 'sticky' && run.t - c.got < 1.1) text(g, 'STUCK!', o.x, Y - 38, '#ffd23f', 0.5);
      if (a.aim) { const to = run.target(c.at, a.ax, a.ay, c), q = to && run.pos(to); if (q) { const col = byId[who(c.at)].color, n = Math.hypot(q.x - o.x, q.y - o.y); for (let d = 26; d < n - 20; d += 12) R(g, col, o.x + ((q.x - o.x) * d) / n - 2, o.y - 10 + ((q.y - o.y) * d) / n - 2, 4, 4); } }
    } else { const k = Math.max(0, Math.min(1, 1 - (c.lands - run.t) / 0.5)), a = run.pos(c.from), b = run.pos(c.to); battery(g, a.x + (b.x - a.x) * k, a.y - 52 + (b.y - a.y) * k - Math.sin(k * Math.PI) * 46, hot(c), clock); }
  }
}
