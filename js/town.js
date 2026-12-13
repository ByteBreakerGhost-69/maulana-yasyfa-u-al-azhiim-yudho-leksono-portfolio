/* The hero town: a hillside of buildings above a canal that mirrors everything. */

import { INK, R, E, BOX, DISC, halo, pal3, getNight, hash, clamp01, mulberry } from './art.js';
import { BUILDINGS, BUILDING_ORDER, SIZE } from './buildings.js';
import { createBackdrop } from './sky.js';
import { tree, lamp, bush, flower, mushroom, butterfly, firefly, walker, cat } from './props.js';

const ROW = 102;   // height of one street with its buildings
const HEAD = 74;   // room above the top street for roofs and signs
const FOOT = 54;   // street + canal below the bottom street

/* one long street on wide screens, a stepped hill town on narrow ones */
function rowsFor(W) {
  if (W >= 388) return [[0, 1, 2, 3, 4, 5, 6]];
  if (W >= 236) return [[0, 1, 2, 3], [4, 5, 6]];
  return [[0, 1, 2], [3, 4], [5, 6]];
}
export const townHeight = (W) => HEAD + (rowsFor(W).length - 1) * ROW + FOOT;

export function createTown(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const backdrop = createBackdrop(5);
  const mirror = document.createElement('canvas'), mirrorCtx = mirror.getContext('2d', { alpha: false });
  let W = 400, H = 260, places = [], rows = [], textBottom = 0;
  const effects = [];
  let spots = [];

  function layout(w, h, keepClear) {
    W = w; H = h; textBottom = keepClear;
    canvas.width = W; canvas.height = H;
    const groups = rowsFor(W);
    rows = groups.map((ids, r) => ({ ids, G: H - FOOT - (groups.length - 1 - r) * ROW }));
    places = [];
    for (const row of rows) {
      const total = row.ids.reduce((a, i) => a + SIZE.widths[i], 0);
      const gap = Math.max(1, (W - total) / (row.ids.length + 1));
      let x = gap;
      row.gaps = [gap / 2];
      for (const i of row.ids) {
        places[i] = { x: Math.round(x + SIZE.widths[i] / 2), G: row.G, w: SIZE.widths[i], h: SIZE.heights[i] };
        x += SIZE.widths[i] + gap;
        row.gaps.push(Math.round(x - gap / 2));
      }
      row.gaps[0] = Math.round(row.gaps[0]);
      row.gapSize = gap;
    }
  }

  function ground(row, next, m) {
    const { G } = row;
    const grass = '#6dbb47';
    if (next) {
      R(ctx, grass, 0, G, W, next.G - G);
      for (let y = G + 36; y < next.G - 4; y += 7) for (let x = (y * 7) % 13; x < W; x += 17) R(ctx, '#5aa63c', x, y, 3, 1);
      /* stone terrace wall holding the upper street */
      R(ctx, INK, 0, G + 23, W, 10); R(ctx, '#b9ae9c', 0, G + 24, W, 8); R(ctx, '#d9d0c0', 0, G + 24, W, 1);
      for (let j = 0; j < 2; j++) for (let x = -(j * 6); x < W; x += 12) R(ctx, '#8d8272', x, G + 25 + j * 4, 1, 3);
      R(ctx, '#8d8272', 0, G + 28, W, 1);
      for (let x = 14; x < W; x += 33) bush(ctx, x, G + 33, m);
      for (let x = 30; x < W; x += 47) { R(ctx, '#3f8f3f', x, G + 23, 2, 6); R(ctx, '#3f8f3f', x + 2, G + 25, 1, 7); R(ctx, '#7ac74f', x - 1, G + 27, 2, 1); }
    } else R(ctx, grass, 0, G, W, FOOT);
    R(ctx, '#93d964', 0, G, W, 1);
    for (let x = 2; x < W; x += 5) R(ctx, (x * 13) % 7 < 3 ? '#8ad45e' : '#58a23a', x, G + 2 + (x % 3), 2, 1);
    /* cobbled street */
    R(ctx, '#e8c88f', 0, G + 7, W, 11);
    R(ctx, '#b98f58', 0, G + 6, W, 1); R(ctx, '#b98f58', 0, G + 18, W, 1);
    for (let j = 0; j < 3; j++) for (let x = -(j * 4); x < W; x += 11) { R(ctx, '#d4ad6c', x, G + 9 + j * 3, 7, 1); R(ctx, '#f6deaa', x + 1, G + 8 + j * 3, 4, 1); }
  }

  function streetBack(row, r, m) {
    const { G, gaps, gapSize } = row;
    gaps.forEach((x, i) => {
      const kind = (i + r * 2 + 1) % 3;
      const roomy = gapSize > 8;
      const edge = i === 0 || i === gaps.length - 1;
      if (edge || roomy || i % 2 === 0) tree(ctx, edge ? (i ? W - 7 : 7) : x, G + 1, kind, m, edge ? 1.15 : gapSize > 24 ? 1 : 0.75);
    });
  }

  function streetFront(row, r, m) {
    const { G, gaps } = row;
    gaps.forEach((x, i) => {
      if (i > 0 && i < gaps.length - 1 && i % 2 === 1) lamp(ctx, x, G + 5, i + r * 7);
      else if (i > 0 && i < gaps.length - 1) bush(ctx, x, G + 2, m);
    });
    const rnd = mulberry(21 + r);
    for (let x = 4; x < W - 4; x += 7 + Math.floor(rnd() * 10)) {
      const y = G + 21 + Math.floor(rnd() * 2);
      if (rnd() > 0.84) mushroom(ctx, x, y + 1, m, x); else flower(ctx, x, y, x);
    }
  }

  /* festival lights strung between the roofs */
  function strings(row, m) {
    const n = getNight();
    const pts = row.gaps.slice(1, -1);
    for (let s = 0; s + 1 < pts.length; s += 2) {
      const a = pts[s], b = pts[s + 1], y = row.G - 34;
      for (let x = a; x <= b; x++) {
        const u = (x - a) / (b - a || 1), yy = Math.round(y + Math.sin(u * Math.PI) * 9);
        R(ctx, '#3b2416', x, yy, 1, 1);
        if ((x - a) % 9 === 4) {
          const col = ['#ff6b6b', '#ffd86b', '#62f3e0', '#c79bff'][Math.floor((x - a) / 9) % 4];
          if (n > 0.55 + hash(x) * 0.25) { const tw = Math.sin(m * 3 + x) > -0.7; E(ctx, tw ? col : '#fff6cf', x - 1, yy + 1, 2, 3); halo(ctx, x, yy + 2, 6, col, tw ? 1 : 0.4); }
          else R(ctx, col, x - 1, yy + 1, 2, 2);
        }
      }
    }
  }

  function canal(m) {
    const n = getNight();
    const top = H - FOOT + 24, depth = H - top;
    R(ctx, '#9a8f7e', 0, top - 3, W, 4);
    R(ctx, '#d9d0c0', 0, top - 3, W, 1);
    for (let x = 0; x < W; x += 9) R(ctx, '#6f6558', x, top - 2, 1, 3);
    R(ctx, INK, 0, top + 1, W, 1);
    const water = top + 2;
    /* mirror the town above, rippling */
    /* copy the strip once: reading a canvas while drawing on it is costly */
    const from = H - FOOT + 4;
    const top0 = Math.max(0, Math.round(from - (depth - 3) * 2.1)), tall = from - top0 + 1;
    if (mirror.width !== W || mirror.height !== tall) { mirror.width = W; mirror.height = tall; }
    mirrorCtx.drawImage(canvas, 0, top0, W, tall, 0, 0, W, tall);
    for (let j = 0; water + j < H; j++) {
      const sy = Math.max(0, Math.round(from - j * 2.1) - top0);
      const dx = Math.round(Math.sin(j * 0.85 + m * 2.2) * (0.6 + j * 0.07));
      ctx.drawImage(mirror, 0, sy, W, 1, dx, water + j, W, 1);
      if (dx > 0) ctx.drawImage(mirror, 0, sy, 1, 1, 0, water + j, dx, 1);
      if (dx < 0) ctx.drawImage(mirror, W - 1, sy, 1, 1, W + dx, water + j, -dx, 1);
    }
    for (let j = 0; water + j < H; j++) {
      ctx.globalAlpha = 0.42 + (j / depth) * 0.34;
      ctx.fillStyle = pal3('#3f9fd8', '#6a3f86', '#0a1440');
      ctx.fillRect(0, water + j, W, 1);
    }
    ctx.globalAlpha = 1;
    /* glints */
    const glint = pal3('#e8fbff', '#ffc9a0', '#8aa6ff');
    ctx.fillStyle = glint;
    const count = Math.round(W / 9);
    for (let i = 0; i < count; i++) {
      const y = water + 2 + Math.floor(hash(i + 60) * (depth - 5));
      const x = Math.round((hash(i) * W + m * (3 + (i % 4))) % W);
      if (Math.sin(m * 2 + i * 1.9) > 0.1) ctx.fillRect(x, y, 2 + (i % 4), 1);
    }
    /* moon on the water */
    if (n > 0.6) {
      const mx = Math.round(W * 0.09);
      for (let j = 1; water + j < H; j += 2) { const w = 3 + ((j * 7 + Math.floor(m * 6)) % 9); E(ctx, j < 8 ? '#f4f6ff' : '#aab8f0', mx - Math.round(w / 2) + Math.round(Math.sin(j + m * 3) * 2), water + j, w, 1); }
    }
    /* lily pads and a duck by day, floating candles by night */
    for (let i = 0; i < Math.max(3, Math.round(W / 90)); i++) {
      const x = Math.round(hash(i + 80) * (W - 20) + 10), y = water + 8 + Math.floor(hash(i + 81) * (depth - 16)) + Math.round(Math.sin(m + i) * 0.7);
      if (n < 0.55) {
        R(ctx, '#3f8f3f', x - 4, y, 9, 2); R(ctx, '#7ac74f', x - 3, y - 1, 6, 1);
        if (i % 2 === 0) { R(ctx, '#f58fb0', x - 1, y - 3, 3, 2); R(ctx, '#ffd23f', x, y - 3, 1, 1); }
      } else {
        R(ctx, '#8a3f5e', x - 3, y, 7, 2); E(ctx, '#ff9ac0', x - 2, y - 2, 5, 2); E(ctx, '#fff6cf', x, y - 4, 1, 2);
        halo(ctx, x, y - 2, 11, '#ff9a5c', 1);
      }
    }
    if (n < 0.55) {
      const span = W + 30, raw = (m * 5) % (span * 2), dir = raw < span ? 1 : -1;
      const x = Math.round((dir > 0 ? raw : span * 2 - raw) - 15), y = water + 9 + Math.round(Math.sin(m * 3) * 0.6);
      R(ctx, INK, x - 5, y - 4, 11, 6); R(ctx, '#ffffff', x - 4, y - 3, 9, 4);
      R(ctx, INK, x + dir * 4 - 3, y - 8, 6, 6); R(ctx, '#ffd23f', x + dir * 4 - 2, y - 7, 4, 4);
      R(ctx, INK, x + dir * 4, y - 6, 1, 1); R(ctx, '#f28c28', x + dir * 7 - 1, y - 5, 3, 2);
      R(ctx, pal3('#e8fbff', '#ffc9a0', '#8aa6ff'), x - dir * 10 - 2, y + 1, 5, 1);
    }
  }

  function drawEffects(m) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i];
      const age = m - e.at;
      if (age > 1.6 || age < 0) { effects.splice(i, 1); continue; }
      const p = age / 1.6;
      ctx.globalAlpha = 1 - p * p;
      if (e.type === 'heart') {
        const x = e.x, y = Math.round(e.y - p * 22);
        E(ctx, '#ff5c8a', x - 3, y, 3, 3); E(ctx, '#ff5c8a', x + 1, y, 3, 3); E(ctx, '#ff5c8a', x - 3, y + 2, 7, 2); E(ctx, '#ff5c8a', x - 1, y + 4, 3, 2); E(ctx, '#ffffff', x - 2, y + 1, 1, 1);
      } else if (e.type === 'splash') {
        const r = Math.round(3 + p * 18);
        E(ctx, '#e8fbff', e.x - r, e.y, 4, 1); E(ctx, '#e8fbff', e.x + r - 4, e.y, 4, 1);
        const jump = Math.sin(Math.min(1, age / 0.9) * Math.PI) * 18;
        if (age < 0.9) { E(ctx, '#ff9a3c', e.x - 3, Math.round(e.y - jump), 7, 4); E(ctx, '#ffd23f', e.x - 5, Math.round(e.y - jump) + 1, 2, 2); E(ctx, INK, e.x + 2, Math.round(e.y - jump) + 1, 1, 1); }
      } else {
        const night = getNight() > 0.5;
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * 6.283 + hash(k), d = 4 + age * (14 + hash(k + 2) * 16);
          E(ctx, night ? '#e8ff8a' : ['#ffd8e6', '#f7a8c4', '#ffffff'][k % 3], Math.round(e.x + Math.cos(a) * d), Math.round(e.y + Math.sin(a) * d * 0.7 + age * age * 12), 2, 2);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  function draw(m, hover) {
    const f = Math.floor(m * 9);
    const n = getNight();
    const env = { f, n, m };
    const G0 = rows[0].G;
    const narrow = W < 300;
    const sun = { x: Math.round(W * (narrow ? 0.87 : 0.875)), y: Math.max(26, Math.round(narrow ? 30 : G0 - 118)) };
    const moon = { x: Math.round(W * (narrow ? 0.13 : 0.11)), y: Math.max(28, Math.round(narrow ? 34 : G0 - 122)) };
    backdrop.draw(ctx, { W, H, G: G0, m, f, sun, moon, aurora: true, balloon: narrow ? 0 : Math.max(30, G0 - 150), lanterns: Math.round(W / 34) });
    spots = [];
    if (n < 0.45) spots.push({ type: 'sky', x: sun.x, y: sun.y, r: 18 });
    else if (n > 0.8) spots.push({ type: 'sky', x: moon.x, y: moon.y, r: 18 });

    rows.forEach((row, r) => {
      ground(row, rows[r + 1], m);
      streetBack(row, r, m);
      strings(row, m);
      for (const i of row.ids) {
        const p = places[i];
        ctx.save();
        ctx.translate(p.x, p.G + 4 - (hover === i ? 2 : 0));
        BUILDINGS[BUILDING_ORDER[i]](ctx, env);
        ctx.restore();
      }
      streetFront(row, r, m);
    });

    /* the town cat: on the path by day, keeping watch from the garden fence at night */
    const house = places[1];
    const catX = n > 0.55 ? house.x - 23 : house.x + 24, cy = n > 0.55 ? house.G - 4 : house.G + 14;
    cat(ctx, catX, cy, m, n > 0.55 ? 1 : -1);
    spots.push({ type: 'cat', x: catX, y: cy - 7, r: 10 });

    /* townsfolk */
    rows.forEach((row, r) => {
      const span = W + 40;
      const a = ((m * 9 + r * 130) % span) - 20;
      walker(ctx, Math.round(a), row.G + 17, m, r, 1);
      if (W > 300 || r) walker(ctx, Math.round(W + 20 - ((m * 6.5 + r * 90 + 170) % span)), row.G + 16, m, r + 1, -1);
    });

    const G = rows[rows.length - 1].G;
    if (n < 0.5) {
      for (let i = 0; i < Math.round(W / 80); i++) butterfly(ctx, hash(i + 5) * W, G - 8 - hash(i + 6) * 30, m, i);
      /* blossom petals on the breeze */
      for (let i = 0; i < Math.round(W / 18); i++) {
        const p = (m * (0.05 + hash(i) * 0.04) + hash(i + 1)) % 1;
        const x = Math.round((hash(i + 2) * W + p * 70 + Math.sin(m * 2 + i) * 4) % W), y = Math.round(G0 - 70 + p * (G - G0 + 84));
        R(ctx, i % 3 ? '#ffc2d8' : '#ffffff', x, y, 2, 1); R(ctx, '#f7a8c4', x + 1, y + 1, 1, 1);
      }
    }

    canal(m);

    if (n > 0.65) {
      ctx.globalAlpha = clamp01((n - 0.65) * 3);
      for (let i = 0; i < Math.round(W / 24); i++) firefly(ctx, hash(i + 11) * W, H - 4 - hash(i + 12) * (H - G0 - 6), m, i);
      ctx.globalAlpha = 1;
    }
    spots.push({ type: 'water', x: 0, y: H - FOOT + 28, w: W, h: FOOT - 28 });
    for (const row of rows) for (const x of [7, W - 7]) spots.push({ type: 'tree', x, y: row.G - 22, r: 14 });

    /* hovered building gets a bouncing pointer */
    if (hover >= 0 && places[hover]) {
      const p = places[hover];
      const ay = Math.round(p.G - p.h - 10 + Math.sin(m * 7) * 2), ax = p.x;
      E(ctx, INK, ax - 6, ay - 1, 13, 5); E(ctx, INK, ax - 4, ay + 4, 9, 2); E(ctx, INK, ax - 2, ay + 6, 5, 2); E(ctx, INK, ax, ay + 8, 1, 1);
      E(ctx, '#ffd23f', ax - 5, ay, 11, 3); E(ctx, '#ffd23f', ax - 3, ay + 3, 7, 2); E(ctx, '#ffd23f', ax - 1, ay + 5, 3, 2); E(ctx, '#fff6cf', ax - 4, ay + 1, 3, 1);
    }
    drawEffects(m);
  }

  return {
    layout, draw,
    get places() { return places; },
    hit(x, y, m, probe) {
      const s = spots.find((q) => (q.r ? (x - q.x) ** 2 + (y - q.y) ** 2 <= q.r * q.r : x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h));
      if (!s) return null;
      if (probe) return s.type;
      if (s.type === 'cat') effects.push({ type: 'heart', x: s.x, y: s.y - 12, at: m });
      else if (s.type === 'water') effects.push({ type: 'splash', x: Math.round(x), y: Math.round(y), at: m });
      else if (s.type === 'tree') effects.push({ type: 'burst', x: s.x, y: s.y, at: m });
      return s.type;
    }
  };
}
