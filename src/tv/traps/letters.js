// The classroom from a bad dream. The board's in the middle; how long your best word is hangs over your head, but not what it is.
import { R, disc, grad, line, text, tw, big, art } from '../gfx.js';
import { drawPerson, drawDeath, tag, poppy } from '../people.js';
import { byId } from '../../core/family.js';
import { SIDE } from '../../core/words.js';
import { TIME } from '../../core/traps/letters.js';
let bg; const S = 35, X0 = 320 - (S * SIDE) / 2, Y0 = 32;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 250, ['#d8c8a0', '#cbb88c', '#bda878']); R(g, '#8a6a44', 0, 244, 640, 8); grad(g, 0, 252, 640, 108, ['#a07850', '#86623e']); for (let x = 0; x < 640; x += 64) R(g, '#7a5838', x, 252, 1, 108);
  R(g, '#3a2416', 196, 14, 248, 216); R(g, '#a8743c', 200, 18, 240, 208); R(g, '#1f4a3a', 208, 25, 224, 190); R(g, '#a8743c', 200, 217, 240, 9); R(g, '#fff', 380, 214, 18, 4); R(g, '#f0a0b0', 352, 214, 14, 4);
  for (let i = 0; i < 7; i++) { const L = 'AI IS #1'; R(g, '#3a2416', 20 + i * 22, 30, 19, 23); R(g, ['#f4f0dc', '#dcecf4', '#f4dce4'][i % 3], 21 + i * 22, 31, 17, 21); text(g, 'POPPY A'[i], 29 + i * 22, 38, '#3a2416', 0.5, null); } R(g, '#3a2416', 480, 30, 130, 84); R(g, '#8ac8e8', 484, 34, 122, 76); R(g, '#f09a48', 484, 84, 122, 26); R(g, '#3a2416', 543, 34, 4, 76);
  for (let i = 0; i < 3; i++) { const h = [26, 34, 22][i]; R(g, '#3a2416', 40 + i * 24, 214 - h, 20, h + 2); R(g, ['#c8503c', '#4a90c8', '#6fae58'][i], 41 + i * 24, 215 - h, 18, h); } R(g, '#8a5a34', 24, 215, 110, 6);
}));
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); const late = run.over ? run.late || 0 : 0, show = run.state === 'show' || run.over, t = run.t - TIME, top = show && run.order.length ? run.actors[run.order[0]] : null, B = top?.best ? top.best.board : run.board, hide = run.t === 0, path = top?.best && t > 1.6 ? top.best.path : [];
  for (let i = 0; i < B.length; i++) { const x = X0 + (i % SIDE) * S, y = Y0 + Math.floor(i / SIDE) * S, on = path.includes(i), gold = i === run.gold && !show; R(g, '#12261e', x + 1, y + 2, S - 3, S - 2); R(g, on ? '#6fe08a' : gold ? '#ffd23f' : '#f4ead0', x + 2, y + 1, S - 5, S - 5); R(g, on ? '#3aa85a' : gold ? '#c89018' : '#cbb88c', x + 2, y + S - 7, S - 5, 3); big(g, hide ? '?' : B[i], x + S / 2, y + 7, 2, ['#2a1a10', '#3a2416'], 0.5, on ? '#c8ffd8' : gold ? '#fff0a8' : '#fffaf0', 0); }
  for (let i = 1; i < path.length; i++) { const c = (k) => [X0 + (k % SIDE) * S + S / 2 - 1, Y0 + Math.floor(k / SIDE) * S + S / 2 - 3]; line(g, '#ff6a5a', ...c(path[i - 1]), ...c(path[i]), 3); }
  if (!show) { const hot = run.left < 5.5; big(g, String(Math.ceil(run.left)), 545, 140 - (hot ? Math.round(Math.abs(Math.sin(clock * 6)) * 4) : 0), 4, hot ? ['#fff', '#ffb0a8', '#ff4b3e'] : ['#fff6b0', '#ffd23f', '#ff8a1e']); } else if (run.order.length && top?.best) big(g, t > 1.6 ? top.best.w : 'PENCILS DOWN!', 320, 222, 2); else if (show) big(g, 'NOBODY PASSED', 320, 236, 2);
  poppy(g, 88, 120, 30, clock, { mood: 'nice' });
  const P = Object.keys(run.actors), w = Math.min(78, 620 / P.length); P.forEach((p, i) => {
    const a = run.actors[p], x = 320 + (i - (P.length - 1) / 2) * w, id = who(p); if (!a.alive) return drawDeath(g, 'flunked', id, x, 318, run.t - a.diedAt + late);
    const win = show && t > 1.6 && run.order[0] === p && a.best, glow = a.best && run.t - a.best.at < 0.7; drawPerson(g, id, x, 318, win || glow ? 'cheer' : 'stand', clock + i); tag(g, id, x, 323);
    const s = !a.best ? '...' : show ? a.best.w + (a.best.gold ? '+2' : '') : `${a.best.w.length}${a.best.gold ? '+2' : ''} LETTERS`, Y = 250 - (show && i % 2 ? 0 : 0); const q = Math.max(tw(s) + 8, 20); R(g, '#12080f', x - q / 2 - 1, Y - 3, q + 2, 13); R(g, win ? '#6fe08a' : glow ? '#ffd23f' : '#fff', x - q / 2, Y - 2, q, 11); text(g, s, x, Y, '#1b1a28', 0.5, null);
  });
}
