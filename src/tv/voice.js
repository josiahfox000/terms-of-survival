// Plays Poppy's recorded lines. If a file won't load, the caption still shows and the game goes on.
import { audio, sfx } from './sfx.js';
const got = new Map(); let now = null;
const load = (file) => { const old = got.get(file); if (old) { got.delete(file); got.set(file, old); } else while (got.size > 160) got.delete(got.keys().next().value); if (!got.has(file)) got.set(file, fetch(`voice/${file}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => audio().ac.decodeAudioData(b)).catch(() => { got.delete(file); return null; })); return got.get(file); };
export const preload = (files) => { if (audio()) for (const f of files) load(f); };
export const hush = () => { const s = now; now = null; try { s?.src?.stop(); } catch { /* already over */ } };
// Resolves with how many seconds the line lasts, once it starts. 0 if there is no sound.
export async function play(file) {
  hush(); const me = (now = {}), a = audio(); if (!a) return 0;
  const b = await load(file); if (!b || now !== me) return 0;
  me.src = a.ac.createBufferSource(); me.src.buffer = b; const g = a.ac.createGain(); g.gain.value = 1.9; me.src.connect(g).connect(a.out); me.src.start();
  me.end = a.ac.currentTime + b.duration; window.__said?.push(file); return b.duration;
}
export const talking = () => !!now?.end && audio().ac.currentTime < now.end;
