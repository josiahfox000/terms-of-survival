// Robots play; this takes pictures. Usage: node dev/shots.mjs <outdir> <bots> <trap> [seconds into the trap...]
import { stage } from '../tests/e2e/helpers.js';
const [dir, bots = '8', trap = 'smile', ...secs] = process.argv.slice(2), s = await stage();
const p = await s.page('tv', { width: 1280, height: 720 }, `?bots=${bots}&trap=${trap.replace('-', '&twist=')}`);
await p.waitForFunction(() => window.__ts); const skip = () => p.keyboard.press(' ');
await p.waitForTimeout(600); await skip(); await p.waitForTimeout(700); await p.screenshot({ path: `${dir}/${trap}${bots}-teach.png` }); await skip();
await p.waitForFunction(() => window.__ts.n.phase === 'play', null, { timeout: 9000 });
for (const k of secs) { await p.waitForFunction((t) => window.__ts.n.run.t >= t && (!window.__ts.n.run.beat?.from || window.__ts.n.run.on()) || window.__ts.n.phase !== 'play', Number(k), { timeout: 60000 }); await p.screenshot({ path: `${dir}/${trap}${bots}-${k}.png` }); }
console.log(trap, bots, s.errs); await s.close();
