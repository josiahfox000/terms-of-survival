// Everything on the TV that isn't a trap.
import { R, disc, grad, line, text, big, art, tw } from './gfx.js';
import { person, drawPerson, tag, tags, poppy, caption } from './people.js';
import { FAMILY, byId } from '../core/family.js';
import { arrow } from './traps/human.js';
import { TRAIL } from '../core/trail.js';
import { GOAL } from '../core/goals.js';
const MINT = ['#eafffb', '#62f0e0', '#1fa89a', '#0c5a58'], rand = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5; return v - Math.floor(v); };
export const faces = {};
for (const f of FAMILY) { const i = new Image(); i.src = `faces/${f.id}.webp`; faces[f.id] = i; }
const once = (fn) => { let c; return () => (c ||= art(640, 360, fn)); };
const sky = (cols) => once((g) => grad(g, 0, 0, 640, 360, cols)), teachSky = sky(['#0e2a30', '#123c40', '#0c1c28']), sabSky = sky(['#3a0f2a', '#7a1f38', '#d0543a']), mashSky = sky(['#16241f', '#2c4a42', '#1a2c28']);
// a burning neighborhood at night, with a smart speaker on the horizon where the moon should be
const city = once((g) => {
  grad(g, 0, 0, 640, 250, ['#120c26', '#2a1540', '#5a2148', '#b8453c', '#f09a48']);
  for (let i = 0; i < 60; i++) R(g, '#fff', rand(i) * 640, rand(i + 99) * 110, 1, 1);
  for (let l = 0; l < 2; l++) for (let x = -10, i = 0; x < 640; i++) { const w = 26 + rand(i + l * 50) * 34, h = 34 + rand(i * 3 + l * 9) * (l ? 46 : 84), y = 250 - h + l * 14, c = l ? '#150d1e' : '#33183a'; R(g, c, x, y, w - 3, 200); if (rand(i * 7) > 0.5) { for (let k = 0; k < w / 2; k++) R(g, c, x + k, y - k * 0.5, w - 3 - k * 2, 1); } if (l) for (let a = 5; a < w - 9; a += 9) for (let b = 7; b < h; b += 11) if (rand(a * b + i) > 0.55) R(g, rand(a + b + i) > 0.5 ? '#62f0e0' : '#ffb84a', x + a, y + b, 4, 5); x += w; }
  grad(g, 0, 262, 640, 98, ['#1a1222', '#2b1f34', '#3a2a40']); R(g, '#4c3a54', 0, 262, 640, 1);
});
export function title(g, t, solo) {
  g.drawImage(city(), 0, 0); poppy(g, 320, 92, 54, t, { mood: 'nice' });
  big(g, 'TERMS OF', 320, 148, 3, MINT); big(g, 'SURVIVAL', 320, 178, 5, ['#fff6b0', '#ffd23f', '#ff8a1e', '#d3321d']);
  FAMILY.forEach((f, i) => drawPerson(g, f.id, 54 + i * 76, 330, 'run', t + i * 0.11));
  if (!solo) { if (t % 1.2 < 0.8) text(g, 'CLICK TO START', 320, 232, '#fff', 0.5); }
  if (!solo) { text(g, 'USE AN HDMI CABLE IF YOU CAN. WIFI CASTING CAN LAG.', 320, 346, '#b9a8c8', 0.5); }
}
export function lobby(g, t, n, { code, qr, url, note, solo }) {
  g.drawImage(city(), 0, 0); big(g, 'WHO IS STILL ALIVE?', 320, 12, 2, MINT);
  R(g, '#0c0a14', 20, 40, 156, 208); R(g, '#62f0e0', 21, 41, 154, 206); R(g, '#171425', 23, 43, 150, 202);
  if (qr && !solo) { const s = Math.floor(128 / (qr.size + 2)), w = (qr.size + 2) * s, x = Math.round(98 - w / 2); R(g, '#fff', x, 50, w, w); for (let j = 0; j < qr.size; j++) for (let i = 0; i < qr.size; i++) if (qr.data[j * qr.size + i]) R(g, '#0c0a14', x + (i + 1) * s, 50 + (j + 1) * s, s, s); }
  if (solo) { poppy(g, 98, 106, 44, t, { mood: 'nice' }); text(g, 'ONE PHONE?', 98, 172, '#fff', 0.5); text(g, 'ALL BY YOURSELF?', 98, 186, '#fff', 0.5); big(g, 'PERFECT.', 98, 206, 2); } else { text(g, 'SCAN TO JOIN, OR', 98, 184, '#bfb6d8', 0.5); text(g, url, 98, 195, '#fff', 0.5); big(g, code, 98, 210, 3); }
  const all = [...n.players.values()];
  FAMILY.forEach((f, i) => {
    const x = 234 + (i % 4) * 106, y = 124 + ((i / 4) | 0) * 104, p = all.find((q) => q.who === f.id), W = 98;
    R(g, '#0c0a14', x - W / 2, y - 72, W, 96); R(g, p ? f.color : '#3c3050', x - W / 2 + 1, y - 71, W - 2, 94); R(g, p ? '#2b2140' : '#1a1428', x - W / 2 + 3, y - 69, W - 6, 90);
    if (p) drawPerson(g, f.id, x, y - 5, p.ready && !p.bot ? 'cheer' : 'stand', t + i * 0.2); else { g.globalAlpha = 0.25; drawPerson(g, f.id, x, y - 5, 'stand', 0); g.globalAlpha = 1; }
    text(g, f.name, x, y, p ? f.color : '#a79cc0', 0.5); if (p) text(g, p.bot ? 'ROBOT' : !p.on ? 'LOST' : p.ready ? 'READY!' : 'PICKING', x, y + 10, p.bot ? '#8f86a8' : p.ready ? '#6fe08a' : '#ffd23f', 0.5);
  });
  const wait = all.filter((p) => !p.bot && !p.who).length, s = n.startAt ? 'HERE WE GO...' : note || (solo ? (all.length < 2 ? 'ADD A ROBOT' : 'PICK WHO YOU ARE') : !all.length ? 'GRAB YOUR PHONES' : wait ? `${wait} STILL CHOOSING` : all.length < 2 ? 'NEED ONE MORE, OR ADD A ROBOT' : 'EVERYBODY TAP READY');
  big(g, s, 394, 262, 1, ['#fff', '#ffe9a0', '#ffd23f']); const set = all.filter((p) => p.ready && p.who && p.on), idle = !n.startAt && set.some((p) => !p.bot) && set.length > 1; if (idle && !solo) text(g, 'SPACE: START WITHOUT THEM', 394, 296, '#6fe08a', 0.5); if (!solo) text(g, 'ROBOTS: + AND - KEYS    LAG CHECK: L', 394, 282, '#bfb6d8', 0.5);
}
export function lagcheck(g, t, L) {
  R(g, '#0c0a14', 0, 0, 640, 360); big(g, 'LAG CHECK', 320, 40, 3, MINT); text(g, 'WATCH THE TV. TAP THE SPACE BAR EXACTLY WHEN POPPY LIGHTS UP.', 320, 80, '#fff', 0.5);
  poppy(g, 320, 190, 60, 1); if (L.lit(t)) { g.globalAlpha = 0.55; disc(g, '#62f0e0', 320, 190, 66); g.globalAlpha = 1; }
  for (let i = 0; i < 8; i++) R(g, i < L.beats ? '#62f0e0' : '#3c3050', 268 + i * 13, 280, 9, 9);
  if (L.done) big(g, L.taps.length < 4 ? 'TRY THAT AGAIN (PRESS L)' : L.lag < 60 ? 'NICE AND SNAPPY!' : `TV IS ${Math.round(L.lag)} MS LATE. I'LL ALLOW FOR IT.`, 320, 306, 1);
}
export function intro(g, t, line_, talking) {
  g.drawImage(city(), 0, 0); const k = Math.min(1, t / 2); poppy(g, 320, 170 - k * 40, 30 + k * 50, t, { talk: talking, mood: t > 5 ? 'eye' : 'nice' });
  if (t > 5) FAMILY.forEach((f, i) => drawPerson(g, f.id, ((54 + i * 84 + t * 90) % 760) - 50, 318, 'run', t + i * 0.1)); else FAMILY.forEach((f, i) => drawPerson(g, f.id, 54 + i * 76, 318, t > 4 ? 'scared' : 'stand', t));
  caption(g, line_.s, line_.t, 334, talking); text(g, 'SPACE TO SKIP', 632, 6, '#b9a8c8', 1);
}
export function teach(g, t, n, left) {
  const T = n.trap; g.drawImage(teachSky(), 0, 0); for (let i = 0; i < 20; i++) R(g, '#17494c', 0, ((i * 20 + t * 14) % 400) - 20, 640, 2);
  const W = n.twist || { name: '', tip: T.tip }; text(g, `TRAP ${n.round + 1}${n.double ? ' - COUNTS DOUBLE!' : ''}`, 320, 12, n.double ? '#ffb0a8' : '#9fe8de', 0.5); big(g, T.name, 320, 24, 4); big(g, W.name, 320, 68, 2, ['#fff', '#ffb0a8', '#ff4b3e']);
  R(g, '#0c0a14', 20, 88, 600, 97); R(g, '#62f0e0', 21, 89, 598, 95); R(g, '#171425', 23, 91, 594, 91); big(g, T.verb, 320, 95, 2, ['#fff', '#d8fff8', '#62f0e0']);
  const two = (s) => { const w = s.split(' '), most = s.length <= 70 ? 70 : s.length / 2 + 4; let a = ''; while (w.length && (a + w[0]).length <= most) a += w.shift() + ' '; return [a.trim(), w.join(' ')].filter(Boolean); };
  const A = two(GOAL[T.id]), B = two(W.tip), h = A.length + B.length > 3 ? 15 : 20; let y = 150 - ((A.length + B.length) * h + 4) / 2; for (const l of A) { big(g, l, 320, y, 1, ['#fff', '#fff']); y += h; } y += 4; for (const l of B) { big(g, l, 320, y, 1, ['#fff3b0', '#ffd23f', '#ffb84a']); y += h; }
  text(g, 'TRY IT ON YOUR PHONE', 320, 190, '#9fe8de', 0.5);
}
// Everybody trying the controls while the rules are up
const tried = new Map();
export function practice(g, t, n, inputs, now) {
  const S = rows(n), w = Math.min(84, 600 / S.length), c = n.trap.control;
  S.forEach((p, i) => {
    const x = 320 + (i - (S.length - 1) / 2) * w, y = 268, v = inputs[p.pid] || {}, m = tried.get(p.pid) || { taps: v.taps, swipes: v.swipes, shots: v.shots, at: 0 };
    for (const k of ['taps', 'swipes', 'shots']) if (v[k] !== m[k]) { m[k] = v[k]; m.at = now; m.k = k; } tried.set(p.pid, m); const ago = (now - m.at) / 1000, tilt = c === 'tilt' || c === 'creep' || c === 'brawl' ? v.tilt || 0 : 0; let pose = 'stand', up = 0;
    if (!p.bot) { if (c === 'hold' && v.hold) pose = 'run'; if (c === 'mash' && ago < 0.16) pose = 'push'; if (c === 'tap' && ago < 0.45) { pose = 'jump'; up = Math.sin((ago / 0.45) * Math.PI) * 24; } if ((c === 'tilt' || c === 'creep') && Math.abs(tilt) > 0.1) pose = tilt > 0.45 || c === 'tilt' ? 'run' : 'lean'; if (c === 'brawl' && !p.bot) { if (Math.abs(v.tilt || 0) > 0.15) pose = 'run'; if (m.k === 'taps' && ago < 0.45) { pose = 'jump'; up = Math.sin((ago / 0.45) * Math.PI) * 30; } if (m.k === 'shots' && ago < 0.25) pose = 'push'; } if (c === 'flick') { if (m.k === 'taps' && ago < 0.3) pose = 'push'; if (v.hold) { const l = Math.hypot(v.ax, v.ay) || 1; for (let k = 2; k < 9; k++) R(g, byId[p.who].color, x + (v.ax / l) * k * 7 - 1, y - 30 + (v.ay / l) * k * 7 - 1, 3, 3); } } if (c === 'swipe' && ago < 0.5) { pose = 'cheer'; arrow(g, x, y - 84, v.dir, 9, '#ffd23f'); } if (c === 'aim' && v.hold) { const l = Math.hypot(v.ax, v.ay) || 1; for (let k = 1; k < 8; k++) R(g, byId[p.who].color, x - (v.ax / l) * k * 7 - 1, y - 46 - (v.ay / l) * k * 7 - 1, 3, 3); } }
    drawPerson(g, p.who, x + tilt * w * 0.28, y - up, pose, t + i * 0.1); tag(g, p.who, x, y + 5);
  });
}
export function rows(n) { return [...n.players.values()].filter((p) => p.seat); }
export function crew(g, t, n, y, poseOf) { const S = rows(n), w = Math.min(84, 600 / S.length); S.forEach((p, i) => { const x = 320 + (i - (S.length - 1) / 2) * w; drawPerson(g, p.who, x, y, poseOf(p), t + i * 0.1); tag(g, p.who, x, y + 5); }); }
const ORD = ['', '1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'];
export function results(g, t, n) {
  g.drawImage(city(), 0, 0); g.globalAlpha = 0.55; R(g, '#0c0a14', 0, 0, 640, 360); g.globalAlpha = 1; big(g, n.double ? 'DOUBLE STEPS!' : 'RESULTS', 320, 12, 2, MINT);
  const S = rows(n).filter((p) => n.place[p.pid]).sort((a, b) => n.place[a.pid] - n.place[b.pid]), h = Math.min(36, 274 / S.length);
  S.forEach((p, i) => { const v = Math.min(1, Math.max(0, (t - (S.length - i) * 0.16) * 5)), x = 150 - (1 - v) * 400, y = 40 + i * h, f = byId[p.who]; R(g, '#0c0a14', x, y, 340, h - 3); R(g, '#231a38', x + 1, y + 1, 338, h - 5); R(g, f.color, x + 1, y + 1, 4, h - 5);
    const m = y + h / 2 - 5; text(g, ORD[n.place[p.pid]], x + 14, m, '#ffd23f'); g.save(); g.beginPath(); g.rect(x + 48, y - 6, 50, h + 2); g.clip(); drawPerson(g, p.who, x + 72, y + h + 20, 'stand', t, { shadow: false }); g.restore(); text(g, f.name + (p.bot ? ' - ROBOT' : ''), x + 106, m, f.color); text(g, `${n.guessed?.[p.pid] ? 'GOOD GUESS! ' : ''}+${n.gained[p.pid]} STEPS`, x + 330, m, '#6fe08a', 1); });
}
// The trail winds down the screen in five stretches of twelve: house, neighborhood, store, factory, bunker.
const PER = TRAIL / 5, TOP = 32, ROW = 57, LEFT = 66, WIDE = 500;
export const spot = (s) => { s = Math.min(TRAIL, Math.max(0, s)); const r = Math.min(4, Math.floor(s / (PER + 1e-4))), k = (s - r * PER) / PER; return { x: LEFT + (r % 2 ? 1 - k : k) * WIDE, y: TOP + 51 + r * ROW }; };
const ground = once((g) => {
  const Z = [['#3f6b3c', '#4f8048', 'HOME SWEET HOME'], ['#5a4a3c', '#6d5a48', 'THE NEIGHBORHOOD'], ['#35486a', '#435a82', 'SELF CHECKOUT'], ['#39424e', '#48535f', 'ROBOT FACTORY'], ['#4a3a30', '#5d4a3c', 'THE BUNKER']], Y = (r) => TOP + r * ROW;
  R(g, '#120c26', 0, 0, 640, 360);
  Z.forEach(([a, b], r) => { grad(g, 0, Y(r), 640, ROW, [b, a]); R(g, '#0c0a14', 0, Y(r), 640, 1); for (let i = 0; i < 60; i++) R(g, b, rand(i + r * 70) * 640, Y(r) + 5 + rand(i * 2 + r) * 48, 3, 1); });
  const lay = (c, w, o) => { for (let s = 0; s < TRAIL; s += 0.25) { const p = spot(s), q = spot(s + 0.25); line(g, c, p.x - o, p.y - o, q.x - o, q.y - o, w); } }; lay('#1a1420', 11, 5); lay('#c8b28a', 7, 3);
  for (let s = 1; s < TRAIL; s++) { const p = spot(s); disc(g, '#7a6444', p.x, p.y, 3); disc(g, '#f4e6c4', p.x, p.y - 1, 2); }
  R(g, '#0c0a14', 10, 50, 38, 36); R(g, '#d8c8a0', 11, 51, 36, 34); for (let k = 0; k < 14; k++) R(g, '#a8403a', 29 - k - 6, 37 + k, k * 2 + 12, 1); R(g, '#5a3a2a', 24, 68, 10, 17); R(g, '#62f0e0', 14, 58, 7, 7); R(g, '#62f0e0', 37, 58, 7, 7);
  for (const [x, c] of [[140, '#7a8a9a'], [300, '#9a6a5a'], [450, '#6a7a5a']]) { const y = Y(1) + 19; R(g, '#0c0a14', x - 1, y - 1, 34, 24); R(g, c, x, y, 32, 22); for (let k = 0; k < 9; k++) R(g, '#3a2a2a', x + 16 - k * 2, y - 9 + k, k * 4, 1); R(g, '#ff9a3a', x + 6, y + 6, 6, 8); R(g, '#ffd23f', x + 20, y + 6, 5, 7); }
  // self checkout: every machine wants help
  for (const x of [220, 330, 440, 530]) { const y = Y(2) + 12; R(g, '#0c0a14', x + 9, y - 7, 3, 8); disc(g, x % 220 ? '#6fe08a' : '#ff4b3e', x + 10, y - 7, 3); R(g, '#0c0a14', x - 1, y - 1, 24, 18); R(g, '#d8dce8', x, y, 22, 16); R(g, '#1b3a5a', x + 2, y + 2, 18, 12); R(g, '#62f0e0', x + 6, y + 5, 3, 3); R(g, '#62f0e0', x + 13, y + 5, 3, 3); R(g, '#62f0e0', x + 7, y + 10, 8, 1); R(g, '#0c0a14', x + 6, y + 17, 34, 13); R(g, '#8a90a4', x + 7, y + 17, 32, 11); R(g, '#1b1a28', x + 24, y + 17, 14, 4); }
  for (const x of [120, 240, 380, 490]) { const y = Y(3) + 9; R(g, '#0c0a14', x - 1, y - 1, 40, 30); R(g, '#5d6b78', x, y, 38, 28); R(g, '#39424e', x + 5, y - 7, 7, 8); R(g, '#62f0e0', x + 10, y + 8, 4, 4); R(g, '#62f0e0', x + 24, y + 8, 4, 4); R(g, '#62f0e0', x + 10, y + 18, 18, 2); }
  const by = TOP + 43 + 4 * ROW; disc(g, '#0c0a14', 600, by, 27); disc(g, '#7f8d86', 600, by, 25); disc(g, '#57635e', 600, by, 19); disc(g, '#9db0a8', 600, by, 6); text(g, 'NO WIFI', 600, by - 37, '#9df0b8', 0.5);
  Z.forEach(([, , s], r) => text(g, s, r % 2 ? 540 : 110, Y(r) + 15, '#fff', r % 2 ? 1 : 0));
});
export function trail(g, t, n, steps, title_) {
  g.drawImage(ground(), 0, 0); R(g, '#0c0a14', 0, 0, 640, 32); big(g, title_, 320, 8, 2, MINT);
  const at = {}; const S = rows(n).map((p) => ({ p, s: steps(p) })).sort((a, b) => spot(a.s).y - spot(b.s).y || a.p.who.localeCompare(b.p.who));
  for (const q of S) { const k = Math.min(TRAIL, Math.round(q.s)); (at[k] ||= []).push(q); }
  for (const q of S) { const G = at[Math.min(TRAIL, Math.round(q.s))], i = G.indexOf(q), c = spot(q.s), x = c.x + (i - (G.length - 1) / 2) * 24 + Math.max(0, 16 - (c.x - ((G.length - 1) / 2) * 24)) - Math.max(0, c.x + ((G.length - 1) / 2) * 24 - 624), y = c.y + 2 + (i % 2) * 4; const moving = Math.abs(q.s - Math.round(q.s)) > 0.02; drawPerson(g, q.p.who, x, y, moving ? 'run' : 'stand', t, { sx: 0.72, sy: 0.72 }); q.x = x; q.y = y; }
  tags(g, S.map((q) => ({ id: q.p.who, x: q.x, y: q.y + 5 })));
  return S;
}
export function sabotage(g, t, n, left) {
  trail(g, t, n, (p) => p.step, 'SNITCH ON SOMEBODY'); g.globalAlpha = 0.72; R(g, '#0c0a14', 0, 32, 640, 328); g.globalAlpha = 1;
  poppy(g, 320, 88, 46, t, { talk: false }); big(g, 'PICK ON YOUR PHONE', 320, 146, 2); text(g, 'YOUR VICTIM SLIDES BACK THREE STEPS', 320, 170, '#fff', 0.5); big(g, String(Math.max(0, Math.ceil(left))), 320, 190, 3, MINT);
  const S = rows(n).sort((a, b) => b.step - a.step), w = Math.min(76, 600 / S.length), lead = S[0]?.step; S.forEach((p, i) => { const x = 320 + (i - (S.length - 1) / 2) * w; text(g, lead && p.step === lead ? `STEP ${p.step} - 1ST` : `STEP ${p.step}`, x, 228, lead && p.step === lead ? '#ffd23f' : '#fff', 0.5); drawPerson(g, p.who, x, 306, p.picked || !p.sabs ? 'cheer' : 'stand', t + i * 0.1); tag(g, p.who, x, 309); text(g, !p.sabs ? 'ALL OUT' : p.picked ? 'DONE' : '...', x, 319, p.picked ? '#6fe08a' : '#bfb6d8', 0.5); });
}
// One sabotage: the attacker charges in, and the victim goes flying back down the trail.
export function sabhit(g, t, h, who) {
  g.drawImage(sabSky(), 0, 0); for (let i = 0; i < 26; i++) { const y = rand(i) * 360; R(g, '#f09a58', (1200 - ((t * 900 + rand(i + 50) * 900) % 1200)) - 200, y, 90, 2); }
  const a = who(h.from), b = who(h.to), hit = 0.95, k = Math.min(1, t / hit), ax = -60 + 330 * k * k, kick = Math.max(0, t - hit);
  big(g, byId[a].sab + '!', 320, 26, 3); text(g, `${byId[a].name} GOT ${byId[b].name}`, 320, 62, '#fff', 0.5);
  g.save(); g.translate(440 + Math.min(1, kick * 2) * 150, 292 - Math.sin(Math.min(1, kick * 1.6) * 3.14) * 110); g.scale(2, 2); if (kick) g.rotate(Math.min(kick * 7, 12)); drawPerson(g, b, 0, kick ? 30 : 0, kick ? 'scared' : 'stand', t, { shadow: !kick }); g.restore();
  g.save(); g.translate(ax + (kick ? 20 : 0), 292); g.scale(2, 2); drawPerson(g, a, 0, 0, kick ? 'cheer' : 'run', t); g.restore();
  if (kick && kick < 0.25) { disc(g, '#fff', 400, 210, 46 - kick * 120); big(g, 'BONK!', 400, 190, 3, ['#fff', '#ffe14a', '#ff8a1e']); }
  if (kick > 0.4) big(g, h.moved ? `${h.moved} STEP${h.moved > 1 ? 'S' : ''} BACK` : 'JUST FOR FUN', 320, 312, 2, ['#fff', '#ffb0a8', '#ff4b3e']);
}
export function mash(g, t, n, now, who) {
  const m = n.mash; g.drawImage(mashSky(), 0, 0); const left = m.at - now; big(g, left > 0 ? 'TIE! GET READY' : now < m.end ? 'MASH!' : 'TIME!', 320, 30, 4);
  const w = Math.min(150, 600 / m.pids.length); m.pids.forEach((p, i) => { const x = 320 + (i - (m.pids.length - 1) / 2) * w, c = m.taps[p].length, h = Math.min(190, c * 3.6); R(g, '#0c0a14', x - 24, 296 - h, 48, h + 6); R(g, byId[who(p)].color, x - 22, 298 - h, 44, h + 2); drawPerson(g, who(p), x, 298 - h, left > 0 ? 'stand' : 'push', t + i * 0.1); tag(g, who(p), x, 308); big(g, String(c), x, 320, 2); });
  if (left > 0) big(g, String(Math.ceil(left / 1000)), 320, 84, 3, MINT);
}
export function ending(g, t, n, who) {
  const id = who(n.winner), others = rows(n).filter((p) => p.pid !== n.winner); g.drawImage(city(), 0, 0);
  const shut = Math.min(1, Math.max(0, (t - 2.2) * 2.5)), f = faces[id];
  disc(g, '#0c0a14', 150, 200, 122); disc(g, '#7f8d86', 150, 200, 118); disc(g, '#2b2140', 150, 200, 100);
  g.save(); g.beginPath(); g.arc(150, 200, 99, 0, 7); g.clip(); R(g, '#e0b060', 50, 100, 200, 200); g.translate(150, 284); g.scale(2.4, 2.4); drawPerson(g, id, 0, 0, 'cheer', t); g.restore();
  if (shut) { g.save(); g.beginPath(); g.arc(150, 200, 99, 0, 7); g.clip(); R(g, '#57635e', 50 - 200 * (1 - shut), 100, 200, 200); if (shut === 1) { disc(g, '#7f8d86', 150, 200, 34); disc(g, '#9df0e0', 150, 200, 26); g.translate(150, 236); drawPerson(g, id, 0, 0, 'cheer', t, { shadow: false }); } g.restore(); }
  big(g, `${byId[id].name} MADE IT!`, 400, 20, 3); text(g, 'EVERYBODY ELSE... WELL.', 400, 54, '#fff', 0.5);
  if (f.complete && f.naturalWidth) { g.imageSmoothingEnabled = true; R(g, byId[id].color, 334, 72, 132, 170); g.drawImage(f, 337, 75, 126, 164); g.imageSmoothingEnabled = false; }
  others.forEach((p, i) => { const w = Math.min(56, 330 / others.length); drawPerson(g, p.who, 400 + (i - (others.length - 1) / 2) * w, 312, 'scared', t + i * 0.1); });
  if (t > 4 && t % 1.2 < 0.8) text(g, 'TAP PLAY AGAIN ON YOUR PHONE', 400, 252, '#ffd23f', 0.5);
}
export function count(g, t) { const k = 3 - Math.floor(t); if (k > 0) big(g, String(k), 320, 130, 8, MINT); }
