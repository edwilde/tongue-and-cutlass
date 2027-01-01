import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOM_TUNES, TUNES, chord, melody, midi, playBar } from '../js/data/tunes.js';
import { SCENES } from '../js/art/scenes.js';

/** Every section of every tune, with a label. */
const sections = Object.entries(TUNES).flatMap(([id, t]) => [[`${id} verse`, t.verse], [`${id} chorus`, t.chorus]]);

test('note and chord names are read correctly', () => {
  assert.deepEqual(['A4', 'C4', 'F#5', 'Bb4'].map(midi), [69, 60, 78, 70]);
  assert.deepEqual(chord('Am'), { root: 9, notes: [0, 3, 7] });
  assert.deepEqual(chord('Bb'), { root: 10, notes: [0, 4, 7] });
  assert.deepEqual(melody('A4:3 -:5 C5:8'), [[0, 3, 69], [8, 8, 72]]);
});

test('every melody bar is exactly sixteen sixteenths, and each section has eight bars', () => {
  for (const [label, s] of sections) {
    assert.equal(s.melody.length, 8, label);
    assert.equal(s.chords.split(' ').length, 8, label);
    s.melody.forEach((bar, i) => assert.equal(bar.split(' ').reduce((n, t) => n + Number(t.split(':')[1]), 0), 16, `${label} bar ${i + 1}`));
  }
});

test('every bar opens on a note of its chord, and long notes belong to it', () => {
  for (const [label, s] of sections) {
    s.melody.forEach((bar, i) => {
      const { root, notes } = chord(s.chords.split(' ')[i]);
      for (const [at, length, note] of melody(bar)) {
        if (at === 0 || length >= 6) assert.ok(notes.includes((note - root + 120) % 12), `${label} bar ${i + 1}, sixteenth ${at}`);
      }
    });
  }
});

test('the band plays a one drop: chords off the beat, kick and rim together on two and four', () => {
  const bar = playBar(TUNES.title, 0);
  /** List when a part plays. */
  const when = (part) => [...new Set(bar.filter((e) => e.part === part).map((e) => e.at))];
  assert.deepEqual(when('skank'), [2, 6, 10, 14]);
  assert.deepEqual(when('kick'), [4, 12]);
  assert.deepEqual(when('rim'), [4, 12]);
});

test('a tune runs verse, verse, chorus, verse, then repeats', () => {
  const t = TUNES.cove;
  /** List the melody notes of a bar. */
  const lead = (n) => playBar(t, n).filter((e) => e.part === 'lead').map((e) => e.note);
  for (const n of [0, 8, 24, 32]) assert.deepEqual(lead(n), melody(t.verse.melody[0]).map((e) => e[2]));
  assert.deepEqual(lead(16), melody(t.chorus.melody[0]).map((e) => e[2]));
});

test('every room has a tune', () => {
  for (const s of SCENES) assert.ok(TUNES[ROOM_TUNES[s.id]], s.id);
});
