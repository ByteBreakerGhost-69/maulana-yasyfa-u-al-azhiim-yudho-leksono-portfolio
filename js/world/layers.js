/* Static layers, painted once per palette: far sea and islands, the hillside, and the promenade. */
import { R, px, disc, oval, dither, rng, glow, glowRect } from './gfx.js';
import { GY, SH, HZ, STOPS, WORLD_W, PAINTERS, tree, palm, bush, lampPost } from './buildings.js';
import { LIGHT } from './palette.js';

export const MARGIN = 420;
export const PARALLAX = { far: 0.18, mid: 0.5, near: 1 };
export const layerWidth = (f) => Math.ceil(f * (WORLD_W + 2 * MARGIN)) + 760;
export const LAMPS = [62, 240, 412, 575, 745, 910, 1070, 1232];
export const MID_SPOTS = { windmill: { x: 560, y: 0 } };

/* ---------- far: sea, distant islands and a quiet volcano ---------- */
export function paintFar(c, P, n, W) {
  R(c, P.sea2, 0, HZ, W, SH - HZ);
  R(c, P.sea1, 0, HZ, W, 3);
  dither(c, null, P.sea2, 0, HZ + 3, W, 3);
  dither(c, null, P.sea3, 0, HZ + 16, W, 3);
  R(c, P.sea3, 0, HZ + 19, W, SH);
  dither(c, null, P.sea4, 0, HZ + 34, W, 3);
  R(c, P.sea4, 0, HZ + 37, W, SH);
  const r = rng(7);
  for (let i = 0; i < W / 3; i++) { const y = HZ + 4 + Math.floor(r() * 40); R(c, y < HZ + 18 ? P.sea1 : P.sea2, Math.floor(r() * W), y, 2 + Math.floor(r() * 4), 1); }
  // back ridge
  for (let x = 0; x < W; x++) {
    const y = Math.round(HZ - 8 - 7 * Math.sin(x / 61) - 5 * Math.sin(x / 23 + 1) - 4 * Math.sin(x / 9.7));
    R(c, P.far1, x, y, 1, HZ - y);
  }
  // volcano
  const vx = 300, vt = HZ - 50;
  for (let x = vx - 90; x < vx + 90; x++) {
    const d = Math.abs(x - vx);
    let y = d < 7 ? vt + Math.round(d * 0.3) : Math.round(vt + 2 + Math.pow((d - 7) / 83, 0.75) * 48);
    if (y >= HZ) continue;
    R(c, x < vx - 2 ? P.far2 : P.far3, x, y, 1, HZ - y);
    if (x < vx && (x + y) % 5 === 0) px(c, P.far1, x, y + 2);
  }
  R(c, P.far3, vx - 6, vt, 13, 1);
  // front islands with tiny trees
  [[520, 60, 14], [660, 34, 9], [780, 80, 18], [140, 46, 10]].forEach(([ix, iw, ih]) => {
    for (let x = ix - iw; x < ix + iw; x++) {
      const k = 1 - Math.pow((x - ix) / iw, 2); if (k <= 0) continue;
      const y = Math.round(HZ - ih * Math.sqrt(k));
      R(c, x < ix ? P.isl1 : P.isl2, x, y, 1, HZ - y + 1);
    }
    for (let x = ix - iw + 6; x < ix + iw - 6; x += 7) { const k = 1 - Math.pow((x - ix) / iw, 2); disc(c, P.isl2, x, Math.round(HZ - ih * Math.sqrt(k)) - 1, 2); }
    R(c, P.foam, ix - iw + 2, HZ, iw * 2 - 4, 1);
  });
  if (n) {
    // a few lights on the far shore
    [[505, HZ - 3], [512, HZ - 5], [530, HZ - 2], [770, HZ - 4], [790, HZ - 6], [150, HZ - 3]].forEach(([x, y]) => px(c, LIGHT.warm, x, y));
  }
}

/* ---------- mid: the hillside behind the promenade ---------- */
const hillY = (x) => {
  const d = (x - 720) / 115;
  const dip = Math.exp(-d * d * 1.4) * 34;
  return Math.round(GY - 34 + 6 * Math.sin(x / 47) + 4 * Math.sin(x / 19 + 2) + dip);
};

function smallHouse(c, P, n, x, base, w, h, seed) {
  const r = rng(seed);
  const wall = r() < 0.5 ? 'plas2' : 'blu2', roof = r() < 0.6 ? ['roof2', 'roof3'] : ['slate2', 'slate3'];
  R(c, P[wall], x, base - h, w, h);
  R(c, P[wall === 'plas2' ? 'plas3' : 'blu3'], x + w - 2, base - h, 2, h);
  const rh = Math.round(w / 2.6);
  for (let i = 0; i < rh; i++) { const s = Math.round((rh - i) * (w / 2 + 2) / rh); R(c, P[roof[i % 3 === 2 ? 1 : 0]], x + w / 2 - (w / 2 + 2) + (w / 2 + 2 - s), base - h - rh + i, s * 2, 1); }
  for (let i = 3; i < w - 3; i += 5) R(c, n && r() < 0.7 ? P.lit2 : (n ? P.gdark2 : P.glass3), x + i, base - h + 3, 2, 3);
}

export function paintMid(c, P, n, W) {
  const r = rng(21);
  // trees on the ridge first
  for (let x = 10; x < W; x += 13 + Math.floor(r() * 10)) {
    const y = hillY(x);
    if (Math.abs(x - 720) < 110) continue;
    const s = 0.55 + r() * 0.4;
    disc(c, P.tree4, x, y - 5 * s - 4, 8 * s); disc(c, P.tree3, x - 1, y - 6 * s - 4, 6 * s);
    px(c, P.tree2, x - 3, y - 9 * s - 4);
  }
  // ground
  for (let x = 0; x < W; x++) {
    const y = hillY(x);
    R(c, P.hill2, x, y, 1, SH - y);
    px(c, P.hill1, x, y); if (x % 3) px(c, P.hill1, x, y + 1);
  }
  dither(c, null, P.hill3, 0, GY - 16, W, 2);
  R(c, P.hill3, 0, GY - 14, W, SH);
  for (let i = 0; i < W / 4; i++) { const x = Math.floor(r() * W); px(c, P.hill1, x, hillY(x) + 3 + Math.floor(r() * 8)); }
  // cliff where the hill dips to the sea
  for (let x = 640; x < 800; x++) {
    const y = hillY(x);
    if (y > GY - 14) { R(c, P.stone3, x, y, 1, SH); if ((x * 7) % 5 === 0) R(c, P.stone4, x, y + 2, 1, 6); px(c, P.stone2, x, y); }
  }
  // distant houses, a mosque and a windmill
  const spots = [60, 92, 200, 238, 300, 352, 420, 500, 900, 948, 1000, 1080, 1130, 1210, 1300, 1380, 1460];
  spots.forEach((x, i) => { const y = hillY(x) + 4; smallHouse(c, P, n, x, y, 14 + (i * 7) % 10, 9 + (i * 5) % 7, i + 3); });
  const mx = 1030, my = hillY(1030) + 3;
  R(c, P.plas2, mx - 10, my - 12, 20, 12); R(c, P.plas3, mx + 8, my - 12, 2, 12);
  for (let j = 0; j < 8; j++) { const w = Math.round(Math.sqrt(64 - j * j)); R(c, j > 5 ? P.cop1 : P.cop2, mx - w, my - 13 - j, w * 2, 1); }
  R(c, P.gold2, mx, my - 24, 1, 3);
  R(c, P.plas1, mx + 14, my - 30, 4, 30); R(c, P.cop2, mx + 13, my - 32, 6, 2); R(c, P.gold2, mx + 15, my - 35, 1, 3);
  for (let i = -7; i < 8; i += 4) R(c, n ? P.lit2 : P.glass3, mx + i, my - 8, 2, 4);
  const wx = MID_SPOTS.windmill.x, wy = hillY(wx) + 4;
  MID_SPOTS.windmill.y = wy - 26;
  for (let j = 0; j < 26; j++) { const hw = Math.round(5 - j * 0.12); R(c, j % 6 === 5 ? P.wood3 : P.wood2, wx - hw, wy - j, hw * 2, 1); R(c, P.wood3, wx + hw - 1, wy - j, 1, 1); }
  R(c, P.wood4, wx - 2, wy - 6, 4, 6);
  R(c, n ? P.lit2 : P.glass3, wx - 1, wy - 16, 2, 3);
  for (let i = 0; i < 7; i++) R(c, P.roof2, wx - 4 + i / 2, wy - 30 + i, 9 - i, 1);
}

/* ---------- near: the promenade itself ---------- */
export function paintNear(c, P, n, W) {
  const reg = { windows: [], lights: [] };
  c.save(); c.translate(MARGIN, 0);
  const x0 = -MARGIN, x1 = W - MARGIN;
  // back verge
  R(c, P.grass2, x0, GY - 12, W, 12); dither(c, null, P.grass1, x0, GY - 12, W, 2);
  // gap by the lighthouse shows sand instead
  R(c, P.path1, 724, GY - 8, 64, 8); dither(c, null, P.path2, 724, GY - 3, 64, 3);
  // trees and palms
  const r = rng(5);
  for (let x = x0 + 10; x < 60; x += 26 + Math.floor(r() * 14)) tree(c, P, x, GY - 4, 0.8 + r() * 0.6, x | 0);
  for (let x = 1250; x < x1; x += 30 + Math.floor(r() * 20)) (r() < 0.45 ? palm(c, P, x, GY - 2, 34 + Math.floor(r() * 14)) : tree(c, P, x, GY - 4, 0.8 + r() * 0.6, x | 0));
  tree(c, P, 412, GY - 4, 1.25, 41); tree(c, P, 560, GY - 4, 1.1, 43); tree(c, P, 1070, GY - 4, 1.15, 47);
  palm(c, P, 754, GY - 4, 46); palm(c, P, 884, GY - 2, 38);
  bush(c, P, 396, GY, 26); bush(c, P, 548, GY, 20); bush(c, P, 1054, GY, 28); bush(c, P, 236, GY, 18);
  // places
  STOPS.forEach((s) => PAINTERS[s.id](c, P, n, s.x, reg));
  // sidewalk
  R(c, P.path1, x0, GY, W, 7);
  for (let x = x0; x < x1; x += 10) R(c, P.path2, x, GY, 1, 7);
  R(c, P.path2, x0, GY + 3, W, 1);
  // curb + road
  R(c, P.stone1, x0, GY + 7, W, 1); R(c, P.stone2, x0, GY + 8, W, 1); R(c, P.stone3, x0, GY + 9, W, 1);
  R(c, P.cob2, x0, GY + 10, W, 15);
  for (let j = 0; j < 15; j += 3) for (let x = x0 + ((j / 3) % 2) * 3; x < x1; x += 6) { R(c, P.cob1, x, GY + 10 + j, 4, 1); R(c, P.cob3, x, GY + 12 + j, 5, 1); px(c, P.cob3, x + 4, GY + 11 + j); }
  // front verge with flowers and a low wall
  R(c, P.stone2, x0, GY + 25, W, 2); R(c, P.stone3, x0, GY + 27, W, 1);
  R(c, P.grass2, x0, GY + 28, W, SH);
  const fl = [P.fR, P.fY, P.fW, P.fP, P.fB];
  for (let i = 0; i < W / 2; i++) {
    const x = x0 + Math.floor(r() * W), y = GY + 29 + Math.floor(r() * 10);
    if (r() < 0.55) { px(c, P.grass1, x, y); px(c, P.grass3, x, y + 1); } else { px(c, P.grass3, x, y + 1); px(c, fl[i % 5], x, y); }
  }
  LAMPS.forEach((x) => lampPost(c, P, n, x, reg));
  // night lighting baked into the layer
  if (n) {
    reg.windows.forEach((w) => {
      glowRect(c, LIGHT.warm, w.x, w.y, w.w, w.h, 3, 0.16);
      if (w.ground) { c.save(); c.globalAlpha = 0.28; dither(c, null, LIGHT.warm, w.x - 2, GY, w.w + 4, 6); c.restore(); }
    });
    reg.lights.forEach((l) => {
      glow(c, l.col || LIGHT.warm, l.x, l.y, l.r, l.a || 0.24);
      if (l.pool) { c.save(); c.globalAlpha = 0.22; oval(c, LIGHT.warm, l.x, GY + 6, 15, 3); c.globalAlpha = 0.18; oval(c, LIGHT.warm, l.x, GY + 14, 20, 5); c.restore(); }
    });
  }
  c.restore();
  return reg;
}
