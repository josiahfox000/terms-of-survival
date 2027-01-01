// The TV: runs the night, draws it, and talks to the phones.
import QRCode from 'qrcode';
import { openHost } from '../net/index.js';
import { createPads } from '../net/input.js';
import { createNight } from '../core/night.js';
import { TRAIL } from '../core/trail.js';
import { TRAPS } from '../core/traps/index.js';
import { createTalker, LINES, lineAt, clips } from '../core/lines.js';
import { loadWords } from '../core/words.js';
import { LIMIT } from '../core/traps/base.js';
import * as voice from './voice.js';
import * as music from './music.js';
import { pick } from '../core/songs.js';
import { DRAW } from './traps/index.js';
import { caption, warm } from './people.js';
import { text, R } from './gfx.js';
import * as S from './screens.js';
import { sfx, unlock, mute } from './sfx.js';
const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), g = $('game').getContext('2d');
g.imageSmoothingEnabled = false;
const only = TRAPS.some((t) => t.id === q.get('trap')) ? q.get('trap') : null, demo = Number(q.get('bots')) || 0;
// Solo: this page is the top half of one phone, and solo.html holds both halves. No room to join, and the clock stops when the phone is put away.
const solo = /^[A-Z]{4}$/.test(q.get('solo') || '') ? q.get('solo') : null; let skew = 0, lastReal = Date.now(); const clock = () => Date.now() - skew;
let lag = 0; if (!solo) try { lag = Number(localStorage.getItem('ts-lag')) || 0; } catch { /* private mode */ }
const pads = createPads(), n = createNight({ traps: TRAPS, lag: () => lag / 1000 }); n.only = only; n.onlyTwist = q.get('twist');
let mode = 'title', net = null, code = '', qr = null, note = '', t0 = performance.now() / 1000, say = createTalker(), line = null, lastCount = -1, L = null, shown = '', preview = null;
const who = (pid) => n.players.get(pid)?.who || gone[pid] || 'josiah', gone = {};
// One line at a time. `soft` lines (roasts) are dropped if she's mid-sentence; `after` lines wait their turn.
let queue = [], introAt = -1;
const sec = () => performance.now() / 1000;
const start = (l) => { const me = (line = { s: l.text, at: sec(), min: l.text.length / 42 + 2.2 }); me.busy = me.at + 1.2; voice.play(l.file).then((d) => { if (d) { me.busy = sec() + d + 0.15; me.min = Math.max(me.min, sec() - me.at + d + 0.7); } }); };
const speak = (kind, name, { soft, after } = {}) => { const busy = line && (sec() < line.busy || queue.length); if (soft && busy) return; const l = say(kind, name); if (!l) return; if (after && busy) queue.push(l); else { queue = []; start(l); } };
// the recordings tonight's people can need, and nobody else's
const mine = (re) => { const here = S.rows(n).map((p) => '-' + p.who); return clips().map((c) => c[0]).filter((f) => re.test(f) && (!/-\d+-/.test(f) || here.some((h) => f.endsWith(h)))); };
const quiet = () => { queue = []; line = null; voice.hush(); };
const newCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[(Math.random() * 24) | 0]).join('');
const room = (v) => { try { if (v === undefined) return sessionStorage.getItem('ts-room'); if (v) sessionStorage.setItem('ts-room', v); else sessionStorage.removeItem('ts-room'); } catch { return null; } };
async function open() {
  let c = solo || room() || newCode();
  for (let i = 0; i < 6; i++) {
    try { net = await openHost(c); code = c; break; } catch (e) { if (e.message !== 'room_taken') { note = 'NO INTERNET. TRYING AGAIN...'; console.warn(e.message); await new Promise((r) => setTimeout(r, 3000)); } else c = newCode(); }
  }
  if (!net) { note = 'CAN\'T CONNECT. CHECK THE WIFI AND RELOAD.'; return; }
  note = ''; if (solo) n.addBots(3); else room(code);
  const u = new URL('play.html', location.href); u.search = ''; u.searchParams.set('r', code); for (const k of ['net', 'emu']) if (q.has(k)) u.searchParams.set(k, q.get(k));
  const m = QRCode.create(u.href, { errorCorrectionLevel: 'L' }).modules; qr = { size: m.size, data: m.data };
  window.__ts = { n, code, url: u.href, pads, traps: TRAPS };
  net.onIntent((pid, m2) => n.intent(pid, m2, clock())); net.onPresence((pid, on) => n.presence(pid, on, clock())); net.onInput((pid, s) => pads.take(pid, s, clock()));
  net.start(); push();
}
const push = () => { if (!net) return; const v = n.view(), s = JSON.stringify(v); if (s !== shown) { shown = s; net.publish(v); } };
const begin = () => { if (mode !== 'title') return; mode = 'night'; $('go').hidden = true; unlock(); wake(); sfx('join'); if (!solo) document.documentElement.requestFullscreen?.().catch(() => {}); open(); };
// Lag check: eight steady flashes, tapped on the laptop's own space bar, so the only delay measured is the picture's.
const startLag = () => { if (n.phase !== 'lobby') return; const at = performance.now() + 1500; L = { at, taps: [], beats: 0, done: false, lag: 0, lit: () => { const k = performance.now() - at; return k >= 0 && k < 6400 && k % 800 < 140; } }; };
const tapLag = () => { const k = performance.now() - L.at, b = Math.round((k - 120) / 800); if (b >= 0 && b < 8) L.taps.push(k - b * 800); };
const sounds = { count: null };
function events() {
  for (const e of n.drain()) {
    if (e.k === 'join' || e.k === 'late') sfx('join'); else if (e.k === 'pick' || e.k === 'ready' || e.k === 'picked') sfx('blip'); else if (e.k === 'back') speak('back', n.nameOf(e.pid), { soft: true });
    else if (e.k === 'run') { const x = e.e; if (x.k === 'eye') sfx(n.twist?.id === 'opposite' ? { watch: 'away', away: 'watch' }[x.s] || x.s : x.s); if (x.k === 'beat') sfx(x.s); if (['turn', 'bump', 'bonk', 'grow', 'swap', 'hop', 'ask', 'mark', 'shoot', 'pop', 'gust', 'cell', 'toss', 'catch', 'swat', 'blast', 'squeak', 'flash', 'thunder', 'swell', 'thud', 'deal', 'paid', 'turnof', 'swing', 'slap', 'yawn', 'asleep', 'launch', 'whistle', 'blasts', 'found', 'swapped', 'tick', 'bell', 'grab', 'punch', 'rev', 'brake', 'over', 'score'].includes(x.k)) sfx(x.k); if (x.k === 'pop') n.run.pops?.push({ ...x }); if (x.k === 'asleep' || x.k === 'paid') speak(x.k, n.nameOf(x.pid)); if (x.k === 'over') speak('over', n.nameOf(x.pid), { soft: true }); if (x.k === 'deal') speak('deal', '', { soft: true }); if (x.k === 'zap') { sfx('zap'); speak('zap', n.nameOf(x.pid), { soft: true }); } if (x.k === 'safe') sfx('safe'); if (x.k === 'die') { sfx(x.death); speak(x.death, n.nameOf(x.pid), { soft: true }); } }
    else if (e.k === 'phase') {
      lastCount = -1;
      if (e.phase === 'lobby') { quiet(); say = createTalker(); }
      if (e.phase === 'teach') { quiet(); preview = null; voice.preload(mine(new RegExp(`^(${n.trap.death}${{ nap: '|asleep', raft: '|deal|paid', cliff: '|over' }[n.trap.id] || ''})-\\d`))); if (n.double) speak('double'); speak(`${n.trap.id}-${n.twist.id}`, '', { after: true }); }
      if (e.phase === 'results') { const top = Object.keys(n.place).filter((p) => n.place[p] === 1); if (top.length > 1) speak('tie', '', { after: true }); else speak('results', n.nameOf(top[0]), { after: true }); }
      if (e.phase === 'intro') { quiet(); introAt = -1; voice.preload(mine(/^(intro|zap|results|ending|tie|double|sabotage|nosab|mashoff|sprint)-\d/)); }
      if (e.phase === 'sabotage') speak('sabotage');
      if (e.phase === 'sabshow') { quiet(); if (!n.hits.length) speak('nosab'); }
      if (e.phase === 'mashoff') speak('mashoff');
      if (e.phase === 'sprint') speak('sprint');
      if (e.phase === 'ending') { speak('ending', n.nameOf(n.winner)); sfx('win'); }
    }
  }
}
const ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function draw(now, t) {
  const since = (now - n.since) / 1000, left = (n.until - now) / 1000;
  for (const p of n.players.values()) gone[p.pid] = p.who;
  if (mode === 'title') return S.title(g, t, solo);
  if (L) return S.lagcheck(g, t, L);
  const ph = n.phase;
  if (ph === 'lobby') return S.lobby(g, t, n, { solo, code: code || '....', qr, url: location.host.replace('www.', '') + location.pathname.replace(/index\.html$/, ''), note });
  if (ph === 'intro') { const k = Math.min(LINES.intro.length - 1, Math.floor(since / 3)); if (k !== introAt) { introAt = k; voice.play(lineAt('intro', k).file); } return S.intro(g, since, { s: lineAt('intro', k).text, t: since - k * 3 }, voice.talking()); }
  if (ph === 'teach') { S.teach(g, t, n, left); S.practice(g, t, n, pads.inputs, now); R(g, '#0c0a14', 220, 294, 200, 8); R(g, '#62f0e0', 221, 295, 198 * Math.max(0, left / 10), 6); }
  else if (ph === 'count') { preview ||= n.trap.create({ pids: S.rows(n).map((p) => p.pid), rng: Math.random, twist: n.twist?.id }); DRAW[n.trap.id](g, preview, who, t); S.count(g, since); const c = Math.floor(since); if (c !== lastCount) { lastCount = c; sfx('count'); } }
  else if (ph === 'play' || ph === 'after') { if (ph === 'after') n.run.late = since; DRAW[n.trap.id](g, n.run, who, t); if (ph === 'play' && since < 0.6) { S.count(g, 9); if (lastCount !== 99) { lastCount = 99; sfx('go'); } } if (ph === 'play' && n.run.t > LIMIT - 15) text(g, String(Math.ceil(LIMIT - n.run.t)), 320, 4, '#ffd23f', 0.5); }
  else if (ph === 'results') S.results(g, since, n);
  else if (ph === 'map') S.trail(g, t, n, (p) => { const d = n.gained[p.pid] || 0; return Math.max(0, p.step - d * (1 - ease((since - 0.6) / 2.4))); }, n.there() ? 'SOMEBODY MADE IT!' : n.round >= n.rounds - 1 ? 'OUT OF TRAPS!' : `${TRAIL - Math.max(...S.rows(n).map((p) => p.step))} STEPS TO GO!`);
  else if (ph === 'sabotage') S.sabotage(g, t, n, left);
  else if (ph === 'sabshow') { const k = Math.floor(since / 2.4), h = n.hits[k]; if (h) { S.sabhit(g, since - k * 2.4, h, who); if (since - k * 2.4 > 0.95 && lastCount !== k) { lastCount = k; sfx('bonk'); setTimeout(() => sfx('slide'), 120); } } else S.trail(g, t, n, (p) => { const b = n.before[p.pid] ?? p.step; return b + (p.step - b) * ease((since - n.hits.length * 2.4) / 0.7); }, n.hits.length ? 'OUCH' : 'NO SNITCHES'); }
  else if (ph === 'mashoff') S.mash(g, t, n, now, who);
  else if (ph === 'sprint') S.trail(g, t, n, (p) => { const to = p.pid === n.winner ? TRAIL : p.step + (TRAIL - p.step) * (0.45 + (p.who.charCodeAt(0) % 5) * 0.06); return p.step + (to - p.step) * ease((since - 0.4) / 3.8); }, 'RUN FOR IT!');
  else if (ph === 'ending') S.ending(g, since, n, who);
  if (line) { const k = t - (line.at - t0); if (queue.length && sec() > line.busy) start(queue.shift()); else if (k > line.min) line = null; else caption(g, line.s, k, ph === 'count' || ph === 'play' || ph === 'after' ? { mask: 14, potato: 14, trash: 52 }[n.trap.id] || 340 : 336, voice.talking()); }
}
let bad = 0;
const oops = (e) => { console.error(e); g.reset?.(); g.imageSmoothingEnabled = false; if (++bad > 20 && n.phase === 'play' && n.run) { bad = 0; n.run.over = true; } };
function frame() {
  requestAnimationFrame(frame);
  const t = performance.now() / 1000 - t0, real = Date.now(); if (solo && real - lastReal > 1000) skew += real - lastReal; lastReal = real; const now = clock();
  if (L && !L.done) { const k = performance.now() - L.at; L.beats = Math.max(0, Math.min(8, Math.floor(k / 800) + 1)); if (k > 6900) { L.done = true; L.taps.sort((a, b) => a - b); if (L.taps.length >= 4) { L.lag = Math.max(0, Math.min(400, L.taps[L.taps.length >> 1] - 20)); lag = L.lag < 25 ? 0 : L.lag; try { localStorage.setItem('ts-lag', String(Math.round(lag))); } catch { /* fine */ } } setTimeout(() => (L = null), 3500); } }
  pads.tick(now); if (n.phase === 'lobby' || n.phase === 'intro') warm();
  try { if (mode === 'night' && !L) n.tick(now, pads.inputs); } catch (e) { oops(e); }
  try { if (mode === 'night' && !L) { events(); push(); } music.play(L ? null : pick(n, mode === 'title'), voice.talking()); draw(now, t); } catch (e) { oops(e); }
}
const fit = () => { const k = Math.min(innerWidth / 640, innerHeight / 360); $('game').style.width = Math.floor(640 * k) + 'px'; $('game').style.height = Math.floor(360 * k) + 'px'; };
addEventListener('resize', fit); fit();
const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
$('go').onclick = begin; $('b-full').onclick = full; $('b-mute').onclick = () => ($('b-mute').textContent = mute() ? 'SOUND ON' : 'MUTE'); $('b-music').onclick = () => ($('b-music').textContent = music.toggle() ? 'MUSIC ON' : 'MUSIC OFF'); if (music.isOff()) $('b-music').textContent = 'MUSIC ON'; $('b-less').onclick = () => n.addBots(-1); $('b-more').onclick = () => n.addBots(1); $('b-skip').onclick = () => n.skip(); $('b-lag').onclick = startLag;
let sure; $('b-new').onclick = () => { if (!sure) { $('b-new').textContent = 'SURE?'; sure = setTimeout(() => { sure = 0; $('b-new').textContent = 'NEW ROOM'; }, 2500); return; } room(null); location.reload(); };
$('bar').addEventListener('click', () => document.activeElement?.blur());
addEventListener('keydown', (e) => { if (e.repeat) return; const k = e.key.toLowerCase(); if (mode === 'title') { if (k === ' ' || k === 'enter') { e.preventDefault(); begin(); } return; } if (k === ' ') { e.preventDefault(); if (L) { if (!L.done) tapLag(); } else n.skip(); } else if (k === '+' || k === '=') n.addBots(1); else if (k === '-') n.addBots(-1); else if (k === 'm') $('b-mute').click(); else if (k === 'n') $('b-music').click(); else if (k === 'f') full(); else if (k === 'l' && !(L && !L.done)) startLag(); });
if (solo) { document.documentElement.classList.add('solo'); $('game').addEventListener('pointerdown', () => n.skip()); window.__solo = { begin, unlock: () => mode === 'night' && unlock(), skip: () => n.skip(), tap: (id) => { $(id).click(); return $(id).textContent; }, label: (id) => $(id).textContent, leave: () => (sure = 1) }; }
let hide; addEventListener('mousemove', () => { if (solo) return; document.body.classList.add('show'); clearTimeout(hide); hide = setTimeout(() => document.body.classList.remove('show'), 2500); });
for (const k of ['keydown', 'pointerdown', 'focus']) addEventListener(k, () => mode === 'night' && !demo && unlock()); document.addEventListener('visibilitychange', () => !document.hidden && mode === 'night' && !demo && unlock());
addEventListener('beforeunload', (e) => { if (mode === 'night' && !demo && !['lobby', 'ending'].includes(n.phase) && !sure) e.preventDefault(); });
const wake = () => navigator.wakeLock?.request('screen').catch(() => {}); document.addEventListener('visibilitychange', () => !document.hidden && wake()); wake();
const words = fetch('words.txt').then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then(loadWords).catch((e) => console.warn('no word list, so no spelling game', e));
const f = new FontFace('PS2P', 'url(pixel.woff2)');
f.load().then((x) => document.fonts.add(x)).catch(() => {}).finally(() => { if (demo) words.then(() => { mode = 'night'; $('go').hidden = true; window.__ts = { n, pads }; window.__traps = TRAPS; n.tick(Date.now()); n.demo(demo); }); requestAnimationFrame(frame); });
