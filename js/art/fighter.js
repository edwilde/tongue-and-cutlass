import { Pen, canvas, mix, rgb } from './px.js';

const W = 300;
const H = 170;
const OX = 150;
const OY = 158;
const RAD = Math.PI / 180;

/** Joint angles in degrees: 0 points down, 90 forward, 180 up. */
const POSES = {
  idle: { lean: 4, f1: 30, f2: -4, b1: -24, b2: -34, s1: 38, s2: 96, sw: 128, o1: -30, o2: 25, hd: 0, roll: 0, dy: 0, dx: 0 },
  think: { lean: -2, f1: 20, f2: 0, b1: -20, b2: -26, s1: 14, s2: 50, sw: 40, o1: 30, o2: 148, hd: -6, roll: 0, dy: 0, dx: 0 },
  talk: { lean: 9, f1: 34, f2: 0, b1: -28, b2: -36, s1: 10, s2: 46, sw: 30, o1: 62, o2: 118, hd: 5, roll: 0, dy: 0, dx: 4 },
  lunge: { lean: 20, f1: 66, f2: 4, b1: -50, b2: -56, s1: 84, s2: 90, sw: 91, o1: -80, o2: -120, hd: 4, roll: 0, dy: 0, dx: 46 },
  parry: { lean: -7, f1: 36, f2: 6, b1: -30, b2: -40, s1: 70, s2: 128, sw: 160, o1: -60, o2: -20, hd: -4, roll: 0, dy: 0, dx: -4 },
  hit: { lean: -24, f1: 30, f2: -14, b1: -30, b2: -20, s1: 120, s2: 70, sw: 20, o1: 70, o2: 110, hd: -18, roll: -6, dy: 0, dx: -14 },
  ko: { lean: -6, f1: 24, f2: 4, b1: -8, b2: -30, s1: 150, s2: 165, sw: 150, o1: -40, o2: -60, hd: -8, roll: -84, dy: -10, dx: -24 },
  win: { lean: -4, f1: 16, f2: 0, b1: -16, b2: -18, s1: 150, s2: 172, sw: 178, o1: -42, o2: 48, hd: -8, roll: 0, dy: 0, dx: 0 },
};

/** Follow a limb from a point. */
const reach = (x, y, a, l) => [x + Math.sin(a * RAD) * l, y + Math.cos(a * RAD) * l];

/** Draw an open or closed mouth. */
function mouth(p, o, x, y, w = 5) {
  if (o.talk) p.rect('#3a1020', x, y - 1, w, 4).rect('#f5ecd8', x, y - 1, w, 1);
  else p.rect('#4a1c28', x, y + (o.hurt ? -1 : 0), w, 1);
}

/** Draw one eye that blinks and winces. */
function eye(p, o, x, y, iris = '#22162c', white = '#fdf6e3') {
  if (o.blink || o.hurt) p.rect('#2a1826', x - 1, y + 1, 5, 1);
  else p.rect(white, x, y - 1, 4, 4).rect(iris, x + 2, y, 2, 3);
}

/** How each pirate is built and dressed. Heads are drawn with the neck at 0, 0. */
const LOOKS = {
  quill: {
    tall: 0.94, wide: 15, skin: '#9c6240', sleeve: '#f4ead2', coat: '#d99a2b', trim: '#6b3f1c', legs: '#4b3a63', boots: '#3a2430', blade: '#dfe8f2', len: 42, thin: true, pitch: 330,
    head(p, o) {
      p.oval('#2b1a2e', -5, -17, 13, 13).oval('#2b1a2e', -13, -8, 7, 8).oval('#3d2540', -7, -23, 8, 6);
      p.oval(this.skin, 2, -11, 9, 11).rect(this.skin, 9, -12, 4, 5);
      p.poly('#c8433f', -8, -18, 10, -20, 11, -16, -8, -13).poly('#c8433f', -8, -16, -17, -12, -14, -19);
      eye(p, o, 5, -12);
      p.c.strokeStyle = '#f7d774'; p.c.lineWidth = 1; p.c.strokeRect(3.5, -14.5, 7, 6); p.rect('#f7d774', -3, -13, 6, 1);
      p.poly('#fffaf0', -5, -14, -15, -34, -9, -37, -2, -16).line('#8d7fa8', 1, -4, -14, -12, -35);
      mouth(p, o, 5, -4, 4);
    },
  },
  gale: {
    tall: 1.05, wide: 17, skin: '#c98d68', sleeve: '#24407c', coat: '#24407c', trim: '#e9bd4f', legs: '#e8dcc2', boots: '#2b2030', blade: '#d5e6f5', len: 44, curve: 7, tails: 30, pitch: 210,
    head(p, o) {
      const s = Math.sin(o.t * 4) * 3;
      p.curve('#dfe5ee', 7, -5, -12, -18, -8 + s, -27, 6 + s).curve('#aab6ca', 2, -6, -11, -18, -6 + s, -27, 8 + s).rect('#58c4f0', -29, 4 + s, 5, 4);
      p.oval('#dfe5ee', -3, -13, 9, 10).oval(this.skin, 2, -10, 9, 11).rect(this.skin, 9, -12, 5, 6);
      p.line('#8a4a3c', 1, 8, -6, 11, -2);
      eye(p, o, 5, -13, '#1c5d9a'); p.rect('#dfe5ee', 4, -16, 7, 2);
      p.poly('#182a56', -19, -19, -8, -32, 8, -33, 20, -20, 10, -16, -8, -16).line('#e9bd4f', 1, -18, -19, -7, -17, 10, -17, 19, -20);
      p.curve('#7fd8ff', 4, -3, -28, -14, -43, -24, -33 + s);
      mouth(p, o, 6, -4);
    },
  },
  brisket: {
    tall: 0.98, wide: 27, belly: 9, skin: '#e8a583', sleeve: '#e9e2d0', coat: '#e9e2d0', trim: '#b64b3b', legs: '#46587a', boots: '#3a2a24', blade: '#d8dde2', len: 32, broad: 9, apron: '#f7f3e6', pitch: 130,
    head(p, o) {
      p.oval(this.skin, 1, -10, 12, 12).rect('#d98a6c', 11, -12, 5, 6).oval('#d98a6c', -7, -9, 3, 4);
      eye(p, o, 5, -14); p.rect('#b5442a', 3, -17, 8, 2);
      p.poly('#c8502e', 1, -6, 14, -8, 21, -2, 15, -2, 9, -4, 3, 1, -5, -1).oval('#c8502e', 0, 0, 7, 3);
      p.oval('#fffdf4', -7, -31, 8, 7).oval('#fffdf4', 2, -34, 9, 8).oval('#f1ead8', 10, -30, 7, 6).rect('#fffdf4', -10, -27, 22, 8).rect('#d5cbb4', -10, -21, 22, 2);
      if (o.talk) mouth(p, o, 7, -2);
    },
  },
  leech: {
    tall: 1.1, wide: 13, skin: '#e9d7c6', sleeve: '#3f7d6a', coat: '#3f7d6a', trim: '#d8f0dc', legs: '#2a3b46', boots: '#1f232e', blade: '#eef6f2', len: 40, teeth: true, tails: 38, pitch: 290,
    head(p, o) {
      p.oval('#8d93a6', -4, -14, 10, 11).oval('#a9afc0', -6, -27, 6, 6).rect('#7a2f3d', -9, -23, 9, 2);
      p.oval(this.skin, 2, -10, 8, 11).poly(this.skin, 8, -13, 15, -7, 8, -6);
      p.oval('#2c3340', 7, -12, 5, 5).oval(o.hurt ? '#f2b8a8' : '#c5ffd6', 7, -12, 4, 4).rect('#ffffff', 5, -14, 2, 2).rect('#2c3340', -5, -13, 8, 1);
      if (!o.blink) p.rect('#1f232e', 8, -12, 2, 2);
      p.poly('#d8f0dc', -8, 0, 8, 0, 11, 5, -9, 5);
      mouth(p, o, 5, -3, 4);
    },
  },
  fathom: {
    tall: 1, wide: 23, skin: '#c9b184', sleeve: '#b99b67', coat: '#b99b67', trim: '#7b5b34', legs: '#a5885a', boots: '#4b4a52', blade: '#8f9ba3', len: 46, barb: true, bigBoots: true, pitch: 95,
    head(p, o) {
      p.oval('#a8641f', 0, 1, 15, 5).oval('#d98f2f', 0, -14, 16, 16).oval('#f4bf58', -4, -20, 8, 6).rect('#8a4e18', -3, -33, 7, 4);
      p.oval('#8a4e18', 7, -14, 9, 9).oval('#173945', 8, -14, 7, 7).oval('#2e6a78', 7, -16, 5, 4);
      if (o.blink || o.hurt) p.rect('#d8f4ee', 5, -14, 7, 1);
      else p.rect('#d8f4ee', 5, -15, 2, 3).rect('#d8f4ee', 10, -15, 2, 3);
      if (o.talk) p.rect('#d8f4ee', 6, -10, 5, 2);
      p.oval('#8a4e18', -11, -13, 4, 4).oval('#173945', -11, -13, 2, 2);
      p.curve('#6b5a4a', 4, -13, -18, -30, -24, -27, 2);
      for (const [x, y] of [[-10, 1], [-3, 3], [5, 3], [11, 1]]) p.rect('#f4bf58', x, y, 2, 2);
    },
  },
  zephyrine: {
    tall: 1.04, wide: 15, skin: '#6d3d2c', sleeve: '#7a3aa0', coat: '#7a3aa0', trim: '#f3c94f', legs: '#54287a', boots: '#2b1638', blade: '#f6e6b4', len: 40, curve: 12, skirt: '#54287a', pitch: 250,
    head(p, o) {
      p.oval(this.skin, 1, -10, 9, 11).rect(this.skin, 8, -11, 4, 5);
      eye(p, o, 5, -12, '#2a8f7a'); p.rect('#3ad0b0', 4, -15, 6, 2);
      p.oval('#c23e8f', -3, -24, 14, 10).oval('#e060ac', -7, -27, 7, 5).line('#8d2468', 1, -15, -21, 2, -30).line('#8d2468', 1, -12, -17, 9, -24);
      p.oval('#f3c94f', 6, -24, 4, 5).oval('#44e0d0', 6, -24, 2, 3);
      p.curve('#e060ac', 5, -13, -19, -22, -10, -19, 6 + Math.sin(o.t * 2) * 2);
      p.c.strokeStyle = '#f3c94f'; p.c.lineWidth = 1.5; p.c.beginPath(); p.c.arc(-5, -2, 4, 0, 7); p.c.stroke();
      p.rect('#d8446c', 6, -4, 4, o.talk ? 4 : 2);
    },
  },
  agnes: {
    tall: 1.02, wide: 26, skin: '#d08a62', sleeve: '#d08a62', coat: '#7d8794', trim: '#c5ced8', legs: '#5b3a2b', boots: '#2d2226', blade: '#aab4be', len: 46, broad: 8, apron: '#7a4a2c', bulk: 2, pitch: 150,
    head(p, o) {
      p.oval(this.skin, 1, -10, 11, 12).rect('#bd7650', 10, -11, 4, 5).rect('#a9633f', 2, -3, 10, 3);
      p.poly('#ff7a2e', -12, -12, -13, -26, -6, -24, -6, -35, 1, -26, 6, -36, 8, -24, 14, -27, 11, -17, -8, -17).poly('#ffc04a', -5, -19, -4, -28, 1, -22, 5, -29, 7, -19);
      p.rect('#3a2a2c', -11, -19, 24, 4).oval('#c59a4a', 7, -17, 5, 4).oval('#8fe0e8', 7, -17, 3, 3);
      eye(p, o, 5, -11); p.rect('#2b1c22', -4, -7, 5, 2).rect('#2b1c22', 1, -5, 3, 1);
      mouth(p, o, 5, -3, 6);
    },
  },
  vane: {
    tall: 1.1, wide: 14, skin: '#f3ddd0', sleeve: '#c75a86', coat: '#c75a86', trim: '#fff3da', legs: '#fff3da', boots: '#33202e', blade: '#f2f4ff', len: 48, thin: true, tails: 32, cravat: true, pitch: 225,
    head(p, o) {
      p.oval('#e9e6f2', -4, -25, 11, 15).oval('#fbfaff', 1, -34, 9, 8).oval('#d3cfe2', -10, -12, 5, 5).oval('#d3cfe2', -11, -4, 5, 4).oval('#fbfaff', -9, -22, 5, 4);
      p.rect('#2b1d30', -14, 0, 6, 3);
      p.oval(this.skin, 2, -11, 8, 11).poly(this.skin, 8, -14, 15, -9, 8, -7).oval('#f0a8a8', 3, -7, 3, 2);
      eye(p, o, 5, -14); p.rect('#4a3040', 4, -18, 6, 1).rect('#2b1018', -1, -5, 2, 2);
      p.c.strokeStyle = '#e9bd4f'; p.c.lineWidth = 1; p.c.strokeRect(4.5, -15.5, 6, 6); p.line('#e9bd4f', 1, 5, -9, 0, 2);
      p.line('#3a2230', 1, 6, -5, 12, -5, 15, -8);
      mouth(p, o, 7, -3, 4);
    },
  },
  otto: {
    tall: 0.96, wide: 19, skin: '#d9549c', sleeve: '#d9549c', coat: '#3b2f6b', trim: '#f0b840', legs: '#d9549c', boots: '#d9549c', blade: '#dcebf2', len: 40, curve: 5, tentacles: true, pitch: 180,
    head(p, o) {
      p.oval('#b53c80', -7, -24, 18, 19, -0.4).oval(this.skin, -5, -25, 17, 18, -0.4).oval('#f07fbc', -12, -33, 6, 4, -0.5);
      for (const [x, y] of [[-17, -22], [-11, -16], [-16, -30]]) p.oval('#a02f70', x, y, 2, 2);
      p.oval(this.skin, 2, -9, 11, 10);
      if (o.blink || o.hurt) p.rect('#5a1740', 3, -12, 8, 2);
      else p.oval('#ffe9a8', 7, -12, 5, 5).rect('#2a1030', 5, -13, 7, 2);
      p.poly('#3b2f6b', -12, -38, 2, -49, 16, -39, 11, -33, -9, -33).line('#f0b840', 1, -11, -37, 14, -38).oval('#f0b840', 4, -41, 2, 2);
      for (let i = 0; i < 4; i++) p.curve('#c9468e', 3, -1 + i * 4, -3, 2 + i * 4, 5, i * 4 + Math.sin(o.t * 3 + i) * 2, 9 + (o.talk ? 2 : 0));
    },
  },
  marrow: {
    tall: 1.08, wide: 17, skin: '#e6e4c8', sleeve: '#2f4a46', coat: '#2f4a46', trim: '#8fb59a', legs: '#e6e4c8', boots: '#332a30', blade: '#b58a5e', len: 45, curve: 6, ribs: true, tails: 36, ragged: true, bones: true, pitch: 110,
    head(p, o) {
      p.oval(this.skin, 0, -15, 11, 11).rect(this.skin, -1, -9, 11, 6).rect('#b9b798', -7, -8, 6, 3);
      p.oval('#152420', 6, -14, 4, 4).oval('#152420', -2, -14, 3, 4).poly('#152420', 10, -10, 12, -7, 9, -7);
      if (!o.blink) p.rect('#6dffb8', 6, -15, 2, o.hurt ? 1 : 3).rect('#6dffb8', -2, -15, 2, o.hurt ? 1 : 3);
      const j = o.talk ? 3 : 0;
      p.rect('#152420', 0, -4, 10, 1 + j).rect(this.skin, -1, -3 + j, 11, 4);
      for (let i = 0; i < 4; i++) p.rect('#8a886c', 1 + i * 2.5, -6, 1, 3);
      p.poly('#1d2c2c', -20, -18, -10, -34, 1, -29, 12, -35, 19, -19, 8, -22, -8, -22).line('#8fb59a', 1, -19, -18, -8, -23, 8, -23, 18, -19);
      p.rect('#e6e4c8', -2, -29, 5, 3).line('#e6e4c8', 1, -4, -25, 5, -25);
    },
  },
};

/** The voice pitch for a pirate. */
export const pitchOf = (id) => LOOKS[id].pitch;

/** Draw a two-part limb with a lit edge. Returns both joints. */
function limb(p, x, y, a1, l1, a2, l2, w, col) {
  const [kx, ky] = reach(x, y, a1, l1);
  const [ex, ey] = reach(kx, ky, a2, l2);
  p.line(mix(col, '#1a1030', 0.35), w, x, y, kx, ky, ex, ey);
  p.line(col, Math.max(1, w - 2.5), x + 0.7, y - 0.7, kx + 0.7, ky - 0.7, ex + 0.5, ey - 0.7);
  return [kx, ky, ex, ey];
}

/** Draw a blade from a hand. */
function weapon(p, L, x, y, a) {
  p.c.save();
  p.c.translate(x, y);
  p.c.rotate(-a * RAD);
  const n = L.len;
  const k = L.curve ?? 0;
  const w = L.broad ?? (L.thin ? 2 : 4);
  if (k) p.curve(mix(L.blade, '#203040', 0.4), w, 0, 4, 1, n * 0.6, k, n).curve(L.blade, w - 2, 0.7, 4, 1.7, n * 0.6, k + 0.5, n - 2);
  else p.poly(mix(L.blade, '#203040', 0.4), -w / 2, 2, w / 2, 2, w / 2, n - w, 0, n, -w / 2, n - w).rect(L.blade, -w / 2, 3, Math.max(1, w / 2), n - 6);
  if (L.teeth) for (let i = 10; i < n - 4; i += 4) p.poly(L.blade, 1, i, 5, i + 2, 1, i + 4);
  if (L.barb) p.poly(L.blade, 0, n + 6, 6, n - 8, 0, n - 4, -6, n - 8);
  p.rect('#e9b949', -5, 1, 10, 3).rect('#5a3420', -1.5, -5, 3, 6);
  if (L.thin) { p.c.strokeStyle = '#e9b949'; p.c.lineWidth = 1.5; p.c.beginPath(); p.c.arc(0, 0, 5, -0.3, 2.2); p.c.stroke(); }
  p.c.restore();
}

/** Draw the pirate at the current pose, feet near 0, 0. */
function body(p, L, q, o) {
  const k = L.tall;
  const bulk = L.bulk ?? 0;
  const legW = L.bones ? 4 : 8 + bulk;
  const [thigh, shin, torso] = [25 * k, 26 * k, 36 * k];
  const drop = Math.max(reach(0, 0, q.f1, thigh)[1] + reach(0, 0, q.f2, shin)[1], reach(0, 0, q.b1, thigh)[1] + reach(0, 0, q.b2, shin)[1]);
  const hy = -drop - 3;
  const breathe = Math.sin(o.t * 2.6) * 0.9;
  const [nx, ny] = [Math.sin(q.lean * RAD) * torso, hy - Math.cos(q.lean * RAD) * torso + breathe];
  const [sx, sy] = [nx * 0.9, ny + 6];
  const half = L.wide / 2;
  const dark = mix(L.coat, '#160d2c', 0.4);
  const arm = L.bones ? 5 : 7 + bulk * 1.5;

  if (L.tails) {
    const s = Math.sin(o.t * 3) * 2;
    p.poly(dark, -half, hy - 6, half * 0.6, hy - 4, half * 0.2, hy + L.tails * 0.8, -half - 8 + s, hy + L.tails);
    if (L.ragged) for (let i = 0; i < 3; i++) p.poly(dark, -half - 6 + i * 6, hy + L.tails - 5, -half - 1 + i * 6, hy + L.tails - 5, -half - 5 + i * 6 + s, hy + L.tails + 6);
  }
  const off = limb(p, sx - half * 0.5, sy, q.o1, 17 * k, q.o2, 16 * k, arm, mix(L.sleeve, '#160d2c', 0.3));
  p.oval(mix(L.skin, '#160d2c', 0.2), off[2], off[3], L.bones ? 2.5 : 4);

  if (L.tentacles) {
    for (let i = 0; i < 6; i++) {
      const x = -24 + i * 10 + (i > 2 ? 3 : 0);
      const s = Math.sin(o.t * 2.4 + i * 1.3) * 3;
      const c = i % 2 ? L.skin : '#b53c80';
      p.curve(c, 9, (i - 2.5) * 3, hy, x * 0.7 + s, hy * 0.35, x, -3).curve(c, 5, x, -3, x + 8 * Math.sign(x), 1, x + 9 * Math.sign(x), -6 + s);
      p.oval('#ffc2e2', x * 0.82 + s * 0.5, hy * 0.42, 1.5).oval('#ffc2e2', x * 0.95, hy * 0.2, 1.5);
    }
  } else if (L.skirt) {
    const [fx] = [reach(0, 0, q.f1, 50)[0]];
    const bx = reach(0, 0, q.b1, 50)[0];
    p.poly(mix(L.skirt, '#160d2c', 0.3), -half, hy - 4, half, hy - 4, fx + 9, -2, bx - 9, -2).poly(L.skirt, -2, hy - 4, half, hy - 4, fx + 7, -3, fx - 9, -3);
    p.line(L.trim, 2, bx - 8, -4, fx + 7, -4).rect('#2b1638', fx, -3, 11, 4).rect('#2b1638', bx - 4, -3, 9, 4);
  } else {
    for (const [a, b, side] of [[q.b1, q.b2, -1], [q.f1, q.f2, 1]]) {
      const col = side < 0 ? mix(L.legs, '#160d2c', 0.3) : L.legs;
      const [kx, ky, ex, ey] = limb(p, side * half * 0.35, hy, a, thigh, b, shin, legW, col);
      const bw = L.bigBoots ? 13 : 9;
      p.line(L.boots, bw - 1, kx + (ex - kx) * 0.5, ky + (ey - ky) * 0.5, ex, ey - 1);
      p.poly(L.boots, ex - bw / 2, ey - 3, ex + bw * 0.5, ey - 3, ex + bw * 1.05, ey + 1, ex + bw * 1.05, ey + 4, ex - bw / 2, ey + 4);
      p.rect(mix(L.boots, '#ffffff', 0.25), kx + (ex - kx) * 0.5 - bw / 2, ky + (ey - ky) * 0.45, bw, 2);
    }
  }

  p.poly(dark, nx - half, ny + 3, nx + half * 0.7, ny + 2, half * 0.9, hy + 3, -half * 0.9, hy + 3);
  p.poly(L.coat, nx - half * 0.6, ny + 2, nx + half * 0.8, ny + 2, half * 0.9, hy + 2, -half * 0.5, hy + 2);
  p.oval(L.coat, nx - half * 0.3, ny + 6, half * 0.9, 6);
  if (L.belly) p.oval(L.apron, half * 0.4, hy - 10, half * 1.15, 18).oval('#d9a08a', half * 0.6, hy - 8, 3, 2).oval('#c98a3a', half * 0.1, hy - 16, 2, 3);
  else if (L.apron) p.poly(L.apron, nx - 2, ny + 16, half * 0.85, hy - 14, half * 0.9, hy + 14, -half * 0.4, hy + 14).rect('#4a2a1a', -half * 0.3, hy - 2, half * 1.1, 2);
  else if (L.ribs) {
    p.poly('#101a1c', nx, ny + 4, nx + half * 0.7, ny + 4, half * 0.8, hy - 2, 0, hy - 2);
    for (let i = 0; i < 5; i++) p.line(L.skin, 1.5, nx * (1 - i / 6) + 1, ny + 8 + i * 5, nx * (1 - i / 6) + half * 0.75, ny + 7 + i * 5);
  } else {
    p.poly(L.trim, nx + half * 0.25, ny + 3, nx + half * 0.5, ny + 3, half * 0.55, hy, half * 0.3, hy);
    for (let i = 0; i < 3; i++) p.rect('#ffe08a', nx * (1 - i / 4) + half * 0.05, ny + 11 + i * 7, 2, 2);
  }
  if (L.cravat) p.oval('#ffffff', nx + 4, ny + 5, 5, 4).oval('#ffffff', nx + 5, ny + 11, 4, 5);
  p.rect('#3a2026', -half * 0.9, hy - 1, half * 1.8, 4).rect('#f0c04a', half * 0.25, hy - 2, 5, 5);

  p.c.save();
  p.c.translate(nx + 1, ny);
  p.c.rotate((q.lean * 0.4 + q.hd) * RAD);
  L.head(p, o);
  p.c.restore();

  const a = limb(p, sx + 1, sy + 1, q.s1, 18 * k, q.s2, 17 * k, arm, L.sleeve);
  weapon(p, L, a[2], a[3], q.sw);
  p.oval(L.skin, a[2], a[3], L.bones ? 3 : 4.5);
}

const work = canvas(W, H);
const wctx = work.getContext('2d', { willReadFrequently: true });

/** Harden edges, light the side facing the lamp, shade the far side and add an outline. */
function finish(light) {
  const img = wctx.getImageData(0, 0, W, H);
  const d = img.data;
  const solid = new Uint8Array(W * H);
  for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] > 120 ? 1 : 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : solid[y * W + x]);
  const lit = rgb(light.color);
  const tint = rgb(light.ambient ?? '#ffffff');
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      if (!solid[y * W + x]) {
        const edge = at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1);
        d[o] = 20; d[o + 1] = 12; d[o + 2] = 32; d[o + 3] = edge ? 255 : 0;
        continue;
      }
      d[o + 3] = 255;
      const near = !at(x + light.x, y - 1);
      const mid = !at(x + light.x * 3, y - 2);
      const far = !at(x - light.x * 3, y + 1);
      const l = near ? 0.6 : mid ? 0.22 : 0;
      for (let n = 0; n < 3; n++) {
        let v = d[o + n] * (0.55 + 0.45 * (tint[n] / 255));
        if (far && !near) v *= 0.68;
        d[o + n] = v + (lit[n] - v) * l;
      }
    }
  }
  wctx.putImageData(img, 0, 0);
}

const PLAIN = { x: 1, color: '#fff1c9' };

/** Render one pirate onto the shared work canvas. */
function render(id, pose, o, flip, light, scale = 1, oy = OY) {
  wctx.setTransform(1, 0, 0, 1, 0, 0);
  wctx.clearRect(0, 0, W, H);
  wctx.setTransform(flip ? -scale : scale, 0, 0, scale, flip ? W - OX : OX, oy);
  wctx.rotate(pose.roll * RAD);
  body(new Pen(wctx), LOOKS[id], pose, o);
  wctx.setTransform(1, 0, 0, 1, 0, 0);
  finish(light);
}

/** An animated pirate on the stage. */
export class Fighter {
  /** Put a pirate on one side of the stage. */
  constructor(id, side) {
    Object.assign(this, { id, side, pose: { ...POSES.idle }, name: 'idle', until: 0, talk: 0, flash: 0, t: side * 1.7 });
  }

  /** Switch pose, optionally falling back to idle after some seconds. */
  act(name, seconds = Infinity) {
    this.name = name;
    this.until = seconds;
  }

  /** Move joints towards the current pose. */
  update(dt) {
    this.t += dt;
    this.until -= dt;
    this.talk = Math.max(0, this.talk - dt);
    this.flash = Math.max(0, this.flash - dt);
    if (this.until <= 0) this.act('idle');
    const f = 1 - Math.exp(-dt * (this.name === 'ko' ? 7 : 16));
    for (const k in this.pose) this.pose[k] += (POSES[this.name][k] - this.pose[k]) * f;
  }

  /** Draw with feet at x, y. */
  draw(ctx, x, y, light) {
    const flip = this.side === 1;
    const o = {
      t: this.t,
      talk: this.talk > 0 && Math.sin(this.t * 24) > -0.2,
      blink: this.t % 3.7 < 0.12 || this.name === 'ko',
      hurt: this.name === 'hit' || this.name === 'ko',
    };
    const px = x + this.pose.dx * (flip ? -1 : 1);
    ctx.fillStyle = 'rgba(8,4,20,.4)';
    ctx.beginPath();
    ctx.ellipse(px, y + 2, this.name === 'ko' ? 54 : 32, 5, 0, 0, 7);
    ctx.fill();
    render(this.id, this.pose, o, flip, light);
    if (this.flash > 0) {
      wctx.globalCompositeOperation = 'source-atop';
      wctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, this.flash * 7)})`;
      wctx.fillRect(0, 0, W, H);
      wctx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(work, Math.round(px - (flip ? W - OX : OX)), Math.round(y + this.pose.dy - OY));
  }
}

/** Draw a head-and-shoulders portrait, filling the given canvas. */
export function portrait(target, id, { flip = false, mood = 'idle', bg = '#2b2147' } = {}) {
  const ctx = target.getContext('2d');
  const pose = { ...POSES.think, s1: -10, s2: 10, sw: 0, o1: -14, o2: 4, hd: 0, lean: 2 };
  render(id, pose, { t: 1, talk: mood === 'talk', blink: false, hurt: mood === 'hurt' }, flip, PLAIN, 1.35, 235);
  const box = bounds();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, target.width, target.height);
  const cx = flip ? W - OX : OX;
  ctx.drawImage(work, Math.round(cx - target.width / 2), box - 4, target.width, target.height, 0, 0, target.width, target.height);
}

/** Find the first row with anything drawn on it. */
function bounds() {
  const d = wctx.getImageData(0, 0, W, H).data;
  for (let i = 3; i < d.length; i += 4) if (d[i]) return Math.floor(i / 4 / W);
  return 0;
}
