// Incoming! Bombs go up in the background in a pattern. Seconds later they land up front in the same spots. Remember the gaps. One hit and it's bye bye.
import { baseRun } from './base.js';
export const LANES = 10, W = 100 / LANES, WALK = 62, RISE = 1.5, FALL = 0.75, BOOM = 0.7, FORGIVE = 1;
const clamp = (v, k = 1) => Math.max(-k, Math.min(k, v));
export const mid = (lane) => (lane + 0.5) * W;
export default {
  id: 'bombs', name: 'INCOMING!', verb: 'TILT TO WALK', control: 'tilt', death: 'bombed',
  twists: [
    { id: 'plain', name: 'FIREWORKS SHOW', tip: 'YOUR FEET ARE STUCK UNTIL THEY ALL GO UP. SOON THERE ARE MORE PATTERNS.' },
    { id: 'double', name: 'DOUBLE FEATURE', tip: 'TWO PATTERNS GO UP. THEY LAND IN THE SAME ORDER.' },
    { id: 'mirror', name: 'MIRROR IMAGE', tip: 'THEY LAND FLIPPED! LEFT IS RIGHT AND RIGHT IS LEFT.' },
    { id: 'ripple', name: 'ONE AT A TIME', tip: 'THEY GO UP ONE BY ONE, IN A RANDOM ORDER. KEEP TRACK.' },
  ],
  create({ pids, rng, twist = 'plain' }) {
    const run = baseRun(pids, 'bombed', (p, i) => ({ x: 0, tilt: 0 })); pids.forEach((p, i) => { run.actors[p].x = 100 * (i + 0.5) / pids.length; });
    Object.assign(run, { twist, wave: 0, shows: [], drops: [], state: 'rest', next: 1 });
    let queue = [];
    const pattern = () => { const gaps = Math.max(1, Math.min(4, 5 - Math.ceil(run.wave / 2))), L = Array.from({ length: LANES }, (_, i) => i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } const open = L.slice(0, gaps); return Array.from({ length: LANES }, (_, i) => i).filter((i) => !open.includes(i)); };
    run.wait = () => Math.max(1.5, 2.8 - run.wave * 0.13); // the "remember it" pause
    run.step = (dt, inputs) => {
      run.t += dt;
      for (const p of run.living()) { const a = run.actors[p]; a.tilt = run.state === 'show' ? 0 : clamp(inputs[p]?.tilt || 0); /* feet stuck while they go up, or nobody has to remember anything */ a.x = Math.max(1, Math.min(99, a.x + a.tilt * WALK * dt)); }
      if (run.t >= run.next) {
        if (run.state === 'rest') {
          run.wave++; run.shows = []; queue = []; let at = run.t; for (let k = 0; k < Math.min(3, (twist === 'double' ? 2 : 1) + Math.floor((run.wave - 1) / 2)); k++) {
            const up = pattern(), order = twist === 'ripple' ? [...up].sort(() => rng() - 0.5) : up, gap = twist === 'ripple' ? 0.2 : 0.03;
            run.shows.push({ n: k, bombs: order.map((lane, i) => ({ lane, at: at + i * gap })) }); queue.push(twist === 'mirror' ? up.map((l) => LANES - 1 - l) : up); at += RISE + order.length * gap;
          }
          run.state = 'show'; run.next = at; run.emit('launch');
        } else if (run.state === 'show') { run.state = 'wait'; run.next = run.t + run.wait(); }
        else if (run.state === 'wait') { run.drops = queue.shift(); run.state = 'fall'; run.from = run.t; run.next = run.t + FALL; run.emit('whistle'); }
        else if (run.state === 'fall') {
          run.state = 'boom'; run.from = run.t; run.next = run.t + BOOM; run.emit('blasts');
          for (const p of run.living()) if (run.drops.some((l) => Math.abs(run.actors[p].x - mid(l)) < W / 2 - FORGIVE)) run.kill(p);
        } else if (queue.length) { run.state = 'wait'; run.next = run.t + 1.3; } else { run.state = 'rest'; run.drops = []; run.next = run.t + 0.5; }
      }
      if (run.state !== 'boom' || run.t >= run.next - 0.1) run.settle();
    };
    // where it's safe, for robots and tests
    run.coming = () => (run.state === 'fall' ? run.drops : queue[0]);
    return run;
  },
  bot(run, pid, rng) {
    const a = run.actors[pid], b = (run.bots[pid] ??= { key: '', to: a.x, brain: 0.93 + rng() * 0.05 }), c = run.coming(), key = `${run.wave}.${c}`;
    if (c && run.state !== 'show' && run.state !== 'boom' && b.key !== key) { b.key = key; const gaps = Array.from({ length: LANES }, (_, i) => i).filter((i) => !c.includes(i)).sort((x, y) => Math.abs(mid(x) - a.x) - Math.abs(mid(y) - a.x)); const g = gaps[rng() < 0.6 ? 0 : Math.floor(rng() * gaps.length)]; b.to = mid(rng() < b.brain - run.wave * 0.035 ? g : Math.max(0, Math.min(LANES - 1, g + (rng() < 0.5 ? -1 : 1)))) + (rng() - 0.5) * 5; }
    return { tilt: clamp((b.to - a.x) / 6) };
  },
};
