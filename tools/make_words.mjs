// Builds web/words.txt from the free SCOWL list (npm pack wordlist-english). Line 1: everyday words, for robots. Line 2: everything else that counts.
// Usage: node tools/make_words.mjs <unpacked package folder>
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2], get = (k, n) => JSON.parse(readFileSync(`${dir}/${k}-words-${n}.json`, 'utf8'));
// It's a family game. These don't count.
const NO = /fuck|shit|cunt|nigg|fagg|^fag|bitch|whor|slut|rape|rapi[ns]|^cock|^dick|pussy|^tit(s|ty|ties)?$|^ass$|^asses|asshol|bastard|porn|penis|vagin|^anal$|^anus|semen|sperm|orgas|erotic|sex|^damn|^hell$|^cum|dildo|^kike|^spic|^chink|^coon|^dyke|^homo|retard|^gook|^wetback|^jap$|^japs$|masturb|^boob|nazi|^turd|^piss|^crap|incest|molest|negro|^pimp|^hooker|^prostit|^wank|^bollock|^bugger|^slag$|^paki|^wog|^scrot|^testic|^clit|^nud[ei]|^breast/;
const ok = (w) => /^[a-pr-z]{3,10}$/.test(w) && !NO.test(w), easy = new Set(), rest = new Set();
for (const n of [10, 20, 35]) for (const k of ['english', 'american']) for (const w of get(k, n)) if (ok(w)) easy.add(w);
for (const n of [40, 50, 55, 60, 70]) for (const k of ['english', 'american']) for (const w of get(k, n)) if (ok(w) && !easy.has(w)) rest.add(w);
writeFileSync('web/words.txt', [...easy].sort().join(' ') + '\n' + [...rest].sort().join(' ') + '\n'); console.log(easy.size, rest.size);
