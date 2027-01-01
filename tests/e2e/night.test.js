// A whole night on the real pages: one TV, three phones and a robot, joined by the same-browser link (EMU=1: the Firebase emulators, with the real rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stage, SHOT } from './helpers.js';
test('join, play both traps, sabotage, finish, play again', { timeout: 120000 }, async () => {
  const s = await stage(), shot = (p, n) => p.screenshot({ path: `${SHOT}${n}.png` });
  try {
    const tv = await s.page('tv', { width: 1280, height: 720 }, process.env.EMU ? '?emu=1' : '?net=local'); await tv.evaluate(() => ((window.__sang = []), (window.__said = []))); await tv.waitForTimeout(500); await shot(tv, 'title'); await tv.keyboard.press(' ');
    await tv.waitForFunction(() => window.__ts?.url); const url = await tv.evaluate(() => window.__ts.url), phase = () => tv.evaluate(() => window.__ts.n.phase);
    const until = (ph) => tv.waitForFunction((x) => window.__ts.n.phase === x, ph, { timeout: 70000 });
    const phones = []; for (const [i, who] of ['josiah', 'chloe', 'hutch'].entries()) { const p = await s.page('phone' + i, { width: 390, height: 844 }, url); phones.push(p); await p.click(`.card[data-id=${who}]`); await p.waitForSelector(`.card.mine[data-id=${who}]`); }
    await phones[0].click('#more'); await tv.waitForFunction(() => window.__ts.n.players.size === 4); await shot(phones[0], 'phone-pick'); await shot(tv, 'lobby');
    for (const p of phones) await p.click('#ready'); await until('intro'); await tv.evaluate(() => { const n = window.__ts.n; n.order = ['smile', 'trash'].map((id) => window.__ts.traps.find((t) => t.id === id)); n.rounds = 2; }); await tv.waitForTimeout(6500); await shot(tv, 'intro');
    let pics = true;
    for (let round = 0; round < 2; round++) {
      if (!round) await tv.keyboard.press(' '); await until('teach'); await phones[0].waitForSelector('#s-pad:not([hidden])'); await shot(phones[0], 'phone-pad' + round); await shot(tv, 'teach' + round); await tv.keyboard.press(' '); await until('play');
      const id = await tv.evaluate(() => window.__ts.n.trap.id);
      // phone 0 plays; the others do the wrong thing and die
      for (const p of phones) await p.dispatchEvent('#pad', 'pointerdown', { pointerId: 5 });
      if (id === 'trash') {
        for (let i = 0; i < 9; i++) { await phones[0].dispatchEvent('#pad', 'pointerdown', { pointerId: 5 }); await phones[0].waitForTimeout(70); }
        await tv.waitForFunction(() => { const n = window.__ts.n, w = (x) => n.run.actors[[...n.players.values()].find((p) => p.who === x).pid].taps.length; return w('josiah') > 5 && w('josiah') > w('chloe'); }, null, { timeout: 3000 });
      }
      await phones[1].waitForSelector('#s-wait.dead', { timeout: 30000 }); await shot(phones[1], 'phone-dead' + round); await shot(tv, 'dying' + round);
      await until('results'); await tv.waitForTimeout(2200); await shot(tv, 'results' + round); await shot(phones[0], 'phone-place' + round); await tv.keyboard.press(' '); await until('map'); await tv.waitForTimeout(1900); await shot(tv, 'map' + round);
      if (!round) { await until('sabotage'); await phones[0].waitForSelector('.vic'); await shot(phones[0], 'phone-sab'); await shot(tv, 'sabotage'); for (const p of phones) await p.click('.vic'); await until('sabshow'); await tv.waitForTimeout(700); await shot(tv, 'hit-a'); await tv.waitForTimeout(750); await shot(tv, 'hit-b'); }
    }
    await tv.waitForFunction(() => ['ending', 'mashoff'].includes(window.__ts.n.phase), null, { timeout: 20000 }); if ((await phase()) === 'mashoff') await shot(tv, 'mash'); await until('ending'); await tv.waitForTimeout(3300); await shot(tv, 'ending'); await shot(phones[0], 'phone-end');
    await phones[0].click('#again'); await until('lobby'); assert.equal(await tv.evaluate(() => window.__ts.n.players.size), 4); assert.deepEqual(s.errs, []);
    const sang = await tv.evaluate(() => window.__sang); for (const k of ['lobby', 'tiptoe', 'hurry', 'trail', 'win']) assert.ok(sang.includes(k), `never heard ${k}: ${sang}`);
    const said = await tv.evaluate(() => window.__said); for (const k of ['intro-0', 'intro-1', /^double-\d/, /^smile-/, /^trash-/, /^zap-\d+-/, /^(ash|pancake)-\d+-/, /^ending-\d+-/]) assert.ok(said.some((f) => (k.test ? k.test(f) : k === f)), `Poppy never said ${k}: ${said}`);
  } finally { await s.close(); }
});
