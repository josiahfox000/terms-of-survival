// Draws everybody side by side. Usage: node dev/lineup.mjs out.png [pose]
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { FAMILY } from '../src/core/family.js';
import { renderPerson } from '../src/tv/sprite.js';
const [out, pose = 'stand'] = process.argv.slice(2), Z = 7, CW = 58, CH = 78, cols = 4, W = cols * CW * Z, H = 2 * CH * Z + 90;
const px = Buffer.alloc(W * H * 4);
for (let i = 0; i < W * H; i++) px.set([104, 116, 128, 255], i * 4);
const blit = (s, x0, y0, z) => { for (let y = 0; y < s.h * z; y++) for (let x = 0; x < s.w * z; x++) { const k = (((y / z) | 0) * s.w + ((x / z) | 0)) * 4, X = x0 + x, Y = y0 + y; if (s.data[k + 3] && X >= 0 && Y >= 0 && X < W && Y < H) px.set(s.data.subarray(k, k + 4), (Y * W + X) * 4); } };
FAMILY.forEach((f, i) => { const s = renderPerson(f.id, pose); blit(s, (((i % cols) + 0.5) * CW - s.ox) * Z, (((i / cols) | 0) * CH + CH - 5 - s.oy) * Z, Z); blit(s, 60 + i * 200, H - 88, 1); });
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([n, b, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih.set([8, 6, 0, 0, 0], 8);
const raw = Buffer.concat(Array.from({ length: H }, (_, y) => Buffer.concat([Buffer.from([0]), px.subarray(y * W * 4, (y + 1) * W * 4)])));
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
