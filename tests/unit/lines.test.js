import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { LINES, clips, createTalker } from '../../src/core/lines.js';
import { FAMILY } from '../../src/core/family.js';
import { TRAPS } from '../../src/core/traps/index.js';
test('every line Poppy has is recorded', () => { const miss = clips().filter(([f]) => !existsSync(`web/voice/${f}.mp3`) || statSync(`web/voice/${f}.mp3`).size < 3000); assert.deepEqual(miss.map((m) => m[0]), []); });
test('every trap, twist and death has something to say', () => { for (const T of TRAPS) { assert.ok(LINES[T.death].length >= 3); for (const w of T.twists) assert.ok(LINES[`${T.id}-${w.id}`], `${T.id}-${w.id}`); } });
test('a talker uses every line before repeating, and only asks for recordings that exist', () => {
  const say = createTalker(), all = new Set(clips().map((c) => c[0])), got = new Set();
  for (let i = 0; i < LINES.ash.length; i++) got.add(say('ash', 'Hutch').file); assert.equal(got.size, LINES.ash.length);
  for (const k of Object.keys(LINES)) for (const f of FAMILY) assert.ok(all.has(say(k, f.name).file)); assert.equal(say('nope'), null);
});
