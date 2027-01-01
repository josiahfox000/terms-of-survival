// A phone that locks says so at once, so a robot can step in. Needs the Firebase emulators (see README).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stage } from './helpers.js';
test('locking a phone is noticed, and unlocking brings it back', { timeout: 60000, skip: !process.env.EMU }, async () => {
  const s = await stage(), tv = await s.page('tv', { width: 1280, height: 720 }, '?emu=1'); await tv.waitForTimeout(500); await tv.keyboard.press(' '); await tv.waitForFunction(() => window.__ts?.url, null, { timeout: 15000 });
  const p = await s.page('phone', { width: 390, height: 844 }, await tv.evaluate(() => window.__ts.url)); await p.click('.card[data-id=josiah]'); await p.waitForSelector('.card.mine'); const on = (v) => tv.waitForFunction((x) => window.__ts.n.people()[0]?.on === x, v, { timeout: 8000 });
  const hide = (v) => p.evaluate((x) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await hide(true); await on(false); await hide(false); await on(true); assert.equal(await p.locator('.card.mine').count(), 1); assert.deepEqual(s.errs, []); await s.close();
});
