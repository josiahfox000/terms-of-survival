// The living room rug, with a vacuum the size of a hot tub.
import { R, disc, grad, line, text, big, art } from '../gfx.js';
import { drawPerson, drawDeath, tag, chances } from '../people.js';
import { AIR } from '../../core/traps/vacuum.js';
const CX = 320, CY = 204, RX = 218, RY = 94; let bg;
const room = () => (bg ||= art(640, 360, (g) => {
  grad(g, 0, 0, 640, 96, ['#2b3350', '#3c4668', '#4d587c']); for (let x = 12; x < 640; x += 24) R(g, '#465074', x, 0, 8, 90); R(g, '#1c2033', 0, 90, 640, 3); R(g, '#d8cdb4', 0, 84, 640, 7); R(g, '#b0a48a', 0, 90, 640, 1);
  R(g, '#14182a', 34, 18, 74, 52); R(g, '#7ac0e8', 38, 22, 66, 44); R(g, '#f09a48', 38, 50, 66, 16); R(g, '#14182a', 69, 22, 3, 44); R(g, '#14182a', 528, 28, 84, 58); R(g, '#6a3c34', 530, 30, 80, 56); R(g, '#8a5044', 530, 30, 80, 12); R(g, '#8a5044', 530, 62, 80, 8);
  grad(g, 0, 93, 640, 267, ['#8a6444', '#7a5638', '#684830']); for (let y = 93; y < 360; y += 16) { R(g, '#5a3e28', 0, y, 640, 1); for (let x = (y * 7) % 90; x < 640; x += 90) R(g, '#5a3e28', x, y, 1, 16); }
  disc(g, '#3a1c2c', CX, CY + 2, 292, 132); disc(g, '#8a3448', CX, CY, 290, 130); disc(g, '#e0b878', CX, CY, 276, 122); disc(g, '#6a2840', CX, CY, 271, 119); disc(g, '#7c3048', CX, CY, 170, 72);
}));
export function draw(g, run, who, clock) {
  g.drawImage(room(), 0, 0); const on = run.t >= run.off, c = !on ? '#5a6478' : run.high ? '#ff4b3e' : '#5ae0ff', lift = run.high ? 40 : 9;
  for (let k = 0; k < run.arms; k++) {
    const a = run.arm + k * Math.PI, ex = CX + Math.cos(a) * (RX + 34), ey = CY + Math.sin(a) * (RY + 15);
    g.globalAlpha = 0.3; line(g, '#000', CX, CY + 4, ex, ey, 7); g.globalAlpha = 1;
    if (on) for (let j = 1; j < 5; j++) { const b = a - run.dir * j * 0.07; g.globalAlpha = 0.22 - j * 0.04; line(g, c, CX, CY - lift, CX + Math.cos(b) * (RX + 34), CY + Math.sin(b) * (RY + 15) - lift, 6); g.globalAlpha = 1; }
    line(g, '#12101a', CX, CY - lift, ex, ey - lift, 9); line(g, c, CX, CY - lift, ex, ey - lift, 5); if (on) line(g, '#fff', CX, CY - lift - 1, ex, ey - lift - 1, 1); disc(g, '#12101a', ex, ey - lift, 7); disc(g, c, ex, ey - lift, 5);
  }
  disc(g, '#12101a', CX, CY + 6, 66, 31); disc(g, '#8a90a4', CX, CY + 5, 64, 29); disc(g, '#e6e8f1', CX, CY - 8, 64, 29); disc(g, '#c9ccd8', CX, CY - 8, 56, 24); disc(g, '#1b1a28', CX, CY - 9, 42, 18); const f = run.rung && Math.floor(clock * 5) % 2 ? '#ffd23f' : run.high ? '#ff4b3e' : '#62f0e0'; R(g, f, CX - 15, CY - 18, 6, 6); R(g, f, CX + 10, CY - 18, 6, 6); for (let i = -14; i <= 14; i++) R(g, f, CX + i, CY - 1 - (i * i) / 40, 1, 2);
  const P = Object.keys(run.actors).map((p) => ({ p, a: run.actors[p], x: CX + Math.cos(run.actors[p].a) * RX, y: CY + Math.sin(run.actors[p].a) * RY + 8 })).sort((a, b) => a.y - b.y);
  for (const { p, a, x, y } of P) {
    const id = who(p); if (!a.alive) { drawDeath(g, 'skeleton', id, x, y, run.t - a.diedAt + (run.over ? run.late || 0 : 0)); continue; }
    const k = (run.t - a.up) / AIR, up = k < 1 ? Math.sin(k * Math.PI) * 30 : 0, hurt = a.strikes && run.t < a.safe;
    g.globalAlpha = 0.3; disc(g, '#000', x, y, 13 - up / 5, 3); g.globalAlpha = hurt && Math.floor(clock * 6) % 2 ? 0.5 : 1; drawPerson(g, id, x, y - up, up ? 'jump' : hurt ? 'scared' : 'stand', clock + x, { shadow: false }); g.globalAlpha = 1;
    if (hurt) for (let i = 0; i < 5; i++) { const q = i * 1.3 + Math.floor(clock * 6); R(g, '#9df4ff', x + Math.cos(q) * 19, y - 32 + Math.sin(q) * 24, 2, 2); }
  }
  for (const { p, a, x, y } of P) { tag(g, who(p), x, y + 5); if (a.alive) chances(g, a, x, y + 15); }
  if (run.rung) big(g, 'BEEP! TURNING', CX, 24, 2, ['#fff', '#ffe9a0', '#ffd23f']); else if (run.twist === 'high') big(g, run.high ? 'STAY DOWN' : 'JUMP', CX, 24, 2, run.high ? ['#fff', '#ffb0a8', '#ff4b3e'] : ['#fff', '#bff4ff', '#5ae0ff']);
  if (run.arms > 1 && run.twist !== 'double' && run.t < 28) big(g, 'SECOND ARM!', CX, 48, 2);
}
