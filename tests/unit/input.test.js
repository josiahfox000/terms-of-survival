import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack, createPads, blank, HOLD_MS } from '../../src/net/input.js';
const m = (o) => pack({ ...blank(), ...o });
test('what goes in comes out', () => { const s = { seq: 9, hold: 1, taps: 4, tilt: -0.5, swipes: 2, dir: 'L', ax: 0.25, ay: -1, shots: 7 }; assert.deepEqual(unpack(pack(s)), s); });
test('junk is ignored', () => { for (const j of ['', 'junk', '1|2', '1|0|x|0|0|0|0|0|0', '1|0|0|0|0|9|0|0|0', '1|0||0|0|0|0|0|0', '1|0|-4|0|0|0|0|0|0']) assert.equal(unpack(j), null, j); });
test('the first message is a starting point, and repeats or late ones change nothing', () => {
  const p = createPads(); p.take('a', m({ seq: 5, taps: 40 }), 0); assert.equal(p.inputs.a.taps, 0);
  p.take('a', m({ seq: 6, taps: 42 }), 0); p.take('a', m({ seq: 6, taps: 50 }), 0); p.take('a', m({ seq: 4, taps: 60 }), 0); assert.equal(p.inputs.a.taps, 2);
});
test('a phone reload never presses by itself', () => { const p = createPads(); p.take('a', m({ seq: 1 }), 0); p.take('a', m({ seq: 2, taps: 9 }), 0); p.take('a', m({ seq: 900, taps: 0 }), 0); assert.equal(p.inputs.a.taps, 9); p.take('a', m({ seq: 901, taps: 1 }), 0); assert.equal(p.inputs.a.taps, 10); });
test('a silent phone lets go', () => { const p = createPads(); p.take('a', m({ seq: 1, hold: 1, tilt: 1 }), 0); p.tick(HOLD_MS - 1); assert.equal(p.inputs.a.hold, 1); p.tick(HOLD_MS + 1); assert.equal(p.inputs.a.hold, 0); assert.equal(p.inputs.a.tilt, 0); });
