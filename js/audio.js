import { makeBand } from './band.js';
import { TUNES, playBar } from './data/tunes.js';
import { save } from './store.js';

let ac, master, music, band, timer, song, bar, nextAt;

/** Start the audio context. Must be called from a user gesture. */
export function unlock() {
  if (!ac) {
    ac = new AudioContext();
    master = ac.createGain();
    master.gain.value = save.sound ? 0.5 : 0;
    master.connect(ac.destination);
    startTune();
  }
  if (ac.state === 'suspended') ac.resume();
}

/** Turn all sound on or off. */
export function setSound(on) {
  save.sound = on;
  if (master) master.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.02);
}

/** Play one enveloped oscillator note. */
function note(freq, at, len, type, vol, out = music, slide = 1) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, at + len);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + len + 0.02);
}

/** Play a burst of filtered noise. */
function noise(at, len, freq, vol, out = master) {
  const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  const g = ac.createGain();
  s.buffer = buf;
  f.type = 'bandpass';
  f.frequency.value = freq;
  g.gain.value = vol;
  s.connect(f).connect(g).connect(out);
  s.start(at);
}

const FX = {
  move: (t) => note(520, t, 0.05, 'square', 0.06, master),
  pick: (t) => { note(392, t, 0.08, 'square', 0.1, master); note(587, t + 0.07, 0.12, 'square', 0.1, master); },
  clash: (t) => { noise(t, 0.12, 5200, 0.9); [2093, 2810, 3720].forEach((f) => note(f, t, 0.35, 'triangle', 0.12, master)); },
  hit: (t) => { noise(t, 0.16, 700, 1.6); note(170, t, 0.22, 'sawtooth', 0.35, master, 0.35); },
  special: (t) => [0, 1, 2, 3, 4].forEach((i) => note(220 * 1.335 ** i, t + i * 0.055, 0.2, 'sawtooth', 0.12, master)),
  tick: (t) => note(1250, t, 0.03, 'square', 0.07, master),
  ko: (t) => { noise(t, 0.6, 240, 2.4); note(240, t, 0.9, 'sawtooth', 0.4, master, 0.2); },
  win: (t) => [0, 4, 7, 12, 7, 12].forEach((n, i) => note(392 * 2 ** (n / 12), t + i * 0.11, 0.2, 'square', 0.12, master)),
};

/** Play a named sound effect. */
export function fx(name) {
  if (ac && save.sound) FX[name](ac.currentTime + 0.005);
}

/** Say a line in gibberish: a short pitched mumble for each syllable or so. */
export function mumble(pitch, text) {
  if (!ac || !save.sound) return;
  const count = Math.min(14, Math.ceil(text.length / 6));
  for (let i = 0; i < count; i++) {
    note(pitch * (0.85 + Math.random() * 0.4), ac.currentTime + i * 0.085, 0.07, 'triangle', 0.13, master, 0.9);
  }
}

/** Choose the tune to play. One that is already playing carries on. */
export function playTune(id) {
  if (song === TUNES[id]) return;
  song = TUNES[id];
  if (ac) startTune();
}

/** Start the chosen tune from the top, fading out the one before. */
function startTune() {
  clearInterval(timer);
  const old = music;
  if (old) {
    old.gain.setTargetAtTime(0, ac.currentTime, 0.08);
    setTimeout(() => old.disconnect(), 1000);
  }
  if (!song) return;
  music = ac.createGain();
  music.gain.value = 0.42;
  music.connect(master);
  band = makeBand(ac, music);
  bar = 0;
  nextAt = ac.currentTime + 0.15;
  timer = setInterval(schedule, 200);
  schedule();
}

/** Queue each bar shortly before it is due. */
function schedule() {
  if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05;
  while (nextAt < ac.currentTime + 0.6) {
    for (const event of playBar(song, bar)) band.play(song, event, nextAt);
    nextAt += 240 / song.bpm;
    bar++;
  }
}
