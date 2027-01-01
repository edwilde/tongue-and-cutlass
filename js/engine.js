import { LINES, STOCK, SUBJECTS } from './data/lines.js';
import { PIRATES, TRAINER, pirate } from './data/pirates.js';

/** Steps back from the middle that lose the fight. */
export const STEPS = 3;
export const LEVELS = {
  deckhand: { name: 'Deckhand', ai: 0.3, seconds: 16, near: 0 },
  sailor: { name: 'Sailor', ai: 0.48, seconds: 12, near: 1 },
  captain: { name: 'Captain', ai: 0.66, seconds: 9, near: 3 },
};
const KEYS = Object.keys(SUBJECTS);

/** Return a shuffled copy of a list. */
export function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** One fight between two pirates. Holds the rules only: no drawing, no timers. */
export class Match {
  /** Set up a fight. `lead` is how many steps side 0 has pushed side 1 back from the middle. */
  constructor(a, b, { level = 'sailor', rng = Math.random } = {}) {
    this.rng = rng;
    this.level = LEVELS[level];
    this.sides = [a, b].map((id) => ({ id, meter: 0, used: [], stalls: 0 }));
    this.heard = new Set();
    this.lead = 0;
    this.exchange = null;
    this.attacker = rng() < 0.5 ? 0 : 1;
    this.dealInsults();
  }

  /** Whose words a side uses for its next line: its own, or for the machine, anybody's. */
  voice(side) {
    const { id } = this.sides[side];
    return id === TRAINER.id ? this.pick(Object.keys(LINES)) : id;
  }

  /** Pick one item at random. */
  pick(list) {
    return list[Math.floor(this.rng() * list.length)];
  }

  /** Square up again in the middle, keeping what has been learned. */
  restart() {
    this.lead = 0;
    for (const s of this.sides) s.stalls = 0;
    this.dealInsults();
  }

  /** Deal the attacker four insults, favouring ones not used lately. */
  dealInsults() {
    const me = this.sides[this.attacker];
    let fresh = KEYS.filter((k) => !me.used.includes(k));
    if (fresh.length < 4) {
      me.used = me.used.slice(-4);
      fresh = KEYS.filter((k) => !me.used.includes(k));
    }
    this.hand = shuffle(fresh, this.rng).slice(0, 4).map((subject) => {
      const author = this.voice(this.attacker);
      return { subject, author, text: LINES[author][subject][0] };
    });
  }

  /** Whether the attacker can afford a signature move. */
  get canSpecial() {
    return this.sides[this.attacker].meter >= 100;
  }

  /** The defender's index. */
  get defender() {
    return 1 - this.attacker;
  }

  /** Throw an insult and deal the defender's comebacks. */
  attack(index, special = false) {
    const me = this.sides[this.attacker];
    const foe = this.sides[this.defender];
    const { subject, author, text } = this.hand[index];
    me.used.push(subject);
    const effect = special && this.canSpecial ? pirate(me.id).special.id : null;
    if (effect) me.meter = 0;
    const size = effect === 'fineprint' ? 6 : 4;
    const near = shuffle(SUBJECTS[subject].near, this.rng).slice(0, this.level.near);
    const rest = shuffle(KEYS.filter((k) => k !== subject && !near.includes(k)), this.rng);
    const subjects = shuffle([subject, ...[...near, ...rest].slice(0, size - 1)], this.rng);
    const seconds = (this.level.seconds + pirate(foe.id).nerve * 0.6) * (effect === 'squall' ? 0.5 : 1);
    this.exchange = {
      subject, author, text, effect, seconds,
      options: [...subjects.map((s) => ({ subject: s, text: LINES[this.voice(this.defender)][s][1] })),
        { subject: null, text: this.pick(STOCK), free: foe.stalls === 0 }],
    };
    return this.exchange;
  }

  /** Settle the exchange. Pass null when the defender ran out of time. */
  answer(index) {
    const ex = this.exchange;
    const attacker = this.attacker;
    const defender = this.defender;
    const reply = index === null ? null : ex.options[index];
    const correct = reply?.subject === ex.subject;
    const stalled = Boolean(reply?.free);
    if (reply?.subject === null) this.sides[defender].stalls++;
    const winner = correct ? defender : attacker;
    const w = this.sides[winner];
    const l = this.sides[1 - winner];
    let steps = 1;
    if (ex.effect === 'broadside' && !correct) steps = 2;
    if (stalled || (ex.effect === 'riposte' && correct)) steps = 0;
    const before = this.lead;
    this.lead = Math.max(-STEPS, Math.min(STEPS, this.lead + (winner ? -steps : steps)));
    if (!correct && !stalled && ex.effect === 'bleed') l.meter = 0;
    else l.meter = Math.min(100, l.meter + 12 + pirate(l.id).flair * 2);
    if (!stalled) w.meter = Math.min(100, w.meter + 22 + pirate(w.id).flair * 4);
    this.heard.add(`${ex.author}:${ex.subject}`);
    this.attacker = ex.effect === 'seconds' ? attacker : winner;
    this.exchange = null;
    if (this.champion === null) this.dealInsults();
    return { correct, stalled, author: ex.author, winner, steps: Math.abs(this.lead - before), reply, subject: ex.subject, effect: ex.effect,
      answer: ex.options.find((o) => o.subject === ex.subject).text };
  }

  /** The index of the side that has won, or null while the fight goes on. */
  get champion() {
    if (Math.abs(this.lead) < STEPS) return null;
    return this.lead > 0 ? 0 : 1;
  }

  /** Choose an insult for the computer. */
  aiAttack() {
    return { index: Math.floor(this.rng() * this.hand.length), special: this.canSpecial && this.rng() < 0.7 };
  }

  /** Choose a comeback for the computer. It remembers insults it has heard this match. */
  aiAnswer(rung = 0) {
    const ex = this.exchange;
    let chance = this.level.ai + rung * 0.02;
    if (this.heard.has(`${ex.author}:${ex.subject}`)) chance += 0.2;
    if (ex.effect) chance -= 0.2;
    const right = ex.options.findIndex((o) => o.subject === ex.subject);
    if (this.rng() < Math.min(chance, 0.92)) return right;
    const stock = ex.options.length - 1;
    if (ex.options[stock].free && this.rng() < 0.4) return stock;
    return this.pick(ex.options.map((_, i) => i).filter((i) => i !== right && i !== stock));
  }
}

/** The arcade ladder: every other pirate in random order, with the boss last. */
export function ladder(id, rng = Math.random) {
  const boss = id === 'marrow' ? 'gale' : 'marrow';
  return [...shuffle(PIRATES.map((p) => p.id).filter((k) => k !== id && k !== boss), rng), boss];
}
