// Every tune, written as text. lead: one mark per eighth note, four bars a line: 0-9 a-e = steps up the scale, - = hold, . = rest.
// bass and drums: one mark per sixteenth, one bar. x root, o octave up, f fifth. chords: one scale step per bar.
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], HARM = [0, 2, 3, 5, 7, 8, 11];
export const SONGS = {
  // Poppy's living room: friendly, but something's off
  lobby: { bpm: 112, root: 57, scale: HARM, swing: 0.16, wave: 'square', chords: ['0 0 3 4', '5 3 4 4'], bass: 'x...o...x..fo...', kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', arp: '..x...x...x...x.', lead: ['0.2.4-2.0.2.4---5.4.3-1.4.3.1---', '7-5.4.2.3-5.3---4.4.5.4.6-4.1---'] },
  // on the run down the trail
  trail: { bpm: 132, root: 55, scale: MINOR, wave: 'square', chords: ['0 5 2 6', '3 0 5 4'], bass: 'x.xxo.x.x.xxo.f.', kick: 'x...x...x...x...', snare: '....x.......x..x', hat: '..x...x...x...x.', arp: 'x.x.x.x.x.x.x.x.', lead: ['4--24-7-5--35-7-6--46-9-8-6-4---', '7--57-a-9-7-4---5-7-9-7-8-6-4-1-'] },
  // don't move. don't breathe
  tiptoe: { bpm: 104, root: 52, scale: HARM, swing: 0.2, wave: 'triangle', chords: ['0 0 5 4', '3 3 0 4'], bass: 'x.......f.......', kick: 'x.........x.....', snare: '............x...', hat: '....x.......x...', arp: '....x.......x...', lead: ['7.4.2.4.7.4.2...9.7.5.7.8.6.4...', 'a.7.5.3.a.7.5...b.9.7.4.8.6.4.6.'] },
  // everything is going wrong at the factory
  hurry: { bpm: 152, root: 60, scale: MAJOR, wave: 'square', chords: ['0 0 3 4', '5 1 4 4'], bass: 'x...f...x...f...', kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.', arp: '..x...x...x...x.', lead: ['4.4.2.4.7-4.2.0.5.5.3.5.8-6.4---', '9.9.7.5.8.8.5.3.4.5.6.4.8-6.4-6-'] },
  // the lights are out
  dark: { bpm: 76, root: 45, scale: HARM, wave: 'sine', chords: ['0 0 5 5', '3 3 4 4'], bass: 'x...............', kick: 'x..x............', snare: '................', hat: '........x.......', arp: '........x.......', lead: ['7---....8-7-....9---7---....5---', 'a---....9-8-....8---6---4---....'] },
  // gloves on
  fight: { bpm: 144, root: 52, scale: MINOR, wave: 'sawtooth', chords: ['0 0 5 6', '3 5 6 4'], bass: 'xxxoxxxoxxxoxxfo', kick: 'x..x..x.x..x..x.', snare: '....x.......x.x.', hat: 'x.x.x.x.x.x.x.x.', arp: 'x..x..x.x..x..x.', lead: ['7-7.9.a-9-7.4---9-9.a.b-a-9.8---', 'a-a.9.7-9-9.7.5-8-9.a.8-b---8---'] },
  // pedal down
  race: { bpm: 164, root: 57, scale: MINOR, wave: 'sawtooth', chords: ['0 6 5 6', '0 2 5 4'], bass: 'x.xxx.xxx.xxx.xo', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..xx..xx..xx..xx', arp: 'x.xx.x.xx.xx.x.x', lead: ['7---4-7-8---6-4-9---7-5-8-9-a---', 'b---9-7-9---b-9-c---9-7-8---6-4-'] },
  // shhh, Grandpa Bot
  lullaby: { bpm: 84, root: 60, scale: MAJOR, swing: 0.12, wave: 'sine', chords: ['0 3 0 4', '5 3 4 0'], bass: 'x.......f.......', kick: '................', snare: '................', hat: '................', arp: 'x.x.x.x.x.x.x.x.', lead: ['4-4-7---5-5-7---4-4-7-9-8---6---', '9-9-7---a-9-7---8-7-6-5-4---7---'] },
  // you have thirty seconds
  quiz: { bpm: 120, root: 57, scale: MINOR, wave: 'triangle', chords: ['0 0 3 3', '5 5 4 4'], bass: 'x.......x.....f.', kick: 'x.......x.......', snare: '................', hat: 'x...x...x...x...', arp: '..x.x...x.x...x.', lead: ['4...7...4.5.4...5...7...5.7.5...', '7...9...7.9.a...8...6...8.6.4...'] },
  // the basement, but make it a cruise
  cruise: { bpm: 116, root: 60, scale: MAJOR, swing: 0.08, wave: 'triangle', chords: ['0 3 4 0', '5 1 4 4'], bass: 'x..x..f.x..x..f.', kick: 'x.......x.......', snare: '...x..x....x..x.', hat: 'x.x.x.x.x.x.x.x.', arp: '...x..x....x..x.', lead: ['7.7.9-7.5.5.7-5.4.6.8-6.7---....', '9.9.b-9.8.8.a-8.6.8.b-8.6-4-6---'] },
  // the bunker door shuts. You're inside
  win: { bpm: 138, root: 60, scale: MAJOR, wave: 'square', chords: ['0 4 5 3', '0 3 4 4'], bass: 'x.x.o.x.x.x.o.x.', kick: 'x...x...x...x...', snare: '....x.......x.xx', hat: '..x...x...x...x.', arp: 'x.x.x.x.x.x.x.x.', lead: ['7-7.7-9-8-6.8---9-7.9-b-a-9-7---', 'b--9b-e-c--ac---b-a-9-8-8-9-b---'] },
};
export const TRAP_SONG = { smile: 'tiptoe', trash: 'hurry', delivery: 'hurry', vacuum: 'race', human: 'quiz', drones: 'fight', potato: 'hurry', lights: 'dark', raft: 'cruise', nap: 'lullaby', bombs: 'tiptoe', letters: 'quiz', mask: 'fight', cliff: 'race' };
export const BARS = 16, STEPS = BARS * 16; // verse, verse an octave fuller, chorus, verse
// What plays now? null is silence. Smile! is musical statues: it stops dead whenever moving would get you zapped.
export function pick(n, title) {
  if (title) return null; const ph = n.phase;
  if (ph === 'ending') return { song: 'win' }; if (ph === 'mashoff' || ph === 'sprint') return { song: 'race' }; if (ph === 'sabotage' || ph === 'sabshow') return { song: 'tiptoe' };
  if (['teach', 'count', 'play'].includes(ph) && n.trap) { const r = ph === 'play' ? n.run : null, end = r && !r.over && (r.left !== undefined ? r.left < 10 : r.living().length === 2 && Object.keys(r.actors).length > 2); return { song: TRAP_SONG[n.trap.id], low: ph !== 'play', fast: !!end, stop: !!r && ((n.trap.id === 'smile' && r.eye.s === 'watch') || r.state === 'asleep') }; }
  return ph === 'lobby' || ph === 'intro' ? { song: 'lobby', low: ph === 'intro' } : ph === 'after' ? null : { song: 'trail' };
}
const val = (c) => parseInt(c, 16), hz = (m) => 440 * 2 ** ((m - 69) / 12);
// the notes that start on one sixteenth: [{ v: voice, f: pitch, len: in sixteenths }]
export function notesAt(name, step) {
  const s = SONGS[name], i = step % STEPS, bar = Math.floor(i / 16), k = i % 16, part = Math.floor(bar / 4), B = part === 2 ? 1 : 0, out = [], at = (d) => s.root + 12 * Math.floor(d / 7) + s.scale[((d % 7) + 7) % 7], ch = Number(s.chords[B].split(' ')[bar % 4]);
  const b = s.bass[k]; if (b !== '.') out.push({ v: 'bass', f: hz(at(ch + (b === 'f' ? 4 : 0)) - 24 + (b === 'o' ? 12 : 0)), len: 1.7 });
  if (s.kick[k] === 'x') out.push({ v: 'kick' }); if (s.snare[k] === 'x') out.push({ v: 'snare' }); if (s.hat[k] === 'x') out.push({ v: 'hat' });
  if (s.arp[k] === 'x') out.push({ v: 'arp', f: hz(at(ch + [0, 2, 4, 2][Math.floor(k / 2) % 4])), len: 1.4 });
  if (k % 2 === 0) { const L = s.lead[B], j = (bar % 4) * 8 + k / 2, c = L[j]; if (c !== '.' && c !== '-') { let len = 1; while (L[j + len] === '-') len++; out.push({ v: 'lead', f: hz(at(val(c))), len: len * 2 - 0.3 }); if (part === 1) out.push({ v: 'echo', f: hz(at(val(c)) + 12), len: len * 2 - 0.3 }); } }
  return out;
}
