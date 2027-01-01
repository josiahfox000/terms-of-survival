import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, TRAP_SONG, STEPS, notesAt, pick } from '../../src/core/songs.js';
import { TRAPS } from '../../src/core/traps/index.js';
test('every song is written out properly, and every trap has one', () => {
  for (const [k, s] of Object.entries(SONGS)) { for (const p of ['bass', 'kick', 'snare', 'hat', 'arp']) assert.equal(s[p].length, 16, `${k} ${p}`); for (const l of s.lead) { assert.equal(l.length, 32, `${k} lead ${l}`); assert.match(l, /^[0-9a-e][0-9a-e.-]*$/); } for (const c of s.chords) assert.equal(c.split(' ').length, 4); for (let i = 0; i < STEPS; i++) for (const n of notesAt(k, i)) if (n.f) assert.ok(n.f > 25 && n.f < 3000, `${k} ${n.v} ${n.f}`); }
  for (const t of TRAPS) assert.ok(SONGS[TRAP_SONG[t.id]], t.id);
});
// on a long note that starts a bar, the tune should belong to the chord under it
test('long notes on the downbeat fit their chord', () => { for (const [k, s] of Object.entries(SONGS)) s.lead.forEach((l, B) => s.chords[B].split(' ').forEach((c, bar) => { const at = bar * 8, d = parseInt(l[at], 16); if (Number.isNaN(d) || l.slice(at + 1, at + 4) !== '---') return; assert.ok([0, 2, 4, 6].includes((((d - Number(c)) % 7) + 7) % 7), `${k} part ${B} bar ${bar}: ${d} over ${c}`); })); });
test('Smile! is musical statues, and the end of a round speeds up', () => {
  const run = { eye: { s: 'watch' }, actors: { a: 1, b: 1, c: 1 }, living: () => ['a', 'b', 'c'] }, n = { phase: 'play', trap: { id: 'smile' }, run }; assert.ok(pick(n).stop); run.eye.s = 'away'; assert.ok(!pick(n).stop); assert.ok(!pick(n).fast); run.living = () => ['a', 'b']; assert.ok(pick(n).fast); assert.equal(pick(n, true), null); assert.equal(pick({ phase: 'ending' }).song, 'win');
});
