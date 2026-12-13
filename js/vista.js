/* A wide scene at the top of each building's section: you have walked into that district. */

import { INK, R, E, BOX, DISC, halo, pool, pal3, text, hash, mulberry, getNight } from './art.js';
import { BUILDINGS, BUILDING_ORDER } from './buildings.js';
import { createBackdrop } from './sky.js';
import { tree, lamp, bush, flower, mushroom, butterfly, firefly, cat, crystal, fountain } from './props.js';

const lit = () => getNight() > 0.55;

/* district decorations; x0 = the free space to the right of the building */
const DISTRICT = {
  house(c, x, G, m, W) {
    /* laundry line and sunflowers */
    R(c, INK, x, G - 30, 2, 30); R(c, INK, x + 52, G - 30, 2, 30);
    for (let i = 0; i <= 52; i++) R(c, INK, x + i, Math.round(G - 29 + Math.sin((i / 52) * Math.PI) * 4), 1, 1);
    ['#e8543c', '#fffbee', '#4a90d9', '#ffd23f'].forEach((col, i) => {
      const px = x + 6 + i * 12, py = Math.round(G - 28 + Math.sin(((px - x) / 52) * Math.PI) * 4), flap = Math.round(Math.sin(m * 3 + i));
      BOX(c, px + flap, py + 1, 7, 9 + (i % 2) * 2, col);
    });
    for (let i = 0; i < 5; i++) {
      const px = x + 68 + i * 9, sway = Math.round(Math.sin(m * 1.5 + i));
      R(c, '#3f8f3f', px, G - 14, 2, 14); R(c, '#67bd4a', px - 3, G - 8, 3, 2);
      DISC(c, px + sway, G - 17, 4, INK); DISC(c, px + sway, G - 17, 3, '#ffd23f'); DISC(c, px + sway, G - 17, 1, '#6b4526');
    }
    cat(c, x + 30, G + 6, m, 1);
    tree(c, W - 40, G, 2, m, 1.35);
  },
  tower(c, x, G, m, W) {
    [[x + 6, 24, '#62f3e0'], [x + 18, 15, '#c79bff'], [x - 2, 13, '#7fd8ff'], [x + 92, 19, '#c79bff'], [x + 101, 11, '#62f3e0']].forEach(([px, h, col]) => crystal(c, px, G + 3, h, col, lit(), m));
    /* floating stones */
    for (let i = 0; i < 3; i++) {
      const px = x + 36 + i * 24, py = Math.round(G - 46 - (i % 2) * 14 + Math.sin(m * 1.2 + i * 2) * 3);
      BOX(c, px - 7, py, 14, 4, '#9a8f7e'); R(c, '#7ac74f', px - 7, py, 14, 2); R(c, '#6f6558', px - 4, py + 4, 8, 2); R(c, '#6f6558', px - 1, py + 6, 3, 2);
      crystal(c, px, py, 9, i % 2 ? '#c79bff' : '#62f3e0', lit(), m);
    }
    tree(c, W - 30, G, 0, m, 1.3); tree(c, W - 58, G, 0, m, 0.9);
  },
  lab(c, x, G, m, W) {
    /* greenhouse */
    BOX(c, x, G - 24, 40, 24, lit() ? '#2c6a5a' : '#bfeadf');
    for (let i = 0; i < 40; i += 8) R(c, '#1f7a76', x + i, G - 24, 1, 24);
    R(c, '#1f7a76', x, G - 14, 40, 1);
    for (let i = 0; i < 20; i++) R(c, '#1f7a76', x + i, G - 25 - Math.floor(i / 2.5), 40 - i * 2, 1);
    for (let i = 0; i < 4; i++) { DISC(c, x + 6 + i * 10, G - 5, 4, '#4f9e44'); (lit() ? E : R)(c, ['#ff7ab0', '#ffd86b', '#62f3e0', '#ff7ab0'][i], x + 5 + i * 10, G - 9, 2, 2); }
    if (lit()) halo(c, x + 20, G - 14, 32, '#4dffa6', 0.8);
    /* wind turbine */
    const tx = x + 74;
    R(c, INK, tx - 2, G - 52, 4, 52); R(c, '#eee7da', tx - 1, G - 51, 2, 51);
    for (let b = 0; b < 3; b++) { const a = m * 1.6 + (b * Math.PI * 2) / 3; for (let i = 2; i < 20; i++) R(c, i > 16 ? '#e8543c' : '#fffbee', Math.round(tx + Math.cos(a) * i), Math.round(G - 52 + Math.sin(a) * i), 2, 2); }
    DISC(c, tx, G - 52, 3, INK); DISC(c, tx, G - 52, 2, '#9a8f7e');
    /* barrels */
    for (let i = 0; i < 3; i++) { BOX(c, x + 96 + i * 12, G - 11, 9, 11, '#b07a46', '#6b4526'); R(c, INK, x + 96 + i * 12, G - 8, 9, 1); (lit() ? E : R)(c, '#8dff5c', x + 97 + i * 12, G - 13, 7, 2); if (lit()) halo(c, x + 100 + i * 12, G - 12, 9, '#8dff5c', 0.8); }
    tree(c, W - 34, G, 1, m, 1.2);
  },
  hall(c, x, G, m, W) {
    fountain(c, x + 34, G + 4, m);
    for (const px of [x + 2, x + 70]) {
      R(c, INK, px, G - 46, 2, 46); R(c, '#ffd23f', px - 1, G - 49, 4, 3);
      for (let i = 0; i < 26; i++) { const dx = Math.round(Math.sin(m * 2 + i * 0.35) * (i / 14)); R(c, INK, px + 2 + dx, G - 44 + i, 13, 1); R(c, '#e8543c', px + 3 + dx, G - 44 + i, 11, 1); if (i > 7 && i < 15) R(c, '#ffd23f', px + 8 - Math.min(i - 7, 15 - i) + dx, G - 44 + i, Math.min(i - 7, 15 - i) * 2 + 1, 1); }
    }
    /* podium */
    BOX(c, x + 94, G - 10, 12, 10, '#d9d0c0', '#9a8f7e'); BOX(c, x + 107, G - 15, 12, 15, '#eee7da', '#9a8f7e'); BOX(c, x + 120, G - 7, 12, 7, '#d9d0c0', '#9a8f7e');
    (lit() ? E : R)(c, '#ffd23f', x + 110, G - 22, 7, 5); (lit() ? E : R)(c, '#d9a21b', x + 112, G - 17, 3, 2);
    if (lit()) halo(c, x + 113, G - 20, 18, '#ffd23f', 0.9);
    tree(c, W - 30, G, 2, m, 1.2);
  },
  library(c, x, G, m, W) {
    /* the old reading tree */
    tree(c, x + 30, G, 1, m, 1.9);
    /* bench with stacked books */
    BOX(c, x + 52, G - 7, 30, 3, '#b07a46'); R(c, INK, x + 55, G - 4, 2, 5); R(c, INK, x + 78, G - 4, 2, 5); BOX(c, x + 52, G - 16, 30, 3, '#b07a46');
    ['#e8543c', '#4a90d9', '#7ac74f', '#ffd23f'].forEach((col, i) => BOX(c, x + 90 + (i % 2) * 2, G - 4 - i * 4, 14 - (i % 2) * 2, 3, col));
    /* an open book, pages drifting up */
    for (let i = 0; i < 4; i++) {
      const p = (m * 0.18 + i * 0.25) % 1;
      const px = Math.round(x + 98 + Math.sin(p * 8 + i) * 9), py = Math.round(G - 22 - p * 34);
      c.globalAlpha = 1 - p;
      (lit() ? E : R)(c, lit() ? '#e6d8ff' : '#fffbee', px, py, 5, 4);
      R(c, '#9b7bd1', px + 1, py + 1, 3, 1);
      if (lit()) halo(c, px + 2, py + 2, 7, '#c79bff', 0.8);
      c.globalAlpha = 1;
    }
    cat(c, x + 66, G - 7, m, -1);
    tree(c, W - 30, G, 0, m, 1.2);
  },
  post(c, x, G, m, W) {
    /* radio mast */
    for (let i = 0; i < 56; i += 2) { const half = Math.round(10 - i / 6.5); R(c, INK, x + 20 - half, G - i, 1, 2); R(c, INK, x + 20 + half, G - i, 1, 2); if (i % 8 === 0) R(c, '#9a8f7e', x + 20 - half, G - i, half * 2, 1); }
    R(c, INK, x + 20, G - 66, 1, 11);
    const p = (m * 0.6) % 1;
    c.globalAlpha = 1 - p;
    for (const dir of [-1, 1]) for (let a = -0.7; a <= 0.7; a += 0.14) E(c, lit() ? '#7fd8ff' : '#ffffff', Math.round(x + 20 + dir * Math.cos(a) * (6 + p * 16)), Math.round(G - 66 + Math.sin(a) * (6 + p * 16)), 1, 1);
    c.globalAlpha = 1;
    if (lit()) { E(c, '#ff6b6b', x + 19, G - 68, 3, 3); halo(c, x + 20, G - 66, 9, '#ff5050', 0.9); }
    /* a row of mailboxes */
    ['#e8543c', '#4a90d9', '#7ac74f'].forEach((col, i) => { const px = x + 48 + i * 16; R(c, INK, px + 4, G - 8, 2, 8); BOX(c, px, G - 16, 11, 8, col); R(c, INK, px + 3, G - 14, 6, 1); if (lit()) { E(c, '#fff6cf', px + 3, G - 12, 5, 1); halo(c, px + 5, G - 12, 9, '#ffd86b', 0.8); } });
    /* paper planes */
    for (let i = 0; i < 2; i++) {
      const px = Math.round(((m * (16 + i * 5) + i * 150) % (W + 60)) - 30), py = Math.round(24 + i * 16 + Math.sin(m * 1.7 + i) * 5);
      (lit() ? E : R)(c, '#ffffff', px - 6, py, 10, 1); (lit() ? E : R)(c, '#ffffff', px - 3, py + 1, 7, 1); (lit() ? E : R)(c, '#dbeaf7', px, py + 2, 3, 1);
      E(c, '#7fd8ff', px - 12 - (i * 2), py + 1, 3, 1);
    }
    tree(c, W - 34, G, 2, m, 1.2); tree(c, x + 118, G, 0, m, 0.9);
  }
};

export function createVista(canvas, name) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const backdrop = createBackdrop(11 + BUILDING_ORDER.indexOf(name) * 3);
  let W = 300, H = 120, bx = 60;

  return {
    layout(w, h, anchor) { W = w; H = h; bx = anchor; canvas.width = W; canvas.height = H; },
    draw(m) {
      const f = Math.floor(m * 9), n = getNight();
      const G = H - 18;
      const env = { f, n, m };
      backdrop.draw(ctx, {
        W, H, G, m, f, aurora: true, cloudScale: 0.8,
        sun: { x: Math.round(W * 0.9), y: 26 }, moon: { x: Math.round(W * 0.9), y: 28 },
        balloon: 0, lanterns: Math.round(W / 70)
      });
      /* ground and path */
      R(ctx, '#6dbb47', 0, G, W, 18); R(ctx, '#93d964', 0, G, W, 1);
      for (let x = 2; x < W; x += 5) R(ctx, (x * 13) % 7 < 3 ? '#8ad45e' : '#58a23a', x, G + 2 + (x % 3), 2, 1);
      R(ctx, '#e8c88f', 0, G + 8, W, 7); R(ctx, '#b98f58', 0, G + 7, W, 1); R(ctx, '#b98f58', 0, G + 15, W, 1);
      for (let x = 0; x < W; x += 11) { R(ctx, '#d4ad6c', x, G + 10, 7, 1); R(ctx, '#d4ad6c', x + 5, G + 13, 7, 1); }

      if (bx > 70) { tree(ctx, bx - 52, G, 1, m, 1.15); tree(ctx, Math.max(8, bx - 80), G, 0, m, 1); }
      else tree(ctx, Math.max(4, bx - 44), G, 0, m, 0.85);

      const free = bx + 48;
      if (W - free > 40) DISTRICT[name](ctx, free, G, m, W);
      /* extra greenery on very wide screens */
      for (let x = free + 170; x < W - 70; x += 46) {
        const k = Math.floor(hash(x) * 4);
        if (k < 3) tree(ctx, x, G, k, m, 0.8 + hash(x + 1) * 0.4); else bush(ctx, x, G, m);
      }

      ctx.save(); ctx.translate(bx, G + 4); BUILDINGS[name](ctx, env); ctx.restore();
      lamp(ctx, bx + 36, G + 7, bx);
      if (bx > 110) lamp(ctx, bx - 100, G + 7, 2);

      const rnd = mulberry(BUILDING_ORDER.indexOf(name) + 40);
      for (let x = 4; x < W - 4; x += 8 + Math.floor(rnd() * 14)) { if (rnd() > 0.8) mushroom(ctx, x, H - 1, m, x); else flower(ctx, x, H - 2, x); }
      if (n < 0.5) for (let i = 0; i < Math.round(W / 110); i++) butterfly(ctx, hash(i + 25) * W, G - 10 - hash(i + 26) * 24, m, i);
      else for (let i = 0; i < Math.round(W / 24); i++) firefly(ctx, hash(i + 31) * W, G + 8 - hash(i + 32) * 44, m, i);
    }
  };
}
