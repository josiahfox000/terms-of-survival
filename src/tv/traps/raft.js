// The flooded basement. One raft, tipping.
import { R, disc, grad, line, text, big, art } from '../gfx.js';
import { drawPerson, drawDeath, tags } from '../people.js';
const K = 2.55, CX = 320, CY = 236; let bg;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 270, ['#2a2c38', '#3c4250', '#4a5464']); for (let y = 10; y < 270; y += 18) { R(g, '#2f3542', 0, y, 640, 1); for (let x = (y % 36) ? 0 : 22; x < 640; x += 44) R(g, '#2f3542', x, y, 1, 18); }
  for (const y of [22, 38]) { R(g, '#1a1c26', 0, y - 1, 640, 10); R(g, y < 30 ? '#a06a48' : '#7a8496', 0, y, 640, 7); R(g, '#d8a078', 0, y, 640, 1); } R(g, '#1a1c26', 498, 20, 14, 60); R(g, '#7a8496', 500, 20, 10, 58);
  R(g, '#1a1c26', 60, 74, 90, 120); R(g, '#8a5a34', 64, 78, 82, 116); for (let i = 0; i < 4; i++) R(g, '#c8884c', 64, 96 + i * 26, 82, 4); R(g, '#1a1c26', 530, 110, 66, 110); R(g, '#dfe4ee', 533, 113, 60, 104); disc(g, '#5a6478', 563, 160, 20); disc(g, '#8ac8e8', 563, 160, 15);
}));
const wave = (g, y, t, c, c2, k) => { for (let x = 0; x < 640; x += 4) { const h = Math.round(Math.sin(x * 0.021 + t * k) * 5 + Math.sin(x * 0.05 - t * 1.7) * 2); R(g, c, x, y + h, 4, 360 - y - h); R(g, c2, x, y + h, 4, 2); } };
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); R(g, '#9ad8f0', 503, 78, 4, 190); wave(g, 246, clock, '#1f5a7c', '#5ab0d0', 1.1);
  const a0 = run.lean * 0.27, bob = Math.sin(clock * 1.6) * 3, at = (x) => ({ x: CX + x * K * Math.cos(a0), y: CY + bob + x * K * Math.sin(a0) }), E = run.edge, L = at(-E), M = at(E), late = run.over ? run.late || 0 : 0;
  line(g, '#12080f', L.x - 2, L.y - 2, M.x - 2, M.y - 2, 19); line(g, '#8a5a34', L.x, L.y, M.x, M.y, 15); line(g, '#c8884c', L.x, L.y, M.x, M.y, 4); for (let x = -Math.floor(E / 14) * 14; x <= E; x += 14) { const q = at(x); R(g, '#5a3820', q.x, q.y + 2, 2, 12); } for (const s of [-0.62, 0.62]) { const q = at(E * s); R(g, '#12080f', q.x - 15, q.y + 12, 30, 20); R(g, '#3c78b8', q.x - 14, q.y + 13, 28, 18); R(g, '#78b0e0', q.x - 14, q.y + 13, 28, 3); }
  for (const c of run.crates) { const q = at(c.x), up = Math.max(0, c.at - run.t) ** 1.4 * 320, y = q.y - up; if (up) { g.globalAlpha = 0.35; disc(g, '#000', q.x, q.y, 14, 3); g.globalAlpha = 1; } R(g, '#12080f', q.x - 17, y - 31, 34, 31); R(g, '#a04858', q.x - 16, y - 30, 32, 29); R(g, '#d07080', q.x - 16, y - 30, 32, 4); R(g, '#f0d090', q.x - 11, y - 30, 4, 29); R(g, '#f0d090', q.x + 7, y - 30, 4, 29); R(g, '#12080f', q.x - 6, y - 36, 12, 5); }
  const P = Object.keys(run.actors).map((p, i, all) => ({ p, a: run.actors[p], z: i % 2 && all.length > 1 ? 4 : -5, dx: (i - (all.length - 1) / 2) * Math.min(24, 64 / all.length) })).sort((a, b) => a.z - b.z), dead = P.filter((o) => !o.a.alive); P.filter((o) => o.a.alive).forEach(({ p, a, z, dx }) => { const q = at(Math.max(-E, Math.min(E, a.x + dx / K))), edge = Math.abs(a.x) > E * 0.82; drawPerson(g, who(p), q.x, q.y + 1 + z, edge ? 'scared' : Math.abs(a.tilt) > 0.2 ? 'run' : 'lean', clock + a.x, { shadow: false }); });
  for (const { p, a } of dead) { const q = at(a.side * (E + 10)); drawDeath(g, 'splash', who(p), Math.max(30, Math.min(610, q.x)), Math.max(222, q.y), run.t - a.diedAt + late); }
  wave(g, 274, clock + 2, '#174763', '#3f92b8', 1.6); tags(g, P.filter((o) => o.a.alive).map(({ p, a, dx }) => ({ id: who(p), x: at(Math.max(-E, Math.min(E, a.x + dx / K))).x, y: at(a.x).y + 24 })));
  for (const x of run.paid) { const k = run.t - x.t; if (k < 2.2 && run.actors[x.pid].alive) { const q = at(run.actors[x.pid].x); text(g, 'DEAL! +2 STEPS', q.x, q.y - 76 - k * 12, '#8affa8', 0.5); } }
  const s = run.surge; if (s && run.t < s.until) { const on = run.t >= s.from, c = on ? '#ff6a5a' : '#ffd23f'; if (on || Math.floor(clock * 6) % 2) for (let i = 0; i < 3; i++) for (let j = 0; j < 15; j++) R(g, c, 320 + s.dir * (70 + i * 26 + 7 - Math.abs(j - 7)), 84 + j, 9, 1); big(g, 'WAVE!', 320, 82, 2, ['#fff', '#bff4ff', '#5ae0ff']); }
  if (run.twist === 'leak' && run.t > 4 && run.t < 7) big(g, 'THE RAFT IS SHRINKING!', 320, 86, 1);
}
