const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Make a blank canvas. */
export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Split a #rrggbb colour into numbers. */
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Mix two #rrggbb colours. */
export function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Make a repeatable random source. */
export function seeded(s) {
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** A small drawing kit around a 2D context. */
export class Pen {
  /** Wrap a context. */
  constructor(ctx) {
    this.c = ctx;
  }

  /** Fill a rectangle on whole pixels. */
  rect(col, x, y, w, h) {
    this.c.fillStyle = col;
    this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    return this;
  }

  /** Fill an ellipse. */
  oval(col, x, y, rx, ry = rx, a = 0) {
    this.c.fillStyle = col;
    this.c.beginPath();
    this.c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a, 0, Math.PI * 2);
    this.c.fill();
    return this;
  }

  /** Fill a polygon given as x, y, x, y... */
  poly(col, ...p) {
    this.c.fillStyle = col;
    this.c.beginPath();
    for (let i = 0; i < p.length; i += 2) this.c.lineTo(p[i], p[i + 1]);
    this.c.fill();
    return this;
  }

  /** Stroke a line through points. */
  line(col, w, ...p) {
    this.c.strokeStyle = col;
    this.c.lineWidth = w;
    this.c.lineCap = this.c.lineJoin = 'round';
    this.c.beginPath();
    for (let i = 0; i < p.length; i += 2) this.c.lineTo(p[i], p[i + 1]);
    this.c.stroke();
    return this;
  }

  /** Stroke a curve from one point to another, bending towards a third. */
  curve(col, w, x1, y1, cx, cy, x2, y2) {
    this.c.strokeStyle = col;
    this.c.lineWidth = w;
    this.c.lineCap = 'round';
    this.c.beginPath();
    this.c.moveTo(x1, y1);
    this.c.quadraticCurveTo(cx, cy, x2, y2);
    this.c.stroke();
    return this;
  }

  /** Fill an area with a dithered vertical blend through a list of colours. */
  blend(x, y, w, h, cols) {
    const img = this.c.createImageData(w, h);
    const set = cols.map(rgb);
    const levels = (set.length - 1) * 3;
    for (let j = 0; j < h; j++) {
      const f = (j / h) * levels;
      for (let i = 0; i < w; i++) {
        const q = Math.min(levels, Math.floor(f) + (f % 1 > (BAYER[(j % 4) * 4 + (i % 4)] + 0.5) / 16 ? 1 : 0)) / 3;
        const k = Math.min(set.length - 2, Math.floor(q));
        const o = (j * w + i) * 4;
        for (let n = 0; n < 3; n++) img.data[o + n] = set[k][n] + (set[k + 1][n] - set[k][n]) * (q - k);
        img.data[o + 3] = 255;
      }
    }
    this.c.putImageData(img, x, y);
    return this;
  }

  /** Add soft light. */
  glow(col, x, y, r, strength = 0.5) {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r);
    const [a, b, c] = rgb(col);
    g.addColorStop(0, `rgba(${a},${b},${c},${strength})`);
    g.addColorStop(0.4, `rgba(${a},${b},${c},${strength * 0.35})`);
    g.addColorStop(1, `rgba(${a},${b},${c},0)`);
    this.c.globalCompositeOperation = 'lighter';
    this.c.fillStyle = g;
    this.c.fillRect(x - r, y - r, r * 2, r * 2);
    this.c.globalCompositeOperation = 'source-over';
    return this;
  }
}
