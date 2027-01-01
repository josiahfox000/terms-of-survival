// The hallway with the power out. The glow around the robot is how well it hears.
import { R, disc, grad, text, big, art, mk } from '../gfx.js';
import { drawPerson, drawDeath, tag, chances } from '../people.js';
const X = (x) => 46 + x * 5.3; let bg, dark; const pre = {}, glow = (k, list, h) => (pre[k] ||= art(300, 300, (g) => { for (const [r, a] of list) { g.globalAlpha = a; disc(g, k, 150, 150, r, h(r)); } }));
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 128, ['#232a4a', '#2f3860']); for (let x = 0; x < 640; x += 20) R(g, '#28305a', x, 0, 3, 120); R(g, '#141830', 0, 120, 640, 8);
  for (const x of [90, 230, 370]) { R(g, '#10132a', x, 22, 46, 54); R(g, '#4a5a90', x + 3, 25, 40, 48); disc(g, '#7a8ac0', x + 23, 44, 9, 10); R(g, '#7a8ac0', x + 12, 55, 22, 16); }
  grad(g, 0, 128, 640, 232, ['#3e3a5c', '#2c2a48', '#201f38']); for (let y = 128; y < 336; y += 15) R(g, '#272542', 0, y, 640, 1);
  R(g, '#10132a', 572, 30, 62, 306); R(g, '#3f8a5a', 578, 36, 56, 294); R(g, '#2c6a44', 582, 42, 48, 282); disc(g, '#ffd23f', 588, 190, 4); R(g, '#0e3018', 580, 10, 52, 16);
}));
function hunter(g, x, y, dir, t, mad) {
  x = Math.round(x); const c = mad ? '#ff4b3e' : '#62f0e0', b = Math.round(Math.sin(t * 6)); disc(g, '#0a0a16', x, y, 26, 7); R(g, '#12101a', x - 21, y - 16, 42, 16); for (let i = 0; i < 4; i++) disc(g, '#6a7090', x - 15 + i * 10, y - 7, 5);
  R(g, '#12101a', x - 15, y - 62 + b, 30, 48); R(g, '#a8aec4', x - 13, y - 60 + b, 26, 44); R(g, '#d8dcec', x - 13, y - 60 + b, 6, 44); R(g, c, x - 5, y - 46 + b, 12, 4);
  for (const s of [-1, 1]) { const q = Math.round(Math.sin(t * 3 + s) * 3); disc(g, '#12101a', x + s * 25, y - 82 + b + q, 12, 15); disc(g, '#e6e8f1', x + s * 25, y - 82 + b + q, 10, 13); disc(g, c, x + s * 25, y - 82 + b + q, 5, 7); }
  disc(g, '#12101a', x, y - 80 + b, 21); disc(g, '#e6e8f1', x, y - 80 + b, 19); disc(g, '#1b1a28', x + dir * 3, y - 80 + b, 13); R(g, c, x + dir * 3 - 7, y - 85 + b, 4, mad ? 3 : 5); R(g, c, x + dir * 3 + 4, y - 85 + b, 4, mad ? 3 : 5); for (let i = -6; i <= 6; i++) R(g, c, x + dir * 3 + i, y - 74 + b - (i * i) / 14, 1, 2);
}
export function draw(g, run, who, clock) {
  const pids = Object.keys(run.actors), n = pids.length, gap = Math.min(40, 168 / Math.max(1, n - 1)), late = run.over ? run.late || 0 : 0, loud = run.loud(), flash = run.rung && !loud && run.clap - run.t > 0.75;
  g.drawImage(room(), 0, 0); text(g, 'EXIT', 606, 14, '#8affa8', 0.5); for (const h of run.hunters) g.drawImage(glow(h.hunt ? '#ff6a5a' : '#8affee', [[150, 0.08], [100, 0.1], [56, 0.14]], () => 112), Math.round(X(h.x)) - 150, 86);
  const rows = pids.map((p, i) => ({ p, a: run.actors[p], side: i % 2 && n > 4 ? 1 : -1, off: i % 2 && n > 4 ? 26 : 0, y: n < 2 ? 260 : 322 - gap * (n - 1) + i * gap })), H = [...run.hunters.map((h, i) => ({ h, y: run.hunters.length > 1 ? 216 + i * 66 : 250 }))];
  for (const { a, y, off } of rows) for (const t of a.toys) if (a.alive && !a.done) { const q = t + off / 5.3; R(g, '#12080f', X(q) - 6, y - 7, 12, 8); R(g, '#ffd23f', X(q) - 5, y - 6, 10, 6); R(g, '#ff8a1e', X(q) + 5, y - 4, 3, 2); disc(g, '#ffd23f', X(q) + 2, y - 8, 4); }
  for (const o of [...H, ...rows]) {
    if (o.h) { hunter(g, X(o.h.x), o.y, o.h.dir, clock, !!o.h.hunt); continue; } const { p, a, y } = o, id = who(p), x = X(a.x) + o.off;
    if (!a.alive) { drawDeath(g, 'nabbed', id, x, y, run.t - a.diedAt + late); continue; } if (a.done) continue;
    const hurt = run.t < a.stun; drawPerson(g, id, x, y, hurt ? 'scared' : a.moving ? (a.v > 0.45 ? 'run' : 'lean') : 'freeze', clock * (a.v > 0.45 ? 1 : 0.6) + y);
    if (a.noise > 0.2) for (let k = 0; k < Math.ceil(a.noise * 3); k++) { const r = 15 + k * 6 + ((clock * 30) % 6); for (const s of [-1, 1]) for (let j = -3; j <= 3; j++) R(g, '#fff', x + s * r, y - 20 + j * 3, 1, 2); }
  }
  if (flash) { g.globalAlpha = 0.25; R(g, '#dfe8ff', 0, 0, 640, 360); g.globalAlpha = 1; } else { // darkness, with a soft hole around each robot and the door
    dark ||= mk(640, 360); const d = dark.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 640, 360); d.fillStyle = 'rgba(6,6,22,0.5)'; d.fillRect(0, 0, 640, 360); d.globalCompositeOperation = 'destination-out'; for (const h of run.hunters) d.drawImage(glow('#000', [[150, 0.35], [110, 0.35], [70, 0.35]], (r) => r * 0.85), Math.round(X(h.x)) - 150, 80); for (const { a, y, off } of rows) if (a.alive) { d.globalAlpha = 0.7; disc(d, '#000', X(a.x) + off, y - 30, 26, 38); } d.globalAlpha = 0.6; disc(d, '#000', 606, 190, 50, 170); d.globalAlpha = 1; g.drawImage(dark, 0, 0);
  }
  for (const { p, a, y, off, side } of rows) { if (a.done || !a.alive) continue; const x = X(a.x) + off, lx = Math.max(22, x + side * 42); tag(g, who(p), lx, y - 14); chances(g, a, lx, y - 3); if (a.ear > 0.02) { R(g, '#12080f', lx - 15, y - 24, 30, 7); R(g, a.ear > 0.6 ? '#ff4b3e' : '#ffd23f', lx - 14, y - 23, 28 * a.ear, 5); if (a.ear > 0.5) text(g, '!', lx + side * 20, y - 24, '#ff4b3e', 0.5); } }
  if (loud) big(g, 'THUNDER! RUN!', 320, 86, 2, ['#fff', '#ffe9a0', '#ffd23f']); else if (run.rung) big(g, 'FLASH...', 320, 86, 2, ['#fff', '#dfe8ff', '#9ab0ff']);
}
