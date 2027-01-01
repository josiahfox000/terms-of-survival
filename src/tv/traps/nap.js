// The hospital. Grandpa Bot will not go to sleep, and there is a cart full of very large hot dogs.
import { R, disc, grad, line, text, big, art } from '../gfx.js';
import { drawPerson, drawDeath, tag } from '../people.js';
import { byId } from '../../core/family.js';
import { WALK, HIT } from '../../core/traps/nap.js';
let bg; const HX = 262, HY = 186;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 232, ['#a8d0c8', '#bcdcd2', '#cde6dc']); R(g, '#7ab0a4', 0, 150, 640, 6); R(g, '#8ec4b6', 0, 156, 640, 76); R(g, '#5a8a80', 0, 230, 640, 4); grad(g, 0, 234, 640, 126, ['#dfe6ea', '#c4ced6']); for (let y = 234, i = 0; y < 360; y += 21, i++) for (let x = (i % 2) * 42; x < 640; x += 84) R(g, '#b2bec8', x, y, 42, 21);
  R(g, '#3a5a60', 500, 52, 84, 64); R(g, '#10242a', 504, 56, 76, 56); R(g, '#3a5a60', 538, 116, 8, 112); R(g, '#3a5a60', 524, 226, 36, 5); // the heart monitor
  R(g, '#6a7a88', 440, 70, 3, 160); R(g, '#6a7a88', 424, 70, 34, 3); R(g, '#3a4a58', 425, 78, 22, 34); R(g, '#ffd880', 427, 80, 18, 30); // a bag of... mustard
  R(g, '#fff', 30, 66, 54, 70); R(g, '#3a5a60', 30, 66, 54, 2); R(g, '#d8453c', 51, 76, 12, 32); R(g, '#d8453c', 41, 86, 32, 12); text(g, 'QUIET', 57, 120, '#3a5a60', 0.5, null);
}));
const DOG = () => (DOG.c ||= art(88, 30, (g) => { const P = (c, x, y, w, h) => R(g, c, x, y, w, h); disc(g, '#3a1c10', 44, 17, 36, 12); disc(g, '#e0a050', 44, 17, 34, 10); disc(g, '#f4c880', 44, 20, 32, 6); disc(g, '#3a1c10', 44, 12, 43, 9); disc(g, '#c8482c', 44, 12, 41, 7); disc(g, '#f07a50', 44, 10, 36, 3); for (let x = 10; x < 78; x++) P('#ffd23f', x, 11 + Math.round(Math.sin(x * 0.55) * 3), 2, 3); }));
function dog(g, x, y, ang, k) { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(ang); g.scale(k, k); g.drawImage(DOG(), -6, -15); g.restore(); }
function grandpa(g, run, clock, push) {
  const ph = run.winner && run.state === 'asleep' || run.over ? 4 : run.phase(), snore = ph === 4, b = Math.round(Math.sin(clock * (snore ? 2 : 3)) * 2), X = HX + push, Y = HY + Math.abs(push) * 0.25;
  // stretcher
  for (const x of [256, 440]) { line(g, '#4a5866', x, 250, x + (x < 300 ? 130 : -130), 292, 4); const q = x + (x < 300 ? 130 : -130); disc(g, '#1b2026', q, 297, 8); disc(g, '#8a98a8', q, 297, 4); } R(g, '#2c3640', 212, 238, 268, 14); R(g, '#9fb0c0', 214, 240, 264, 8); R(g, '#2c3640', 214, 212, 264, 28); R(g, '#f4f8fa', 216, 214, 260, 24);
  R(g, '#2c3640', 219, 196, 74, 34); R(g, '#fff', 221, 198, 70, 30); R(g, '#dce6ee', 221, 220, 70, 8); // pillow
  const c = '#5a90c0', h = 46 + b; g.save(); g.beginPath(); g.rect(290, 120, 200, 120); g.clip(); disc(g, '#1b2a3a', 390, 240, 88, h + 2); disc(g, c, 390, 240, 86, h); g.restore(); R(g, '#9fb0c0', 300, 238, 180, 10); R(g, '#2c3640', 300, 247, 180, 4); R(g, '#f4f8fa', 312, 204 - b, 20, 34); for (let i = 0; i < 4; i++) { R(g, '#78aede', 346 + i * 30, 200 - b + Math.abs(i - 1.5) * 8, 10, 10); } disc(g, '#1b2a3a', 470, 214, 13, 18); disc(g, '#c0c8d4', 470, 214, 11, 16);
  // head: dented steel, tufts of white hair, glasses, a mustache that means business
  R(g, '#1b2026', X + 24, Y + 20, 34, 16); R(g, '#8a98a8', X + 26, Y + 22, 32, 12); disc(g, '#1b2026', X, Y, 40, 37); disc(g, '#b4c0cc', X, Y, 38, 35); disc(g, '#d6e0e8', X - 5, Y - 7, 29, 24); for (const s of [-1, 1]) { disc(g, '#1b2026', X + s * 39, Y + 2, 7, 10); disc(g, '#8a98a8', X + s * 39, Y + 2, 5, 8); disc(g, '#fff', X + s * 34, Y - 20, 9, 7); disc(g, '#fff', X + s * 39, Y - 13, 7, 7); } R(g, '#1b2026', X - 1, Y - 48, 3, 12); disc(g, snore ? '#62f0e0' : '#ff6a5a', X, Y - 49, 4);
  for (const [x, y] of [[-20, -26], [18, -28], [24, 20], [-26, 18]]) disc(g, '#7a8896', X + x, Y + y, 2);
  const open = [13, 9, 5, 2, 0][ph]; for (const s of [-1, 1]) { const ex = X + s * 15, ey = Y - 2; disc(g, '#1b2026', ex, ey, 14); disc(g, '#f8e8b0', ex, ey, 11); if (open) { R(g, '#ff8a3c', ex - 4, ey + 6 - open, 8, Math.min(8, open)); R(g, '#1b2026', ex - 2, ey + 7 - open, 4, Math.min(5, open)); } R(g, '#8a98a8', ex - 10, ey - 8, 20, Math.round((13 - open) * 0.95)); R(g, '#1b2026', ex - 9, ey + 5 - open, 18, 2); const q = [5, 3, 1, 0, -3][ph] * s; line(g, '#1b2026', ex - 12, ey - 20 + q, ex + 9, ey - 20 - q, 7); line(g, '#fff', ex - 11, ey - 19 + q, ex + 8, ey - 19 - q, 5); } R(g, '#1b2026', X - 3, Y - 3, 6, 2);
  for (const s of [-1, 1]) { disc(g, '#c8d0d8', X + s * 9, Y + 17, 12, 6); disc(g, '#fff', X + s * 9, Y + 15, 12, 5); } const gap = snore ? 4 + Math.round(Math.abs(Math.sin(clock * 2)) * 5) : ph === 0 ? 3 : 2; R(g, '#1b2026', X - 7, Y + 23, 14, gap);
  if (snore) for (let i = 0; i < 4; i++) { const k = (clock * 0.5 + i / 4) % 1; g.globalAlpha = 1 - k; big(g, 'Z', X + 40 + k * 70 + Math.sin(k * 9) * 6, Y - 40 - k * 84, k > 0.5 ? 3 : 2, ['#fff', '#bfe8ff', '#8ab8ff']); g.globalAlpha = 1; }
}
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); const late = run.over ? run.late || 0 : 0, me = run.who, h = run.hit, since = h ? run.t - h.t - HIT : 9, push = h && since > 0 && since < 0.7 && run.state !== 'swing' ? Math.sin(since * 26) * (5 + h.m * 26) * (1 - since / 0.7) : 0;
  const beat = (clock * 70) % 76; for (let x = 0; x < beat; x++) { const k = x % 26, y = k === 10 ? -14 : k === 13 ? 9 : 0; R(g, '#6fe08a', 504 + x, 84 + (run.winner ? y * 0.3 : y), 2, 2); }
  grandpa(g, run, clock, push);
  const line_ = run.order, Q = {}; line_.forEach((p, i) => { const k = (i - (Math.max(0, run.turn) + (run.state === 'rest' && run.turn >= 0 ? 1 : 0)) % line_.length + line_.length) % line_.length; Q[p] = { x: 300 + k * 41, y: 312, k }; });
  const up = ['aim', 'swing', 'asleep'].includes(run.state) || (run.over && run.winner), walk = run.state === 'walk' ? 1 - (run.next - run.t) / WALK : up ? 1 : 0, home = Q[me] || { x: 300, y: 312 };
  for (const p of line_) {
    const a = run.actors[p], id = who(p), mine = p === me && (walk > 0 || up), x = mine ? home.x + (168 - home.x) * walk : Q[p].x, y = mine ? 312 - 14 * walk : Q[p].y;
    if (!a.alive) { drawDeath(g, 'snored', id, x, y, run.t - a.diedAt + late); continue; }
    if (!mine) { drawPerson(g, id, x, y, run.winner === p ? 'cheer' : 'stand', clock + x); tag(g, id, x, y + (Q[p].k % 2 ? 14 : 5)); continue; }
    const asleep = run.state === 'asleep' || run.over, k = run.state === 'swing' ? 1 - (run.next - run.t) / HIT : 0, sz = [0.55, 1, 1.55].includes(run.size) ? 0.75 + (run.size - 0.55) * 0.55 : 1, ang = run.state === 'swing' ? -2.1 + k * k * 1.75 : -2.1 + Math.sin(clock * 5) * 0.07;
    drawPerson(g, id, x, y, asleep ? 'cheer' : run.state === 'walk' ? 'run' : 'push', clock); if (!asleep) dog(g, x + 12, y - 50, ang, sz * 1.15); tag(g, id, x, y + 5);
  }
  if (since > 0 && since < 0.3 && h && !run.over && run.state !== 'swing') { const n = 8, r = 18 + h.m * 30; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; line(g, i % 2 ? '#ffd23f' : '#fff', HX - 30 + Math.cos(a) * r * 0.5, HY - 14 + Math.sin(a) * r * 0.5, HX - 30 + Math.cos(a) * r, HY - 14 + Math.sin(a) * r, 3); } }
  if (h && since > 0 && since < 1 && run.state !== 'aim' && !run.winner) big(g, h.power < 0 ? 'THAT WOKE HIM UP!' : h.m > 0.85 ? 'WALLOP!' : h.m > 0.5 ? 'WHACK!' : h.m > 0.2 ? 'SLAP' : 'LOVE TAP', 320, 86, 2);
  // the meter
  const on = run.state === 'aim' || run.state === 'swing', mx = 170, mw = 300; if (on) { const m = run.state === 'aim' ? run.meter() : h.m; R(g, '#12080f', mx - 3, 30, mw + 6, 26); for (let i = 0; i < 30; i++) { const c = ['#6fe08a', '#b8e060', '#ffd23f', '#ff8a1e', '#ff4b3e'][Math.floor(i / 6)]; R(g, c, mx + i * 10, 33 + Math.round((1 - i / 29) * 12), 9, 20 - Math.round((1 - i / 29) * 12)); } const px = mx + m * mw; R(g, '#12080f', px - 4, 24, 9, 37); R(g, '#fff', px - 2, 26, 5, 33); text(g, 'LOVE TAP', mx - 8, 40, '#8affa8', 1); text(g, 'WALLOP', mx + mw + 8, 40, '#ff8a7a', 0); const s = `${byId[who(me)].name}'S TURN${run.state === 'aim' ? ' ' + Math.max(1, Math.ceil(4.5 - (run.t - run.from))) : ''}`; big(g, s, 320, 6, 2, ['#fff', byId[who(me)].color]); }
  // how sleepy, in four
  const ph = run.winner ? 4 : run.phase(), N = ['WIDE AWAKE', 'GROGGY', 'DROWSY', 'SO CLOSE', 'ASLEEP!']; big(g, N[ph], on ? 414 : 320, on ? 92 : 8, on ? 1 : 2, ph > 2 ? ['#fff', '#ffd23f'] : ['#fff', '#dff']); for (let i = 0; i < 4; i++) big(g, 'Z', 384 + i * 20, 120 - i * 6, 2, i < ph + (run.winner ? 1 : 0) ? ['#fff', '#8ad0ff', '#4a90ff'] : ['#8aa8a4', '#7a9894']);
}
