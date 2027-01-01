// Eight self-driving cars, one cliff. Everybody's lane is set back a little so you can see every face.
import { R, disc, grad, line, text, big, art } from '../gfx.js';
import { drawPerson, drawDeath, tag } from '../people.js';
import { byId } from '../../core/family.js';
const X = (x, k) => 62 + x * 4.3 + k * 9; let bg = {};
const lanes = (n) => { const gap = Math.min(30, 196 / Math.max(1, n - 1)); return Array.from({ length: n }, (_, i) => (n < 2 ? 250 : 322 - gap * (n - 1) + i * gap)); };
// the edge leans with the lanes: k counts from the back
const room = (n) => (bg[n] ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 220, ['#f08a5a', '#f4a86a', '#f8cc8c', '#fbe4b0']); disc(g, '#fff0c8', 500, 92, 30); disc(g, '#c8785a', 560, 250, 120, 90); disc(g, '#b0644e', 620, 290, 110, 130); disc(g, '#d8906a', 120, 176, 180, 50); disc(g, '#c8785a', 330, 178, 130, 40); R(g, '#b0644e', 0, 214, 640, 146); grad(g, 400, 230, 240, 130, ['#9a5a5a', '#5a3a50', '#3a2640']);
  const L = lanes(n), top = L[0] - 24, bot = 336, slope = 9 / ((L[1] ?? L[0] + 30) - L[0]), edge = (y) => X(100, 0) + (y - L[0]) * slope; for (let y = top; y < 360; y++) { const e = Math.round(edge(y)); R(g, y < top + 3 ? '#e8b878' : y > bot ? '#6a4034' : '#4a4a58', 0, y, e, 1); if (y > bot) for (let i = 0; i < 9; i++) R(g, '#57332a', ((i * 71 + y * 13) % 480), y, 10, 1); R(g, '#8a5640', e, y, 5, 1); R(g, '#5a3630', e + 5, y, 5, 1); if (y % 3 === 0) R(g, '#5a5a6a', (y * 37) % 430, y, 14, 1); }
  for (const y of L) { for (let x = 0; x < edge(y) - 40; x += 34) R(g, '#e8dca0', x + 6, y + 5, 16, 2); } for (let y = top + 3; y <= bot; y++) { const e = Math.round(edge(y)); R(g, Math.floor((y - top) / 7) % 2 ? '#ff4b3e' : '#fff', e - 5, y, 5, 1); }
  R(g, '#3a2416', edge(top) - 34, top - 40, 4, 44); R(g, '#3a2416', edge(top) - 62, top - 52, 60, 22); R(g, '#ffd23f', edge(top) - 60, top - 50, 56, 18); text(g, 'CLIFF', edge(top) - 32, top - 45, '#1b1a28', 0.5, null);
}));
export function car(g, id, x, y, t, { ang = 0, scared = false, skid = false } = {}) {
  const c = byId[id].color; g.save(); g.translate(Math.round(x), Math.round(y)); if (ang) g.rotate(ang); g.save(); g.beginPath(); g.rect(-40, -80, 80, 66); g.clip(); drawPerson(g, id, -4, 8, scared ? 'carried' : skid ? 'push' : 'stand', t, { shadow: false }); g.restore(); const b = skid || ang ? 0 : Math.round(Math.sin(t * 30) * 0.6);
  R(g, '#12080f', -33, -17 + b, 62, 15); R(g, c, -32, -16 + b, 60, 12); R(g, '#fff', -32, -16 + b, 60, 2); R(g, '#12080f', 15, -24 + b, 3, 8); R(g, '#bfe8ff', 18, -23 + b, 2, 7); R(g, '#ffe9a0', 25, -12 + b, 4, 4); R(g, skid ? '#ff4b3e' : '#8a2a24', -33, -12 + b, 4, 4); R(g, '#62f0e0', -4, -11 + b, 2, 2); R(g, '#62f0e0', 2, -11 + b, 2, 2); R(g, '#62f0e0', -4, -7 + b, 8, 1); for (const s of [-19, 15]) { disc(g, '#12080f', s, -2, 7); disc(g, '#8a90a4', s, -2, 3); } g.restore();
}
export function draw(g, run, who, clock) {
  const pids = Object.keys(run.actors), n = pids.length, L = lanes(n), late = run.over ? run.late || 0 : 0; g.drawImage(room(n), 0, 0);
  pids.forEach((p, k) => {
    const a = run.actors[p], id = who(p), y = L[k] + 8, x = X(a.x, k) - 29; if (!a.alive) return drawDeath(g, 'recalled', id, x, y, run.t - a.diedAt + late);
    if (a.fell) { const q = run.t - a.fell, yy = y + q * q * 340, xx = X(100, k) - 10 + q * 150; if (yy < 420) car(g, id, xx, yy, clock, { ang: Math.min(1.9, q * 2.6), scared: true }); else if (q < 1.5) for (let i = 0; i < 4; i++) { g.globalAlpha = Math.max(0, 1.5 - q) * 0.7; disc(g, '#e8dcc8', X(100, k) + 110 + i * 11, 350 - (q - 0.8) * 30, 8); g.globalAlpha = 1; } return; }
    const moving = a.braked && a.x < a.stop - 0.01; if (a.braked) { g.globalAlpha = 0.5; line(g, '#1b1a22', Math.max(0, x - 46), y + 2, x - 20, y + 2, 3); g.globalAlpha = 1; if (run.t - a.braked < 0.4) for (let i = 0; i < 4; i++) disc(g, '#dcd8d0', x - 34 - i * 7, y - i * 2, 4 - i * 0.6); }
    car(g, id, x, y, clock + k, { skid: !!a.braked, scared: run.state === 'go' && !a.braked && a.x > 82 }); if (moving && run.twist === 'ice') R(g, '#dff6ff', x - 30, y + 5, 60, 2);
  });
  if (run.twist === 'fog') { const q = run.state === 'show' || run.over ? Math.max(0, 1 - (run.over ? 9 : SHOW_(run)) * 1.6) : 1, y0 = L[0] - 80; for (let i = 0; i < 12; i++) { g.globalAlpha = q * Math.min(1, (i + 1) / 7); R(g, '#d8d2d0', 400 + i * 12 + Math.sin(clock * 0.7) * 6, y0, i < 11 ? 12 : 240, 360 - y0); } for (let i = 0; i < 16; i++) { g.globalAlpha = 0.5 * q; disc(g, '#f0ece8', 430 + ((i * 47) % 200) + Math.sin(clock * 0.7 + i) * 8, y0 + 10 + ((i * 61) % (340 - y0)), 34, 20); } g.globalAlpha = 1; }
  pids.forEach((p, k) => { const a = run.actors[p]; if (!a.alive) return; const y = L[k] - 1; R(g, '#12080f', 3, y - 7, 56, 14); R(g, '#241c30', 4, y - 6, 54, 12); text(g, byId[who(p)].name.slice(0, 7), 7, y - 3, byId[who(p)].color); });
  if (run.state === 'show' || run.over) { pids.forEach((p, k) => { const a = run.actors[p], y = L[k] - 4, s = a.gap === null ? 'OVER!' : `${(a.gap * 0.6).toFixed(1)} FT`, top = a.last > 0 && a.last === run.best; R(g, '#12080f', 556, y - 4, 82, 15); R(g, top ? '#ffd23f' : a.gap === null ? '#5a2030' : '#241c30', 557, y - 3, 80, 13); text(g, s, 561, y, top ? '#1b1a28' : '#fff', 0, top ? null : '#12080f'); text(g, String(Math.round(a.pts)), 633, y, top ? '#1b1a28' : '#8affa8', 1, top ? null : '#12080f'); }); text(g, 'TOTAL', 633, L[0] - 18, '#8affa8', 1); }
  text(g, `DRIVE ${run.drive + 1} OF 4`, 8, 8, '#fff'); if (run.state === 'ready' && run.t > 0) big(g, run.next - run.t > 0.5 ? 'BUCKLE UP' : 'GO!', 320, 40, 3);
}
const SHOW_ = (run) => 2.6 - (run.next - run.t);
