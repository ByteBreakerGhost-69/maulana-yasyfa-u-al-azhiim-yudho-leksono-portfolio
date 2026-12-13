/* Everything behind the town: sky, stars, sun and moon, clouds, hills and far-away houses. */

import { R, E, DISC, INK, rgb, pal3, halo, mulberry, hash, getNight, clamp01, lerp } from './art.js';

const STOPS = {
  day: ['#3d8ddd', '#57aaea', '#7cc6f2', '#aee0f2', '#e2f2e6', '#ffe6b4', '#ffd09a'],
  dusk: ['#2a2968', '#4d3a88', '#8a4a96', '#c85c84', '#f57b66', '#ffa95c', '#ffd27a'],
  dark: ['#04061a', '#090d2c', '#0f1642', '#182257', '#22306c', '#304080', '#465592']
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16);

function paintSky(ctx, W, H, horizon) {
  const stops = STOPS.day.map((d, i) => rgb(pal3(d, STOPS.dusk[i], STOPS.dark[i])));
  const LEVELS = 26;
  const cols = Array.from({ length: LEVELS }, (_, l) => {
    const u = (l / (LEVELS - 1)) * (stops.length - 1), a = Math.min(stops.length - 2, Math.floor(u)), k = u - a;
    return stops[a].map((v, c) => Math.round(lerp(v, stops[a + 1][c], k)));
  });
  const img = ctx.createImageData(W, H), d = img.data;
  for (let y = 0, i = 0; y < H; y++) {
    const u = clamp01(y / horizon) * (LEVELS - 1), lo = Math.floor(u), frac = u - lo;
    for (let x = 0; x < W; x++, i += 4) {
      /* solid bands with a short ordered-dither seam between them */
      const col = cols[Math.min(LEVELS - 1, lo + (clamp01((frac - 0.5) * 2.4 + 0.5) > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0))];
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function paintLand(c, W, H, G) {
  const n = getNight();
  /* far mountains with snow */
  const far = pal3('#8fb8d8', '#8a5a94', '#1b2458'), snow = pal3('#f3fbff', '#ffc4a8', '#8f9fd8'), farShade = pal3('#7ea6ca', '#744c86', '#161e4c');
  const peak = (x) => G - 40 - Math.abs(((x + 40) % 130) - 65) * -0.55 - 34 + Math.sin(x / 11) * 2 + Math.sin(x / 37) * 5;
  for (let x = 0; x < W; x++) {
    const top = Math.round(peak(x));
    c.fillStyle = far; c.fillRect(x, top, 1, G - top);
    if (peak(x + 1) > peak(x)) { c.fillStyle = farShade; c.fillRect(x, top, 1, G - top); }
    const line = G - 66;
    if (top < line) { c.fillStyle = snow; c.fillRect(x, top, 1, Math.min(line - top, 6) + (x % 3 === 0 ? 2 : 0)); }
  }
  /* middle hills */
  const mid = pal3('#8fce9a', '#7d5482', '#152049');
  const midY = (x) => Math.round(G - 30 + Math.sin(x / 41 + 1) * 8 + Math.sin(x / 17) * 3);
  c.fillStyle = mid;
  for (let x = 0; x < W; x++) c.fillRect(x, midY(x), 1, G - midY(x));
  /* far-away houses on the hills; their windows wake up at night */
  const rnd = mulberry(91);
  for (let x = 8; x < W - 8; x += 12 + Math.floor(rnd() * 26)) {
    const y = midY(x) + 4, w = 5 + Math.floor(rnd() * 4), h = 3 + Math.floor(rnd() * 3);
    c.fillStyle = pal3('#d8e8d0', '#6a4670', '#101a3e'); c.fillRect(x, y - h, w, h);
    c.fillStyle = pal3('#d98f7a', '#4f3060', '#0b1234');
    for (let i = 0; i < 3; i++) c.fillRect(x - 1 + i, y - h - 3 + i, w + 2 - i * 2, 1);
    if (n > 0.4 + hash(x) * 0.5) { c.fillStyle = '#ffd86b'; c.fillRect(x + 1, y - h + 1, 1, 1); if (w > 6) c.fillRect(x + w - 2, y - h + 1, 1, 1); }
  }
  /* near hills with a pine line */
  const near = pal3('#66b877', '#5a3f70', '#0f1a3c'), pine = pal3('#4e9e66', '#43305e', '#0a1230');
  const nearY = (x) => Math.round(G - 12 + Math.sin(x / 29) * 5 + Math.sin(x / 9 + 2) * 1.5);
  c.fillStyle = near;
  for (let x = 0; x < W; x++) c.fillRect(x, nearY(x), 1, G - nearY(x));
  c.fillStyle = pine;
  for (let x = 3; x < W; x += 7 + Math.floor(rnd() * 9)) {
    const y = nearY(x) + 2, h = 6 + Math.floor(rnd() * 8);
    for (let i = 0; i < h; i++) { const w = Math.floor(i / 2.4); c.fillRect(x - w, y - h + i, w * 2 + 1, 1); }
  }
  /* morning mist / night haze on the horizon */
  c.fillStyle = pal3('#ffffff', '#ffb0a0', '#5a70c0');
  c.globalAlpha = 0.16; c.fillRect(0, G - 9, W, 9); c.fillRect(0, G - 4, W, 4); c.globalAlpha = 1;
}

function cloud(c, x, y, s, body, light, shade) {
  const puffs = [[0, 0, 5], [7, -3, 7], [16, -1, 6], [23, 1, 4], [-6, 2, 3]];
  const draw = (col, dx, dy, shrink) => {
    c.fillStyle = col;
    for (const [px, py, pr] of puffs) {
      const r = Math.max(1, Math.round(pr * s) - shrink), cx = Math.round(x + px * s + dx), cy = Math.round(y + py * s + dy);
      for (let j = -r; j <= r; j++) {
        if (cy + j > y + 4 * s) continue;
        const half = Math.floor(Math.sqrt(r * r + r * 0.6 - j * j));
        c.fillRect(cx - half, cy + j, half * 2 + 1, 1);
      }
    }
  };
  draw(shade, 0, 0, 0);
  draw(body, 0, -2, 0);
  draw(light, -1, -3, 2);
}

function balloon(c, x, y, f) {
  const stripes = ['#e8543c', '#ffd23f', '#fffbee', '#4a90d9'];
  DISC(c, x, y, 11, INK);
  for (let j = -10; j <= 10; j++) {
    const half = Math.floor(Math.sqrt(106 - j * j));
    for (let i = -half; i <= half; i++) R(c, stripes[Math.abs(Math.floor((i / (half + 1)) * 4)) % 4], x + i, y + j, 1, 1);
  }
  R(c, '#ffffff', x - 6, y - 7, 2, 3);
  R(c, INK, x - 5, y + 10, 1, 6); R(c, INK, x + 5, y + 10, 1, 6);
  R(c, INK, x - 4, y + 15, 9, 7); R(c, '#b07a46', x - 3, y + 16, 7, 5); R(c, '#6b4526', x - 3, y + 18, 7, 1);
  if (f % 6 < 3) E(c, '#ffb43a', x - 1, y + 12, 3, 3);
}

export function createBackdrop(seed = 3) {
  const sky = document.createElement('canvas'), land = document.createElement('canvas');
  let key = '';
  const rnd = mulberry(seed);
  const stars = Array.from({ length: 230 }, () => ({ x: rnd(), y: rnd() * rnd() * 0.85, p: rnd() * 6.28, t: 0.45 + rnd() * 0.5, big: rnd() > 0.93, c: ['#ffffff', '#cfe0ff', '#ffe9c2'][Math.floor(rnd() * 3)] }));
  const clouds = Array.from({ length: 9 }, (_, i) => ({ x: rnd(), y: 0.08 + rnd() * 0.6, s: 0.6 + rnd() * 0.8, v: 1 + rnd() * 2.5, i }));

  function prepare(W, H, G) {
    const k = [W, H, G, getNight()].join();
    if (k === key) return;
    key = k;
    sky.width = land.width = W; sky.height = land.height = H;
    paintSky(sky.getContext('2d', { willReadFrequently: false }), W, H, G - 6);
    paintLand(land.getContext('2d'), W, H, G);
  }

  return {
    /* o: W, H, G(horizon), m (seconds), f (frame), sun {x,y}, moon {x,y}, extras */
    draw(c, o) {
      const { W, H, G, m, f } = o;
      const n = getNight();
      prepare(W, H, G);
      c.drawImage(sky, 0, 0);

      /* aurora */
      if (n > 0.75 && o.aurora) {
        c.globalCompositeOperation = 'lighter';
        const a = clamp01((n - 0.75) * 4);
        for (let x = 0; x < W; x += 2) {
          const y = G * 0.2 + Math.sin(x / 43 + m * 0.25) * 12 + Math.sin(x / 17 - m * 0.4) * 5;
          const len = 16 + Math.round(10 * (0.5 + 0.5 * Math.sin(x / 11 + m * 0.7)));
          c.fillStyle = '#35e0a8'; c.globalAlpha = 0.11 * a; c.fillRect(x, Math.round(y), 2, len);
          c.globalAlpha = 0.1 * a; c.fillRect(x, Math.round(y + len * 0.55), 2, Math.round(len * 0.45));
          c.fillStyle = '#8a5cff'; c.globalAlpha = 0.12 * a; c.fillRect(x, Math.round(y - 9), 2, 9);
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
      }

      /* stars */
      if (n > 0.4) {
        const count = Math.min(stars.length, Math.round((W * H) / 420));
        for (let i = 0; i < count; i++) {
          const s = stars[i];
          if (n < s.t) continue;
          const tw = Math.sin(m * 1.7 + s.p * 3);
          const x = Math.round(s.x * W), y = Math.round(s.y * G);
          c.globalAlpha = tw > -0.55 ? 1 : 0.35;
          E(c, s.c, x, y, 1, 1);
          if (s.big && tw > 0.35) { c.globalAlpha = 0.6; E(c, s.c, x - 1, y, 3, 1); E(c, s.c, x, y - 1, 1, 3); if (tw > 0.85) { E(c, s.c, x - 2, y, 5, 1); E(c, s.c, x, y - 2, 1, 5); } }
          c.globalAlpha = 1;
        }
        /* shooting star */
        const cycle = m % 7;
        if (n > 0.85 && cycle < 0.8) {
          const k = Math.floor(m / 7), sx = hash(k) * W * 0.7 + W * 0.2, sy = hash(k + 9) * G * 0.3 + 8;
          const p = cycle / 0.8;
          for (let i = 0; i < 16; i++) { c.globalAlpha = (1 - i / 16) * (1 - p * p); E(c, i < 2 ? '#ffffff' : '#a9c8ff', Math.round(sx - p * 70 + i * 2), Math.round(sy + p * 35 - i), 2, 1); }
          c.globalAlpha = 1;
        }
      }

      /* sun sets */
      const down = clamp01(n * 1.9);
      if (down < 1) {
        const x = o.sun.x, y = Math.round(lerp(o.sun.y, G + 8, down * down));
        halo(c, x, y, 46, pal3('#ffd86b', '#ff7a3c', '#ff7a3c'), 1);
        /* slow rays */
        c.fillStyle = pal3('#fff2a8', '#ffb070', '#ffb070');
        for (let a = 0; a < 12; a++) {
          const ang = (a * Math.PI) / 6 + m * 0.08, long = a % 2 ? 5 : 8;
          for (let i = 0; i < long; i++) c.fillRect(Math.round(x + Math.cos(ang) * (18 + i)), Math.round(y + Math.sin(ang) * (18 + i)), 1, 1);
        }
        DISC(c, x, y, 14, pal3('#ffab34', '#f2603a', '#f2603a'), true);
        DISC(c, x, y, 12, pal3('#ffd23f', '#ff9a3c', '#ff9a3c'), true);
        DISC(c, x - 3, y - 3, 6, pal3('#fff1a8', '#ffc36a', '#ffc36a'), true);
      }
      /* moon rises */
      const up = clamp01((n - 0.45) / 0.55);
      if (up > 0) {
        const x = o.moon.x, y = Math.round(lerp(G + 8, o.moon.y, 1 - (1 - up) ** 2));
        halo(c, x, y, 52, '#7d93ff', up);
        halo(c, x, y, 26, '#dfe6ff', up * 0.7);
        DISC(c, x, y, 14, '#d5dcf6', true);
        DISC(c, x - 1, y - 1, 12, '#f4f6ff', true);
        for (const [dx, dy, r] of [[-5, -3, 3], [4, 4, 2], [3, -6, 1], [-3, 6, 1], [6, -1, 1]]) DISC(c, x + dx, y + dy, r, '#c3cbee', true);
      }

      /* clouds */
      const body = pal3('#ffffff', '#f79a9a', '#232e66'), light = pal3('#ffffff', '#ffc9a8', '#36468a'), shade = pal3('#c4def5', '#a85a8e', '#171f4c');
      const amount = Math.min(clouds.length, Math.max(3, Math.round(W / 75)));
      c.globalAlpha = 1 - clamp01((n - 0.5) * 2) * 0.35;
      for (let i = 0; i < amount; i++) {
        const cl = clouds[i];
        const x = ((cl.x * (W + 90) + m * cl.v * 1.6) % (W + 90)) - 45;
        cloud(c, Math.round(x), Math.round(10 + cl.y * (G - 100 > 30 ? G - 100 : G * 0.4)), cl.s * (o.cloudScale || 1), body, light, shade);
      }
      c.globalAlpha = 1;

      /* morning traffic in the sky */
      if (n < 0.45) {
        c.globalAlpha = 1 - n / 0.45;
        if (o.balloon) {
          const bx = Math.round(((m * 3.2 + W * 0.12) % (W + 60)) - 30), by = Math.round(o.balloon + Math.sin(m * 0.7) * 3);
          balloon(c, bx, by, f);
        }
        const flock = ((m * 14) % (W + 160)) - 80;
        for (let i = 0; i < 5; i++) {
          const bx = Math.round(flock - Math.abs(i - 2) * 9 + i * 2), by = Math.round(G * 0.22 + (i - 2) * 6 + Math.sin(m * 2 + i) * 2);
          const up2 = (f + i) % 4 < 2;
          E(c, INK, bx, by + (up2 ? 0 : 2), 2, 1); E(c, INK, bx + 2, by + 1, 2, 1); E(c, INK, bx + 4, by + (up2 ? 0 : 2), 2, 1);
        }
        c.globalAlpha = 1;
      }

      /* sky lanterns drifting up over the night town */
      if (n > 0.8 && o.lanterns) {
        const a = clamp01((n - 0.8) * 5);
        for (let i = 0; i < o.lanterns; i++) {
          const p = (m * (0.012 + hash(i + 40) * 0.012) + hash(i)) % 1;
          const x = Math.round(hash(i + 7) * W + Math.sin(m * 0.5 + i) * 6), y = Math.round(G - 14 - p * (G - 8));
          c.globalAlpha = a * Math.min(1, (1 - p) * 4, p * 6);
          const big = hash(i + 3) > 0.6;
          halo(c, x, y, big ? 11 : 6, '#ff9a3c', 1);
          E(c, '#e8702c', x - (big ? 2 : 1), y - 2, big ? 5 : 3, big ? 5 : 3);
          E(c, '#ffd86b', x - (big ? 1 : 0), y - 1, big ? 3 : 1, big ? 3 : 2);
          c.globalAlpha = 1;
        }
      }

      c.drawImage(land, 0, 0);
    }
  };
}
