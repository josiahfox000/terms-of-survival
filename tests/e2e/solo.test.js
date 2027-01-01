// One phone and no TV: both halves on one page, from the front door to the first trap and back from a locked phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stage, SHOT } from './helpers.js';
for (const [name, vp] of [['tall', { width: 390, height: 760 }], ['small', { width: 375, height: 553 }], ['wide', { width: 844, height: 390 }]]) test(`solo on a ${name} phone`, { timeout: 90000 }, async () => {
  const s = await stage(); try {
    const p = await s.page('solo', vp, 'play.html'), shot = (n) => p.screenshot({ path: `${SHOT}solo-${name}-${n}.png` }); await p.click('#solo'); await p.waitForSelector('#go:enabled'); await shot('start'); await p.click('#go');
    const top = p.frame({ url: /index\.html/ }); await p.waitForFunction(() => document.getElementById('low').contentDocument?.querySelector('.card')); const low = p.frame({ url: /play\.html\?/ }), N = (f) => top.waitForFunction(`(() => { const n = window.__ts?.n; return n && (${f}); })()`, null, { timeout: 30000 });
    await low.click('.card[data-id=josiah]'); await low.waitForSelector('.card.mine'); await p.waitForTimeout(300); await shot('pick'); assert.equal(await top.evaluate(() => window.__ts.n.players.size), 4);
    for (const id of ['#ready', '.card[data-id=hutch]']) { const b = await low.locator(id).boundingBox(); if (name === 'tall') assert.ok(b.y + b.height <= vp.height, `${id} is off the screen`); }
    await low.click('#ready'); await N("n.phase === 'intro'"); await top.evaluate(() => { const n = window.__ts.n; n.order[0] = window.__ts.traps.find((t) => t.id === 'trash'); }); await p.click('#skip'); await N("n.phase === 'teach'"); await low.waitForSelector('#s-pad:not([hidden])'); await p.waitForTimeout(400); await shot('rules'); await top.click('#game', { position: { x: 20, y: 20 } }); await N("n.phase === 'play'");
    for (let i = 0; i < 12; i++) { await low.dispatchEvent('#pad', 'pointerdown', { pointerId: 5 }); await p.waitForTimeout(60); } await N("n.run.actors[n.people()[0].pid].taps.length > 5"); await shot('play');
    // put the phone away for twenty seconds: nothing moved while it was gone, and nobody dropped out
    const gap = await top.evaluate(async () => { const n = window.__ts.n, real = Date.now, a = n.run.t; Date.now = () => real() + 20000; await new Promise((r) => setTimeout(r, 1500)); return { dt: n.run.t - a, phase: n.phase, on: n.people()[0].on }; }); assert.ok(gap.dt < 2.5, `the trap ran on for ${gap.dt}s`); assert.equal(gap.on, true);
    await N("n.phase === 'results'"); await low.waitForSelector('#s-wait:not([hidden])'); await p.waitForTimeout(1500); await shot('results'); await N("n.phase === 'sabotage'"); await low.waitForSelector('.vic'); await shot('snitch'); assert.equal(await p.evaluate(() => sessionStorage.getItem('ts-in')), null); assert.deepEqual(s.errs, []);
  } finally { await s.close(); }
});
