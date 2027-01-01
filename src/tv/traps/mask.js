// A leaky chemical plant, six ledges, one gas mask.
import { R, disc, grad, line, text, big, art } from '../gfx.js';
import { drawPerson, drawDeath, tags } from '../people.js';
import { byId } from '../../core/family.js';
import { PLATS, rate } from '../../core/traps/mask.js';
let bg;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 320, ['#1c2a24', '#2a3e30', '#3c5638']); for (const x of [20, 150, 430, 560]) { R(g, '#16211c', x - 2, 30, 64, 280); R(g, '#3a4a44', x, 32, 60, 276); R(g, '#4c6058', x + 4, 32, 8, 276); for (let y = 60; y < 300; y += 56) R(g, '#22302a', x, y, 60, 4); disc(g, '#16211c', x + 30, 110, 17); disc(g, '#e0b030', x + 30, 110, 15); disc(g, '#1b1a28', x + 30, 110, 4); for (let i = 0; i < 3; i++) { const a = i * 2.09 - 1.57; disc(g, '#1b1a28', x + 30 + Math.cos(a) * 9, 110 + Math.sin(a) * 9, 4); } }
  for (const y of [18, 34]) { R(g, '#101814', 0, y - 1, 640, 11); R(g, y < 20 ? '#8a5a3c' : '#5a7a68', 0, y, 640, 8); R(g, '#a8c8b4', 0, y, 640, 1); }
  for (const [a, b, y] of PLATS) if (y < 308) { R(g, '#0c120f', a - 2, y - 1, b - a + 4, 15); R(g, '#6a7a84', a, y, b - a, 12); R(g, '#a8bac4', a, y, b - a, 3); for (let x = a + 4; x < b - 6; x += 12) R(g, x % 24 < 12 ? '#e0b030' : '#2a2a30', x, y + 6, 10, 4); R(g, '#0c120f', (a + b) / 2 - 2, y + 14, 4, 308 - y - 14); } R(g, '#0c120f', 0, 307, 640, 53); R(g, '#566670', 0, 308, 640, 52); R(g, '#8a9aa4', 0, 308, 640, 3); for (let x = 0; x < 640; x += 40) R(g, '#3e4c54', x, 312, 2, 48);
}));
export function gasmask(g, x, y, k = 1, face = 1) { x = Math.round(x); y = Math.round(y); disc(g, '#12080f', x, y, 17 * k, 14 * k); disc(g, '#4a5a3c', x, y, 15 * k, 12 * k); disc(g, '#6f8458', x - 2, y - 3 * k, 11 * k, 7 * k); for (const s of [-1, 1]) { disc(g, '#12080f', x + s * 7 * k, y - 2 * k, 6 * k); disc(g, '#9ff0ff', x + s * 7 * k, y - 2 * k, 4 * k); R(g, '#fff', x + s * 7 * k - 2, y - 4 * k, 2, 2); } disc(g, '#12080f', x + face * 2, y + 9 * k, 7 * k); disc(g, '#8a96a0', x + face * 2, y + 9 * k, 5 * k); R(g, '#12080f', x + face * 2 - 2, y + 8 * k, 5, 2); }
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); const late = run.over ? run.late || 0 : 0, P = Object.keys(run.actors).map((p) => ({ p, a: run.actors[p] })), worn = P.filter((o) => o.a.hot);
  for (const { p, a } of [...P.filter((o) => !o.a.hot), ...worn]) {
    const id = who(p); if (!a.alive) { drawDeath(g, 'gassed', id, a.x, a.y, run.t - a.diedAt + late); continue; }
    const hurt = run.t < a.stun, hit = run.t - a.punch; drawPerson(g, id, a.x, a.y, hurt ? 'scared' : !a.ground ? 'jump' : Math.abs(a.go || 0) > 0.15 ? 'run' : hit < 0.2 ? 'push' : 'stand', clock + a.x * 0.01);
    if (hit < 0.22) { const q = Math.sin((hit / 0.22) * Math.PI) * 24, X = a.x + a.face * (14 + q); line(g, '#12080f', a.x + a.face * 10, a.y - 21, X, a.y - 21, 6); disc(g, '#12080f', X, a.y - 19, 9); disc(g, '#d8453c', X, a.y - 19, 7); disc(g, '#ff8a7a', X - 2, a.y - 22, 3); }
    if (a.hot) { gasmask(g, a.x, a.y - 37, 1, a.face); const r = rate(a.held), n = Math.min(5, Math.floor(a.held / 3)); g.globalAlpha = 0.5; for (let i = 0; i < 6 + n * 3; i++) { const q = i * 2.4 + clock * (2 + n); R(g, n > 2 ? '#ffd23f' : '#9ff0ff', a.x + Math.cos(q) * 27, a.y - 32 + Math.sin(q) * 31, 3, 3); } g.globalAlpha = 1; big(g, `+${Math.round(r)}/S`, a.x, a.y - 88, n > 2 ? 2 : 1, n > 2 ? ['#fff', '#ffd23f', '#ff8a1e'] : ['#fff', '#bff4ff']); }
  }
  tags(g, P.filter((o) => o.a.alive).map(({ p, a }) => ({ id: who(p), x: a.x, y: a.y + 5 })));
  for (const m of run.masks) if (!m.at && !run.over) { const y = m.y - 13 + Math.sin(clock * 5) * 2; if (Math.floor(clock * 4) % 2) { g.globalAlpha = 0.35; disc(g, '#9ff0ff', m.x, y, 24); g.globalAlpha = 1; } gasmask(g, m.x, y, 0.9); big(g, 'V', m.x, y - 40 + Math.sin(clock * 8) * 3, 1); }
  for (let i = 0; i < 26; i++) { const x = ((i * 83 + clock * (9 + (i % 5) * 5)) % 760) - 60, y = 60 + ((i * 47) % 270) + Math.sin(clock * 0.8 + i) * 9, r = 22 + (i % 4) * 11; g.globalAlpha = 0.075; disc(g, '#b8ff5a', x, y, r * 1.5, r * 0.7); g.globalAlpha = 1; }
  const S = [...P].sort((a, b) => b.a.pts - a.a.pts), w = Math.min(78, 592 / S.length), x0 = 320 - (S.length * w + 44) / 2; S.forEach(({ p, a }, i) => { const f = byId[who(p)], x = x0 + i * w; R(g, '#0c0a14', x, 340, w - 3, 17); R(g, f.color, x, 340, 3, 17); text(g, f.name, x + 6, 345, f.color); text(g, String(Math.floor(a.pts)), x + w - 7, 345, '#fff', 1); });
  const left = Math.ceil(run.left); R(g, '#0c0a14', x0 + S.length * w, 340, 46, 17); text(g, String(left), x0 + S.length * w + 23, 345, left < 6 ? '#ff6a5a' : '#ffd23f', 0.5);
}
