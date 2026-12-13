/* The seven buildings. Origin (0,0) = bottom centre, negative y goes up.
   env: f = animation frame, n = night amount, m = time in seconds. */

import { INK, R, E, BOX, DISC, ROOF, halo, pool, text, textWidth, hash, clamp01 } from './art.js';

const C = {
  stone: '#d9d0c0', stoneD: '#9a8f7e', stoneL: '#eee7da', wall: '#fff0c9', wallD: '#e6cf9c',
  wood: '#b07a46', woodD: '#6b4526', glass: '#8fd8f0', glow: '#ffd86b', glowL: '#fff3b8',
  red: '#e8543c', redD: '#a82f22', redL: '#ff8a70', orange: '#f28c28', orangeD: '#b8651a', orangeL: '#ffb45e',
  green: '#7ac74f', greenD: '#3f8f3f', teal: '#2fa7a0', tealD: '#1f7a76', tealL: '#6fd6cc',
  blue: '#4a90d9', blueD: '#2b5fa8', purple: '#9b7bd1', purpleD: '#6a4aa3', purpleL: '#c3a8ee',
  gold: '#ffd23f', goldD: '#d9a21b', goldL: '#fff0a0', brick: '#df8a5c', brickD: '#a85a3a', white: '#fffbee', pink: '#f58fb0'
};

/* windows and signs switch on one after another as the sun goes down */
const isLit = (env, i) => env.n > 0.46 + hash(i) * 0.4;

function lightUp(c, env, x, y, w, h, color = '#ffb94a') {
  halo(c, x + w / 2, y + h / 2, Math.max(w, h) + 3, color, 0.95);
}

function win(c, env, x, y, i, w = 6, h = 7) {
  BOX(c, x, y, w, h, C.glass);
  if (isLit(env, i)) {
    E(c, C.glow, x, y, w, h);
    E(c, C.glowL, x, y, w, Math.ceil(h / 2));
    /* someone moving inside, now and then */
    if ((Math.floor(env.m / 3) + i) % 7 === 0) E(c, '#8a5a2a', x + 1, y + h - 3, 2, 3);
  } else {
    R(c, '#d6f4fb', x + 1, y + 1, 2, 1);
    R(c, '#d6f4fb', x + 1, y + 2, 1, 1);
  }
  R(c, INK, x + Math.floor(w / 2), y, 1, h);
  R(c, INK, x, y + Math.floor(h / 2), w, 1);
  R(c, C.woodD, x - 1, y + h + 1, w + 2, 1);
  if (isLit(env, i)) lightUp(c, env, x, y, w, h);
}

function door(c, env, x, y, w, h, i) {
  BOX(c, x, y, w, h, C.wood, C.woodD);
  R(c, C.woodD, x + Math.floor(w / 2), y + 1, 1, h - 1);
  R(c, C.stoneL, x - 1, y - 2, w + 2, 1);
  R(c, C.stoneD, x - 2, y + h, w + 4, 1);
  if (isLit(env, i)) {
    E(c, C.glow, x + 1, y + 1, w - 2, 2);
    pool(c, x + w / 2, y + h + 4, w + 6, 4, '#ffb94a', 1);
  }
  R(c, C.gold, x + w - 3, y + Math.floor(h / 2) + 1, 1, 1);
}

/* neon tube sign: a barely visible outline by day, bright at night */
function neon(c, env, label, cx, y, color, i) {
  const w = textWidth(label), x = cx - Math.floor(w / 2);
  const on = env.n > 0.6 + hash(i) * 0.22;
  /* a pale painted board by day, a dark sign box once the tubes are lit */
  BOX(c, x - 2, y - 2, w + 4, 9, env.n > 0.5 ? '#5a4636' : '#f3dfb4');
  const flicker = on && env.n < 0.97 && Math.floor(env.m * 14 + i) % 3 === 0;
  if (on && !flicker) {
    halo(c, cx, y + 2, Math.ceil(w / 2) + 6, color, 0.9);
    text(c, label, x, y, color, true);
  } else {
    text(c, label, x, y, env.n > 0.5 ? '#b8a68c' : '#9a6a3e');
  }
}

function lantern(c, env, x, y, color, i) {
  R(c, INK, x, y - 2, 1, 2);
  R(c, INK, x - 2, y, 5, 5);
  if (isLit(env, i)) { E(c, color, x - 1, y + 1, 3, 3); E(c, C.glowL, x, y + 2, 1, 1); halo(c, x, y + 2, 7, color, 0.95); }
  else R(c, color, x - 1, y + 1, 3, 3);
}

function flag(c, f, x, y, col, colD) {
  for (let i = 0; i < 12; i++) {
    const dy = Math.round(Math.sin((f + i) * 0.8) * (i / 9));
    R(c, INK, x + i, y + dy - 1, 1, 9);
    R(c, col, x + i, y + dy, 1, 7);
    R(c, colD, x + i, y + dy + 5, 1, 2);
  }
}

export const BUILDINGS = {
  /* town gate: the entrance */
  gate(c, env) {
    for (const x of [-23, 10]) {
      BOX(c, x, -40, 13, 40, C.stone, C.stoneD);
      for (let j = 0; j < 6; j++) R(c, C.stoneD, x + 1 + (j % 2) * 4, -36 + j * 6, 4, 1);
      for (let i = 0; i < 3; i++) BOX(c, x + i * 5, -44, 3, 4, C.stone, C.stoneD);
      R(c, INK, x + 5, -33, 3, 7);
      if (isLit(env, x)) { E(c, C.glow, x + 6, -32, 1, 5); halo(c, x + 6, -30, 6, '#ffb94a', 0.8); }
    }
    BOX(c, -10, -30, 20, 30, C.stone, C.stoneD);
    for (const x of [-9, -4, 1, 6]) BOX(c, x, -34, 3, 4, C.stone, C.stoneD);
    /* arched double door */
    R(c, INK, -7, -18, 14, 18); R(c, INK, -5, -21, 10, 3);
    R(c, C.wood, -6, -17, 12, 17); R(c, C.wood, -4, -20, 8, 3);
    for (const x of [-4, -2, 2, 4]) R(c, C.woodD, x, -18, 1, 18);
    R(c, INK, 0, -20, 1, 20);
    R(c, C.gold, -3, -9, 2, 2); R(c, C.gold, 2, -9, 2, 2);
    neon(c, env, 'START', 0, -28, '#ff6ec7', 1);
    /* torches */
    for (const x of [-10, 9]) {
      R(c, C.woodD, x, -15, 2, 6);
      if (env.n > 0.4) {
        const h = 3 + ((env.f + (x > 0 ? 1 : 0)) % 3 === 0 ? 1 : 0);
        E(c, '#ff7b2e', x - 1, -15 - h, 4, h); E(c, '#ffd23f', x, -15 - h + 1, 2, h - 1);
        halo(c, x + 1, -17, 11, '#ff8a2e', clamp01((env.n - 0.4) * 2));
      }
    }
    /* flag */
    R(c, INK, -18, -66, 2, 22);
    R(c, C.gold, -19, -68, 4, 3);
    flag(c, env.f, -16, -65, C.gold, C.red);
  },

  /* cosy cottage */
  house(c, env) {
    BOX(c, 8, -42, 6, 14, C.brick, C.brickD);
    R(c, C.stoneD, 7, -43, 8, 2);
    ROOF(c, 0, -38, 22, 17, C.orange, C.orangeD, C.orangeL);
    BOX(c, -16, -22, 32, 22, C.wall, C.wallD);
    for (const x of [-16, 15]) R(c, C.woodD, x, -22, 1, 22);
    R(c, C.woodD, -16, -22, 32, 1);
    R(c, C.stoneD, -16, -3, 32, 3);
    door(c, env, -4, -14, 8, 14, 2);
    win(c, env, -13, -17, 3); win(c, env, 7, -17, 4);
    /* attic window */
    DISC(c, 0, -29, 4, INK);
    if (isLit(env, 5)) { DISC(c, 0, -29, 3, C.glow, true); halo(c, 0, -29, 9, '#ffb94a', 0.9); } else DISC(c, 0, -29, 3, C.glass);
    R(c, INK, 0, -32, 1, 7); R(c, INK, -3, -29, 7, 1);
    /* flower boxes */
    for (const x of [-14, 6]) {
      R(c, C.woodD, x, -8, 9, 2);
      for (let i = 0; i < 4; i++) { R(c, C.green, x + i * 2, -10, 2, 2); R(c, [C.pink, C.gold, C.red, C.white][i], x + i * 2 + (i % 2), -10, 1, 1); }
    }
    /* picket fence and sign */
    for (let x = -27; x < -17; x += 3) { R(c, INK, x - 1, -9, 3, 9); R(c, C.white, x, -8, 1, 8); }
    R(c, C.white, -28, -6, 11, 1);
    neon(c, env, 'HOME', 0, -47, '#ffb347', 6);
    lantern(c, env, 18, -16, '#ffb347', 7);
    /* chimney smoke */
    for (let i = 0; i < 4; i++) {
      const p = (env.m * 0.28 + i * 0.25) % 1;
      c.globalAlpha = 0.75 * (1 - p);
      DISC(c, Math.round(11 + Math.sin(p * 5 + i) * 2 + p * 6), Math.round(-46 - p * 20), 1 + Math.round(p * 2), env.n > 0.5 ? '#aab4e8' : '#ffffff', true);
      c.globalAlpha = 1;
    }
  },

  /* skill tower */
  tower(c, env) {
    BOX(c, -13, -20, 26, 20, C.stone, C.stoneD);
    BOX(c, -10, -40, 20, 20, C.stone, C.stoneD);
    BOX(c, -13, -49, 26, 9, C.stone, C.stoneD);
    for (let j = 0; j < 9; j++) R(c, C.stoneD, -9 + ((j * 7) % 16), -38 + j * 4, 4, 1);
    for (let i = -13; i < 12; i += 5) R(c, C.stoneD, i, -41, 3, 2);
    ROOF(c, 0, -63, 16, 14, C.teal, C.tealD, C.tealL);
    R(c, INK, 0, -70, 1, 8);
    door(c, env, -4, -13, 8, 13, 8);
    win(c, env, -12, -16, 9, 5, 6); win(c, env, 7, -16, 10, 5, 6);
    win(c, env, -3, -36, 11, 6, 9);
    for (const x of [-9, -3, 3]) {
      R(c, INK, x - 1, -47, 4, 6);
      if (isLit(env, 12 + x)) { E(c, C.glowL, x, -46, 2, 5); halo(c, x + 1, -44, 5, '#ffb94a', 0.8); } else R(c, C.blueD, x, -46, 2, 5);
    }
    for (let i = 0; i < 9; i++) { R(c, C.greenD, -13 + (i % 2), -3 - i * 3, 2, 2); if (i % 2) R(c, C.green, -11, -5 - i * 3, 2, 1); }
    /* skill crystal */
    const bob = Math.round(Math.sin(env.m * 2));
    const night = env.n > 0.55;
    halo(c, 0, -73 + bob, night ? 17 : 8, night ? '#5ef2e0' : '#ffe27a', night ? 1 : 0.8);
    for (let i = 0; i < 4; i++) { E(c, night ? '#7ff6ea' : C.gold, -i, -76 + i + bob, i * 2 + 1, 1); E(c, night ? '#31b8c9' : C.goldD, -i, -70 - i + bob, i * 2 + 1, 1); }
    E(c, '#ffffff', -1, -74 + bob, 1, 2);
    if (night) {
      /* orbiting runes */
      for (let i = 0; i < 4; i++) {
        const a = env.m * 1.3 + i * Math.PI / 2;
        E(c, '#aef9f0', Math.round(Math.cos(a) * 12), Math.round(-73 + Math.sin(a) * 4), 2, 2);
      }
      neon(c, env, 'SKILL', 0, -27, '#5ef2e0', 13);
    } else neon(c, env, 'SKILL', 0, -27, '#5ef2e0', 13);
  },

  /* project laboratory */
  lab(c, env) {
    const night = env.n > 0.55;
    BOX(c, -22, -26, 44, 26, '#e6f4e0', '#bcd9b4');
    R(c, '#bcd9b4', -22, -4, 44, 4);
    BOX(c, -23, -29, 46, 3, C.teal, C.tealD);
    /* glass dome */
    for (let j = 0; j <= 12; j++) {
      const w = Math.round(Math.sqrt(169 - (13 - j) * (13 - j)));
      R(c, INK, -w - 1, -42 + j, w * 2 + 3, 1);
      if (night) E(c, j < 6 ? '#3fcf8e' : '#62e8a4', -w, -42 + j, w * 2 + 1, 1);
      else R(c, j < 6 ? '#a9e6f7' : C.glass, -w, -42 + j, w * 2 + 1, 1);
    }
    R(c, INK, -4, -43, 9, 1);
    for (const x of [-6, 0, 6]) R(c, C.tealD, x, -40 + Math.abs(x) / 3, 1, 11 - Math.abs(x) / 3);
    E(c, '#ffffff', -8, -36, 3, 1); E(c, '#ffffff', -9, -34, 1, 2);
    if (night) halo(c, 0, -34, 24, '#4dffa6', 0.85);
    /* antenna */
    R(c, INK, 17, -45, 1, 16);
    R(c, INK, 15, -40, 5, 1);
    const blink = Math.floor(env.m * 1.6) % 2 === 0;
    if (blink && night) { E(c, '#ff6b6b', 16, -48, 3, 3); halo(c, 17, -47, 7, '#ff5050', 1); } else R(c, C.red, 16, -48, 3, 3);
    /* bubbling tank */
    BOX(c, -18, -22, 15, 15, C.blueD);
    R(c, '#bfe9ff', -17, -21, 13, 1);
    const lvl = 5 + Math.round(Math.sin(env.m * 3));
    const paint = night ? E : R;
    paint(c, '#7ee552', -18, -7 - lvl, 15, lvl);
    paint(c, '#d2ff9e', -18, -7 - lvl, 15, 1);
    for (let i = 0; i < 4; i++) { const p = (env.m * 0.6 + i * 0.27) % 1; E(c, night ? '#eaffd0' : '#ffffff', -15 + i * 3, Math.round(-9 - p * 11), 1, 1); }
    if (night) halo(c, -11, -13, 16, '#8dff5c', 0.85);
    R(c, INK, -11, -22, 1, 15);
    door(c, env, 8, -15, 9, 15, 14);
    neon(c, env, 'LAB', 1, -22, '#8dff5c', 15);
    /* flasks on the step */
    R(c, C.red, -21, -4, 2, 4); R(c, C.purple, -18, -3, 2, 3); R(c, C.white, -21, -5, 2, 1);
    for (let i = 0; i < 4; i++) {
      const p = (env.m * 0.33 + i * 0.25) % 1;
      c.globalAlpha = 1 - p;
      E(c, night ? '#a8ff7a' : '#8fd66a', Math.round(-21 + Math.sin(p * 7 + i) * 3), Math.round(-32 - p * 20), 2, 2);
      c.globalAlpha = 1;
    }
  },

  /* hall of fame */
  hall(c, env) {
    const night = env.n > 0.55;
    if (env.n > 0.7) {
      /* searchlights */
      c.globalCompositeOperation = 'lighter';
      for (const dir of [-1, 1]) {
        const lean = Math.sin(env.m * 0.5 + dir) * 16 + dir * 14;
        c.fillStyle = '#ffe9a0';
        for (let j = 0; j < 62; j++) {
          c.globalAlpha = 0.13 * (1 - j / 62) * clamp01((env.n - 0.7) * 4);
          c.fillRect(Math.round(dir * 19 + (lean * j) / 62 - j / 14), -35 - j, 2 + Math.round(j / 7), 1);
        }
      }
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
    BOX(c, -24, -4, 48, 4, C.stone, C.stoneD);
    BOX(c, -22, -8, 44, 4, C.stone, C.stoneD);
    if (night) { E(c, '#ffdf8a', -19, -30, 38, 22); halo(c, 0, -18, 28, '#ffb94a', 0.75); }
    else R(c, '#c9b48a', -19, -30, 38, 22);
    for (const x of [-20, -10, 5, 15]) { BOX(c, x, -30, 5, 22, C.wall, C.wallD); R(c, C.stoneD, x - 1, -31, 7, 2); R(c, C.stoneD, x - 1, -10, 7, 2); R(c, C.wallD, x + 2, -28, 1, 17); }
    BOX(c, -23, -36, 46, 5, C.stoneL, C.stoneD);
    ROOF(c, 0, -47, 25, 11, C.gold, C.goldD, C.goldL);
    DISC(c, 0, -42, 3, INK); DISC(c, 0, -42, 2, C.red);
    /* trophy */
    R(c, INK, -5, -23, 11, 10);
    const paint = night ? E : R;
    paint(c, C.gold, -3, -22, 7, 4); paint(c, C.goldD, -3, -19, 7, 1); paint(c, C.gold, -1, -18, 3, 3); paint(c, C.goldD, -3, -15, 7, 1);
    paint(c, C.goldL, -2, -22, 1, 3);
    R(c, C.gold, -5, -22, 2, 3); R(c, C.gold, 4, -22, 2, 3);
    for (const x of [-15, 11]) { R(c, C.red, x, -29, 4, 13); R(c, C.redL, x, -29, 1, 13); R(c, C.gold, x, -29, 4, 1); R(c, C.redD, x + 1, -17, 2, 2); }
    neon(c, env, 'FAME', 0, -55, '#ffe15a', 16);
    /* glints */
    const s = Math.floor(env.f / 2) % 6;
    const spots = [[-9, -52], [12, -49], [-18, -38], [20, -36], [0, -60], [6, -20]];
    const [gx, gy] = spots[s];
    E(c, '#ffffff', gx, gy - 1, 1, 3); E(c, '#ffffff', gx - 1, gy, 3, 1);
  },

  /* learning library */
  library(c, env) {
    BOX(c, -19, -26, 38, 26, C.brick, C.brickD);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) if ((i + j) % 2 === 0) R(c, C.brickD, -18 + i * 4, -25 + j * 4, 2, 1);
    ROOF(c, 0, -42, 23, 17, C.purple, C.purpleD, C.purpleL);
    BOX(c, -7, -36, 14, 13, C.wall, C.wallD);
    const night = env.n > 0.55;
    if (night) { DISC(c, 0, -30, 5, INK); DISC(c, 0, -30, 4, '#fff6d2', true); halo(c, 0, -30, 13, '#ffe9a8', 1); }
    else { DISC(c, 0, -30, 5, INK); DISC(c, 0, -30, 4, C.white); }
    const a = env.m * 0.5;
    E(c, INK, 0, -33, 1, 4);
    E(c, INK, Math.round(Math.cos(a) * 2), Math.round(-30 + Math.sin(a) * 2), 1, 1);
    E(c, INK, 0, -30, 1, 1);
    door(c, env, -5, -16, 10, 16, 17);
    for (const [x, id] of [[-16, 18], [8, 19]]) {
      BOX(c, x, -21, 8, 13, C.glass);
      const lit = isLit(env, id);
      if (lit) { E(c, C.glow, x, -21, 8, 13); }
      const cols = [C.red, C.blue, C.gold, C.green, C.purple, C.orange];
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 4; i++) R(c, cols[(i + row * 3 + (x < 0 ? 0 : 2)) % 6], x + i * 2, -19 + row * 6 + (i % 2), 2, 5 - (i % 2));
        R(c, C.woodD, x, -14 + row * 6, 8, 1);
      }
      if (lit) lightUp(c, env, x, -21, 8, 13);
    }
    R(c, C.wood, -22, -2, 44, 2);
    neon(c, env, 'BOOKS', 0, -49, '#c79bff', 20);
    lantern(c, env, -23, -18, '#c79bff', 21);
    lantern(c, env, 23, -18, '#c79bff', 22);
  },

  /* post office and contact terminal */
  post(c, env) {
    BOX(c, -16, -22, 32, 22, C.wall, C.wallD);
    ROOF(c, 0, -36, 21, 15, C.red, C.redD, C.redL);
    /* striped awning */
    for (let x = -16; x < 16; x += 4) { R(c, C.red, x, -22, 2, 3); R(c, C.white, x + 2, -22, 2, 3); R(c, x % 8 ? C.white : C.red, x + 1, -19, 2, 1); }
    door(c, env, -4, -13, 8, 13, 23);
    win(c, env, -13, -15, 24); win(c, env, 7, -15, 25);
    /* envelope sign */
    BOX(c, -5, -31, 10, 7, C.white);
    for (let i = 0; i < 4; i++) { R(c, C.red, -5 + i, -31 + i, 1, 1); R(c, C.red, 4 - i, -31 + i, 1, 1); }
    neon(c, env, 'POST', 0, -43, '#ff6b6b', 26);
    /* satellite dish */
    DISC(c, 12, -38, 3, C.stone); R(c, INK, 12, -35, 1, 4); R(c, C.red, 11, -39, 2, 2);
    if (env.n > 0.55) {
      const p = (env.m * 0.7) % 1;
      c.globalAlpha = 1 - p;
      for (let a = -2.4; a <= -0.7; a += 0.28) E(c, '#7fd8ff', Math.round(12 + Math.cos(a) * (4 + p * 10)), Math.round(-39 + Math.sin(a) * (4 + p * 10)), 1, 1);
      c.globalAlpha = 1;
    }
    /* mailbox */
    R(c, INK, 22, -10, 2, 10);
    BOX(c, 19, -19, 9, 8, C.blue, C.blueD);
    R(c, INK, 21, -17, 5, 1);
    const up = Math.floor(env.m / 2) % 2 === 0;
    R(c, C.red, 28, up ? -22 : -17, 3, 4);
    if (env.n > 0.55) { E(c, '#7fd8ff', 21, -15, 5, 2); halo(c, 23, -14, 8, '#7fd8ff', 0.9); }
    /* a letter takes off */
    const p = (env.m * 0.22) % 1;
    if (p < 0.8) {
      const lx = Math.round(20 + p * 8), ly = Math.round(-22 - p * 34);
      c.globalAlpha = 1 - p;
      E(c, '#ffffff', lx, ly, 5, 3); E(c, '#e8543c', lx + 2, ly + 1, 1, 1);
      c.globalAlpha = 1;
    }
  }
};

export const BUILDING_ORDER = ['gate', 'house', 'tower', 'lab', 'hall', 'library', 'post'];
export const SIZE = { widths: [50, 52, 32, 48, 52, 48, 54], heights: [68, 50, 78, 52, 58, 52, 46] };
