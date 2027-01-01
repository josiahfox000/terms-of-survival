// A long hallway, and Poppy's big camera eye over it.
import { R, disc, grad, line, text, big, art } from '../gfx.js';
import { drawPerson, drawDeath } from '../people.js';
import { GRACE, FAR } from '../../core/traps/smile.js';
import { byId } from '../../core/family.js';
const X0 = 74, X1 = 548, DOOR = 578; // the lanes lean, so a full house doesn't stack up like a totem pole
let bg;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 112, ['#15132a', '#241f42', '#37305a']);
  for (let x = 20; x < 540; x += 92) { // the family's own hallway: wallpaper and framed photos, all of Poppy
    for (let k = 0; k < 92; k += 11) R(g, '#2c2650', x + k, 0, 1, 104);
    R(g, '#0e0c1a', x + 20, 26, 34, 38); R(g, '#a8783c', x + 22, 28, 30, 34); R(g, '#e8dcc0', x + 25, 31, 24, 28); disc(g, '#1b1a28', x + 37, 45, 9); R(g, '#62f0e0', x + 33, 42, 2, 2); R(g, '#62f0e0', x + 39, 42, 2, 2); R(g, '#62f0e0', x + 33, 48, 8, 1);
  }
  R(g, '#0e0c1a', 0, 104, 640, 2); R(g, '#6b4a34', 0, 106, 640, 7); R(g, '#8c6444', 0, 106, 640, 2);
  grad(g, 0, 113, 640, 247, ['#4a2f3a', '#613c40', '#7a4c46']);
  for (let y = 113, k = 0; y < 360; y += 14, k++) { R(g, '#3a242f', 0, y, 640, 1); for (let x = (k * 53) % 97; x < 640; x += 97) R(g, '#3a242f', x, y, 1, 14); }
  grad(g, DOOR, 60, 62, 300, ['#2f6b52', '#3fa070', '#9df0b8']); R(g, '#0e0c1a', DOOR - 2, 60, 3, 300);
  text(g, 'EXIT', DOOR + 31, 48, '#9df0b8', 0.5);
}));
function eye(g, run, t) {
  const e = run.eye, since = run.t - e.from, x = 320, y = 40, flip = run.twist === 'opposite';
  // 0 = facing away, 1 = staring at you
  let f = e.s === 'watch' ? Math.min(1, since / 0.16) : e.s === 'fake' ? Math.sin(Math.min(1, since / 0.5) * 3.14) * 0.45 : Math.max(0, 1 - since / 0.2) * (run.t > 3 && !e.faked ? 1 : 0);
  if (flip) f = 1 - f;
  R(g, '#0c0a14', x - 4, 0, 8, 14); disc(g, '#0c0a14', x, y, 34); disc(g, '#b9bccb', x, y, 32); disc(g, '#e6e8f1', x - 3, y - 4, 27);
  if (f < 0.1) { disc(g, '#9da0b2', x, y, 20); for (let i = -2; i < 3; i++) R(g, '#6a6d80', x - 12, y + i * 6, 24, 2); text(g, flip ? 'STOP' : 'GO', x, y - 3, flip ? '#ff8a80' : '#7dffb0', 0.5); return f; }
  const w = 23 * f, off = (1 - f) * 18;
  disc(g, '#1b1a28', x + off, y, w, 23); disc(g, f > 0.9 ? '#ff3b30' : '#ffb03a', x + off, y, w * 0.68, 16); disc(g, '#2a0610', x + off, y, w * 0.34, 8); R(g, '#fff', x + off - w * 0.4, y - 10, Math.max(1, 5 * f), 4);
  return f;
}
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0);
  const pids = Object.keys(run.actors), n = pids.length, gap = Math.min(36, 204 / n), y0 = 352 - gap * (n - 1) - (n < 5 ? 40 : 24), watch = run.eye.s === 'watch', hot = watch && run.t - run.eye.from > GRACE, flip = run.twist === 'opposite', belt = run.twist === 'belt';
  if (run.twist === 'mopped') for (let i = 0; i < 26; i++) { const x = (i * 137) % 560, y = 124 + ((i * 61) % 226); g.globalAlpha = 0.4; const w = 34 + (i % 4) * 14; R(g, '#7fb8e8', x, y, w, 5); R(g, '#7fb8e8', x + 5, y - 2, w - 10, 9); R(g, '#f0faff', x + 8, y, 14, 1); g.globalAlpha = 1; }
  if (belt) for (let y = 118; y < 360; y += 22) for (let x = 0; x < 600; x += 40) { const k = (((x - clock * 42) % 600) + 600) % 600 - 20; if (k < DOOR - 14) { g.globalAlpha = 0.35; for (let j = 0; j < 5; j++) { R(g, '#ffd23f', k + j, y + 5 - j, 3, 1); R(g, '#ffd23f', k + j, y + 5 + j, 3, 1); } g.globalAlpha = 1; } }
  const lean = n > 4 ? 15 : 10, off = (i) => (n - 1 - i) * lean, full = X1 - X0 - off(0), at = {}; pids.forEach((p, i) => (at[p] = i));
  const ey = (p) => y0 + at[p] * gap, ex = (a, p) => X0 + off(at[p]) + (a.x / FAR) * full;
  for (const side of [0, 1]) for (let y = y0 - 14; y < y0 + gap * (n - 1) + 8; y += 3) { const x = X0 + off((y - y0) / gap) + side * (full + 14) - (side ? 0 : 16); R(g, side && Math.floor(y / 6) % 2 ? '#1c1826' : '#f4f0e0', x, y, side ? 7 : 2, 3); if (side) R(g, Math.floor(y / 6) % 2 ? '#f4f0e0' : '#1c1826', x + 7, y, 7, 3); }
  if (watch) { g.globalAlpha = 0.2; R(g, '#ff2418', 0, 0, 640, 360); g.globalAlpha = 1; }
  for (const p of pids) { const a = run.actors[p], id = who(p), y = ey(p); g.globalAlpha = 0.3; R(g, '#1c1220', X0 + off(at[p]), y + 2, full, 1); g.globalAlpha = 1;
    if (a.done) { drawPerson(g, id, DOOR + 20 + ((at[p] * 17) % 28), y, 'cheer', clock + y); continue; }
    if (!a.alive) { const d = run.t - a.diedAt + (run.over ? (run.late || 0) : 0); if (d < 0.22) { const c = d < 0.11 ? '#fff' : '#ff5a40'; line(g, c, 320, 44, ex(a, p), y - 34, 3); } drawDeath(g, 'ash', id, ex(a, p), y, d); continue; }
    const left = a.stun - run.t; if (left > 1.28) line(g, left > 1.4 ? '#fff' : '#ff5a40', 320, 44, ex(a, p), y - 34, 2);
    drawPerson(g, id, ex(a, p), y, left > 0 ? 'scared' : a.moving ? 'run' : watch ? 'freeze' : 'stand', clock + pids.indexOf(p) * 0.13);
    if (left > 0) for (let k = 0; k < 3; k++) { const q = clock * 7 + k * 2.1; disc(g, '#ffe14a', ex(a, p) + Math.cos(q) * 15, y - 60 + Math.sin(q) * 4, 2); }
  }
  for (const p of pids) text(g, byId[who(p)].name, 6, ey(p) - 6, run.actors[p].alive ? byId[who(p)].color : '#7d7b84');
  for (const p of pids) { const a = run.actors[p]; for (let k = 0; k < 2; k++) R(g, a.alive && a.strikes + k < 2 ? '#ff6a6a' : '#3a2a34', 6 + k * 7, ey(p) + 4, 5, 3); }
  eye(g, run, clock);
  if (hot && Math.floor(clock * 2) % 2) big(g, flip ? 'FREEZE!' : 'SMILE!', 320, 84, 2, ['#fff', '#ffb0a8', '#ff4b3e']);
}
