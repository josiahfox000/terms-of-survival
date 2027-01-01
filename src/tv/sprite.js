// The little people: heads shrunk from the family pictures (heads.js), bodies drawn here so they can move. Plain pixels, no canvas, so tests can run it.
import { HEADS } from './heads.js';
export const W = 84, H = 92, OX = 42, OY = 86; // the sprite's box; OX,OY = the ground between the feet
const INK = [32, 18, 20];
const ramp = (...c) => c.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))); // shadow, base, light
const SKIN = ramp('#d98a62', '#f6b184', '#ffcda3'), WHITE = ramp('#b9b1a6', '#ece5d8', '#fffaf0'), BLACK = ramp('#17161d', '#2b2933', '#45424f');
const NAVY = ramp('#121b3a', '#1f2c58', '#33457f'), JEANS = ramp('#284a73', '#3d6c9f', '#6294c4'), CHAR = ramp('#1f1e26', '#33323c', '#4c4a57');
const BOOT = ramp('#231a18', '#3f302a', '#64503f'), HOODIE = ramp('#96713f', '#c49a5d', '#e2bd80'), KHAKI = ramp('#94683a', '#c4955a', '#e2ba80');
const RED = ramp('#8a1320', '#c42230', '#e64a4c'), RUST = ramp('#77391c', '#a8562b', '#cc7740'), CAMO = ramp('#22281f', '#363f33', '#4f5a48');
const GOLD = [255, 210, 92], STEEL = [206, 216, 226], PALE = [248, 242, 230];
// sleeve: how much of the arm is cloth (1 = to the wrist). chin: the row of the head picture where the chin ends.
const LOOK = {
  josiah: { chin: 35, top: NAVY, leg: CHAR, shoe: BOOT, sleeve: 0.62 },
  paige: { chin: 35, top: WHITE, leg: JEANS, shoe: BOOT, sleeve: 1 },
  rachel: { chin: 35, top: RED, leg: CHAR, shoe: BLACK, sleeve: 1 },
  jackson: { chin: 36, top: BLACK, leg: CHAR, shoe: BLACK, sleeve: 0.42 },
  benji: { chin: 35, top: CAMO, leg: NAVY, shoe: BLACK, sleeve: 1, sole: 1 },
  chloe: { chin: 35, top: RUST, leg: BLACK, shoe: BOOT, sleeve: 1, wide: 1 },
  juliet: { chin: 33, top: BLACK, leg: JEANS, shoe: BLACK, sleeve: 1 },
  hutch: { chin: 35, top: RED, leg: KHAKI, shoe: BOOT, sleeve: 1 },
};
// Joints, measured from the ground between the feet; y goes down. Each pose only says what differs from standing.
const STAND = { body: 0, head: 0, lf: [-6, 0], rf: [6, 0], lh: [-15, -12], rh: [15, -12] };
const sw = (t, k = 1) => Math.sin(t * k);
// t is in seconds. lf/rf = feet (x, height), lh/rh = hands, body and head = how far they drop.
export const POSES = {
  stand: (t) => ({ head: sw(t, 3) > 0.3 ? 1 : 0 }),
  run: (t) => { const a = t * 15, s = Math.sin(a), c = Math.cos(a); return { body: Math.abs(s) > 0.6 ? -2 : 0, lf: [-3 + s * 8, Math.min(0, -c * 6)], rf: [3 - s * 8, Math.min(0, c * 6)], lh: [-13 - s * 4, -14 - s * 4], rh: [13 - s * 4, -14 + s * 4] }; },
  freeze: () => ({ lf: [-9, -2], rf: [8, 0], lh: [-18, -20], rh: [17, -9] }),
  jump: () => ({ lf: [-8, -5], rf: [8, -2], lh: [-19, -27], rh: [19, -27] }),
  push: (t) => ({ body: 1 + (sw(t, 22) > 0 ? 1 : 0), head: 1, lf: [-9, 0], rf: [9, 0], lh: [-22, -44], rh: [22, -44] }),
  lean: (t) => ({ body: 0, lf: [-10, 0], rf: [7, 0], lh: [-19, -22 - sw(t, 9) * 3], rh: [19, -12 + sw(t, 9) * 3] }),
  scared: (t) => ({ head: sw(t, 40) > 0 ? 1 : 0, lf: [-5, 0], rf: [5, 0], lh: [-20, -30], rh: [20, -30] }),
  cheer: (t) => { const u = Math.abs(sw(t, 7)); return { body: -u * 4, lf: [-6, -u * 4], rf: [6, -u * 4], lh: [-21, -42 - u * 4], rh: [21, -42 - u * 4] }; },
  carried: (t) => ({ lf: [-5 + sw(t, 13) * 4, 2], rf: [5 - sw(t, 11) * 4, 2], lh: [-20, -40 + sw(t, 17) * 4], rh: [20, -40 - sw(t, 15) * 4] }),
};

function paper() {
  const data = new Uint8ClampedArray(W * H * 4);
  const put = (x, y, c) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    data.set([c[0], c[1], c[2], 255], (y * W + x) * 4);
  };
  // One piece of body: everything drawn inside gets its own dark outline, so arms stay readable in front of shirts.
  const piece = (fn) => {
    const m = new Map();
    const set = (x, y, c) => m.set((Math.round(y) + 20) * 1000 + Math.round(x) + 200, c);
    fn(set, (x, y) => m.has((y + 20) * 1000 + x + 200));
    const at = (k) => [(k % 1000) - 200 + OX, Math.floor(k / 1000) - 20];
    for (const k of m.keys()) for (const d of [1, -1, 1000, -1000]) if (!m.has(k + d)) put(...at(k + d), INK);
    for (const [k, c] of m) put(...at(k), c);
  };
  return { data, put, piece };
}
const tube = (set, x0, y0, x1, y1, r, R) => {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2 || 1;
  for (let i = 0; i <= n; i++) {
    const cx = x0 + ((x1 - x0) * i) / n, cy = y0 + ((y1 - y0) * i) / n;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 0.6) set(cx + x, cy + y, R[x > r - 1.4 ? 0 : x < -r + 1.2 && y < 1 ? 2 : 1]);
  }
};
export function renderPerson(id, pose = 'stand', t = 0) {
  const L = LOOK[id], P = { ...STAND, ...POSES[pose](t) }, { data, put, piece } = paper();
  for (const k of ['body', 'head']) P[k] = Math.round(P[k]);
  const g = OY, hip = g - 11 + P.body, neck = hip - 15, wide = L.wide ? 1 : 0;
  for (const [f, side] of [[P.lf, -1], [P.rf, 1]]) {
    piece((s) => {
      tube(s, side * 4, hip, f[0], g - 4 + f[1], 3, L.leg);
      if (id === 'hutch') for (const [a, b] of [[-1, 2], [1, 4], [0, 1], [2, 2]]) s(side * 5 + a, hip + b, PALE); // paint
    });
    piece((s) => {
      for (let y = -3; y <= 0; y++) for (let x = -3; x <= 3; x++) if (!(y === -3 && Math.abs(x) > 2)) s(f[0] + x + side, g + f[1] + y, y === 0 ? (L.sole ? PALE : L.shoe[0]) : L.shoe[y === -3 && x < 1 ? 2 : 1]);
    });
  }
  const arm = (h, side) =>
    piece((s) => {
      const x0 = side * (8 + wide), y0 = neck + 4, hy = g + h[1] + P.body - 1, mix = (k) => [x0 + (h[0] - x0) * k, y0 + (hy - y0) * k];
      if (L.sleeve < 1) tube(s, ...mix(L.sleeve), ...mix(1), 2, SKIN);
      tube(s, h[0], hy, h[0], hy + 1, 2, SKIN);
      tube(s, x0, y0, ...mix(L.sleeve * 0.84), 3, L.top);
      if (id === 'hutch') for (const k of [0.25, 0.55]) for (let x = -2; x <= 2; x++) { const [a, b] = mix(k); s(a + x, b + (x & 1), PALE); }
      if (id === 'chloe') s(h[0], hy + 1, GOLD);
    });
  arm(P.lh, -1);
  arm(P.rh, 1);
  piece((s, has) => {
    const C = L.top;
    for (let y = neck; y <= hip + 2; y++) {
      const hw = y < neck + 2 ? 7 + wide : 9 + wide;
      for (let x = -hw; x <= hw; x++) s(x, y, C[x > hw - 3 || y > hip ? 0 : x < -hw + 3 && y < hip - 3 ? 2 : 1]);
    }
    const Y = (k) => neck + k, line = (y, c, a = -9, b = 9, every = 1) => { for (let x = a; x <= b; x++) if (x % every === 0 && has(x, y)) s(x, y, c); };
    const row = (str, x0, y, key) => [...str].forEach((ch, i) => key[ch] && s(x0 + i, y, key[ch]));
    const vee = (c, n) => { for (let k = 0; k < n; k++) for (let x = -n + 1 + k; x <= n - 1 - k; x++) s(x, Y(3 + k), c); };
    if (id === 'josiah') {
      vee(WHITE[2], 5);
      for (let k = 0; k < 5; k++) for (const d of [-1, 1]) s(d * (5 - k), Y(3 + k), [150, 160, 178]);
      for (let y = Y(8); y <= hip + 2; y++) s(0, y, C[0]);
      for (const k of [9, 12, 15]) s(1, Y(k), [126, 142, 186]);
    }
    if (id === 'paige' || id === 'benji') {
      vee(SKIN[0], 2);
      for (const d of [-1, 1]) for (let k = 4; k < 9; k++) s(d * 3, Y(k), id === 'paige' ? WHITE[0] : [18, 20, 18]);
      if (id === 'benji') {
        for (const [x, y] of [[-8, 6], [-7, 6], [-6, 7], [6, 8], [7, 8], [7, 9], [-7, 12], [-6, 12], [-6, 13], [5, 14], [6, 14], [-3, 14], [-2, 14], [7, 4], [6, 4]]) s(x, Y(y), y % 4 ? [84, 82, 66] : [22, 26, 22]);
        for (let y = 8; y < 12; y++) for (let x = -4; x <= 4; x++) if (Math.abs(x) !== 3 || y > 8) s(x, Y(y), (x * 3 + y * 5) % 4 ? [150, 156, 152] : [206, 210, 206]);
      }
      for (let x = -4; x <= 4; x++) s(x, Y(13), C[0]);
      for (let k = 0; k < 3; k++) for (const d of [-1, 1]) s(d * (5 + k / 2), Y(14 + k), C[0]);
    }
    if (id === 'rachel') for (let x = -8; x <= 8; x += 2) for (let y = Y(5); y <= hip + 1; y++) s(x, y, C[0]);
    if (id === 'jackson') {
      for (let k = 3; k <= 15; k++) { const w = k < 5 ? 1 : k < 9 ? 1 : 2; for (let x = -w; x <= w; x++) s(x, Y(k), (x + k * 2) % 4 === 0 ? [214, 222, 240] : [42, 58, 108]); }
      line(Y(16), [92, 78, 50]); line(Y(17), [92, 78, 50]);
      for (const d of [-1, 1]) for (let k = 0; k < 3; k++) s(d * (2 + k), Y(3 + (2 - k)), C[2]);
      for (let x = -1; x <= 1; x++) s(x, Y(16), [42, 58, 108]);
    }
    if (id === 'chloe') {
      for (let k = 0; k < 4; k++) for (const d of [-1, 1]) s(d * (4 - k), Y(3 + k), GOLD);
      s(0, Y(7), GOLD); s(0, Y(8), GOLD);
      line(hip + 1, C[0], -10, 10, 2);
    }
    if (id === 'juliet') {
      for (let y = Y(1); y <= hip + 1; y++) for (let x = -4; x <= 4; x++) s(x, y, HOODIE[x > 2 ? 0 : x < -2 ? 2 : 1]);
      for (let y = Y(3); y <= hip + 2; y++) for (const d of [-1, 1]) s(d * 5, y, STEEL);
      for (let k = 0; k < 3; k++) for (const d of [-1, 1]) { s(d * (6 + k / 2), Y(4 + k), BLACK[2]); s(d * 2, Y(4 + k), HOODIE[0]); }
      for (let x = -3; x <= 3; x++) s(x, Y(13), HOODIE[0]);
    }
    if (id === 'hutch') {
      const k = { w: PALE, g: [52, 92, 72] };
      for (const [y, str] of [[4, 'w.w.w.w.w.w.w.w.w.w'], [5, '.w.w.w.w.w.w.w.w.w.'], [7, 'ggggggggggggggggggg'], [8, 'gwggwggwggwggwggwgg'], [9, 'ggggggggggggggggggg'], [11, '.w.w.w.w.w.w.w.w.w.'], [12, 'w.w.w.w.w.w.w.w.w.w'], [14, 'ggwggwggwggwggwggwg']]) row(str, -9, Y(y), k);
      for (let y = Y(2); y < Y(13); y++) for (const d of [-1, 1]) for (const e of [6, 7]) s(d * e, y, (y + e) % 3 ? [62, 46, 36] : [200, 142, 58]); // backpack straps
    }
  });
  const hd = HEADS[id], top = neck + 3 - L.chin + P.head, pal = hd.pal.map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));
  hd.rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') put(OX - 21 + i, top + j, pal[r.charCodeAt(i) - 65]); });
  if (id === 'jackson')
    piece((s) => {
      const A = [138, 86, 34], B = [206, 150, 62], D = [242, 198, 104];
      for (let k = 0; k < 15; k++) for (let x = -2; x <= 2; x++) { if (k > 12 && Math.abs(x) > 14 - k) continue; if (k === 11) { if (Math.abs(x) < 2) s(-8 + x, neck + 2 + k, [70, 40, 24]); continue; } const v = (k + (x < 0 ? -x : x)) % 4; s(-8 + x, neck + 2 + k, v === 0 ? A : v === 2 ? D : B); }
    });
  return { w: W, h: H, ox: OX, oy: OY, data };
}
