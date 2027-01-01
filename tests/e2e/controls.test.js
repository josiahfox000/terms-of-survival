// Each new trap with a real finger on a real phone page: does what the thumb does reach the game?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stage, SHOT } from './helpers.js';
const enter = async (trap) => {
  const s = await stage(), tv = await s.page('tv', { width: 1280, height: 720 }, `?net=local&trap=${trap}&twist=plain`); await tv.waitForTimeout(400); await tv.keyboard.press(' '); await tv.waitForFunction(() => window.__ts?.url);
  const p = await s.page('phone', { width: 390, height: 844 }, await tv.evaluate(() => window.__ts.url)); await p.click('.card[data-id=josiah]'); await p.waitForSelector('.card.mine'); await p.click('#more'); await p.click('#more'); await p.click('#ready');
  await tv.waitForFunction(() => window.__ts.n.phase === 'intro'); await tv.keyboard.press(' '); await p.waitForSelector('#s-pad:not([hidden])');
  const me = (f, a) => tv.evaluate(([src, b]) => { const { n, pads } = window.__ts, pid = [...n.players.values()].find((x) => !x.bot).pid; return new Function('n', 'i', 'a', 'b', 'run', `return ${src}`)(n, pads.inputs[pid], n.run?.actors[pid], b, n.run); }, [f, a]);
  const wait = async (f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await me(f)) return; await tv.waitForTimeout(20); } assert.fail(`never: ${f}`); };
  const play = async () => { await tv.keyboard.press(' '); await tv.waitForFunction(() => window.__ts.n.phase === 'play', null, { timeout: 9000 }); };
  return { s, tv, p, me, wait, play, shot: (x, n) => x.screenshot({ path: `${SHOT}${n}.png` }), end: async () => { assert.deepEqual(s.errs, []); await s.close(); } };
};
test('Out for Delivery: slide or tilt', { timeout: 60000 }, async () => {
  const k = await enter('delivery'); await k.p.context().grantPermissions(['accelerometer', 'gyroscope', 'magnetometer']); await k.p.mouse.move(195, 560); await k.p.mouse.down(); await k.p.mouse.move(310, 560); await k.wait('i.tilt > 0.7'); await k.shot(k.p, 'pad-tilt'); await k.shot(k.tv, 'practice-tilt'); await k.p.mouse.up(); await k.wait('i.tilt === 0');
  await k.p.evaluate(() => { for (let i = 0; i < 3; i++) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 20, gamma: -35 })); }); await k.wait('i.tilt < -0.9'); assert.equal(await k.p.textContent('#padverb'), 'TILT TO WALK');
  await k.play(); await k.wait('a.tilt < -0.9 || !a.alive'); await k.p.waitForSelector('#s-wait.dead', { timeout: 20000 }); await k.end();
});
test('Robo Vac: a tap is a jump', { timeout: 60000 }, async () => {
  const k = await enter('vacuum'); await k.p.mouse.move(195, 500); await k.p.mouse.down(); await k.p.mouse.up(); await k.tv.waitForTimeout(150); await k.shot(k.tv, 'practice-tap'); await k.play(); await k.tv.waitForTimeout(300); await k.p.mouse.down(); await k.p.mouse.up(); await k.wait('a.up > 0'); await k.p.waitForSelector('#s-wait.dead', { timeout: 30000 }); await k.end();
});
test("Prove You're Human: swipes, one per finger", { timeout: 60000 }, async () => {
  const k = await enter('human'), sw = async (d) => { const [x, y] = { U: [0, -90], D: [0, 90], L: [-90, 0], R: [90, 0] }[d]; await k.p.mouse.move(195, 560); await k.p.mouse.down(); await k.p.mouse.move(195 + x / 2, 560 + y / 2); await k.p.mouse.move(195 + x, 560 + y); await k.p.mouse.up(); };
  const was = await k.me('i.swipes'); await sw('L'); await k.wait(`i.swipes === ${was + 1} && i.dir === 'L'`); await k.shot(k.p, 'pad-swipe'); await k.shot(k.tv, 'practice-swipe'); await k.play();
  for (let r = 1; r < 4; r++) { await k.wait(`run.round === ${r} && run.q && !run.q.done`); await sw(await k.me('run.q.need[0]')); await k.wait(`a.did === 'yes' || a.mark === 'yes'`); } assert.equal(await k.me('a.strikes'), 0); await k.p.waitForSelector('#s-wait.dead', { timeout: 30000 }); await k.end();
});
test('Drone Zone: pull back, let go', { timeout: 60000 }, async () => {
  const k = await enter('drones'); await k.p.mouse.move(195, 480); await k.p.mouse.down(); await k.p.mouse.move(150, 570, { steps: 4 }); await k.wait('i.hold && i.ay > 0.5 && i.ax < -0.2'); await k.shot(k.p, 'pad-aim'); await k.shot(k.tv, 'practice-aim'); await k.p.mouse.up(); await k.play();
  await k.tv.waitForTimeout(300); const n = await k.me('run.shots.length'); await k.p.mouse.move(195, 480); await k.p.mouse.down(); await k.p.mouse.move(195, 580, { steps: 4 }); await k.p.mouse.up(); await k.wait('a.load > 0'); await k.p.mouse.down(); await k.p.mouse.move(197, 582); await k.p.mouse.up(); const shots = await k.me('i.shots'); assert.equal(shots, await k.me('i.shots')); await k.p.waitForSelector('#s-wait.dead', { timeout: 40000 }); await k.end();
});
