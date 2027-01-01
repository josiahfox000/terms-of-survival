import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAMILY } from '../../src/core/family.js';
import { renderPerson } from '../../src/tv/sprite.js';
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
