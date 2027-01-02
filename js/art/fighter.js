import { canvas, mix, rgb } from './px.js';

const W = 128;
const H = 84;
const OX = 64;
const OY = 78;
const RAD = Math.PI / 180;
const FRAME = 1 / 12;

/** Joint angles in degrees: 0 points down, 90 forward, 180 up. */
const POSES = {
  stand: { lean: 0, f1: 6, f2: 2, b1: -6, b2: -6, s1: 8, s2: 24, sw: 24, o1: -10, o2: 8, hd: 0, dx: 0 },
  idle: { lean: 3, f1: 38, f2: -2, b1: -26, b2: -34, s1: 52, s2: 92, sw: 99, o1: -46, o2: -120, hd: 0, dx: 0 },
  think: { lean: -3, f1: 30, f2: -4, b1: -20, b2: -26, s1: 34, s2: 76, sw: 70, o1: 28, o2: 150, hd: 0, dx: -1 },
  talk: { lean: 2, f1: 32, f2: -2, b1: -22, b2: -28, s1: 26, s2: 62, sw: 48, o1: 50, o2: 112, hd: 0, dx: 0 },
  high: { lean: 7, f1: 48, f2: 2, b1: -36, b2: -44, s1: 104, s2: 112, sw: 104, o1: -60, o2: -120, hd: 0, dx: 4 },
  low: { lean: 9, f1: 52, f2: 2, b1: -38, b2: -46, s1: 58, s2: 78, sw: 76, o1: -60, o2: -110, hd: 0, dx: 4 },
  lunge: { lean: 16, f1: 68, f2: 4, b1: -50, b2: -56, s1: 84, s2: 90, sw: 90, o1: -76, o2: -110, hd: 0, dx: 9 },
  guard: { lean: -6, f1: 30, f2: 0, b1: -30, b2: -40, s1: 62, s2: 116, sw: 142, o1: -50, o2: -120, hd: 0, dx: -2 },
  hit: { lean: -20, f1: 30, f2: -12, b1: -30, b2: -18, s1: 110, s2: 70, sw: 24, o1: 74, o2: 108, hd: -1, dx: -4 },
  yield: { lean: -7, f1: 14, f2: -4, b1: -14, b2: -18, s1: 128, s2: 172, sw: 0, o1: -118, o2: -168, hd: 0, dx: 0 },
  win: { lean: -3, f1: 14, f2: 0, b1: -14, b2: -16, s1: 142, s2: 168, sw: 176, o1: -42, o2: 48, hd: 0, dx: 0 },
  walkA: { lean: 3, f1: 26, f2: 4, b1: -18, b2: -34, s1: -6, s2: 18, sw: 30, o1: 20, o2: 34, hd: 0, dx: 0 },
  walkB: { lean: 3, f1: -14, f2: -32, b1: 24, b2: 4, s1: 16, s2: 34, sw: 30, o1: -16, o2: 4, hd: 0, dx: 0 },
};

/**
 * How each pirate is built and dressed.
 * Heads face right, one character per pixel, with the neck under column `neck`.
 * In every head: e is an eye, v the white beside it, m the mouth and n the pixels that open when talking.
 */
const LOOKS = {
  quill: {
    wide: 8, skin: '#9a5c38', sleeve: '#f0e8d0', coat: '#c8862a', legs: '#4a3a78', boots: '#2c1c20', blade: 20, sash: '#b8302c', pitch: 330, neck: 6,
    inks: { h: '#2a1830', H: '#4a2c50', r: '#c8302c', R: '#8a1c28', f: '#f8f4e8', F: '#a8b0c8', g: '#f0c850' },
    head: [
      'f..............', 'fF.............', '.fF..hhhh......', '.ffFhHHhhh.....', '..frrrrrrrr....', '.RRrrrrrrrr....', 'RR.hhhsssss....', '.hhhhsgggsg....',
      '.hHhhsgegse....', '.hhhssgggssS...', '..hhSsssssSS...', '..hhSssssmm....', '....SSsssnn....', '.....SSsS......'],
  },
  gale: {
    wide: 8, skin: '#d09870', sleeve: '#2848a8', coat: '#2848a8', legs: '#e0d8c0', boots: '#201820', blade: 22, curve: 2, tails: 13, buttons: '#f0c850', belt: '#8a5a28', pitch: 210, neck: 7,
    inks: { h: '#c8d4e8', H: '#8898c0', k: '#182458', K: '#2c3c88', g: '#f0c850', b: '#58c8f8', B: '#2878c8' },
    head: [
      '..bb...........', '.bBbb..........', '..bbkkkk.......', '...kkKKKkk.....', 'kkkKKKKKKKkkkk.', 'ggkkkkkkkkkkggg', '..hhhhsssss....', '.hhHhssvesv....',
      'hhHhhssvesvS...', 'hHh.hsssssSS...', 'hHh.hSsSsss....', 'hh..hSsssmm....', 'hH...SSssnn....', '.h...SSsS......'],
  },
  brisket: {
    wide: 13, skin: '#e89878', sleeve: '#e0d8c8', coat: '#e0d8c8', legs: '#3c5088', boots: '#3a2418', blade: 15, broad: true, belly: '#f8f4e8', bulk: 1, pitch: 130, neck: 6,
    inks: { w: '#f8f4e8', W: '#b8b8c8', o: '#c85020', O: '#8a3018' },
    head: [
      '...wwww.ww.....', '..wwwwwwwwW....', '..wwWwwwwWW....', '...wwwwwwW.....', '...wWwWwWW.....', '...WWWWWWW.....', '..sssssssss....', '..ssssOOsOO....',
      '..Ssssvesvs....', '.SsssssssSSS...', '..sssoooooSS...', '..ssooooooooo..', '..Soooommooo.o.', '...ooOonnOo....', '....oooooo.....'],
  },
  leech: {
    wide: 7, skin: '#e0d0c0', sleeve: '#2c7868', coat: '#2c7868', legs: '#283850', boots: '#181820', blade: 19, teeth: true, tails: 16, buttons: '#c8f0d8', pitch: 290, neck: 6,
    inks: { h: '#8088a0', H: '#585c78', r: '#a02838', g: '#88f8c0', G: '#208868', k: '#202838', c: '#c8f0d8' },
    head: [
      '...hhh.........', '..hHhhh........', '..hhhHh........', '...rrr.........', '..hhhhhhh......', '.hhHhhhsss.....', '.hHhhkkkkkk....', '.hhhssGggGg....',
      '..hhssGegGe....', '..hsssGgGGSS...', '...SssssssSS...', '...SSsssmm.....', '....SSssnn.....', '...cccccc......'],
  },
  fathom: {
    wide: 12, skin: '#b88a40', sleeve: '#a08050', coat: '#a08050', legs: '#907048', boots: '#383840', blade: 23, barb: true, bulk: 1, belt: '#4a3018', pitch: 95, neck: 6,
    inks: { o: '#d88828', O: '#8a4c18', y: '#f8d070', k: '#102830', K: '#1c5060', x: '#50402c' },
    head: [
      '.....OO........', '...ooooooo.....', '..oyyoooooO....', '.oyyooOOOOOO...', '.oyooOOkkkkOO..', '.oyooOkkkkkkO..', '.ooooOkeKkekO..', '.oOOoOkkKkkkO..',
      '.oOkOOkkmmkkO..', '.oOOoOOknnkOO..', '.ooooooOOOOO...', '..oooooooooO...', '.yOOyOOOyOOOy..', '..OOOOOOOOOO...'],
  },
  zephyrine: {
    wide: 8, skin: '#70402c', sleeve: '#8030a8', coat: '#8030a8', legs: '#582080', boots: '#281030', blade: 19, curve: 5, skirt: '#582080', sash: '#e8b838', pitch: 250, neck: 6,
    inks: { p: '#d03890', P: '#881c68', q: '#f878c0', g: '#f0c850', t: '#40e0c8', r: '#e04868' },
    head: [
      '....ppppp......', '..ppqqqppPP....', '.ppqqppPPppP...', '.pqppPPppppP...', '.pPPPppppgtg...', '..PpppppPPgP...', '...Pssssssss...', '.pPssssttstt...',
      '.pP.sssvesve...', '.pg.ssssssSS...', 'pPgg.Ssssss....', 'pP.g.Ssssmm....', 'P....SSssnn....', '.....SSsS......'],
  },
  agnes: {
    wide: 12, skin: '#c87c50', sleeve: '#c87c50', coat: '#68748c', legs: '#4c3428', boots: '#201c20', blade: 21, broad: true, apron: '#7a4020', bulk: 1, pitch: 150, neck: 6,
    inks: { o: '#f06820', O: '#a83418', y: '#f8b838', k: '#302428', g: '#c89038', G: '#88d8e8', x: '#3a2020' },
    head: [
      '..o...oo...o...', '..oo.oyo..oo...', '.ooyooyyooyo...', '.oOyyoyyoyoo...', '.oOooyoooooo...', '.OkkkkgGgkgG...', '..OOssgggsgg...', '..Osssssssss...',
      '..Sssssvesvs...', '..SsssxsssSS...', '..Ssssssssss...', '..SSsssssmm....', '...SSssssnn....', '...SSSsss......'],
  },
  kitty: {
    wide: 7, skin: '#e0a888', sleeve: '#40405c', coat: '#40405c', legs: '#40405c', boots: '#8a2444', blade: 21, curve: 3, sash: '#c82c50', tail: '#40405c', bell: '#f0c850', glow: '#78f858', pitch: 270, neck: 6,
    inks: { k: '#302e48', K: '#5c5c80', i: '#c87088', h: '#a83c20', H: '#e07030', g: '#f0c850', l: '#d82848' },
    head: [
      '...k.....k.....', '...kk...kkk....', '...kikkkkik....', '...kkKKKkkk....', '..kkKKkkkkkk...', '..kkKkkkkkkk...', '.hhkkkkkkkkk...', 'hHhkkkeekkee...',
      'hHhksskkskkS...', 'hHhhssssssSS...', 'hhHgsSsssss....', '.hHhSSssllm....', '.hh..SSsnnn....', 'hh...SSsS......'],
  },
  otto: {
    wide: 10, skin: '#d84898', sleeve: '#d84898', coat: '#383080', legs: '#d84898', boots: '#d84898', blade: 20, curve: 3, tentacles: true, buttons: '#f0c850', pitch: 180, neck: 8,
    inks: { k: '#282060', K: '#483c98', g: '#f0c850', q: '#f890c8', y: '#f8e8a0', p: '#a02870' },
    head: [
      '.......kkkk.......', '.....kkKKgKkk.....', '...kkKKKKKKKKkkk..', '..gggkkkkkkkkggg..', '..sqqssssss.......', '.sqqssspssss......', '.sqssssssssss.....', '.sspsssssssss.....',
      '.Ssssssssyyyy.....', '.SSspsssyyeeys....', '..SSssssyyyyys....', '...SSssssyyyss....', '....SSssssssss....', '....pSsSmsSsps....', '....p.pSnpS.ps....', '......p..p..p.....'],
  },
  nell: {
    wide: 8, skin: '#c88460', sleeve: '#e8e0d0', coat: '#e8e0d0', legs: '#2c5c8c', boots: '#5a3418', blade: 17, stripes: '#c83848', belt: '#8a5a28', satchel: '#8a5a28', pitch: 300, neck: 6,
    inks: { h: '#181428', H: '#3c3460', k: '#284838', K: '#3c6850', y: '#f0c850', p: '#f8f4e8', f: '#a05c40' },
    head: [
      '......kkk......', '....kkKKKkk....', '..kkKKKKKKKkk..', '.kKKKKKKKKKKKk.', 'kkKKKpppKKKKkkk', 'yykkkpppkkkkkyy', '..hhhhhhhhh....', '..hHhhssssyy...',
      '..hhhssvesv....', '..hHhsssssSS...', '..hhhsfsfsSS...', '..hhhSsssmm....', '...hhSsssnn....', '.....SSsS......'],
  },
  hester: {
    wide: 9, skin: '#e0b090', sleeve: '#788c50', coat: '#788c50', legs: '#605040', boots: '#2c6c3c', blade: 24, apron: '#d8c8a0', pitch: 215, neck: 6,
    inks: { s: '#e0b090', y: '#e0b850', Y: '#a87828', r: '#c83848', w: '#f8f8ff', W: '#a8a8c8', g: '#d8d8e8', l: '#58a048' },
    head: [
      '...............', '.....yyyy..l...', '....yyyyyyrr...', '...YyyyyyyYrl..', '...rrrrrrrrr...', 'yyyyyyyyyyyyyyy', '.YYYggggYYYYYY.', '.gg.gWgssss....',
      'gWggggsvesve...', 'ggg.ggsssssS...', '.g..gSsssssS...', '....gSssSmm....', '.....SSssnn....', '.....SSsS......'],
  },
  marrow: {
    wide: 8, skin: '#d8d4b0', sleeve: '#28504c', coat: '#28504c', legs: '#d8d4b0', boots: '#281c20', blade: 21, curve: 3, tails: 15, ragged: true, ribs: true, bones: true, pitch: 110, neck: 7,
    inks: { k: '#142020', K: '#28383c', c: '#88b890', w: '#e8e4c8', o: '#0c1414' },
    head: [
      '......kk.......', '....kkKKkk.....', '..kkKKwwKKkk...', '.kkKKKwwKKKKkk.', 'kcckkkkkkkkkcck', '.c..sssssss.cc.', '...sssssssss...', '...Ssooosoo....',
      '...Ssoeosoe....', '...SSooosoos...', '....SssssoS....', '....SSmsmsm....', '.....nnnnnn....', '.....SsSsSs....', '......SSSS.....'],
  },
};

/** The voice pitch for a pirate. */
export const pitchOf = (id) => LOOKS[id]?.pitch ?? 75;

const packed = new Map();
/** Turn a #rrggbb colour into one 32-bit pixel. */
function ink(hex) {
  if (!packed.has(hex)) {
    const [r, g, b] = rgb(hex);
    packed.set(hex, (255 << 24 | b << 16 | g << 8 | r) >>> 0);
  }
  return packed.get(hex);
}

const shades = new Map();
/** The dark, middle and light tones of a colour. */
function tones(hex) {
  if (!shades.has(hex)) shades.set(hex, [mix(hex, '#08082c', 0.48), hex, mix(hex, '#fff8d8', 0.3)]);
  return shades.get(hex);
}

/** Make a blank sprite canvas and its pixels, for one sprite only and never shared. */
function blankSheet() {
  const node = canvas(W, H);
  const ctx = node.getContext('2d');
  const img = ctx.createImageData(W, H);
  return { node, ctx, img, px: new Uint32Array(img.data.buffer) };
}

/** Plots hard-edged, three-tone shapes. The light comes from `lit`: 1 in front, -1 behind. */
class Plot {
  /** Start with a clear sheet. */
  constructor(px, lit) {
    this.px = px.fill(0);
    this.lit = lit;
  }

  /** Set one pixel, measured from the feet. */
  dot(x, y, hex) {
    const [i, j] = [Math.round(x) + OX, Math.round(y) + OY];
    if (i >= 0 && j >= 0 && i < W && j < H) this.px[j * W + i] = ink(hex);
  }

  /** Draw a tapered limb. */
  limb(x1, y1, x2, y2, w1, w2, hex, shift = 0) {
    const t = tones(hex);
    const [dx, dy] = [x2 - x1, y2 - y1];
    const len = dx * dx + dy * dy || 1;
    const pad = Math.max(w1, w2) / 2 + 1;
    for (let y = Math.floor(Math.min(y1, y2) - pad); y <= Math.max(y1, y2) + pad; y++) {
      for (let x = Math.floor(Math.min(x1, x2) - pad); x <= Math.max(x1, x2) + pad; x++) {
        const k = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len));
        const [ox, oy] = [x - x1 - dx * k, y - y1 - dy * k];
        const r = (w1 + (w2 - w1) * k) / 2;
        if (ox * ox + oy * oy > r * r) continue;
        const side = (ox * this.lit - oy * 0.8) / r;
        this.dot(x, y, t[Math.max(0, (side > 0.45 ? 2 : side < -0.3 ? 0 : 1) - shift)]);
      }
    }
  }

  /** Fill a polygon, lighter on the lit side. */
  shape(hex, p, shift = 0) {
    const t = tones(hex);
    const ys = p.filter((_, i) => i % 2);
    for (let y = Math.round(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const hits = [];
      for (let i = 0; i < p.length; i += 2) {
        const [ax, ay, bx, by] = [p[i], p[i + 1], p[(i + 2) % p.length], p[(i + 3) % p.length]];
        if ((ay <= y) !== (by <= y)) hits.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      hits.sort((a, b) => a - b);
      for (let i = 0; i + 1 < hits.length; i += 2) {
        const [l, r] = [Math.round(hits[i]), Math.round(hits[i + 1])];
        for (let x = l; x <= r; x++) {
          const f = (r === l ? 0.5 : (x - l) / (r - l) - 0.5) * 2 * this.lit;
          this.dot(x, y, t[Math.max(0, (f > 0.55 ? 2 : f < -0.3 ? 0 : 1) - shift)]);
        }
      }
    }
  }
}

/** Follow a limb from a point. */
const reach = (x, y, a, l) => [x + Math.sin(a * RAD) * l, y + Math.cos(a * RAD) * l];

/** Draw a sword from a hand. */
function weapon(p, L, x, y, a) {
  const n = L.blade;
  const [ux, uy] = [Math.sin(a * RAD), Math.cos(a * RAD)];
  for (let i = -2; i <= n; i += 0.5) {
    const bend = L.curve ? Math.sin((Math.max(0, i) / n) * Math.PI) * L.curve : 0;
    const [bx, by] = [x + ux * i + uy * bend, y + uy * i - ux * bend];
    if (i < 1) { p.dot(bx, by, '#6a4020'); continue; }
    if (L.broad && i > 2 && i < n - 1) p.dot(bx + uy, by - ux, '#7888a8');
    if (L.teeth && Math.floor(i) % 3 === 0) p.dot(bx - uy, by + ux, '#a8b8c8');
    p.dot(bx, by, i % 5 < 3 ? '#e8f0f8' : '#a8b8d8');
  }
  for (const s of [-2, -1, 0, 1, 2]) p.dot(x + ux + uy * s, y + uy - ux * s, '#e8b840');
  if (L.barb) for (const s of [1, 2, 3]) { p.dot(x + ux * (n - s) + uy * s, y + uy * (n - s) - ux * s, '#e8f0f8'); p.dot(x + ux * (n - s) - uy * s, y + uy * (n - s) + ux * s, '#a8b8d8'); }
}

/** Stamp a head with its neck at x, y. */
function stamp(p, L, x, y, o) {
  const skin = tones(L.skin);
  L.head.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = row[i];
      if (c === '.' || c === ' ') continue;
      let hex = c === 's' ? skin[1] : c === 'S' ? skin[0] : L.inks[c];
      if (c === 'v') hex = o.shut ? skin[0] : '#f8f8f0';
      if (c === 'e') hex = o.shut ? skin[0] : L.glow ?? (L.bones ? '#58ffa8' : L === LOOKS.fathom ? '#d8fff0' : '#101020');
      if (c === 'm') hex = o.talk ? '#50101c' : mix(L.skin, '#401018', 0.6);
      if (c === 'n') hex = o.talk ? (L.bones ? '#0c1414' : '#a83840') : skin[1];
      p.dot(x + i - L.neck, y + j - L.head.length + 1, hex);
    }
  });
}

/** Draw the pirate at the current pose, feet at 0, 0. */
function body(p, L, q, o) {
  const bulk = L.bulk ?? 0;
  const half = L.wide / 2;
  const leg = L.bones ? 2 : 4 + bulk;
  const arm = L.bones ? 2.4 : 3.2 + bulk * 0.6;
  const drop = Math.max(reach(0, 0, q.f1, 10)[1] + reach(0, 0, q.f2, 9)[1], reach(0, 0, q.b1, 10)[1] + reach(0, 0, q.b2, 9)[1]);
  const hy = -drop - 2;
  const [nx, ny] = [Math.sin(q.lean * RAD) * 15, hy - Math.cos(q.lean * RAD) * 15 + o.breath];
  const [sx, sy] = [nx * 0.9, ny + 3];

  const off = reach(sx - half * 0.5, sy, q.o1, 7);
  const offHand = reach(...off, q.o2, 7);
  p.limb(sx - half * 0.5, sy, ...off, arm, arm, L.sleeve, 1);
  p.limb(...off, ...offHand, arm, arm - 0.8, L.sleeve, 1);
  p.limb(...offHand, ...offHand, 2.6, 2.6, L.skin, 1);

  if (L.tail) {
    const curl = [[-half * 0.6, hy], [-half - 5, hy + 5], [-half - 10, hy + 3], [-half - 12 + o.sway, hy - 4], [-half - 10 + o.sway * 2, hy - 9]];
    for (let i = 1; i < curl.length; i++) p.limb(...curl[i - 1], ...curl[i], 2.6, 2.4, L.tail);
  }
  if (L.tails) {
    const back = -half - 4 - q.b1 * 0.06 + o.sway;
    p.shape(L.coat, [-half, hy - 3, half * 0.5, hy - 2, half * 0.2, hy + L.tails * 0.8, back, hy + L.tails], 1);
    if (L.ragged) for (let i = 0; i < 4; i++) p.shape(L.coat, [back + i * 2, hy + L.tails - 1, back + 1 + i * 2, hy + L.tails - 1, back + i * 2, hy + L.tails + 2 + (i % 2) * 2], 1);
  }
  if (L.tentacles) {
    for (const i of [0, 5, 1, 4, 2, 3]) {
      const x = (i - 2.5) * 4.6;
      const s = Math.round(Math.sin(o.t * 2.4 + i * 1.3) * 1.6);
      const curl = Math.sign(x);
      p.limb((i - 2.5) * 1.6, hy, x * 0.8 + s, hy * 0.4, 4, 3.4, L.skin, i % 2);
      p.limb(x * 0.8 + s, hy * 0.4, x * 1.1, -1, 3.4, 2.6, L.skin, i % 2);
      p.limb(x * 1.1, -1, x * 1.1 + curl * 4, -1 - (i % 2), 2.4, 1.6, L.skin, i % 2);
      p.dot(x * 0.9, hy * 0.3, '#f8b0d8');
      p.dot(x, hy * 0.15, '#f8b0d8');
    }
  } else if (L.skirt) {
    const [fx] = reach(0, 0, q.f1, 19);
    const [bx] = reach(0, 0, q.b1, 19);
    p.shape(L.boots, [bx - 2, -2, bx + 3, -2, bx + 4, 0, bx - 2, 0]);
    p.shape(L.boots, [fx - 2, -2, fx + 3, -2, fx + 5, 0, fx - 2, 0]);
    p.shape(L.skirt, [-half, hy - 2, half, hy - 2, fx + 4, -3, bx - 4, -3]);
    p.limb(half * 0.2, hy, (fx + bx) / 2, -4, 1, 1, L.skirt, 2);
    for (let x = Math.round(bx - 4); x <= fx + 4; x++) p.dot(x, -4, x % 3 ? '#e8b838' : '#a06820');
  } else {
    for (const [a, b, back] of [[q.b1, q.b2, 1], [q.f1, q.f2, 0]]) {
      const hx = (back ? -1 : 1) * half * 0.3;
      const knee = reach(hx, hy, a, 10);
      const foot = reach(...knee, b, 9);
      p.limb(hx, hy, ...knee, leg + 0.6, leg - 0.2, L.legs, back);
      p.limb(...knee, ...foot, leg - 0.4, leg - 1, L.legs, back);
      const top = [knee[0] + (foot[0] - knee[0]) * 0.45, knee[1] + (foot[1] - knee[1]) * 0.45];
      p.limb(...top, ...foot, L.bones ? 3.4 : leg + 0.4, leg - 0.2, L.boots, back);
      const [fx, fy] = [Math.round(foot[0]), Math.round(foot[1])];
      p.shape(L.boots, [fx - 2, fy - 1, fx + 2, fy - 1, fx + 4 + bulk, fy + 1, fx + 4 + bulk, fy + 2, fx - 2, fy + 2], back);
    }
  }

  p.shape(L.coat, [nx - half, ny + 2, nx - half * 0.4, ny, nx + half * 0.5, ny, nx + half * 0.9, ny + 2, half * 0.9, hy + 1, -half * 0.9, hy + 1]);
  if (L.belly) {
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y * 0.8 < 44) p.dot(half * 0.25 + x, hy - 5 + y, tones(L.belly)[x * p.lit - y > 5 ? 2 : x * p.lit - y < -4 ? 0 : 1]);
    p.dot(half * 0.6, hy - 6, '#c85030');
    p.dot(half * 0.1, hy - 2, '#c88830');
  } else if (L.apron) p.shape(L.apron, [nx - 1, ny + 5, nx + half * 0.8, ny + 5, half, hy + 7, -half * 0.5, hy + 7]);
  else if (L.ribs) {
    p.shape('#0c1818', [nx - 1, ny + 2, nx + half * 0.7, ny + 2, half * 0.7, hy - 1, 0, hy - 1]);
    for (let i = 0; i < 5; i++) for (let x = 0; x < 4; x++) p.dot(nx * (1 - i / 6) + x, ny + 3 + i * 2, tones(L.skin)[x > 2 ? 0 : 1]);
  }
  if (L.stripes) for (let i = 0; i < 4; i++) for (let x = -3; x < 4; x++) p.dot(nx * (1 - i / 5) + x, ny + 3 + i * 3, x * p.lit < -1 ? tones(L.stripes)[0] : L.stripes);
  if (L.satchel) {
    p.limb(nx + half * 0.5, ny + 1, -half * 0.7, hy, 1, 1, L.satchel);
    p.shape(L.satchel, [-half - 3, hy - 1, -half + 3, hy - 1, -half + 3, hy + 5, -half - 3, hy + 5]);
    p.dot(-half, hy + 2, '#f0c850');
    p.dot(-half - 1, hy - 2, '#f8f4e8');
    p.dot(-half, hy - 3, '#f8f4e8');
  }
  if (L.buttons) for (let i = 0; i < 4; i++) p.dot(nx * (1 - i / 5) + half * 0.45, ny + 4 + i * 3, L.buttons);
  if (L.bell) for (const [x, y] of [[0, 2], [1, 2], [2, 2], [1, 3]]) p.dot(nx + x, ny + y, y > 2 ? '#a06820' : L.bell);
  if (!L.apron) for (let x = -Math.floor(half * 0.9); x <= half * 0.9; x++) { p.dot(x, hy, L.sash ?? L.belt ?? '#402418'); if (L.sash) p.dot(x, hy + 1, tones(L.sash)[0]); }
  if (!L.sash && !L.apron) { p.dot(half * 0.3, hy, '#f0c850'); p.dot(half * 0.3 + 1, hy, '#f0c850'); }
  if (L.sash) p.limb(-half * 0.5, hy + 1, -half * 0.8 + o.sway, hy + 7, 1.6, 1.6, L.sash);

  stamp(p, L, Math.round(nx * 1.1), Math.round(ny + q.hd), o);

  const elbow = reach(sx, sy + 0.5, q.s1, 7);
  const hand = reach(...elbow, q.s2, 7);
  p.limb(sx, sy + 0.5, ...elbow, arm + 0.4, arm, L.sleeve);
  if (o.armed) weapon(p, L, ...hand, q.sw);
  p.limb(...elbow, ...hand, arm, arm - 0.6, L.sleeve);
  p.limb(...hand, ...hand, 2.8, 2.8, L.skin);
  return hand;
}

/** Draw the training machine: a boiler on wheels with a bucket for a head, run by a parrot. */
function machine(p, q, o) {
  const [brass, iron, wood] = ['#c88838', '#707890', '#7a4a28'];
  const top = Math.sin(q.lean * RAD) * 10;
  const broken = o.name === 'yield';

  const [tx, ty, tr] = [-25, -15, 10];
  p.limb(tx, ty, -8, -14, 2, 2, iron, 1);
  for (let a = 0; a < 360; a += 5) p.dot(tx + Math.cos(a * RAD) * tr, ty + Math.sin(a * RAD) * tr, a % 45 < 10 ? '#4a2c18' : '#b07840');
  for (let i = 0; i < 3; i++) for (let d = 2; d < tr; d++) { const a = o.t * (broken ? 0 : 5) + i * 2.1; if (d > 7) p.dot(tx + Math.cos(a) * d, ty + Math.sin(a) * d, '#5a3a20'); }
  const hop = broken ? 2 : Math.floor(o.t * 12) % 2;
  p.limb(tx - 3, ty + 1 - hop, tx + 1, ty - 1 - hop, 4, 5, '#38a048');
  p.limb(tx - 4, ty + 2 - hop, tx - 7, ty + 4 - hop, 2, 1, '#2858b8');
  p.limb(tx + 2, ty - 4 - hop, tx + 2, ty - 4 - hop, 4.4, 4.4, '#d03830');
  p.dot(tx + 3, ty - 5 - hop, '#ffffff'); p.dot(tx + 5, ty - 4 - hop, '#f0c850'); p.dot(tx + 5, ty - 3 - hop, '#a87828');
  for (const s of [0, 1]) p.dot(tx - 1 + s * 2 + (hop ? 1 - s : s), ty + 5, '#f0c850');

  p.limb(-7, -36, -9 + top * 0.5, -50, 4, 4, iron, 1);
  p.limb(-11 + top * 0.5, -50, -7 + top * 0.5, -50, 2, 2, iron);
  for (let i = 0; i < (broken ? 6 : 3); i++) {
    const k = (o.t * 0.7 + i / (broken ? 6 : 3)) % 1;
    const r = 1 + k * 4;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && (Math.round(x) + Math.round(y)) % 2 === 0) p.dot(-9 - k * 9 + x, -54 - k * 18 + y, k < 0.5 ? '#d8d8e0' : '#9898a8');
  }

  const panElbow = reach(-4 + top * 0.6, -33, q.o1 - 20, 9);
  const pan = reach(...panElbow, q.o2 - 30, 9);
  p.limb(-4 + top * 0.6, -33, ...panElbow, 3, 2.4, brass, 1);
  p.limb(...panElbow, ...pan, 2.4, 2, brass, 1);
  p.limb(...pan, ...reach(...pan, q.o2 - 30, 5), 1.6, 1.6, '#4a2c18');
  const face = reach(...pan, q.o2 - 30, 10);
  p.limb(...face, ...face, 10, 10, '#484858');
  p.limb(...face, ...face, 6, 6, '#383844');

  p.shape(wood, [-19, -14, 19, -14, 20, -10, -20, -10]);
  for (const x of [-12, 12]) {
    for (let y = -7; y <= 7; y++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i, y); if (d <= 7 && d > 4.6) p.dot(x + i, -5 + y, d > 6 ? '#484858' : '#8a5428'); }
    for (let i = 0; i < 4; i++) for (let d = -5; d <= 5; d++) { const a = o.roll + i * 0.785; p.dot(x + Math.cos(a) * d, -5 + Math.sin(a) * d, '#b07840'); }
    p.limb(x, -5, x, -5, 3, 3, brass);
  }
  p.limb(0, -19, top, -34, 23, 20, '#b05c30');
  for (const k of [0.05, 0.5, 0.95]) for (let x = -11; x <= 11; x++) p.dot(top * k + x * (1 - k * 0.1), -17 - k * 20 + (1 - (x / 11) ** 2) * 2, x % 4 ? '#585868' : '#d8d8e0');
  p.limb(-3 + top * 0.4, -24, -3 + top * 0.4, -24, 7, 7, '#e8e0c0');
  const needle = broken ? 2.4 : Math.sin(o.t * 7) * 0.8 - 1.2;
  for (let d = 0; d < 3; d++) p.dot(-3 + top * 0.4 + Math.cos(needle) * d, -24 + Math.sin(needle) * d, '#b02020');
  p.shape('#201818', [3, -22, 9, -22, 9, -20, 3, -20]);
  if (o.talk) p.shape('#f8f4e8', [4, -21, 9, -21, 9, -16, 4, -16]);

  const out = o.name === 'lunge' ? 23 : o.name === 'hit' ? 3 : 6;
  for (let i = 0; i < out; i++) { p.dot(10 + i, -29 + (i % 4 < 2 ? i % 2 : 2 - (i % 2)), '#a8b0c8'); p.dot(10 + i, -27 - (i % 4 < 2 ? i % 2 : 2 - (i % 2)), '#606880'); }
  p.limb(12 + out, -28, 14 + out, -28.5, 7, 7.5, '#c82828');
  p.limb(12 + out, -31, 14 + out, -31, 2.6, 2.6, '#e85040');
  p.limb(9 + out, -28, 9 + out, -28, 4, 4, '#f0e8d8');

  const [hx, hy] = broken ? [top + 15, -34] : [top * 1.5 + 1, -45 + o.breath];
  const coil = broken ? 11 : 7;
  for (let i = 0; i <= coil * 2; i++) { const k = i / (coil * 2); p.dot(top + (hx - 1 - top) * k + [0, 2, 0, -2][i % 4], -37 + (hy + 1 + 37) * k - (broken ? Math.sin(k * 3.1) * 12 : 0), i % 2 ? '#d8d8e0' : '#707890'); }
  p.shape(iron, [hx - 6, hy, hx + 6, hy, hx + 7, hy - 12, hx - 7, hy - 12]);
  for (let x = -6; x <= 6; x++) { p.dot(hx + x, hy - 10, '#484c60'); if (x > -2) p.dot(hx + x, hy - 3, o.talk ? '#100c14' : '#383c50'); }
  if (o.talk) { for (let x = -1; x <= 6; x++) { p.dot(hx + x, hy - 2, '#100c14'); p.dot(hx + x, hy - 1, '#100c14'); } p.shape(iron, [hx - 1, hy, hx + 7, hy, hx + 7, hy + 2, hx - 1, hy + 2]); }
  for (const x of [0, 5]) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) p.dot(hx + x + i - 1, hy - 8 + j, broken ? '#403838' : o.shut ? '#a87828' : '#ffe878');
    if (broken) { p.dot(hx + x, hy - 7, '#e8e0c0'); p.dot(hx + x - 1, hy - 8, '#e8e0c0'); p.dot(hx + x + 1, hy - 6, '#e8e0c0'); p.dot(hx + x + 1, hy - 8, '#e8e0c0'); p.dot(hx + x - 1, hy - 6, '#e8e0c0'); } else p.dot(hx + x + 1, hy - 7, '#802010');
  }
  for (const [x, y] of [[-1, -10], [0, -9], [1, -9], [4, -9], [5, -9], [6, -10]]) p.dot(hx + x, hy + y, '#201820');
  p.shape('#282430', [hx - 11, hy - 15, hx - 8, hy - 12, hx + 9, hy - 12, hx + 12, hy - 15, hx + 5, hy - 15, hx + 3, hy - 19, hx - 3, hy - 19, hx - 5, hy - 15]);
  for (let x = -10; x <= 11; x++) p.dot(hx + x, hy - 13 - (Math.abs(x) > 8 ? 1 : 0), '#d8b048');
  for (const [x, y] of [[0, -17], [1, -17], [0, -16], [1, -16], [-1, -15], [2, -15]]) p.dot(hx + x, hy + y, '#e8e0d0');

  const elbow = reach(8 + top * 0.8, -33, q.s1, 8);
  const hand = reach(...elbow, q.s2, 8);
  p.limb(8 + top * 0.8, -33, ...elbow, 3.6, 3, brass);
  if (o.armed) weapon(p, { blade: 19, broad: true }, ...hand, q.sw);
  p.limb(...elbow, ...hand, 3, 2.4, brass);
  for (const j of [[8 + top * 0.8, -33], elbow, hand]) p.limb(...j, ...j, 3.4, 3.4, iron);
}

/** Render one pirate onto a sprite sheet. */
function render(s, id, pose, o, lit) {
  const plot = new Plot(s.px, lit);
  if (LOOKS[id]) body(plot, LOOKS[id], pose, o);
  else machine(plot, pose, o);
  s.ctx.putImageData(s.img, 0, 0);
  return s.node;
}

/** An animated pirate on the stage, moving at twelve frames a second. */
export class Fighter {
  /** Put a pirate on one side of the stage. */
  constructor(id, side, x) {
    Object.assign(this, { id, side, x, goal: x, speed: 0, pose: { ...POSES.idle }, name: 'idle', until: 0, talk: 0, armed: true, t: side * 1.7, due: 0 });
  }

  /** Switch pose, falling back to idle after some seconds. */
  act(name, seconds = Infinity) {
    this.name = name;
    this.until = seconds;
  }

  /** Move to a place on the stage over some seconds. */
  go(x, seconds) {
    this.goal = x;
    this.speed = Math.abs(x - this.x) / seconds;
  }

  /** Step the animation. */
  update(dt) {
    this.t += dt;
    this.until -= dt;
    this.talk = Math.max(0, this.talk - dt);
    if (this.until <= 0) this.act('idle');
    this.due += dt;
    while (this.due >= FRAME) {
      this.due -= FRAME;
      const left = this.goal - this.x;
      this.x += Math.sign(left) * Math.min(Math.abs(left), this.speed * FRAME);
      const name = this.name === 'walk' ? (Math.floor(this.t * 5) % 2 ? 'walkA' : 'walkB') : this.name;
      for (const k in this.pose) this.pose[k] += (POSES[name][k] - this.pose[k]) * 0.62;
    }
  }

  /** Draw with feet at height y, lit from the given side of the stage. */
  draw(ctx, y, light = 1) {
    const flip = this.side === 1;
    const beat = Math.floor(this.t * 6) / 6;
    const o = {
      t: LOOKS[this.id] ? beat : Math.floor(this.t * 12) / 12, armed: this.armed, name: this.name, roll: this.x / 7,
      breath: Math.sin(beat * 2.6) > 0.3 ? 1 : 0,
      sway: Math.round(Math.sin(beat * 2)),
      talk: this.talk > 0 && Math.floor(this.t * 9) % 3 > 0,
      shut: this.t % 3.7 < 0.14 || this.name === 'hit',
    };
    const x = Math.round(this.x + this.pose.dx * (flip ? -1 : 1));
    ctx.fillStyle = 'rgba(0,0,12,.5)';
    const wide = LOOKS[this.id] ? 0 : 7;
    for (const [w, j] of [[11 + wide, -1], [15 + wide, 0], [15 + wide, 1], [11 + wide, 2]]) ctx.fillRect(x - w, y + j, w * 2, 1);
    this.sheet ??= blankSheet();
    const art = render(this.sheet, this.id, this.pose, o, flip ? -light : light);
    ctx.save();
    ctx.translate(x, y - OY);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(art, -OX, 0);
    ctx.restore();
  }
}

/** Draw a pirate standing in the middle of a canvas. */
export function portrait(target, id, flip = false) {
  const ctx = target.getContext('2d');
  const art = render(blankSheet(), id, POSES.stand, { t: 0, breath: 0, sway: 0, talk: false, shut: false, armed: true }, 1);
  ctx.save();
  if (flip) { ctx.translate(target.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(art, Math.round(target.width / 2) - OX, target.height - OY - 5);
  ctx.restore();
}
