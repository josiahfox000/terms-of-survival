// The phone: join, pick who you are, then be whatever controller the trap needs.
import { openPlayer, roomExists } from '../net/index.js';
import { pack, blank } from '../net/input.js';
import { FAMILY, byId } from '../core/family.js';
import { trapById } from '../core/traps/index.js';
import { createTalker } from '../core/lines.js';
const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), say = createTalker();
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
  b.onclick = () => { if (me && !me.ready) net.send({ t: 'pick', who: f.id }); }; $('grid').append(b);
}
$('ready').onclick = () => { if (me?.who) net.send({ t: 'ready', on: !me.ready }); };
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
  if (['teach', 'count', 'play'].includes(ph)) { if (me.out) return wait('YOU DIED', deadLine, true); if (me.safe) return wait('YOU MADE IT!', 'Watch everybody else sweat'); return pad(T.control, T.verb, ph === 'teach' ? 'Try it now' : ph === 'count' ? 'Get ready...' : me.hit ? 'LAST CHANCE!' : r.twist || ''); }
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
function letGo() { fingers.clear(); P.classList.remove('down'); if (st.hold) { st.hold = 0; send(); } }
P.addEventListener('pointerdown', (e) => { e.preventDefault(); fingers.add(e.pointerId); try { P.setPointerCapture(e.pointerId); } catch { /* fine */ } if (control === 'mash') st.taps++; if (control === 'hold') st.hold = 1; P.classList.add('down'); send(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) P.addEventListener(t, (e) => { fingers.delete(e.pointerId); if (!fingers.size) letGo(); });
// Phones sometimes swallow a lifted finger. The live touch list is the truth, so a lost one can't leave you running.
for (const t of ['touchend', 'touchcancel']) document.addEventListener(t, (e) => { if (!e.touches.length) letGo(); });
P.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
let was = false; setInterval(() => { const on = !$('s-pad').hidden && !!net; if (on) { st.seq++; net.input(pack(st), was); } was = on; }, 50);
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
const save = () => keep('ts-n', `${st.taps}|${st.swipes}|${st.shots}`);
addEventListener('pagehide', save); addEventListener('blur', letGo);
let lock, at = 0; async function wake() { at = Date.now(); try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); letGo(); } else if (net) wake(); });
addEventListener('pointerup', () => { if (net && (!lock || lock.released) && Date.now() - at > 5000) wake(); });
window.__pad = st; show('s-join'); if (/^[A-Z]{4}$/.test($('code').value)) join();
