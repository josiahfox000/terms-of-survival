// One wide conveyor, a hungry packing machine at each end, and boxes from above.
import { R, disc, grad, text, big, art } from '../gfx.js';
import { drawPerson, drawDeath, tags } from '../people.js';
const K = 2.2, TOP = 222, BOT = 312; let bg;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 232, ['#2a2032', '#43303e', '#5c4444']); for (let x = 0; x < 640; x += 80) { R(g, '#221a2a', x, 0, 4, 232); R(g, '#6a504c', x + 4, 0, 1, 232); }
  for (let s = 0; s < 3; s++) { const y = 62 + s * 54; R(g, '#1a141f', 0, y, 640, 5); R(g, '#7a5a4a', 0, y, 640, 1); for (let i = 0; i < 19; i++) { const w = 18 + ((i * 7 + s * 5) % 14), h = 16 + ((i * 11 + s * 3) % 20), x = i * 35 + s * 6; R(g, '#2c1c14', x - 1, y - h - 1, w + 2, h + 1); R(g, ['#8a6238', '#9c7040', '#7c5630'][(i + s) % 3], x, y - h, w, h); R(g, '#c8ae78', x + w / 2 - 2, y - h, 4, h); } }
  grad(g, 0, 312, 640, 48, ['#3a3036', '#1d181e']); R(g, '#120e14', 0, 222, 640, 4);
}));
function machine(g, x, side, t, busy) { // x is the mouth
  const L = side < 0 ? x - 130 : x; R(g, '#0c0a10', L - 1, 150, 132, 176); R(g, '#8a95a8', L, 151, 130, 174); R(g, '#b8c2d2', L, 151, 130, 5); R(g, '#5c6678', L, 300, 130, 25);
  const m = side < 0 ? x - 30 : x; R(g, '#0c0a10', m, 212, 30, 102); for (let i = 0; i < 6; i++) { const o = Math.round(Math.sin(t * 9 + i) * (busy ? 4 : 2)); R(g, '#3a4454', m + i * 5, 212, 4, 60 + o); }
  const c = side < 0 ? x - 66 : x + 66; if (c > 12 && c < 628) { disc(g, '#1b1a28', c, 184, 22); R(g, '#62f0e0', c - 9, 176, 4, 6); R(g, '#62f0e0', c + 6, 176, 4, 6); for (let i = -9; i <= 9; i++) R(g, '#62f0e0', c + i, 194 - (i * i) / 20, 1, busy ? 4 : 2); }
  for (let k = 0; k < 10; k++) R(g, k % 2 ? '#e0b030' : '#1b1a28', side < 0 ? x - 4 : x, 151 + k * 6, 4, 6);
}
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); const X = (x) => 320 + x * K, E = run.edge * K;
  R(g, '#0c0a10', 0, TOP - 2, 640, BOT - TOP + 12); R(g, '#3c4250', 0, TOP, 640, BOT - TOP); R(g, '#596174', 0, TOP, 640, 3); R(g, '#22262e', 0, BOT, 640, 8);
  const o = (((run.roll * K) % 32) + 32) % 32; for (let x = -32 + o; x < 660; x += 32) for (let i = 0; i < 8; i++) { const y = TOP + 4 + i * 9.5; R(g, '#2c313c', x + i * 2, y, 3, 10); } for (let x = -32 + o; x < 660; x += 16) R(g, '#8a95a8', x, BOT + 2, 5, 4);
  for (const b of run.boxes) if (run.t < b.at) { const k = 1 - (b.at - run.t); g.globalAlpha = 0.25 + k * 0.35; disc(g, '#000', X(b.x), 286, 9 + k * 14, 4 + k * 4); g.globalAlpha = 1; }
  const pids = Object.keys(run.actors), rows = pids.map((p, i) => ({ p, y: TOP + 32 + (i % 4) * 17 })), busy = pids.some((p) => !run.actors[p].alive && run.t - run.actors[p].diedAt < 1.4);
  const dead = (q) => { const a = run.actors[q.p], t = run.t - a.diedAt + (run.over ? run.late || 0 : 0); drawDeath(g, 'boxed', who(q.p), X(a.x) - a.side * 26 + a.side * Math.max(0, t - 1.3) * 130, q.y, t); };
  for (const q of rows.sort((a, b) => a.y - b.y)) {
    const a = run.actors[q.p], id = who(q.p); if (!a.alive) { if (run.t - a.diedAt + (run.over ? run.late || 0 : 0) < 2.6) dead(q); continue; }
    const woozy = run.t < a.dizzy; drawPerson(g, id, X(a.x), q.y, woozy ? 'scared' : Math.abs(a.tilt) > 0.15 ? 'run' : 'lean', clock + q.y);
    if (woozy) for (let k = 0; k < 3; k++) disc(g, '#ffe14a', X(a.x) + Math.cos(clock * 7 + k * 2.1) * 15, q.y - 60 + Math.sin(clock * 7 + k * 2.1) * 4, 2);
  }
  tags(g, rows.filter((q) => run.actors[q.p].alive).map((q) => ({ id: who(q.p), x: X(run.actors[q.p].x), y: q.y + 2 })));
  for (const b of run.boxes) { const k = b.at - run.t, y = 292 - Math.max(0, k) ** 1.4 * 300, x = X(b.x); if (k < -1.2 && Math.floor(clock * 8) % 2) continue; R(g, '#3a2413', x - 16, y - 27, 32, 28); R(g, '#b98548', x - 15, y - 26, 30, 26); R(g, '#d6a464', x - 15, y - 26, 30, 3); R(g, '#e8d9a8', x - 3, y - 26, 6, 26); }
  machine(g, 320 - E - 6, -1, clock, busy); machine(g, 320 + E + 6, 1, clock, busy);
  const d = run.rung ? -run.dir : run.dir, on = !run.rung || Math.floor(clock * 5) % 2; R(g, '#0c0a14', 232, 14, 176, 32); R(g, run.rung ? '#ffd23f' : '#62f0e0', 233, 15, 174, 30); R(g, '#171425', 235, 17, 170, 26);
  if (on) for (let i = 0; i < 5; i++) { const x = 320 + (i - 2) * 26; for (let j = 0; j < 9; j++) R(g, run.rung ? '#ffd23f' : '#62f0e0', x + d * (4 - Math.abs(j - 4)) - 2, 26 + j - 1, 6, 1); }
  if (run.rung) text(g, 'TURNING AROUND!', 320, 52, '#ffd23f', 0.5); if (run.twist === 'mirror') text(g, 'TILTS ARE BACKWARDS', 320, run.rung ? 64 : 52, '#ffb0a8', 0.5);
}
