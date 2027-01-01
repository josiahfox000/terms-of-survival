// Same-browser transport (BroadcastChannel), for development and automated tests.
export async function openHost(code) {
  const ch = new BroadcastChannel('ts-' + code);
  let last = null;
  const seen = {},
    online = {};
  let onIntent = () => {},
    onPresence = () => {},
    onInput = () => {};
  const mark = (pid, on) => {
    if (online[pid] !== on) {
      online[pid] = on;
      onPresence(pid, on);
    }
  };
  ch.onmessage = ({ data: m }) => {
    if (m.k === 'pub') return;
    if (m.k === 'bye') return mark(m.pid, false);
    seen[m.pid] = Date.now();
    mark(m.pid, true);
    if (m.k === 'int') onIntent(m.pid, m.d);
    else if (m.k === 'in') onInput(m.pid, m.d);
    else if (m.k === 'hello' && last) ch.postMessage({ k: 'pub', d: last });
  };
  return {
    start() {
      let at = Date.now();
      setInterval(() => {
        const now = Date.now(), froze = now - at > 3000; at = now; // the whole page was asleep, so nobody left
        if (froze) { for (const p in seen) seen[p] = now; return; }
        for (const p in seen) if (Date.now() - seen[p] > 5000) mark(p, false);
      }, 1000);
    },
    publish(d) {
      const j = JSON.stringify(d);
      if (j !== JSON.stringify(last)) {
        last = JSON.parse(j);
        ch.postMessage({ k: 'pub', d: last });
      }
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
export async function openPlayer(code) {
  let pid = sessionStorage.getItem('ts-pid');
  if (!pid) sessionStorage.setItem('ts-pid', (pid = 'L' + Math.random().toString(36).slice(2, 10)));
  const ch = new BroadcastChannel('ts-' + code);
  let cb0 = () => {};
  ch.onmessage = ({ data: m }) => {
    if (m.k === 'pub') cb0(m.d);
  };
  setInterval(() => ch.postMessage({ k: 'beat', pid }), 1500);
  addEventListener('pagehide', () => ch.postMessage({ k: 'bye', pid }));
  return {
    pid,
    send(d) {
      ch.postMessage({ k: 'int', pid, d });
    },
    input(d) {
      ch.postMessage({ k: 'in', pid, d });
    },
    onPublic(cb) {
      cb0 = cb;
      ch.postMessage({ k: 'hello', pid });
    },
    onNet(cb) {
      cb(true);
    },
    direct: () => true,
  };
}
export const roomExists = async () => true;
