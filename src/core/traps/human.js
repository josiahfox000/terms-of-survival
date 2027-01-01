// Prove You're Human. Swipe where the captcha says, before time runs out. Two misses and the trapdoor has you.
import { baseRun } from './base.js';
export const SLOW = 2, QUICK = 0.6, TRICKS = 5;
const DIRS = ['U', 'R', 'D', 'L'], flip = (d) => DIRS[(DIRS.indexOf(d) + 2) % 4];
export default {
  id: 'human', name: "PROVE YOU'RE HUMAN", verb: 'SWIPE IT', control: 'swipe', death: 'launched',
  twists: [
    { id: 'plain', name: 'ROUTINE CHECK', tip: 'SWIPE THE WAY THE ARROW POINTS. TRICKS COME LATER.' },
    { id: 'opposite', name: 'REVERSE PSYCHOLOGY', tip: 'RED ARROW: SWIPE THE OTHER WAY!' },
    { id: 'words', name: 'READ CAREFULLY', tip: 'DO WHAT THE WORD SAYS. THE ARROW IS LYING.' },
    { id: 'memory', name: 'MEMORY TEST', tip: 'WATCH THE ARROWS, THEN SWIPE THEM IN ORDER.' },
  ],
  create({ pids, rng, lag = 0, twist = 'plain' }) {
    const run = baseRun(pids, 'launched', () => ({ strikes: 0, got: 0, did: null, mark: '' }));
    Object.assign(run, { twist, round: 0, q: null, next: 1.5 });
    run.window = (r) => Math.max(QUICK, SLOW * 0.95 ** r);
    const any = () => DIRS[Math.floor(rng() * 4)];
    run.ask = () => {
      const r = run.round++, d = any(), q = { kind: 'go', show: [d], need: [d], word: null, look: 0, from: run.t, done: false };
      if (twist === 'memory') { const n = Math.min(6, 2 + Math.floor(r / 2)), beat = Math.max(0.36, 0.62 - r * 0.02); q.show = Array.from({ length: n }, any); q.need = q.show; q.beat = beat; q.look = n * beat + 0.15; q.open = Math.max(0.9, n * Math.max(0.38, 0.85 - r * 0.035)); } else {
        q.open = run.window(r);
        if (twist === 'words') { const o = [d, flip(d), ...DIRS].filter((x) => x !== d); q.word = d; q.show = [r < 2 ? d : o[Math.floor(rng() * o.length)]]; q.open *= 1.12; } else if (twist === 'opposite' ? rng() < 0.55 : r >= TRICKS && rng() < 0.25) { q.kind = 'opposite'; q.need = [flip(d)]; } else if (r >= TRICKS && rng() < 0.2) { q.kind = 'none'; q.need = []; q.open = Math.min(q.open, 1.1); }
      }
      q.until = run.t + q.look + q.open; run.q = q; run.next = Infinity;
      for (const p of pids) Object.assign(run.actors[p], { got: 0, did: null, mark: '' });
      run.emit('ask', { kind: q.kind });
    };
    run.step = (dt, inputs) => {
      run.t += dt;
      if (run.t >= run.next) run.ask();
      const q = run.q;
      if (q && !q.done) {
        if (run.t >= q.from + q.look) for (const p of pids) {
          const a = run.actors[p], s = inputs[p]?.swipe; if (!a.alive || !s || a.did) continue;
          if (s === q.need[a.got]) { if (++a.got === q.need.length) a.did = 'yes'; } else a.did = 'no';
        }
        // the TV may be showing this late, so the door waits for it
        if (run.t >= q.until + lag || run.living().every((p) => run.actors[p].did)) {
          q.done = run.t; run.next = run.t + Math.max(0.75, 1.15 - run.round * 0.02) + lag;
          for (const p of run.living()) { const a = run.actors[p], ok = a.did === 'yes' || (!q.need.length && !a.did); a.mark = ok ? 'yes' : 'no'; if (ok) continue; if (a.strikes++) run.kill(p); else run.emit('zap', { pid: p }); }
          run.emit('mark');
        }
      }
      run.settle();
    };
    return run;
  },
  bot(run, pid, rng) {
    const q = run.q, a = run.actors[pid], b = (run.bots[pid] ??= { q: null, slow: rng() * 0.05 }); if (!q || q.done) return {};
    if (b.q !== q) { b.q = q; b.at = q.from + q.look + 0.34 + b.slow + rng() * 0.2 + (rng() < 0.12 ? 0.25 : 0) + (q.kind === 'go' && !q.word ? 0 : 0.08); b.wrong = rng() < 0.035 + run.round * 0.0035 + (q.show.length - 1) * 0.04; }
    if (run.t < b.at || a.did) return {};
    b.at = run.t + 0.2 + rng() * 0.12; const right = q.need[a.got];
    if (!right) return b.wrong ? { swipe: q.show[0] } : {};
    return { swipe: b.wrong && a.got === q.need.length - 1 ? flip(right) : right };
  },
};
