import { ROOM_TUNES } from './data/tunes.js';
import { PIRATES, TRAINER, pirate } from './data/pirates.js';
import { LINES, SUBJECTS } from './data/lines.js';
import { LEVELS, Match, STEPS, ladder, shuffle } from './engine.js';
import { Fighter, pitchOf, portrait } from './art/fighter.js';
import { ROOM, SCENES, drawScene } from './art/scenes.js';
import { Pen, canvas } from './art/px.js';
import { fx, mumble, playTune, setSound, unlock } from './audio.js';
import { logInsult, persist, save } from './store.js';

const $ = (id) => document.getElementById(id);
const [view, speech, banner, effect, panel, screen, pause, pauseButton] = ['view', 'speech', 'banner', 'effect', 'panel', 'screen', 'pause', 'pause-button'].map($);
const ctx = view.getContext('2d');
const REACH = 30;
const STRIDE = 37;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Thrown to unwind a fight when the player quits. */
class Quit extends Error {}

const world = { t: 0, scene: 'harbour', fighters: [], sparks: [], sword: null, match: null, timers: [], choice: null, paused: false, skip: null, fighting: false };

/** Build an element from a tag, properties and children. */
function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  for (const [k, v] of Object.entries(props.attrs ?? {})) node.setAttribute(k, v);
  node.append(...kids.filter((k) => k !== null));
  return node;
}

/** Build a button that runs an action. */
function button(label, action, className = 'btn') {
  return el('button', { type: 'button', className, onclick: () => { unlock(); fx('pick'); action(); } }, label);
}

/** Show a screen over the stage and focus its first main control. */
function show(node, focus = '.main, button') {
  screen.replaceChildren(...(node ? [node] : []));
  if (node) panel.hidden = true;
  $('game').scrollTop = 0;
  node?.querySelector(focus)?.focus({ preventScroll: true });
}

/** Wait for some seconds of unpaused game time. */
function wait(seconds, skippable = false) {
  return new Promise((resolve, reject) => {
    const timer = { at: world.t + seconds, resolve, reject };
    world.timers.push(timer);
    if (skippable) world.skip = () => { timer.at = 0; };
  });
}

/** Where a pirate stands when side 0 is `lead` steps ahead. */
const spot = (side, lead) => ROOM.w / 2 + lead * STRIDE + (side ? REACH : -REACH);

/** Set which stage and pirates are on view, squared up in the middle. */
function cast(scene, a, b) {
  world.scene = scene;
  world.fighters = [new Fighter(a, 0, spot(0, 0)), new Fighter(b, 1, spot(1, 0))];
  world.sparks = [];
  world.sword = null;
}

/** Hide everything that belongs to a fight. */
function clearFight() {
  const timers = world.timers;
  const choice = world.choice;
  Object.assign(world, { timers: [], choice: null, match: null, fighting: false, skip: null });
  pauseButton.hidden = true;
  for (const t of timers) t.reject(new Quit());
  choice?.reject(new Quit());
  for (const n of [speech, banner, effect, panel]) n.hidden = true;
}

// ---- Frame loop ----

let last = performance.now();
/** Advance and draw one frame. */
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!world.paused) update(dt);
  draw();
  requestAnimationFrame(frame);
}

/** Advance game time, timers, clocks and animation. */
function update(dt) {
  world.t += dt;
  for (const f of world.fighters) f.update(dt);
  for (const s of world.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; s.life -= dt; }
  world.sparks = world.sparks.filter((s) => s.life > 0);
  if (world.sword) fall(world.sword, dt);
  const due = world.timers.filter((t) => t.at <= world.t);
  world.timers = world.timers.filter((t) => t.at > world.t);
  for (const t of due) t.resolve();
  if (world.choice) tickChoice(dt);
}

/** Let a dropped sword tumble until it lands. */
function fall(s, dt) {
  if (s.y >= ROOM.floor + 3) return;
  Object.assign(s, { x: Math.max(14, Math.min(ROOM.w - 14, s.x + s.vx * dt)), y: s.y + s.vy * dt, vy: s.vy + 240 * dt, a: s.a + dt * 14 });
  if (s.y < ROOM.floor + 3) return;
  Object.assign(s, { y: ROOM.floor + 3, a: 1.5 });
  fx('clash');
}

/** Paint the stage, pirates, sparks and any dropped sword. */
function draw() {
  const { light } = drawScene(ctx, world.scene, world.t, calm.matches);
  for (const f of world.fighters) f.draw(ctx, ROOM.floor, light);
  const p = new Pen(ctx);
  for (const q of world.sparks) p.rect(q.color, q.x, q.y, 1, 1);
  if (world.sword) {
    const { x, y, a } = world.sword;
    for (let i = -10; i <= 10; i++) p.rect(i < -7 ? '#6a4020' : i === -7 ? '#e8b840' : i % 4 ? '#e8f0f8' : '#a8b8d8', x + Math.sin(a) * i, y + Math.cos(a) * i, 1, 1);
  }
}

/** Throw a few sparks from crossed blades. */
function burst(x, y) {
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 20 + Math.random() * 50;
    world.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0.12 + Math.random() * 0.2, color: ['#ffffff', '#fff0a0', '#f0a028'][i % 3] });
  }
}

// ---- Choices ----

/** Ask for one of several lines. Resolves to an index, or null when time runs out. */
function choose({ title, options, seconds, effect = null, special = null, stock = null }) {
  return new Promise((resolve, reject) => {
    const c = { options, seconds, left: seconds, effect, resolve, reject, special: false, shuffled: false, beat: 0 };
    c.buttons = options.map((text, i) => {
      const last = stock && i === options.length - 1;
      const words = effect === 'ink' && !last ? text.split(' ').map((w, n) => ((n * 7 + i * 3 + w.length) % 5 < 2 ? el('span', { className: 'ink' }, w) : w)) : [text];
      const line = el('span');
      words.forEach((w, n) => line.append(n ? ' ' : '', w));
      return el('button', { type: 'button', className: 'choice', onclick: () => settle(i) }, el('kbd', {}, String(i + 1)), line, ...(last ? [el('small', {}, stock.free ? 'holds your ground, once' : 'costs a step')] : []));
    });
    c.fill = el('i');
    c.time = el('div', { className: 'time' }, c.fill);
    const toggle = special && el('button', { type: 'button', className: 'signature', attrs: { 'aria-pressed': 'false', 'aria-describedby': 'effect' }, onclick: () => {
      c.special = !c.special;
      toggle.setAttribute('aria-pressed', String(c.special));
      explain(c.special ? special : null);
      fx(c.special ? 'special' : 'move');
    } }, `S: ${special.name}`);
    c.toggle = toggle;
    c.list = el('div', { id: 'choices', className: options.length > 5 ? 'six' : '' }, ...c.buttons);
    panel.replaceChildren(el('header', {}, el('span', {}, title), toggle, c.time), c.list);
    panel.hidden = false;
    world.choice = c;
    tickChoice(0);
    c.buttons.find((b) => !b.classList.contains('unseen')).focus({ preventScroll: true });
  });
}

/** Finish the current choice. */
function settle(index) {
  const c = world.choice;
  if (!c || world.paused) return;
  world.choice = null;
  panel.replaceChildren();
  if (index !== null) fx('pick');
  c.resolve({ index, special: c.special });
}

/** Run the answer timer and any signature effect on the listed comebacks. */
function tickChoice(dt) {
  const c = world.choice;
  c.left -= dt;
  const gone = 1 - c.left / c.seconds;
  c.fill.style.transform = `scaleX(${Math.max(0, 1 - gone)})`;
  c.time.classList.toggle('low', c.left < 4);
  if (c.left < 4 && Math.ceil(c.left) !== c.beat) { c.beat = Math.ceil(c.left); fx('tick'); }
  c.buttons.forEach((b, i) => {
    b.classList.toggle('murk', c.effect === 'murk' && gone < 0.45);
    b.classList.toggle('unseen', c.effect === 'dread' && gone < i * 0.17);
  });
  if (c.effect === 'shuffle' && gone > 0.5 && !c.shuffled) {
    c.shuffled = true;
    c.buttons.reverse();
    c.buttons.push(c.buttons.shift());
    c.buttons.forEach((b, i) => { b.firstChild.textContent = String(i + 1); });
    const held = document.activeElement;
    c.list.append(...c.buttons);
    held?.focus({ preventScroll: true });
    fx('special');
  }
  if (c.left <= 0) settle(null);
}

// ---- Fight display ----

/** Have one side say a line. Click or press a key to move on. */
async function say(side, text, act = 'talk') {
  const f = world.fighters[side];
  const seconds = 1 + text.length * 0.034;
  f.act(act, act === 'talk' ? seconds : Infinity);
  f.talk = seconds * 0.75;
  speech.textContent = text;
  speech.style.setProperty('--at', `${(f.goal / ROOM.w) * 100}%`);
  speech.style.color = pirate(f.id).color;
  speech.classList.toggle('high', f.id === TRAINER.id);
  speech.hidden = false;
  mumble(pitchOf(f.id), text);
  await wait(seconds, true);
  speech.hidden = true;
  f.talk = 0;
  world.skip = null;
}

/** Flash a large message. */
async function announce(text, sub = '', seconds = 1.3, skippable = false) {
  banner.replaceChildren(text, ...(sub ? [el('small', {}, sub)] : []));
  banner.hidden = false;
  await wait(seconds, skippable);
  banner.hidden = true;
  world.skip = null;
}

/** Keep a signature move's name and effect on show, or clear it. */
function explain(special) {
  effect.hidden = !special;
  if (special) effect.replaceChildren(el('b', {}, special.name), ` ${special.text}`);
}

/** Cross swords, the winner driving the loser back to where the rules now put them. */
async function strike(r) {
  const m = world.match;
  const w = world.fighters[r.winner];
  const l = world.fighters[1 - r.winner];
  const clashes = r.steps ? 3 + r.steps : 2;
  const from = [w.goal, l.goal];
  const to = [spot(r.winner, m.lead), spot(1 - r.winner, m.lead)];
  for (let i = 1; i <= clashes; i++) {
    const k = i / clashes;
    w.act(i % 2 ? 'high' : 'low');
    l.act(i % 2 ? 'high' : i % 4 ? 'low' : 'guard');
    w.go(from[0] + (to[0] - from[0]) * k, 0.22);
    l.go(from[1] + (to[1] - from[1]) * k, 0.22);
    await wait(0.13);
    fx('clash');
    burst((w.x + l.x) / 2, ROOM.floor - (i % 2 ? 42 : 30));
    await wait(0.12);
  }
  if (!r.steps) {
    for (const f of [w, l]) f.act('guard', 0.4);
    await wait(0.4);
    return;
  }
  w.act('lunge', 0.4);
  await wait(0.1);
  if (m.champion !== null) {
    l.act('yield');
    l.armed = false;
    world.sword = { x: l.x, y: ROOM.floor - 40, vx: r.winner ? -38 : 38, vy: -120, a: 0 };
    fx('ko');
    await wait(1.1);
    return;
  }
  l.act('hit', 0.45);
  fx('hit');
  await wait(0.55);
}

// ---- Match flow ----

/** Play a full fight and return the winning side. `humans` says which sides people control. */
async function fight({ a, b, scene, note, humans, level, rung = 0, practice = false }) {
  const m = new Match(a, b, { level });
  cast(scene, a, b);
  show(null);
  world.match = m;
  world.fighting = true;
  pauseButton.hidden = false;
  playTune(rung === PIRATES.length - 2 ? 'storm' : ROOM_TUNES[scene]);
  panel.replaceChildren();
  panel.hidden = false;
  world.fighters.forEach((f, i) => {
    f.x = i ? ROOM.w + 24 : -24;
    f.go(spot(i, 0), 1.9);
    f.act('walk', 1.9);
  });
  await announce(note, `${pirate(a).name} against ${pirate(b).name}`, 2.3, true);
  for (const f of world.fighters) { f.x = f.goal; f.act('idle'); }
  for (;;) {
    while (m.champion === null) await exchange(m, humans, rung);
    if (!practice) break;
    await resetMachine(m);
  }
  const won = m.champion;
  fx('win');
  await say(won, pirate(m.sides[won].id).win, 'win');
  await say(1 - won, pirate(m.sides[1 - won].id).lose, 'yield');
  world.fighting = false;
  pauseButton.hidden = true;
  return won;
}

/** End a practice bout: the machine breaks down or gloats, then both square up again. */
async function resetMachine(m) {
  const won = m.champion;
  const engine = world.fighters[1];
  const lines = won === 0 ? TRAINER.breakdowns : TRAINER.gloats;
  panel.replaceChildren();
  fx(won === 0 ? 'win' : 'tick');
  await say(1, shuffle(lines, Math.random)[0], won === 0 ? 'yield' : 'win');
  if (won === 0) {
    for (let i = 0; i < 3; i++) { fx('hit'); engine.x += i % 2 ? 3 : -3; await wait(0.25); }
    fx('special');
  }
  world.sword = null;
  m.restart();
  world.fighters.forEach((f, i) => { f.armed = true; f.act('walk', 1.1); f.go(spot(i, 0), 1.1); });
  await wait(1.2);
}

/** Add a warning to a prompt when that side is one step from losing. */
function prompt(m, side, text) {
  const back = side ? m.lead : -m.lead;
  if (back === STEPS - 1) return `${text}. One more step back and you lose`;
  return m.exchange?.effect === 'broadside' && back === STEPS - 2 ? `${text}. Miss this and you lose` : text;
}

/** Play one insult and its comeback. */
async function exchange(m, humans, rung) {
  const from = m.attacker;
  const to = m.defender;
  const [p, q] = [pirate(m.sides[from].id), pirate(m.sides[to].id)];
  const both = humans[0] && humans[1];
  let pick;
  if (humans[from]) {
    world.fighters[from].act('think');
    pick = await choose({ title: prompt(m, from, both ? `${p.name}, pick an insult` : 'Pick an insult'), options: m.hand.map((h) => h.text), seconds: 15, special: m.canSpecial ? p.special : null });
    pick.index ??= 0;
  } else {
    waiting(`${p.name} is choosing an insult`);
    await wait(0.7 + Math.random() * 0.6);
    pick = m.aiAttack();
  }
  const ex = m.attack(pick.index, pick.special);
  panel.replaceChildren();
  if (ex.effect) {
    fx('special');
    explain(null);
    await announce(p.special.name, p.special.text, 2.6, true);
  }
  explain(ex.effect ? p.special : null);
  await say(from, ex.text);
  logInsult(ex.author, ex.subject);
  let index;
  world.fighters[to].act('think');
  if (humans[to]) {
    speech.hidden = false;
    ({ index } = await choose({ title: prompt(m, to, both ? `${q.name}, pick a comeback` : 'Pick a comeback'), options: ex.options.map((o) => o.text), seconds: ex.seconds, effect: ex.effect, stock: ex.options.at(-1) }));
    speech.hidden = true;
  } else {
    waiting(`${q.name} is thinking`);
    await wait(0.8 + Math.random() * 1.1);
    index = m.aiAnswer(rung);
  }
  panel.replaceChildren();
  const r = m.answer(index);
  if (r.reply) await say(to, r.reply.text);
  else await announce('Too slow', `${q.name} had nothing to say`, 1.1);
  if (r.correct) logInsult(r.author, r.subject, r.reply.text);
  await strike(r);
  explain(null);
  if (q.id !== TRAINER.id && p.id === TRAINER.id && !r.correct) await reveal(r);
}

/** Say what the computer is doing in the panel. */
function waiting(text) {
  panel.replaceChildren(el('header', {}, el('span', {}, text)));
}

/** In practice, show the comeback that would have worked. */
function reveal(r) {
  return new Promise((resolve, reject) => {
    const c = { reject };
    const next = button('Next insult', () => { world.timers = world.timers.filter((t) => t !== c); panel.replaceChildren(); resolve(); }, 'btn main');
    Object.assign(c, { at: Infinity, resolve });
    world.timers.push(c);
    panel.replaceChildren(el('p', { className: 'note' }, 'The comeback was: ', el('b', {}, r.answer)), el('div', { className: 'row' }, next));
    next.focus({ preventScroll: true });
  });
}

/** Run a flow and ignore the unwinding when the player quits it. */
function run(flow) {
  clearFight();
  flow().catch((e) => { if (!(e instanceof Quit)) throw e; });
}

/** List actions in the panel, under any closing words. */
function verbs(actions, ...words) {
  show(null);
  panel.replaceChildren(...words, el('div', { className: 'verbs' }, ...actions));
  panel.hidden = false;
  panel.querySelector('button').focus({ preventScroll: true });
}

/** Climb the arcade ladder from a given rung. */
function arcade(id, level, rivals = ladder(id), rung = 0) {
  run(async () => {
    const foe = rivals[rung];
    const won = (await fight({ a: id, b: foe, scene: pirate(foe).home, note: rung === rivals.length - 1 ? 'Final fight' : `Fight ${rung + 1} of ${rivals.length}`, humans: [true, false], level, rung })) === 0;
    if (won && rung === rivals.length - 1) return ending(id);
    verbs([won ? button('Next fight', () => arcade(id, level, rivals, rung + 1)) : button('Fight again', () => arcade(id, level, rivals, rung)), button('Main menu', title)]);
  });
}

/** Celebrate a cleared ladder. */
function ending(id) {
  if (!save.cleared.includes(id)) save.cleared.push(id);
  persist();
  cast('beach', id, world.fighters[1].id);
  world.fighters[0].act('win');
  world.fighters[1].act('yield');
  world.fighters[1].armed = false;
  verbs([button('Pick another pirate', () => select('arcade')), button('Main menu', title)],
    el('p', {}, `${pirate(id).name} has the last word. Every rival beaten, and the ladder finished with ${save.cleared.length} of ${PIRATES.length} pirates.`));
}

/** Play a single match, then offer a rematch. */
function single(a, b, scene, mode, level) {
  run(async () => {
    await fight({ a, b, scene, note: mode === 'practice' ? 'Practice' : 'Duel', humans: [true, mode === 'duel'], level, practice: mode === 'practice' });
    verbs([button('Rematch', () => single(a, b, scene, mode, level)), button('Change pirates', () => select(mode)), button('Main menu', title)]);
  });
}

// ---- Menus ----

/** The heading bar shared by every menu page. */
const bar = (text) => el('header', {}, el('h2', {}, text), button('Main menu', title));

/** Show the title screen. */
function title() {
  clearFight();
  const [a, b] = shuffle(PIRATES, Math.random);
  cast(shuffle(SCENES, Math.random)[0].id, a.id, b.id);
  playTune('title');
  const sound = button(save.sound ? 'Sound: on' : 'Sound: off', () => { setSound(!save.sound); persist(); sound.textContent = save.sound ? 'Sound: on' : 'Sound: off'; });
  verbs([button('Arcade', () => select('arcade')), button('Two players', () => select('duel')), button('Practice', () => select('practice')),
    button('Logbook', () => logbook('quill')), button('How to play', howTo), sound]);
  screen.replaceChildren(el('h1', {}, 'Tongue and Cutlass'));
}

/** Choose pirates, one side at a time. */
function select(mode, first = null) {
  clearFight();
  const two = mode === 'duel';
  const bio = el('div', { className: 'bio' });
  /** Describe the pirate under the pointer or focus. */
  const describe = (p) => {
    const stat = (name, n) => [el('dt', {}, name), el('dd', { attrs: { 'aria-label': `${n} of 5` } }, ...[1, 2, 3, 4, 5].map((i) => el('i', { className: i <= n ? 'on' : '' })))];
    bio.replaceChildren(el('h2', {}, p.name), el('p', { className: 'job' }, p.job),
      el('dl', { className: 'stats' }, ...stat('Thinking time', p.nerve), ...stat('Flair gain', p.flair)),
      el('p', {}, `${p.special.name}: ${p.special.text.toLowerCase()}.`),
      el('p', { className: 'job' }, `"${LINES[p.id].brains[0]}"`));
  };
  const cards = PIRATES.map((p) => {
    const c = canvas(56, 64);
    portrait(c, p.id, Boolean(first));
    const card = button(c, () => {
      if (mode === 'practice') return single(p.id, TRAINER.id, TRAINER.home, mode, save.level);
      if (!two) return arcade(p.id, save.level);
      return first ? stages(mode, first, p.id) : select(mode, p.id);
    }, `card${first === p.id ? ' on' : ''}`);
    card.append(el('span', {}, p.name));
    card.onfocus = card.onmouseenter = () => describe(p);
    return card;
  });
  const levels = Object.entries(LEVELS).map(([k, v]) => {
    const b = button(v.name, () => { save.level = k; persist(); levels.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }, 'level');
    b.setAttribute('aria-pressed', String(save.level === k));
    return b;
  });
  const heading = !two ? 'Pick your pirate' : mode === 'duel' ? `Player ${first ? 2 : 1}, pick your pirate` : 'Pick your pirate';
  show(el('div', { className: 'page' }, bar(heading), el('div', { className: 'pick' }, el('div', { className: 'grid' }, ...cards), bio),
    el('fieldset', {}, el('legend', {}, 'Difficulty'), ...levels)), '.card');
}

/** Choose where to fight. */
function stages(mode, a, b) {
  const thumbs = SCENES.filter((s) => s.id !== TRAINER.home).map((s) => {
    const c = canvas(ROOM.w, ROOM.h);
    drawScene(c.getContext('2d'), s.id, 2, true);
    const t = button(c, () => single(a, b, s.id, mode, save.level), 'thumb');
    t.append(el('span', {}, s.name));
    return t;
  });
  show(el('div', { className: 'page' }, bar('Pick a place to fight'), el('div', { className: 'thumbs' }, ...thumbs)), '.thumb');
}

/** Show insults heard so far and what beat them. */
function logbook(id) {
  const keys = Object.keys(SUBJECTS);
  const heard = (p) => keys.filter((k) => `${p}:${k}` in save.log);
  const tabs = [...PIRATES, TRAINER].map((p) => {
    const b = button(el('span', {}, p.name), () => logbook(p.id), 'tab');
    b.append(el('span', {}, `${heard(p.id).length}/16`));
    b.setAttribute('aria-pressed', String(p.id === id));
    return b;
  });
  const rows = heard(id).map((k) => el('tr', {}, el('td', {}, LINES[id][k][0]),
    save.log[`${id}:${k}`] ? el('td', {}, save.log[`${id}:${k}`]) : el('td', { className: 'dim' }, 'Nothing yet')));
  const body = rows.length
    ? el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Insult'), el('th', {}, 'Beaten by'))), el('tbody', {}, ...rows))
    : el('p', { className: 'dim' }, `You have not heard ${pirate(id).name} insult anyone yet.`);
  show(el('div', { className: 'page' }, bar('Logbook'), el('div', { className: 'log' }, el('div', { className: 'tabs' }, ...tabs), el('div', { className: 'entries', tabIndex: 0, attrs: { role: 'region', 'aria-label': 'Insults heard' } }, body))), '[aria-pressed="true"]');
}

/** Explain the rules. */
function howTo() {
  const lines = ['One pirate throws an insult. The other has a few seconds to pick the comeback that fits it.',
    'The right comeback drives your rival back a step and gives you the next insult. A wrong one, or silence, drives you back instead.',
    'Three steps back from the middle and the fight is lost. Win an exchange to take the ground back.',
    'All pirates trade insults on the same 16 subjects, each in their own words. Learn what an insult is really about and you can answer it as anyone.',
    'Stuck? The last reply on the list fits any insult. The first time in a fight it holds your ground. After that it costs you a step.',
    'Every exchange builds flair, and winning builds it faster. When your signature move appears, press S before you insult to use it.',
    'Use the mouse or touch, the arrow keys and Enter, or the number keys. Space skips speech and Escape pauses.'];
  show(el('div', { className: 'page' }, bar('How to play'), el('ul', { className: 'howto' }, ...lines.map((l) => el('li', {}, l)))));
}

/** Pause the fight, or carry on. */
function togglePause() {
  if (!world.fighting) return;
  world.paused = !world.paused;
  if (!world.paused) return pause.close();
  pause.replaceChildren(el('div', {}, el('h2', { id: 'pause-title' }, 'Paused'), button('Keep fighting', togglePause, 'btn main'), button('Leave fight', () => { togglePause(); title(); })));
  pause.showModal();
}
pauseButton.addEventListener('pointerdown', (e) => e.stopPropagation());
pauseButton.addEventListener('click', togglePause);
pause.addEventListener('cancel', (e) => { e.preventDefault(); togglePause(); });

/** Move focus to the nearest control in a direction. */
function moveFocus(dx, dy) {
  const here = document.activeElement?.getBoundingClientRect();
  const all = [...(world.paused ? pause : $('game')).querySelectorAll('button')].filter((b) => b.offsetParent && !b.classList.contains('unseen') && b !== document.activeElement);
  if (!here?.width) return all[0]?.focus();
  let best = null;
  for (const b of all) {
    const r = b.getBoundingClientRect();
    const x = r.left + r.width / 2 - here.left - here.width / 2;
    const y = r.top + r.height / 2 - here.top - here.height / 2;
    const ahead = x * dx + y * dy;
    const score = ahead + Math.abs(x * dy + y * dx) * 2;
    if (ahead > 4 && (!best || score < best.score)) best = { b, score };
  }
  if (best) { best.b.focus(); fx('move'); }
}

addEventListener('keydown', (e) => {
  unlock();
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (arrows[e.key] && !document.activeElement?.classList.contains('entries')) { e.preventDefault(); moveFocus(...arrows[e.key]); return; }
  if (e.repeat) return;
  if (e.key === 'Escape' && !world.paused && world.fighting) { e.preventDefault(); togglePause(); return; }
  if (world.paused) return;
  if (world.choice && /^[1-7]$/.test(e.key)) {
    const b = world.choice.buttons[e.key - 1];
    if (b && !b.classList.contains('unseen')) b.click();
  } else if (e.key.toLowerCase() === 's' && world.choice?.toggle) world.choice.toggle.click();
  else if ((e.key === ' ' || e.key === 'Enter') && world.skip) { e.preventDefault(); world.skip(); }
});
addEventListener('pointerdown', () => { unlock(); if (!world.paused) world.skip?.(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && world.fighting && !world.paused) togglePause(); });

title();
requestAnimationFrame(frame);
