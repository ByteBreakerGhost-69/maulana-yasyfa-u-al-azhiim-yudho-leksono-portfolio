/* Everything that moves: the walker, Byte the helper bot, the cat, sky life and particles. */
import { mk, R, px, disc, oval, spr, rng, glow, line } from './gfx.js';
import { LIGHT } from './palette.js';

/* ---------- Maulana, the walker (12 x 20) ---------- */
const BODY = [
  '....hhhh....',
  '...hhhhhhh..',
  '..hhhhhhhhh.',
  '..hhhsssshh.',
  '..hhsssesss.',
  '..hhsssssss.',
  '...hssssSs..',
  '....sSSS....',
  '..oottttttt.',
  '.oootttttttT',
  '.oootttttTt.',
  '.ooottttttt.',
  '..ootttttsS.',
  '...TTTTTTT..'
];
const LEGS = {
  stride: ['...ppppppp..', '..pPP...pp..', '..pP.....pp.', '.pP......pp.', '.ww.......ww'],
  stride2: ['...ppppppp..', '..pp...PPp..', '..pp....PPp.', '.pp.....PPp.', '.ww.......ww'],
  pass: ['...ppppppp..', '....ppPp....', '....ppPp....', '....ppPp....', '....wwww....'],
  stand: ['...ppppppp..', '...pp..Pp...', '...pp..Pp...', '...pp..Pp...', '..www.www...']
};
const WALKER = {
  day: { h: '#2a1c2c', s: '#d99b6d', S: '#b37550', e: '#1b1220', t: '#2fa596', T: '#1f7068', o: '#ff8a3d', p: '#2f3560', P: '#232849', w: '#f4f1ea' },
  night: { h: '#160f1c', s: '#a2768b', S: '#7d5671', e: '#0a0712', t: '#1f6f78', T: '#164a55', o: '#c66a3c', p: '#202447', P: '#171a36', w: '#a9acd4' }
};

export function drawWalker(c, x, y, { dir = 1, frame = 0, moving = false, night = false, t = 0 }) {
  const pal = night ? WALKER.night : WALKER.day;
  const legs = !moving ? LEGS.stand : [LEGS.stride, LEGS.pass, LEGS.stride2, LEGS.pass][frame % 4];
  const bob = moving && frame % 2 === 1 ? -1 : 0;
  oval(c, 'rgba(20,14,30,.28)', x, y + 20, 6, 1.5);
  const blink = !moving && (t % 4.2) < 0.13;
  const body = blink ? BODY.map((r, i) => i === 4 ? r.replace('e', 's') : r) : BODY;
  spr(c, body, pal, x - 6, y + bob, dir < 0);
  spr(c, legs, pal, x - 6, y + 14 + (moving ? 0 : 0), dir < 0);
  if (night) {
    const lx = x + dir * 7, ly = y + 12 + bob;
    R(c, '#0a0a1c', lx - 1, ly - 1, 3, 1); R(c, '#0a0a1c', lx - 1, ly, 3, 4); R(c, LIGHT.hot, lx, ly + 1, 1, 2);
    glow(c, LIGHT.warm, lx, ly + 2, 14 + Math.sin(t * 9) * 0.6, 0.3);
  }
}

/* ---------- Byte, the helper bot (9 x 8) ---------- */
const BOT = [
  '....y....',
  '....m....',
  '.MMMMMMM.',
  'MmdddddmM',
  'MmdcdcdmM',
  'MmdddddmM',
  '.MMMMMMM.',
  '..M...M..'
];
export function drawBot(c, x, y, { t = 0, night = false, dir = 1 }) {
  const pal = night
    ? { m: '#a7b2e0', M: '#6f7aa8', d: '#0d1030', c: '#62f7ff', y: (t % 1.2) < 0.6 ? '#ff63cc' : '#62f7ff' }
    : { m: '#f1f5fb', M: '#9eabc0', d: '#1b2440', c: '#36d9e6', y: (t % 1.2) < 0.6 ? '#ff8a3d' : '#ffd84a' };
  const blink = (t % 3.1) < 0.12;
  const rows = blink ? BOT.map((r, i) => i === 4 ? 'Mmdddddm M'.replace(' ', '') : r) : BOT;
  spr(c, rows, pal, x - 4, y, dir < 0);
  const f = Math.floor(t * 12) % 2;
  px(c, f ? '#ffd84a' : '#ff8a3d', x - 2, y + 8); px(c, f ? '#ff8a3d' : '#ffd84a', x + 2, y + 8);
  if (night) glow(c, LIGHT.cyan, x, y + 4, 9, 0.18);
  oval(c, 'rgba(20,14,30,.16)', x, y + 26, 3, 1);
}

/* ---------- the cat on the cottage roof ---------- */
const CAT = ['......O.O.', '......OOO.', '......eOe.', '.oooooOOO.', 'ooOoOoooo.', '.oooooooo.', '.O.O..O.O.'];
const CAT_SLEEP = ['..........', '..........', '......O.O.', '..oooooOOO', '.ooOoOooOO', 'oooooooooo', '.oooooooo.'];
export function drawCat(c, x, y, t, night) {
  const pal = night ? { o: '#7a5a78', O: '#5a4060', e: '#ffd84a' } : { o: '#f2a347', O: '#c4742c', e: '#3d8a3a' };
  if (night) {
    spr(c, CAT_SLEEP, pal, x, y);
    const z = (t * 0.6) % 3;
    if (z < 2) { const zy = y - 3 - Math.floor(z * 3); px(c, '#d5daf6', x + 8 + Math.floor(z), zy); px(c, '#d5daf6', x + 9 + Math.floor(z), zy); px(c, '#d5daf6', x + 8 + Math.floor(z), zy + 1); px(c, '#d5daf6', x + 9 + Math.floor(z), zy + 1); }
    return;
  }
  const look = (t % 6) < 0.15;
  spr(c, look ? CAT.map((r, i) => i === 2 ? '......OOO.' : r) : CAT, pal, x, y);
  const tail = Math.sin(t * 2.2) > 0;
  px(c, pal.o, x, tail ? y + 3 : y + 5);
}

/* ---------- clouds ---------- */
export function makeCloud(seed, P, night) {
  const r = rng(seed);
  const w = 26 + Math.floor(r() * 26), h = 14;
  const [c, x] = mk(w + 4, h + 4);
  const blobs = [];
  for (let i = 0; i < 4 + Math.floor(r() * 3); i++) blobs.push([4 + r() * (w - 8), 6 + r() * 4, 3 + r() * 5]);
  blobs.forEach(([bx, by, br]) => disc(x, P.cloud3, bx + 1, by + 1, br));
  blobs.forEach(([bx, by, br]) => disc(x, P.cloud2, bx, by, br));
  blobs.forEach(([bx, by, br]) => disc(x, P.cloud1, bx - 1, by - 1, br * 0.6));
  x.clearRect(0, h - 1, w + 4, 6);
  R(x, P.cloud3, 2, h - 2, w - 2, 1);
  if (night) blobs.forEach(([bx, by, br]) => px(x, '#9aa3e0', Math.round(bx + br * 0.5), Math.round(by - br + 1)));
  return c;
}

/* ---------- stars, milky way ---------- */
export function makeStars() {
  const r = rng(77), stars = [], milky = [];
  for (let i = 0; i < 170; i++) stars.push({ x: Math.floor(r() * 720), y: Math.floor(r() * 150), p: r() * 6.28, s: 0.6 + r() * 2.2, big: r() < 0.08 });
  for (let i = 0; i < 420; i++) { const u = r(); const spread = (r() - 0.5) * 34 * (0.4 + r()); milky.push({ x: Math.floor(u * 720), y: Math.floor(20 + u * 70 + spread), c: r() < 0.5 ? '#3a4a8a' : (r() < 0.6 ? '#5462a8' : '#7d8ad0') }); }
  return { stars, milky };
}
export function drawStars(c, data, VW, yTop, yBot, t, k) {
  if (k <= 0) return;
  c.save(); c.globalAlpha = Math.min(1, k) * 0.55;
  data.milky.forEach((m) => { const y = yTop + m.y; if (m.x < VW && y < yBot) px(c, m.c, m.x, y); });
  c.restore();
  data.stars.forEach((s, i) => {
    if (s.x >= VW || i / data.stars.length > k) return;
    const y = yTop + s.y; if (y >= yBot - 4) return;
    const tw = Math.sin(t * s.s + s.p);
    const col = tw > 0.6 ? '#ffffff' : tw > -0.2 ? '#cfd8ff' : '#7f8bd0';
    px(c, col, s.x, y);
    if (s.big && tw > 0.3) { px(c, '#9fb0ff', s.x - 1, y); px(c, '#9fb0ff', s.x + 1, y); px(c, '#9fb0ff', s.x, y - 1); px(c, '#9fb0ff', s.x, y + 1); }
  });
}

/* ---------- birds (day) ---------- */
export function drawBirds(c, VW, yBase, t) {
  const cycle = 26, ph = (t % cycle) / cycle;
  if (ph > 0.6) return;
  const x0 = -30 + ph / 0.6 * (VW + 60);
  [[0, 0], [-7, 3], [-13, -2], [-19, 4]].forEach(([dx, dy], i) => {
    const x = Math.round(x0 + dx), y = Math.round(yBase + dy + Math.sin(t * 1.5 + i) * 2);
    const up = Math.floor(t * 6 + i) % 2;
    px(c, '#2b2a44', x, y); px(c, '#2b2a44', x - 1, y - up); px(c, '#2b2a44', x + 1, y - up);
    px(c, '#2b2a44', x - 2, y - 1 + up * 0); px(c, '#2b2a44', x + 2, y - 1);
  });
}

/* ---------- fireflies (night) ---------- */
const FLIES = Array.from({ length: 30 }, (_, i) => ({ a: i * 2.39, b: i * 1.13, sp: 0.3 + (i % 7) * 0.06, r: 18 + (i % 5) * 9 }));
export function drawFireflies(c, camX, VW, oy, GY, t, k) {
  if (k <= 0) return;
  FLIES.forEach((f, i) => {
    if (i / FLIES.length > k) return;
    const span = VW + 40;
    const x = ((f.a * 97 + Math.sin(t * f.sp + f.a) * f.r + t * 3) % span + span) % span - 20;
    const y = oy + GY - 30 + Math.sin(t * f.sp * 1.3 + f.b) * 22 + (i % 3) * 10;
    const on = Math.sin(t * 2 + f.a * 3) > -0.3;
    if (!on) return;
    glow(c, '#d8ff7a', x, y, 3, 0.22);
    px(c, '#f4ffb0', x, y);
  });
}

/* ---------- chimney smoke ---------- */
export function drawSmoke(c, x, y, t, night) {
  for (let i = 0; i < 7; i++) {
    const life = ((t * 0.5 + i / 7) % 1);
    const sx = x + Math.sin(life * 5 + i) * 2 + life * 10, sy = y - life * 30;
    const rr = 1 + life * 3;
    c.save(); c.globalAlpha = (1 - life) * (night ? 0.35 : 0.6);
    disc(c, night ? '#6a70a8' : '#f1f1f4', sx, sy, rr);
    c.restore();
  }
}

/* ---------- fountain spray ---------- */
export function drawSpray(c, x, y, t, night) {
  const col = night ? '#8fb0f0' : '#d4f4ff';
  for (let i = 0; i < 10; i++) {
    const life = (t * 0.9 + i / 10) % 1, side = i % 2 ? 1 : -1;
    const dx = side * life * 10, dy = -6 * Math.sin(life * Math.PI) + life * life * 16;
    px(c, col, x + dx, y + dy);
  }
  px(c, night ? '#c7d6ff' : '#ffffff', x, y - 2);
}

/* ---------- sailboat on the far sea ---------- */
export function drawBoat(c, x, y, night, t) {
  const b = Math.round(Math.sin(t * 1.4));
  R(c, night ? '#3a2b40' : '#8f5a3a', x - 6, y + b, 13, 2); R(c, night ? '#2a1f30' : '#6e4024', x - 5, y + 2 + b, 11, 1);
  R(c, night ? '#6f7aa8' : '#4b2b1a', x, y - 12 + b, 1, 12);
  for (let i = 0; i < 10; i++) R(c, night ? '#8f96d0' : '#fffaf0', x + 1, y - 11 + i + b, Math.round(i * 0.6) + 1, 1);
  for (let i = 0; i < 6; i++) R(c, night ? '#b4477a' : '#ff6159', x - Math.round(i * 0.6) - 1, y - 7 + i + b, Math.round(i * 0.6) + 1, 1);
  if (night) { px(c, '#fff3c4', x + 5, y - 1 + b); glow(c, '#ffcf6e', x + 5, y - 1 + b, 5, 0.3); }
}

/* ---------- windmill blades ---------- */
export function drawBlades(c, x, y, t, P) {
  for (let k = 0; k < 4; k++) {
    const a = t + k * Math.PI / 2, ex = x + Math.cos(a) * 13, ey = y + Math.sin(a) * 13;
    line(c, P.wood3, x, y, ex, ey);
    const nx = -Math.sin(a), ny = Math.cos(a);
    for (let s = 4; s <= 12; s += 2) px(c, P.plas1, Math.round(x + Math.cos(a) * s + nx * 2), Math.round(y + Math.sin(a) * s + ny * 2));
  }
  disc(c, P.wood4, x, y, 1.2);
}

/* ---------- selection brackets ---------- */
export function drawBrackets(c, x0, y0, x1, y1, t, col) {
  const b = Math.round(Math.sin(t * 6)) + 1, L = 4;
  const corners = [[x0 - b, y0 - b, 1, 1], [x1 + b, y0 - b, -1, 1], [x0 - b, y1 + b, 1, -1], [x1 + b, y1 + b, -1, -1]];
  corners.forEach(([x, y, sx, sy]) => {
    for (let i = 0; i < L; i++) { px(c, '#0a0a1c', x + sx * i + 1, y + 1); px(c, '#0a0a1c', x + 1, y + sy * i + 1); }
    for (let i = 0; i < L; i++) { px(c, col, x + sx * i, y); px(c, col, x, y + sy * i); }
  });
}
