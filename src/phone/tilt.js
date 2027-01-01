// How far the phone leans, from -1 (left) to 1 (right), however you're holding it.
export const FULL = 30, DEAD = 4;
const rad = Math.PI / 180;
// beta and gamma come from the phone. Which way is down tells us the lean, even with the phone held straight up.
export function lean(beta, gamma, turned = 0) {
  const x = Math.cos(beta * rad) * Math.sin(gamma * rad), y = Math.sin(beta * rad);
  const s = turned === 90 ? y : turned === 270 || turned === -90 ? -y : Math.abs(turned) === 180 ? -x : x, d = Math.asin(Math.max(-1, Math.min(1, s))) / rad;
  return Math.abs(d) <= DEAD ? 0 : Math.sign(d) * Math.min(1, (Math.abs(d) - DEAD) / (FULL - DEAD));
}
// The sensor. mode is 'tilt' once readings arrive, and 'slider' if the phone says no or stays silent for a second.
export function createTilt(win = window, wait = 1000) {
  const t = { mode: 'slider', value: 0 }; let on = false, timer;
  const hear = (e) => { if (e.beta === null || e.gamma === null || e.gamma === undefined) return; clearTimeout(timer); t.mode = 'tilt'; t.value = lean(e.beta, e.gamma, win.screen?.orientation?.angle ?? win.orientation ?? 0); };
  // has to be called from a real tap: iPhones only ask then
  t.ask = async () => {
    if (on) return t.mode; const D = win.DeviceOrientationEvent; if (!D) return t.mode;
    try { if (D.requestPermission && (await D.requestPermission()) === 'denied') // anything but a flat no: listen, and see if readings come
       return (t.mode = 'slider'); } catch { return (t.mode = 'slider'); }
    if (on) return t.mode; on = true; win.addEventListener('deviceorientation', hear);
    return new Promise((ok) => { timer = setTimeout(() => ok(t.mode), wait); });
  };
  return t;
}
