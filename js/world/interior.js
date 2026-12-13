/* A small painted interior shown at the top of each room. The window shows the current sky. */
import { R, px, disc, oval, dither, line, text, glow } from './gfx.js';
import { DAY, NIGHT, LIGHT, SKY } from './palette.js';

const W = 192, H = 56;

function shelf(c, P, x, y, w, rows, seed) {
  R(c, P.wood3, x, y, w, rows * 9 + 2);
  const cols = [P.red1, P.teal1, P.gold2, P.fP, P.slate1, P.brick1, P.cop2];
  for (let r = 0; r < rows; r++) {
    R(c, P.wood2, x + 1, y + 1 + r * 9, w - 2, 8);
    let bx = x + 2;
    while (bx < x + w - 3) { const bw = 2 + ((bx * 7 + r * 3 + seed) % 2); R(c, cols[(bx + r * 5 + seed) % cols.length], bx, y + 3 + r * 9 + ((bx + r) % 3 === 0 ? 1 : 0), bw, 6 - ((bx + r) % 3 === 0 ? 1 : 0)); bx += bw + ((bx % 5) === 0 ? 1 : 0); }
    R(c, P.wood1, x + 1, y + 9 + r * 9, w - 2, 1);
  }
}

function windowView(c, P, n, x, y, w, h) {
  R(c, P.wood3, x - 2, y - 2, w + 4, h + 4);
  const ramp = n ? SKY.night : SKY.day;
  for (let j = 0; j < h; j++) R(c, ramp[Math.min(7, Math.floor(j / h * 8))], x, y + j, w, 1);
  if (n) { [[3, 3], [9, 6], [14, 2], [20, 8], [6, 10]].forEach(([a, b]) => a < w && b < h && px(c, '#ffffff', x + a, y + b)); disc(c, '#f6f3df', x + w - 6, y + 5, 3); }
  else { disc(c, '#ffe27a', x + w - 6, y + 5, 3); R(c, '#ffffff', x + 3, y + 8, 7, 2); R(c, '#ffffff', x + 5, y + 7, 4, 1); }
  R(c, n ? '#1a4350' : '#7fbf57', x, y + h - 4, w, 4);
  R(c, P.wood3, x + (w >> 1), y, 1, h); R(c, P.wood3, x, y + (h >> 1), w, 1);
  R(c, P.stone1, x - 3, y + h + 2, w + 6, 2);
}

const ROOMS = {
  profile(c, P, n) {
    windowView(c, P, n, 20, 12, 26, 22);
    shelf(c, P, 150, 8, 30, 4, 1);
    // desk with a laptop and a plant
    R(c, P.wood2, 62, 34, 62, 3); R(c, P.wood3, 64, 37, 3, 15); R(c, P.wood3, 119, 37, 3, 15);
    R(c, '#2b2436', 76, 23, 22, 11); R(c, n ? LIGHT.cyan : '#7fd6e6', 78, 25, 18, 7); R(c, '#2b2436', 72, 33, 30, 1);
    for (let i = 0; i < 4; i++) R(c, n ? '#1f8a99' : '#3a8fbf', 80, 26 + i * 2, 4 + ((i * 5) % 9), 1);
    R(c, P.brick2, 108, 29, 6, 5); disc(c, P.tree2, 111, 25, 4); px(c, P.tree1, 109, 23);
    R(c, P.gold2, 66, 31, 5, 3);
    if (n) { glow(c, LIGHT.cyan, 87, 28, 14, 0.2); R(c, P.metal3, 128, 14, 1, 20); R(c, LIGHT.hot, 125, 12, 7, 3); glow(c, LIGHT.warm, 128, 18, 16, 0.22); }
    // rug
    oval(c, P.roof2, 96, 52, 30, 3); oval(c, P.roof1, 96, 52, 26, 2);
    // the cat, napping
    oval(c, '#f2a347', 136, 50, 5, 2); px(c, '#c4742c', 140, 48); px(c, '#c4742c', 142, 48);
  },
  skills(c, P, n) {
    windowView(c, P, n, 140, 10, 34, 26);
    // star chart on the wall
    R(c, P.wood3, 16, 8, 46, 30); R(c, n ? '#121c43' : '#1d2e60', 17, 9, 44, 28);
    const st = [[22, 14], [30, 19], [38, 13], [46, 22], [54, 16], [28, 30], [40, 28], [50, 32]];
    st.forEach(([a, b], i) => { if (i) line(c, '#5462a8', st[i - 1][0], st[i - 1][1], a, b); });
    st.forEach(([a, b]) => { px(c, '#ffe384', a, b); });
    // telescope on a tripod
    for (let s = 0; s < 26; s++) R(c, s < 4 ? P.metal3 : P.metal2, 86 + s, 30 - Math.round(s * 0.65), 4, 3);
    R(c, P.gold2, 108, 13, 5, 5);
    line(c, P.wood3, 94, 30, 86, 52); line(c, P.wood3, 96, 30, 98, 52); line(c, P.wood3, 95, 30, 106, 52);
    // globe
    disc(c, P.teal1, 124, 40, 6); R(c, P.tree2, 121, 38, 4, 3); R(c, P.tree2, 125, 42, 3, 2); R(c, P.wood3, 123, 47, 3, 5); R(c, P.wood2, 119, 51, 11, 1);
    if (n) glow(c, '#9fb0ff', 156, 22, 20, 0.15);
  },
  projects(c, P, n) {
    // pegboard with tools
    R(c, P.wood1, 12, 8, 48, 26);
    for (let j = 10; j < 34; j += 4) for (let i = 14; i < 60; i += 4) px(c, P.wood3, i, j);
    R(c, P.metal3, 18, 12, 2, 14); R(c, P.metal2, 16, 11, 6, 3); R(c, P.red1, 28, 12, 3, 12); R(c, P.metal2, 27, 22, 5, 3);
    disc(c, P.metal2, 44, 18, 5); disc(c, P.wood1, 44, 18, 2); R(c, P.gold2, 52, 12, 3, 14);
    // workbench with a robot arm and a monitor
    R(c, P.wood2, 66, 36, 100, 3); R(c, P.wood3, 68, 39, 3, 13); R(c, P.wood3, 161, 39, 3, 13);
    R(c, P.metal3, 80, 30, 10, 6); line(c, P.metal2, 85, 30, 92, 18); line(c, P.metal2, 86, 30, 93, 18); line(c, P.metal2, 92, 18, 104, 22); R(c, P.red1, 103, 21, 4, 3);
    R(c, '#2b2436', 118, 14, 34, 20); R(c, n ? '#0e3b44' : '#16384a', 120, 16, 30, 16);
    for (let i = 0; i < 6; i++) R(c, i % 2 ? LIGHT.cyan : '#6fe08a', 122 + (i % 3) * 2, 18 + i * 2, 6 + ((i * 7) % 14), 1);
    R(c, '#2b2436', 133, 34, 4, 2);
    R(c, P.teal2, 124, 33, 10, 3); R(c, P.gold2, 140, 33, 6, 3);
    if (n) { glow(c, LIGHT.cyan, 135, 24, 22, 0.22); }
    windowView(c, P, n, 172, 10, 14, 20);
  },
  awards(c, P, n) {
    windowView(c, P, n, 16, 10, 22, 26);
    // trophy shelf
    R(c, P.wood3, 52, 30, 96, 3); R(c, P.wood2, 52, 30, 96, 1);
    [[64, 'gold'], [86, 'silver'], [108, 'gold'], [130, 'blue']].forEach(([x, k]) => {
      const a = k === 'gold' ? P.gold1 : k === 'silver' ? '#e3e8f0' : P.fB, b = k === 'gold' ? P.gold2 : k === 'silver' ? '#9aa4b8' : P.slate2;
      R(c, b, x - 4, 27, 9, 3); R(c, a, x - 1, 22, 3, 5); R(c, a, x - 4, 14, 9, 8); R(c, b, x + 3, 14, 2, 8); R(c, a, x - 6, 15, 2, 4); R(c, a, x + 5, 15, 2, 4); px(c, '#ffffff', x - 2, 16);
    });
    // banner
    R(c, P.red2, 62, 40, 80, 9); R(c, P.red1, 62, 40, 80, 2); text(c, P.gold1, 'HALL OF FAME', 79, 42);
    R(c, P.red2, 58, 42, 4, 5); R(c, P.red2, 142, 42, 4, 5);
    // a lens from the lighthouse
    disc(c, P.gold3, 172, 30, 11); disc(c, n ? LIGHT.hot : P.gold1, 172, 30, 9); for (let r = 3; r < 9; r += 3) { c.save(); c.globalAlpha = 0.5; disc(c, P.gold2, 172, 30, r); c.restore(); }
    if (n) glow(c, LIGHT.warm, 172, 30, 22, 0.25);
  },
  journey(c, P, n) {
    shelf(c, P, 8, 6, 40, 5, 3);
    shelf(c, P, 144, 6, 40, 5, 6);
    windowView(c, P, n, 82, 8, 28, 24);
    // reading table, open book, candle
    R(c, P.wood2, 66, 40, 60, 3); R(c, P.wood3, 70, 43, 3, 9); R(c, P.wood3, 119, 43, 3, 9);
    R(c, P.white, 84, 36, 10, 4); R(c, P.plas2, 94, 36, 10, 4); R(c, P.wood3, 93, 36, 2, 4);
    for (let i = 0; i < 3; i++) { R(c, P.plas3, 85, 37 + i, 7, 1); R(c, P.plas3, 96, 37 + i, 7, 1); }
    R(c, P.white, 112, 33, 2, 7); px(c, n ? LIGHT.hot : P.gold1, 112, 31); px(c, P.gold2, 112, 32);
    if (n) glow(c, LIGHT.warm, 112, 32, 18, 0.28);
    // a map on the floor of paths taken
    for (let i = 0; i < 40; i += 4) px(c, P.wood2, 60 + i, 51 - (i % 8 === 0 ? 1 : 0));
  },
  contact(c, P, n) {
    windowView(c, P, n, 154, 10, 24, 24);
    // sorting cubbies
    R(c, P.wood3, 10, 6, 48, 34);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { R(c, P.wood2, 11 + i * 9.4, 7 + j * 8.2, 8, 7); if ((i + j) % 3 !== 1) R(c, (i + j) % 2 ? P.white : P.plas2, 12 + i * 9.4, 10 + j * 8.2, 6, 3); }
    // radio set with a glowing dial
    R(c, P.wood2, 70, 30, 60, 3); R(c, P.wood3, 72, 33, 3, 19); R(c, P.wood3, 125, 33, 3, 19);
    R(c, '#2b2436', 80, 14, 40, 16); R(c, P.metal2, 82, 16, 12, 12); for (let j = 17; j < 28; j += 2) R(c, P.metal3, 83, j, 10, 1);
    R(c, n ? LIGHT.warm : '#ffe9a8', 98, 17, 18, 5); R(c, P.red1, 104 + Math.round(Math.sin(1.2) * 4), 17, 1, 5);
    disc(c, P.metal2, 102, 25, 2); disc(c, P.metal2, 111, 25, 2);
    line(c, P.metal3, 118, 14, 126, 4); px(c, P.red1, 126, 3);
    if (n) glow(c, LIGHT.warm, 106, 20, 14, 0.25);
    // envelope stack
    R(c, P.white, 138, 26, 12, 4); line(c, P.plas3, 138, 26, 144, 29); line(c, P.plas3, 149, 26, 144, 29); R(c, P.red1, 143, 27, 2, 2);
  }
};

export function paintInterior(canvas, id, night) {
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  const P = night ? NIGHT : DAY;
  // wall with wainscot, floor boards
  R(c, night ? '#2c2f5c' : '#f6e7c8', 0, 0, W, 44);
  for (let x = 0; x < W; x += 8) R(c, night ? '#272a52' : '#efdcb8', x, 0, 4, 44);
  R(c, P.wood2, 0, 40, W, 4); R(c, P.wood1, 0, 40, W, 1);
  R(c, P.wood1, 0, 44, W, H - 44);
  for (let j = 46; j < H; j += 3) R(c, P.wood2, 0, j, W, 1);
  for (let i = 0; i < W; i += 16) R(c, P.wood3, i + ((i / 16) % 2) * 8, 44, 1, H - 44);
  (ROOMS[id] || ROOMS.profile)(c, P, night);
  if (night) { c.save(); c.globalAlpha = 0.18; c.fillStyle = '#0a0a2a'; c.fillRect(0, 0, W, H); c.restore(); }
}
