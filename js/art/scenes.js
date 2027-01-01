import { Pen, canvas, mix, ramp, reduce, seeded } from './px.js';

export const ROOM = { w: 384, h: 152, floor: 128 };
const { w: W, h: H } = ROOM;

const NIGHT = ramp(13, '#000006', '#04062c', '#0c1468', '#1c30a8', '#3c60d0', '#80a8f0');
const AMBER = ramp(8, '#180806', '#5a2408', '#a85010', '#f0a028', '#fff0a0');
const WOOD = ramp(10, '#080404', '#28140c', '#542e18', '#8a5428', '#c89050');
const STONE = ramp(7, '#08080e', '#2a2a3c', '#606078', '#a8a8b8');
const LEAF = ramp(7, '#020c0c', '#0c3828', '#287048', '#70b858');

/** Scatter stars, some with a faint cross. */
function stars(p, r, n, h, top = 0) {
  for (let i = 0; i < n; i++) {
    const [x, y, k] = [r() * W, top + r() * (h - top), r()];
    p.rect(k < 0.5 ? '#3c60d0' : k < 0.85 ? '#80a8f0' : '#ffffff', x, y, 1, 1);
    if (k > 0.96) p.rect('#3c60d0', x - 1, y, 3, 1).rect('#3c60d0', x, y - 1, 1, 3).rect('#ffffff', x, y, 1, 1);
  }
}

/** Draw a moon with craters and a halo. */
function moon(p, x, y, r, col = '#f8f0c8', halo = '#3c60d0') {
  p.glow(halo, x, y, r * 5, 0.7).oval(col, x, y, r);
  const d = mix(col, '#7078a8', 0.45);
  p.oval(d, x - r * 0.3, y - r * 0.25, r * 0.24).oval(d, x + r * 0.35, y + r * 0.2, r * 0.3, r * 0.22).oval(d, x - r * 0.1, y + r * 0.5, r * 0.18);
}

/** Lay floorboards running to a vanishing point. */
function planks(p, r, y, vx, cols, gap = '#050208') {
  const vy = y - 46;
  /** Find where a board edge crosses a height. */
  const at = (k, yy) => vx + (k * (yy - vy)) / (H - vy);
  const size = 34;
  for (let i = -16; i < 16; i++) {
    const c = cols[Math.floor(r() * cols.length)];
    const quad = [at(i * size, y), y, at((i + 1) * size, y), y, at((i + 1) * size, H), H, at(i * size, H), H];
    p.inside(quad, () => {
      p.rect(c, 0, y, W, H - y);
      for (let n = 0; n < 5; n++) { const k = (i + r()) * size; p.line(mix(c, r() < 0.5 ? '#000000' : '#ffe0a0', 0.22), 1, at(k, y), y, at(k, H), H); }
      const j = y + 6 + r() * (H - y - 10);
      p.rect(gap, 0, j, W, 1);
    });
    p.line(gap, 1, at(i * size, y), y, at(i * size, H), H);
  }
}

/** Lay rows of stones that grow towards the front, each with a lit top edge. */
function cobbles(p, r, y, cols, gap, lit) {
  p.rect(gap, 0, y, W, H - y);
  for (let yy = y, j = 0; yy < H; j++) {
    const h = 2.5 + (yy - y) * 0.11;
    const w = h * 3.1;
    for (let x = -r() * w; x < W; ) {
      const k = w * (0.7 + r() * 0.6);
      p.oval(cols[Math.floor(r() * cols.length)], x + k / 2, yy + h / 2, k / 2 - 0.4, h / 2 - 0.2);
      if (r() < 0.55) p.line(lit, 0.8, x + k * 0.28, yy + h * 0.25, x + k * 0.68, yy + h * 0.2);
      x += k;
    }
    yy += h;
  }
}

/** Heap up leaves, darkest first, with the top lit. */
function leaves(p, r, x, y, rx, ry, cols, n = 60) {
  cols.forEach((c, i) => {
    const k = i / cols.length;
    for (let j = 0; j < n * (1 - k * 0.45); j++) {
      const a = r() * 7;
      const d = Math.sqrt(r()) * (1 - k * 0.25);
      p.oval(c, x + Math.cos(a) * rx * d - rx * k * 0.1, y + Math.sin(a) * ry * d - ry * k * 0.3, 2.6 - k * 1.2, 1.5 - k * 0.6, r() * 3);
    }
  });
}

/** Draw a bare, twisting tree. */
function tree(p, r, x, y, a, len, w, col, lit) {
  if (w < 0.8) return;
  const [nx, ny] = [x + Math.cos(a) * len, y + Math.sin(a) * len];
  p.line(col, w, x, y, nx, ny);
  if (w > 1.6) p.line(lit, w * 0.22, x - w * 0.28, y, nx - w * 0.22, ny);
  tree(p, r, nx, ny, a + 0.25 + r() * 0.5, len * 0.76, w * 0.66, col, lit);
  tree(p, r, nx, ny, a - 0.25 - r() * 0.5, len * 0.74, w * 0.62, col, lit);
}

/** Draw a palm tree with drooping fronds. */
function palm(p, r, x, y, h, lean, trunk, cols) {
  for (let i = 0; i <= h; i += 2) {
    const k = i / h;
    const cx = x + lean * k * k;
    p.rect(trunk[i % 6 ? 1 : 0], cx - 3 + k, y - i, 6 - k * 2, 2).rect(trunk[2], cx - 3 + k, y - i, 1.5, 2);
  }
  const [tx, ty] = [x + lean, y - h];
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    const len = 26 + r() * 9;
    for (let s = 0; s < 1; s += 0.06) {
      const px = tx + Math.cos(a) * len * s;
      const py = ty + Math.sin(a) * len * 0.55 * s + 22 * s * s;
      const d = 7 * Math.sin(s * 2.8);
      p.line(cols[0], 1, px, py, px + Math.cos(a) * 3 - 1, py + d).line(cols[s < 0.55 ? 2 : 1], 1, px, py, px + Math.cos(a) * 2, py + d * 0.45);
    }
  }
}

/** Draw a craggy rock with a lit top and side. */
function rock(p, r, x, y, w, h, cols, side = -1) {
  const pts = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; pts.push(x + Math.cos(a) * w * (0.9 + r() * 0.2), y + Math.sin(a) * h * (0.8 + r() * 0.3)); }
  p.poly(cols[0], ...pts);
  p.inside(pts, () => {
    for (let i = 0; i < 12; i++) {
      const [a, b] = [x + (r() - 0.5) * 2 * w, y - r() * h];
      p.poly(cols[(a - x) * side > 0 ? 2 : 1], a, b, a + w * 0.34, b + h * 0.08, a + w * 0.2, b + h * 0.3, a - w * 0.1, b + h * 0.24);
    }
    for (let i = 0; i < 5; i++) { const a = x + (r() - 0.5) * 1.6 * w; p.line(cols[0], 1, a, y - h * r(), a + (r() - 0.5) * w * 0.5, y); }
  });
  p.line(cols[3] ?? cols[2], 1, ...(side < 0 ? pts.slice(2, 10) : pts.slice(8, 16)));
}

/** Draw a leaded window, with its glow if it is lit. */
function pane(p, x, y, w, h, on, frame = '#04041c') {
  p.rect(frame, x - 1, y - 1, w + 2, h + 2);
  if (!on) return p.rect('#101c70', x, y, w, h).line('#1c30a8', 1, x, y + h - 2, x + w - 2, y);
  p.rect(p.fade(0, y, 0, y + h, ['#f0a028', '#fff0a0', '#f0a028']), x, y, w, h);
  p.rect(frame, x + w / 2, y, 1, h);
  for (let j = y + 4; j < y + h - 1; j += 4) p.rect('#a85010', x, j, w, 1);
  return p.glow('#a85010', x + w / 2, y + h / 2, h * 1.7, 0.55);
}

/** Draw a crooked half-timbered house with its base at y. */
function house(p, r, x, y, w, h, tint = '#1c30a8') {
  const k = (r() - 0.5) * 9;
  const jut = 3 + r() * 3;
  const mid = y - h * 0.5;
  const wall = mix('#0c1468', tint, 0.5);
  p.poly(p.fade(x, 0, x + w, 0, [wall, mix(wall, '#3c60d0', 0.35), mix(wall, '#000010', 0.5)]), x, y, x, mid, x + w, mid, x + w, y);
  p.poly(p.fade(x, 0, x + w, 0, [mix(wall, '#3c60d0', 0.25), mix(wall, '#3c60d0', 0.5), mix(wall, '#000010', 0.4)]), x - jut, mid, x - jut + k, y - h, x + w + jut + k, y - h, x + w + jut, mid);
  const peak = y - h - 15 - r() * 12;
  p.poly('#04062c', x - jut - 5 + k, y - h + 2, x + w * 0.5 + k * 1.6, peak, x + w + jut + 5 + k, y - h + 2);
  for (let i = 1; i < 6; i++) p.line('#0c1468', 1, x - jut - 5 + k + i * 5, y - h + 2 - i * 1.5, x + w / 2 + k * 1.6, peak + i * 4);
  p.line('#3c60d0', 1, x - jut - 5 + k, y - h + 2, x + w * 0.5 + k * 1.6, peak);
  const beam = '#04041c';
  p.line(beam, 2, x - jut, mid, x + w + jut, mid).line(beam, 2, x - jut + k, y - h + 2, x + w + jut + k, y - h + 2);
  p.line(beam, 2, x - jut + 1, mid, x - jut + 1 + k, y - h).line(beam, 2, x + w + jut - 1, mid, x + w + jut - 1 + k, y - h).line(beam, 1.5, x + w / 2, mid, x + w / 2 + k, y - h);
  p.line(beam, 1, x - jut, mid, x + w / 2 + k, y - h).line(beam, 1, x + 1, y, x + 1, mid).line(beam, 1, x + w - 1, y, x + w - 1, mid);
  p.rect('#000006', x - jut, mid + 1, w + jut * 2, 2);
  const ww = Math.max(5, w * 0.24);
  for (const [i, f] of [[0, 0.1], [1, 0.62]]) {
    pane(p, x + w * f + k * 0.6, y - h * 0.9, ww, h * 0.25, r() < 0.6);
    if (i || w < 30) pane(p, x + w * f, y - h * 0.38, ww, h * 0.2, r() < 0.7);
    else p.rect('#04041c', x + w * f, y - h * 0.34, ww + 2, h * 0.34).rect('#542e18', x + w * f + 1, y - h * 0.31, ww, h * 0.31);
  }
}

/** Draw a barrel with a lit side. */
function barrel(p, x, y, s = 1, lit = 1) {
  const g = p.fade(x - 9 * s, 0, x + 9 * s, 0, lit > 0 ? ['#180c0a', '#542e18', '#8a5428', '#542e18'] : ['#542e18', '#8a5428', '#542e18', '#180c0a']);
  p.poly(g, x - 7 * s, y - 22 * s, x - 9 * s, y - 11 * s, x - 7 * s, y, x + 7 * s, y, x + 9 * s, y - 11 * s, x + 7 * s, y - 22 * s);
  for (const i of [-4, 0, 4]) p.line('#180c0a', 0.7, x + i * s, y - 22 * s, x + i * 1.25 * s, y - 11 * s, x + i * s, y);
  p.oval('#8a5428', x, y - 22 * s, 7 * s, 2.2 * s).oval('#28140c', x, y - 22 * s, 5.5 * s, 1.5 * s);
  for (const k of [5, 17]) p.line('#606078', 1.3, x - 8 * s, y - k * s, x, y - (k - 1.5) * s, x + 8 * s, y - k * s);
}

/** Draw a hanging lantern and its light. */
function lantern(p, x, y, r, f, strength = 0.8) {
  p.line('#08080e', 1, x, y - 9, x, y - 4).poly('#08080e', x - 3, y - 3, x, y - 6, x + 3, y - 3).rect('#08080e', x - 3, y - 3, 6, 9).rect('#fff0a0', x - 2, y - 2, 4, 7).rect('#08080e', x, y - 2, 1, 7);
  p.glow('#f0a028', x, y, r * f, strength);
}

/** Draw a tall ship, its hull leaning with s as its size. */
function ship(p, x, y, s, hull, lit, rig) {
  const g = p.fade(0, y - 26 * s, 0, y + 10 * s, [lit, hull, '#000006']);
  p.poly(g, x - 64 * s, y - 27 * s, x - 42 * s, y - 24 * s, x - 38 * s, y - 15 * s, x + 30 * s, y - 15 * s, x + 46 * s, y - 20 * s, x + 74 * s, y - 32 * s, x + 50 * s, y + 9 * s, x - 48 * s, y + 9 * s);
  for (let i = 0; i < 4; i++) p.line(mix(hull, '#000000', 0.4), 1, x - 56 * s, y + (-15 + i * 6) * s, x + (56 - i * 4) * s, y + (-13 + i * 6) * s);
  p.line(rig, 1.6 * s, x + 66 * s, y - 29 * s, x + 100 * s, y - 46 * s);
  for (const [m, h] of [[-36, 86], [-2, 108], [32, 92]]) {
    p.line(rig, 2.2 * s, x + m * s, y - 15 * s, x + m * s, y - h * s);
    for (const k of [0.42, 0.66, 0.88]) {
      const half = (22 - k * 12) * s;
      p.line(rig, 1.5 * s, x + m * s - half, y - h * k * s, x + m * s + half, y - h * k * s);
      for (let i = -3; i < 4; i++) p.oval(mix(rig, lit, 0.35), x + m * s + (i * half) / 3.4, y - h * k * s + 1.6 * s, half / 5, 1.7 * s);
    }
    for (const d of [-17, -10, 10, 17]) p.line(rig, 0.6, x + m * s, y - h * s, x + (m + d) * s, y - 15 * s);
  }
}

/** Draw moving glints on water, widest at the front. */
function glints(p, t, y1, y2, cols, n, cx = null, width = 1) {
  const beat = Math.floor(t * 5);
  for (let i = 0; i < n; i++) {
    const y = y1 + ((i * 37) % (y2 - y1));
    const span = cx === null ? W : (8 + (y - y1) * 1.6) * width;
    const x = (cx ?? W / 2) + (((i * 71) % 100) / 100 - 0.5) * span;
    const k = (beat + i * 3) % 7;
    if (k < 4) p.rect(cols[k % cols.length], x + k - 2, y, 2 + ((i + k) % 4) + (y - y1) / 8, 1);
  }
}

/** Draw a flame that jumps between shapes. */
function flame(p, x, y, s, t) {
  const k = Math.floor(t * 9 + x) % 4;
  const d = [0, 1, 0, -1][k] * Math.max(0.6, s * 0.14);
  const h = s * [1.5, 1.8, 1.6, 1.9][k];
  p.poly('#e85010', x - s * 0.5, y, x - s * 0.45, y - s * 0.7, x + d, y - h, x + s * 0.45, y - s * 0.6, x + s * 0.5, y);
  p.poly('#f8a020', x - s * 0.34, y, x - s * 0.3, y - s * 0.5, x + d * 0.7, y - h * 0.72, x + s * 0.3, y - s * 0.45, x + s * 0.34, y);
  p.poly('#fff0a0', x - s * 0.18, y, x, y - h * 0.4, x + s * 0.18, y);
}

/** Drift specks upwards. */
function specks(p, t, n, cols, speed, y1, y2, x1 = 0, x2 = W) {
  for (let i = 0; i < n; i++) {
    const k = (t * speed * (0.5 + (i % 5) / 5) + i * 0.137) % 1;
    p.rect(cols[i % cols.length], x1 + ((i * 97) % (x2 - x1)) + Math.sin(t + i * 2) * 8, y2 - (y2 - y1) * k, 1, 1);
  }
}

/** Blink a few stars. */
function twinkle(p, t, spots) {
  spots.forEach(([x, y], i) => { if (Math.floor(t * 2.5 + i * 1.7) % 5 === 0) p.rect('#80a8f0', x - 1, y, 3, 1).rect('#80a8f0', x, y - 1, 1, 3).rect('#ffffff', x, y, 1, 1); });
}

/** Draw a seated drinker, seen against the light. */
function drinker(p, x, y, coat, hat, facing = 1) {
  const d = mix(coat, '#000006', 0.55);
  p.poly(d, x - 8, y, x - 7, y - 11, x - 3, y - 15, x + 3, y - 15, x + 7, y - 11, x + 8, y).poly(coat, x, y, x + facing * 1, y - 14, x + facing * 6, y - 10, x + facing * 7, y);
  p.oval('#6a3820', x, y - 18, 3.4, 4).oval('#b87048', x + facing, y - 18, 2.6, 3.4).rect('#08040a', x + facing * 2, y - 19, 1, 1);
  p.line('#b87048', 2, x + facing * 6, y - 8, x + facing * 10, y - 9).rect('#a8a8b8', x + facing * 10 - 1, y - 13, 4, 5);
  if (hat === 1) p.poly('#08080e', x - 7, y - 20, x - 3, y - 25, x + 3, y - 25, x + 7, y - 20).line('#606078', 0.7, x - 6, y - 21, x + 6, y - 21);
  else if (hat === 2) p.poly('#a82020', x - 4, y - 19, x - 3, y - 23, x + 3, y - 23, x + 4, y - 20);
  else p.oval('#28140c', x - facing, y - 21, 4, 2.6);
}

/**
 * The stages. `build` paints once and is then reduced to `colors`; `f` is the strength of
 * any firelight. `live` paints moving parts on top. `light` is the side the light comes from.
 */
export const SCENES = [
  {
    id: 'tavern', name: 'The Soggy Biscuit', light: 1, fire: true, colors: [...WOOD, ...AMBER, ...STONE, ...NIGHT.slice(2, 11), '#a82020', '#601018', '#287048', '#b87048', '#6a3820'],
    /** Paint the still parts of The Soggy Biscuit. */
    build(p, r, f) {
      p.rect(p.fade(0, 0, W, 0, ['#3c2616', '#68442a', '#7a5432', '#4a2c18']), 0, 0, W, 104);
      for (let i = 0; i < 300; i++) { const [x, y] = [r() * W, 24 + r() * 78]; p.line(r() < 0.5 ? '#86603c' : '#48301e', 1, x, y, x + 3 + r() * 8, y + r() * 2 - 1); }
      p.poly('#140a0a', 0, 0, W, 0, W, 24, 0, 16);
      for (let i = 0; i < 9; i++) p.line(i % 2 ? '#3c2214' : '#28140c', 5, 192 + (i - 4) * 26, 0, 192 + (i - 4) * 58, 24);
      p.poly('#28140c', 0, 17, W, 22, W, 30, 0, 25).line('#8a5428', 1, 0, 17, W, 22);
      for (const x of [6, 120, 262, 372]) p.rect('#28140c', x, 22, 8, 82).rect('#8a5428', x + 6, 24, 1, 80).line('#28140c', 4, x + 4, 42, x + 20, 24).line('#28140c', 4, x + 4, 42, x - 12, 24);
      p.oval('#180c0a', 66, 58, 25, 27).rect('#180c0a', 41, 58, 50, 24);
      p.inside([44, 79, 44, 56, 49, 42, 58, 35, 66, 33, 74, 35, 83, 42, 88, 56, 88, 79], () => {
        p.blend(40, 30, 52, 52, ['#04062c', '#1c30a8', '#3c60d0']); moon(p, 76, 46, 4);
        p.rect('#0c1468', 40, 68, 52, 14);
        for (let i = 0; i < 9; i++) p.rect('#80a8f0', 68 + r() * 16, 69 + i * 1.2, 2 + r() * 6, 1);
        p.poly('#04062c', 40, 69, 52, 62, 62, 69);
      });
      for (const x of [58, 73]) p.rect('#28140c', x, 33, 2, 47);
      p.rect('#28140c', 43, 57, 46, 2).rect('#8a5428', 38, 80, 56, 3).rect('#180c0a', 38, 83, 56, 2);
      for (const y of [42, 60]) {
        p.rect('#180c0a', 148, y + 13, 98, 3).rect('#a86e38', 148, y + 12, 98, 1);
        for (let x = 151; x < 243; x += 6) { const h = 6 + r() * 5; const c = ['#287048', '#a82020', '#a85010', '#1c30a8', '#606078'][Math.floor(r() * 5)]; p.rect(c, x, y + 12 - h, 4, h).rect(c, x + 1, y + 9 - h, 2, 3).rect('#fff0a0', x + 1, y + 13 - h, 1, 3); }
      }
      p.poly(p.fade(0, 84, 0, 106, ['#8a5428', '#28140c']), 138, 84, 256, 84, 252, 106, 142, 106).rect('#c89050', 135, 82, 124, 3);
      for (let x = 148; x < 250; x += 17) p.rect('#28140c', x, 88, 13, 16).rect('#68401e', x + 1, 89, 11, 14);
      drinker(p, 148, 84, '#606078', 0);
      p.rect('#28140c', 178, 90, 38, 13).rect('#8a5428', 179, 91, 36, 11);
      ['111100101111', '110101110101', '111101101111', '111100101111'].forEach((g, n) => [...g].forEach((on, i) => { if (on === '1') p.rect('#fff0a0', 182 + n * 8 + (i % 3) * 2, 93 + Math.floor(i / 3) * 2, 2, 2); }));
      p.poly('#20202e', 284, 104, 288, 46, 300, 26, 352, 26, 364, 46, 368, 104);
      for (let i = 0; i < 90; i++) { const [x, y] = [286 + r() * 80, 28 + r() * 74]; p.oval(['#606078', '#484860', '#343448'][i % 3], x, y, 4 + r() * 3, 2.5 + r() * 1.5).line('#8888a0', 0.7, x - 3, y - 2, x + 2, y - 2.4); }
      p.rect('#542e18', 280, 48, 92, 5).rect('#c89050', 280, 48, 92, 1).oval('#0a0404', 326, 84, 23, 21).rect('#0a0404', 303, 84, 46, 20);
      p.glow('#f08018', 326, 98, 34 * f, 1).line('#28140c', 5, 312, 101, 338, 98).line('#542e18', 4, 314, 97, 340, 102);
      planks(p, r, 103, 250, ['#5a361e', '#68401e', '#4a2c18', '#70482a']);
      for (const [x, y, c, h, d] of [[24, 112, '#1c30a8', 1, 1], [64, 112, '#a82020', 2, -1]]) drinker(p, x, y, c, h, d);
      p.poly('#8a5428', 6, 104, 84, 104, 92, 110, 0, 110).rect('#28140c', 0, 110, 92, 4).rect('#28140c', 10, 114, 5, 14).rect('#28140c', 76, 114, 5, 14).rect('#a8a8b8', 42, 100, 4, 5).rect('#fff0a0', 54, 98, 2, 6);
      barrel(p, 364, 132, 1.25, -1); barrel(p, 384, 140, 1.3, -1);
      p.glow('#f07010', 326, 112, 110 * f, 0.55, 0.4).glow('#f09020', 192, 30, 120, 0.35 * f, 0.8);
      p.dusk(210, 84, 260, 0.9).poly('#601018', 0, 0, 26, 0, 20, 40, 9, 62, 0, 70);
      for (let i = 0; i < 6; i++) p.curve(i % 2 ? '#a82020' : '#28080c', 2, i * 5, 0, i * 4 + 2, 34, i * 1.5, 62 - i * 5);
    },
    /** Animate the moving parts of The Soggy Biscuit. */
    live(p, t) {
      for (const [x, s] of [[319, 9], [333, 9], [326, 13]]) flame(p, x, 99, s, t);
      p.line('#08080e', 1, 192, 0, 192, 26).line('#08080e', 1, 192, 10, 168, 30).line('#08080e', 1, 192, 10, 216, 30);
      p.rect('#542e18', 166, 30, 53, 2).rect('#28140c', 168, 32, 49, 1);
      for (const x of [168, 180, 192, 204, 216]) { p.rect('#e8e0c0', x - 1, 26, 2, 4); flame(p, x, 26, 3, t); }
    },
  },
  {
    id: 'harbour', name: 'Lantern Quay', light: 1, colors: [...NIGHT, ...AMBER, ...WOOD.slice(1, 7), '#f8f0c8', '#b0b0b8', '#282c58'],
    /** Paint the still parts of Lantern Quay. */
    build(p, r) {
      p.blend(0, 0, W, 92, ['#02031a', '#080c48', '#14249a', '#2c4cc0']); stars(p, r, 150, 76); moon(p, 106, 24, 11);
      p.poly('#060a3c', 128, 88, 160, 66, 196, 56, 224, 34, 246, 30, 270, 46, 300, 50, 340, 64, W, 60, W, 90);
      p.line('#1c30a8', 1, 160, 66, 196, 56, 224, 34, 246, 30);
      for (let i = 0; i < 46; i++) { const x = 168 + r() * 130; const y = 88 - r() * 26; p.rect('#04062c', x, y - 6, 8, 7).poly('#101c78', x - 1, y - 6, x + 4, y - 11, x + 9, y - 6); if (r() < 0.7) p.rect('#f0a028', x + 2, y - 4, 2, 2); }
      p.blend(0, 86, W, 20, ['#2c4cc0', '#0c1468', '#04062c']);
      ship(p, 62, 96, 0.72, '#0a1054', '#1c30a8', '#02031a');
      p.poly(p.fade(250, 0, W, 0, ['#8a4818', '#542e18', '#180c0a']), 236, 46, 268, 58, W, 56, W, 112, 292, 112, 262, 92);
      for (let i = 0; i < 7; i++) p.curve(i % 2 ? '#180c0a' : '#a86428', 1, 240 + i * 7, 50 + i * 8, 290, 64 + i * 8, W, 60 + i * 8);
      p.line('#f0a028', 2, 234, 44, 268, 57, W, 54).line('#28140c', 5, 242, 46, 190, 22).line('#8a5428', 1, 242, 44, 190, 20);
      for (const x of [300, 326, 352]) p.rect('#08040a', x, 72, 12, 10).rect('#f0a028', x, 72, 12, 1).oval('#282c58', x + 6, 78, 3, 3);
      p.line('#02031a', 6, 334, 56, 334, 0);
      for (const d of [-60, -40, -20, 20, 40]) p.line('#02031a', 1, 334, 0, 334 + d, 56);
      for (let y = 10; y < 56; y += 9) p.line('#02031a', 0.8, 334 - y, y, 334 + y * 0.8, y);
      planks(p, r, 104, 160, ['#141c60', '#1a2674', '#101650', '#222e80'], '#02020f');
      p.rect('#02020f', 0, 103, W, 2).rect('#3c60d0', 0, 102, W, 1);
      for (const x of [18, 150, 276]) { p.rect(p.fade(x - 5, 0, x + 6, 0, ['#04062c', '#1c30a8', '#3c60d0']), x - 5, 88, 11, 26).oval('#3c60d0', x, 88, 5.5, 2).rect('#a8865a', x - 6, 98, 13, 2).rect('#8a5428', x - 6, 101, 13, 2); }
      for (const [a, b] of [[18, 150], [150, 276]]) p.curve('#8a5428', 1.5, a, 99, (a + b) / 2, 118, b, 99);
      for (const x of [214]) p.rect('#02020f', x, 40, 3, 68).line('#02020f', 2, x, 42, x + 14, 42).line('#02020f', 1, x, 52, x + 9, 42);
      lantern(p, 228, 54, 74, 1, 0.75); p.glow('#f0a028', 226, 120, 80, 0.5, 0.25);
      for (let i = 0; i < 9; i++) p.oval('#04062c', 346 + r() * 40, 136 + r() * 16, 10, 6);
      barrel(p, 356, 140, 1.15, -1); barrel(p, 376, 146, 1.25, -1); p.dusk(190, 84, 290, 0.85);
    },
    /** Animate the moving parts of Lantern Quay. */
    live(p, t) {
      glints(p, t, 88, 102, ['#3c60d0', '#1c30a8'], 26); glints(p, t, 87, 102, ['#f8f0c8', '#80a8f0', '#f8f0c8'], 24, 106);
      twinkle(p, t, [[150, 12], [30, 18], [204, 20], [290, 14], [66, 8]]);
    },
  },
  {
    id: 'bridge', name: "Widow's Drop", light: -1, colors: [...NIGHT, ...ramp(8, '#020c14', '#0c3838', '#287858', '#80c070'), ...WOOD.slice(0, 8), ...ramp(5, '#401050', '#a02868', '#f07850', '#ffd080')],
    /** Paint the still parts of Widow's Drop. */
    build(p, r) {
      p.blend(0, 0, W, 100, ['#0a0c48', '#401050', '#a02868', '#f07850', '#ffd080']).oval('#fff0b0', 226, 74, 12).glow('#f07850', 226, 74, 90, 0.6);
      p.poly('#601a5c', 60, 100, 100, 58, 130, 72, 170, 50, 206, 82, 250, 88, 290, 54, 340, 70, W, 50, W, 110, 60, 110);
      p.poly('#280c48', 90, 110, 130, 88, 180, 96, 240, 94, 300, 84, 340, 100, 340, 120, 90, 120);
      p.blend(80, 106, 230, 46, ['#200c48', '#06082c', '#000006']);
      const wall = ['#04101c', '#0c2434', '#14384a', '#287858'];
      for (const s of [-1, 1]) {
        const x0 = s < 0 ? 0 : W;
        p.poly('#030a14', x0, 20, x0 - s * 50, 34, x0 - s * 78, 74, x0 - s * 88, 112, x0 - s * 84, H, x0, H);
        for (let i = 0; i < 26; i++) rock(p, r, x0 - s * r() * 76, 50 + i * 4, 10 + r() * 9, 9 + r() * 8, wall, s);
        for (let i = 0; i < 9; i++) leaves(p, r, x0 - s * (4 + i * 9), 30 + i * i * 0.9 + r() * 8, 15, 8, ['#020c14', '#0c3838', '#1c5848', '#4c9c60'], 40);
      }
      for (const x of [92, 290]) p.rect('#180c0a', x, 82, 6, 44).rect('#8a5428', x + (x < 190 ? 4 : 0), 82, 1, 44);
      for (let i = 0; i < 34; i++) {
        const k = i / 33;
        const y = 120 + Math.sin(k * Math.PI) * 5;
        const x = -4 + i * 12;
        p.poly(['#68401e', '#7a4c26', '#542e18'][i % 3], x, y, x + 10.5, y, x + 11.5, y + 13, x - 1, y + 13).line('#c89050', 1, x, y, x + 10, y).rect('#180c0a', x - 1, y + 13, 12, 3);
      }
      for (const [dy, c] of [[0, '#8a5428'], [15, '#68401e']]) p.curve(c, 1.6, 95, 84 + dy, 192, 106 + dy, 293, 84 + dy).curve('#c89050', 0.6, 95, 83 + dy, 192, 105 + dy, 293, 83 + dy);
      for (let i = 1; i < 14; i++) { const k = i / 14; const sag = 22 * 2 * k * (1 - k); p.line('#8a5428', 0.8, 95 + 198 * k, 84 + sag, 95 + 198 * k, 121 + sag * 0.4); }
      p.curve('#8a5428', 1.5, 95, 84, 40, 70, 0, 74).curve('#8a5428', 1.5, 293, 84, 340, 70, W, 72);
      leaves(p, r, 10, 148, 42, 12, ['#020610', '#04101c', '#0c3838'], 110); leaves(p, r, 372, 146, 44, 14, ['#020610', '#04101c', '#0c3838'], 110);
      p.dusk(200, 86, 270, 0.75);
    },
    /** Animate the moving parts of Widow's Drop. */
    live(p, t) {
      const s = Math.floor(t * 12);
      for (let y = 52; y < 119; y++) for (let x = 0; x < 9; x++) { const k = (y - s + ((x * 5) % 7) * 3 + 6000) % 11; p.rect(k < 2 ? '#ffffff' : k < 6 ? '#80a8f0' : '#3c60d0', 318 + x, y, 1, 1); }
      for (let i = 0; i < 8; i++) p.rect('#ffffff', 314 + ((i * 7 + s) % 16), 116 + (i % 3), 2, 1);
      for (let i = 0; i < 4; i++) { const x = (t * 9 + i * 19) % 430 - 20; const y = 26 + i * 5; const f = Math.floor(t * 6 + i) % 2 ? -2 : 1; p.line('#0a0c28', 1, x - 3, y + f, x, y, x + 3, y + f); }
    },
  },
  {
    id: 'storm', name: 'Deck of the Ill Omen', light: -1, colors: [...ramp(11, '#02040a', '#0a1626', '#1c3448', '#3c6078', '#88b0b8', '#e0f0f0'), ...WOOD, ...AMBER.slice(3), ...STONE.slice(1)],
    /** Paint the still parts of Deck of the Ill Omen. */
    build(p, r) {
      p.blend(0, 0, W, 104, ['#04080f', '#0c1a2a', '#1c3448', '#3c6078']);
      for (let i = 0; i < 70; i++) { const [x, y] = [r() * W, r() * 54]; p.oval(mix('#060c16', '#2a465a', r()), x, y, 18 + r() * 26, 4 + r() * 6).line('#4c7084', 0.7, x - 12, y - 4, x + 6, y - 5); }
      for (let i = 0; i < 12; i++) { const x = (i * 41) % W; p.poly(i % 2 ? '#14303f' : '#0c2230', x - 46, 104, x - 8, 72 + (i % 3) * 7, x + 10, 76 + (i % 3) * 7, x + 48, 104).line('#88b0b8', 1, x - 22, 84 + (i % 3) * 7, x - 8, 73 + (i % 3) * 7, x + 9, 77 + (i % 3) * 7); }
      planks(p, r, 102, 192, ['#3c2a20', '#48342a', '#30221c', '#543c2c'], '#06060a');
      p.rect('#1a100c', 0, 84, W, 5).rect('#a8865a', 0, 84, W, 1);
      for (let x = 4; x < W; x += 14) p.poly('#28180f', x, 89, x + 4, 89, x + 6, 96, x + 4, 104, x, 104, x - 2, 96).line('#8a5428', 0.8, x, 89, x - 1.5, 96, x, 104);
      p.rect('#1a100c', 0, 103, W, 3).rect('#68401e', 0, 103, W, 1);
      p.rect(p.fade(182, 0, 200, 0, ['#8a5428', '#542e18', '#180c0a']), 182, 0, 17, 108);
      for (const y of [22, 58, 94]) for (let i = 0; i < 3; i++) p.line(i % 2 ? '#a8865a' : '#68401e', 1.5, 181, y + i * 2.5, 199, y + 1 + i * 2.5);
      p.line('#28140c', 6, 92, 14, 302, 26).line('#8a5428', 1, 92, 12, 302, 24);
      p.poly(p.fade(0, 16, 0, 76, ['#a8b0b0', '#606a78', '#2a2a3c']), 104, 17, 176, 21, 172, 62, 160, 54, 148, 70, 136, 58, 122, 66, 112, 48);
      p.poly(p.fade(0, 22, 0, 82, ['#909aa0', '#50586a', '#20202e']), 204, 23, 292, 28, 284, 56, 270, 50, 262, 76, 244, 62, 226, 72, 208, 58);
      for (const [x, y] of [[120, 20], [140, 21], [160, 22], [224, 25], [248, 27], [272, 28]]) p.line('#404858', 1, x, y, x - 3, y + 34);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.line('#0a0a0e', 1, 191 + s * 6, 6, 191 + s * (92 + i * 16), 86);
      for (const s of [-1, 1]) for (let i = 1; i < 9; i++) { const k = i / 9; p.line('#0a0a0e', 0.8, 191 + s * (6 + 86 * k), 6 + 80 * k, 191 + s * (6 + 150 * k), 6 + 80 * k); }
      p.rect('#28180f', 322, 88, 18, 20).rect('#68401e', 322, 88, 3, 20);
      p.c.strokeStyle = '#542e18'; p.c.lineWidth = 3; p.c.beginPath(); p.c.arc(331, 80, 17, 0, 7); p.c.stroke();
      p.c.strokeStyle = '#a86e38'; p.c.lineWidth = 1; p.c.beginPath(); p.c.arc(330, 79, 18, 2.4, 5.4); p.c.stroke();
      for (let i = 0; i < 8; i++) p.line('#8a5428', 1.6, 331, 80, 331 + Math.cos(i * 0.785) * 24, 80 + Math.sin(i * 0.785) * 24);
      p.oval('#c89050', 331, 80, 3);
      lantern(p, 52, 66, 58, 1, 0.7); p.line('#1a100c', 3, 40, 86, 40, 50, 52, 54); p.glow('#a85010', 56, 118, 60, 0.45, 0.35);
      barrel(p, 20, 126, 1.2, 1); barrel(p, 364, 136, 1.3, -1);
      for (let i = 0; i < 3; i++) { p.c.strokeStyle = i % 2 ? '#a8865a' : '#68401e'; p.c.lineWidth = 2; p.c.beginPath(); p.c.ellipse(308, 140 - i * 2.5, 14 - i, 4, 0, 0, 7); p.c.stroke(); }
      for (let i = 0; i < 60; i++) p.rect('#3c6078', r() * W, 108 + r() * 42, 3 + r() * 9, 1);
      p.dusk(190, 90, 270, 0.75);
    },
    /** Animate the moving parts of Deck of the Ill Omen. */
    live(p, t, still) {
      const z = t % 7.3;
      if (z < 0.3 && !still) { p.c.fillStyle = z < 0.1 || z > 0.2 ? 'rgba(224,240,240,.32)' : 'rgba(0,0,0,0)'; p.c.fillRect(0, 0, W, H); p.line('#ffffff', 1, 296, 0, 288, 18, 300, 30, 286, 48, 294, 58, 282, 78); }
      for (let i = 0; i < 90; i++) { const y = (Math.floor(t * 12) * 27 + i * 61) % 170 - 10; const x = (((i * 47 - y * 0.35) % W) + W) % W; p.line(i % 3 ? '#3c6078' : '#88b0b8', 1, x, y, x - 2, y + 6); }
      for (let i = 0; i < 16; i++) if ((Math.floor(t * 9) + i) % 3 === 0) p.rect('#88b0b8', (i * 83 + Math.floor(t * 9) * 31) % W, 112 + ((i * 17) % 36), 3, 1);
    },
  },
  {
    id: 'lighthouse', name: 'Last Light', light: -1, colors: [...NIGHT, ...ramp(9, '#010a10', '#0a3038', '#1c6460', '#50b090', '#d0ffd0'), ...STONE, '#802838', '#401020'],
    /** Paint the still parts of Last Light. */
    build(p, r) {
      p.blend(0, 0, W, 90, ['#01030f', '#060c38', '#0c2c58', '#1c6460']); stars(p, r, 170, 70); moon(p, 60, 22, 7, '#d8f0d8', '#1c6460');
      p.blend(0, 84, W, 24, ['#1c6460', '#0a3038', '#02101c']);
      for (let i = 0; i < 8; i++) rock(p, r, 256 + i * 18, 106, 24, 22 + Math.sin(i * 0.5) * 24, ['#020a14', '#0a1c28', '#143440', '#50b090']);
      p.poly('#0a1c28', 270, 106, 284, 80, 296, 73, 332, 73, 346, 84, 360, 106).line('#50b090', 1, 272, 102, 284, 80, 296, 73);
      p.poly(p.fade(296, 0, 330, 0, ['#d0d8d0', '#808c98', '#2a2a3c']), 297, 74, 302, 26, 324, 26, 329, 74);
      for (const y of [34, 52]) p.poly(p.fade(296, 0, 330, 0, ['#b04048', '#802838', '#401020']), 302 - (y - 26) * 0.104, y, 324 + (y - 26) * 0.104, y, 325 + (y - 18) * 0.104, y + 9, 301 - (y - 18) * 0.104, y + 9);
      p.rect('#08080e', 297, 22, 32, 4).rect('#606078', 297, 22, 32, 1).rect('#d0ffd0', 304, 11, 18, 11).rect('#08080e', 309, 11, 1, 11).rect('#08080e', 316, 11, 1, 11).poly('#08080e', 300, 11, 313, 1, 326, 11).rect('#08080e', 310, 62, 7, 12).rect('#f0a028', 311, 45, 3, 4);
      p.poly(p.fade(0, 96, 0, H, ['#12383c', '#0a2028', '#02060e']), 0, 92, 50, 90, 120, 100, 200, 104, 300, 102, W, 98, W, H, 0, H);
      for (let i = 0; i < 420; i++) { const [x, y] = [r() * W, 96 + r() * 54]; const h = 2 + (y - 90) * 0.07; p.line(['#1c6460', '#0a3038', '#02101c', '#2c8070'][i % 4], 0.8, x, y, x + r() * 3 - 1, y - h); }
      p.poly('#1c2a34', 110, 104, 168, 104, 260, H, 60, H); for (let i = 0; i < 90; i++) { const y = 105 + r() * 46; const k = (y - 104) / 48; p.oval(i % 2 ? '#2a3c44' : '#101c24', 139 + (r() - 0.5) * (56 + k * 130) + k * 18, y, 2 + k * 5, 1 + k * 1.6); }
      for (const [x, y, s, a] of [[22, 112, 1.1, -0.06], [58, 106, 0.8, 0.08], [352, 116, 1.2, 0.05], [236, 105, 0.7, -0.1]]) {
        p.c.save(); p.c.translate(x, y); p.c.rotate(a); p.c.scale(s, s);
        p.rect(p.fade(-8, 0, 9, 0, ['#9098a8', '#50586c', '#20202e']), -8, -20, 16, 21).oval('#808898', 0, -20, 8, 7).oval('#50586c', 1, -19, 7, 6);
        p.line('#20202e', 1, -4, -15, 4, -15).line('#20202e', 1, -4, -11, 3, -11).line('#20202e', 1, -4, -7, 4, -7).line('#a8a8b8', 0.8, -7.5, 0, -7.5, -21); p.c.restore();
        leaves(p, r, x, y + 1, 12 * s, 3, ['#02101c', '#0a3038', '#1c6460'], 24);
      }
      tree(p, r, 92, 108, -1.72, 24, 8, '#01040c', '#1c6460'); p.poly('#01040c', 82, 112, 88, 100, 97, 100, 106, 112);
      p.dusk(190, 84, 270, 0.8);
    },
    /** Animate the moving parts of Last Light. */
    live(p, t) {
      const a = Math.PI - 0.36 + Math.sin(t * 0.5) * 0.3;
      const [lx, ly] = [313, 16];
      p.c.fillStyle = '#50b090';
      for (let d = 12; d < 340; d += 1) {
        const [x, y] = [lx + Math.cos(a) * d, ly + Math.sin(a) * d * 0.7];
        const h = 1 + d * 0.07;
        for (let j = -h; j < h && y + j < 92; j++) if ((Math.round(x) + Math.round(y + j) * 2) % (d < 90 ? 3 : d < 190 ? 4 : 6) === 0) p.c.fillRect(Math.round(x), Math.round(y + j), 1, 1);
      }
      glints(p, t, 86, 98, ['#50b090', '#1c6460'], 20); specks(p, t, 9, ['#d0ffd0', '#50b090'], 0.07, 84, 146);
      twinkle(p, t, [[120, 14], [200, 24], [362, 12], [24, 40]]);
    },
  },
  {
    id: 'graveyard', name: 'Graveyard of Ships', light: 1, colors: [...ramp(14, '#020608', '#0c2024', '#28483c', '#587850', '#98a868', '#e0e0a0'), ...WOOD.slice(0, 7), '#3c5c6c', '#1c3040'],
    /** Paint the still parts of Graveyard of Ships. */
    build(p, r) {
      p.blend(0, 0, W, 104, ['#0a1a20', '#1c3c38', '#486848', '#98a868']); p.oval('#e8e8b0', 268, 50, 11).glow('#98a868', 268, 50, 80, 0.6);
      for (const [x, s, a, c, l] of [[60, 0.45, 0.2, '#3c5c48', '#486848'], [170, 0.38, -0.24, '#40624a', '#587850'], [330, 0.5, 0.16, '#34543f', '#486848']]) { p.c.save(); p.c.translate(x, 98); p.c.rotate(a); ship(p, 0, 0, s, c, l, c); p.c.restore(); }
      for (let i = 0; i < 24; i++) p.oval(i % 2 ? '#54724e' : '#40624a', r() * W, 98 + r() * 6, 30, 2.5);
      p.rect(p.fade(0, 100, 0, H, ['#587050', '#34483a', '#0c1a1c']), 0, 101, W, 51);
      for (let i = 0; i < 180; i++) { const y = 103 + r() * 48; const k = (y - 100) / 50; p.oval(['#78885a', '#40583f', '#20342e'][i % 3], r() * W, y, 2 + k * 9, 0.7 + k * 1.3); }
      const hull = [0, 126, 0, 26, 18, 32, 58, 52, 108, 62, 134, 60, 126, 92, 110, 124];
      p.poly(p.fade(0, 30, 120, 120, ['#542e18', '#342418', '#0a0c0c']), ...hull);
      p.inside(hull, () => {
        for (let i = 0; i < 11; i++) p.curve(i % 2 ? '#0a0c0c' : '#68482c', 1, 0, 36 + i * 9, 50, 56 + i * 8, 134, 62 + i * 7);
        p.poly('#020608', 34, 126, 30, 92, 42, 78, 58, 82, 72, 76, 82, 92, 78, 126);
        for (const x of [36, 48, 60, 72]) p.curve('#542e18', 3, x, 126, x - 4, 100, x + 2, 78);
        for (let i = 0; i < 14; i++) leaves(p, r, r() * 130, 50 + r() * 74, 6, 4, ['#0c2024', '#28483c', '#587850'], 12);
      });
      p.line('#a8865a', 1.5, 0, 26, 18, 32, 58, 52, 108, 62, 134, 60);
      p.line('#1a100c', 6, 50, 56, 90, 0).line('#8a5428', 1, 53, 54, 93, 0).line('#1a100c', 3, 60, 18, 108, 36);
      p.poly(p.fade(0, 24, 0, 60, ['#98a080', '#4a5c48']), 66, 22, 106, 37, 98, 58, 90, 48, 84, 60, 76, 46, 68, 50);
      for (let i = 0; i < 6; i++) { const x = 268 + i * 20; p.curve('#0e1a18', 5, x, 122, x - 22 + i * 2, 84, x + 10, 56 + i * 5).curve('#68482c', 1.2, x - 1.5, 120, x - 24 + i * 2, 84, x + 8, 56 + i * 5); }
      p.line('#0e1a18', 7, 254, 122, W, 124).line('#8a5428', 1, 254, 118, W, 120);
      p.c.save(); p.c.translate(222, 116); p.c.rotate(0.5);
      p.line('#1c3040', 3, 0, 4, 0, -30).line('#3c5c6c', 1, -1, 4, -1, -30).line('#1c3040', 3, -9, -24, 9, -24).curve('#1c3040', 3.5, -15, -6, 0, 16, 15, -6).curve('#3c5c6c', 1, -14, -8, -2, 12, 12, -5); p.c.strokeStyle = '#3c5c6c'; p.c.lineWidth = 1.5; p.c.beginPath(); p.c.arc(0, -33, 3.5, 0, 7); p.c.stroke(); p.c.restore();
      p.poly('#28140c', 334, 148, 338, 134, 366, 134, 372, 148).oval('#68401e', 352, 134, 15, 5).rect('#b89040', 350, 136, 4, 4).line('#b89040', 1, 336, 140, 370, 140);
      p.dusk(200, 84, 270, 0.8, '#020608');
    },
    /** Animate the moving parts of Graveyard of Ships. */
    live(p, t) {
      for (let i = 0; i < 7; i++) {
        const cx = ((t * (4 + i) + i * 73) % 500) - 60; const cy = 88 + ((i * 11) % 30);
        for (let y = -3; y <= 3; y++) for (let x = -34 + y * y * 2; x < 34 - y * y * 2; x++) if ((Math.round(cx) + x + (y & 1) * 2) % 4 === 0) p.rect('#98a868', Math.round(cx) + x, cy + y, 1, 1);
      }
      const f = Math.floor(t * 5) % 3 - 1;
      p.line('#0c2024', 1, 196, 36 + f, 201, 38, 206, 36 + f);
    },
  },
  {
    id: 'market', name: 'Crooked Market', light: 1, colors: [...NIGHT, ...AMBER, '#a82830', '#601028', '#287048', '#c8b890', '#6a3820', '#282c58', '#282040'],
    /** Paint the still parts of Crooked Market. */
    build(p, r) {
      p.blend(0, 0, W, 90, ['#02031a', '#080c48', '#14249a']); stars(p, r, 130, 60); moon(p, 214, 18, 7);
      for (const [x, w, h] of [[150, 20, 30], [172, 18, 36], [226, 20, 34], [206, 16, 26], [248, 22, 38]]) house(p, r, x, 96, w, h, '#0c1468');
      p.poly('#04062c', 190, 96, 190, 46, 200, 28, 210, 46, 210, 96).line('#3c60d0', 1, 190, 46, 200, 28).oval('#fff0a0', 200, 54, 6).line('#180806', 1, 200, 54, 200, 50).line('#180806', 1, 200, 54, 203, 55).glow('#a85010', 200, 54, 22, 0.5);
      for (const [x, y, w, h] of [[104, 101, 34, 52], [64, 105, 40, 66], [6, 111, 50, 78], [272, 101, 34, 54], [310, 105, 42, 68], [354, 111, 52, 80]]) house(p, r, x, y, w, h);
      cobbles(p, r, 97, ['#141c60', '#0e1450', '#1a2674', '#10185a'], '#02031a', '#3454c0');
      for (const [x, c, d] of [[58, '#a82830', '#601028'], [296, '#287048', '#0c3828']]) {
        p.rect('#180806', x + 2, 76, 2, 36).rect('#180806', x + 50, 76, 2, 36);
        p.poly(p.fade(0, 94, 0, 112, ['#8a5428', '#28140c']), x, 95, x + 54, 95, x + 52, 113, x + 2, 113).rect('#c89050', x - 1, 94, 56, 2);
        for (let i = 0; i < 16; i++) p.oval(['#f0a028', '#a82830', '#287048', '#fff0a0'][Math.floor(i / 4)], x + 5 + i * 3, 92 - (i % 2) * 2, 2.2).rect('#ffffff', x + 4 + i * 3, 90 - (i % 2) * 2, 1, 1);
        for (let i = 0; i < 9; i++) p.poly(i % 2 ? '#c8b890' : c, x - 2 + i * 6.4, 70, x + 4.4 + i * 6.4, 70, x + 3 + i * 7, 81, x - 4 + i * 7, 81).oval(i % 2 ? '#8a7c68' : d, x - 0.5 + i * 7, 81, 3.5, 2);
        lantern(p, x + 27, 86, 52, 1, 0.7); p.glow('#f0a028', x + 27, 122, 62, 0.45, 0.3);
      }
      p.dusk(200, 84, 270, 0.8); barrel(p, 20, 140, 1.3, 1); barrel(p, 366, 142, 1.35, -1);
      p.line('#c8b890', 0.8, 54, 74, 40, 72).line('#c8b890', 0.8, 42, 74, 42, 82).oval('#a8a8b8', 42, 73, 2.6).oval('#180806', 42, 73, 1);
      p.poly('#fff0a0', 40, 82, 44, 82, 45, 88, 47, 93, 45, 97, 40, 97, 38, 93, 40, 88).rect('#a82830', 40, 80, 4, 2).rect('#f0a028', 44, 83, 2, 1).rect('#180806', 42, 83, 1, 1).line('#f0a028', 1, 41, 97, 40, 103).line('#f0a028', 1, 44, 97, 45, 103).line('#f0a028', 1, 39, 90, 36, 94);
    },
    /** Animate the moving parts of Crooked Market. */
    live(p, t) {
      const c = ['#f0a028', '#a82830', '#fff0a0', '#287048'];
      for (const [a, b, y] of [[104, 200, 46], [200, 284, 46]]) {
        p.curve('#02031a', 1, a, y, (a + b) / 2, y + 22, b, y);
        for (let i = 1; i < 7; i++) { const k = i / 7; const x = Math.round(a + (b - a) * k); const yy = Math.round(y + 44 * k * (1 - k) + 2 + (Math.floor(t * 2 + i) % 3 === 0 ? 1 : 0)); p.rect(c[i % 4], x - 1, yy, 3, 4).rect('#fff0a0', x, yy + 1, 1, 1); }
      }
      twinkle(p, t, [[120, 10], [168, 20], [256, 12], [300, 8]]);
    },
  },
  {
    id: 'ballroom', name: "The Governor's Ballroom", light: 1, fire: true, colors: [...ramp(9, '#08020e', '#280c34', '#58184c', '#982c50', '#e06058'), ...AMBER, ...STONE, '#e8e0e0', '#d89880', '#287048', ...NIGHT.slice(1, 11), ...WOOD.slice(3)],
    /** Paint the still parts of The Governor's Ballroom. */
    build(p, r, f) {
      p.blend(0, 0, W, 102, ['#180828', '#3c1044', '#4c1448']);
      for (let j = 0; j < 9; j++) for (let x = (j % 2) * 7; x < W; x += 14) { const y = 14 + j * 9; p.poly('#682058', x, y - 3, x + 2.5, y, x, y + 3, x - 2.5, y).rect('#982c50', x, y - 1, 1, 1); }
      p.rect('#28140c', 0, 0, W, 8).rect('#c89050', 0, 8, W, 2).rect('#542e18', 0, 86, W, 17).rect('#c89050', 0, 85, W, 1);
      for (let x = 4; x < W; x += 24) p.rect('#28140c', x, 89, 20, 11).rect('#8a5428', x + 1, 90, 18, 9);
      for (const x of [78, 260]) {
        p.rect('#c89050', x - 2, 18, 46, 84).blend(x, 20, 42, 82, ['#04062c', '#14249a', '#3c60d0']);
        for (let i = 0; i < 14; i++) p.rect('#80a8f0', x + r() * 42, 22 + r() * 40, 1, 1);
        p.poly('#04062c', x, 102, x, 74, x + 12, 66, x + 26, 78, x + 42, 70, x + 42, 102).rect('#c89050', x + 20, 20, 2, 82);
        for (const y of [38, 58, 78]) p.rect('#c89050', x, y, 42, 1);
        for (const s of [-1, 1]) {
          const e = s < 0 ? x - 8 : x + 50;
          p.poly('#982c50', e, 14, e - s * 20, 14, e - s * 12, 50, e - s * 2, 68, e - s * 7, 102, e + s * 3, 102);
          for (let i = 0; i < 4; i++) p.curve(i % 2 ? '#e06058' : '#480c34', 1.4, e - s * (3 + i * 5), 14, e - s * (2 + i * 3), 50, e - s * i, 68);
          p.line('#f0a028', 1.5, e - s * 5, 67, e + s * 2, 68);
        }
        p.rect('#f0a028', x - 12, 13, 66, 2);
      }
      for (const [x, c] of [[160, '#1c30a8'], [206, '#287048']]) {
        p.rect('#f0a028', x - 1, 28, 30, 40).rect('#542e18', x + 1, 30, 26, 36).rect('#180828', x + 2, 31, 24, 34).poly(c, x + 5, 65, x + 7, 52, x + 14, 48, x + 21, 52, x + 23, 65);
        p.oval('#d89880', x + 14, 43, 4.5, 5.5).oval('#e8e0e0', x + 14, 38, 6, 3.4).oval('#e8e0e0', x + 9, 43, 2, 4).oval('#e8e0e0', x + 19, 43, 2, 4).rect('#08020e', x + 11, 42, 2, 1).rect('#08020e', x + 15, 42, 2, 1).rect('#982c50', x + 12, 46, 4, 1).rect('#e8e0e0', x + 13, 49, 3, 5);
      }
      for (const x of [46, 138, 244, 330]) {
        p.rect(p.fade(x - 7, 0, x + 8, 0, ['#4a4a60', '#a8a8b8', '#f0e8e8', '#808090', '#2a2a3c']), x - 7, 10, 15, 96);
        for (const i of [-4, 0, 4]) p.rect('#606078', x + i, 18, 1, 78);
        p.rect('#c8c8d0', x - 10, 8, 21, 5).rect('#606078', x - 10, 13, 21, 1).rect('#c8c8d0', x - 10, 100, 21, 6).rect('#606078', x - 10, 105, 21, 2);
      }
      const y0 = 104;
      for (let y = y0; y < H; y++) { const k = 1 + (y - y0) / 26; for (let x = 0; x < W; x++) { const q = Math.floor((x - 192) / (16 * k) + 60) + Math.floor(Math.log2(k) * 5.2); p.rect(q % 2 ? '#3c1434' : '#a87868', x, y, 1, 1); } }
      p.poly('#982c50', 138, 104, 246, 104, 290, H, 94, H).line('#f0a028', 1.5, 142, 104, 100, H).line('#f0a028', 1.5, 242, 104, 284, H);
      for (let i = 0; i < 30; i++) { const y = 106 + r() * 44; const k = (y - 104) / 48; p.line(i % 2 ? '#b84058' : '#701c48', 1, 192 + (r() - 0.5) * (80 + k * 80), y, 192 + (r() - 0.5) * (80 + k * 80), y); }
      p.glow('#f09020', 192, 26, 130 * f, 0.4, 0.8).glow('#f0a028', 192, 130, 130 * f, 0.35, 0.3).dusk(192, 84, 270, 0.85, '#06000c');
    },
    /** Animate the moving parts of The Governor's Ballroom. */
    live(p, t) {
      p.line('#c89050', 1, 192, 0, 192, 16).curve('#f0a028', 1, 164, 20, 192, 36, 220, 20).curve('#c89050', 1, 176, 18, 192, 28, 208, 18);
      for (const [x, y] of [[164, 19], [176, 17], [192, 15], [208, 17], [220, 19]]) { p.rect('#e8e0e0', x - 1, y - 3, 2, 4); flame(p, x, y - 3, 3, t); }
      for (let i = 0; i < 9; i++) p.rect((Math.floor(t * 4) + i * 2) % 5 < 2 ? '#ffffff' : '#80a8f0', 168 + i * 6, 25 + Math.round(5 * Math.sin((i / 8) * Math.PI)), 1, 3);
    },
  },
  {
    id: 'volcano', name: 'Cinder Hollow', light: -1, fire: true, colors: [...ramp(15, '#060206', '#280810', '#681414', '#c03010', '#f88018', '#ffe060', '#fffce0'), ...ramp(6, '#100c18', '#382838', '#705058')],
    /** Paint the still parts of Cinder Hollow. */
    build(p, r, f) {
      p.blend(0, 0, W, 104, ['#0a0308', '#280810', '#681414', '#a02810']);
      for (let i = 0; i < 9; i++) rock(p, r, i * 48, 104, 36, 36 + ((i * 29) % 34), ['#1a080e', '#380e14', '#581414', '#c03010']);
      for (let i = 0; i < 30; i++) { const x = r() * W; const w = 5 + r() * 10; const h = 12 + r() * 34; p.poly(i % 2 ? '#0a0408' : '#1c0a10', x - w, 0, x + w, 0, x + r() * 4, h).line('#681414', 1, x - w * 0.6, 0, x, h * 0.9); }
      p.blend(0, 96, W, 14, ['#ffe060', '#f88018', '#c03010']);
      for (let i = 0; i < 40; i++) p.oval(i % 2 ? '#681414' : '#a02810', r() * W, 97 + r() * 11, 4 + r() * 9, 1);
      const shore = [0, 106, 40, 104, 90, 109, 140, 105, 200, 108, 260, 104, 320, 109, W, 105, W, H, 0, H];
      p.poly(p.fade(0, 104, 0, H, ['#40202a', '#20121c', '#08040a']), ...shore);
      p.inside(shore, () => {
        for (let i = 0; i < 90; i++) { const [x, y] = [r() * W, 108 + r() * 46]; const k = (y - 100) / 50; p.poly(['#382838', '#281a28', '#140c16'][i % 3], x, y, x + 9 + k * 12, y - 1, x + 14 + k * 14, y + 2 + k * 2, x + 4, y + 3 + k * 3).line('#705058', 0.7, x, y, x + 8 + k * 11, y - 1); }
        for (let i = 0; i < 11; i++) { let [x, y] = [r() * W, 110 + r() * 34]; const pts = [x, y]; for (let j = 0; j < 5; j++) pts.push(x += 4 + r() * 8, y += (r() - 0.4) * 6); p.line('#c03010', 2.2, ...pts).line('#ffe060', 0.8, ...pts); }
      });
      p.line('#f88018', 1, ...shore.slice(0, 16));
      for (const [x, y, w, h] of [[14, 136, 30, 58], [372, 134, 32, 66], [50, 118, 16, 22]]) rock(p, r, x, y, w, h, ['#08040a', '#1c0e18', '#40202a', '#f88018'], x < 190 ? 1 : -1);
      for (const x of [118, 300]) p.glow('#f86010', x + 7, 96, 70 * f, 0.7);
      p.glow('#f85010', 192, 104, 220 * f, 0.5, 0.35).dusk(200, 90, 270, 0.75, '#060206');
    },
    /** Animate the moving parts of Cinder Hollow. */
    live(p, t) {
      for (const [x, y, w] of [[118, 54, 11], [300, 44, 14]]) {
        const s = Math.floor(t * 10);
        for (let j = y; j < 98; j++) for (let i = 0; i < w; i++) { const k = (j - s + ((i * 5) % 7) * 3 + 600) % 12; p.rect(i === 0 || i === w - 1 ? '#c03010' : k < 2 ? '#fffce0' : k < 6 ? '#ffe060' : '#f88018', x + i, j, 1, 1); }
      }
      glints(p, t * 0.6, 97, 106, ['#fffce0', '#ffe060', '#f88018'], 36); specks(p, t, 40, ['#f88018', '#ffe060', '#c03010'], 0.2, 0, 146);
    },
  },
  {
    id: 'distillery', name: 'The Copper Kettle', light: -1, fire: true, colors: [...WOOD, ...ramp(8, '#200804', '#68240c', '#b85420', '#f09850', '#ffe0a8'), ...STONE, ...NIGHT.slice(2, 10), '#f0a028', '#287048'],
    /** Paint the still parts of The Copper Kettle. */
    build(p, r, f) {
      p.rect('#14141c', 0, 0, W, 104);
      for (let j = 0, y = 0; y < 104; j++, y += 7) for (let x = -(j % 2) * 8; x < W; x += 16) p.rect(['#3c3a48', '#484658', '#302e3c', '#54505c'][Math.floor(r() * 4)], x, y, 15, 6).rect('#6a6878', x, y, 15, 1);
      for (const x of [66, 190, 314]) { p.oval('#20202e', x, 52, 40, 44).rect('#20202e', x - 40, 52, 80, 52).oval('#0e0c14', x, 54, 36, 40).rect('#0e0c14', x - 36, 54, 72, 50); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; p.line('#707084', 1, x + Math.cos(a) * 37, 53 + Math.sin(a) * 41, x + Math.cos(a) * 42, 52 + Math.sin(a) * 46); } }
      p.oval('#1c30a8', 128, 30, 9, 11).rect('#04041c', 127, 18, 2, 24).rect('#04041c', 119, 29, 18, 2).oval('#1c30a8', 252, 30, 9, 11).rect('#04041c', 251, 18, 2, 24).rect('#04041c', 243, 29, 18, 2);
      for (const [x, s] of [[66, 1], [190, 1.12], [314, 0.96]]) {
        p.rect('#302e3c', x - 26 * s, 92, 52 * s, 16).rect('#606078', x - 26 * s, 92, 52 * s, 1).oval('#0a0404', x, 103, 12, 8);
        p.glow('#f08018', x, 104, 26 * f, 1);
        const g = p.c.createRadialGradient(x - 10 * s, 66, 2, x, 74, 32 * s);
        for (const [k, c] of [[0, '#ffe0a8'], [0.25, '#f09850'], [0.6, '#b85420'], [1, '#300c06']]) g.addColorStop(k, c);
        p.oval(g, x, 74, 27 * s, 20 * s).rect('#68240c', x - 27 * s, 74, 54 * s, 1);
        for (let i = -4; i < 5; i++) p.rect('#ffe0a8', x + i * 6 * s, 76, 1, 1);
        p.poly(p.fade(x - 9 * s, 0, x + 9 * s, 0, ['#f09850', '#b85420', '#300c06']), x - 10 * s, 57, x - 4 * s, 34, x + 4 * s, 34, x + 10 * s, 57).oval('#f09850', x, 34, 6 * s, 4 * s);
        p.curve('#68240c', 5, x, 32, x + 6, 10, x + 32 * s, 18).curve('#f09850', 1.5, x, 31, x + 6, 8, x + 32 * s, 16);
        p.line('#68240c', 4, x + 32 * s, 18, x + 34 * s, 96).line('#b85420', 1, x + 31 * s, 18, x + 33 * s, 96);
        p.oval('#e8e0c0', x + 9 * s, 68, 4, 4).line('#200804', 1, x + 9 * s, 68, x + 11 * s, 65);
      }
      planks(p, r, 104, 130, ['#4a2c18', '#5a361e', '#3c2414', '#68401e']);
      for (const x of [66, 190, 314]) p.glow('#f07010', x, 112, 56 * f, 0.7, 0.3);
      for (const [x, y] of [[14, 118], [6, 138], [30, 142], [364, 118], [378, 140], [354, 144]]) barrel(p, x, y, 1.15, x < 190 ? 1 : -1);
      p.rect('#28140c', 236, 100, 34, 3).rect('#28140c', 239, 103, 2, 12).rect('#28140c', 265, 103, 2, 12);
      for (const x of [240, 248, 256, 263]) p.rect('#287048', x, 92, 4, 8).rect('#287048', x + 1, 88, 2, 4).rect('#c0e0a0', x, 93, 1, 4);
      p.dusk(190, 84, 265, 0.8);
    },
    /** Animate the moving parts of The Copper Kettle. */
    live(p, t) {
      for (const x of [66, 190, 314]) for (const d of [-6, 0, 6]) flame(p, x + d, 109, 6, t + d);
      for (let i = 0; i < 15; i++) { const k = (t * 0.3 + i / 15) % 1; const [cx, cy, s] = [[98, 226, 345][i % 3] + Math.sin(i * 2 + k * 4) * 6, 16 - k * 22, 2 + k * 7]; for (let y = -s; y < s; y++) for (let x = -s; x < s; x++) if (x * x + y * y < s * s && (Math.round(cx + x) + Math.round(cy + y) * 2) % (k < 0.4 ? 3 : 5) === 0) p.rect('#a8a8b8', cx + x, cy + y, 1, 1); }
      for (const x of [99, 347]) { const k = (t * 1.2 + x) % 1; p.rect('#ffe0a8', x, 96 + k * 16, 1, 2); }
    },
  },
  {
    id: 'whalebone', name: 'Whalebone Cove', light: 1, colors: [...ramp(10, '#0c2870', '#1c68b8', '#40b0d8', '#a0e8e0', '#f8fff8'), ...ramp(9, '#4a2c28', '#98683c', '#e0b068', '#fff0b0'), ...LEAF.slice(1), ...ramp(6, '#50485c', '#a8a098', '#fffce8'), '#d84830'],
    /** Paint the still parts of Whalebone Cove. */
    build(p, r) {
      p.blend(0, 0, W, 84, ['#1c58b0', '#3898d0', '#88d8e0', '#c8f0e0']);
      for (const [x, y, s] of [[56, 34, 1.1], [214, 20, 1.5], [330, 44, 0.9], [140, 52, 0.6]]) for (let i = 0; i < 26; i++) { const a = (r() - 0.5) * 60 * s; const h = (r() - 0.6) * 14 * s * (1 - Math.abs(a) / (40 * s)); p.oval(h > 0 ? '#90c8e0' : '#f8fff8', x + a, y + h, 7 * s, 4 * s); }
      p.poly(p.fade(0, 50, 0, 84, ['#50988c', '#287070']), 236, 84, 262, 66, 288, 56, 306, 62, 334, 48, 360, 58, W, 54, W, 84);
      for (let i = 0; i < 60; i++) { const x = 250 + r() * 134; p.oval(i % 2 ? '#3c8878' : '#287048', x, 80 - r() * 16, 5, 2.5); }
      p.blend(0, 82, W, 24, ['#1c58b0', '#2088c0', '#70d8d0']);
      p.poly(p.fade(0, 100, 0, H, ['#fff0b0', '#ecc480', '#a87848']), 0, 100, 90, 103, 190, 105, 290, 102, W, 99, W, H, 0, H);
      for (let i = 0; i < 260; i++) { const y = 104 + r() * 46; p.rect(['#fff8d0', '#c89858', '#e0b068'][i % 3], r() * W, y, 2 + (y - 100) * 0.16 * r(), 1); }
      for (let i = 0; i < 9; i++) { const y = 110 + i * 5; p.curve('#c89858', 1, r() * 80, y, 190, y + 5 * (r() - 0.5), 300 + r() * 80, y + 2); }
      for (let i = 0; i < 7; i++) {
        const x = 98 + i * 32; const h = 76 - Math.abs(i - 2.4) * 7;
        p.curve('#50485c', 6.5, x + 1, 107, x - 20, 107 - h, x + 18, 106 - h * 1.1).curve('#d8d0b8', 5, x, 107, x - 21, 107 - h, x + 17, 106 - h * 1.1).curve('#fffce8', 2, x - 1, 106, x - 22, 107 - h, x + 16, 105 - h * 1.1);
      }
      for (let i = 0; i < 11; i++) p.oval('#787080', 92 + i * 20, 109, 9, 4.5).oval('#e0d8c0', 91 + i * 20, 107.5, 8.5, 4).oval('#fffce8', 89 + i * 20, 106, 5, 2);
      p.poly(p.fade(0, 78, 0, 116, ['#fffce8', '#c8c0a8', '#787080']), 312, 114, 314, 92, 328, 80, 350, 79, 372, 94, W, 108, W, 116).oval('#382c38', 334, 96, 6, 5).line('#787080', 1, 346, 108, 383, 110).poly('#787080', 318, 114, 322, 106, 326, 114, 330, 106, 334, 114, 338, 107, 342, 114, 346, 107, 350, 114);
      palm(p, r, 30, 116, 82, 20, ['#4a2c28', '#8a5c38', '#d09858'], ['#0c3828', '#287048', '#70b858']); palm(p, r, 58, 110, 56, -14, ['#4a2c28', '#8a5c38', '#d09858'], ['#0c3828', '#287048', '#70b858']);
      leaves(p, r, 8, 120, 24, 10, ['#0c3828', '#1c5838', '#287048', '#70b858'], 70); leaves(p, r, 366, 146, 30, 11, ['#0c3828', '#1c5838', '#287048', '#70b858'], 90);
      p.line('#98683c', 1, 214, 142, 214, 142).oval('#f8fff8', 250, 137, 3, 1.6).oval('#fffce8', 90, 144, 2.4, 1.6);
    },
    /** Animate the moving parts of Whalebone Cove. */
    live(p, t) {
      glints(p, t, 84, 98, ['#a0e8e0', '#f8fff8', '#40b0d8'], 44);
      const s = Math.round(Math.sin(t * 0.8) * 2);
      for (let x = 0; x < W; x += 3) { const y = 101 + s + Math.round(Math.sin(x * 0.05 + 1) * 1.6); p.rect('#f8fff8', x, y, 3, 1).rect('#a0e8e0', x, y - 1, 3, 1); }
      const cx = Math.round(W + 20 - ((t * 11) % (W + 160)));
      const leg = Math.floor(t * 8) % 2;
      p.rect('#d84830', cx - 6, 142, 13, 3).rect('#a83020', cx - 5, 145, 11, 1);
      for (const i of [-6, -3, 3, 6]) p.rect('#a83020', cx + i, 146, 1, 1 + ((i + leg + 12) % 2));
      for (const [i, up] of [[-6, 0], [0, 2], [6, 0]]) p.rect('#a83020', cx + i, 139 - up, 1, 3 + up).rect('#d84830', cx + i - 2, 136 - up, 5, 3).rect('#ffffff', cx + i - 2, 135 - up, 2, 2).rect('#ffffff', cx + i + 1, 135 - up, 2, 2).rect('#0c2870', cx + i - 2, 136 - up, 1, 1).rect('#0c2870', cx + i + 1, 136 - up, 1, 1);
      p.rect('#d84830', cx - 11, 140 + leg, 3, 2).rect('#d84830', cx + 9, 141 - leg, 3, 2);
      for (let i = 0; i < 3; i++) { const x = (t * 12 + i * 131) % 430 - 20; const y = 34 + i * 9; const f = Math.floor(t * 5 + i) % 2 ? -2 : 1; p.line('#f8fff8', 1, x - 4, y + f, x, y, x + 4, y + f); }
    },
  },
  {
    id: 'beach', name: 'Driftwood Fire', light: 1, fire: true, colors: [...NIGHT, ...AMBER, ...ramp(8, '#100818', '#382850', '#786080', '#d0a088'), ...WOOD.slice(1, 7), '#a8a8c8'],
    /** Paint the still parts of Driftwood Fire. */
    build(p, r, f) {
      p.blend(0, 0, W, 88, ['#02020f', '#080a40', '#1c1878', '#3c40a8']);
      for (let i = 0; i < 900; i++) { const k = r(); const d = (r() + r() + r() - 1.5) * 26; p.rect(['#3c60d0', '#1c30a8', '#1c30a8', '#80a8f0'][Math.floor(r() * 4)], 70 + k * 270 + d * 0.5, 84 - k * 92 + d, 1, 1); }
      stars(p, r, 90, 78);
      p.poly('#04062c', 0, 88, 26, 74, 54, 62, 74, 56, 92, 66, 118, 76, 138, 88).line('#1c30a8', 1, 54, 62, 74, 56, 92, 66).glow('#a02010', 74, 54, 20, 0.5);
      p.blend(0, 86, W, 20, ['#1c30a8', '#0c1468', '#04062c']);
      p.poly(p.fade(0, 100, 0, H, ['#786080', '#483860', '#1c1430']), 0, 102, 80, 104, 170, 101, 280, 104, W, 100, W, H, 0, H);
      for (let i = 0; i < 240; i++) { const y = 105 + r() * 46; p.rect(['#907890', '#382850', '#584870'][i % 3], r() * W, y, 2 + (y - 100) * 0.16 * r(), 1); }
      p.c.save(); p.c.translate(276, 110); p.c.rotate(-0.16);
      p.poly(p.fade(0, -22, 0, 4, ['#8a5428', '#542e18', '#180c0a']), -40, -20, 42, -20, 30, 3, -28, 3).line('#c89050', 1.5, -41, -20, 43, -20);
      for (const y of [-14, -8, -3]) p.line('#180c0a', 1, -36, y, 37, y);
      p.line('#28140c', 3, 2, -20, 2, -70).line('#8a5428', 1, 1, -20, 1, -70).poly(p.fade(0, -66, 0, -24, ['#786080', '#382850']), 5, -66, 5, -26, 34, -28, 22, -44).line('#28140c', 2, -6, -28, 36, -26); p.c.restore();
      for (const [x, y, h, l] of [[30, 124, 96, 24], [360, 126, 104, -30], [338, 114, 64, 12]]) palm(p, r, x, y, h, l, ['#04041c', '#14184c', '#a85010'], ['#02020f', '#080e40', '#14249a']);
      leaves(p, r, 12, 130, 26, 9, ['#02020f', '#080e40', '#14249a'], 60); leaves(p, r, 374, 136, 26, 10, ['#02020f', '#080e40', '#14249a'], 70);
      for (let i = 0; i < 9; i++) p.oval(i % 2 ? '#382850' : '#584870', 192 + Math.cos(i * 0.7) * 17, 113 + Math.sin(i * 0.7) * 4, 3.4, 2);
      p.line('#28140c', 4, 180, 113, 204, 107).line('#542e18', 3, 181, 107, 204, 113).line('#8a5428', 5, 120, 114, 150, 111).oval('#c89050', 120, 114, 2, 2.6);
      p.line('#a85010', 2, 92, 133, 106, 139).line('#a85010', 2, 106, 133, 92, 139);
      p.glow('#f08018', 192, 108, 150 * f, 0.75, 0.42).glow('#f0a028', 192, 104, 46 * f, 0.6).dusk(192, 88, 270, 0.8);
    },
    /** Animate the moving parts of Driftwood Fire. */
    live(p, t) {
      glints(p, t, 88, 100, ['#3c60d0', '#1c30a8'], 30); twinkle(p, t, [[100, 12], [220, 8], [300, 22], [40, 30]]);
      for (const [x, s] of [[185, 9], [199, 9], [192, 14]]) flame(p, x, 111, s, t);
      specks(p, t, 14, ['#f0a028', '#fff0a0', '#a85010'], 0.3, 40, 104, 174, 210);
    },
  },
  {
    id: 'loft', name: 'The School of Hard Words', light: -1, fire: true, colors: [...WOOD, ...AMBER, ...STONE, ...NIGHT.slice(1, 11), '#a82020', '#601018', '#284838', '#48705c', '#e8e0c8', '#b0a080'],
    /** Paint the still parts of The School of Hard Words. */
    build(p, r, f) {
      for (let i = 0; i < 25; i++) { const x = i * 16; p.rect(['#50321c', '#5a3a22', '#482c18'][Math.floor(r() * 3)], x, 0, 16, 104).rect('#1c0f0a', x, 0, 1, 104); for (let j = 0; j < 7; j++) { const y = r() * 100; p.line(r() < 0.5 ? '#6e4a2c' : '#38200f', 1, x + 3 + r() * 10, y, x + 3 + r() * 10, y + 8 + r() * 14); } }
      p.poly('#120a08', 0, 0, W, 0, W, 12, 192, 2, 0, 12);
      for (const [a, b] of [[0, 34], [W, 34]]) p.line('#28140c', 9, 192, -4, a, b).line('#8a5428', 1, 192, 0, a, b + 4);
      p.rect('#28140c', 0, 26, W, 7).rect('#8a5428', 0, 26, W, 1).rect('#120a08', 0, 33, W, 2);
      for (const x of [88, 292]) p.rect('#28140c', x, 26, 8, 78).rect('#8a5428', x, 28, 1, 76);
      p.rect('#1c0f0a', 168, 40, 50, 42).blend(171, 43, 44, 36, ['#04062c', '#1c30a8', '#3c60d0']); moon(p, 204, 52, 5);
      for (let i = 0; i < 9; i++) p.rect('#80a8f0', 173 + r() * 24, 45 + r() * 20, 1, 1);
      p.poly('#04062c', 171, 79, 171, 72, 184, 66, 194, 73, 204, 69, 215, 74, 215, 79).rect('#28140c', 192, 43, 2, 36).rect('#28140c', 171, 60, 44, 2).rect('#8a5428', 165, 82, 56, 3);
      p.rect('#8a5428', 104, 42, 54, 40).rect('#284838', 107, 45, 48, 34);
      for (const [x, s] of [[120, 1], [142, -1]]) p.line('#e8e0c8', 1, x, 57, x, 66).line('#e8e0c8', 1, x, 66, x - 4, 73).line('#e8e0c8', 1, x, 66, x + 4, 73).line('#e8e0c8', 1, x, 60, x + s * 9, 59).oval('#e8e0c8', x, 54, 2.4).oval('#284838', x, 54, 1.2);
      p.line('#b0a080', 1, 112, 76, 150, 76).line('#b0a080', 1, 127, 49, 135, 49).line('#b0a080', 1, 131, 47, 131, 52).rect('#e8e0c8', 146, 82, 5, 2);
      p.rect('#28140c', 236, 46, 48, 4).rect('#8a5428', 236, 46, 48, 1).rect('#28140c', 236, 86, 48, 5).rect('#8a5428', 236, 86, 48, 1);
      for (let i = 0; i < 6; i++) { const x = 241 + i * 8; p.line(i % 2 ? '#a8a8b8' : '#8888a0', 1.5, x, 56, x + (i === 3 ? 4 : 0), 86).line('#f0a028', 1.5, x - 2.5, 55, x + 2.5, 55).line('#542e18', 1.5, x, 54, x, 49); }
      for (const [x, y] of [[36, 108], [342, 110]]) {
        p.line('#28140c', 4, x, y, x, y - 46).line('#8a5428', 1, x - 1, y, x - 1, y - 46).poly('#28140c', x - 11, y + 2, x + 11, y + 2, x + 6, y - 3, x - 6, y - 3).line('#542e18', 3, x - 17, y - 32, x + 17, y - 34);
        p.poly(p.fade(x - 9, 0, x + 9, 0, ['#c8a050', '#a07830', '#5a3c18']), x - 8, y - 36, x + 8, y - 36, x + 9, y - 16, x, y - 12, x - 9, y - 16).oval('#c8a050', x, y - 43, 6, 7).line('#6a4820', 1, x - 7, y - 24, x + 8, y - 24);
        for (let i = 0; i < 22; i++) { const [a, b] = [x - 8 + r() * 16, y - 36 + r() * 22]; p.line(r() < 0.5 ? '#f0c060' : '#6a4820', 0.8, a, b, a + r() * 3 - 1, b + 3); }
        p.line('#a82020', 1.5, x - 4, y - 32, x + 4, y - 25).line('#a82020', 1.5, x + 4, y - 32, x - 4, y - 25).rect('#180c0a', x - 3, y - 45, 2, 2).rect('#180c0a', x + 2, y - 45, 2, 2).line('#180c0a', 1, x - 3, y - 39, x + 3, y - 40);
      }
      p.poly('#601018', 335, 64, 333, 60, 342, 56, 351, 60, 349, 64).line('#a82020', 1, 334, 61, 350, 61);
      planks(p, r, 104, 192, ['#4a2c18', '#543420', '#402614', '#5c3c24']);
      p.poly('#28140c', 92, 113, 292, 113, 326, 144, 58, 144).poly('#601018', 94, 114, 290, 114, 322, 142, 62, 142).line('#f0a028', 1, 102, 117, 282, 117, 308, 139, 76, 139, 102, 117);
      for (const x of [155, 192, 229]) p.line('#f0a028', 1, x, 117, 192 + (x - 192) * 1.28, 139);
      p.line('#28140c', 2, 62, 33, 62, 44).poly(p.fade(54, 0, 71, 0, ['#8a5428', '#68401e', '#28140c']), 55, 46, 69, 46, 71, 78, 66, 84, 58, 84, 53, 78).line('#a8a8b8', 1, 55, 50, 69, 50).line('#180c0a', 1, 54, 66, 70, 66);
      lantern(p, 130, 24, 74, f, 0.7); lantern(p, 256, 24, 74, f, 0.7);
      p.glow('#f0a028', 192, 124, 170 * f, 0.4, 0.3).glow('#3c60d0', 192, 74, 60, 0.3).dusk(192, 86, 270, 0.85);
      barrel(p, 8, 138, 1.25, 1); barrel(p, 376, 142, 1.3, -1);
      for (const [x, a] of [[2, -0.3], [8, 0.1], [13, 0.35]]) p.line('#a8a8b8', 1, 8 + (x - 8) * 0.5, 110, x + a * 20, 92).rect('#f0a028', x + a * 20 - 1, 91, 3, 2);
    },
    /** Animate the moving parts of The School of Hard Words. */
    live(p, t) { specks(p, t, 8, ['#a85010', '#8a5428'], 0.03, 40, 110, 110, 280); },
  },
];

const cache = new Map();

/** Paint a stage once and reduce it to its palette. */
function bake(s, f) {
  const key = `${s.id}:${f}`;
  if (!cache.has(key)) {
    const c = canvas(W, H);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    s.build(new Pen(ctx), seeded(s.id.length * 991 + s.id.charCodeAt(0)), f);
    reduce(ctx, W, H, s.colors, 22);
    cache.set(key, c);
  }
  return cache.get(key);
}

/** Paint a stage. Firelit rooms flicker unless `still` is set. */
export function drawScene(ctx, id, t, still = false) {
  const s = SCENES.find((x) => x.id === id);
  const dim = s.fire && !still && Math.floor(t * 7) % 5 === 0;
  ctx.drawImage(bake(s, dim ? 0.92 : 1), 0, 0);
  s.live(new Pen(ctx), t, still);
  return s;
}
