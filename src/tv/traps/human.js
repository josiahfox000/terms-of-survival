// A giant captcha. Everyone stands on a trapdoor.
import { R, disc, grad, text, big, art } from '../gfx.js';
import { drawPerson, drawDeath, tag, chances } from '../people.js';
const Y = 300; let bg; const WORD = { U: 'UP', D: 'DOWN', L: 'LEFT', R: 'RIGHT' };
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 300, ['#0c1430', '#14224a', '#1e3468', '#2c4a86']); for (let i = 0; i < 90; i++) { const x = (i * 71) % 640, y = (i * 47) % 290; text(g, i % 3 ? '0' : '1', x, y, i % 4 ? '#1c3060' : '#28447c', 0, null); }
  R(g, '#0a0e1c', 0, Y - 4, 640, 64); R(g, '#8a9ac0', 0, Y - 4, 640, 3); R(g, '#3c4a70', 0, Y - 1, 640, 7); for (let x = 0; x < 640; x += 16) R(g, '#1a2440', x, Y + 8, 8, 52);
}));
export function arrow(g, x, y, d, s, c) { // an arrow s pixels from its middle to its tip
  const P = (a, b, w, h) => { const [X, Yy, W, H] = d === 'U' ? [a, b, w, h] : d === 'D' ? [-a - w, -b - h, w, h] : d === 'R' ? [-b - h, a, h, w] : [b, -a - w, h, w]; R(g, c, x + X, y + Yy, W, H); };
  for (let i = 0; i < s; i++) P(-i - 1, -s + i, i * 2 + 2, 1); P(-s * 0.38, 0, s * 0.76, s);
}
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); const q = run.q, t = q ? run.t - q.from : 0;
  R(g, '#0a0a14', 196, 14, 248, 206); R(g, '#f4f6fb', 198, 16, 244, 202); R(g, '#3a78e8', 198, 16, 244, 26); text(g, 'PROVE YOU ARE HUMAN', 320, 25, '#fff', 0.5, null);
  if (!q) big(g, 'LOADING...', 320, 112, 2, ['#8a9ac0', '#3a78e8']);
  else {
    const look = t < q.look, n = q.show.length, bad = q.kind !== 'go', ink = q.done ? '#b8bfd0' : bad ? '#e8342a' : '#1e2a48';
    if (q.beat) { if (look) { const i = Math.min(n - 1, Math.floor(t / q.beat)); if (t % q.beat > 0.07) arrow(g, 320, 118, q.show[i], 46, '#3a78e8'); text(g, 'WATCH...', 320, 54, '#3a78e8', 0.5, null); } else { text(g, q.done ? 'IT WAS:' : 'YOUR TURN!', 320, 54, '#1e2a48', 0.5, null); for (let i = 0; i < n; i++) { const x = 320 + (i - (n - 1) / 2) * 38; if (q.done) arrow(g, x, 118, q.show[i], 15, '#1e2a48'); else big(g, '?', x, 106, 3, ['#8ab4ff', '#3a78e8']); } } } else {
      if (q.kind === 'none') { disc(g, ink, 320, 112, 44); disc(g, '#f4f6fb', 320, 112, 34); for (let i = -28; i <= 28; i++) R(g, ink, 320 + i - 5, 112 + i, 10, 2); big(g, "DON'T SWIPE!", 320, 164, 2, ['#ff8a80', '#e8342a']); } else {
        arrow(g, 320, q.word ? 128 : 112, q.show[0], q.word ? 32 : 48, q.word ? '#c4cbdc' : ink); if (q.word) big(g, WORD[q.word], 320, 54, 4, ['#3a78e8', '#1e2a48']); if (q.kind === 'opposite') big(g, 'OPPOSITE!', 320, 168, 2, ['#ff8a80', '#e8342a']); }
    }
    const k = q.done ? 0 : look ? 1 : Math.max(0, 1 - (t - q.look) / q.open); R(g, '#d4d9e6', 210, 196, 220, 10); R(g, k > 0.5 ? '#38b860' : k > 0.25 ? '#f0a820' : '#e8342a', 210, 196, 220 * k, 10);
  }
  const pids = Object.keys(run.actors), w = Math.min(100, 620 / pids.length);
  pids.forEach((p, i) => {
    const a = run.actors[p], id = who(p), x = 320 + (i - (pids.length - 1) / 2) * w, d = a.alive ? 0 : run.t - a.diedAt + (run.over ? run.late || 0 : 0), dw = Math.min(54, w - 8);
    R(g, '#0a0e1c', x - dw / 2 - 1, Y - 3, dw + 2, 8); if (a.alive || d > 1.2) { R(g, '#e0b030', x - dw / 2, Y - 2, dw, 5); for (let k = 0; k < dw - 4; k += 10) R(g, '#1b1a28', x - dw / 2 + k, Y - 2, 5, 5); } else { R(g, '#000', x - dw / 2, Y - 2, dw, 6); R(g, '#e0b030', x - dw / 2, Y - 24, 4, 24); }
    if (!a.alive) { drawDeath(g, 'launched', id, x, Y, d); text(g, 'X', x, Y - 14, '#6a78a0', 0.5); tag(g, id, x, Y + 11); return; }
    const oops = q?.done && a.mark === 'no'; drawPerson(g, id, x, Y, oops ? 'scared' : q?.done && a.mark === 'yes' ? 'cheer' : a.did ? 'freeze' : 'stand', clock + i * 0.2); tag(g, id, x, Y + 11); chances(g, a, x, Y + 21);
    const by = Y - 76; if (q?.done && a.mark) { const ok = a.mark === 'yes'; disc(g, '#0a0a14', x, by, 9); disc(g, ok ? '#38b860' : '#e8342a', x, by, 7); if (ok) { R(g, '#fff', x - 3, by, 2, 3); R(g, '#fff', x - 1, by + 2, 2, 2); R(g, '#fff', x + 1, by - 1, 2, 3); R(g, '#fff', x + 3, by - 3, 1, 2); } else for (let k = -3; k <= 3; k++) { R(g, '#fff', x + k, by + k, 2, 1); R(g, '#fff', x + k, by - k, 2, 1); } } else if (a.did) { disc(g, '#0a0a14', x, by, 9); disc(g, '#fff', x, by, 7); for (const k of [-4, -1, 2]) R(g, '#1e2a48', x + k, by, 2, 2); } else if (q?.beat && a.got) text(g, `${a.got}`, x, by - 3, '#9fe8de', 0.5);
  });
}
