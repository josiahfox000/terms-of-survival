// The phone: join, pick who you are, then be whatever controller the trap needs.
import { openPlayer, roomExists } from '../net/index.js';
import { pack, blank } from '../net/input.js';
import { FAMILY, byId } from '../core/family.js';
import { trapById } from '../core/traps/index.js';
import { createTalker } from '../core/lines.js';
import { createTilt } from './tilt.js';
const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), say = createTalker(), tilt = createTilt();
const keep = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
let net = null, room = null, me = null, code0 = '', asked = 0, slow, deadLine = '', wasOut = false, wasHit = 0, control = null;
const show = (id) => { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; if (id !== 's-pad') letGo(); };
const text = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const face = (el, src) => { if (el.getAttribute('src') !== src) el.src = src; };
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
    if (r.players.filter((p) => !p.bot).length >= 8) { show('s-join'); $('go').disabled = false; return text('err', 'All eight are taken. You are in if somebody leaves'); }
    if (Date.now() - asked > 2500) { asked = Date.now(); net.send({ t: 'join' }); }
    return void setTimeout(() => !me && room && onRoom(room), 3000);
  }
  clearTimeout(slow); keep('ts-in', code0); paint();
}
const wait = (a, b, dead = false) => { show('s-wait'); $('s-wait').classList.toggle('dead', dead); face($('waitface'), `faces/${me.who}.webp`); text('wait1', a); text('wait2', b); $('again').hidden = room.phase !== 'ending'; };
function paint() {
  const r = room, ph = r.phase, f = byId[me.who]; if (f) document.body.style.setProperty('--me', f.color);
  if (ph === 'lobby' || !me.seat) {
    show('s-pick'); const late = ph !== 'lobby', mine = (p) => p?.pid === me.pid;
    for (const b of $('grid').children) { const o = r.players.find((p) => p.who === b.dataset.id); b.classList.toggle('mine', mine(o)); b.classList.toggle('taken', !!o && !o.bot && !mine(o)); b.querySelector('i').textContent = mine(o) ? 'YOU' : !o ? '' : o.bot ? 'ROBOT' : 'TAKEN'; }
    $('grid').classList.toggle('locked', me.ready); const n = r.players.filter((p) => p.bot).length; text('nbots', String(n)); $('bots').hidden = late; $('less').disabled = !n; $('more').disabled = r.players.length >= 8;
    const R = $('ready'); R.hidden = late; R.disabled = !me.who; R.classList.toggle('on', me.ready); text('ready', !me.who ? 'PICK SOMEBODY' : me.ready ? 'READY! TAP TO CHANGE' : 'READY');
    text('sub', late ? (me.who ? "You're in at the next trap!" : 'A game is on. Pick somebody to jump in') : !me.ready ? '' : r.starting ? 'Here we go...' : r.players.length < 2 ? 'Add a robot, or wait for somebody' : 'Waiting for everybody'); return;
  }
  const T = trapById[r.trap];
  if (me.out && !wasOut) { deadLine = say(T.death, f.name).text; navigator.vibrate?.([80, 60, 200]); } wasOut = !!me.out; if (me.hit > wasHit && !me.out) navigator.vibrate?.([120, 60, 120]); wasHit = me.hit || 0;
  if (['teach', 'count', 'play'].includes(ph)) { if (me.out) return wait('YOU DIED', deadLine, true); if (me.safe) return wait('YOU MADE IT!', 'Watch everybody else sweat'); return pad(T.control, T.control === 'tilt' && tilt.mode !== 'tilt' ? 'SLIDE TO WALK' : T.verb, ph === 'teach' ? 'Try it now' : ph === 'count' ? 'Get ready...' : me.hit ? 'LAST CHANCE!' : r.twist || ''); }
  if (ph === 'mashoff' && r.mash?.includes(me.pid)) return pad('mash', 'MASH!', 'Break the tie');
  if (ph === 'sabotage') {
    if (me.picked) return wait('SHHH...', 'Watch the TV'); if (!me.sabs) return wait('ALL OUT', 'You used both of your sabotages');
    show('s-sab'); text('sableft', `${me.sabs} left tonight. They slide back 2 steps.`); const V = r.players.filter((p) => p.seat && p.pid !== me.pid).sort((a, b) => b.step - a.step), key = V.map((p) => p.pid + p.step).join();
    if ($('vics').dataset.key !== key) { $('vics').dataset.key = key; $('vics').replaceChildren(...V.map((p, i) => { const v = byId[p.who], b = document.createElement('button'); b.className = 'vic' + (i ? '' : ' first'); b.style.setProperty('--c', v.color); b.innerHTML = `<img src="faces/${p.who}-head.webp" alt="" draggable="false"><span>${v.name}<i>STEP ${p.step}${i ? '' : ', IN FRONT'}</i></span>`; b.onclick = () => { navigator.vibrate?.(40); net.send({ t: 'sab', to: p.pid }); }; return b; })); } return;
  }
  if (ph === 'ending') return r.winner === me.pid ? wait('YOU LIVED!', 'No wifi, but still') : wait('NOT YOU', 'Poppy thanks you for your feedback', true);
  if (me.got) return wait(['', '1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH'][me.place] + ' PLACE', `+${me.got} steps toward the bunker`, me.out);
  wait('LOOK UP', 'Watch the TV');
}
// ---------- controller
const st = { ...blank(), seq: Date.now() }; [st.taps, st.swipes, st.shots] = (keep('ts-n') || '0|0|0').split('|').map(Number);
const P = $('pad'), fingers = new Set();
const send = () => { st.seq++; net?.input(pack(st)); };
function pad(c, verb, sub) { if (control !== c) letGo(); control = c; show('s-pad'); P.className = c + (fingers.size ? ' down' : ''); text('padverb', verb); text('padsub', sub); face($('padface'), `faces/${me.who}-head.webp`); }
function letGo() { fingers.clear(); from = null; P.classList.remove('down'); if (st.hold) { st.hold = 0; send(); } }
// Where the finger went down, and where it is now. Used by the swipe, slingshot and slider pads.
let from = null, cur = null, flash = null; const SWIPE = 36, PULL = 110;
const at01 = (e) => { const b = P.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height }; };
function drag(e) {
  if (!from || e.pointerId !== from.id) return; cur = at01(e); const dx = cur.x - from.x, dy = cur.y - from.y, len = Math.hypot(dx, dy);
  if (control === 'swipe' && !from.used && len > SWIPE) { from.used = true; st.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U'; st.swipes++; flash = { d: st.dir, t: Date.now() }; navigator.vibrate?.(15); send(); }
  if (control === 'aim' && len > 14) { const k = Math.min(1, len / PULL) / len; st.ax = dx * k; st.ay = dy * k; st.hold = 1; }
}
function shoot() { if (control === 'aim' && from && st.hold) { st.shots++; st.hold = 0; navigator.vibrate?.(20); send(); } }
P.addEventListener('pointerdown', (e) => { e.preventDefault(); fingers.add(e.pointerId); try { P.setPointerCapture(e.pointerId); } catch { /* fine */ } if (!from) { from = { ...at01(e), id: e.pointerId }; cur = from; } if (control === 'mash' || control === 'tap') st.taps++; if (control === 'hold') st.hold = 1; P.classList.add('down'); send(); });
P.addEventListener('pointermove', drag);
P.addEventListener('pointerup', (e) => { if (from?.id === e.pointerId) { drag(e); shoot(); from = null; } });
P.addEventListener('click', () => control === 'tilt' && tilt.ask()); P.addEventListener('touchend', () => control === 'tilt' && tilt.ask());
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) P.addEventListener(t, (e) => { fingers.delete(e.pointerId); if (!fingers.size) letGo(); });
// Phones sometimes swallow a lifted finger. The live touch list is the truth, so a lost one can't leave you running.
for (const t of ['touchend', 'touchcancel']) document.addEventListener(t, (e) => { if (!e.touches.length) letGo(); });
P.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
let was = false; setInterval(() => { const on = !$('s-pad').hidden && !!net; if (on) { st.tilt = control !== 'tilt' ? 0 : from ? Math.max(-1, Math.min(1, (cur.x - cur.w / 2) / (cur.w * 0.36))) : tilt.mode === 'tilt' ? tilt.value : 0; st.seq++; net.input(pack(st), was); } was = on; }, 50);
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
const save = () => keep('ts-n', `${st.taps}|${st.swipes}|${st.shots}`);
addEventListener('pagehide', save); addEventListener('blur', letGo);
let lock, at = 0; async function wake() { at = Date.now(); try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); letGo(); } else if (net) wake(); });
addEventListener('pointerup', () => { if (net && (!lock || lock.released) && Date.now() - at > 5000) wake(); });
// The moving part of the pad: a level for tilting, an arrow for swipes, a rubber band for the slingshot.
const C = $('padart'), G = C.getContext('2d');
function paintPad() {
  requestAnimationFrame(paintPad); const show_ = !$('s-pad').hidden && ['tilt', 'swipe', 'aim'].includes(control); C.hidden = !show_; if (!show_) return;
  const w = P.clientWidth, h = P.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (C.width !== Math.round(w * r)) C.width = Math.round(w * r); if (C.height !== Math.round(h * r)) C.height = Math.round(h * r);
  G.setTransform(r, 0, 0, r, 0, 0); G.clearRect(0, 0, w, h); const me_ = getComputedStyle(document.body).getPropertyValue('--me') || '#62f0e0', y = h * 0.66; G.lineCap = 'round';
  const L = (a, b, c, d, t, k) => { G.strokeStyle = k; G.lineWidth = t; G.beginPath(); G.moveTo(a, b); G.lineTo(c, d); G.stroke(); }, O = (a, b, q, k) => { G.fillStyle = k; G.beginPath(); G.arc(a, b, q, 0, 7); G.fill(); };
  if (control === 'tilt') { const q = w * 0.36; L(w / 2 - q, y, w / 2 + q, y, 26, '#0b1a22'); L(w / 2, y - 24, w / 2, y + 24, 3, '#3d5a62'); O(w / 2 + st.tilt * q, y, 32, me_); O(w / 2 + st.tilt * q, y, 20, '#17303c'); text('padverb', tilt.mode === 'tilt' ? 'TILT TO WALK' : 'SLIDE TO WALK'); }
  if (control === 'swipe') { const k = flash ? Math.max(0, 1 - (Date.now() - flash.t) / 450) : 0; if (k) { const D = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[flash.d], s = 70, x = w / 2 + D[0] * (1 - k) * 60, z = y + D[1] * (1 - k) * 60; G.globalAlpha = k; L(x - D[0] * s, z - D[1] * s, x + D[0] * s, z + D[1] * s, 20, me_); for (const m of [-1, 1]) L(x + D[0] * s, z + D[1] * s, x + D[0] * 25 + D[1] * m * 45, z + D[1] * 25 + D[0] * m * 45, 20, me_); G.globalAlpha = 1; } else { G.globalAlpha = 0.5; for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) O(w / 2 + a * 70, y + b * 70, 7, '#b6cdd0'); G.globalAlpha = 1; } }
  if (control === 'aim') { const bx = from ? from.x : w / 2, by = from ? from.y : y; for (const m of [-46, 46]) O(bx + m, by, 9, '#8a5a34'); let px = bx, py = by + (from ? 0 : 6); if (from && st.hold) { px = bx + st.ax * PULL; py = by + st.ay * PULL; G.setLineDash([2, 14]); L(bx, by, bx - st.ax * PULL * 1.6, by - st.ay * PULL * 1.6, 5, '#e9fffb'); G.setLineDash([]); } for (const m of [-46, 46]) L(bx + m, by, px, py, 7, '#f4e6c4'); O(px, py, 24, me_); }
}
paintPad(); window.__pad = st; window.__tilt = tilt; show('s-join'); if (/^[A-Z]{4}$/.test($('code').value)) join();
