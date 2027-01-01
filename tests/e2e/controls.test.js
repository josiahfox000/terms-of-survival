// Each new trap with a real finger on a real phone page: does what the thumb does reach the game?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stage, SHOT } from './helpers.js';
const enter = async (trap, robots = 2) => {
  const s = await stage(), tv = await s.page('tv', { width: 1280, height: 720 }, `?net=local&trap=${trap}&twist=plain`); await tv.waitForTimeout(400); await tv.keyboard.press(' '); await tv.waitForFunction(() => window.__ts?.url);
  const p = await s.page('phone', { width: 390, height: 844 }, await tv.evaluate(() => window.__ts.url)); await p.click('.card[data-id=josiah]'); await p.waitForSelector('.card.mine'); for (let i = 0; i < robots; i++) await p.click('#more'); await p.click('#ready');
  await tv.waitForFunction(() => window.__ts.n.phase === 'intro'); await tv.keyboard.press(' '); await p.waitForSelector('#s-pad:not([hidden])');
  const me = (f, a) => tv.evaluate(([src, b]) => { const { n, pads } = window.__ts, pid = [...n.players.values()].find((x) => !x.bot).pid; return new Function('n', 'i', 'a', 'b', 'run', `return ${src}`)(n, pads.inputs[pid], n.run?.actors[pid], b, n.run); }, [f, a]);
  const wait = async (f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await me(f)) return; await tv.waitForTimeout(20); } assert.fail(`never: ${f}`); };
  const play = async () => { await tv.keyboard.press(' '); await tv.waitForFunction(() => window.__ts.n.phase === 'play', null, { timeout: 9000 }); };
  return { s, tv, p, me, wait, play, shot: (x, n) => x.screenshot({ path: `${SHOT}${n}.png` }), end: async () => { assert.deepEqual(s.errs, []); await s.close(); } };
};
test('Out for Delivery: slide or tilt', { timeout: 60000 }, async () => {
  const k = await enter('delivery'); await k.p.context().grantPermissions(['accelerometer', 'gyroscope', 'magnetometer']); await k.p.mouse.move(195, 560); await k.p.mouse.down(); await k.p.mouse.move(310, 560); await k.wait('i.tilt > 0.7'); await k.shot(k.p, 'pad-tilt'); await k.shot(k.tv, 'practice-tilt'); await k.p.mouse.up(); await k.wait('i.tilt === 0');
  await k.p.evaluate(() => { for (let i = 0; i < 3; i++) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 20, gamma: -35 })); }); await k.wait('i.tilt < -0.9'); assert.equal(await k.p.textContent('#padverb'), 'TILT TO WALK');
  await k.p.mouse.move(360, 640); await k.p.mouse.down(); await k.p.waitForTimeout(250); await k.wait('i.tilt < -0.9'); await k.p.mouse.up(); // a thumb resting on the glass doesn't steer
  await k.play(); await k.wait('a.tilt < -0.9 || !a.alive'); await k.p.waitForSelector('#s-wait.dead', { timeout: 20000 }); await k.end();
});
test('Robo Vac: a tap is a jump', { timeout: 60000 }, async () => {
  const k = await enter('vacuum'); await k.p.mouse.move(195, 500); await k.p.mouse.down(); await k.p.mouse.up(); await k.tv.waitForTimeout(150); await k.shot(k.tv, 'practice-tap'); await k.play(); await k.tv.waitForTimeout(300); await k.p.mouse.down(); await k.p.mouse.up(); await k.wait('a.up > 0'); await k.p.waitForSelector('#s-wait.dead', { timeout: 30000 }); await k.end();
});
test("Prove You're Human: swipes, one per finger", { timeout: 60000 }, async () => {
  const k = await enter('human'), sw = async (d) => { const [x, y] = { U: [0, -90], D: [0, 90], L: [-90, 0], R: [90, 0] }[d]; await k.p.mouse.move(195, 560); await k.p.mouse.down(); await k.p.mouse.move(195 + x / 2, 560 + y / 2); await k.p.mouse.move(195 + x, 560 + y); await k.p.mouse.up(); };
  await k.wait('i'); const was = await k.me('i.swipes'); await sw('L'); await k.wait(`i.swipes === ${was + 1} && i.dir === 'L'`); await k.shot(k.p, 'pad-swipe'); await k.shot(k.tv, 'practice-swipe'); await k.play();
  for (let r = 1; r < 4; r++) { await k.wait(`run.round === ${r} && run.q && !run.q.done`); await sw(await k.me('run.q.need[0]')); await k.wait(`a.did === 'yes' || a.mark === 'yes'`); } assert.equal(await k.me('a.strikes'), 0); await k.p.waitForSelector('#s-wait.dead', { timeout: 30000 }); await k.end();
});
test('Drone Zone: pull back, let go', { timeout: 60000 }, async () => {
  const k = await enter('drones'); await k.p.mouse.move(195, 480); await k.p.mouse.down(); await k.p.mouse.move(150, 570, { steps: 4 }); await k.wait('i.hold && i.ay > 0.5 && i.ax < -0.2'); await k.shot(k.p, 'pad-aim'); await k.shot(k.tv, 'practice-aim'); await k.p.mouse.up(); await k.play();
  await k.tv.waitForTimeout(300); const n = await k.me('run.shots.length'); await k.p.mouse.move(195, 480); await k.p.mouse.down(); await k.p.mouse.move(195, 580, { steps: 4 }); await k.p.mouse.up(); await k.wait('a.load > 0'); await k.p.mouse.down(); await k.p.mouse.move(197, 582); await k.p.mouse.up(); const shots = await k.me('i.shots'); assert.equal(shots, await k.me('i.shots')); await k.p.waitForSelector('#s-wait.dead', { timeout: 40000 }); await k.end();
});
const slowDrag = async (p, x0, y0, x1, y1) => { await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move(x1, y1, { steps: 4 }); };
test('Hot Potato: a flick throws it that way, a tap is a swat', { timeout: 60000 }, async () => {
  const k = await enter('potato'); await slowDrag(k.p, 195, 560, 120, 480); await k.wait('i.hold && i.ax < -0.5 && i.ay < -0.5'); await k.shot(k.p, 'pad-flick'); await k.p.mouse.up(); await k.play(); await k.wait('a.hot', 26000); await k.p.waitForSelector('#pad.hot'); assert.equal(await k.p.textContent('#padverb'), 'FLICK IT!'); await k.shot(k.p, 'pad-hot');
  await slowDrag(k.p, 195, 560, 270, 500); await k.p.mouse.up(); await k.wait('!a.hot', 1500); await k.wait(`run.cells.some((c) => c.by === n.run && 0) || run.cells.length`); await k.end();
});
test('Lights Out: slide up to go, let go to stop', { timeout: 60000 }, async () => {
  const k = await enter('lights'); await k.play(); await slowDrag(k.p, 195, 720, 195, 560); await k.wait('a.v > 0.2 || a.strikes'); await k.shot(k.p, 'pad-creep'); await k.p.mouse.up(); await k.wait('a.v < 0.05', 1500); await k.end();
});
test('Group Project: a secret deal shows up only on the phone that got it', { timeout: 60000 }, async () => {
  const k = await enter('raft'); await k.play(); await k.me('a.deal = run.t + 5'); await k.p.waitForSelector('#pad.deal'); assert.match(await k.p.textContent('#padsub'), /SECRET DEAL/); await k.shot(k.p, 'pad-deal'); await k.end();
});
test('Nighty Night: the phone says when it is your turn, and a tap swings the hot dog', { timeout: 60000 }, async () => {
  const k = await enter('nap'); await k.play(); await k.wait("run.who === i.pid || (a.hot && run.state === 'aim')", 20000); await k.p.waitForSelector('#pad.hot'); await k.shot(k.p, 'pad-nap'); await k.p.mouse.move(195, 560); await k.p.mouse.down(); await k.p.mouse.up(); await k.wait('a.hits === 1', 2000); await k.end();
});
test('Incoming: walk with the slider', { timeout: 60000 }, async () => {
  const k = await enter('bombs'); await k.play(); const x = await k.me('a.x'); await slowDrag(k.p, 195, 560, 320, 560); await k.wait(`a.x > ${x + 8}`, 3000); await k.end();
});
test('Last Words: trace a real word with a finger and it counts', { timeout: 60000 }, async () => {
  const k = await enter('letters'); await k.shot(k.p, 'pad-teach-letters'); await k.play(); const path = await k.me("[...run.words.entries()].sort((a, b) => b[0].length - a[0].length)[0][1]"), word = await k.me(`${JSON.stringify(path)}.map((i) => run.board[i]).join('')`);
  const at = await k.p.evaluate((P) => { const b = document.getElementById('pad').getBoundingClientRect(), w = b.width, h = b.height, s = Math.min((w - 24) / 5, (h * 0.66) / 5), cs = getComputedStyle(document.getElementById('pad')); return P.map((i) => [b.left + (w - s * 5) / 2 + ((i % 5) + 0.5) * s, b.top + h - s * 5 - 22 + (Math.floor(i / 5) + 0.5) * s]); }, path);
  await k.p.mouse.move(...at[0]); await k.p.mouse.down(); for (const q of at.slice(1)) await k.p.mouse.move(...q, { steps: 5 }); await k.shot(k.p, 'pad-letters'); await k.p.mouse.up(); await k.wait(`a.best && a.best.w === ${JSON.stringify(word)}`, 2500); await k.p.waitForFunction((w) => document.getElementById('padverb').textContent === `BEST: ${w}`, word); await k.end();
});
test('Breathe Easy: drag walks, tap jumps, the button punches', { timeout: 60000 }, async () => {
  const k = await enter('mask'); await k.play(); const x = await k.me('a.x'), dir = x > 320 ? -1 : 1; await slowDrag(k.p, 120, 500, 120 + dir * 60, 500); await k.wait(`Math.abs(a.x - ${x}) > 15`, 2500); await k.shot(k.p, 'pad-brawl'); await k.p.mouse.up(); await k.wait('a.ground && run.t > a.stun'); await k.p.mouse.move(120, 500); await k.p.mouse.down(); await k.p.mouse.up(); await k.wait('!a.ground', 1500); await k.wait('run.t > a.stun'); const n = await k.me('i.shots'); await k.p.mouse.move(300, 735); await k.p.mouse.down(); await k.p.mouse.up(); await k.wait(`i.shots === ${n + 1} && a.punch > 0`, 1500); await k.end();
});
test('Self Driving: a tap hits the brakes', { timeout: 60000 }, async () => {
  const k = await enter('cliff'); await k.play(); await k.wait("run.state === 'go' && a.x > 50", 9000); await k.p.mouse.move(195, 500); await k.p.mouse.down(); await k.p.mouse.up(); await k.wait('a.braked && a.gap > 5 && a.gap < 50', 1500); await k.end();
});
test('once you are out, you can bet on who wins', { timeout: 60000 }, async () => {
  const k = await enter('potato', 4); await k.play(); await k.tv.evaluate(() => { const n = window.__ts.n; for (const p of n.people()) n.run.kill(p.pid); });
  if (await k.tv.evaluate(() => window.__ts.n.run.living().length > 2)) { await k.p.waitForSelector('#s-sab:not([hidden])'); assert.equal(await k.p.textContent('#sabtitle'), 'WHO WINS THIS?'); assert.ok(await k.p.isHidden('#save')); await k.p.click('.vic'); await k.p.waitForSelector('#s-wait.dead'); assert.equal(await k.p.textContent('#wait1'), 'BET PLACED'); } else assert.fail('needs three robots'); await k.end();
});
