/* Plants, street furniture and little creatures that bring the town to life. */

import { INK, R, E, BOX, DISC, halo, pool, pal3, getNight, hash, clamp01 } from './art.js';

/* kind: 0 pine, 1 round oak, 2 cherry blossom */
export function tree(c, x, base, kind, m, big = 1) {
  const sway = Math.round(Math.sin(m * 1.1 + x * 0.13) * 0.7);
  const s = (v) => Math.round(v * big);
  R(c, INK, x - 3, base - s(13), 6, s(13)); R(c, '#8a5a33', x - 2, base - s(13), 4, s(13)); R(c, '#6b4526', x, base - s(13), 2, s(13));
  if (kind === 0) {
    for (let i = 0; i < 3; i++) {
      const top = base - s(19) - i * s(8), hw = s(12 - i * 2.5), dx = i === 2 ? sway : 0;
      for (let j = 0; j < s(12); j++) {
        const w = Math.max(1, Math.round((j / s(12)) * hw) + 1);
        R(c, INK, x + dx - w - 1, top + j, w * 2 + 3, 1);
      }
      R(c, INK, x + dx - hw - 2, top + s(12), hw * 2 + 5, 1);
      for (let j = 1; j < s(12); j++) {
        const w = Math.max(0, Math.round((j / s(12)) * hw));
        R(c, '#3f9a52', x + dx - w, top + j, w + 1, 1); R(c, '#2f7a46', x + dx + 1, top + j, w, 1);
      }
      R(c, '#74c46a', x + dx - 2, top + s(5), 2, 2);
    }
    return;
  }
  const [main, dark, light] = kind === 1 ? ['#67bd4a', '#479a3c', '#a6e56e'] : ['#f7a8c4', '#d9739c', '#ffd8e6'];
  const top = base - s(21);
  const blobs = [[-6, 2, 7], [6, 1, 7], [0, -6, 8], [0, 3, 7]];
  for (const [bx, by, br] of blobs) DISC(c, x + s(bx) + sway, top + s(by), s(br) + 1, INK);
  for (const [bx, by, br] of blobs) DISC(c, x + s(bx) + sway, top + s(by), s(br), dark);
  for (const [bx, by, br] of blobs) DISC(c, x + s(bx) - 1 + sway, top + s(by) - 2, s(br) - 2, main);
  for (let i = 0; i < 9; i++) R(c, light, x + s(hash(i + x) * 16 - 10) + sway, top + s(hash(i * 3 + x) * 12 - 10), 2, 1);
  if (kind === 2 && getNight() > 0.6) {
    halo(c, x, top, s(20), '#ff7fc0', (getNight() - 0.6) * 1.6);
    for (let i = 0; i < 7; i++) if (Math.sin(m * 2 + i * 2) > 0.2) E(c, '#ffd0e8', x + s(hash(i + x + 5) * 20 - 10), top + s(hash(i + x + 2) * 14 - 9), 1, 1);
  }
}

export function lamp(c, x, base, i = 0) {
  const n = getNight();
  R(c, INK, x - 1, base - 21, 3, 21); R(c, '#4d4a63', x, base - 20, 1, 20); R(c, INK, x - 3, base - 2, 7, 2);
  R(c, INK, x - 4, base - 28, 9, 8); R(c, INK, x - 3, base - 30, 7, 2); R(c, INK, x, base - 32, 1, 2);
  const on = n > 0.38 + hash(i + 3) * 0.3;
  if (on) {
    E(c, '#ffd86b', x - 3, base - 27, 7, 6); E(c, '#fff6cf', x - 1, base - 26, 3, 4); E(c, INK, x, base - 27, 1, 1);
    halo(c, x, base - 24, 22, '#ffa93c', 1);
    pool(c, x, base + 6, 20, 6, '#ffb050', 1);
  } else {
    R(c, '#cfe6ee', x - 3, base - 27, 7, 6); R(c, '#ffffff', x - 2, base - 26, 2, 3);
  }
}

export function bush(c, x, y, m) {
  DISC(c, x - 3, y, 4, INK); DISC(c, x + 3, y, 4, INK); DISC(c, x, y - 2, 5, INK);
  DISC(c, x - 3, y, 3, '#4f9e44'); DISC(c, x + 3, y, 3, '#4f9e44'); DISC(c, x, y - 2, 4, '#67bd4a');
  R(c, '#b6f08a', x - 2, y - 4, 2, 1);
  if (getNight() < 0.5) { R(c, '#ff8aa8', x + 2, y - 2, 1, 1); R(c, '#ffffff', x - 4, y, 1, 1); }
}

/* flowers by day; they close at night while the mushrooms beside them light up */
export function flower(c, x, y, i) {
  const n = getNight();
  const col = ['#f58fb0', '#ffd23f', '#ffffff', '#ff7a5c', '#c7a4ff'][i % 5];
  R(c, '#3f8f3f', x, y - 2, 1, 3);
  if (n < 0.55) { R(c, col, x - 1, y - 4, 3, 1); R(c, col, x, y - 5, 1, 3); R(c, '#ffd23f', x, y - 4, 1, 1); }
  else R(c, col, x, y - 3, 1, 2);
}

export function mushroom(c, x, y, m, i) {
  const n = getNight();
  R(c, '#e9dfc8', x, y - 3, 2, 3);
  if (n > 0.55) {
    const col = i % 2 ? '#62f3e0' : '#d28cff';
    E(c, col, x - 2, y - 5, 6, 2); E(c, col, x - 1, y - 6, 4, 1); E(c, '#ffffff', x, y - 5, 1, 1);
    halo(c, x + 1, y - 4, 9, col, 0.85 + Math.sin(m * 2 + i) * 0.15);
  } else { R(c, '#c96a5a', x - 2, y - 5, 6, 2); R(c, '#c96a5a', x - 1, y - 6, 4, 1); R(c, '#fff0c9', x, y - 5, 1, 1); }
}

export function butterfly(c, x, y, m, i) {
  const open = Math.floor(m * 8 + i * 1.7) % 2 === 0;
  const col = ['#ff7ab0', '#ffd23f', '#7fd8ff', '#ffffff'][i % 4];
  const bx = Math.round(x + Math.sin(m * 0.9 + i * 2) * 11), by = Math.round(y + Math.sin(m * 2.3 + i) * 4);
  R(c, INK, bx, by - 1, 1, 3);
  if (open) { R(c, col, bx - 3, by - 2, 3, 3); R(c, col, bx + 1, by - 2, 3, 3); }
  else { R(c, col, bx - 1, by - 2, 1, 3); R(c, col, bx + 1, by - 2, 1, 3); }
}

export function firefly(c, x, y, m, i) {
  const fx = Math.round(x + Math.sin(m * 0.55 + i * 2.1) * 9 + Math.sin(m * 1.3 + i) * 3);
  const fy = Math.round(y + Math.cos(m * 0.7 + i * 1.4) * 5);
  const glow = 0.5 + 0.5 * Math.sin(m * 2.4 + i * 3);
  if (glow < 0.15) return;
  halo(c, fx, fy, 4, '#c9ff6a', glow * 0.85);
  E(c, '#f6ffb8', fx, fy, 1, 1);
}

export function walker(c, x, y, m, i, dir) {
  const step = Math.floor(m * 6 + i) % 2;
  const shirt = ['#e8543c', '#4a90d9', '#9b7bd1'][i % 3], hair = ['#6b4526', '#3b2416', '#d9a21b'][i % 3];
  R(c, INK, x - 1, y - 13, 7, 9);
  R(c, hair, x, y - 12, 5, 2); R(c, '#f5c9a0', x, y - 10, 5, 2); R(c, INK, x + (dir > 0 ? 3 : 1), y - 10, 1, 1);
  R(c, shirt, x, y - 8, 5, 4);
  R(c, INK, x + (step ? 0 : 1), y - 4, 2, 4); R(c, INK, x + (step ? 3 : 2), y - 4, 2, step ? 3 : 4);
  if (getNight() > 0.55) {
    const lx = x + (dir > 0 ? 7 : -4);
    R(c, INK, lx, y - 8, 1, 2); E(c, '#ffd86b', lx - 1, y - 6, 3, 3);
    halo(c, lx, y - 5, 11, '#ffa93c', 1);
  }
}

export function cat(c, x, y, m, facing = 1) {
  const n = getNight();
  const f = '#4a4458';
  const tail = Math.round(Math.sin(m * 2) * 2);
  R(c, INK, x - 5, y - 7, 10, 7); R(c, f, x - 4, y - 6, 8, 6);
  R(c, INK, x + facing * 3 - 4, y - 12, 8, 7); R(c, f, x + facing * 3 - 3, y - 11, 6, 5);
  R(c, f, x + facing * 3 - 3, y - 13, 2, 2); R(c, f, x + facing * 3 + 1, y - 13, 2, 2);
  R(c, f, x - facing * 6, y - 4 - tail, 2, 4 + tail); R(c, f, x - facing * 5, y - 2, 3, 2);
  const blink = m % 4 < 0.18;
  if (!blink) {
    if (n > 0.55) { E(c, '#ffe45e', x + facing * 3 - 2, y - 9, 1, 2); E(c, '#ffe45e', x + facing * 3 + 1, y - 9, 1, 2); }
    else { R(c, INK, x + facing * 3 - 2, y - 9, 1, 1); R(c, INK, x + facing * 3 + 1, y - 9, 1, 1); }
  }
  R(c, '#f58fb0', x + facing * 3, y - 7, 1, 1);
}

export function crystal(c, x, y, h, col, lit, m) {
  for (let i = 0; i < h; i++) { const w = i < 4 ? i + 1 : 4; R(c, INK, x - w - 1, y - h + i, w * 2 + 2, 1); }
  for (let i = 1; i < h; i++) { const w = i < 4 ? i : 3; (lit ? E : R)(c, col, x - w, y - h + i, w * 2, 1); }
  (lit ? E : R)(c, '#ffffff', x - 2, y - h + 4, 1, h - 6);
  if (lit) halo(c, x, y - h / 2, h, col, 0.75 + Math.sin(m * 2 + x) * 0.2);
}

export function fountain(c, x, y, m) {
  const n = getNight();
  const water = n > 0.55 ? '#7fe8ff' : '#dff6ff';
  BOX(c, x - 14, y - 6, 28, 6, '#d9d0c0', '#9a8f7e');
  R(c, pal3('#8fd8f0', '#c98ab8', '#2b5fa8'), x - 13, y - 6, 26, 2);
  BOX(c, x - 2, y - 17, 4, 11, '#d9d0c0', '#9a8f7e');
  BOX(c, x - 7, y - 19, 14, 2, '#d9d0c0', '#9a8f7e');
  for (let i = 0; i < 14; i++) {
    const p = (m * 0.8 + i / 14) % 1, dir = i % 2 ? 1 : -1;
    E(c, water, Math.round(x + dir * p * (8 + (i % 3) * 3)), Math.round(y - 21 - Math.sin(p * Math.PI) * 11 + p * p * 15), 1, 2);
  }
  if (n > 0.55) halo(c, x, y - 14, 24, '#3fd0ff', clamp01((n - 0.55) * 2.2));
}
