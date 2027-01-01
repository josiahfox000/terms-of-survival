// The word list, the letter boards, and who can spell what. The TV loads the list; phones never need it.
let all = new Set(), easy = new Set(), starts = new Set();
export const SIDE = 5;
export function loadWords(text) {
  const [a, b = ''] = text.trim().toUpperCase().split('\n').map((l) => l.split(' ')); easy = new Set(a); all = new Set([...a, ...b]); starts = new Set();
  for (const w of easy) for (let i = 1; i <= w.length; i++) starts.add(w.slice(0, i));
}
export const ready = () => all.size > 1000;
export const isWord = (w) => all.has(w);
export const touching = (a, b) => a !== b && Math.abs((a % SIDE) - (b % SIDE)) <= 1 && Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE)) <= 1;
// the word a finger traced, or null if it jumped, doubled back or left the board
export function trace(board, path) {
  if (!Array.isArray(path) || path.length > SIDE * SIDE || new Set(path).size !== path.length || path.some((i) => !Number.isInteger(i) || !board[i])) return null;
  for (let i = 1; i < path.length; i++) if (!touching(path[i - 1], path[i])) return null; return path.map((i) => board[i]).join('');
}
// every everyday word on a board, with one way to trace it
export function solve(board) {
  const found = new Map(), go = (path, w) => { if (!starts.has(w)) return; if (w.length > 2 && easy.has(w) && !found.has(w)) found.set(w, [...path]); for (let j = 0; j < board.length; j++) if (touching(path.at(-1), j) && !path.includes(j)) { path.push(j); go(path, w + board[j]); path.pop(); } };
  for (let i = 0; i < board.length; i++) go([i], board[i]); return found;
}
const BAG = 'EEEEEEEEEEEAAAAAAAAIIIIIIIOOOOOOUUURRRRRRRTTTTTTTNNNNNNNSSSSSSSLLLLLDDDDGGGCCCPPPMMMBBHHHFFYYWWKVXJZ';
// Random letters, until there's a good handful of words and at least one worth fighting over.
export function makeBoard(rng) {
  let best = null; for (let k = 0; k < 60; k++) { const board = Array.from({ length: SIDE * SIDE }, () => BAG[Math.floor(rng() * BAG.length)]), words = solve(board), top = Math.max(0, ...[...words.keys()].map((w) => w.length)), v = words.size + top * 30; if (!best || v > best.v) best = { board, words, v }; if (words.size >= 90 && top >= 7) break; }
  return best;
}
