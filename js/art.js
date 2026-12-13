/* Shared pixel-art primitives and the time-of-day colour system.
   Every material colour goes through tone(), so the whole town is re-lit from one value:
   0 = morning, 0.5 = sunset, 1 = night. Light sources are painted raw and never dimmed. */

export const INK = '#3b2416';

let night = 0;
const cache = new Map();

export function setNight(n) {
  const q = Math.round(Math.min(1, Math.max(0, n)) * 64) / 64;
  if (q !== night) { night = q; cache.clear(); }
}
export const getNight = () => night;

export const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
const mixA = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const mix = (a, b, t) => hex(mixA(rgb(a), rgb(b), t));

/* explicit morning / sunset / night colours for scenery */
export function pal3(day, dusk, dark) {
  return night < 0.5 ? mix(day, dusk, night * 2) : mix(dusk, dark, (night - 0.5) * 2);
}

/* automatic regrade of a material colour (buildings, plants, props) */
export function tone(col) {
  if (night === 0 || col[0] !== '#') return col;
  let out = cache.get(col);
  if (out) return out;
  const d = rgb(col);
  const dusk = [d[0] * 0.98 + 14, d[1] * 0.72 + 6, d[2] * 0.7 + 24];
  const dark = [d[0] * 0.3 + 10, d[1] * 0.34 + 16, d[2] * 0.52 + 42];
  out = hex(night < 0.5 ? mixA(d, dusk, night * 2) : mixA(dusk, dark, (night - 0.5) * 2));
  cache.set(col, out);
  return out;
}

/* lit by the world */
export const R = (c, col, x, y, w, h) => { c.fillStyle = tone(col); c.fillRect(x, y, w, h); };
/* emits its own light */
export const E = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

export const BOX = (c, x, y, w, h, fill, shade) => {
  R(c, INK, x - 1, y - 1, w + 2, h + 2);
  R(c, fill, x, y, w, h);
  if (shade) R(c, shade, x + w - 3, y, 3, h);
};

export const DISC = (c, cx, cy, r, col, emissive = false) => {
  c.fillStyle = emissive ? col : tone(col);
  for (let j = -r; j <= r; j++) {
    const half = Math.floor(Math.sqrt(r * r + r * 0.6 - j * j));
    if (half >= 0) c.fillRect(cx - half, cy + j, half * 2 + 1, 1);
  }
};

/* shingled triangular roof */
export const ROOF = (c, cx, y, half, h, fill, shade, light) => {
  const width = (i) => Math.round(4 + (i * (half * 2 - 4)) / Math.max(1, h - 1));
  for (let i = 0; i < h; i++) { const w = width(i); R(c, INK, cx - Math.floor(w / 2) - 1, y + i - 1, w + 2, 3); }
  for (let i = 0; i < h; i++) {
    const w = width(i), l = cx - Math.floor(w / 2);
    R(c, fill, l, y + i, w, 1);
    if (i % 4 === 3) R(c, shade, l, y + i, w, 1);
    else for (let x = l + ((i >> 2) % 2) * 3 + 2; x < l + w - 2; x += 6) R(c, shade, x, y + i, 1, 1);
    R(c, shade, l + w - 3, y + i, 3, 1);
    if (light && w > 6) R(c, light, l + 1, y + i, 1, 1);
  }
};

/* stepped, additive pixel halo */
const halos = new Map();
export function halo(c, x, y, r, color, strength = 1) {
  if (strength <= 0.02) return;
  const key = r + color;
  let cv = halos.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = cv.height = r * 2 + 1;
    const g = cv.getContext('2d');
    g.fillStyle = color;
    [[r, 0.09], [Math.round(r * 0.66), 0.11], [Math.round(r * 0.38), 0.15]].forEach(([rr, a]) => {
      g.globalAlpha = a;
      for (let j = -rr; j <= rr; j++) {
        const half = Math.floor(Math.sqrt(rr * rr + rr * 0.6 - j * j));
        if (half >= 0) g.fillRect(r - half, r + j, half * 2 + 1, 1);
      }
    });
    halos.set(key, cv);
  }
  const prev = c.globalAlpha;
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = Math.min(1, strength) * prev;
  c.drawImage(cv, Math.round(x) - r, Math.round(y) - r);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = prev;
}

/* flat pool of light on the ground */
export function pool(c, x, y, rx, ry, color, strength) {
  if (strength <= 0.02) return;
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = color;
  for (const [k, a] of [[1, 0.1], [0.62, 0.13], [0.3, 0.16]]) {
    c.globalAlpha = a * strength;
    const h = Math.max(1, Math.round(ry * k));
    for (let j = -h; j <= h; j++) {
      const half = Math.round(rx * k * Math.sqrt(1 - (j / (h + 0.5)) ** 2));
      c.fillRect(Math.round(x) - half, Math.round(y) + j, half * 2, 1);
    }
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}

/* 3x5 sign lettering */
const GLYPH = {
  A: '010101111101101', B: '110101110101110', E: '111100110100111', F: '111100110100100', H: '101101111101101',
  I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101', O: '111101101101111',
  P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010'
};
export const textWidth = (s) => s.length * 4 - 1;
export function text(c, s, x, y, color, emissive = false) {
  c.fillStyle = emissive ? color : tone(color);
  [...s].forEach((ch, i) => {
    const g = GLYPH[ch];
    if (!g) return;
    for (let p = 0; p < 15; p++) if (g[p] === '1') c.fillRect(x + i * 4 + (p % 3), y + Math.floor(p / 3), 1, 1);
  });
}

export function mulberry(seed) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
