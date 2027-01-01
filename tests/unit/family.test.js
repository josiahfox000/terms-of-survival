import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAMILY } from '../../src/core/family.js';
import { renderPerson, POSES } from '../../src/tv/sprite.js';
test('the eight are there, in order, each with a color and a sabotage move', () => {
  assert.deepEqual(FAMILY.map((f) => f.id), ['josiah', 'paige', 'rachel', 'jackson', 'benji', 'chloe', 'juliet', 'hutch']);
  assert.equal(new Set(FAMILY.map((f) => f.color)).size, 8);
  for (const f of FAMILY) assert.ok(f.name && f.sab);
});
test('everybody draws, stands on the ground and is tall enough to read', () => {
  for (const f of FAMILY) {
    const s = renderPerson(f.id, 'stand');
    let top = s.h, bottom = 0;
    for (let i = 3; i < s.data.length; i += 4) if (s.data[i]) { const y = ((i / 4) | 0) / s.w | 0; top = Math.min(top, y); bottom = Math.max(bottom, y); }
    assert.ok(bottom - top >= 36, f.id);
    assert.ok(Math.abs(bottom - s.oy) <= 1, `${f.id} feet`);
    assert.ok(top > 0, `${f.id} is cut off`);
  }
});
test('everybody fits in the box in every pose', () => {
  for (const f of FAMILY) for (const pose of Object.keys(POSES)) for (const t of [0, 0.1, 0.2, 0.35]) {
    const s = renderPerson(f.id, pose, t);
    for (let x = 0; x < s.w; x++) for (const y of [0, s.h - 1]) assert.equal(s.data[(y * s.w + x) * 4 + 3], 0, `${f.id} ${pose}`);
    for (let y = 0; y < s.h; y++) for (const x of [0, s.w - 1]) assert.equal(s.data[(y * s.w + x) * 4 + 3], 0, `${f.id} ${pose}`);
  }
});
