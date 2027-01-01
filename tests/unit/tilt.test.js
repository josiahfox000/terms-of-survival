import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lean, createTilt } from '../../src/phone/tilt.js';
test('4 degrees is nothing and 30 is everything, flat or held up', () => { assert.equal(lean(0, 4), 0); assert.ok(lean(0, 30) > 0.999); assert.ok(lean(0, -30) < -0.999); assert.ok(lean(0, 17) > 0.4 && lean(0, 17) < 0.6); assert.ok(lean(45, 50) > 0.9); assert.equal(lean(88, 20), 0); assert.ok(lean(30, 0, 90) > 0.9); });
const fake = (perm, ev) => { let f; const w = { screen: { orientation: { angle: 0 } }, DeviceOrientationEvent: perm ? { requestPermission: async () => perm } : {}, addEventListener: (_, h) => { f = h; if (ev) setTimeout(() => h(ev), 1); } }; return w; };
test('a phone that says no, or never answers, gets the slider', async () => {
  assert.equal(await createTilt(fake('denied', { beta: 0, gamma: 30 }), 20).ask(), 'slider'); assert.equal(await createTilt(fake('granted', null), 20).ask(), 'slider'); assert.equal(await createTilt(fake(null, { beta: null, gamma: null }), 20).ask(), 'slider');
  const u = createTilt(fake('prompt', { beta: 0, gamma: 30 }), 20); u.ask(); await new Promise((r) => setTimeout(r, 10)); assert.equal(u.mode, 'tilt');
  const t = createTilt(fake('granted', { beta: 0, gamma: 30 }), 20); t.ask(); await new Promise((r) => setTimeout(r, 10)); assert.equal(t.mode, 'tilt'); assert.ok(t.value > 0.99);
});
