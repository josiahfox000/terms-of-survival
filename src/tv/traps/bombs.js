// Fireworks night. Small bombs go up behind the fence, big ones come down on the lawn.
import { R, disc, grad, line, text, big, art } from '../gfx.js';
import { drawPerson, drawDeath, tag } from '../people.js';
import { mid, LANES, RISE, FALL, BOOM } from '../../core/traps/bombs.js';
const X = (x) => 40 + x * 5.6, W = 56, FLOOR = 306; let bg;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 210, ['#0c1030', '#1c2050', '#3c2f68', '#7a4470']); for (let i = 0; i < 90; i++) R(g, i % 4 ? '#8a90c0' : '#fff', (i * 97) % 640, (i * 53) % 150, 1, 1); disc(g, '#241c48', 120, 214, 190, 40); disc(g, '#2c2252', 460, 216, 240, 48); for (let i = 0; i < 10; i++) { const x = X(mid(i)); R(g, '#0c0818', x - 7, 174, 14, 16); R(g, '#5a6080', x - 5, 176, 10, 14); R(g, '#9aa0c0', x - 6, 175, 12, 2); }
  for (let x = 0; x < 640; x += 16) { R(g, '#1c1220', x, 190, 15, 40); R(g, '#6a4438', x + 1, 192, 13, 38); R(g, '#8a5c48', x + 1, 192, 3, 38); } R(g, '#4a2c28', 0, 200, 640, 4); grad(g, 0, 228, 640, 132, ['#2f6a3c', '#26582f', '#1c4426']);
  for (let i = 0; i < LANES; i++) { const x = X(i * 10); for (let j = 0; j < 8; j++) R(g, i % 2 ? '#3a7a46' : '#357040', x + 1, 274 + j * 6, W - 2, 5); R(g, '#1c4426', x, 272, 2, 50); } R(g, '#1c4426', X(100), 272, 2, 50); R(g, '#12301a', X(0), 322, 562, 3);
}));
const bomb = (g, x, y, r, t) => { x = Math.round(x); y = Math.round(y); disc(g, '#8a90b0', x, y, r + Math.max(1, r * 0.12)); disc(g, '#1b1a2c', x, y, r); disc(g, '#4a4a70', x - r * 0.35, y - r * 0.35, r * 0.3); R(g, '#8a90b0', x - r * 0.25, y - r * 1.25, r * 0.5, r * 0.35); const f = Math.floor(t * 20) % 2; disc(g, '#ff8a1e', x + r * 0.3, y - r * 1.5, Math.max(2, r * 0.3) + f); disc(g, '#ffe14a', x + r * 0.3, y - r * 1.5, Math.max(1, r * 0.16) + f); };
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); const late = run.over ? run.late || 0 : 0, t = run.t + late;
  if (run.state === 'show') { let seen = 0; for (const s of run.shows) { for (const b of s.bombs) { const k = (run.t - b.at) / RISE; if (k < 0 || k > 1) continue; seen = s.n + 1; const x = X(mid(b.lane)), y = 176 - 196 * (1 - (1 - k) ** 1.5); for (let j = 1; j < 7; j++) R(g, j % 2 ? '#ffb04a' : '#8a5a70', x - 1, y + 10 + j * 6, 3, 3); bomb(g, x, y, 9, clock + b.lane); } } big(g, run.shows.length > 1 && seen ? `PATTERN ${seen}` : 'REMEMBER THIS!', 320, 204, 2, ['#fff', '#bff4ff', '#5ae0ff']); }
  if (run.state === 'wait') big(g, run.twist === 'mirror' ? 'FLIP IT!' : 'FIND THE GAP!', 320, 120, 2);
  const P = Object.keys(run.actors).map((p, i) => ({ p, a: run.actors[p], y: FLOOR + (i % 3) * 7, i })).sort((a, b) => a.y - b.y); for (const { p, a, y } of P) if (a.alive || t - a.diedAt > 0.16) a.alive ? drawPerson(g, who(p), X(a.x), y, run.state === 'fall' ? 'scared' : Math.abs(a.tilt) > 0.15 ? 'run' : 'stand', clock + a.x) : drawDeath(g, 'bombed', who(p), X(a.x), y, t - a.diedAt - 0.16);
  P.filter((o) => o.a.alive).sort((a, b) => a.a.x - b.a.x).forEach(({ p, a }, k) => tag(g, who(p), X(a.x), [324, 242, 232, 222][k % 4]));
  if (run.state === 'fall') { const k = Math.min(1, (run.t - run.from) / FALL); for (const l of run.drops) { g.globalAlpha = 0.2 + k * 0.4; disc(g, '#000', X(mid(l)), 300, 8 + k * 16, 3 + k * 4); g.globalAlpha = 1; bomb(g, X(mid(l)), -40 + 325 * k ** 1.6, 21, clock + l); } }
  if (run.state === 'boom') { const k = Math.min(1, (t - run.from) / BOOM); for (const l of run.drops) { const x = X(mid(l)), r = 27 * (1 - (1 - k) ** 3); g.globalAlpha = 1 - k; disc(g, '#4a3a44', x, 288 - k * 34, r, r * 1.1); g.globalAlpha = Math.max(0, 1 - k * 1.6); disc(g, '#ff8a1e', x, 288 - k * 14, r * 0.95, r * 1.15); disc(g, '#ffe14a', x, 290 - k * 10, r * 0.65); g.globalAlpha = 1; } }
  if (run.wave) text(g, `WAVE ${run.wave}`, 320, 6, '#fff', 0.5);
}
