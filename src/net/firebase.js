// Firebase Realtime Database transport. Shares Deep Spot's project and its published rules; rooms are prefixed TS- so the games never collide.
//   rooms/TS-CODE/host             uid of the TV
//   rooms/TS-CODE/public           {json} room snapshot (TV writes)
//   rooms/TS-CODE/private/{uid}    {json} direct-link answer for one phone (TV writes)
//   rooms/TS-CODE/intents/{push}   {pid, json} join / pick / ready / vote (TV reads + deletes)
//   rooms/TS-CODE/presence/{uid}   {on, in: controller string, rtc: direct-link offer} (phone writes, removed on disconnect)
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator } from 'firebase/auth';
import {
  getDatabase,
  connectDatabaseEmulator,
  ref,
  set,
  get,
  push,
  remove,
  update,
  onValue,
  onChildAdded,
  onChildChanged,
  onChildRemoved,
  onDisconnect,
  serverTimestamp,
} from 'firebase/database';
import { phoneLink, tvLinks } from './rtc.js';
let ctx;
const key = (code) => `rooms/TS-${code}`;
const oops = (what) => (e) => console.error(`Firebase refused ${what}:`, e.message);
const GONE = JSON.stringify({ g: 'ts', gone: 1 }); // left behind when the TV disconnects, so phones can say so
async function init(config) {
  if (ctx) return ctx;
  const app = initializeApp(config),
    auth = getAuth(app),
    db = getDatabase(app);
  if (new URLSearchParams(location.search).has('emu') && ['localhost', '127.0.0.1'].includes(location.hostname)) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  const user = await new Promise((resolve, reject) => {
    let tried = false;
    const off = onAuthStateChanged(auth, (u) => {
      if (u) {
        off();
        resolve(u);
      } else if (!tried) {
        tried = true;
        signInAnonymously(auth).catch(reject);
      }
    });
  });
  return (ctx = { db, uid: user.uid });
}
export async function openHost(code, config) {
  const { db, uid } = await init(config),
    room = key(code);
  const h = await get(ref(db, `${room}/host`));
  if (h.exists() && h.val() !== uid) throw new Error('room_taken');
  await set(ref(db, `${room}/host`), uid);
  await set(ref(db, `${room}/created`), serverTimestamp());
  const pub = ref(db, `${room}/public`);
  await remove(pub);
  let onIntent = () => {},
    onPresence = () => {},
    onInput = () => {},
    last = '';
  const links = tvLinks({
    sendAnswer: (pid, a) => set(ref(db, `${room}/private/${pid}`), { json: JSON.stringify(a) }),
    onData: (pid, s) => {
      heard[pid] = Date.now();
      if (!said[pid]) check(pid);
      onInput(pid, s);
    },
  });
  // A phone is here if Firebase says so, or if its direct link is still talking after its Firebase connection dropped.
  const here = new Set(),
    heard = {},
    said = {};
  const check = (pid, sure) => {
    const on = here.has(pid) || Date.now() - heard[pid] < 1500;
    if (sure || on !== !!said[pid]) onPresence(pid, (said[pid] = on));
  };
  const lastIn = {};
  const pres = (snap) => {
    const v = snap.val() || {};
    here.add(snap.key);
    check(snap.key, true);
    if (v.in && v.in !== lastIn[snap.key]) {
      lastIn[snap.key] = v.in;
      onInput(snap.key, v.in);
    }
    if (v.rtc) links.offer(snap.key, v.rtc);
  };
  return {
    publish(d) {
      const json = JSON.stringify(d);
      if (json === last) return;
      last = json;
      set(pub, { json }).catch(oops('the room update'));
    },
    links,
    start() {
      onChildAdded(ref(db, `${room}/intents`), (s) => {
        const v = s.val();
        remove(s.ref).catch(oops('a tidy-up'));
        try {
          onIntent(v.pid, JSON.parse(v.json));
        } catch {
          /* ignore a bad message */
        }
        // a message left by a phone that has since closed must not leave a ghost everyone waits for
        if (v?.pid && !here.has(v.pid)) setTimeout(() => check(v.pid, true), 5000);
      });
      onValue(ref(db, '.info/connected'), (s) => {
        if (s.val()) onDisconnect(pub).set({ json: GONE }).catch(oops('the goodbye note'));
      });
      onValue(pub, (s) => {
        if (s.val()?.json === GONE && last) set(pub, { json: last }).catch(oops('the room update'));
      });
      const P = ref(db, `${room}/presence`);
      onChildAdded(P, pres, oops('reading phones'));
      onChildChanged(P, pres);
      onChildRemoved(P, (s) => {
        here.delete(s.key);
        check(s.key);
      });
      setInterval(() => Object.keys(heard).forEach((pid) => check(pid)), 1000);
    },
    onIntent(cb) {
      onIntent = cb;
    },
    onPresence(cb) {
      onPresence = cb;
    },
    onInput(cb) {
      onInput = cb;
    },
  };
}
export async function roomExists(code, config) {
  const { db } = await init(config);
  return (await get(ref(db, `${key(code)}/host`))).exists();
}
export async function openPlayer(code, config) {
  const { db, uid } = await init(config),
    room = key(code),
    me = ref(db, `${room}/presence/${uid}`);
  let link = null,
    offer = null,
    dbState = '',
    lastIn = '',
    lastAt = 0,
    timer = null,
    pend = null,
    connected = false,
    first = true,
    closed = false,
    gone = false,
    onNet = () => {};
  const offs = [],
    write = (v) => closed || gone || update(me, { on: true, ...v }).catch(oops('this phone'));
  // "at" makes every hello a change, so the TV always hears it
  const hello = () => {
    if (closed || gone) return;
    const v = { on: true, at: Date.now() };
    if (offer) v.rtc = offer;
    if (pend) v.in = pend;
    set(me, v).catch(oops('this phone'));
  };
  offs.push(
    onValue(ref(db, '.info/connected'), (s) => {
      connected = s.val() === true;
      onNet(connected);
      if (!connected) return;
      onDisconnect(me).remove().then(hello).catch(oops('this phone'));
      if (!first && !link.isOpen()) link.redial();
      first = false;
    }),
  );
  link = phoneLink({
    sendOffer: (o) => {
      offer = o;
      write({ rtc: o });
    },
    onAnswer: (cb) => offs.push(onValue(ref(db, `${room}/private/${uid}`), (s) => s.val() && cb(JSON.parse(s.val().json)))),
  });
  const viaDb = (str) => {
    pend = str;
    const go = () => {
      timer = null;
      if (!connected) return; // on reconnecting, hello() sends the newest one instead of a backlog
      if (pend && pend !== lastIn) {
        lastIn = pend;
        lastAt = Date.now();
        write({ in: pend });
      }
    };
    const wait = 33 - (Date.now() - lastAt);
    if (wait <= 0) {
      clearTimeout(timer);
      go();
    } else if (!timer) timer = setTimeout(go, wait);
  };
  // The same phone in two tabs (scanned the code twice) would fight itself over the link: the newest tab wins.
  // The older one goes quiet, leaving the entry they share alone.
  let onRoom = () => {};
  const tabs = window.BroadcastChannel && new BroadcastChannel('ts-tabs');
  if (tabs) {
    tabs.postMessage(uid);
    tabs.onmessage = ({ data }) => {
      if (data !== uid || closed) return;
      onRoom({ g: 'ts', taken: 1 });
      closed = true;
      tabs.close();
      clearTimeout(timer);
      link.close();
      for (const off of offs) off();
      onDisconnect(me).cancel().catch(oops('this phone'));
    };
  }
  return {
    // the screen went dark or another app is in front: say so now, because a sleeping phone can't
    away(v) {
      if (closed || v === gone) return;
      gone = v;
      if (v) remove(me).catch(oops('this phone'));
      else hello();
    },
    pid: uid,
    send(m) {
      push(ref(db, `${room}/intents`), { pid: uid, json: JSON.stringify(m) }).catch(oops('a tap'));
    },
    // Direct link first. Through Firebase, only send changes, plus twice a second while the stick is held.
    input(str, repeat) {
      if (link.send(str)) {
        dbState = '';
        return;
      }
      const state = str.slice(str.indexOf('|'));
      if (repeat && state === dbState && (state.startsWith('|0|0|') || Date.now() - lastAt < 500)) return;
      dbState = state;
      viaDb(str);
    },
    onPublic(cb) {
      onRoom = cb;
      const got = (s) => {
        if (!s.val()) return;
        const d = JSON.parse(s.val().json);
        // The TV thinks we left, but we're here: an old connection or another tab timed out and took our entry with it.
        if (connected && d.players?.some((p) => p.pid === uid && !p.on)) hello();
        cb(d);
      };
      offs.push(onValue(ref(db, `${room}/public`), got, oops('reading the room')));
    },
    onNet(cb) {
      onNet = cb;
      cb(connected);
    },
    direct: () => link.isOpen(),
  };
}
