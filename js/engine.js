import { LINES, SUBJECTS } from './data/lines.js';
import { pirate } from './data/pirates.js';

export const ROUND_SECONDS = 99;
export const WINS_NEEDED = 2;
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

/** Create one fighter's match state. */
function fighter(id) {
  const maxHp = 88 + pirate(id).grit * 8;
  return { id, maxHp, hp: maxHp, meter: 0, wins: 0, combo: 0, used: [] };
}

/** One match between two pirates. Holds the rules only: no drawing, no timers. */
export class Match {
  /** Set up a match. */
  constructor(a, b, { level = 'sailor', rng = Math.random, practice = false } = {}) {
    this.rng = rng;
    this.level = LEVELS[level];
    this.practice = practice;
    this.sides = [fighter(a), fighter(b)];
    this.heard = new Set();
    this.round = 0;
    this.attacker = rng() < 0.5 ? 0 : 1;
    this.startRound();
  }

  /** Reset health and the clock for the next round. */
  startRound() {
    this.round++;
    this.clock = ROUND_SECONDS;
    this.exchange = null;
    this.winner = null;
    for (const s of this.sides) Object.assign(s, { hp: s.maxHp, combo: 0 });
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
    this.hand = shuffle(fresh, this.rng).slice(0, 4).map((subject) => ({ subject, text: LINES[me.id][subject][0] }));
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
    const { subject, text } = this.hand[index];
    me.used.push(subject);
    const effect = special && this.canSpecial ? pirate(me.id).special.id : null;
    if (effect) me.meter = 0;
    const size = effect === 'fineprint' ? 6 : 4;
    const near = shuffle(SUBJECTS[subject].near, this.rng).slice(0, this.level.near);
    const rest = shuffle(KEYS.filter((k) => k !== subject && !near.includes(k)), this.rng);
    const subjects = shuffle([subject, ...[...near, ...rest].slice(0, size - 1)], this.rng);
    const seconds = (this.level.seconds + pirate(foe.id).nerve * 0.6) * (effect === 'squall' ? 0.5 : 1);
    this.exchange = {
      subject, text, effect, seconds,
      options: subjects.map((s) => ({ subject: s, text: LINES[foe.id][s][1] })),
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
    const winner = correct ? defender : attacker;
    const w = this.sides[winner];
    const l = this.sides[1 - winner];
    w.combo++;
    l.combo = 0;
    let damage = 11 + pirate(w.id).bite * 1.5;
    damage *= 1 + Math.min(w.combo - 1, 4) * 0.15;
    if (ex.effect && !correct) damage *= ex.effect === 'broadside' ? 2 : 1.25;
    damage = Math.round(damage);
    l.hp = Math.max(0, l.hp - damage);
    let chip = 0;
    if (correct && ex.effect === 'riposte') {
      chip = Math.min(8, w.hp - 1);
      w.hp -= chip;
    }
    if (!correct && ex.effect === 'seconds') w.hp = Math.min(w.maxHp, w.hp + 20);
    if (!correct && ex.effect === 'bleed') l.meter = Math.max(0, l.meter - 50);
    w.meter = Math.min(100, w.meter + 16 + pirate(w.id).flair * 3);
    l.meter = Math.min(100, l.meter + 9 + pirate(l.id).flair);
    this.heard.add(`${this.sides[attacker].id}:${ex.subject}`);
    this.attacker = winner;
    this.exchange = null;
    if (this.practice && l.hp === 0) l.hp = l.maxHp;
    this.checkRound();
    if (this.winner === null) this.dealInsults();
    return { correct, winner, damage, chip, combo: w.combo, reply, subject: ex.subject, effect: ex.effect,
      answer: LINES[this.sides[defender].id][ex.subject][1] };
  }

  /** Run the round clock down. Returns true when it expires. */
  tick(seconds) {
    if (this.practice || this.winner !== null) return false;
    this.clock = Math.max(0, this.clock - seconds);
    if (this.clock === 0) this.checkRound();
    return this.clock === 0;
  }

  /** End the round on a knockout or when time is up. */
  checkRound() {
    const [a, b] = this.sides;
    if (a.hp > 0 && b.hp > 0 && this.clock > 0) return;
    const [x, y] = [a.hp / a.maxHp, b.hp / b.maxHp];
    this.winner = x === y ? 'draw' : x > y ? 0 : 1;
    if (this.winner === 'draw') {
      if (this.round >= 4) this.winner = this.attacker;
      else return;
    }
    this.sides[this.winner].wins++;
    this.attacker = 1 - this.winner;
  }

  /** The index of the side that has won the match, or null. */
  get champion() {
    const i = this.sides.findIndex((s) => s.wins >= WINS_NEEDED);
    return i < 0 ? null : i;
  }

  /** Choose an insult for the computer. */
  aiAttack() {
    return { index: Math.floor(this.rng() * this.hand.length), special: this.canSpecial && this.rng() < 0.7 };
  }

  /** Choose a comeback for the computer. It remembers insults it has heard this match. */
  aiAnswer(rung = 0) {
    const ex = this.exchange;
    let chance = this.level.ai + rung * 0.025;
    if (this.heard.has(`${this.sides[this.attacker].id}:${ex.subject}`)) chance += 0.2;
    if (ex.effect) chance -= 0.2;
    const right = ex.options.findIndex((o) => o.subject === ex.subject);
    if (this.rng() < Math.min(chance, 0.92)) return right;
    const wrong = ex.options.map((_, i) => i).filter((i) => i !== right);
    return wrong[Math.floor(this.rng() * wrong.length)];
  }
}

/** The arcade ladder: every other pirate in random order, with the boss last. */
export function ladder(id, rng = Math.random) {
  const boss = id === 'marrow' ? 'gale' : 'marrow';
  return [...shuffle(Object.keys(LINES).filter((k) => k !== id && k !== boss), rng), boss];
}
