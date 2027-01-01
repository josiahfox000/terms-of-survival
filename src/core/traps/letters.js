// Last Words. A board of connected letters. Trace a word on your phone. Longest word when the bell rings wins; if it's even, whoever found it first.
import { baseRun } from './base.js';
import { ready, isWord, trace, makeBoard } from '../words.js';
export const TIME = 30, SHOW = 6;
export default {
  id: 'letters', name: 'LAST WORDS', verb: 'SPELL IT', control: 'letters', death: 'flunked', ready,
  twists: [
    { id: 'plain', name: 'SPELLING TEST', tip: 'DRAG ACROSS TOUCHING LETTERS. LONGEST WORD WINS.' },
    { id: 'gold', name: 'EXTRA CREDIT', tip: 'USE THE GOLD LETTER AND YOUR WORD COUNTS AS 2 LONGER.' },
    { id: 'swap', name: 'POP QUIZ', tip: 'THE BOARD CHANGES HALFWAY. YOUR BEST WORD STAYS.' },
  ],
  create({ pids, rng, twist = 'plain' }) {
    const run = baseRun(pids, 'flunked', () => ({ best: null, tell: { best: '', n: 0, tries: 0, say: '' } })); let B = makeBoard(rng);
    Object.assign(run, { twist, board: B.board, words: B.words, gold: -1, left: TIME, state: 'go', swapped: false, order: [] }); const gild = () => { const W = [...run.words.entries()].filter(([w]) => w.length > 3); run.gold = W.length ? W[Math.floor(rng() * W.length)][1][1] : 12; }; if (twist === 'gold') gild();
    run.step = (dt, inputs) => {
      run.t += dt; run.left = Math.max(0, TIME - run.t);
      if (run.state === 'go') {
        for (const p of pids) {
          const path = inputs[p]?.word; if (!path) continue; const a = run.actors[p], w = trace(run.board, path), gold = path.includes?.(run.gold), n = (w?.length || 0) + (gold ? 2 : 0), T = { ...a.tell, tries: a.tell.tries + 1 };
          if (!w || w.length < 3) T.say = 'TOO SHORT'; else if (!isWord(w)) T.say = `${w}? NOT A WORD`; else if (a.best && n <= a.best.n) T.say = `${w}. YOURS IS LONGER`; else { a.best = { w, n, gold, at: run.t, path, board: run.board }; Object.assign(T, { best: w, n, say: gold ? 'GOLD! +2' : 'NEW BEST!' }); run.emit('found', { pid: p }); } a.tell = T;
        }
        if (twist === 'swap' && !run.swapped && run.t > TIME / 2) { run.swapped = true; B = makeBoard(rng); run.board = B.board; run.words = B.words; run.emit('swapped'); }
        if (run.t > TIME - 5 && Math.ceil(run.left) !== run.beep) { run.beep = Math.ceil(run.left); run.emit('tick'); }
        if (run.t >= TIME) { run.state = 'show'; run.order = run.ranking().flat(); run.emit('bell'); }
      } else if (run.t >= TIME + SHOW) { const top = run.ranking()[0]; for (const p of top) run.actors[p].done = run.t; for (const p of pids) run.kill(p); run.over = true; }
    };
    run.ranking = () => { const has = pids.filter((p) => run.actors[p].best).sort((a, b) => run.actors[b].best.n - run.actors[a].best.n || run.actors[a].best.at - run.actors[b].best.at), none = pids.filter((p) => !run.actors[p].best); return [...has.map((p) => [p]), ...(none.length ? [none] : [])]; };
    return run;
  },
  bot(run, pid, rng) {
    const b = (run.bots[pid] ??= { next: 3 + rng() * 6, aim: 3 }); if (run.state !== 'go' || run.t < b.next) return {}; b.next = run.t + 4 + rng() * 8;
    const max = Math.min(7, b.aim + 1 + Math.floor(rng() * 1.6)), W = [...run.words.entries()].filter(([w]) => w.length >= b.aim && w.length <= max); if (!W.length) return {}; const [w, path] = W[Math.floor(rng() * W.length)]; b.aim = Math.min(6, w.length); return { word: path };
  },
};
