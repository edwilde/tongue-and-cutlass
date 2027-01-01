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

/** Spread n colours evenly along a list of key colours. */
export function ramp(n, ...keys) {
  return Array.from({ length: n }, (_, i) => {
    const q = (i / (n - 1)) * (keys.length - 1);
    const k = Math.min(keys.length - 2, Math.floor(q));
    return mix(keys[k], keys[k + 1], q - k);
  });
}

/** Make a repeatable random source. */
export function seeded(s) {
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Redraw a canvas using only the given colours, dithering between them. */
export function reduce(ctx, w, h, palette, spread = 20) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const set = palette.map(rgb);
  const known = new Map();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const n = ((BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 - 0.5) * spread;
      const [r, g, b] = [d[o] + n, d[o + 1] + n, d[o + 2] + n];
      const key = ((r + 32) >> 2) * 16384 + ((g + 32) >> 2) * 128 + ((b + 32) >> 2);
      let best = known.get(key);
      if (!best) {
        let low = Infinity;
        for (const c of set) {
          const far = 3 * (c[0] - r) ** 2 + 4 * (c[1] - g) ** 2 + 2 * (c[2] - b) ** 2;
          if (far < low) { low = far; best = c; }
        }
        known.set(key, best);
      }
      [d[o], d[o + 1], d[o + 2]] = best;
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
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

  /** Trace a polygon given as x, y, x, y... */
  path(p) {
    this.c.beginPath();
    for (let i = 0; i < p.length; i += 2) this.c.lineTo(p[i], p[i + 1]);
    this.c.closePath();
  }

  /** Fill a polygon. */
  poly(col, ...p) {
    this.c.fillStyle = col;
    this.path(p);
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

  /** Blend between two points through a list of colours, for use as a fill. */
  fade(x1, y1, x2, y2, cols) {
    const g = this.c.createLinearGradient(x1, y1, x2, y2);
    cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
    return g;
  }

  /** Fill an area with a vertical blend. */
  blend(x, y, w, h, cols) {
    return this.rect(this.fade(0, y, 0, y + h, cols), x, y, w, h);
  }

  /** Draw only inside a polygon. */
  inside(p, draw) {
    this.c.save();
    this.path(p);
    this.c.clip();
    draw();
    this.c.restore();
    return this;
  }

  /** Add a pool of light. */
  glow(col, x, y, r, strength = 0.5, squash = 1) {
    const [a, b, c] = rgb(col);
    this.c.save();
    this.c.translate(x, y);
    this.c.scale(1, squash);
    const g = this.c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(${a},${b},${c},${strength})`);
    g.addColorStop(0.4, `rgba(${a},${b},${c},${strength * 0.4})`);
    g.addColorStop(1, `rgba(${a},${b},${c},0)`);
    this.c.globalCompositeOperation = 'lighter';
    this.c.fillStyle = g;
    this.c.fillRect(-r, -r, r * 2, r * 2);
    this.c.restore();
    return this;
  }

  /** Darken everything away from a point, more so towards the edges. */
  dusk(x, y, r, strength, col = '#000008', squash = 0.6) {
    const [a, b, c] = rgb(col);
    this.c.save();
    this.c.translate(x, y);
    this.c.scale(1, squash);
    const g = this.c.createRadialGradient(0, 0, r * 0.35, 0, 0, r);
    g.addColorStop(0, `rgba(${a},${b},${c},0)`);
    g.addColorStop(1, `rgba(${a},${b},${c},${strength})`);
    this.c.fillStyle = g;
    this.c.fillRect(-999, -999, 1998, 1998);
    this.c.restore();
    return this;
  }
}
