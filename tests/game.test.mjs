import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, SUBJECTS } from '../js/data/lines.js';
import { PIRATES, pirate } from '../js/data/pirates.js';
import { Match, ladder, LEVELS, STEPS } from '../js/engine.js';
import { SCENES } from '../js/art/scenes.js';

/** Make a repeatable random source. */
const rng = (s = 7) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** Start a match with the given side attacking. */
const match = (a, b, opts = {}) => {
  const m = new Match(a, b, { rng: rng(), ...opts });
  m.attacker = 0;
  m.dealInsults();
  return m;
};
/** Index of the right or a wrong comeback in the current exchange. */
const find = (m, right) => m.exchange.options.findIndex((o) => (o.subject === m.exchange.subject) === right);

test('the phrasebook has an insult and comeback for every pirate and subject, with no repeats', () => {
  const all = PIRATES.flatMap((p) => Object.keys(SUBJECTS).flatMap((s) => LINES[p.id][s]));
  assert.equal(all.length, 320);
  assert.equal(new Set(all).size, 320);
  assert.ok(all.every((t) => t.length > 10 && t.length <= 96));
});

test('confusable subjects are real and never point at themselves', () => {
  for (const [k, s] of Object.entries(SUBJECTS)) {
    assert.ok(s.near.every((n) => SUBJECTS[n] && n !== k), k);
  }
});

test('there are at least 8 pirates and 10 stages, and every home stage exists', () => {
  assert.ok(PIRATES.length >= 8);
  assert.ok(SCENES.length >= 10);
  for (const p of PIRATES) assert.ok(SCENES.some((s) => s.id === p.home), p.id);
});

test('each exchange offers exactly one right comeback, in the defender\'s own words', () => {
  for (const level of Object.keys(LEVELS)) {
    const m = match('quill', 'gale', { level });
    for (let i = 0; i < 40; i++) {
      const ex = m.attack(i % 4);
      assert.equal(ex.options.length, 4);
      assert.equal(new Set(ex.options.map((o) => o.subject)).size, 4);
      assert.equal(ex.options.filter((o) => o.subject === ex.subject).length, 1);
      for (const o of ex.options) assert.equal(o.text, LINES[m.sides[m.defender].id][o.subject][1]);
    }
  }
});

test('captain level fills the wrong answers with confusable subjects', () => {
  const ex = match('quill', 'gale', { level: 'captain' }).attack(0);
  const wrong = ex.options.map((o) => o.subject).filter((s) => s !== ex.subject).sort();
  assert.deepEqual(wrong, [...SUBJECTS[ex.subject].near].sort());
});

test('a right comeback drives the attacker back a step and takes the initiative', () => {
  const m = match('quill', 'gale');
  m.attack(0);
  const r = m.answer(find(m, true));
  assert.equal(r.correct, true);
  assert.equal(r.steps, 1);
  assert.equal(m.lead, -1);
  assert.equal(m.attacker, 1);
});

test('a wrong or late comeback drives the defender back a step and keeps the initiative', () => {
  for (const late of [false, true]) {
    const m = match('quill', 'gale');
    m.attack(0);
    const r = m.answer(late ? null : find(m, false));
    assert.equal(r.correct, false);
    assert.equal(m.lead, 1);
    assert.equal(m.attacker, 0);
  }
});

test('three steps back loses, and winning ground back delays it', () => {
  assert.equal(STEPS, 3);
  const m = match('quill', 'gale');
  /** Play one exchange that the given side wins. */
  const won = (side) => { m.attack(0); m.answer(find(m, m.attacker !== side)); };
  for (const side of [0, 0, 1, 0]) won(side);
  assert.equal(m.lead, 2);
  assert.equal(m.champion, null);
  won(0);
  assert.equal(m.champion, 0);
  const n = match('quill', 'gale');
  for (let i = 0; i < 3; i++) { assert.equal(n.champion, null); n.attack(0); n.answer(find(n, n.attacker === 0)); }
  assert.equal(n.champion, 1);
});

test('a signature move needs full flair and spends it', () => {
  const m = match('quill', 'gale');
  assert.equal(m.attack(0, true).effect, null);
  m.sides[0].meter = 100;
  const ex = m.attack(1, true);
  assert.equal(ex.effect, 'fineprint');
  assert.equal(ex.options.length, 6);
  assert.equal(m.sides[0].meter, 0);
});

test('both pirates gain flair from an exchange, the winner more', () => {
  const m = match('quill', 'quill');
  m.attack(0);
  m.answer(null);
  assert.equal(m.sides[0].meter, 30);
  assert.equal(m.sides[1].meter, 16);
});

/** Use a signature move from full flair and return the match, exchange and result. */
const signature = (id, right, tweak = () => {}) => {
  const m = match(id, 'quill');
  m.sides[0].meter = 100;
  tweak(m);
  const ex = m.attack(0, true);
  return { m, ex, r: m.answer(right ? find(m, true) : null) };
};

test('signature moves do what they say', () => {
  const full = match('gale', 'quill').attack(0).seconds;
  assert.equal(signature('gale', false).ex.seconds, full / 2);
  assert.equal(signature('agnes', false).m.lead, 2);
  assert.equal(signature('agnes', true).m.lead, -1);
  assert.equal(signature('vane', true).m.lead, 0);
  assert.equal(signature('vane', true).m.attacker, 1);
  assert.equal(signature('vane', false).m.lead, 1);
  assert.equal(signature('brisket', true).m.attacker, 0);
  assert.equal(signature('brisket', true).m.lead, -1);
  assert.equal(signature('leech', false, (m) => { m.sides[1].meter = 60; }).m.sides[1].meter, 0);
  assert.ok(signature('leech', true, (m) => { m.sides[1].meter = 60; }).m.sides[1].meter > 60);
  assert.equal(signature('leech', true).m.sides[0].meter, 16);
});

test('nobody can be driven off in practice', () => {
  const m = match('quill', 'gale', { practice: true });
  for (let i = 0; i < 6; i++) { m.attack(0); m.answer(null); }
  assert.equal(m.lead, 2);
  assert.equal(m.champion, null);
});

test('insults are not repeated until the pirate runs low', () => {
  const m = match('quill', 'gale', { practice: true });
  const seen = [];
  for (let i = 0; i < 13; i++) {
    m.attacker = 0;
    m.dealInsults();
    seen.push(m.attack(0).subject);
    m.answer(null);
  }
  assert.equal(new Set(seen).size, 13);
});

test('the computer answers better at higher levels and remembers what it has heard', () => {
  /** Measure how often the computer is right. */
  const rate = (level, heard) => {
    const m = match('quill', 'gale', { level });
    let right = 0;
    for (let i = 0; i < 2000; i++) {
      const ex = m.attack(i % 4);
      if (heard) m.heard.add(`quill:${ex.subject}`);
      if (ex.options[m.aiAnswer()].subject === ex.subject) right++;
    }
    return right / 2000;
  };
  for (const level of Object.keys(LEVELS)) assert.ok(Math.abs(rate(level) - LEVELS[level].ai) < 0.05, level);
  assert.ok(rate('sailor', true) > rate('sailor') + 0.12);
});

test('the arcade ladder meets everyone else once, boss last', () => {
  for (const p of PIRATES) {
    const l = ladder(p.id, rng());
    assert.equal(new Set(l).size, 9);
    assert.ok(!l.includes(p.id));
    assert.equal(l[8], p.id === 'marrow' ? 'gale' : 'marrow');
  }
  assert.equal(pirate('marrow').name, 'Jack Marrow');
});
