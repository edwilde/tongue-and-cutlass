/** Make a band that plays into the given audio output. */
export function makeBand(ac, out) {
  const hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const echo = ac.createDelay(2);
  const repeat = ac.createGain();
  const dull = ac.createBiquadFilter();
  repeat.gain.value = 0.42;
  dull.type = 'lowpass';
  dull.frequency.value = 1500;
  echo.connect(dull).connect(repeat).connect(echo);
  dull.connect(out);

  /** Join a source to the output through a filter and a volume envelope, and start it. */
  const play = (sources, { at, length, volume, attack = 0.008, release = 0.06, decay = 1, filter = 'lowpass', cutoff = 20000, q = 0.7, send = 0 }) => {
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    const end = at + Math.max(length, attack + 0.01);
    f.type = filter;
    f.frequency.value = cutoff;
    f.Q.value = q;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(volume, at + attack);
    g.gain.exponentialRampToValueAtTime(Math.max(volume * decay, 0.0001), end);
    g.gain.linearRampToValueAtTime(0, end + release);
    f.connect(g).connect(out);
    if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s).connect(echo); }
    for (const source of sources) { source.connect(f); source.start(at); source.stop(end + release + 0.02); }
  };
  /** Make an oscillator at a MIDI pitch, with optional detune, level and vibrato. */
  const tone = (type, note, at, { detune = 0, level = 1, vibrato = 0 } = {}) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = 440 * 2 ** ((note - 69) / 12);
    o.detune.value = detune;
    if (vibrato) {
      const wobble = ac.createOscillator();
      const depth = ac.createGain();
      wobble.frequency.value = 5.2;
      depth.gain.setValueAtTime(0, at);
      depth.gain.linearRampToValueAtTime(vibrato, at + 0.35);
      wobble.connect(depth).connect(o.detune);
      wobble.start(at);
      o.onended = () => wobble.stop();
    }
    if (level === 1) return o;
    const g = ac.createGain();
    g.gain.value = level;
    o.connect(g);
    return { connect: (to) => g.connect(to), start: (t) => o.start(t), stop: (t) => o.stop(t) };
  };
  /** Take a piece of the noise recording. */
  const noise = () => { const s = ac.createBufferSource(); s.buffer = hiss; s.loop = true; return s; };
  /** Make a falling drum tone. */
  const thud = (from, to, at, time) => { const o = ac.createOscillator(); o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + time); return o; };

  const LEADS = {
    /** Play a lead note on the reed organ. */
    reed: (n, at, length) => play([tone('sawtooth', n, at, { detune: -7, vibrato: 7 }), tone('sawtooth', n, at, { detune: 8, vibrato: 7 }), tone('square', n - 12, at, { level: 0.35 })], { at, length, volume: 0.42, attack: 0.03, decay: 0.75, cutoff: 2300, send: 0.22 }),
    /** Play a lead note on the melodica. */
    melodica: (n, at, length) => play([tone('square', n, at, { vibrato: 12 }), tone('triangle', n, at)], { at, length, volume: 0.27, attack: 0.035, decay: 0.8, cutoff: 1900, send: 0.32 }),
    /** Play a lead note on the steel pan. */
    steel: (n, at, length) => play([tone('sine', n, at), tone('sine', n + 12, at, { level: 0.5, detune: 5 }), tone('triangle', n + 19.02, at, { level: 0.16 })], { at, length: Math.max(length, 0.35), volume: 0.66, attack: 0.004, decay: 0.12, send: 0.2 }),
    /** Play a lead note on the whistle. */
    whistle: (n, at, length) => play([tone('triangle', n, at, { vibrato: 16 }), tone('sine', n + 12, at, { level: 0.2 })], { at, length, volume: 0.54, attack: 0.05, decay: 0.8, cutoff: 3600, send: 0.36 }),
  };
  const PARTS = {
    /** Play a bass note. */
    bass: (n, at, length) => play([tone('triangle', n, at), tone('sine', n, at), tone('square', n, at, { level: 0.18 })], { at, length, volume: 0.31, attack: 0.01, decay: 0.55, cutoff: 700 }),
    /** Chop a chord note off the beat. */
    skank: (n, at) => play([tone('square', n, at), tone('sawtooth', n + 12, at, { level: 0.4 })], { at, length: 0.07, volume: 0.28, attack: 0.003, decay: 0.3, filter: 'bandpass', cutoff: 1500, q: 0.6, send: 0.16 }),
    /** Play an organ bubble note. */
    bubble: (n, at) => play([tone('sine', n, at), tone('sine', n + 12, at, { level: 0.5 })], { at, length: 0.06, volume: 0.16, decay: 0.5 }),
    /** Hit the kick drum. */
    kick: (n, at) => play([thud(130, 46, at, 0.09)], { at, length: 0.2, volume: 0.85, attack: 0.002, decay: 0.05 }),
    /** Crack the rim of the snare. */
    rim: (n, at) => { play([tone('triangle', 93, at)], { at, length: 0.03, volume: 0.3, attack: 0.001, decay: 0.05 }); play([noise()], { at, length: 0.06, volume: 0.26, attack: 0.001, decay: 0.05, filter: 'bandpass', cutoff: 2100, send: 0.12 }); },
    /** Tick the closed hi-hat. */
    hat: (n, at) => play([noise()], { at, length: 0.03, volume: 0.1, attack: 0.001, decay: 0.1, release: 0.02, filter: 'highpass', cutoff: 7500 }),
    /** Brush a quiet ghost note. */
    ghost: (n, at) => play([noise()], { at, length: 0.07, volume: 0.05, attack: 0.002, decay: 0.2, filter: 'highpass', cutoff: 6000 }),
    /** Hit a tom at a pitch. */
    tom: (n, at) => play([thud(440 * 2 ** ((n - 69) / 12), 110 * 2 ** ((n - 62) / 12), at, 0.14)], { at, length: 0.12, volume: 0.4, attack: 0.002, decay: 0.1, send: 0.1 }),
  };

  return {
    /** Play one event from a tune, with a light shuffle on the off sixteenths. */
    play(tune, { part, at, length, note }, barStart) {
      const beat = 60 / tune.bpm;
      const sixteenth = beat / 4;
      const when = barStart + (at + (at % 2 ? 0.22 : 0)) * sixteenth;
      echo.delayTime.setValueAtTime(beat * 0.75, when);
      (part === 'lead' ? LEADS[tune.lead] : PARTS[part])(note, when, length * sixteenth * 0.9);
    },
  };
}
