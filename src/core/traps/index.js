// Every trap in the game. To add one: write it in the same shape, and draw it in src/tv/traps.
import smile from './smile.js';
import trash from './trash.js';
import delivery from './delivery.js';
import vacuum from './vacuum.js';
import human from './human.js';
import drones from './drones.js';
import potato from './potato.js';
import lights from './lights.js';
import raft from './raft.js';
import nap from './nap.js';
import bombs from './bombs.js';
import letters from './letters.js';
import mask from './mask.js';
import cliff from './cliff.js';
export const TRAPS = [smile, trash, delivery, vacuum, human, drones, potato, lights, raft, nap, bombs, letters, mask, cliff];
export const trapById = Object.fromEntries(TRAPS.map((t) => [t.id, t]));
