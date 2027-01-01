// Every trap in the game. To add one: write it in the same shape, and draw it in src/tv/traps.
import smile from './smile.js';
import trash from './trash.js';
export const TRAPS = [smile, trash];
export const trapById = Object.fromEntries(TRAPS.map((t) => [t.id, t]));
