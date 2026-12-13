/* The town's seven places, painted once for day and once for night.
   Every painter takes (ctx, palette, isNight, centerX, registry). Base line is GY. */
import { R, px, disc, oval, dither, gable, line, text, textW, glow, rng } from './gfx.js';
import { LIGHT } from './palette.js';

export const GY = 184;          // where buildings stand
export const SH = 224;          // scene height in art pixels
export const HZ = 120;          // sea horizon
export const FEET = GY + 17;    // where the walker's feet touch the road

/* stops along the promenade, in visiting order */
export const STOPS = [
  { id: 'home', x: 150, box: [80, GY - 74, 220, GY] },
  { id: 'profile', x: 330, box: [276, GY - 100, 392, GY] },
  { id: 'skills', x: 490, box: [436, GY - 108, 516, GY] },
  { id: 'projects', x: 660, box: [592, GY - 72, 718, GY] },
  { id: 'awards', x: 830, box: [790, GY - 140, 862, GY] },
  { id: 'journey', x: 990, box: [934, GY - 80, 1046, GY] },
  { id: 'contact', x: 1150, box: [1094, GY - 124, 1212, GY] }
];
export const WORLD_W = 1300;

/* animated details other modules need to find */
export const SPOTS = {
  smoke: { x: 358, y: GY - 98 },
  cat: { x: 312, y: GY - 89 },
  fountain: { x: 150, y: GY - 28 },
  beacon: { x: 836, y: GY - 122 },
  mast: { x: 1180, y: GY - 121 },
  neon: { x: 617, y: GY - 49, w: 22, h: 10 },
  clock: { x: 990, y: GY - 67 },
  telescope: { x: 510, y: GY - 102 }
};

/* ---------- shared parts ---------- */
function text2(c, col, s, x, y) {
  const [w] = [textW(s)];
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = 5;
  text(tmp.getContext('2d'), col, s, 0, 0);
  c.save(); c.imageSmoothingEnabled = false; c.drawImage(tmp, x, y, w * 2, 10); c.restore();
}

export function win(c, P, n, x, y, w, h, reg, o = {}) {
  const lit = n && o.lit !== false;
  R(c, o.frame || P.wood3, x - 1, y - 1, w + 2, h + 2);
  if (!n) {
    R(c, P.glass2, x, y, w, h);
    R(c, P.glass1, x, y, w, Math.max(1, Math.round(h / 3)));
    R(c, P.glass3, x, y + h - Math.max(1, Math.round(h / 4)), w, Math.max(1, Math.round(h / 4)));
    if (w > 3 && h > 4) { px(c, P.white, x + 1, y + 1); px(c, P.white, x + 2, y + 1); px(c, P.white, x + 1, y + 2); }
  } else if (lit) {
    R(c, P.lit2, x, y, w, h);
    R(c, P.lit1, x + 1, y + 1, w - 2, Math.max(1, h - 3));
    R(c, P.lit3, x, y + h - 1, w, 1);
    if (reg) reg.windows.push({ x, y, w, h, ground: y + h > GY - 30 });
  } else {
    R(c, P.gdark2, x, y, w, h); R(c, P.gdark1, x, y, w, 1);
  }
  if (o.arch) { px(c, o.frame || P.wood3, x, y); px(c, o.frame || P.wood3, x + w - 1, y); }
  if (o.cross !== false) {
    R(c, o.frame || P.wood3, x + (w >> 1), y, 1, h);
    if (h > 7) R(c, o.frame || P.wood3, x, y + (h >> 1), w, 1);
  }
  if (o.sill !== false) { R(c, P.stone1, x - 2, y + h + 1, w + 4, 1); R(c, P.stone3, x - 2, y + h + 2, w + 4, 1); }
}

function flowerBox(c, P, x, y, w) {
  R(c, P.wood2, x, y, w, 3); R(c, P.wood3, x, y + 2, w, 1);
  const cols = [P.fR, P.fY, P.fP, P.fW];
  for (let i = 0; i < w; i += 2) {
    R(c, P.tree2, x + i, y - 2, 1, 2);
    px(c, cols[(i / 2 + x) % 4], x + i, y - 3 - (i % 4 === 0 ? 1 : 0));
  }
}

function door(c, P, n, x, y, w, h, col, colD, reg, arch = true) {
  R(c, P.ink, x - 1, y - 1, w + 2, h + 1);
  R(c, col, x, y, w, h);
  for (let i = 2; i < w; i += 3) R(c, colD, x + i, y + 2, 1, h - 3);
  if (arch) { R(c, P.ink, x - 1, y - 1, 2, 2); R(c, P.ink, x + w - 1, y - 1, 2, 2); }
  R(c, P.gold2, x + w - 3, y + (h >> 1), 1, 2);
  if (n) { R(c, P.lit2, x + 2, y + 1, w - 4, 2); if (reg) reg.windows.push({ x: x + 2, y: y + 1, w: w - 4, h: 2, ground: true }); }
}

function wallLamp(c, P, n, x, y, reg) {
  R(c, P.metal3, x, y, 3, 1); R(c, P.ink, x, y + 1, 3, 4); R(c, n ? LIGHT.hot : P.lamp, x + 1, y + 2, 1, 2);
  if (n && reg) reg.lights.push({ x: x + 1, y: y + 3, r: 9 });
}

function plaster(c, P, x, y, w, h, k = ['plas1', 'plas2', 'plas3'], seed = 1) {
  R(c, P[k[0]], x, y, w, h);
  const r = rng(seed);
  for (let i = 0; i < w * h / 26; i++) px(c, P[k[1]], x + Math.floor(r() * w), y + Math.floor(r() * h));
  R(c, P[k[1]], x + w - 4, y, 4, h);
  R(c, P[k[2]], x + w - 1, y, 1, h);
  R(c, P[k[2]], x, y + h - 1, w, 1);
}

function bricks(c, P, x, y, w, h) {
  R(c, P.brick1, x, y, w, h);
  const r = rng(x * 7 + y);
  for (let j = 0; j < h; j++) {
    if (j % 4 === 3) { R(c, P.brick3, x, y + j, w, 1); continue; }
    const off = (Math.floor(j / 4) % 2) * 4;
    for (let i = off; i < w; i += 8) if (j % 4 === 0) px(c, P.brick3, x + i, y + j), px(c, P.brick3, x + i, y + j + 1), px(c, P.brick3, x + i, y + j + 2);
  }
  for (let k = 0; k < w * h / 60; k++) { const bx = x + Math.floor(r() * (w - 6)), by = y + Math.floor(r() * (h / 4)) * 4; R(c, P.brick2, bx, by, 5, 3); }
  R(c, P.brick2, x + w - 4, y, 4, h); R(c, P.brick3, x + w - 1, y, 1, h);
}

/* slanted tile roof, wide at the bottom */
function tileRoof(c, P, x0, x1, yb, h, inset, k = ['roof1', 'roof2', 'roof3']) {
  for (let i = 0; i < h; i++) {
    const y = yb - h + i, sh = Math.round(inset * (1 - i / (h - 1 || 1)));
    const a = x0 + sh, b = x1 - sh;
    R(c, P[k[0]], a, y, b - a, 1);
    if (i % 4 === 3) R(c, P[k[1]], a, y, b - a, 1);
    else if (i % 4 === 2) for (let q = a + ((i >> 2) % 2) * 3; q < b; q += 6) px(c, P[k[1]], q, y);
    px(c, P[k[2]], a, y); px(c, P[k[2]], b - 1, y);
  }
  R(c, P[k[2]], x0 + inset, yb - h - 1, x1 - x0 - inset * 2, 1);
  R(c, P[k[2]], x0, yb - 1, x1 - x0, 1);
  R(c, P.ink, x0 + 1, yb, x1 - x0 - 2, 1);
}

export function tree(c, P, x, base, s = 1, seed = 3) {
  const r = rng(seed);
  const th = Math.round(14 * s), tw = Math.max(2, Math.round(3 * s));
  R(c, P.trunk, x - (tw >> 1), base - th, tw, th);
  R(c, P.trunk2, x + (tw >> 1) - 1, base - th, 1, th);
  const cy = base - th - Math.round(8 * s), rad = 10 * s;
  const blobs = [[0, 0, 1], [-0.7, 0.35, 0.75], [0.7, 0.35, 0.75], [-0.3, -0.5, 0.75], [0.4, -0.45, 0.7]];
  blobs.forEach(([dx, dy, k]) => disc(c, P.tree3, x + dx * rad, cy + dy * rad + 1, rad * k));
  blobs.forEach(([dx, dy, k]) => disc(c, P.tree2, x + dx * rad - 1, cy + dy * rad, rad * k - 1));
  blobs.forEach(([dx, dy, k]) => disc(c, P.tree1, x + dx * rad - 2, cy + dy * rad - 2, rad * k * 0.45));
  for (let i = 0; i < 14 * s; i++) px(c, P.tree3, x - rad + Math.floor(r() * rad * 2), cy - rad * 0.4 + Math.floor(r() * rad * 1.3));
  for (let i = 0; i < 8 * s; i++) px(c, P.tree1, x - rad + Math.floor(r() * rad * 1.4), cy - rad * 0.7 + Math.floor(r() * rad));
}

export function palm(c, P, x, base, h = 40) {
  for (let i = 0; i < h; i++) {
    const bend = Math.round(Math.sin(i / h * 1.6) * 6);
    R(c, i % 4 === 0 ? P.trunk2 : P.trunk, x + bend, base - i, 3, 1);
  }
  const tx = x + Math.round(Math.sin(1.6) * 6) + 1, ty = base - h;
  const fronds = [[-16, 4], [-11, -6], [-2, -9], [9, -7], [16, 3], [6, 8], [-7, 8]];
  fronds.forEach(([dx, dy]) => {
    const n = Math.max(Math.abs(dx), Math.abs(dy));
    for (let s = 0; s <= n; s++) {
      const fx = tx + Math.round(dx * s / n), fy = ty + Math.round(dy * s / n + Math.pow(s / n, 2) * 5);
      R(c, P.tree2, fx, fy, 2, 2);
      if (s % 2 === 0) px(c, P.tree3, fx, fy + 2);
      if (s % 3 === 0) px(c, P.tree1, fx, fy - 1);
    }
  });
  disc(c, P.trunk2, tx, ty + 2, 1.5); px(c, P.wood1, tx + 2, ty + 3);
}

export function bush(c, P, x, base, w = 14, flowers = true) {
  const r = rng(x);
  for (let i = 0; i < w; i += 5) disc(c, P.tree3, x + i, base - 4, 4.5);
  for (let i = 0; i < w; i += 5) disc(c, P.tree2, x + i - 1, base - 5, 3.5);
  for (let i = 0; i < w; i += 5) px(c, P.tree1, x + i - 2, base - 7);
  if (flowers) for (let i = 0; i < w / 3; i++) px(c, [P.fR, P.fW, P.fY][i % 3], x + Math.floor(r() * w) - 2, base - 3 - Math.floor(r() * 6));
}

export function lampPost(c, P, n, x, reg) {
  const b = GY + 6;
  R(c, P.ink, x - 2, b - 3, 5, 3); R(c, P.metal3, x - 1, b - 4, 3, 1);
  R(c, P.ink, x, b - 30, 1, 27); R(c, P.metal3, x + 1, b - 30, 1, 27);
  R(c, P.ink, x - 2, b - 38, 6, 1);
  R(c, P.ink, x - 3, b - 37, 8, 7); R(c, n ? LIGHT.hot : P.lamp, x - 2, b - 36, 6, 5);
  R(c, n ? LIGHT.warm : P.metal2, x - 2, b - 32, 6, 1);
  R(c, P.ink, x - 1, b - 39, 4, 1); px(c, P.ink, x + 1, b - 40);
  if (n && reg) reg.lights.push({ x: x + 1, y: b - 34, r: 16, pool: true });
}

/* ---------- 0 · Town square ---------- */
export function plaza(c, P, n, cx, reg) {
  // paving
  R(c, P.path2, cx - 74, GY - 10, 148, 10);
  for (let j = 0; j < 10; j += 3) for (let i = (j % 2) * 3; i < 148; i += 6) R(c, P.path1, cx - 74 + i, GY - 10 + j, 5, 2);
  // big shade tree
  tree(c, P, cx - 56, GY - 6, 1.9, 11);
  // bunting / string lights
  const xa = cx - 46, ya = GY - 50, xb = cx + 50, yb = GY - 44;
  for (let i = 0; i <= 96; i++) {
    const t = i / 96, y = Math.round(ya + (yb - ya) * t + Math.sin(t * Math.PI) * 7);
    px(c, P.ink, xa + i, y);
    if (i % 8 === 4) {
      if (n) { px(c, [LIGHT.hot, LIGHT.pink, LIGHT.cyan][(i / 8 | 0) % 3], xa + i, y + 1); reg && reg.lights.push({ x: xa + i, y: y + 1, r: 4, a: 0.35, col: [LIGHT.warm, LIGHT.pink, LIGHT.cyan][(i / 8 | 0) % 3] }); }
      else { const col = [P.red1, P.gold1, P.teal1, P.fP][(i / 8 | 0) % 4]; R(c, col, xa + i - 1, y + 1, 3, 2); px(c, col, xa + i, y + 3); }
    }
  }
  // fountain
  oval(c, P.stone3, cx, GY - 4, 27, 6);
  oval(c, n ? P.sea2 : P.water, cx, GY - 5, 24, 4);
  R(c, n ? P.sea1 : P.glass1, cx - 14, GY - 7, 10, 1);
  R(c, P.stone1, cx - 27, GY - 4, 55, 3); R(c, P.stone2, cx - 27, GY - 1, 55, 2); R(c, P.stone3, cx - 27, GY, 55, 1);
  for (let i = -24; i < 26; i += 7) px(c, P.stone3, cx + i, GY - 3);
  R(c, P.stone2, cx - 3, GY - 22, 6, 17); R(c, P.stone1, cx - 3, GY - 22, 2, 17); R(c, P.stone3, cx + 2, GY - 22, 1, 17);
  oval(c, P.stone3, cx, GY - 22, 10, 2); oval(c, P.stone1, cx, GY - 23, 9, 1);
  R(c, P.stone2, cx - 1, GY - 28, 3, 5); disc(c, P.stone1, cx, GY - 29, 1.5);
  // benches
  [[cx - 40, 1], [cx + 26, 0]].forEach(([bx]) => {
    R(c, P.wood2, bx, GY - 7, 14, 2); R(c, P.wood1, bx, GY - 7, 14, 1); R(c, P.wood2, bx, GY - 11, 14, 2);
    R(c, P.ink, bx + 1, GY - 5, 1, 5); R(c, P.ink, bx + 12, GY - 5, 1, 5);
  });
  // welcome sign
  const sx = cx + 42;
  R(c, P.wood3, sx + 2, GY - 32, 2, 32); R(c, P.wood3, sx + 26, GY - 32, 2, 32);
  R(c, P.ink, sx - 1, GY - 38, 32, 17); R(c, P.wood1, sx, GY - 37, 30, 15); R(c, P.wood2, sx, GY - 24, 30, 2);
  text(c, P.ink, 'PIXEL', sx + 6, GY - 35); text(c, n ? LIGHT.warm : P.red2, 'TOWN', sx + 8, GY - 29);
  if (n) reg && reg.lights.push({ x: sx + 15, y: GY - 30, r: 12, a: 0.12 });
  // planters
  [cx - 70, cx + 64].forEach((fx) => { R(c, P.stone2, fx, GY - 6, 8, 6); R(c, P.stone3, fx, GY - 1, 8, 1); bush(c, P, fx + 2, GY - 5, 6); });
}

/* ---------- 1 · Cottage (profile) ---------- */
export function cottage(c, P, n, cx, reg) {
  const x0 = cx - 46, w = 92;
  bush(c, P, x0 - 8, GY, 10);
  // chimney (behind roof)
  bricks(c, P, cx + 24, GY - 96, 8, 26); R(c, P.stone2, cx + 23, GY - 97, 10, 2); R(c, P.stone3, cx + 23, GY - 95, 10, 1);
  // ground floor
  plaster(c, P, x0, GY - 34, w, 34, undefined, 2);
  R(c, P.stone2, x0, GY - 5, w, 5); for (let i = 0; i < w; i += 6) R(c, P.stone3, x0 + i, GY - 5, 1, 5); R(c, P.stone3, x0, GY - 5, w, 1);
  // upper floor, timber framed, slight overhang
  plaster(c, P, x0 - 1, GY - 62, w + 2, 28, undefined, 5);
  R(c, P.wood3, x0 - 1, GY - 62, w + 2, 2); R(c, P.wood3, x0 - 2, GY - 35, w + 4, 2); R(c, P.wood4, x0 - 2, GY - 33, w + 4, 1);
  [x0 - 1, x0 + 20, x0 + 44, x0 + 68, x0 + w - 1].forEach((bx) => R(c, P.wood3, bx, GY - 62, 2, 28));
  // roof
  tileRoof(c, P, x0 - 6, x0 + w + 6, GY - 62, 26, 16);
  // dormer
  plaster(c, P, cx - 8, GY - 78, 16, 14, undefined, 9);
  win(c, P, n, cx - 4, GY - 75, 8, 8, reg, { sill: false });
  gable(c, [P.roof2, P.roof3], cx, GY - 87, 11, 10);
  R(c, P.ink, cx - 11, GY - 78, 22, 1);
  // upper windows with shutters
  [x0 + 6, x0 + 30, x0 + 54, x0 + 76].forEach((wx, i) => {
    if (i === 3) return;
    win(c, P, n, wx + 2, GY - 56, 10, 13, reg, { lit: i !== 2 });
    R(c, P.teal2, wx - 2, GY - 57, 3, 15); R(c, P.teal2, wx + 13, GY - 57, 3, 15);
    for (let k = 0; k < 15; k += 2) { px(c, P.teal1, wx - 1, GY - 57 + k); px(c, P.teal1, wx + 14, GY - 57 + k); }
  });
  // round window by the stairs
  disc(c, P.wood3, x0 + 81, GY - 50, 5); disc(c, n ? P.lit2 : P.glass2, x0 + 81, GY - 50, 4); px(c, n ? P.lit1 : P.white, x0 + 79, GY - 52);
  if (n && reg) reg.windows.push({ x: x0 + 78, y: GY - 53, w: 6, h: 6 });
  // ground floor: door, lamp, windows
  door(c, P, n, cx - 24, GY - 25, 14, 24, P.cop2, P.cop3, reg);
  R(c, P.ink, cx - 27, GY - 34, 20, 8); R(c, P.wood1, cx - 26, GY - 33, 18, 6); text(c, P.ink, 'HOME', cx - 25, GY - 33 + 0.5 | 0);
  wallLamp(c, P, n, cx - 7, GY - 24, reg);
  R(c, P.stone1, cx - 27, GY - 2, 20, 2);
  win(c, P, n, cx + 4, GY - 27, 30, 15, reg);
  R(c, P.wood3, cx + 14, GY - 27, 1, 15); R(c, P.wood3, cx + 24, GY - 27, 1, 15);
  flowerBox(c, P, cx + 2, GY - 9, 34);
  win(c, P, n, x0 + 6, GY - 27, 12, 13, reg);
  flowerBox(c, P, x0 + 4, GY - 11, 16);
  // mailbox + flag
  R(c, P.wood3, x0 + w + 8, GY - 12, 2, 12); R(c, P.ink, x0 + w + 5, GY - 18, 9, 7); R(c, P.red1, x0 + w + 6, GY - 17, 7, 5); R(c, P.red2, x0 + w + 6, GY - 13, 7, 1);
  R(c, P.gold2, x0 + w + 13, GY - 22, 1, 6); R(c, P.gold1, x0 + w + 13, GY - 22, 3, 2);
  bush(c, P, x0 + w + 16, GY, 8);
}

/* ---------- 2 · Observatory (skills) ---------- */
export function observatory(c, P, n, cx, reg) {
  // annex study
  const ax = cx - 52;
  plaster(c, P, ax, GY - 30, 30, 30, ['blu1', 'blu2', 'blu3'], 4);
  for (let i = 0; i < 12; i++) R(c, i % 4 === 3 ? P.slate2 : P.slate1, ax - 3 + i, GY - 41 + i, 34 - i, 1);
  R(c, P.slate3, ax - 3, GY - 30, 34, 1); R(c, P.ink, ax - 2, GY - 29, 32, 1);
  win(c, P, n, ax + 6, GY - 24, 12, 12, reg);
  bush(c, P, ax + 2, GY, 12);
  // tower: shaded cylinder of stone blocks
  const tx = cx - 22, tw = 44, top = GY - 72;
  const ramp = ['stone2', 'stone1', 'stone1', 'stone1', 'stone2', 'stone2', 'stone3', 'stone4'];
  for (let i = 0; i < tw; i++) R(c, P[ramp[Math.floor(i / tw * 8)]], tx + i, top, 1, 72);
  for (let j = 5; j < 72; j += 6) {
    for (let i = 0; i < tw; i++) if (i % 2 === 0 || i > tw * 0.6) px(c, P.stone3, tx + i, top + j);
    const off = (j / 6 % 2) * 5;
    for (let i = off + 2; i < tw - 1; i += 10) R(c, P.stone3, tx + i, top + j - 5, 1, 5);
  }
  R(c, P.stone4, tx + tw - 1, top, 1, 72);
  // cornice + balcony rail
  R(c, P.stone1, cx - 26, top - 3, 52, 3); R(c, P.stone3, cx - 26, top, 52, 1); R(c, P.ink, cx - 26, top + 1, 52, 1);
  R(c, P.metal3, cx - 27, top - 9, 54, 1);
  for (let i = -27; i <= 26; i += 4) R(c, P.metal3, cx + i, top - 9, 1, 6);
  // dome
  const dy = top - 3;
  for (let j = 0; j <= 22; j++) {
    const w = Math.floor(Math.sqrt(22 * 22 - j * j));
    const y = dy - j;
    R(c, P.cop2, cx - w, y, w * 2 + 1, 1);
    R(c, P.cop1, cx - w + 1, y, Math.max(1, Math.round(w * 0.55)), 1);
    R(c, P.cop3, cx + Math.round(w * 0.55), y, Math.max(1, w - Math.round(w * 0.55) + 1), 1);
    [-0.5, 0.5].forEach((k) => px(c, P.cop3, cx + Math.round(w * k), y));
  }
  R(c, P.ink, cx - 23, dy + 1, 47, 1);
  if (!n) {
    R(c, P.cop3, cx - 3, dy - 21, 7, 21); R(c, P.cop2, cx - 2, dy - 20, 5, 20); R(c, P.metal3, cx, dy - 21, 1, 21);
  } else {
    R(c, P.ink, cx - 3, dy - 21, 7, 21);
    R(c, P.lit3, cx - 2, dy - 4, 5, 3);
    reg && reg.lights.push({ x: cx, y: dy - 6, r: 8, a: 0.25 });
    for (let s = 0; s < 22; s++) R(c, s < 3 ? P.metal3 : P.metal2, cx + 1 + Math.round(s * 0.9), dy - 9 - s, 3, 3);
    for (let s = 0; s < 22; s += 2) px(c, P.metal1, cx + 1 + Math.round(s * 0.9), dy - 9 - s);
    R(c, P.ink, cx + 20, dy - 32, 4, 4); R(c, P.metal1, cx + 21, dy - 31, 2, 2);
  }
  // finial + flag
  R(c, P.metal3, cx, dy - 30, 1, 9); disc(c, P.gold2, cx, dy - 22, 1.5);
  R(c, P.red1, cx + 1, dy - 30, 6, 2); R(c, P.red1, cx + 1, dy - 28, 4, 1); R(c, P.red2, cx + 1, dy - 28, 1, 1);
  // plaque
  R(c, P.ink, cx - 25, GY - 64, 50, 8); R(c, P.wood1, cx - 24, GY - 63, 48, 6);
  text(c, P.ink, 'OBSERVATORY', cx - 21, GY - 63 + 0.5 | 0);
  // windows: slits + round
  win(c, P, n, cx - 15, GY - 50, 4, 11, reg, { cross: false, sill: false });
  win(c, P, n, cx + 11, GY - 50, 4, 11, reg, { cross: false, sill: false, lit: false });
  disc(c, P.stone4, cx, GY - 33, 5); disc(c, n ? P.lit2 : P.glass2, cx, GY - 33, 4);
  R(c, P.stone4, cx - 4, GY - 33, 9, 1); R(c, P.stone4, cx, GY - 37, 1, 9);
  if (n && reg) reg.windows.push({ x: cx - 3, y: GY - 36, w: 7, h: 7 });
  // star-chart mural dots around door
  [[-12, -20], [-9, -25], [10, -22], [13, -16], [8, -27]].forEach(([dx, d]) => px(c, n ? LIGHT.hot : P.gold2, cx + dx, GY + d));
  door(c, P, n, cx - 6, GY - 19, 12, 18, P.wood2, P.wood3, reg);
  R(c, P.stone1, cx - 9, GY - 2, 18, 2); R(c, P.stone2, cx - 11, GY, 22, 1);
}

/* ---------- 3 · Workshop (projects) ---------- */
export function workshop(c, P, n, cx, reg) {
  const x0 = cx - 56, w = 112, h = 50, top = GY - h;
  // sawtooth roof
  for (let k = 0; k < 3; k++) {
    const xs = x0 + k * 37 + (k ? 1 : 0), tw = k === 2 ? 38 : 37;
    for (let i = 0; i < tw; i++) {
      const hh = Math.round(14 * (1 - i / tw));
      R(c, i < 4 ? P.slate1 : (i % 9 === 0 ? P.slate3 : P.slate2), xs + i, top - hh, 1, hh);
      px(c, P.slate3, xs + i, top - hh);
    }
    R(c, P.ink, xs, top - 15, 1, 15);
    R(c, n ? P.lit2 : P.glass2, xs + 1, top - 13, 2, 12); R(c, n ? P.lit1 : P.glass1, xs + 1, top - 13, 1, 12);
    if (n && reg) reg.windows.push({ x: xs + 1, y: top - 13, w: 2, h: 12 });
  }
  // dish on the roof
  R(c, P.metal3, x0 + 98, top - 18, 1, 10); oval(c, P.metal2, x0 + 96, top - 20, 5, 3); oval(c, P.metal1, x0 + 95, top - 21, 3, 1); px(c, P.red1, x0 + 99, top - 23);
  bricks(c, P, x0, top, w, h);
  R(c, P.metal3, x0 - 1, top, w + 2, 2); R(c, P.ink, x0 - 1, top + 2, w + 2, 1);
  // roll-up door, half open
  const dx = x0 + 6;
  R(c, P.ink, dx - 1, GY - 34, 34, 34);
  for (let j = 0; j < 18; j++) R(c, j % 3 === 2 ? P.metal3 : P.metal2, dx, GY - 33 + j, 32, 1);
  R(c, n ? '#3a2a40' : '#3b3142', dx, GY - 15, 32, 15);
  if (n) { dither(c, null, P.lit3, dx, GY - 15, 32, 15); reg && reg.lights.push({ x: dx + 16, y: GY - 4, r: 14, a: 0.2 }); }
  R(c, P.wood2, dx + 3, GY - 8, 24, 2); R(c, P.wood3, dx + 4, GY - 6, 1, 6); R(c, P.wood3, dx + 25, GY - 6, 1, 6);
  R(c, n ? LIGHT.cyan : P.metal3, dx + 18, GY - 13, 6, 4); R(c, P.ink, dx + 20, GY - 9, 2, 1);
  R(c, P.gold2, dx + 6, GY - 10, 4, 2);
  // neon LAB
  R(c, P.ink, x0 + 9, GY - 51, 26, 14); R(c, '#2b2436', x0 + 10, GY - 50, 24, 12);
  text2(c, n ? LIGHT.cyan : P.neon, 'LAB', x0 + 11, GY - 49);
  // gear emblem
  const gx = x0 + 78, gy = GY - 43;
  for (let a = 0; a < 8; a++) { const an = a / 8 * Math.PI * 2; R(c, P.metal3, gx + Math.round(Math.cos(an) * 5) - 1, gy + Math.round(Math.sin(an) * 5) - 1, 2, 2); }
  disc(c, P.metal2, gx, gy, 4); disc(c, P.metal1, gx - 1, gy - 1, 1.5); disc(c, P.ink, gx, gy, 1);
  // big studio window with a robot arm and screens inside
  const wx = x0 + 52, wy = GY - 35, ww = 54, wh = 24;
  R(c, P.ink, wx - 1, wy - 1, ww + 2, wh + 2);
  if (n) { R(c, P.lit2, wx, wy, ww, wh); R(c, P.lit1, wx, wy, ww, 8); reg && reg.windows.push({ x: wx, y: wy, w: ww, h: wh, ground: true }); }
  else { R(c, P.glass2, wx, wy, ww, wh); R(c, P.glass1, wx, wy, ww, 6); R(c, P.glass3, wx, wy + wh - 5, ww, 5); }
  const sil = n ? '#5a3a48' : P.glass3;
  R(c, sil, wx + 6, wy + 16, 14, 8); line(c, sil, wx + 12, wy + 16, wx + 16, wy + 8); line(c, sil, wx + 16, wy + 8, wx + 24, wy + 10); R(c, sil, wx + 23, wy + 9, 3, 3);
  R(c, sil, wx + 32, wy + 8, 16, 11); R(c, n ? LIGHT.cyan : P.glass1, wx + 33, wy + 9, 14, 8);
  if (n) for (let k = 0; k < 4; k++) R(c, '#1f8a99', wx + 35, wy + 11 + k * 2, 4 + (k * 3) % 8, 1);
  R(c, sil, wx + 39, wy + 19, 2, 5);
  for (let i = 1; i < 4; i++) R(c, P.metal3, wx + Math.round(ww * i / 4), wy, 1, wh);
  R(c, P.metal3, wx, wy + 12, ww, 1);
  if (!n) { line(c, P.white, wx + 3, wy + 7, wx + 8, wy + 2); line(c, P.white, wx + 30, wy + 20, wx + 36, wy + 14); }
  R(c, P.stone2, wx - 2, wy + wh + 1, ww + 4, 2);
  // crates and a barrel
  R(c, P.wood3, x0 - 12, GY - 10, 10, 10); R(c, P.wood1, x0 - 11, GY - 9, 8, 8); line(c, P.wood3, x0 - 11, GY - 9, x0 - 4, GY - 2);
  R(c, P.wood3, x0 - 10, GY - 18, 8, 8); R(c, P.wood1, x0 - 9, GY - 17, 6, 6);
  R(c, P.metal3, x0 + w + 1, GY - 10, 7, 10); R(c, P.teal2, x0 + w + 2, GY - 10, 5, 10); R(c, P.metal3, x0 + w + 1, GY - 7, 7, 1);
}

/* ---------- 4 · Lighthouse (awards) ---------- */
export function lighthouse(c, P, n, cx, reg) {
  const tx = cx + 6;
  // rocks
  const r = rng(91);
  for (let i = 0; i < 14; i++) {
    const rx = cx - 40 + r() * 72, ry = GY - 3 + r() * 6, rr = 4 + r() * 5;
    disc(c, P.stone4, rx, ry, rr); disc(c, P.stone3, rx - 1, ry - 1, rr - 1); disc(c, P.stone2, rx - 2, ry - 2, rr * 0.4);
  }
  // keeper's hut
  const hx = cx - 36;
  plaster(c, P, hx, GY - 24, 28, 22, undefined, 8);
  gable(c, [P.roof1, P.roof2], hx + 14, GY - 36, 17, 12); R(c, P.roof3, hx - 3, GY - 25, 34, 1); R(c, P.ink, hx - 2, GY - 24, 32, 1);
  win(c, P, n, hx + 3, GY - 19, 8, 8, reg);
  R(c, P.ink, hx + 14, GY - 21, 12, 10); R(c, P.wood1, hx + 15, GY - 20, 10, 8);
  text(c, P.ink, 'HOF', hx + 15, GY - 19);
  R(c, P.gold2, hx + 15, GY - 14, 10, 1); px(c, P.gold1, hx + 20, GY - 13);
  // tower: tapered, striped, shaded
  const base = GY - 4, topY = GY - 112, H = base - topY;
  for (let y = topY; y < base; y++) {
    const k = (base - y) / H, hw = Math.round(14 - k * 5);
    const band = Math.floor((base - y) / 15) % 2;
    for (let i = -hw; i < hw; i++) {
      const t = (i + hw) / (hw * 2);
      let col = band ? (t > 0.72 ? P.roof3 : t < 0.2 ? P.red1 : P.roof2) : (t > 0.72 ? P.plas3 : t < 0.2 ? P.white : P.plas1);
      if (t > 0.9) col = band ? P.roof3 : P.stone3;
      px(c, col, tx + i, y);
    }
  }
  [GY - 44, GY - 78].forEach((wy) => win(c, P, n, tx - 2, wy, 4, 7, reg, { cross: false, sill: false, frame: P.ink }));
  door(c, P, n, tx - 4, GY - 16, 8, 12, P.wood2, P.wood3, reg);
  // gallery
  R(c, P.ink, tx - 16, topY - 1, 32, 3); R(c, P.metal3, tx - 15, topY - 1, 30, 1);
  R(c, P.ink, tx - 16, topY - 8, 32, 1); for (let i = -16; i <= 15; i += 3) R(c, P.ink, tx + i, topY - 8, 1, 7);
  // lamp room
  R(c, P.ink, tx - 9, topY - 20, 18, 13);
  if (n) { R(c, LIGHT.hot, tx - 8, topY - 19, 16, 11); R(c, LIGHT.warm, tx - 8, topY - 10, 16, 2); reg && reg.lights.push({ x: tx, y: topY - 14, r: 26, a: 0.3 }); }
  else { R(c, P.glass2, tx - 8, topY - 19, 16, 11); R(c, P.glass1, tx - 8, topY - 19, 16, 3); disc(c, P.gold2, tx, topY - 13, 3); px(c, P.white, tx - 1, topY - 15); }
  R(c, P.ink, tx - 3, topY - 19, 1, 11); R(c, P.ink, tx + 3, topY - 19, 1, 11);
  // cap
  for (let j = 0; j < 7; j++) { const w = Math.round(11 - j * j * 0.22); R(c, j < 2 ? P.roof3 : P.roof2, tx - w, topY - 21 - j, w * 2, 1); R(c, P.red1, tx - w + 1, topY - 21 - j, Math.max(1, w >> 1), 1); }
  R(c, P.ink, tx, topY - 32, 1, 4); disc(c, P.gold2, tx, topY - 28, 1);
  // a little flag of honour at the hut
  R(c, P.wood3, hx - 4, GY - 34, 1, 34); R(c, P.gold1, hx - 3, GY - 34, 7, 4); px(c, P.gold3, hx - 3, GY - 31); px(c, P.red2, hx, GY - 33);
}

/* ---------- 5 · Library (journey) ---------- */
export function library(c, P, n, cx, reg) {
  const x0 = cx - 52, w = 104;
  // steps
  R(c, P.stone2, x0 - 4, GY - 2, w + 8, 2); R(c, P.stone1, x0 - 4, GY - 2, w + 8, 1);
  R(c, P.stone2, x0 - 2, GY - 4, w + 4, 2); R(c, P.stone1, x0 - 2, GY - 4, w + 4, 1);
  R(c, P.stone2, x0, GY - 6, w, 2); R(c, P.stone1, x0, GY - 6, w, 1);
  // body + recessed portico
  R(c, P.stone1, x0, GY - 58, w, 52);
  R(c, P.stone2, x0 + 4, GY - 50, w - 8, 44);
  for (let j = GY - 48; j < GY - 6; j += 5) for (let i = x0 + 4 + ((j / 5) % 2) * 4; i < x0 + w - 4; i += 8) px(c, P.stone3, i, j);
  // arched windows and door between columns
  [[x0 + 20, 1], [x0 + 78, 0]].forEach(([wx], i) => {
    win(c, P, n, wx, GY - 42, 10, 26, reg, { arch: true, frame: P.stone4, lit: true });
    R(c, P.stone4, wx + 2, GY - 43, 6, 1);
  });
  // door with lit transom
  R(c, P.stone4, x0 + 44, GY - 36, 16, 30);
  door(c, P, n, x0 + 45, GY - 29, 14, 23, P.wood2, P.wood3, reg, false);
  R(c, n ? P.lit2 : P.glass2, x0 + 45, GY - 35, 14, 5); R(c, P.stone4, x0 + 52, GY - 35, 1, 5);
  if (n && reg) reg.windows.push({ x: x0 + 45, y: GY - 35, w: 14, h: 5, ground: true });
  // columns
  [x0 + 8, x0 + 33, x0 + 63, x0 + 88].forEach((colx) => {
    R(c, P.stone1, colx - 2, GY - 50, 12, 3); R(c, P.stone3, colx - 2, GY - 48, 12, 1);
    for (let i = 0; i < 8; i++) R(c, [P.white, P.stone1, P.stone1, P.stone2, P.stone1, P.stone2, P.stone3, P.stone3][i], colx + i, GY - 47, 1, 39);
    R(c, P.stone2, colx - 2, GY - 8, 12, 2); R(c, P.stone3, colx - 2, GY - 7, 12, 1);
  });
  // entablature with name
  R(c, P.stone1, x0 - 2, GY - 58, w + 4, 8); R(c, P.stone3, x0 - 2, GY - 51, w + 4, 1);
  text(c, P.stone4, 'LIBRARY', cx - 13, GY - 56);
  // pediment with a clock
  R(c, P.stone2, x0 - 4, GY - 61, w + 8, 3); R(c, P.stone3, x0 - 4, GY - 59, w + 8, 1);
  gable(c, [P.stone1, P.stone2], cx, GY - 80, 58, 19);
  gable(c, [P.stone2, P.stone2], cx, GY - 75, 46, 13);
  disc(c, P.gold3, cx, GY - 67, 7); disc(c, P.gold2, cx, GY - 67, 6); disc(c, n ? '#f6efcf' : P.white, cx, GY - 67, 5);
  [[0, -4], [4, 0], [0, 4], [-4, 0]].forEach(([a, b]) => px(c, P.ink, cx + a, GY - 67 + b));
  if (n && reg) reg.lights.push({ x: cx, y: GY - 67, r: 9, a: 0.15 });
  // potted plants and banners
  [x0 - 10, x0 + w + 4].forEach((bx) => { R(c, P.brick2, bx, GY - 7, 7, 7); R(c, P.brick3, bx, GY - 1, 7, 1); bush(c, P, bx + 2, GY - 6, 5, false); });
  [x0 + 2, x0 + w - 7].forEach((bx) => { R(c, P.fP, bx, GY - 49, 5, 14); R(c, P.slate3, bx, GY - 49, 5, 1); px(c, P.gold1, bx + 2, GY - 43); R(c, P.fP, bx, GY - 35, 2, 2); R(c, P.fP, bx + 3, GY - 35, 2, 2); });
}

/* ---------- 6 · Post office (contact) ---------- */
export function postOffice(c, P, n, cx, reg) {
  const x0 = cx - 46, w = 92, h = 46, top = GY - h;
  // radio mast (behind)
  const mx = cx + 30, mb = top - 4, mt = GY - 120;
  for (let y = mt; y < mb; y++) {
    const k = (mb - y) / (mb - mt), hw = Math.round(5 - k * 4);
    px(c, P.metal3, mx - hw, y); px(c, P.metal3, mx + hw, y);
    if ((y - mt) % 8 === 0) R(c, P.metal3, mx - hw, y, hw * 2 + 1, 1);
    if ((y - mt) % 8 < 4) px(c, P.metal2, mx - hw + Math.round(((y - mt) % 8) / 4 * hw * 2), y);
  }
  oval(c, P.metal2, mx - 7, GY - 88, 3, 5); oval(c, P.metal1, mx - 8, GY - 89, 1, 3); R(c, P.metal3, mx - 5, GY - 88, 5, 1);
  R(c, P.ink, mx, mt - 2, 1, 3);
  // body
  plaster(c, P, x0, top, w, h, ['blu1', 'blu2', 'blu3'], 6);
  R(c, P.stone2, x0, GY - 4, w, 4); R(c, P.stone3, x0, GY - 4, w, 1);
  // parapet
  R(c, P.blu2, x0 - 2, top - 6, w + 4, 6); R(c, P.blu1, x0 - 2, top - 6, w + 4, 1);
  for (let i = 0; i < w + 4; i += 8) R(c, P.blu3, x0 - 2 + i, top - 5, 1, 5);
  R(c, P.ink, x0 - 2, top, w + 4, 1);
  // flag
  R(c, P.metal3, x0 + 6, top - 26, 1, 20); R(c, P.teal1, x0 + 7, top - 26, 9, 5); R(c, P.white, x0 + 9, top - 25, 5, 3); line(c, P.teal2, x0 + 9, top - 25, x0 + 11, top - 24); line(c, P.teal2, x0 + 13, top - 25, x0 + 11, top - 24);
  // sign
  R(c, P.ink, cx - 25, top + 2, 51, 9); R(c, P.red2, cx - 24, top + 3, 49, 7);
  text(c, n ? LIGHT.hot : P.white, 'POST OFFICE', cx - 21, top + 4);
  if (n && reg) reg.lights.push({ x: cx, y: top + 6, r: 14, a: 0.12, col: LIGHT.pink });
  // awnings
  const awn = (ax, aw, ay) => {
    for (let i = 0; i < aw; i++) R(c, Math.floor(i / 4) % 2 ? P.white : P.red1, ax + i, ay, 1, 4);
    for (let i = 0; i < aw; i += 4) R(c, Math.floor(i / 4) % 2 ? P.white : P.red1, ax + i + 1, ay + 4, 2, 1);
    R(c, P.red2, ax, ay, aw, 1);
  };
  door(c, P, n, cx - 23, GY - 25, 14, 21, P.red2, '#7a2430', reg, false);
  awn(cx - 27, 22, GY - 31);
  win(c, P, n, cx - 1, GY - 25, 36, 16, reg);
  // letters and parcels behind the glass
  R(c, n ? '#c98a4a' : P.wood1, cx + 2, GY - 14, 8, 5); R(c, P.wood3, cx + 5, GY - 14, 1, 5);
  R(c, P.white, cx + 24, GY - 22, 6, 4); line(c, P.metal3, cx + 24, GY - 22, cx + 27, GY - 20); line(c, P.metal3, cx + 29, GY - 22, cx + 27, GY - 20);
  awn(cx - 3, 40, GY - 31);
  win(c, P, n, x0 + 5, GY - 25, 9, 14, reg, { lit: false });
  // mailbox
  const bx = x0 + w + 4;
  R(c, P.ink, bx - 1, GY - 17, 10, 17); R(c, P.red1, bx, GY - 16, 8, 16); R(c, P.red2, bx + 6, GY - 16, 2, 16);
  R(c, P.red2, bx - 1, GY - 18, 10, 2); R(c, P.ink, bx + 2, GY - 12, 4, 1); R(c, P.gold2, bx + 3, GY - 8, 2, 2);
  // parcels
  R(c, P.wood3, x0 - 10, GY - 8, 9, 8); R(c, P.wood1, x0 - 9, GY - 7, 7, 6); R(c, P.plas3, x0 - 6, GY - 7, 1, 6);
  R(c, P.wood3, x0 - 8, GY - 13, 6, 5); R(c, P.wood1, x0 - 7, GY - 12, 4, 3);
}

export const PAINTERS = { home: plaza, profile: cottage, skills: observatory, projects: workshop, awards: lighthouse, journey: library, contact: postOffice };
