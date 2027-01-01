// Puts the little people on the canvas, and kills them.
import { renderPerson, W, H, OX, OY } from './sprite.js';
import { byId } from '../core/family.js';
import { mk, text, tw, R, disc, line } from './gfx.js';
const cache = new Map();
const FPS = { stand: 4, run: 16, freeze: 1, jump: 1, push: 12, lean: 8, scared: 20, cheer: 12, carried: 14 };
export function person(id, pose, t) {
  const f = Math.floor((t * FPS[pose]) % (FPS[pose] * 2)), k = `${id}|${pose}|${f}`;
  let c = cache.get(k);
  if (!c) { const s = renderPerson(id, pose, f / FPS[pose]); c = mk(W, H); c.getContext('2d').putImageData(new ImageData(s.data, W, H), 0, 0); cache.set(k, c); }
  return c;
}
// draw every pose ahead of time, a few a frame, while people are still joining
const todo = Object.entries(FPS).flatMap(([pose, k]) => Array.from({ length: k * 2 }, (_, f) => Object.keys(byId).map((id) => [id, pose, (f + 0.5) / k]))).flat();
export const warm = (ms = 3) => { const end = performance.now() + ms; while (todo.length && performance.now() < end) person(...todo.pop()); };
const tinted = new Map();
const solid = (id, pose, col) => {
  const k = id + pose + col; let c = tinted.get(k);
  if (!c) { c = mk(W, H); const q = c.getContext('2d'); q.drawImage(person(id, pose, 0), 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, W, H); tinted.set(k, c); }
  return c;
};
export function drawPerson(g, id, x, y, pose = 'stand', t = 0, { sx = 1, sy = 1, shadow = true, src = null } = {}) {
  x = Math.round(x); y = Math.round(y);
  if (shadow) { g.globalAlpha = 0.28; disc(g, '#000', x, y, 13 * sx, 3); g.globalAlpha = 1; }
  const c = src || person(id, pose, t), w = Math.round(W * sx), h = Math.round(H * sy);
  g.drawImage(c, x - Math.round(OX * sx), y - Math.round(OY * sy), w, h);
}
export const tag = (g, id, x, y) => text(g, byId[id].name, Math.round(x), Math.round(y), byId[id].color, 0.5);
// Several names at once: each one slides down until it isn't on top of another
export function tags(g, list) {
  const put = [];
  for (const { id, x, y } of [...list].sort((a, b) => a.y - b.y || a.x - b.x)) { const w = tw(byId[id].name) / 2 + 2, X = Math.max(w, Math.min(640 - w, x)); let Y = y; while (put.some((q) => Math.abs(q.Y - Y) < 9 && Math.abs(q.X - X) < q.w + w)) Y++; put.push({ X, Y, w }); tag(g, id, X, Y); }
}
const ease = (v) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3;
const rand = (i, k = 1) => { const v = Math.sin(i * 127.1 * k + 311.7) * 43758.5; return v - Math.floor(v); };
// Each death is over at t = 1.5 and then holds its last picture.
const DEATHS = {
  // lasered: a pale flash, crumbles from the top, and a little hat of hair lands on the ash
  ash(g, id, x, y, t) {
    const gone = ease((t - 0.25) / 0.8), pile = ease((t - 0.35) / 0.8);
    if (pile > 0) {
      disc(g, '#2b2a2e', x, y - 1, 17 * pile, 5 * pile); disc(g, '#55535a', x, y - 4 * pile, 13 * pile, 5 * pile); disc(g, '#7d7b84', x - 2, y - 7 * pile, 8 * pile, 4 * pile);
      for (let i = 0; i < 9; i++) R(g, i % 3 ? '#3a393f' : '#a3a1aa', x - 12 + rand(i) * 24, y - 2 - rand(i, 2) * 7 * pile, 1, 1);
    }
    if (gone < 1) {
      const src = solid(id, 'scared', t < 0.25 ? '#fff3c8' : '#6a6870'), cut = Math.floor(H * gone);
      if (t > 0.25) for (let i = 0; i < 22; i++) R(g, i % 2 ? '#8b8993' : '#ff9a4a', x - 20 + rand(i) * 40, y - 60 + cut * 0.6 + rand(i, 3) * 20 - (t - 0.25) * 30 * rand(i, 5), 2, 2);
      if (t < 0.25) { const z = person(id, 'scared', 0); g.drawImage(Math.floor(t * 12) % 2 ? z : src, x - OX, y - OY); } else g.drawImage(src, 0, cut, W, H - cut, x - OX, y - OY + cut, W, H - cut);
    }
    const hair = person(id, 'stand', 0), top = 27, hh = 12, fall = Math.min(1, Math.max(0, (t - 0.45) / 0.7)), hy = y - OY + top + (OY - top - 21) * fall * fall + (t > 1.15 && t < 1.3 ? -2 : 0);
    if (t > 0.3) g.drawImage(hair, 12, top, W - 24, hh, x - OX + 12, Math.round(hy), W - 24, hh);
  },
  pancake(g, id, x, y, t) {
    const k = t < 0.1 ? 1 - t * 8.5 : 0.15 + Math.max(0, Math.sin((t - 0.1) * 16)) * 0.16 * Math.max(0, 1 - (t - 0.1) * 1.4);
    drawPerson(g, id, x, y, 'scared', 0, { sx: 1 + (1 - k) * 0.55, sy: k, shadow: t < 0.1 });
    if (t < 0.7) for (let i = 0; i < 10; i++) { const d = ease(t / 0.7) * (14 + rand(i) * 26), s = i % 2 ? 1 : -1; g.globalAlpha = 1 - t / 0.7; disc(g, '#cfc6b4', x + s * (14 + d), y - 2 - rand(i, 2) * 10 * t, 3); g.globalAlpha = 1; }
    if (t > 0.5) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; R(g, '#ffe14a', x + Math.cos(a) * 15 - 1, y - 17 + Math.sin(a) * 4, 3, 3); }
  },
  // packed: flaps close, tape, and a label with your name on it
  boxed(g, id, x, y, t) {
    const up = ease(t / 0.3), w = 46, h = 40, hop = t > 0.3 && t < 0.6 ? Math.sin((t - 0.3) * 10.5) * 7 : 0, by = y - hop;
    if (t < 0.35) drawPerson(g, id, x, y, 'scared', t, { sy: 1 - up * 0.45 });
    const H_ = h * up; R(g, '#3a2413', x - w / 2 - 1, by - H_ - 1, w + 2, H_ + 2); R(g, '#b98548', x - w / 2, by - H_, w, H_); R(g, '#d6a464', x - w / 2, by - H_, w, Math.min(4, H_)); R(g, '#9a6a36', x + w / 2 - 6, by - H_, 6, H_);
    if (t > 0.4) { R(g, '#e8d9a8', x - 4, by - h, 8, h); R(g, '#62f0e0', x - 17, by - 14, 3, 4); R(g, '#62f0e0', x - 9, by - 14, 3, 4); R(g, '#62f0e0', x - 18, by - 6, 13, 2); }
    if (t > 0.65) { const s = byId[id].name, q = Math.max(34, tw(s) + 8); R(g, '#12080f', x - q / 2 - 1, by - 33, q + 2, 15); R(g, '#fff', x - q / 2, by - 32, q, 13); text(g, s, Math.round(x), Math.round(by) - 29, '#1b1a28', 0.5, null); }
  },
  // zapped: you, then your skeleton, then a neat pile
  skeleton(g, id, x, y, t) {
    if (t < 0.3) { g.drawImage(solid(id, 'scared', '#1b2a6a'), x - OX, y - OY); return bones(g, x, y, 0, '#dffcff'); }
    const k = Math.max(0, Math.min(1, (t - 0.85) / 0.35)); bones(g, x + (t < 0.85 ? Math.round(Math.sin(t * 20)) : 0), y, k * k, '#f2efe4');
    if (t < 1.2) for (let i = 0; i < 6; i++) { const a = i * 1.05 + Math.floor(t * 6); R(g, '#9df4ff', x + Math.cos(a) * 20, y - 30 + Math.sin(a) * 26, 2, 2); }
    if (t > 1.1) for (let i = 0; i < 3; i++) { g.globalAlpha = 0.5; disc(g, '#8b8993', x - 8 + i * 8, y - 16 - ((t * 9 + i * 5) % 16), 2); g.globalAlpha = 1; }
  },
  // the trapdoor is a spring, and the ceiling is optional
  launched(g, id, x, y, t) {
    const h = t * 330 - t * t * 20; if (h > 380) { const s = Math.max(0, 1 - Math.abs(t - 1.25) * 5); if (s > 0) { R(g, '#fff', x - 7 * s, 22, 14 * s + 1, 1); R(g, '#fff', x, 22 - 7 * s, 1, 14 * s + 1); } return; }
    g.save(); g.translate(x, y - 34 - h); g.rotate(t * 9); drawPerson(g, id, 0, 34, 'carried', t, { shadow: false }); g.restore();
    for (let i = 0; i < 7; i++) { g.globalAlpha = Math.max(0, 0.7 - t); disc(g, '#d8d4e4', x - 16 + i * 5.5, y - rand(i) * 30 * t - 3, 4); g.globalAlpha = 1; }
  },
  // the battery went off: a sooty statue blinks twice, then tips over
  boom(g, id, x, y, t) {
    if (t < 0.35) { const r = 14 + ease(t / 0.35) * 34; g.globalAlpha = 1 - t * 1.6; disc(g, '#ff8a1e', x, y - 30, r); disc(g, '#ffe14a', x, y - 30, r * 0.7); disc(g, '#fff', x, y - 30, r * 0.35); g.globalAlpha = 1; }
    const k = Math.max(0, Math.min(1, (t - 1.05) / 0.3)); g.save(); g.translate(x, y); g.rotate(-1.5 * k * k); g.drawImage(solid(id, 'scared', '#26222c'), -OX, -OY); const shut = (t > 0.6 && t < 0.7) || (t > 0.85 && t < 0.95) || k > 0.9; for (const s of [-10, 4]) { if (shut) R(g, '#fff', s, -37, 7, 2); else { R(g, '#fff', s, -40, 7, 7); R(g, '#12080f', s + 2, -38, 3, 3); } } g.restore();
    for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i / 4) % 1; g.globalAlpha = 0.5 * (1 - q); disc(g, '#8b8993', x - 9 + i * 6 - k * 24, y - 62 * (1 - k) - 6 - q * 24, 3 + q * 4); g.globalAlpha = 1; }
  },
  // heard: into the sack, and out of here
  nabbed(g, id, x, y, t) {
    const up = ease(t / 0.3), d = Math.max(0, t - 0.55), X = x - d * d * 260, hop = t > 0.55 ? Math.abs(Math.sin(t * 13)) * 5 : 0, Y = y - hop; if (X < -40) return; if (t < 0.3) drawPerson(g, id, x, y, 'scared', t);
    const h = 54 * up, kick = Math.sin(t * 26) * 5; for (const s of [-1, 1]) { R(g, '#12080f', X + s * 9 - 4 + kick * s, Y - 5, 9, 6); R(g, '#3a3a4a', X + s * 9 - 3 + kick * s, Y - 4, 7, 4); } disc(g, '#12080f', X, Y - 4 - h / 2, 23, h / 2 + 1); disc(g, '#a8875a', X, Y - 4 - h / 2, 21, Math.max(1, h / 2 - 1)); disc(g, '#c8a878', X - 5, Y - 6 - h / 2, 12, h / 3); R(g, '#12080f', X - 9, Y - h - 9, 18, 9); R(g, '#a8875a', X - 8, Y - h - 8, 16, 8); R(g, '#d8453c', X - 8, Y - h - 2, 16, 3);
    if (t > 0.55) line(g, '#8a90a4', X - 8, Y - h - 5, X - 46, Y - h - 20, 4);
  },
  // overboard. The duck is not helping
  splash(g, id, x, y, t) {
    if (t < 0.4) drawPerson(g, id, x, y + t * t * 420, 'carried', t, { shadow: false }); const w = y + 34;
    if (t > 0.25 && t < 1) for (let i = 0; i < 16; i++) { const q = t - 0.25, s = (rand(i) - 0.5) * 110; R(g, i % 3 ? '#9ad8f0' : '#fff', x + s * q * 1.6, w - (90 + rand(i, 2) * 110) * q + 230 * q * q, 4, 4); }
    if (t > 0.9) { const b = Math.sin(t * 4) * 2, r = Math.min(1, (t - 0.9) * 4), Y = w - 12 * r + b; disc(g, '#12080f', x, Y, 13, 8); disc(g, '#ffd23f', x, Y, 11, 6); disc(g, '#12080f', x + 7, Y - 9, 8); disc(g, '#ffd23f', x + 7, Y - 9, 6); R(g, '#ff8a1e', x + 13, Y - 9, 6, 3); R(g, '#12080f', x + 8, Y - 12, 2, 2); }
  },
  // one enormous snore, and out the window
  snored(g, id, x, y, t) {
    const d = t * t * 420, X = x + d, Y = y - Math.sin(Math.min(1.6, t * 1.5)) * 70; for (let i = 0; i < 5; i++) { g.globalAlpha = Math.max(0, 0.7 - t * 0.5); R(g, '#fff', x - 40 + d * 0.6 + rand(i) * 50, y - 10 - i * 12, 26, 2); g.globalAlpha = 1; } if (X > 700) return;
    g.save(); g.translate(X, Y - 34); g.rotate(t * 7); drawPerson(g, id, 0, 34, 'carried', t, { shadow: false }); g.restore();
  },
  // bye bye: a crater and two smoking shoes
  bombed(g, id, x, y, t) {
    disc(g, '#15100f', x, y, 24, 7); disc(g, '#3a2a24', x, y + 1, 19, 5); for (const s of [-1, 1]) { const up = Math.max(0, Math.sin(Math.min(1, t / 0.7) * Math.PI)) * 60, X = x + s * 9 + s * Math.min(1, t / 0.7) * 3, Y = y - up - 1; R(g, '#12080f', X - 6, Y - 8, 13, 9); R(g, '#8a5a34', X - 5, Y - 7, 7, 7); R(g, '#8a5a34', X - 5, Y - 4, 11, 4); R(g, '#fff', X - 5, Y - 1, 11, 1); if (t > 0.6) for (let i = 0; i < 3; i++) { const q = (t * 0.8 + i / 3 + s * 0.2 + 1) % 1; g.globalAlpha = 0.6 * (1 - q); disc(g, '#b8b4c0', X + Math.sin(q * 7) * 3, Y - 12 - q * 26, 2 + q * 3); g.globalAlpha = 1; } }
  },
  // graded: one very large rubber stamp
  flunked(g, id, x, y, t) {
    const hit = 0.35, up = t < hit ? (1 - t / hit) * 150 : t < 0.75 ? 0 : (t - 0.75) * 420, flat = t < hit ? 1 : 0.2; drawPerson(g, id, x, y, 'scared', 0, { sx: flat < 1 ? 1.5 : 1, sy: flat, shadow: t < hit });
    if (t > hit) { const s = '#d8453c', q = y - 12; R(g, '#fff', x - 13, q - 14, 26, 24); R(g, '#d8453c', x - 13, q - 14, 26, 2); R(g, '#d8453c', x - 13, q + 8, 26, 2); R(g, '#d8453c', x - 13, q - 14, 2, 24); R(g, '#d8453c', x + 11, q - 14, 2, 24); R(g, s, x - 5, q - 9, 4, 15); R(g, s, x - 5, q - 9, 11, 4); R(g, s, x - 5, q - 3, 8, 4); }
    if (up < 300) { const Y = y - 12 - up; R(g, '#12080f', x - 25, Y - 15, 50, 16); R(g, '#8a2a24', x - 24, Y - 14, 48, 14); R(g, '#12080f', x - 10, Y - 46, 20, 32); R(g, '#a06a3c', x - 9, Y - 45, 18, 31); disc(g, '#12080f', x, Y - 50, 16, 11); disc(g, '#c8884c', x, Y - 50, 14, 9); }
  },
  // took a deep breath: swells up green, then goes off like a balloon
  gassed(g, id, x, y, t) {
    const k = Math.min(1, t / 0.75); if (t < 0.8) { const s = 1 + k * 0.45, p = solid(id, 'scared', '#7ac83c'); drawPerson(g, id, x, y - k * 22, 'scared', t, { sx: s, sy: 1 + k * 0.12 }); g.globalAlpha = 0.15 + k * 0.4; g.drawImage(p, x - Math.round(OX * s), y - k * 22 - Math.round(OY * (1 + k * 0.12)), Math.round(W * s), Math.round(H * (1 + k * 0.12))); g.globalAlpha = 1; return; }
    const q = t - 0.8, X = x + Math.sin(q * 11) * 90 * Math.min(1, q * 2), Y = y - 30 - q * 260 + Math.cos(q * 13) * 40; if (Y > -40) { for (let i = 1; i < 6; i++) { const z = q - i * 0.035; if (z < 0) continue; g.globalAlpha = 0.5 - i * 0.07; disc(g, '#b8ff5a', x + Math.sin(z * 11) * 90 * Math.min(1, z * 2), y - 30 - z * 260 + Math.cos(z * 13) * 40, 4 + i); g.globalAlpha = 1; } g.save(); g.translate(X, Y); g.rotate(q * 15); const s = Math.max(0.35, 1 - q * 0.6); g.scale(s, s); drawPerson(g, id, 0, 34, 'carried', t, { shadow: false }); g.restore(); }
  },
  // recalled: the seat is a spring. The warranty does not cover this
  recalled(g, id, x, y, t) {
    const h = t * 300 - t * t * 30, c = byId[id].color; R(g, '#12080f', x - 33, y - 17, 62, 15); R(g, c, x - 32, y - 16, 60, 12); R(g, '#fff', x - 32, y - 16, 60, 2); for (const s of [-19, 15]) { disc(g, '#12080f', x + s, y - 2, 7); disc(g, '#8a90a4', x + s, y - 2, 3); } const n = Math.min(34, h / 4); for (let i = 0; i < 6; i++) line(g, '#8a90a4', x - 11 + (i % 2) * 14, y - 17 - (i * n) / 6, x + 3 - (i % 2) * 14, y - 17 - ((i + 1) * n) / 6, 2);
    if (h < 400) { g.save(); g.translate(x - 4, y - 30 - h); g.rotate(t * 5); drawPerson(g, id, 0, 34, 'carried', t, { shadow: false }); g.restore(); }
  },
  // grabbed: up, up and away
  droned(g, id, x, y, t) {
    const h = t < 0.3 ? 0 : ((t - 0.3) ** 1.7) * 210, sx = Math.round(Math.sin(t * 7) * 6), yy = y - h; if (yy < -20) return;
    drawPerson(g, id, x + sx, yy, 'carried', t, { shadow: h < 4 }); for (const s of [-1, 1]) line(g, '#1b1a28', x + sx + s * 12, yy - 74, x + sx + s * 9, yy - 62, 2); drone(g, x + sx, yy - 80, byId[id].color, t, 1.3);
  },
};
function bones(g, x, y, k, c) {
  const B = (px, py, w, h, i) => { const dx = (rand(i) - 0.5) * 22 * k, yy = py * (1 - k) - (2 + rand(i, 2) * 6) * k; R(g, '#12080f', x + px + dx - 1, y + yy - 1, w + 2, h + 2); R(g, c, x + px + dx, y + yy, w, h); };
  B(-7, -5, 3, 5, 1); B(4, -5, 3, 5, 2); B(-7, -12, 3, 6, 3); B(4, -12, 3, 6, 4); B(-6, -15, 12, 3, 5);
  for (let i = 0; i < 3; i++) B(-8 + i, -20 - i * 4, 16 - i * 2, 2, 6 + i); B(-1, -27, 2, 12, 9); B(-17, -28, 9, 2, 10); B(8, -28, 9, 2, 11);
  const sy = Math.round(-46 * (1 - k) - 15 * k); R(g, '#12080f', x - 13, y + sy - 11, 26, 24); R(g, c, x - 12, y + sy - 10, 24, 17); R(g, c, x - 7, y + sy + 7, 14, 5); for (const s of [-8, 3]) R(g, '#12080f', x + s, y + sy - 4, 5, 6); R(g, '#12080f', x - 1, y + sy + 3, 2, 2); for (const s of [-4, 0, 4]) R(g, '#12080f', x + s, y + sy + 8, 1, 4);
}
export function drone(g, x, y, col, t, k = 1) {
  x = Math.round(x); y = Math.round(y); const w = Math.round(13 * k), b = Math.round(7 * k), f = Math.floor(t * 20) % 2;
  R(g, '#12080f', x - w - 1, y - b - 1, w * 2 + 3, 3); for (const s of [-1, 1]) { g.globalAlpha = 0.55; R(g, '#e8f6ff', x + s * w - (f ? 9 : 5), y - b - 3, f ? 18 : 10, 2); g.globalAlpha = 1; R(g, '#12080f', x + s * w - 1, y - b - 3, 3, 6); }
  disc(g, '#12080f', x, y, b + 2, b); disc(g, col, x, y, b + 1, b - 1); disc(g, '#1b1a28', x, y + 1, b - 2, b - 3); R(g, '#ff6a5a', x - 3, y - 1, 2, 2); R(g, '#ff6a5a', x + 2, y - 1, 2, 2); R(g, '#ff6a5a', x - 2, y + 3, 5, 1);
}
export const drawDeath = (g, kind, id, x, y, t) => DEATHS[kind](g, id, Math.round(x), Math.round(y), Math.max(0, t));
// Poppy: a round smart speaker with a glowing smile. mood: nice | eye | off
export function poppy(g, x, y, r, t, { mood = 'nice', talk = false } = {}) {
  x = Math.round(x); y = Math.round(y);
  disc(g, '#12101a', x, y, r + 2); disc(g, '#c9ccd8', x, y, r); disc(g, '#eef0f7', x - r * 0.12, y - r * 0.14, r * 0.84); disc(g, '#1b1a28', x, y, r * 0.74);
  for (let a = 0; a < 26; a++) { const q = (a / 26) * 6.283; R(g, '#8d90a3', x + Math.cos(q) * r * 0.87, y + Math.sin(q) * r * 0.87, 1, 1); }
  const c = mood === 'eye' ? '#ff4b3e' : '#62f0e0', e = Math.max(1, Math.round(r * 0.1)), blink = t % 3.7 < 0.12;
  for (const s of [-1, 1]) { const ex = x + s * r * 0.3 - e, ey = y - r * 0.3; if (blink) R(g, c, ex, ey + e, e * 2, 1); else R(g, c, ex, ey, e * 2, e * 2.4); }
  const w = r * 0.42, open = talk ? Math.abs(Math.sin(t * 17)) * r * 0.16 : 0;
  for (let i = -w; i <= w; i++) { const k = (i / w) ** 2, yy = y + r * 0.34 - k * r * 0.2; R(g, c, x + i, yy, 1, Math.max(1, r * 0.07) + open * (1 - k)); }
}
// Her words along the bottom (or wherever), typed out.
export function caption(g, s, t, y = 334, talk = false) {
  if (!s) return;
  const on = s.slice(0, Math.floor(t * 42)), w = Math.min(600, s.length * 6 + 46), x = Math.round(320 - w / 2);
  R(g, '#0c0a14', x - 2, y - 7, w + 4, 23); R(g, '#62f0e0', x - 1, y - 6, w + 2, 21); R(g, '#171425', x, y - 5, w, 19);
  poppy(g, x + 14, y + 4, 9, t, { talk: talk || on.length < s.length });
  text(g, on, x + 32, y, '#e9fffb', 0, null);
}
// Two chances, shown as two little bars
export const chances = (g, a, x, y) => { for (let k = 0; k < 2; k++) R(g, a.alive && a.strikes + k < 2 ? '#ff6a6a' : '#3a2a34', Math.round(x) - 6 + k * 7, Math.round(y), 5, 3); };
