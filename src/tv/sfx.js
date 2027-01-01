// Little made-up noises, so the first version isn't silent. Real music and Poppy's voice come later.
let ac, out, muted = false;
export const unlock = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); if (!out) { out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); } };
export const audio = () => (ac ? { ac, out } : null);
export const mute = () => { muted = !muted; if (out) out.gain.value = muted ? 0 : 0.5; return muted; };
const tone = (f0, f1, d, type = 'square', v = 0.15, at = 0) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); };
const noise = (d, f = 800, v = 0.3, at = 0) => { if (!ac) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / c.length) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(out); s.start(ac.currentTime + at); };
const S = {
  blip: () => tone(660, 880, 0.08), join: () => [440, 660, 880].forEach((f, i) => tone(f, f, 0.1, 'square', 0.12, i * 0.07)), no: () => tone(220, 140, 0.15),
  count: () => tone(520, 520, 0.16), go: () => tone(1040, 1040, 0.4),
  watch: () => { tone(1200, 300, 0.25, 'sawtooth', 0.14); tone(180, 170, 0.5, 'sawtooth', 0.1); }, away: () => tone(500, 900, 0.14, 'triangle', 0.25), fake: () => tone(700, 420, 0.12, 'triangle', 0.2),
  ash: () => { tone(2400, 90, 0.3, 'sawtooth', 0.2); noise(0.7, 2400, 0.25, 0.2); }, pancake: () => { noise(0.4, 260, 0.9); tone(130, 30, 0.35, 'sine', 0.7); tone(300, 1400, 0.25, 'sine', 0.2, 0.2); },
  zap: () => { tone(1900, 200, 0.25, 'sawtooth', 0.18); tone(140, 90, 0.4, 'square', 0.14, 0.1); }, surge: () => { [0, 0.3, 0.6].forEach((a) => tone(980, 980, 0.16, 'square', 0.11, a)); noise(1.2, 300, 0.7, 1.2); }, quiet: () => tone(330, 190, 0.4, 'sawtooth', 0.18),
  safe: () => [660, 880, 1320].forEach((f, i) => tone(f, f, 0.12, 'square', 0.12, i * 0.08)), bonk: () => { noise(0.15, 900, 0.5); tone(500, 120, 0.2, 'square', 0.2); }, slide: () => tone(900, 200, 0.6, 'triangle', 0.25),
  turn: () => [0, 0.22, 0.44].forEach((a) => tone(1400, 1400, 0.11, 'square', 0.1, a)), bump: () => tone(260, 120, 0.1, 'square', 0.13), grow: () => tone(160, 900, 0.5, 'sawtooth', 0.14), swap: () => { tone(500, 1000, 0.12, 'square', 0.1); tone(1000, 500, 0.12, 'square', 0.1, 0.12); },
  hop: () => tone(420, 640, 0.07, 'triangle', 0.16), ask: () => tone(880, 1180, 0.09, 'triangle', 0.25), mark: () => tone(600, 600, 0.05, 'square', 0.07), shoot: () => tone(900, 300, 0.09, 'triangle', 0.14), pop: () => { noise(0.18, 1800, 0.35); tone(800, 1500, 0.1, 'square', 0.08); }, gust: () => noise(0.9, 500, 0.3),
  boxed: () => { noise(0.18, 500, 0.7); tone(700, 300, 0.3, 'sawtooth', 0.1, 0.2); noise(0.2, 300, 0.8, 0.5); }, skeleton: () => { for (let i = 0; i < 5; i++) tone(1800 - i * 200, 200, 0.07, 'sawtooth', 0.15, i * 0.07); [0, 0.08, 0.15, 0.25].forEach((a) => tone(700 + a * 900, 600, 0.04, 'square', 0.12, 0.85 + a)); },
  launched: () => { tone(200, 2600, 0.9, 'sine', 0.3); noise(0.2, 600, 0.6); tone(2400, 2400, 0.1, 'sine', 0.15, 1.2); }, droned: () => { tone(300, 1100, 1.2, 'sawtooth', 0.1); tone(310, 1130, 1.2, 'square', 0.05); },
  talk: () => tone(780 + Math.random() * 300, 900, 0.05, 'sine', 0.1), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'square', 0.14, i * 0.14)), step: () => tone(300, 380, 0.06, 'square', 0.08),
};
export const sfx = (k) => S[k]?.();
