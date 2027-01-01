// A row of compactor bays. The ceilings all want down.
import { R, disc, grad, text, art, big } from '../gfx.js';
import { drawPerson, drawDeath, tag } from '../people.js';
import { byId } from '../../core/family.js';
const FLOOR = 312; let bg;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 360, ['#0f1a1c', '#1d3230', '#2c4a42']);
  for (let y = 0; y < 320; y += 20) { R(g, '#14262a', 0, y, 640, 1); for (let x = y % 40 ? 0 : 32; x < 640; x += 64) { R(g, '#14262a', x, y, 1, 20); R(g, '#3c5e54', x + 4, y + 4, 2, 2); } }
  R(g, '#0a1012', 0, FLOOR, 640, 48); R(g, '#57635e', 0, FLOOR, 640, 5); R(g, '#7f8d86', 0, FLOOR, 640, 2);
  for (let x = -10; x < 640; x += 24) for (let k = 0; k < 9; k++) R(g, '#e0b030', x + k, FLOOR + 9 + k, 11, 1);
  for (let i = 0; i < 70; i++) { const x = (i * 97) % 640, c = ['#7a5a3a', '#4a6a7a', '#8a3a3a', '#a89a70'][i % 4]; R(g, c, x, FLOOR + 24 + ((i * 31) % 26), 10 + (i % 3) * 5, 8); }
}));
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0);
  const pids = Object.keys(run.actors), n = pids.length, bw = Math.min(104, 632 / n), x0 = 320 - (bw * n) / 2;
  pids.forEach((p, i) => {
    const a = run.actors[p], id = who(p), x = x0 + bw * (i + 0.5), dead = a.alive ? -1 : run.t - a.diedAt + (run.over ? run.late || 0 : 0);
    // the slab: full height is well clear of a raised pair of hands, and zero is the floor
    let room_ = a.alive ? 8 + a.h * 58 : dead < 0.12 ? 8 * (1 - dead / 0.12) + 7 : 7 + Math.min(120, Math.max(0, dead - 0.7) * 150);
    const cy = Math.round(FLOOR - room_), shake = a.alive && a.h < 0.3 ? Math.round(Math.sin(clock * 50 + i)) : 0, L = Math.round(x - bw / 2 + 3), w = Math.round(bw - 6);
    R(g, '#060a0b', L - 3, 30, 3, FLOOR - 30); R(g, '#060a0b', L + w, 30, 3, FLOOR - 30);
    if (a.alive) { const tall = Math.min(1, (room_ - 4) / 58); drawPerson(g, id, x + shake, FLOOR + 3, 'push', clock + i * 0.07, { sy: tall, sx: 1 + (1 - tall) * 0.3 }); }
    R(g, '#22282a', x - 9, 0, 18, cy - 24); R(g, '#8b979a', x - 7, 0, 5, cy - 24); R(g, '#566164', x - 2, 0, 9, cy - 24);
    R(g, '#0a0e10', L, cy - 30, w, 31); R(g, a.alive && (a.h < 0.3 || (a.hurt && run.t - a.hurt < 0.25)) ? '#a8403a' : '#5d6b70', L + 1, cy - 29, w - 2, 28); R(g, '#93a2a6', L + 1, cy - 29, w - 2, 3);
    for (let k = 0; k < w - 2; k += 12) for (let j = 0; j < 5; j++) R(g, '#e0b030', L + 1 + Math.min(k + j, w - 8), cy - 5 + j, 6, 1);
    disc(g, '#1b1a28', x, cy - 17, 9); R(g, '#62f0e0', x - 4, cy - 21, 2, 3); R(g, '#62f0e0', x + 2, cy - 21, 2, 3); R(g, '#62f0e0', x - 4, cy - 15, 8, 1); R(g, '#62f0e0', x - 5, cy - 16, 1, 1); R(g, '#62f0e0', x + 4, cy - 16, 1, 1);
    if (!a.alive) drawDeath(g, 'pancake', id, x, FLOOR + 3, dead);
    if (a.push > 0.5) for (const s of [-1, 1]) R(g, '#fff6c0', x + s * 22 - 1, cy + 3, 3, 3);
    tag(g, id, x, FLOOR + 8);
    R(g, '#0a0e10', L + 2, FLOOR + 20, w - 4, 6); R(g, !a.alive ? '#333' : a.h > 0.5 ? '#6fe08a' : a.h > 0.25 ? '#ffd23f' : '#ff4b3e', L + 3, FLOOR + 21, (w - 6) * a.h, 4);
  });
  const b = run.beat, soon = b ? b.from - run.t : 9, on = run.on(), blink = Math.floor(clock * 2.5) % 2;
  if (run.twist === 'quiet') { R(g, '#0a0e10', 296, 6, 48, 26); disc(g, on ? '#ff4b3e' : '#4a2420', 308, 19, 9); disc(g, on ? '#24402c' : '#6fe08a', 332, 19, 9); if (on) { g.globalAlpha = 0.18; R(g, '#ff2418', 0, 0, 640, 360); g.globalAlpha = 1; big(g, 'SHHH! HANDS OFF!', 320, 40, 2, ['#fff', '#ffb0a8', '#ff4b3e']); } }
  if (run.twist === 'surge' && (on || soon < 1.4)) { big(g, on ? 'HEAVY LOAD!' : 'TRUCK COMING...', 320, 20, 2, on ? ['#fff', '#ffb0a8', '#ff4b3e'] : undefined); if (on) for (let i = 0; i < 34; i++) { const y = ((run.t * 260 + i * 53) % 190) - 10; R(g, ['#7a5a3a', '#4a6a7a', '#8a3a3a', '#a89a70'][i % 4], (i * 97) % 640, y, 8 + (i % 3) * 4, 7); } else if (blink) R(g, '#ffb03a', 0, 0, 640, 4); }
  if (run.twist === 'pass') text(g, 'EXTRA TAPS LAND ON THE PERSON TO YOUR RIGHT', 320, 10, '#9fe8de', 0.5);
  text(g, `${Math.round(200 + run.weight() * 4000)} LB`, 632, 8, '#ffd23f', 1);
}
