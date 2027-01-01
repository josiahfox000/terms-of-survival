// Every trap in the game. To add one: write it in the same shape, and draw it in src/tv/traps.
import smile from './smile.js';
import trash from './trash.js';
import delivery from './delivery.js';
import vacuum from './vacuum.js';
import human from './human.js';
import drones from './drones.js';
export const TRAPS = [smile, trash, delivery, vacuum, human, drones];
export const trapById = Object.fromEntries(TRAPS.map((t) => [t.id, t]));
