import { Pen, canvas, mix, seeded } from './px.js';

const W = 520;
const H = 270;

/** Scatter stars. */
function stars(p, r, n, h) {
  for (let i = 0; i < n; i++) p.rect(r() < 0.2 ? '#fff6d8' : '#8f9fd8', r() * W, r() * h, r() < 0.07 ? 2 : 1, 1);
}

/** Draw a cratered moon with a halo. */
function moon(p, x, y, r, col = '#fdf3cf') {
  p.glow(col, x, y, r * 4, 0.5).oval(col, x, y, r);
  const d = mix(col, '#8a86a8', 0.35);
  p.oval(d, x - r * 0.3, y - r * 0.2, r * 0.22).oval(d, x + r * 0.35, y + r * 0.25, r * 0.28).oval(d, x + r * 0.1, y - r * 0.55, r * 0.13);
}

/** Lay floorboards in perspective. */
function boards(p, y, cols, gap = '#1c0f1c') {
  p.blend(0, y, W, H - y, cols);
  for (let i = 0, yy = y; yy < H; i++) {
    p.rect(gap, 0, yy, W, 1);
    const h = 7 + i * 3;
    for (let x = (i * 67) % 90; x < W; x += 92 + i * 8) p.rect(gap, x, yy, 1, h);
    yy += h;
  }
}

/** Draw a palm tree. */
function palm(p, x, y, h, lean, trunk, leaf) {
  p.curve(trunk, 6, x, y, x + lean * 0.2, y - h * 0.6, x + lean, y - h);
  for (let i = 0; i < 8; i++) p.line(mix(trunk, '#000000', 0.3), 1, x + lean * (i / 8) ** 1.6 - 3, y - (h * i) / 8, x + lean * (i / 8) ** 1.6 + 3, y - (h * i) / 8);
  for (const [dx, dy] of [[-34, 8], [-30, -10], [-12, -20], [14, -20], [32, -9], [35, 9], [-18, 20], [18, 21]]) {
    p.curve(leaf, 5, x + lean, y - h, x + lean + dx * 0.6, y - h + dy * 0.4 - 9, x + lean + dx, y - h + dy);
    p.curve(mix(leaf, '#ffffff', 0.18), 1, x + lean, y - h - 1, x + lean + dx * 0.6, y - h + dy * 0.4 - 11, x + lean + dx, y - h + dy - 2);
  }
}

/** Draw a moored ship with furled sails. */
function ship(p, x, y, s, hull, mast) {
  p.poly(hull, x - 60 * s, y - 20 * s, x - 44 * s, y - 16 * s, x + 40 * s, y - 16 * s, x + 66 * s, y - 28 * s, x + 48 * s, y + 8 * s, x - 48 * s, y + 8 * s);
  p.line(mix(hull, '#ffffff', 0.2), 1, x - 58 * s, y - 18 * s, x + 62 * s, y - 25 * s);
  for (const m of [-30, 4, 34]) {
    p.line(mast, 2, x + m * s, y - 14 * s, x + m * s, y - 108 * s);
    for (const k of [42, 70, 94]) p.line(mast, 3, x + (m - 17) * s, y - k * s, x + (m + 17) * s, y - k * s);
    p.line(mast, 1, x + m * s, y - 108 * s, x + (m - 26) * s, y - 14 * s).line(mast, 1, x + m * s, y - 108 * s, x + (m + 26) * s, y - 14 * s);
  }
  for (let i = -3; i < 4; i++) p.rect('#ffc45e', x + i * 12 * s, y - 8 * s, 3, 3);
}

/** Draw a leaning house front with lit windows. */
function house(p, r, x, y, w, h, wall, roof) {
  const k = (r() - 0.5) * 10;
  p.poly(wall, x, y, x + k, y - h, x + w + k, y - h, x + w, y);
  p.poly(roof, x + k - 6, y - h + 2, x + w / 2 + k * 1.5, y - h - 26 - r() * 14, x + w + k + 6, y - h + 2);
  p.line(mix(wall, '#000000', 0.45), 2, x + k * 0.5, y - h * 0.52, x + w + k * 0.5, y - h * 0.52);
  for (let i = 0; i < 4; i++) {
    const wx = x + w * (i % 2 ? 0.62 : 0.18) + k * (i < 2 ? 0.7 : 0.3);
    const wy = y - h * (i < 2 ? 0.85 : 0.4);
    const on = r() < 0.7;
    p.rect('#1a1026', wx - 1, wy - 1, 13, 17).rect(on ? '#ffc860' : '#2c2a4e', wx, wy, 11, 15).rect('#1a1026', wx + 5, wy, 1, 15).rect('#1a1026', wx, wy + 7, 11, 1);
    if (on) p.glow('#ff9a3c', wx + 5, wy + 7, 20, 0.3);
  }
}

/** Draw an animated flame. */
function flame(p, x, y, s, t) {
  const f = Math.sin(t * 11 + x) * s * 0.18;
  p.oval('#ff7a1e', x, y - s * 0.5, s * 0.42, s * 0.75).poly('#ff7a1e', x - s * 0.4, y - s * 0.7, x + f, y - s * 1.8, x + s * 0.4, y - s * 0.7);
  p.oval('#ffd34a', x, y - s * 0.35, s * 0.25, s * 0.5).poly('#ffd34a', x - s * 0.2, y - s * 0.6, x + f * 0.7, y - s * 1.2, x + s * 0.2, y - s * 0.6);
  p.glow('#ff9a3c', x, y - s * 0.6, s * 7 * (1 + Math.sin(t * 7 + x) * 0.06), 0.35);
}

/** Draw moving glints on water. */
function glints(p, t, y1, y2, col, n = 46, cx = null) {
  for (let i = 0; i < n; i++) {
    const y = y1 + ((i * 37) % (y2 - y1));
    const spread = cx === null ? W : 20 + (y - y1) * 1.1;
    const x = (cx ?? W / 2) + (((i * 71) % 100) / 100 - 0.5) * spread + Math.sin(t * 1.3 + i) * 5;
    if (Math.sin(t * 2.2 + i * 1.9) > -0.1) p.rect(col, x, y, 3 + (i % 5) * 2, 1);
  }
}

/** Drift specks upwards, for embers and fireflies. */
function specks(p, t, n, col, speed, y1, y2) {
  for (let i = 0; i < n; i++) {
    const k = (t * speed * (0.5 + (i % 5) / 5) + i * 0.137) % 1;
    const x = ((i * 97) % W) + Math.sin(t + i * 2) * 14;
    const y = y2 - (y2 - y1) * k;
    p.rect(col, x, y, 1 + (i % 3 === 0), 1 + (i % 3 === 0));
    if (i % 4 === 0) p.glow(col, x, y, 7, 0.4);
  }
}

/** Draw a barrel. */
function barrel(p, x, y, s = 1) {
  p.oval('#5a321e', x, y - 14 * s, 12 * s, 15 * s).rect('#7a4628', x - 8 * s, y - 28 * s, 11 * s, 28 * s).rect('#96602f', x - 5 * s, y - 28 * s, 3 * s, 28 * s);
  p.rect('#2c2633', x - 11 * s, y - 23 * s, 22 * s, 2).rect('#2c2633', x - 11 * s, y - 8 * s, 22 * s, 2);
}

/** The stages. `build` paints once; `live` paints every frame on top. */
export const SCENES = [
  {
    id: 'tavern', name: 'The Soggy Biscuit', light: { x: 1, color: '#ffc069', ambient: '#ffdcae' },
    build(p, r) {
      p.blend(0, 0, W, 172, ['#2a1526', '#4b2730', '#6a3b32']);
      for (let x = 0; x < W; x += 26) p.rect('#2a1526', x, 20, 1, 150);
      p.rect('#22101e', 0, 18, W, 9).rect('#7a4a34', 0, 18, W, 2);
      for (const x of [60, 250, 440]) p.poly('#331a26', x, 0, x + 13, 0, x + 13, 172, x, 172).rect('#7a4a34', x, 0, 2, 172);
      p.rect('#1a0e1c', 92, 46, 70, 62).blend(96, 50, 62, 54, ['#101b46', '#284a86', '#3f78a8']);
      moon(p, 138, 64, 8); p.rect('#1b3f6e', 96, 86, 62, 18);
      p.rect('#8a5434', 92, 104, 70, 5).rect('#1a0e1c', 126, 50, 2, 54).rect('#1a0e1c', 96, 76, 62, 2);
      for (const y of [56, 82]) {
        p.rect('#8a5434', 276, y + 20, 150, 3);
        for (let x = 280; x < 420; x += 9) {
          const h = 9 + Math.floor(r() * 9);
          const c = ['#4fae7a', '#c8584a', '#d9a441', '#5b86c8', '#9a62b8'][Math.floor(r() * 5)];
          p.rect(c, x, y + 20 - h, 6, h).rect(c, x + 2, y + 16 - h, 2, 4).rect('#ffffff', x + 1, y + 22 - h, 1, h - 5);
        }
      }
      p.rect('#5a3024', 262, 128, 180, 44).rect('#a06a3e', 256, 124, 192, 6);
      for (let x = 268; x < 440; x += 28) p.rect('#45231e', x, 134, 22, 34);
      for (const x of [286, 396, 424]) p.rect('#e8d6a0', x, 114, 7, 10).rect('#fff8e0', x - 1, 112, 9, 3);
      const folk = [[330, 120, '#3a1c30'], [366, 122, '#2e1a34'], [30, 152, '#2a1630'], [196, 154, '#321a30'], [224, 156, '#2a1630'], [490, 152, '#2a1630']];
      for (const [x, y, c] of folk) {
        p.oval(c, x, y, 13, 18).oval(c, x, y - 21, 8, 9).rect('#ffb050', x + 5, y - 24, 1, 6);
        if (x % 4 === 2) p.poly(c, x - 14, y - 25, x, y - 36, x + 14, y - 25);
      }
      boards(p, 168, ['#6a3c2c', '#4c2826', '#2c1620']);
      barrel(p, 20, 190, 1.2); barrel(p, 500, 188, 1.2); barrel(p, 476, 192);
      p.rect('#5a3a20', 232, 0, 2, 32).oval('#3a2420', 233, 38, 50, 6).oval('#8a5a34', 233, 36, 50, 5).oval('#3a2420', 233, 36, 42, 3);
    },
    live(p, t) {
      for (const x of [188, 210, 233, 256, 278]) p.rect('#f5ead0', x - 1, 27, 3, 7) && flame(p, x, 27, 4, t);
      p.glow('#ffab4a', 233, 50, 190, 0.2);
    },
  },
  {
    id: 'harbour', name: 'Lantern Quay', light: { x: -1, color: '#bcd4ff', ambient: '#b8c4ff' },
    build(p, r) {
      p.blend(0, 0, W, 130, ['#0a0d33', '#1a2763', '#34508f', '#5a7fae']); stars(p, r, 120, 90); moon(p, 128, 42, 17);
      p.poly('#141c48', 190, 130, 260, 88, 330, 64, 410, 50, 470, 62, W, 48, W, 130);
      for (let i = 0; i < 34; i++) {
        const x = 250 + r() * 262;
        const y = 126 - r() * (x - 220) * 0.2;
        p.rect('#0e1438', x, y - 11, 15, 13).poly('#232c66', x - 2, y - 11, x + 7, y - 19, x + 17, y - 11).rect('#ffc75e', x + 4, y - 7, 3, 4);
      }
      p.blend(0, 126, W, 50, ['#34508f', '#1c2f6b', '#101b48']);
      ship(p, 62, 140, 0.95, '#1a1538', '#120e2a');
      ship(p, 306, 138, 0.5, '#17173e', '#120f30');
      boards(p, 170, ['#5b4a5e', '#3b2f4c', '#201a36'], '#15102a');
      for (const x of [14, 176, 352, 506]) p.rect('#2a2040', x - 6, 150, 12, 34).rect('#6a5a78', x - 6, 150, 3, 34).oval('#8a7a94', x, 150, 6, 2);
      for (const [a, b] of [[14, 176], [176, 352], [352, 506]]) p.curve('#a89478', 2, a, 158, (a + b) / 2, 178, b, 158);
      for (const x of [226, 448]) p.rect('#1a1430', x, 70, 4, 104).rect('#1a1430', x, 70, 16, 3).rect('#1a1430', x + 10, 73, 10, 14).rect('#ffd774', x + 12, 76, 6, 9);
    },
    live(p, t) {
      glints(p, t, 130, 168, '#6f95c8', 40); glints(p, t, 128, 168, '#fdf3cf', 26, 128);
      for (const x of [241, 463]) p.glow('#ffb347', x, 80, 50 + Math.sin(t * 5 + x) * 2, 0.6);
    },
  },
  {
    id: 'bridge', name: "Widow's Drop", light: { x: 1, color: '#ffcf87', ambient: '#ffd8c4' },
    build(p, r) {
      p.blend(0, 0, W, 210, ['#3b1e5e', '#a03a6c', '#f0755a', '#ffc070']).oval('#fff0b8', 330, 104, 22).glow('#ffe09a', 330, 104, 120, 0.5);
      p.poly('#8a3b6e', 0, 130, 90, 78, 150, 112, 230, 84, 300, 128, 420, 76, W, 118, W, 220, 0, 220);
      p.poly('#4c2458', 0, 40, 60, 56, 92, 104, 116, 220, 0, 220).poly('#4c2458', W, 30, 452, 50, 424, 110, 398, 220, W, 220);
      for (let i = 0; i < 60; i++) {
        const side = r() < 0.5;
        const y = 50 + r() * 130;
        const x = side ? r() * (60 + y * 0.25) : W - r() * (70 + y * 0.25);
        p.oval(mix('#1f4a4a', '#4f8a4a', r()), x, y, 8 + r() * 12, 4 + r() * 6);
      }
      p.blend(0, 206, W, 64, ['#5a2c62', '#2c1846', '#180e30']);
      for (const y of [140, 158]) p.curve('#d8a86a', 3, 0, y - 16, W / 2, y + 22, W, y - 16);
      for (let x = 10; x < W; x += 24) {
        const s = 22 * (1 - ((x - W / 2) / (W / 2)) ** 2) * 0.5;
        p.line('#a87a4c', 2, x, 126 + s, x, 180);
      }
      for (let x = 0; x < W; x += 15) p.rect(r() < 0.5 ? '#9a6a42' : '#86583a', x, 178, 13, 30).rect('#d8a468', x, 178, 13, 2).rect('#4a2a2c', x, 204, 13, 4);
      palm(p, 20, 130, 90, 26, '#3a1c38', '#1f4a3e'); palm(p, 506, 120, 84, -24, '#3a1c38', '#1f4a3e');
    },
    live(p, t) {
      for (const [x, w] of [[106, 16], [414, 12]]) {
        p.rect('#ffd9d0', x, 84, w, 96);
        for (let i = 0; i < 16; i++) p.rect(i % 2 ? '#e88f98' : '#ffffff', x + ((i * 7) % w), 84 + ((t * 80 + i * 23) % 92), 2, 9);
        p.glow('#ffc8b8', x + w / 2, 176, 30, 0.45);
      }
      for (let i = 0; i < 5; i++) {
        const x = (t * 14 + i * 27) % 560 - 20;
        const f = Math.sin(t * 7 + i) * 3;
        p.line('#2a1440', 1, x - 5, 44 + i * 7 - f, x, 46 + i * 7, x + 5, 44 + i * 7 - f);
      }
    },
  },
  {
    id: 'storm', name: 'Deck of the Ill Omen', light: { x: -1, color: '#a8d8ff', ambient: '#a4b4d8' },
    build(p, r) {
      p.blend(0, 0, W, 180, ['#0c1020', '#1c2a42', '#33495c', '#4f6a74']);
      for (let i = 0; i < 46; i++) p.oval(mix('#141c30', '#3c4e62', r()), r() * W, r() * 64, 30 + r() * 40, 8 + r() * 12);
      boards(p, 170, ['#5c4a44', '#3d3238', '#1f1b2a']);
      p.rect('#2b2029', 0, 142, W, 6).rect('#806658', 0, 142, W, 2);
      for (let x = 6; x < W; x += 20) p.rect('#4a3838', x, 148, 6, 24).oval('#5c4844', x + 3, 158, 5, 6);
      p.rect('#33262e', 250, 0, 18, 176).rect('#6a5248', 251, 0, 4, 176).rect('#2b2029', 160, 32, 200, 7);
      p.poly('#8a8f90', 168, 38, 350, 38, 338, 70, 300, 92, 262, 80, 210, 96, 180, 72).poly('#6c7478', 262, 38, 350, 38, 338, 70, 300, 92, 268, 80);
      for (let i = 0; i < 7; i++) p.line('#241b26', 1, 258, 20, i * 26, 148).line('#241b26', 1, 260, 20, W - i * 26, 148);
      p.c.strokeStyle = '#8a5a38'; p.c.lineWidth = 5; p.c.beginPath(); p.c.arc(448, 142, 26, 0, 7); p.c.stroke();
      for (let i = 0; i < 8; i++) p.line('#a87448', 3, 448, 142, 448 + Math.cos(i * 0.785) * 36, 142 + Math.sin(i * 0.785) * 36);
      p.oval('#d8a04a', 448, 142, 5).rect('#3a2a2c', 440, 164, 16, 14); barrel(p, 70, 186, 1.1);
    },
    live(p, t) {
      for (let k = 0; k < 2; k++) {
        const pts = [0, 142];
        for (let x = 0; x <= W; x += 10) pts.push(x, 122 + k * 12 + Math.sin(x * 0.03 + t * (1.4 + k)) * 9);
        p.c.globalAlpha = 0.9; p.poly(k ? '#1f4150' : '#2c5664', ...pts, W, 142); p.c.globalAlpha = 1;
      }
      const z = t % 7.3;
      if (z < 0.34) {
        p.c.fillStyle = `rgba(210,232,255,${0.4 - z})`; p.c.fillRect(0, 0, W, H);
        if (z < 0.18) p.line('#ffffff', 2, 392, 0, 376, 30, 394, 48, 370, 84, 384, 92, 366, 128);
      }
      p.c.globalAlpha = 0.5;
      for (let i = 0; i < 130; i++) {
        const y = (t * 460 + i * 61) % 290;
        const x = ((i * 47 - y * 0.3) % W + W) % W;
        p.line('#a8c8dc', 1, x, y, x - 3, y + 9);
      }
      p.c.globalAlpha = 1;
    },
  },
  {
    id: 'lighthouse', name: 'Last Light', light: { x: -1, color: '#9dffce', ambient: '#a8c8d4' },
    build(p, r) {
      p.blend(0, 0, W, 180, ['#050a1e', '#0c2038', '#17424e', '#2c6a64']); stars(p, r, 150, 120);
      p.blend(0, 138, W, 40, ['#1d5258', '#0f2e42', '#081a30']);
      p.poly('#0b1426', 300, 178, 330, 128, 376, 116, 436, 108, W, 116, W, 178).poly('#16283a', 330, 128, 376, 116, 436, 108, W, 116, W, 122, 430, 116, 340, 134);
      p.poly('#c8cfc0', 392, 118, 398, 42, 426, 42, 433, 118).poly('#8a9a9a', 412, 42, 426, 42, 433, 118, 414, 118);
      for (const y of [56, 84]) p.poly('#a83c44', 397 - (y - 42) * 0.07, y, 427 + (y - 42) * 0.07, y, 428 + (y - 30) * 0.08, y + 13, 396 - (y - 30) * 0.08, y + 13);
      p.rect('#1c2430', 392, 38, 40, 5).rect('#e8ffd0', 400, 24, 24, 14).rect('#1c2430', 411, 24, 2, 14).poly('#1c2430', 396, 24, 412, 10, 428, 24).rect('#101824', 408, 104, 9, 15);
      p.blend(0, 168, W, 102, ['#2c4a44', '#1a2f38', '#0c1628']).poly('#1e3a3c', 0, 168, 0, 148, 60, 158, 130, 168);
      for (let i = 0; i < 130; i++) { const x = r() * W; const y = 168 + r() * 90; p.line(r() < 0.5 ? '#4a7a62' : '#21443f', 1, x, y, x + r() * 4 - 2, y - 5 - r() * 4); }
      for (const [x, h] of [[40, 30], [84, 24], [486, 28]]) p.rect('#4f6468', x, 174 - h, 19, h).oval('#4f6468', x + 9.5, 174 - h, 9.5, 8).rect('#2c3e46', x + 13, 176 - h, 5, h - 2).rect('#2c3e46', x + 4, 180 - h, 8, 1).rect('#2c3e46', x + 4, 184 - h, 6, 1);
      p.line('#0d1626', 5, 148, 176, 152, 120, 140, 88).line('#0d1626', 3, 152, 126, 178, 98, 196, 96).line('#0d1626', 3, 150, 110, 122, 92, 108, 98).line('#0d1626', 2, 140, 88, 130, 66).line('#0d1626', 2, 178, 98, 184, 78);
    },
    live(p, t) {
      const a = Math.sin(t * 0.55) * 1.5 + Math.PI;
      const g = p.c.createLinearGradient(412, 31, 412 + Math.cos(a) * 420, 31 + Math.sin(a) * 200);
      g.addColorStop(0, 'rgba(220,255,210,.6)'); g.addColorStop(1, 'rgba(220,255,210,0)');
      p.c.globalCompositeOperation = 'lighter';
      p.poly(g, 412, 31, 412 + Math.cos(a - 0.1) * 460, 31 + Math.sin(a - 0.1) * 300, 412 + Math.cos(a + 0.1) * 460, 31 + Math.sin(a + 0.1) * 300);
      p.c.globalCompositeOperation = 'source-over';
      p.glow('#d8ffc8', 412, 31, 46, 0.8); glints(p, t, 142, 164, '#5aa89a', 30); specks(p, t, 14, '#9dffce', 0.09, 90, 190);
    },
  },
  {
    id: 'graveyard', name: 'Graveyard of Ships', light: { x: 1, color: '#d8f5a8', ambient: '#bcd4b8' },
    build(p, r) {
      p.blend(0, 0, W, 180, ['#16242e', '#33504e', '#6a8a68', '#b4c088']); p.oval('#e8f0b8', 372, 76, 20).glow('#dcf0a8', 372, 76, 100, 0.5);
      for (const [x, s, c] of [[90, 0.6, '#48685c'], [250, 0.5, '#54745f'], [450, 0.65, '#48685c']]) { p.c.save(); p.c.translate(x, 150); p.c.rotate(x === 250 ? -0.3 : 0.22); ship(p, 0, 0, s, c, c); p.c.restore(); }
      p.poly('#22383a', -10, 178, 6, 84, 50, 102, 120, 128, 168, 178).poly('#365450', 6, 84, 50, 102, 120, 128, 126, 134, 48, 110, 8, 92);
      for (let i = 0; i < 6; i++) p.line('#15282c', 2, 2 - i, 104 + i * 13, 70 + i * 16, 124 + i * 10);
      for (const [x, y] of [[32, 118], [62, 128], [94, 140]]) p.rect('#0c1a20', x, y, 11, 9);
      p.line('#1b2e32', 6, 48, 112, 92, 12).line('#1b2e32', 4, 58, 54, 116, 64).poly('#8a9a7c', 66, 58, 112, 66, 102, 96, 92, 84, 82, 100, 74, 80);
      for (let i = 0; i < 7; i++) p.curve('#2a4240', 5, 356 + i * 25, 180, 334 + i * 26, 130, 372 + i * 22, 96 + i * 6);
      p.line('#2a4240', 8, 340, 176, W, 176);
      p.blend(0, 168, W, 102, ['#8a8a62', '#56644e', '#24343a']);
      for (let i = 0; i < 70; i++) p.oval(r() < 0.5 ? '#a8a67a' : '#45543f', r() * W, 174 + r() * 90, 2 + r() * 7, 1 + r() * 2);
      p.line('#4a3a30', 4, 214, 188, 232, 158).line('#4a3a30', 4, 218, 160, 244, 170).oval('#4a3a30', 234, 155, 4);
      p.poly('#3c3030', 446, 190, 452, 168, 486, 168, 492, 190).rect('#c89a48', 452, 176, 36, 3);
    },
    live(p, t) {
      p.c.globalAlpha = 0.13;
      for (let i = 0; i < 9; i++) p.oval('#e8f4c8', ((t * (6 + i) + i * 83) % 700) - 90, 130 + (i % 4) * 16, 84, 9);
      p.c.globalAlpha = 1;
      const x = 300 + Math.sin(t * 0.5) * 30;
      p.line('#1b2e32', 2, x - 8, 50 - Math.sin(t * 6) * 4, x, 53, x + 8, 50 - Math.sin(t * 6) * 4);
    },
  },
  {
    id: 'market', name: 'Crooked Market', light: { x: 1, color: '#ffbe70', ambient: '#d8c0f0' },
    build(p, r) {
      p.blend(0, 0, W, 172, ['#120c38', '#35215e', '#6a3a78']); stars(p, r, 90, 70); moon(p, 262, 34, 12);
      for (let i = 0; i < 7; i++) house(p, r, 130 + i * 40, 150, 38, 50 + r() * 24, '#3a2760', '#241746');
      for (const [x, w, h, a, b] of [[-20, 84, 128, '#5a3a5c', '#2e1a3e'], [66, 66, 104, '#6a4250', '#341c3a'], [400, 62, 108, '#5c3c62', '#2e1a3e'], [462, 74, 134, '#6e4654', '#341c3a']]) house(p, r, x, 170, w, h, a, b);
      for (const [x, c] of [[146, '#d8504a'], [318, '#3f9a8a']]) {
        p.rect('#3a2230', x, 116, 3, 56).rect('#3a2230', x + 61, 116, 3, 56).rect('#7a4a34', x - 2, 148, 68, 24).rect('#a86e44', x - 4, 145, 72, 5);
        for (let i = 0; i < 8; i++) p.poly(i % 2 ? '#f5e6c4' : c, x + i * 8, 104, x + 8 + i * 8, 104, x + 6 + i * 9, 122, x - 4 + i * 9, 122).oval(i % 2 ? '#f5e6c4' : c, x + 1 + i * 9, 122, 4.5, 3);
        for (let i = 0; i < 10; i++) p.oval(['#ff9a3c', '#d84a5a', '#a8d04a', '#ffd75a'][i % 4], x + 4 + i * 6, 142 - (i % 2) * 3, 4);
      }
      p.blend(0, 168, W, 102, ['#6a5068', '#463452', '#221a38']);
      for (let j = 0, y = 170; y < H; j++) { const h = 6 + j * 2; for (let x = (j % 2) * -12; x < W; x += 24 + j * 2) p.oval(mix('#54405e', '#8a6c80', r()), x + 12, y + h / 2, 10 + j, h / 2 - 1); y += h; }
    },
    live(p, t) {
      const c = ['#ff8a4a', '#ffd35a', '#7af0c0', '#ff7ab0'];
      for (const [a, b, y] of [[40, 262, 62], [262, 470, 58]]) {
        p.curve('#1c1030', 1, a, y, (a + b) / 2, y + 46, b, y);
        for (let i = 1; i < 8; i++) {
          const k = i / 8;
          const x = a + (b - a) * k + Math.sin(t + i) * 1.5;
          const yy = y + 92 * k * (1 - k) + 4;
          p.oval(c[i % 4], x, yy, 4, 5).glow(c[i % 4], x, yy, 26, 0.45);
        }
      }
    },
  },
  {
    id: 'ballroom', name: "The Governor's Ballroom", light: { x: 1, color: '#fff0b8', ambient: '#ffe8e8' },
    build(p, r) {
      p.blend(0, 0, W, 172, ['#4a1c3c', '#7e2e4c', '#a04858']);
      for (let x = 12; x < W; x += 24) for (let y = 30; y < 150; y += 24) p.poly('#8e3a52', x, y - 5, x + 4, y, x, y + 5, x - 4, y);
      p.rect('#f0dcb4', 0, 12, W, 8).rect('#b8925a', 0, 20, W, 3).rect('#5a2438', 0, 140, W, 32).rect('#d8b47a', 0, 138, W, 3);
      for (const x of [108, 232, 356]) {
        p.rect('#e8cf98', x - 4, 38, 66, 102).blend(x, 42, 58, 96, ['#111a48', '#27407e', '#4a6ca0']); stars(p, r, 0, 0);
        for (let i = 0; i < 8; i++) p.rect('#dfe6ff', x + 3 + r() * 52, 46 + r() * 50, 1, 1);
        p.poly('#1a2450', x, 138, x, 116, x + 20, 104, x + 40, 118, x + 58, 110, x + 58, 138).rect('#e8cf98', x + 28, 42, 2, 96).rect('#e8cf98', x, 84, 58, 2);
        p.poly('#c23a58', x - 10, 30, x + 14, 30, x + 2, 90, x - 8, 142).poly('#c23a58', x + 68, 30, x + 44, 30, x + 56, 90, x + 66, 142).rect('#f0c860', x - 10, 28, 78, 4);
      }
      for (const x of [62, 186, 310, 438]) p.rect('#f5ecd8', x, 20, 20, 150).rect('#ffffff', x + 3, 24, 3, 142).rect('#c8b8a8', x + 14, 24, 5, 142).rect('#f5ecd8', x - 5, 20, 30, 7).rect('#f5ecd8', x - 5, 162, 30, 9);
      for (const x of [14, 472]) p.rect('#e0b050', x, 52, 36, 46).rect('#3a2440', x + 4, 56, 28, 38).oval('#d8a890', x + 18, 72, 7, 8).oval('#e8e4f4', x + 18, 65, 9, 5).oval('#5a7aa8', x + 18, 92, 12, 10).rect('#3a2440', x + 15, 71, 2, 2).rect('#3a2440', x + 20, 71, 2, 2);
      p.rect('#e8d8c8', 0, 168, W, 102);
      let y = 168;
      for (let j = 0; y < H; j++) { const h = 7 + j * 4; const k = 1 + (y - 168) / 90; for (let i = -12; i < 13; i++) if ((i + j) % 2) p.poly('#6a3a54', 260 + i * 34 * k, y, 260 + (i + 1) * 34 * k, y, 260 + (i + 1) * 34 * (k + h / 90), y + h, 260 + i * 34 * (k + h / 90), y + h); y += h; }
    },
    live(p, t) {
      p.rect('#e0b050', 259, 0, 2, 22).curve('#e0b050', 2, 220, 34, 260, 60, 300, 34).curve('#e0b050', 2, 236, 30, 260, 46, 284, 30);
      for (const x of [220, 236, 260, 284, 300]) { p.rect('#fff8e8', x - 1, x === 260 ? 24 : 27, 3, 7); flame(p, x, x === 260 ? 24 : 27, 3, t); }
      for (let i = 0; i < 9; i++) p.rect(Math.sin(t * 3 + i * 2) > 0.3 ? '#ffffff' : '#a8d8f0', 228 + i * 8, 44 + 9 * Math.sin((i / 8) * Math.PI), 2, 4);
      p.glow('#ffe09a', 260, 40, 170, 0.22);
    },
  },
  {
    id: 'volcano', name: 'Cinder Hollow', light: { x: -1, color: '#ff8a3c', ambient: '#ffb8a0' },
    build(p, r) {
      p.blend(0, 0, W, 180, ['#1c0a1a', '#421226', '#82202a', '#d84a24']);
      for (let i = 0; i < 24; i++) { const x = r() * W; const w = 8 + r() * 18; p.poly(i % 2 ? '#1a0a1a' : '#2a1020', x - w, 0, x + w, 0, x + r() * 6, 24 + r() * 50); }
      p.poly('#2e1020', 0, 60, 54, 84, 88, 130, 170, 142, 240, 120, 310, 144, 400, 128, 440, 76, W, 52, W, 180, 0, 180).poly('#4a1a26', 88, 130, 170, 142, 240, 120, 310, 144, 400, 128, 400, 133, 310, 150, 240, 126, 170, 148, 88, 136);
      p.blend(0, 158, W, 20, ['#ffd24a', '#ff7a1e', '#d8341a']);
      p.blend(0, 174, W, 96, ['#4a2430', '#2c1422', '#140a16']);
      for (let i = 0; i < 16; i++) { const x = r() * W; const y = 180 + r() * 80; p.line('#ff6a1e', 1, x, y, x + 10, y + 4, x + 17, y + 1, x + 28, y + 7).glow('#ff5a1e', x + 14, y + 3, 20, 0.3); }
      for (const [x, s] of [[22, 1.3], [494, 1.4], [420, 0.7]]) p.poly('#1a0c16', x - 26 * s, 184, x - 12 * s, 184 - 34 * s, x + 4 * s, 184 - 50 * s, x + 20 * s, 184 - 20 * s, x + 28 * s, 184).poly('#5a2430', x - 12 * s, 184 - 34 * s, x + 4 * s, 184 - 50 * s, x + 1 * s, 184 - 30 * s);
      p.line('#1a0c16', 3, 190, 142, 190, 112, 206, 112).poly('#3a2028', 182, 148, 198, 148, 196, 138, 184, 138);
    },
    live(p, t) {
      for (const [x, y, w] of [[62, 86, 16], [446, 76, 20]]) {
        p.rect('#ff8a24', x, y, w, 76).rect('#ffd85a', x + 4, y, w - 9, 76);
        for (let i = 0; i < 9; i++) p.rect(i % 2 ? '#fff2a8' : '#e8441e', x + ((i * 5) % w), y + ((t * 26 + i * 17) % 72), 3, 6);
        p.glow('#ff7a24', x + w / 2, y + 74, 74, 0.55);
      }
      glints(p, t * 0.5, 159, 173, '#fff0a0', 44); specks(p, t, 46, '#ffa03c', 0.24, 0, 200); p.glow('#ff5a1e', 260, 176, 250, 0.2 + Math.sin(t * 1.4) * 0.04);
    },
  },
  {
    id: 'distillery', name: 'The Copper Kettle', light: { x: -1, color: '#ffc890', ambient: '#e8d4b8' },
    build(p, r) {
      p.blend(0, 0, W, 172, ['#1c1e2e', '#33343e', '#57493f']);
      for (let y = 8; y < 170; y += 13) for (let x = ((y / 13) % 2 | 0) * -14; x < W; x += 28) p.rect(mix('#3a3338', '#5e4c44', r()), x, y, 26, 11);
      for (const [x, s] of [[84, 1.1], [236, 1.3], [392, 1.05]]) {
        p.rect('#3a2420', x - 32 * s, 154, 64 * s, 18).rect('#ff8a2e', x - 16 * s, 159, 32 * s, 9);
        p.oval('#7a3a1e', x, 132, 38 * s, 30 * s).oval('#c8692e', x - 4 * s, 129, 32 * s, 26 * s).oval('#ffb070', x - 14 * s, 118, 9 * s, 7 * s);
        p.poly('#a8542a', x - 14 * s, 106, x + 14 * s, 106, x + 6 * s, 72, x - 6 * s, 72).rect('#ffb070', x - 7 * s, 78, 2, 26);
        p.curve('#c8692e', 8, x, 74, x + 8 * s, 36, x + 46 * s, 50).curve('#ffb070', 2, x, 72, x + 8 * s, 33, x + 46 * s, 47).line('#c8692e', 6, x + 46 * s, 50, x + 50 * s, 150);
        for (let i = 0; i < 7; i++) p.rect('#ffcf98', x - 30 * s + i * 10 * s, 134, 2, 2);
        p.oval('#e8dcc0', x + 12 * s, 126, 7, 7).line('#2c1c1c', 1, x + 12 * s, 126, x + 15 * s, 121);
      }
      p.line('#8a8478', 5, 0, 28, W, 28).line('#c8c0b0', 1, 0, 26, W, 26);
      for (const x of [34, 166, 320, 480]) p.rect('#6a645c', x, 23, 8, 10);
      boards(p, 168, ['#7a5840', '#523a34', '#2a1e28']);
      for (const [x, y] of [[14, 184], [38, 186], [26, 162], [488, 184], [512, 186], [500, 160]]) barrel(p, x, y, 1.05);
    },
    live(p, t) {
      for (const x of [84, 236, 392]) p.glow('#ff8a2e', x, 164, 44 + Math.sin(t * 8 + x) * 4, 0.55);
      for (let i = 0; i < 21; i++) {
        const k = (t * 0.28 + i / 21) % 1;
        p.c.globalAlpha = 0.22 * (1 - k); p.oval('#f4ece0', [170, 324, 482][i % 3] + Math.sin(t + i) * 8 + k * 12, 28 - k * 44 + 10, 4 + k * 20, 3 + k * 12);
      }
      p.c.globalAlpha = 1;
      for (const x of [140, 306]) { const y = (t * 50 + x) % 60; p.rect('#ffd78a', x, 108 + y, 2, 3); }
    },
  },
  {
    id: 'whalebone', name: 'Whalebone Cove', light: { x: 1, color: '#fffbe0', ambient: '#ffffff' },
    build(p, r) {
      p.blend(0, 0, W, 124, ['#2a8fd8', '#62bdea', '#b4e6f0']);
      for (const [x, y, s] of [[90, 40, 1], [300, 26, 1.3], [450, 54, 0.9]]) for (const [a, b, c] of [[0, 0, 18], [16, -6, 14], [-16, 2, 12], [30, 3, 11]]) p.oval('#ffffff', x + a * s, y + b * s, c * s, c * s * 0.55);
      p.poly('#4a9a8a', 330, 122, 372, 96, 410, 104, 452, 84, W, 100, W, 122);
      p.blend(0, 120, W, 44, ['#1f8fb8', '#2cb8c0', '#8ae6d0']);
      p.blend(0, 158, W, 112, ['#ffe9b0', '#f4cf8a', '#c8945e']);
      for (let i = 0; i < 90; i++) p.rect(r() < 0.5 ? '#fff6d4' : '#d8aa70', r() * W, 164 + r() * 96, 2 + r() * 4, 1);
      for (let i = 0; i < 6; i++) {
        const x = 132 + i * 50; const h = 104 - Math.abs(i - 2) * 11;
        p.curve('#b8ac90', 9, x, 172, x - 22, 172 - h, x + 24, 172 - h * 1.06).curve('#fffaec', 6, x - 1, 172, x - 23, 172 - h, x + 22, 172 - h * 1.06);
      }
      for (let i = 0; i < 9; i++) p.oval('#b8ac90', 128 + i * 32, 173, 13, 7).oval('#fffaec', 127 + i * 32, 171, 12, 6);
      p.poly('#fffaec', 424, 178, 432, 142, 462, 126, 494, 140, 514, 178).oval('#8a7e70', 454, 154, 8, 7).poly('#d8ccb0', 424, 178, 440, 170, 514, 172, 514, 178);
      palm(p, 30, 172, 104, 24, '#8a5e3a', '#2f9a52'); palm(p, 70, 166, 74, -14, '#8a5e3a', '#3bab58');
      p.oval('#e8604a', 214, 200, 4, 3).oval('#ffffff', 330, 206, 4, 2);
    },
    live(p, t) {
      glints(p, t, 124, 152, '#d8fff4', 54);
      const pts = [0, 166];
      for (let x = 0; x <= W; x += 8) pts.push(x, 157 + Math.sin(x * 0.05 + t) * 2 + Math.sin(t * 0.9) * 3);
      for (let i = 2; i < pts.length - 2; i += 2) p.rect('#ffffff', pts[i], pts[i + 1], 8, 2);
      for (let i = 0; i < 3; i++) { const x = (t * 20 + i * 190) % 580 - 30; const f = Math.sin(t * 5 + i) * 4; p.line('#ffffff', 2, x - 8, 66 + i * 10 - f, x, 69 + i * 10, x + 8, 66 + i * 10 - f); }
    },
  },
  {
    id: 'beach', name: 'Driftwood Fire', light: { x: 1, color: '#ffae5a', ambient: '#c0b0e8' },
    build(p, r) {
      p.blend(0, 0, W, 136, ['#0a0828', '#1c1450', '#3c2878', '#6a4a98']);
      for (let i = 0; i < 260; i++) { const k = r(); const x = 90 + k * 380; p.rect(r() < 0.4 ? '#e8d8ff' : '#7a6ab8', x + (r() - 0.5) * 60, 120 - k * 120 + (r() - 0.5) * 50, 1, 1); }
      stars(p, r, 110, 120); p.poly('#1a1244', 0, 134, 50, 108, 108, 96, 150, 116, 190, 134);
      p.blend(0, 132, W, 34, ['#3c3484', '#22206a', '#161650']);
      p.blend(0, 160, W, 110, ['#8a6a78', '#5a4464', '#2a2044']);
      for (let i = 0; i < 100; i++) p.rect(r() < 0.5 ? '#a88a8c' : '#4a3858', r() * W, 166 + r() * 94, 2 + r() * 5, 1);
      palm(p, 52, 176, 120, 30, '#22163c', '#1c3a50'); palm(p, 492, 180, 128, -38, '#22163c', '#1c3a50'); palm(p, 452, 170, 78, 18, '#22163c', '#234a5a');
      p.poly('#3a2236', 320, 166, 332, 144, 392, 144, 404, 166).line('#6a4450', 2, 322, 166, 402, 166).rect('#1a1030', 342, 104, 2, 42).poly('#a88a98', 345, 106, 345, 140, 372, 138);
      p.line('#4a2a2c', 6, 240, 178, 282, 168).line('#5a3430', 6, 242, 168, 282, 178).rect('#4a3a40', 196, 168, 26, 8).oval('#7a5a58', 196, 172, 4, 4);
    },
    live(p, t) {
      glints(p, t, 136, 160, '#8a7ad8', 44); flame(p, 254, 172, 12, t); flame(p, 268, 172, 11, t + 2); flame(p, 261, 173, 16, t + 1);
      p.glow('#ff8a3c', 261, 166, 160, 0.3); specks(p, t, 18, '#ffb050', 0.3, 60, 166);
    },
  },
];

const cache = new Map();

/** Paint a stage, shifted sideways for the camera. */
export function drawScene(ctx, id, t, shift = 0) {
  const s = SCENES.find((x) => x.id === id);
  if (!cache.has(id)) {
    const c = canvas(W, H);
    s.build(new Pen(c.getContext('2d')), seeded(id.length * 991 + id.charCodeAt(0)));
    cache.set(id, c);
  }
  ctx.save();
  ctx.translate(Math.round(-20 + shift), 0);
  ctx.drawImage(cache.get(id), 0, 0);
  s.live(new Pen(ctx), t);
  ctx.restore();
  return s;
}
