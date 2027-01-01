import { PIRATES, pirate } from './data/pirates.js';
import { LINES, SUBJECTS } from './data/lines.js';
import { LEVELS, Match, ladder, shuffle } from './engine.js';
import { Fighter, pitchOf, portrait } from './art/fighter.js';
import { SCENES, drawScene } from './art/scenes.js';
import { Pen, canvas } from './art/px.js';
import { fx, mumble, playTune, setSound, unlock } from './audio.js';
import { logInsult, persist, save } from './store.js';

const $ = (id) => document.getElementById(id);
const [view, hud, speech, banner, panel, screen, pause] = ['view', 'hud', 'speech', 'banner', 'panel', 'screen', 'pause'].map($);
const ctx = view.getContext('2d');
const FLOOR = 186;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Thrown to unwind a fight when the player quits. */
class Quit extends Error {}

const world = { t: 0, scene: 'harbour', fighters: [], sparks: [], shake: 0, match: null, timers: [], choice: null, paused: false, skip: null, fighting: false };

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

/** Set which stage and pirates are on view. */
function cast(scene, a, b) {
  world.scene = scene;
  world.fighters = [new Fighter(a, 0), new Fighter(b, 1)];
  world.sparks = [];
}

/** Hide everything that belongs to a fight. */
function clearFight() {
  const timers = world.timers;
  const choice = world.choice;
  Object.assign(world, { timers: [], choice: null, match: null, fighting: false, skip: null });
  for (const t of timers) t.reject(new Quit());
  choice?.reject(new Quit());
  for (const n of [hud, speech, banner, panel]) n.hidden = true;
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
  world.shake = Math.max(0, world.shake - dt * 14);
  for (const f of world.fighters) f.update(dt);
  for (const s of world.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; s.life -= dt; }
  world.sparks = world.sparks.filter((s) => s.life > 0);
  const due = world.timers.filter((t) => t.at <= world.t);
  world.timers = world.timers.filter((t) => t.at > world.t);
  for (const t of due) t.resolve();
  if (world.choice) tickChoice(dt);
}

/** Paint the stage, pirates and sparks. */
function draw() {
  const k = calm.matches ? 0 : world.shake;
  const mid = world.fighters.length ? (world.fighters[0].pose.dx - world.fighters[1].pose.dx) / 2 : 0;
  ctx.save();
  ctx.translate(Math.round((Math.random() - 0.5) * k), Math.round((Math.random() - 0.5) * k));
  const s = drawScene(ctx, world.scene, world.t, -mid * 0.3);
  const order = world.fighters[0]?.name === 'lunge' ? [1, 0] : [0, 1];
  for (const i of order) world.fighters[i]?.draw(ctx, i ? 308 : 172, FLOOR, s.light);
  const p = new Pen(ctx);
  for (const q of world.sparks) p.rect(q.color, q.x, q.y, q.size, q.size).glow(q.color, q.x, q.y, 6, 0.4);
  ctx.restore();
}

/** Throw sparks from a point. */
function burst(x, y, colors, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 150;
    world.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: 0.25 + Math.random() * 0.4, size: 1 + (i % 3), color: colors[i % colors.length] });
  }
}

// ---- Choices ----

/** Ask for one of several lines. Resolves to an index, or null when time runs out. */
function choose({ title, options, seconds, effect = null, special = null }) {
  return new Promise((resolve, reject) => {
    const c = { options, seconds, left: seconds, effect, resolve, reject, special: false, shuffled: false, beat: 0 };
    c.buttons = options.map((text, i) => {
      const words = effect === 'ink' ? text.split(' ').map((w, n) => ((n * 7 + i * 3 + w.length) % 5 < 2 ? el('span', { className: 'ink' }, w) : w)) : [text];
      const line = el('span');
      words.forEach((w, n) => line.append(n ? ' ' : '', w));
      return el('button', { type: 'button', className: 'choice', onclick: () => settle(i) }, el('kbd', {}, String(i + 1)), line);
    });
    c.fill = el('i');
    c.time = el('div', { className: 'time' }, c.fill);
    const toggle = special && el('button', { type: 'button', className: 'signature', title: special.text, attrs: { 'aria-pressed': 'false' }, onclick: () => {
      c.special = !c.special;
      toggle.setAttribute('aria-pressed', String(c.special));
      fx(c.special ? 'special' : 'move');
    } }, `S: ${special.name}`);
    c.toggle = toggle;
    c.list = el('div', { id: 'choices', className: options.length > 4 ? 'six' : '' }, ...c.buttons);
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
  const over = world.match?.tick(dt);
  showClock();
  if (over || c.left <= 0) settle(null);
}

// ---- Fight display ----

/** Build the health bars for a match. */
function buildHud(m) {
  const sides = m.sides.map((s, i) => el('div', { className: `side ${i ? 'right' : 'left'}` },
    el('div', { className: 'bar' }, el('i', { className: 'lag' }), el('i')),
    el('div', { className: 'name' }, pirate(s.id).name, ...(m.practice ? [] : [el('span', { className: 'pip' }), el('span', { className: 'pip' })])),
    el('div', { className: 'flair' }, el('i'))));
  hud.replaceChildren(sides[0], el('div', { id: 'clock' }), sides[1]);
  hud.hidden = false;
  showHud();
}

/** Update health, flair and round wins. */
function showHud() {
  const m = world.match;
  m.sides.forEach((s, i) => {
    const side = hud.children[i * 2];
    for (const bar of side.querySelectorAll('.bar i')) bar.style.transform = `scaleX(${s.hp / s.maxHp})`;
    const flair = side.querySelector('.flair');
    flair.firstChild.style.transform = `scaleX(${s.meter / 100})`;
    flair.classList.toggle('full', s.meter >= 100);
    side.querySelectorAll('.pip').forEach((p, n) => p.classList.toggle('won', n < s.wins));
  });
  showClock();
}

/** Update the round clock. */
function showClock() {
  const c = $('clock');
  if (c && world.match) c.textContent = world.match.practice ? '' : Math.ceil(world.match.clock);
}

/** Have one side say a line. Click or press a key to move on. */
async function say(side, text, act = 'talk') {
  const f = world.fighters[side];
  const seconds = 1 + text.length * 0.034;
  f.act(act, seconds);
  f.talk = seconds * 0.75;
  speech.textContent = text;
  speech.className = side ? 'right' : 'left';
  speech.style.color = pirate(f.id).color;
  speech.hidden = false;
  mumble(pitchOf(f.id), text);
  await wait(seconds, true);
  speech.hidden = true;
  f.talk = 0;
  world.skip = null;
}

/** Flash a large message. */
async function announce(text, sub = '', seconds = 1.3) {
  banner.replaceChildren(text, ...(sub ? [el('small', {}, sub)] : []));
  banner.hidden = false;
  await wait(seconds);
  banner.hidden = true;
}

/** Show the blow that settles an exchange. */
async function strike(r) {
  const w = world.fighters[r.winner];
  const l = world.fighters[1 - r.winner];
  const mid = 240 + (r.winner ? -1 : 1) * 24;
  if (r.correct) {
    l.act('lunge', 0.34);
    w.act('parry', 0.4);
    await wait(0.2);
    fx('clash');
    burst(240, 116, ['#ffffff', '#ffe9a0', '#a8e0ff'], 16);
    await wait(0.2);
  }
  w.act('lunge', 0.45);
  await wait(0.13);
  l.act(world.match.sides[1 - r.winner].hp === 0 && !world.match.practice ? 'ko' : 'hit', world.match.winner === null ? 0.5 : Infinity);
  l.flash = 0.16;
  world.shake = 5 + r.damage / 5;
  fx('hit');
  burst(mid, 112, ['#ffd166', '#ff7a6b', '#ffffff'], 22);
  showHud();
  await wait(0.5);
  if (r.combo > 1 && world.match.winner === null) await announce(`${r.combo} in a row`, `${pirate(w.id).name} is on a roll`, 0.9);
}

// ---- Match flow ----

/** Play a full match and return the winning side. `humans` says which sides people control. */
async function fight({ a, b, scene, humans, level, rung = 0, practice = false }) {
  const m = new Match(a, b, { level, practice });
  cast(scene, a, b);
  show(null);
  world.match = m;
  world.fighting = true;
  playTune(SCENES.findIndex((s) => s.id === scene) + 1, rung === 8);
  buildHud(m);
  panel.replaceChildren();
  panel.hidden = false;
  while (m.champion === null) {
    for (const f of world.fighters) f.act('idle');
    showHud();
    await announce(practice ? 'Practice' : `Round ${m.round}`, `${pirate(m.sides[m.attacker].id).name} starts`);
    while (m.winner === null) await exchange(m, humans, rung);
    await endRound(m);
    if (m.champion === null) m.startRound();
  }
  world.fighters[m.champion].act('win');
  fx('win');
  await wait(1.6);
  hud.hidden = panel.hidden = true;
  world.fighting = false;
  return m.champion;
}

/** Show who won a round. */
async function endRound(m) {
  showHud();
  panel.replaceChildren();
  if (m.winner === 'draw') return announce('Draw', 'Neither pirate gives an inch', 1.8);
  const out = m.sides[1 - m.winner].hp === 0;
  fx(out ? 'ko' : 'tick');
  const flawless = m.sides[m.winner].hp === m.sides[m.winner].maxHp;
  return announce(out ? 'Knockout' : 'Time', flawless ? 'Not a scratch' : `${pirate(m.sides[m.winner].id).name} takes the round`, 2);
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
    pick = await choose({ title: both ? `${p.name}, pick an insult` : 'Pick an insult', options: m.hand.map((h) => h.text), seconds: 15, special: m.canSpecial ? p.special : null });
    if (m.winner !== null) return;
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
    world.fighters[from].flash = 0.2;
    showHud();
    await announce(p.special.name, p.special.text, 1.5);
  }
  await say(from, ex.text);
  logInsult(p.id, ex.subject);
  let index;
  world.fighters[to].act('think');
  if (humans[to]) {
    speech.hidden = false;
    ({ index } = await choose({ title: both ? `${q.name}, pick a comeback` : 'Pick a comeback', options: ex.options.map((o) => o.text), seconds: ex.seconds, effect: ex.effect }));
    speech.hidden = true;
  } else {
    waiting(`${q.name} is thinking`);
    await wait(0.8 + Math.random() * 1.1);
    index = m.aiAnswer(rung);
  }
  panel.replaceChildren();
  const expired = index === null && m.clock === 0;
  if (expired) return;
  const r = m.answer(index);
  if (r.reply) await say(to, r.reply.text);
  else await announce('Too slow', `${q.name} had nothing to say`, 1.1);
  if (r.correct) logInsult(p.id, r.subject, r.reply.text);
  await strike(r);
  if (m.practice && !r.correct && humans[to]) await reveal(r);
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

/** Show the two fighters before a match. */
async function versus(a, b, scene, note) {
  const [x, y] = [a, b].map((id, i) => { const c = canvas(80, 80); portrait(c, id, { flip: i === 1, bg: i ? '#4a2038' : '#22386a' }); return c; });
  show(el('div', { className: 'versus' },
    el('figure', {}, x, el('figcaption', {}, pirate(a).name)),
    el('div', { className: 'mid' }, el('b', {}, 'vs'), el('span', {}, note), el('span', {}, SCENES.find((s) => s.id === scene).name)),
    el('figure', {}, y, el('figcaption', {}, pirate(b).name))));
  fx('special');
  await wait(2.4, true);
  world.skip = null;
}

/** Show the winner's parting words with ways onward. */
function result(side, actions) {
  const w = pirate(world.fighters[side].id);
  const l = pirate(world.fighters[1 - side].id);
  const quote = (p, text) => { const q = el('blockquote', {}, `${p.name}: ${text}`); q.style.color = p.color; return q; };
  show(el('div', { className: 'result' }, quote(w, w.win), quote(l, l.lose), el('div', { className: 'row' }, ...actions)));
}

/** Climb the arcade ladder from a given rung. */
function arcade(id, level, rivals = ladder(id), rung = 0) {
  run(async () => {
    const foe = rivals[rung];
    const scene = pirate(foe).home;
    await versus(id, foe, scene, rung === 8 ? 'Final fight' : `Fight ${rung + 1} of 9`);
    const won = (await fight({ a: id, b: foe, scene, humans: [true, false], level, rung })) === 0;
    if (won && rung === 8) return ending(id);
    result(won ? 0 : 1, won
      ? [button('Next fight', () => arcade(id, level, rivals, rung + 1), 'btn main'), button('Main menu', title)]
      : [button('Fight again', () => arcade(id, level, rivals, rung), 'btn main'), button('Main menu', title)]);
  });
}

/** Celebrate a cleared ladder. */
function ending(id) {
  if (!save.cleared.includes(id)) save.cleared.push(id);
  persist();
  cast('beach', id, world.fighters[1].id);
  world.fighters[0].act('win');
  world.fighters[1].act('ko');
  show(el('div', { className: 'result' }, el('h2', {}, `${pirate(id).name} has the last word`),
    el('p', { className: 'note' }, `Nine rivals beaten. You have finished the ladder with ${save.cleared.length} of ${PIRATES.length} pirates.`),
    el('div', { className: 'row' }, button('Pick another pirate', () => select('arcade'), 'btn main'), button('Main menu', title))));
}

/** Play a single match, then offer a rematch. */
function single(a, b, scene, mode, level) {
  run(async () => {
    await versus(a, b, scene, mode === 'practice' ? 'Practice' : 'Best of three');
    const side = await fight({ a, b, scene, humans: [true, mode === 'duel'], level, practice: mode === 'practice' });
    result(side, [button('Rematch', () => single(a, b, scene, mode, level), 'btn main'), button('Change pirates', () => select(mode)), button('Main menu', title)]);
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
  playTune(0);
  const sound = button(save.sound ? 'Sound: on' : 'Sound: off', () => { setSound(!save.sound); persist(); sound.textContent = save.sound ? 'Sound: on' : 'Sound: off'; });
  show(el('div', { className: 'title' }, el('h1', {}, 'Tongue and Cutlass'),
    el('div', { className: 'menu' }, button('Arcade', () => select('arcade'), 'btn main'), button('Two players', () => select('duel')), button('Practice', () => select('practice')),
      button('Logbook', () => logbook('quill')), button('How to play', howTo), sound)));
}

/** Choose pirates, one side at a time. */
function select(mode, first = null) {
  clearFight();
  const two = mode !== 'arcade';
  const bio = el('div', { className: 'bio' });
  /** Describe the pirate under the pointer or focus. */
  const describe = (p) => {
    const stat = (name, n) => [el('dt', {}, name), el('dd', { attrs: { 'aria-label': `${n} of 5` } }, ...[1, 2, 3, 4, 5].map((i) => el('i', { className: i <= n ? 'on' : '' })))];
    bio.replaceChildren(el('h2', {}, p.name), el('p', { className: 'job' }, p.job),
      el('dl', { className: 'stats' }, ...stat('Health', p.grit), ...stat('Damage', p.bite), ...stat('Thinking time', p.nerve), ...stat('Flair gain', p.flair)),
      el('p', {}, `${p.special.name}: ${p.special.text.toLowerCase()}.`),
      el('p', { className: 'job' }, `"${LINES[p.id].brains[0]}"`));
  };
  const cards = PIRATES.map((p) => {
    const c = canvas(80, 100);
    portrait(c, p.id, { bg: first ? '#4a2038' : '#22386a' });
    const card = button(c, () => {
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
  const heading = !two ? 'Pick your pirate' : mode === 'duel' ? `Player ${first ? 2 : 1}, pick your pirate` : first ? 'Pick your rival' : 'Pick your pirate';
  show(el('div', { className: 'page' }, bar(heading), el('div', { className: 'pick' }, el('div', { className: 'grid' }, ...cards), bio),
    el('fieldset', {}, el('legend', {}, 'Difficulty'), ...levels)), '.card');
}

/** Choose where to fight. */
function stages(mode, a, b) {
  const thumbs = SCENES.map((s) => {
    const c = canvas(480, 270);
    drawScene(c.getContext('2d'), s.id, 2);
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
  const tabs = PIRATES.map((p) => {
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
    'The right comeback wounds your rival and gives you the next insult. A wrong one, or silence, wounds you.',
    'All pirates trade insults on the same 16 subjects, each in their own words. Learn what an insult is really about and you can answer it as anyone.',
    'Win several exchanges in a row to hit harder.',
    'When your flair bar is full, press S before you insult to use your signature move.',
    'Win two rounds to win the fight. If the clock runs out, the healthier pirate takes the round.',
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
  if (world.choice && /^[1-6]$/.test(e.key)) {
    const b = world.choice.buttons[e.key - 1];
    if (b && !b.classList.contains('unseen')) b.click();
  } else if (e.key.toLowerCase() === 's' && world.choice?.toggle) world.choice.toggle.click();
  else if ((e.key === ' ' || e.key === 'Enter') && world.skip) { e.preventDefault(); world.skip(); }
});
addEventListener('pointerdown', () => { unlock(); if (!world.paused) world.skip?.(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && world.fighting && !world.paused) togglePause(); });

title();
requestAnimationFrame(frame);
