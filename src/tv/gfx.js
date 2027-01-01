// Pixel helpers: fonts, outlines, dithering, rotated weapon sprites.
export const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
};
export const art = (w, h, fn) => {
  const c = mk(w, h),
    g = c.getContext('2d');
  fn(g, w, h);
  return c;
};
const F = {
  A: '7E1111117E',
  B: '7F49494936',
  C: '3E41414122',
  D: '7F4141221C',
  E: '7F49494941',
  F: '7F09090901',
  G: '3E4149497A',
  H: '7F0808087F',
  I: '417F41',
  J: '2040413F01',
  K: '7F08142241',
  L: '7F40404040',
  M: '7F020C027F',
  N: '7F0408107F',
  O: '3E4141413E',
  P: '7F09090906',
  Q: '3E4151215E',
  R: '7F09192946',
  S: '4649494931',
  T: '01017F0101',
  U: '3F4040403F',
  V: '1F2040201F',
  W: '3F4038403F',
  X: '6314081463',
  Y: '0708700807',
  Z: '6151494543',
  0: '3E5149453E',
  1: '427F40',
  2: '4261514946',
  3: '2141454B31',
  4: '1814127F10',
  5: '2745454539',
  6: '3C4A494930',
  7: '0171090503',
  8: '3649494936',
  9: '064949291E',
  '!': '5F',
  '?': '0201510906',
  "'": '07',
  '-': '080808',
  '.': '60',
  ':': '36',
  '/': '2010080402',
  '&': '3649552250',
  ' ': '000000',
  ',': '8060',
  '+': '08083E0808',
};
const tc = new Map();
export const tw = (s) => [...String(s).toUpperCase()].reduce((a, c) => a + (F[c] || F['?']).length / 2 + 1, -1);
// small 5x7 text; align 0 left, .5 center, 1 right; black outline by default
export function text(g, s, x, y, col = '#fff', align = 0, outline = '#12080f') {
  s = String(s).toUpperCase();
  const k = s + '|' + col + '|' + outline;
  let c = tc.get(k);
  if (!c) {
    if (tc.size > 900) tc.clear();
    const w = tw(s);
    c = art(w + 2, 10, (q) => {
      const put = (ox, oy, cl) => {
        q.fillStyle = cl;
        let px = 1;
        for (const ch of s) {
          const d = F[ch] || F['?'];
          for (let i = 0; i < d.length; i += 2) {
            const v = parseInt(d.slice(i, i + 2), 16);
            for (let b = 0; b < 8; b++) if ((v >> b) & 1) q.fillRect(px + ox, 1 + b + oy, 1, 1);
            px++;
          }
          px++;
        }
      };
      if (outline) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) put(a, b, outline);
      put(0, 0, col);
    });
    tc.set(k, c);
  }
  g.drawImage(c, Math.round(x - 1 - (c.width - 2) * align), Math.round(y - 1));
}
const bc = new Map();
// arcade title text: hard pixels, banded gradient, thick outline, drop shadow. k = 1,2,3.. (8px units)
export function big(
  g,
  s,
  x,
  y,
  k = 2,
  cols = ['#fff6b0', '#ffd23f', '#ff8a1e', '#d3321d'],
  align = 0.5,
  out = '#2a0610',
  sh = 1,
) {
  const key = [s, k, cols, out, sh].join('|');
  let c = bc.get(key);
  if (!c) {
    if (bc.size > 300) bc.clear();
    const px = 8 * k;
    const t = mk(10, 10).getContext('2d', { willReadFrequently: true });
    t.font = `${px}px "PS2P"`;
    const w = Math.ceil(t.measureText(s).width),
      h = px;
    const m = art(w, h, (q) => {
      q.font = t.font;
      q.textBaseline = 'top';
      q.fillText(s, 0, 0);
    });
    const d = w && m.getContext('2d').getImageData(0, 0, w, h).data;
    const p = k > 2 ? 2 : 1;
    const on = art(w, h, (q) => {
      for (let j = 0; j < h; j++) {
        q.fillStyle = cols[Math.min(cols.length - 1, Math.floor((j / h) * cols.length))];
        for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 120) q.fillRect(i, j, 1, 1);
      }
    });
    const sol = art(w, h, (q) => {
      q.drawImage(on, 0, 0);
      q.globalCompositeOperation = 'source-in';
      q.fillStyle = out;
      q.fillRect(0, 0, w, h);
    });
    c = art(w + p * 2 + sh * k, h + p * 2 + sh * k, (q) => {
      for (let a = -p; a <= p + sh * k; a++)
        for (let b = -p; b <= p + sh * k; b++) if ((a <= p && b <= p) || Math.abs(a - b) <= p) q.drawImage(sol, p + a, p + b);
      q.drawImage(on, p, p);
    });
    bc.set(key, c);
  }
  g.drawImage(c, Math.round(x - c.width * align), Math.round(y));
  return c.width;
}
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// dithered vertical gradient through a short palette
export function grad(g, x, y, w, h, cols) {
  const im = g.createImageData(w, h),
    C = cols.map(rgb);
  for (let j = 0; j < h; j++) {
    const f = (j / h) * (C.length - 1),
      i = Math.min(C.length - 2, Math.floor(f));
    for (let k = 0; k < w; k++) {
      const c = C[f - i > (B4[(j & 3) * 4 + (k & 3)] + 0.5) / 16 ? i + 1 : i],
        o = (j * w + k) * 4;
      im.data[o] = c[0];
      im.data[o + 1] = c[1];
      im.data[o + 2] = c[2];
      im.data[o + 3] = 255;
    }
  }
  const t = mk(w, h);
  t.getContext('2d').putImageData(im, 0, 0);
  g.drawImage(t, x, y);
}
export const R = (g, c, x, y, w, h) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
export function line(g, c, x0, y0, x1, y1, w = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  g.fillStyle = c;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w);
}
export function disc(g, c, x, y, r, ry = r) {
  g.fillStyle = c;
  for (let j = -Math.ceil(ry); j <= ry; j++) {
    const w = Math.floor(r * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)));
    if (w > 0) g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1);
  }
}
export function circle(g, c, x, y, r, w = 1) {
  g.fillStyle = c;
  const n = Math.max(12, Math.floor(r * 5));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832;
    g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), w, w);
  }
}
const rc = new Map();
const pixels = new WeakMap(); // source pixels, read back once per sprite
// nearest-neighbour rotation in 32 steps, cached. (px,py) = pivot inside the source
export function rot(g, src, key, px, py, x, y, ang, flip = false) {
  const st = ((Math.round(ang / (Math.PI / 16)) % 32) + 32) % 32,
    k = key + '|' + st;
  let c = rc.get(k);
  if (!c) {
    const w = src.width,
      h = src.height,
      r = Math.ceil(Math.hypot(Math.max(px, w - px), Math.max(py, h - py))) + 1;
    let s = pixels.get(src);
    if (!s) pixels.set(src, (s = src.getContext('2d').getImageData(0, 0, w, h).data));
    const cs = Math.cos((st * Math.PI) / 16),
      sn = Math.sin((st * Math.PI) / 16);
    c = art(r * 2, r * 2, (q) => {
      const im = q.createImageData(r * 2, r * 2);
      for (let j = 0; j < r * 2; j++)
        for (let i = 0; i < r * 2; i++) {
          const dx = i + 0.5 - r,
            dy = j + 0.5 - r,
            u = Math.floor(dx * cs + dy * sn + px),
            v = Math.floor(-dx * sn + dy * cs + py);
          if (u < 0 || v < 0 || u >= w || v >= h) continue;
          const a = (v * w + u) * 4,
            o = (j * r * 2 + i) * 4;
          if (s[a + 3] > 127) {
            im.data[o] = s[a];
            im.data[o + 1] = s[a + 1];
            im.data[o + 2] = s[a + 2];
            im.data[o + 3] = 255;
          }
        }
      q.putImageData(im, 0, 0);
    });
    rc.set(k, c);
  }
  const r = c.width / 2;
  if (flip) {
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(-1, 1);
    g.drawImage(c, -r, -r);
    g.restore();
  } else g.drawImage(c, Math.round(x) - r, Math.round(y) - r);
}
export function outlined(w, h, fn, col = '#12080f') {
  const a = art(w, h, fn);
  const sol = art(w, h, (g) => {
    g.drawImage(a, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
  });
  return art(w, h, (g) => {
    for (const [x, y] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ])
      g.drawImage(sol, x, y);
    g.drawImage(a, 0, 0);
  });
}
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
