// The phone: join, pick who you are, then be whatever controller the trap needs.
import { openPlayer, roomExists } from '../net/index.js';
import { pack, blank } from '../net/input.js';
import { FAMILY, byId } from '../core/family.js';
import { trapById } from '../core/traps/index.js';
import { createTalker } from '../core/lines.js';
import { GOAL } from '../core/goals.js';
import { createTilt } from './tilt.js';
const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), solo = q.has('solo'), say = createTalker(), tilt = createTilt();
const keep = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
let net = null, room = null, me = null, code0 = '', asked = 0, slow, deadLine = '', wasOut = false, wasHot = false, wasDeal = false, wasHit = 0, control = null;
const show = (id) => { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; if (id !== 's-pad') letGo(); };
const text = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const face = (el, src) => { if (el.getAttribute('src') !== src) el.src = src; };
if (solo) document.documentElement.classList.add('solo');
$('code').value = (q.get('r') || keep('ts-in') || '').toUpperCase();
$('join').onsubmit = (e) => { e.preventDefault(); $('code').blur(); join(); };
async function join() {
  const code = $('code').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) return text('err', 'Type the 4 letters on the TV');
  $('go').disabled = true; text('err', 'Connecting...'); wake();
  const fail = (m) => { $('go').disabled = false; text('err', m); };
  try {
    if (!(await roomExists(code))) return fail("Can't find that room. Check the code on the TV");
    if (net && code0 !== code) { keep('ts-in', code); q.set('r', code); location.search = q; return; }
    if (!net) {
      net = await openPlayer(code); code0 = code; net.onPublic(onRoom); let t;
      net.onNet((on) => { clearTimeout(t); if (on) $('net').hidden = true; else t = setTimeout(() => { text('net', 'Reconnecting...'); $('net').hidden = false; }, 1500); });
    }
    asked = Date.now(); net.send({ t: 'join' });
    clearTimeout(slow); slow = setTimeout(() => !me && fail('The TV is not answering. Is it still open?'), 6000);
  } catch (e) { console.warn(e.message); fail('Could not connect. Check your internet and try again'); }
}
for (const f of FAMILY) {
  const b = document.createElement('button'); b.className = 'card'; b.dataset.id = f.id; b.style.setProperty('--c', f.color);
  b.innerHTML = `<img src="faces/${f.id}-head.webp" alt="" draggable="false"><b>${f.name}</b><i></i>`;
  b.onclick = () => { tilt.ask(); if (me && !me.ready) net.send({ t: 'pick', who: f.id }); }; $('grid').append(b);
}
$('ready').onclick = () => { tilt.ask(); if (me?.who) net.send({ t: 'ready', on: !me.ready }); };
$('less').onclick = () => net.send({ t: 'bots', d: -1 }); $('more').onclick = () => net.send({ t: 'bots', d: 1 });
$('save').onclick = () => net.send({ t: 'sab', to: null }); $('again').onclick = () => net.send({ t: 'again' });
function onRoom(r) {
  if (r?.g !== 'ts' || !net) return;
  if (r.taken) { show('s-join'); net = me = room = null; $('go').disabled = false; return text('err', 'You are playing in another tab. Tap to play here instead'); }
  if (r.gone) { text('net', 'The TV lost its connection'); $('net').hidden = false; return; }
  if ($('net').textContent.startsWith('The TV')) $('net').hidden = true;
  room = r; me = r.players.find((p) => p.pid === net.pid) || null;
  if (!me) {
    if (r.players.filter((p) => !p.bot).length >= 8) { clearTimeout(slow); show('s-join'); $('go').disabled = false; return text('err', 'All eight are taken. You are in if somebody leaves'); }
    if (Date.now() - asked > 2500) { asked = Date.now(); net.send({ t: 'join' }); }
    return void setTimeout(() => !me && room && onRoom(room), 3000);
  }
  clearTimeout(slow); if (!solo) keep('ts-in', code0); paint();
}
const wait = (a, b, dead = false) => { show('s-wait'); $('s-wait').classList.toggle('dead', dead); face($('waitface'), `faces/${me.who}.webp`); text('wait1', a); text('wait2', b); $('again').hidden = room.phase !== 'ending'; };
// A list of people to tap: who to snitch on, or who you think wins this one
function people(title, sub, L, t) {
  show('s-sab'); text('sabtitle', title); text('sableft', sub); $('save').hidden = t !== 'sab'; const V = L.sort((a, b) => b.step - a.step), key = t + V.map((p) => p.pid + p.step).join() + me.by; if ($('vics').dataset.key === key) return; $('vics').dataset.key = key;
  $('vics').replaceChildren(...V.map((p, i) => { const v = byId[p.who], b = document.createElement('button'), first = t === 'sab' && !i; b.className = 'vic' + (first ? ' first' : ''); b.style.setProperty('--c', v.color); b.innerHTML = `<img src="faces/${v.id}-head.webp" alt="" draggable="false"><span>${v.name}<i>${t === 'sab' && p.pid === me.by ? 'GOT YOU LAST TIME' : `STEP ${Number(p.step)}${first ? ', IN FRONT' : ''}`}</i></span>`; b.onclick = () => { navigator.vibrate?.(40); net.send({ t, to: p.pid }); }; return b; }));
}
function paint() {
  const r = room, ph = r.phase, f = byId[me.who]; if (f) document.body.style.setProperty('--me', f.color);
  if (ph === 'lobby' || !me.seat) {
    show('s-pick'); const late = ph !== 'lobby', mine = (p) => p?.pid === me.pid;
    for (const b of $('grid').children) { const o = r.players.find((p) => p.who === b.dataset.id && mine(p)) || r.players.find((p) => p.who === b.dataset.id); b.classList.toggle('mine', mine(o)); b.classList.toggle('taken', !!o && !o.bot && o.on && !mine(o)); b.querySelector('i').textContent = mine(o) ? 'YOU' : !o ? '' : o.bot ? 'ROBOT' : o.on ? 'TAKEN' : 'AWAY'; }
    $('grid').classList.toggle('locked', me.ready); const n = r.players.filter((p) => p.bot).length; text('nbots', String(n)); $('bots').hidden = late; $('less').disabled = !n; $('more').disabled = r.players.length >= 8;
    const R = $('ready'); R.hidden = late; R.disabled = !me.who; R.classList.toggle('on', me.ready); text('ready', !me.who ? 'PICK SOMEBODY' : me.ready ? 'READY! TAP TO CHANGE' : 'READY');
    text('sub', late ? (me.who ? "You're in at the next trap!" : 'A game is on. Pick somebody to jump in') : !me.ready ? '' : r.starting ? 'Here we go...' : r.players.length < 2 ? solo ? 'Add a robot so you have somebody to beat' : 'Add a robot, or wait for somebody' : 'Waiting for everybody'); return;
  }
  const T = trapById[r.trap];
  if (me.out && !wasOut) { deadLine = say(T.death, f.name).text; navigator.vibrate?.([80, 60, 200]); } wasOut = !!me.out; if (me.hit > wasHit && !me.out) navigator.vibrate?.([120, 60, 120]); wasHit = me.hit || 0;
  if (['teach', 'count', 'play'].includes(ph)) { if (me.out) { if (me.mayBet) return people('WHO WINS THIS?', 'You died. Guess right and you get +2 steps.', r.players.filter((p) => p.seat && !p.out), 'bet'); return me.bet ? wait('BET PLACED', 'Now cheer like you mean it', true) : wait('YOU DIED', deadLine, true); } if (me.safe) return wait('YOU MADE IT!', 'Watch everybody else sweat'); const play = ph === 'play', hot = play && !!me.hot; if (hot && !wasHot) navigator.vibrate?.([60, 40, 60]); wasHot = hot; if (play && me.deal && !wasDeal) navigator.vibrate?.(30); wasDeal = play && !!me.deal;
    const verb = T.control === 'tilt' && tilt.mode !== 'tilt' ? 'SLIDE TO WALK' : play && T.id === 'nap' ? (hot ? 'YOUR TURN! TAP!' : 'WAIT...') : play && T.id === 'letters' ? (me.tell?.best ? `BEST: ${me.tell.best}` : 'FIND A WORD') : play && T.id === 'mask' ? (hot ? 'RUN!' : 'GET THE MASK') : play && T.id === 'potato' ? (hot ? 'FLICK IT!' : 'TAP TO SWAT') : T.verb;
    pad(T.control, verb, ph === 'teach' ? (solo ? `${GOAL[T.id]} ${T.twists.find((w) => w.name === r.twist)?.tip || ''}` : 'Try it now') : ph === 'count' ? 'Get ready...' : me.deal ? "SECRET DEAL: if somebody else falls in right now, you get +2 steps" : me.hit ? 'LAST CHANCE!' : T.id === 'letters' ? (r.open === false ? 'Time is up! Look up' : me.tell?.say || r.twist) : T.id === 'mask' ? `${me.tell?.pts || 0} points` : T.id === 'nap' ? (hot ? 'Right is a wallop, left is a love tap' : 'Somebody else has the hot dog') : r.twist || ''); P.classList.toggle('hot', hot); P.classList.toggle('deal', wasDeal); return; }
  if (ph === 'mashoff' && r.mash?.includes(me.pid)) return pad('mash', 'MASH!', 'Break the tie');
  if (ph === 'sabotage') {
    if (me.picked) return wait('SHHH...', solo ? 'Act natural' : 'Watch the TV'); if (!me.sabs) return wait('ALL OUT', 'You used up your snitches');
    const last = r.near; people(last ? 'LAST CHANCE!' : 'SNITCH ON...', `${last ? 'Use it or lose it' : `${me.sabs} left tonight`}. They slide back 3 steps.`, r.players.filter((p) => p.seat && p.pid !== me.pid), 'sab'); return;
  }
  if (ph === 'ending') return r.winner === me.pid ? wait('YOU LIVED!', 'No wifi, but still') : wait('NOT YOU', 'Poppy thanks you for your feedback', true);
  if (ph === 'sprint') return wait('RUN FOR IT!', 'The bunker door is closing');
  if (me.got) return wait(['', '1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][me.place] + ' PLACE', `+${me.got} steps toward the bunker${me.guess ? '. Good guess!' : ''}`, me.out);
  wait('LOOK UP', solo ? (['intro', 'map'].includes(ph) ? 'Tap the picture to skip' : 'Here it comes') : 'Watch the TV');
}
// ---------- controller
// the letter board: tiles sit in a square at the bottom of the pad
let trail = []; const grid = (w, h) => { const s = Math.min((w - 24) / 5, (h * 0.66) / 5); return { s, x: (w - s * 5) / 2, y: h - s * 5 - 22 }; };
const letters = () => (room?.phase === 'play' ? room.board : 'TAPTHEWORDSLIKETHISOKAYGO') || '';
function touchLetter(p) { const G_ = grid(p.w, p.h), c = Math.floor((p.x - G_.x) / G_.s), r = Math.floor((p.y - G_.y) / G_.s), i = r * 5 + c; if (c < 0 || r < 0 || c > 4 || r > 4 || Math.hypot(p.x - G_.x - (c + 0.5) * G_.s, p.y - G_.y - (r + 0.5) * G_.s) > G_.s * 0.43) return; const at = trail.indexOf(i), last = trail.at(-1); if (i === last) return; if (at >= 0 && at === trail.length - 2) { trail.pop(); return; } if (at >= 0) return; if (last !== undefined && (Math.abs((last % 5) - c) > 1 || Math.abs(Math.floor(last / 5) - r) > 1)) return; trail.push(i); navigator.vibrate?.(8); }
const steal = (w, h) => ({ x: w - 88, y: h - 104, r: 66 });
const st = { ...blank(), seq: Date.now() }; [st.taps, st.swipes, st.shots] = (keep('ts-n') || '0|0|0').split('|').map(Number);
const ART = ['tilt', 'swipe', 'aim', 'flick', 'creep', 'brawl', 'letters'], P = $('pad'), fingers = new Set();
const bump = () => (st.seq = Math.max(st.seq + 1, Date.now())), send = () => { bump(); net?.input(pack(st)); };
function pad(c, verb, sub) { if (control !== c) letGo(); control = c; show('s-pad'); P.className = c + (ART.includes(c) ? ' art' : '') + (fingers.size ? ' down' : ''); text('padverb', verb); text('padsub', sub); face($('padface'), `faces/${me.who}-head.webp`); }
function letGo() { fingers.clear(); from = null; trail = []; P.classList.remove('down'); if (st.hold) { st.hold = 0; send(); } }
// Where the finger went down, and where it is now. Used by the swipe, slingshot and slider pads.
let from = null, cur = null, flash = null; const SWIPE = 36, PULL = 110, FLICK = 60;
const at01 = (e) => { const b = P.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height }; };
function drag(e) {
  if (!from || e.pointerId !== from.id) return; cur = at01(e); if (control === 'letters') { for (const q of e.getCoalescedEvents?.() || []) touchLetter(at01(q)); return touchLetter(cur); } if (control === 'brawl') { const up = cur.y - from.y < -55; if (up && !from.up) { st.taps++; from.jumped = true; send(); } from.up = up || (from.up && cur.y - from.y < -25); return; } const dx = cur.x - from.x, dy = cur.y - from.y, len = Math.hypot(dx, dy); if (len > 24) from.slid = true;
  if (control === 'swipe' && !from.used && len > SWIPE) { from.used = true; st.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U'; st.swipes++; flash = { d: st.dir, t: Date.now() }; navigator.vibrate?.(15); send(); }
  if ((control === 'aim' || control === 'flick') && len > 14) { const k = Math.min(1, len / (control === 'aim' ? PULL : FLICK)) / len; st.ax = dx * k; st.ay = dy * k; st.hold = 1; }
}
function shoot() { if (control === 'letters') { if (trail.length > 1 && room?.phase === 'play') net?.send({ t: 'word', path: trail, k: Date.now() }); trail = []; return; } if (control === 'brawl' && from) { if (!from.jumped && Date.now() - from.at < 260 && Math.hypot(cur.x - from.x, cur.y - from.y) < 16) { st.taps++; send(); } return; } if ((control === 'aim' || control === 'flick') && from && st.hold) { st.shots++; st.hold = 0; navigator.vibrate?.(20); send(); } }
P.addEventListener('pointerdown', (e) => { e.preventDefault(); fingers.add(e.pointerId); try { P.setPointerCapture(e.pointerId); } catch { /* fine */ } const here = at01(e); if (control === 'brawl') { const b = steal(here.w, here.h); if (Math.hypot(here.x - b.x, here.y - b.y) < b.r + 14) { st.shots++; flash = { d: 'U', t: Date.now() }; navigator.vibrate?.(25); P.classList.add('down'); return send(); } if (from) { st.taps++; return send(); } } if (!from) { from = { ...here, id: e.pointerId, at: Date.now() }; cur = from; if (control === 'letters') { trail = []; touchLetter(here); } } if (control === 'mash' || control === 'tap' || control === 'flick') st.taps++; if (control === 'hold') st.hold = 1; P.classList.add('down'); send(); });
P.addEventListener('pointermove', drag);
P.addEventListener('pointerup', (e) => { if (from?.id === e.pointerId) { drag(e); shoot(); from = null; } });
P.addEventListener('click', () => control === 'tilt' && tilt.ask()); P.addEventListener('touchend', () => control === 'tilt' && tilt.ask());
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) P.addEventListener(t, (e) => { fingers.delete(e.pointerId); if (!fingers.size) letGo(); });
// Phones sometimes swallow a lifted finger. The live touch list is the truth, so a lost one can't leave you running.
for (const t of ['touchend', 'touchcancel']) document.addEventListener(t, (e) => { if (!e.touches.length) letGo(); });
P.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
let was = false; setInterval(() => { const on = !$('s-pad').hidden && !!net && !document.hidden; if (on) { if (control === 'brawl') st.ay = from ? Math.max(-1, Math.min(1, (cur.y - from.y) / 60)) : 0; st.tilt = control === 'brawl' ? (from && Math.abs(cur.x - from.x) > 8 ? Math.max(-1, Math.min(1, (cur.x - from.x) / 42)) : 0) : control === 'creep' ? (from ? Math.max(0, Math.min(1, (cur.h * 0.86 - cur.y) / (cur.h * 0.4))) : 0) : control !== 'tilt' ? 0 : from && (tilt.mode !== 'tilt' || from.slid) ? Math.max(-1, Math.min(1, (cur.x - cur.w / 2) / (cur.w * 0.36))) : tilt.mode === 'tilt' ? tilt.value : 0; bump(); net.input(pack(st), was); } was = on; }, 50);
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
const save = () => keep('ts-n', `${st.taps}|${st.swipes}|${st.shots}`);
addEventListener('pagehide', save); addEventListener('blur', letGo);
let lock, at = 0; async function wake() { at = Date.now(); try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); letGo(); net?.away?.(true); } else if (net) { net.away?.(false); wake(); } });
addEventListener('pointerup', () => { if (net && !solo && !history.state?.ts) history.pushState({ ts: 1 }, ''); });
addEventListener('pointerup', () => { if (net && (!lock || lock.released) && Date.now() - at > 5000) wake(); });
// The moving part of the pad: a level for tilting, an arrow for swipes, a rubber band for the slingshot.
const C = $('padart'), G = C.getContext('2d');
function paintPad() {
  requestAnimationFrame(paintPad); const show_ = !$('s-pad').hidden && ART.includes(control); C.hidden = !show_; if (!show_) return;
  const w = P.clientWidth, h = P.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (C.width !== Math.round(w * r)) C.width = Math.round(w * r); if (C.height !== Math.round(h * r)) C.height = Math.round(h * r);
  G.setTransform(r, 0, 0, r, 0, 0); G.clearRect(0, 0, w, h); const me_ = getComputedStyle(document.body).getPropertyValue('--me') || '#62f0e0', y = h * 0.66; G.lineCap = 'round';
  const L = (a, b, c, d, t, k) => { G.strokeStyle = k; G.lineWidth = t; G.beginPath(); G.moveTo(a, b); G.lineTo(c, d); G.stroke(); }, O = (a, b, q, k) => { G.fillStyle = k; G.beginPath(); G.arc(a, b, q, 0, 7); G.fill(); };
  if (control === 'tilt') { const q = w * 0.36; L(w / 2 - q, y, w / 2 + q, y, 26, '#0b1a22'); L(w / 2, y - 24, w / 2, y + 24, 3, '#3d5a62'); O(w / 2 + st.tilt * q, y, 32, me_); O(w / 2 + st.tilt * q, y, 20, '#17303c'); text('padverb', tilt.mode === 'tilt' ? 'TILT TO WALK' : 'SLIDE TO WALK'); }
  if (control === 'creep') { const a = h * 0.86, b = h * 0.46, v = a - st.tilt * (a - b); L(w / 2, a, w / 2, b, 30, '#0b1a22'); L(w / 2, a, w / 2, v, 14, st.tilt > 0.6 ? '#ff6a5a' : st.tilt > 0.3 ? '#ffd23f' : '#6fe08a'); O(w / 2, v, 36, me_); O(w / 2, v, 22, '#17303c'); G.fillStyle = '#b6cdd0'; G.font = '12px PS2P, monospace'; G.textAlign = 'left'; G.fillText('RUN', w / 2 + 56, b + 6); G.fillText('CREEP', w / 2 + 56, a - (a - b) * 0.25); G.fillText('STOP', w / 2 + 56, a + 6); }
  if (control === 'flick') { const bx = from ? from.x : w / 2, by = from ? from.y : y; let px = bx, py = by; if (from && st.hold) { px += st.ax * 50; py += st.ay * 50; G.setLineDash([2, 16]); L(bx, by, bx + st.ax * 190, by + st.ay * 190, 7, '#e9fffb'); G.setLineDash([]); } if (me?.hot || room?.phase !== 'play') { G.fillStyle = '#d8dce8'; G.fillRect(px - 10, py - 52, 20, 12); G.fillStyle = '#e0a030'; G.fillRect(px - 26, py - 42, 52, 26); G.fillStyle = '#ff4b3e'; G.fillRect(px - 26, py - 16, 52, 56); } else { G.globalAlpha = from ? 1 : 0.5; O(px, py, from ? 62 : 54, me_); O(px, py, 42, '#17303c'); G.globalAlpha = 1; } }
  if (control === 'letters') {
    const q = grid(w, h), B = letters(), gold = room?.phase === 'play' ? room.gold : -1, c = (i) => [q.x + ((i % 5) + 0.5) * q.s, q.y + (Math.floor(i / 5) + 0.5) * q.s]; G.textAlign = 'center'; G.textBaseline = 'middle'; G.globalAlpha = room?.phase === 'play' && room.open === false ? 0.35 : 1;
    for (let i = 0; i < B.length; i++) { const [x, z] = c(i), on = trail.includes(i), m = q.s - 7; G.fillStyle = on ? me_ : i === gold ? '#ffd23f' : '#f4ead0'; G.fillRect(x - m / 2, z - m / 2, m, m); G.fillStyle = 'rgba(0,0,0,.2)'; G.fillRect(x - m / 2, z + m / 2 - 5, m, 5); G.fillStyle = '#1b1a28'; G.font = `${Math.round(q.s * 0.46)}px PS2P, monospace`; G.fillText(B[i], x + 1, z); }
    for (let i = 1; i < trail.length; i++) { G.globalAlpha = 0.55; L(...c(trail[i - 1]), ...c(trail[i]), 9, '#ff6a5a'); G.globalAlpha = 1; } const s = trail.map((i) => B[i]).join(''); if (s) { G.fillStyle = '#fff'; G.font = '26px PS2P, monospace'; G.fillText(s, w / 2, q.y - 26, w - 30); } G.globalAlpha = 1; G.textBaseline = 'alphabetic';
  }
  if (control === 'brawl') {
    const b = steal(w, h), hit = flash && Date.now() - flash.t < 160; O(b.x, b.y + 7, b.r, '#5a1a16'); O(b.x, b.y + (hit ? 6 : 0), b.r, hit ? '#ff8a7a' : '#d8453c'); G.fillStyle = '#fff'; G.textAlign = 'center'; G.font = '17px PS2P, monospace'; G.fillText('STEAL', b.x + 1, b.y + 7 + (hit ? 6 : 0)); const x = from ? from.x : w * 0.28, z = from ? from.y : h * 0.66; O(x, z, 58, '#0b1a22'); O(x + st.tilt * 34, z + (from ? st.ay * 34 : 0), 30, me_); if (!from) { G.fillStyle = '#b6cdd0'; G.font = '11px PS2P, monospace'; G.fillText('DRAG: MOVE', x + 6, z + 88); G.fillText('TAP: JUMP', x + 6, z + 110); }
  }
  if (control === 'swipe') { const k = flash ? Math.max(0, 1 - (Date.now() - flash.t) / 450) : 0; if (k) { const D = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[flash.d], s = 70, x = w / 2 + D[0] * (1 - k) * 60, z = y + D[1] * (1 - k) * 60; G.globalAlpha = k; L(x - D[0] * s, z - D[1] * s, x + D[0] * s, z + D[1] * s, 20, me_); for (const m of [-1, 1]) L(x + D[0] * s, z + D[1] * s, x + D[0] * 25 + D[1] * m * 45, z + D[1] * 25 + D[0] * m * 45, 20, me_); G.globalAlpha = 1; } else { G.globalAlpha = 0.5; for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) O(w / 2 + a * 70, y + b * 70, 7, '#b6cdd0'); G.globalAlpha = 1; } }
  if (control === 'aim') { const bx = from ? from.x : w / 2, by = from ? from.y : y; for (const m of [-46, 46]) O(bx + m, by, 9, '#8a5a34'); let px = bx, py = by + (from ? 0 : 6); if (from && st.hold) { px = bx + st.ax * PULL; py = by + st.ay * PULL; G.setLineDash([2, 14]); L(bx, by, bx - st.ax * PULL * 1.6, by - st.ay * PULL * 1.6, 5, '#e9fffb'); G.setLineDash([]); } for (const m of [-46, 46]) L(bx + m, by, px, py, 7, '#f4e6c4'); O(px, py, 24, me_); }
}
paintPad(); window.__pad = st; window.__tilt = tilt; show('s-join'); if (/^[A-Z]{4}$/.test($('code').value)) join();
