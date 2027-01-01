// The band. Plays the songs in core/songs.js with the browser's own synth, a fraction of a second ahead.
import { SONGS, notesAt } from '../core/songs.js';
import { audio } from './sfx.js';
// evens out how loud the tunes are next to each other (measured, see dev/songs.mjs)
export const LEVEL = { lobby: 0.78, trail: 0.57, tiptoe: 0.90, hurry: 0.88, dark: 0.70, fight: 0.48, race: 0.50, lullaby: 0.60, quiz: 0.95, cruise: 0.70, win: 0.78 };
let hiss = null; const noise = (ac) => { if (hiss?.sampleRate === ac.sampleRate) return hiss; hiss = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate); const c = hiss.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; return hiss; };
export function note(ac, to, n, t, six, wave) {
  const g = ac.createGain(); g.connect(to);
  if (n.v === 'snare' || n.v === 'hat') { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), d = n.v === 'hat' ? 0.035 : 0.12; s.buffer = noise(ac); q.type = 'highpass'; q.frequency.value = n.v === 'hat' ? 7000 : 1600; g.gain.setValueAtTime(n.v === 'hat' ? 0.05 : 0.13, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(q).connect(g); s.start(t); s.stop(t + d + 0.01); return; }
  const o = ac.createOscillator(); if (n.v === 'kick') { o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g); o.start(t); o.stop(t + 0.17); return; }
  const V = { bass: ['triangle', 0.24], arp: ['square', 0.028], lead: [wave, { square: 0.055, sawtooth: 0.05, triangle: 0.13, sine: 0.15 }[wave]], echo: ['triangle', 0.035] }[n.v], d = Math.max(0.06, n.len * six); o.type = V[0]; o.frequency.value = n.f;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(V[1], t + 0.008); g.gain.setValueAtTime(V[1], t + Math.max(0.01, d * 0.5)); g.gain.linearRampToValueAtTime(0.0001, t + d); if (n.v === 'lead' && n.len > 5) { const l = ac.createOscillator(), k = ac.createGain(); l.frequency.value = 5.5; k.gain.value = n.f * 0.006; l.connect(k).connect(o.frequency); l.start(t + 0.18); l.stop(t + d); } o.connect(g); o.start(t); o.stop(t + d + 0.01);
}
let off = false, bus = null, song = null, step = 0, next = 0, fade = null; try { off = localStorage.getItem('ts-music') === 'off'; } catch { /* private mode */ }
export const isOff = () => off; export const toggle = () => { off = !off; try { localStorage.setItem('ts-music', off ? 'off' : 'on'); } catch { /* fine */ } return off; };
const ease = (g, v, t, s) => { g.cancelScheduledValues(t); g.setTargetAtTime(v, t, s); };
// call every frame with songs.pick()'s answer and whether Poppy is talking
export function play(want, talking) {
  const a = audio(); if (!a || a.ac.state !== 'running') return; const { ac, out } = a, t = ac.currentTime, name = off ? null : want?.song || null;
  if (name !== song) { if (bus) { const old = bus; ease(old.gain, 0, t, 0.09); setTimeout(() => old.disconnect(), 700); } bus = null; song = name; step = 0; next = t + 0.12; fade = null; if (name) { bus = ac.createGain(); bus.gain.value = 0; bus.connect(out); window.__sang?.push(name); } }
  if (!song) return; const v = want.stop ? 0 : LEVEL[song] * (talking ? 0.32 : want.low ? 0.6 : 1); if (v !== fade) { fade = v; ease(bus.gain, v, t, want.stop ? 0.008 : talking ? 0.05 : 0.15); }
  if (want.stop) { next = t + 0.05; return; } if (next < t) next = t + 0.03; const S = SONGS[song], six = 15 / (S.bpm * (want.fast ? 1.14 : 1));
  while (next < t + 0.16) { for (const n of notesAt(song, step)) note(ac, bus, n, next + (S.swing && step % 4 === 2 ? S.swing * six * 2 : 0), six, S.wave); next += six; step++; }
}
