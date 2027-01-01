// Puts the little people on the canvas, and kills them.
import { renderPerson, W, H, OX, OY } from './sprite.js';
import { byId } from '../core/family.js';
import { mk, text, R, disc } from './gfx.js';
const cache = new Map();
const FPS = { stand: 4, run: 16, freeze: 1, jump: 1, push: 12, lean: 8, scared: 20, cheer: 12, carried: 14 };
export function person(id, pose, t) {
  const f = Math.floor((t * FPS[pose]) % (FPS[pose] * 2)), k = `${id}|${pose}|${f}`;
  let c = cache.get(k);
  if (!c) { const s = renderPerson(id, pose, f / FPS[pose]); c = mk(W, H); c.getContext('2d').putImageData(new ImageData(s.data, W, H), 0, 0); cache.set(k, c); }
  return c;
}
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
};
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
