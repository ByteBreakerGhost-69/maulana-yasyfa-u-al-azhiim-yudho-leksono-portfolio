/* Pixel primitives. Every shape lands on whole art pixels. */

export function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return [c, x];
}

export function R(c, col, x, y, w, h) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (w <= 0 || h <= 0) return;
  c.fillStyle = col; c.fillRect(x, y, w, h);
}
export const px = (c, col, x, y) => R(c, col, x, y, 1, 1);

export function disc(c, col, cx, cy, r) {
  c.fillStyle = col;
  const rr = r * r;
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    const s = rr - dy * dy;
    if (s < 0) continue;
    const w = Math.floor(Math.sqrt(s) + 0.35);
    c.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1);
  }
}
/* filled ellipse */
export function oval(c, col, cx, cy, rx, ry) {
  c.fillStyle = col;
  for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) {
    const k = 1 - (dy * dy) / (ry * ry);
    if (k < 0) continue;
    const w = Math.floor(rx * Math.sqrt(k) + 0.35);
    c.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1);
  }
}
/* checkerboard dither of colour b over a rect (a drawn first if given) */
export function dither(c, a, b, x, y, w, h, phase = 0) {
  if (a) R(c, a, x, y, w, h);
  c.fillStyle = b;
  for (let j = 0; j < h; j++) for (let i = (j + phase + x + y) & 1; i < w; i += 2) c.fillRect(x + i, y + j, 1, 1);
}
/* sparse dots (1 in 4) */
export function sparse(c, col, x, y, w, h, phase = 0) {
  c.fillStyle = col;
  for (let j = 0; j < h; j++) {
    if ((j + phase) & 1) continue;
    for (let i = ((j >> 1) + phase) & 3 ? 2 : 0; i < w; i += 4) c.fillRect(x + i, y + j, 1, 1);
  }
}
/* stepped triangle roof: peak at (cx, top), base at y = top + h, half-width hw */
export function gable(c, cols, cx, top, hw, h) {
  for (let i = 0; i < h; i++) {
    const w = Math.round(hw * (i + 1) / h);
    R(c, cols[(i % 4 === 3) ? 1 : 0], cx - w, top + i, w * 2, 1);
  }
}
export function line(c, col, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  c.fillStyle = col;
  for (let s = 0; s <= n; s++) c.fillRect(Math.round(x0 + (x1 - x0) * s / n), Math.round(y0 + (y1 - y0) * s / n), 1, 1);
}
/* soft light: three stepped rings, alpha kept low */
export function glow(c, col, cx, cy, r, a = 0.22) {
  c.save();
  c.globalAlpha = a * 0.45; disc(c, col, cx, cy, r);
  c.globalAlpha = a * 0.7; disc(c, col, cx, cy, r * 0.66);
  c.globalAlpha = a; disc(c, col, cx, cy, r * 0.36);
  c.restore();
}
export function glowRect(c, col, x, y, w, h, pad = 3, a = 0.2) {
  c.save();
  c.globalAlpha = a * 0.5; R(c, col, x - pad, y - pad, w + pad * 2, h + pad * 2);
  c.globalAlpha = a * 0.8; R(c, col, x - pad + 1, y - pad + 1, w + pad * 2 - 2, h + pad * 2 - 2);
  c.restore();
}

/* seeded random */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* 3x5 pixel font for signs */
const F = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '.': '000000000000010', '!': '010010010000010', '-': '000000111000000', '&': '010101010101011', ' ': '000000000000000'
};
export const textW = (s) => s.length * 4 - 1;
export function text(c, col, s, x, y) {
  c.fillStyle = col;
  [...s.toUpperCase()].forEach((ch, k) => {
    const g = F[ch] || F[' '];
    for (let i = 0; i < 15; i++) if (g[i] === '1') c.fillRect(x + k * 4 + (i % 3), y + ((i / 3) | 0), 1, 1);
  });
}

/* 4x4 Bayer masks, used for the dithered day/night dissolve */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const masks = [];
export function bayerMask(level) {
  if (masks[level]) return masks[level];
  const [c, x] = mk(4, 4);
  x.fillStyle = '#000';
  for (let i = 0; i < 16; i++) if (BAYER[i] < level) x.fillRect(i % 4, (i / 4) | 0, 1, 1);
  return (masks[level] = c);
}

/* draw a sprite given as rows of characters and a colour map */
export function spr(c, rows, map, x, y, flip = false) {
  const w = rows[0].length;
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    for (let i = 0; i < w; i++) {
      const ch = r[i];
      if (ch === '.' || ch === ' ') continue;
      const col = map[ch];
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(Math.round(x + (flip ? w - 1 - i : i)), Math.round(y + j), 1, 1);
    }
  }
}
