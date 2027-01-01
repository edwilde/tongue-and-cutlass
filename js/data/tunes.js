/** Bass riffs for one bar: [sixteenth, length, semitones above the chord root, or 3 for its third]. */
const BASS = {
  roots: [[0, 3, 0], [3, 1, 0], [4, 2, 3], [6, 3, 7], [10, 2, 7], [12, 2, 3], [14, 2, 0]],
  drop: [[2, 2, 0], [4, 3, 0], [8, 2, 7], [10, 2, 3], [12, 3, 0]],
  walk: [[0, 2, 0], [4, 2, 3], [6, 2, 7], [8, 2, 12], [10, 2, 7], [12, 2, 3], [14, 1, 7]],
  march: [[0, 2, 0], [2, 1, 0], [4, 2, 0], [7, 1, 7], [8, 2, 0], [10, 1, 0], [12, 2, 3], [14, 2, 7]],
};

/**
 * Every tune is 32 bars: the verse twice, the chorus, then the verse again.
 * A melody bar is sixteen sixteenths, written as note:length, with - for a rest.
 */
export const TUNES = {
  title: {
    name: 'Last Boat to Nowhere', bpm: 76, lead: 'reed', bass: BASS.roots, drums: 'drop',
    verse: {
      chords: 'Am G Am Em F G Am Am',
      melody: [
        'A4:3 B4:1 C5:2 E5:4 D5:2 C5:2 A4:2', 'B4:3 C5:1 D5:2 G4:6 -:4',
        'A4:3 B4:1 C5:2 E5:4 G5:2 E5:2 D5:2', 'E5:2 D5:2 B4:8 -:4',
        'C5:3 C5:1 A4:2 F5:4 E5:2 D5:2 C5:2', 'D5:3 E5:1 D5:2 B4:4 G4:2 A4:2 B4:2',
        'C5:2 B4:2 A4:2 E5:4 C5:2 B4:2 G4:2', 'A4:10 -:6',
      ],
    },
    chorus: {
      chords: 'F C G Am F C E E',
      melody: [
        'A5:4 G5:2 F5:4 C5:2 D5:2 F5:2', 'E5:6 G5:6 -:4',
        'D5:4 E5:2 D5:4 B4:2 C5:2 D5:2', 'E5:6 C5:2 A4:4 -:4',
        'A5:4 G5:2 F5:4 C5:2 D5:2 F5:2', 'G5:4 E5:2 C5:6 -:4',
        'B4:2 C5:2 D5:2 E5:4 D5:2 C5:2 B4:2', 'G#4:4 B4:4 E5:4 -:4',
      ],
    },
  },
  quay: {
    name: 'Rum and Regret', bpm: 80, lead: 'melodica', bass: BASS.walk, drums: 'drop',
    verse: {
      chords: 'Dm C Dm Am Bb C Dm Dm',
      melody: [
        'D5:2 -:2 D5:2 F5:2 E5:2 D5:2 A4:4', 'C5:2 -:2 C5:2 E5:2 D5:2 C5:2 G4:4',
        'D5:2 -:2 D5:2 F5:2 A5:4 G5:2 F5:2', 'E5:4 C5:2 A4:6 -:4',
        'F5:2 -:2 F5:2 D5:2 Bb4:4 D5:2 F5:2', 'E5:2 -:2 E5:2 C5:2 G4:4 C5:2 E5:2',
        'F5:2 E5:2 D5:4 A4:2 C5:2 E5:2 C5:2', 'D5:8 -:8',
      ],
    },
    chorus: {
      chords: 'Gm Dm Gm Dm Bb F A A',
      melody: [
        'Bb5:4 A5:2 G5:6 D5:2 G5:2', 'A5:4 F5:2 D5:6 -:4',
        'Bb5:4 A5:2 G5:4 F5:2 G5:2 Bb5:2', 'A5:10 -:6',
        'D5:3 D5:1 F5:2 Bb5:4 A5:2 G5:2 F5:2', 'C5:3 C5:1 F5:2 A5:4 G5:2 F5:2 C5:2',
        'E5:4 F5:2 E5:2 C#5:4 A4:2 C#5:2', 'E5:6 A4:6 -:4',
      ],
    },
  },
  cove: {
    name: 'Crab on the Run', bpm: 88, lead: 'steel', bass: BASS.walk, drums: 'skip',
    verse: {
      chords: 'G C G D G C D G',
      melody: [
        'B4:2 D5:2 G5:3 D5:1 E5:2 D5:2 B4:4', 'C5:2 E5:2 G5:3 E5:1 D5:2 C5:2 E5:4',
        'B4:2 D5:2 G5:3 D5:1 B5:2 A5:2 G5:4', 'A5:2 F#5:2 D5:6 -:6',
        'B4:2 D5:2 G5:3 D5:1 E5:2 D5:2 B4:4', 'C5:2 E5:2 G5:3 E5:1 C6:2 B5:2 A5:2 G5:2',
        'F#5:2 A5:2 D5:4 F#5:2 E5:2 D5:2 F#5:2', 'G5:6 D5:2 G4:4 -:4',
      ],
    },
    chorus: {
      chords: 'C G C G Em Am D D',
      melody: [
        'E5:4 G5:2 C6:4 B5:2 A5:2 G5:2', 'B5:3 A5:1 G5:2 D5:6 -:4',
        'E5:4 G5:2 C6:4 B5:2 C6:2 A5:2', 'B5:8 G5:4 -:4',
        'G5:3 F#5:1 E5:2 B4:4 E5:2 F#5:2 G5:2', 'A5:3 G5:1 E5:2 C5:4 E5:2 G5:2 E5:2',
        'D5:2 E5:2 F#5:2 A5:4 G5:2 F#5:2 E5:2', 'D5:4 F#5:4 A5:4 -:4',
      ],
    },
  },
  grave: {
    name: 'Ninety Years Under', bpm: 70, lead: 'whistle', bass: BASS.drop, drums: 'drop',
    verse: {
      chords: 'Em D Em Bm C D Em Em',
      melody: [
        'E5:6 G5:2 F#5:4 E5:4', 'D5:6 F#5:2 A4:4 -:4',
        'E5:6 G5:2 B5:4 A5:2 G5:2', 'F#5:4 D5:2 B4:6 -:4',
        'C5:4 E5:2 G5:6 F#5:2 E5:2', 'D5:4 F#5:2 A5:6 G5:2 F#5:2',
        'G5:2 F#5:2 E5:4 B4:4 D5:2 D#5:2', 'E5:10 -:6',
      ],
    },
    chorus: {
      chords: 'Am Em Am Em C G B B',
      melody: [
        'C6:6 B5:2 A5:4 E5:4', 'B5:6 G5:2 E5:4 -:4',
        'C6:6 B5:2 A5:4 C6:4', 'B5:10 -:6',
        'G5:4 E5:2 C5:6 E5:2 G5:2', 'B5:4 G5:2 D5:6 G5:2 A5:2',
        'F#5:4 G5:2 F#5:2 D#5:4 B4:4', 'D#5:4 F#5:4 B4:4 -:4',
      ],
    },
  },
  storm: {
    name: 'All Hands Overboard', bpm: 92, lead: 'reed', bass: BASS.march, drums: 'march',
    verse: {
      chords: 'Em Em C B Em Em C B',
      melody: [
        'E5:2 E5:1 F#5:1 G5:2 E5:2 B5:4 A5:2 G5:2', 'G5:2 F#5:2 E5:2 B4:2 E5:4 -:4',
        'G5:2 G5:1 F#5:1 E5:2 C5:2 G5:4 A5:2 G5:2', 'F#5:2 D#5:2 B4:8 -:4',
        'E5:2 E5:1 F#5:1 G5:2 E5:2 B5:4 A5:2 G5:2', 'B5:2 A5:2 G5:2 F#5:2 E5:4 -:4',
        'C6:2 C6:1 B5:1 A5:2 G5:2 E5:4 G5:2 A5:2', 'B5:4 A5:2 F#5:2 D#5:4 -:4',
      ],
    },
    chorus: {
      chords: 'Am D G C Am Em B B',
      melody: [
        'A5:3 B5:1 C6:4 E5:4 A5:4', 'A5:3 G5:1 F#5:4 D5:4 F#5:4',
        'G5:3 A5:1 B5:4 D5:4 G5:4', 'G5:3 F#5:1 E5:8 -:4',
        'C6:3 B5:1 A5:4 E5:4 A5:2 C6:2', 'B5:3 A5:1 G5:4 E5:4 G5:2 E5:2',
        'D#5:2 E5:2 F#5:2 G5:2 F#5:4 D#5:2 F#5:2', 'B5:8 B4:4 -:4',
      ],
    },
  },
};

/** The tune played in each room. */
export const ROOM_TUNES = {
  tavern: 'quay', harbour: 'title', bridge: 'cove', storm: 'storm', lighthouse: 'grave', graveyard: 'grave', market: 'quay',
  ballroom: 'title', volcano: 'storm', distillery: 'quay', whalebone: 'cove', beach: 'cove', loft: 'title',
};

const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Read a note name such as F#5 or Bb4, with octave 4 assumed, as a MIDI number. */
export const midi = (name) => {
  const [, letter, sign, octave = '4'] = name.match(/^([A-G])([#b]?)(\d?)$/);
  return PITCH[letter] + (sign === '#') - (sign === 'b') + 12 * (Number(octave || 4) + 1);
};

/** Read a chord name such as Am or Bb as its root pitch class and its three intervals. */
export const chord = (name) => {
  const minor = name.endsWith('m');
  return { root: midi(minor ? name.slice(0, -1) : name) % 12, notes: [0, minor ? 3 : 4, 7] };
};

/** Read a bar of melody as [start, length, MIDI note] triples, leaving out the rests. */
export const melody = (bar) => {
  let at = 0;
  const out = [];
  for (const token of bar.split(' ')) {
    const [name, length] = token.split(':');
    if (name !== '-') out.push([at, Number(length), midi(name)]);
    at += Number(length);
  }
  return out;
};

const DRUMS = {
  drop: { kick: [4, 12], rim: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], ghost: [3, 11] },
  skip: { kick: [4, 12, 14], rim: [4, 12], hat: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], ghost: [7, 15] },
  march: { kick: [0, 4, 8, 12], rim: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], ghost: [7, 10, 15] },
};

/** List everything the band plays in one bar, as { part, at, length, note } with times in sixteenths. */
export function playBar(tune, number) {
  const section = Math.floor(number / 8) % 4 === 2 ? tune.chorus : tune.verse;
  const bar = number % 8;
  const { root, notes } = chord(section.chords.split(' ')[bar]);
  const out = [];
  const add = (part, at, length = 1, note = 0) => out.push({ part, at, length, note });
  for (const [at, length, note] of melody(section.melody[bar])) add('lead', at, length, note);
  for (const [at, length, step] of tune.bass) add('bass', at, length, 33 + ((root + 3) % 12) + (step === 3 ? notes[1] : step));
  for (const at of [2, 6, 10, 14]) for (const n of notes) add('skank', at, 1, 55 + ((root + n + 5) % 12));
  for (const at of [1, 3, 5, 7, 9, 11, 13, 15]) add('bubble', at, 1, 48 + ((root + notes[at % 4 === 1 ? 0 : 2]) % 12));
  const kit = DRUMS[tune.drums];
  for (const part of ['kick', 'rim', 'hat', 'ghost']) for (const at of kit[part]) if (bar !== 7 || at < 8) add(part, at);
  if (bar === 7) [8, 10, 11, 12, 13, 14].forEach((at, i) => add('tom', at, 1, 62 - i * 3));
  return out;
}
