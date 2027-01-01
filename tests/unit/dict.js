import { readFileSync } from 'node:fs';
import { loadWords } from '../../src/core/words.js';
loadWords(readFileSync(new URL('../../web/words.txt', import.meta.url), 'utf8'));
