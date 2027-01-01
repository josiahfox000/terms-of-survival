// A picture of every rules screen. Usage: node dev/rules.mjs <outdir>
import { stage } from '../tests/e2e/helpers.js'; import { TRAPS } from '../src/core/traps/index.js';
const s = await stage(), p = await s.page('tv', { width: 640, height: 360 }, '?bots=6'); await p.waitForFunction(() => window.__ts); await p.waitForTimeout(700);
for (const t of TRAPS) for (const k of [0, 1, 2]) { await p.evaluate(([a, b]) => { const n = window.__ts.n, T = window.__traps.find((x) => x.id === a); Object.assign(n, { phase: 'teach', trap: T, twist: T.twists[b], round: 1, until: Date.now() + 9000, since: Date.now() }); }, [t.id, k]); await p.waitForTimeout(80); await p.screenshot({ path: `${process.argv[2]}/rules-${t.id}-${k}.png` }); }
console.log(s.errs); await s.close();
