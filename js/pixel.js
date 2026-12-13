/* Pixel art icons: palette and 16x16 sprites.
   Everything is drawn with code, so no image assets are needed. */

export const PAL = {
  k: '#3b2416', w: '#fffbee', t: '#fff0c9',
  g: '#d9d0c0', G: '#9a8f7e',
  r: '#e8543c', R: '#a82f22',
  o: '#f28c28', O: '#b8651a',
  y: '#ffd23f', Y: '#d9a21b',
  l: '#7ac74f', L: '#3f8f3f',
  c: '#5ccfe6', C: '#2a8fa8',
  b: '#4a90d9', B: '#2b5fa8',
  p: '#9b7bd1', P: '#6a4aa3',
  m: '#f58fb0', n: '#b07a46', N: '#6b4526', s: '#f5c9a0'
};

const S = 16;
const blank = () => Array.from({ length: S }, () => Array(S).fill('.'));
const fromStrings = (rows) => rows.map((r) => [...r]);

/* small drawing helpers for code-built sprites */
const D = {
  rect(b, x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (b[j] && i >= 0 && i < S) b[j][i] = c; },
  disc(b, cx, cy, r, c) { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if ((i - cx) ** 2 + (j - cy) ** 2 <= r * r) b[j][i] = c; },
  poly(b, pts, c) {
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      let inside = false;
      for (let a = 0, z = pts.length - 1; a < pts.length; z = a++) {
        const [xa, ya] = pts[a], [xz, yz] = pts[z];
        if ((ya > j + 0.5) !== (yz > j + 0.5) && (i + 0.5) < ((xz - xa) * (j + 0.5 - ya)) / (yz - ya) + xa) inside = !inside;
      }
      if (inside) b[j][i] = c;
    }
  },
  line(b, x0, y0, x1, y1, c, th = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let s = 0; s <= n; s++) {
      const x = Math.round(x0 + ((x1 - x0) * s) / (n || 1)), y = Math.round(y0 + ((y1 - y0) * s) / (n || 1));
      D.rect(b, x, y, th, th, c);
    }
  },
  outline(b, c = 'k') {
    const copy = b.map((r) => r.slice());
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      if (copy[j][i] !== '.') continue;
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      if (nb.some(([dx, dy]) => copy[j + dy] && copy[j + dy][i + dx] && copy[j + dy][i + dx] !== '.' && copy[j + dy][i + dx] !== c)) b[j][i] = c;
    }
  }
};
const built = (fn) => { const b = blank(); fn(b); return b; };

export const SPRITES = {
  shield: fromStrings([
    '................',
    '...kkkkkkkkkk...',
    '..kbbbbbbbbbbk..',
    '..kbwwbbbbbbBk..',
    '..kbwbbbyybbBk..',
    '..kbbbbyyyybBk..',
    '..kbbbbbyybbBk..',
    '..kbbbbbbbbbBk..',
    '..kbbbbbbbbBBk..',
    '...kbbbbbbbBk...',
    '...kbbbbbbBBk...',
    '....kbbbbBBk....',
    '.....kbbBBk.....',
    '......kBBk......',
    '.......kk.......',
    '................'
  ]),
  robot: fromStrings([
    '.......kk.......',
    '......krrk......',
    '.......kk.......',
    '..kkkkkkkkkkkk..',
    '.kggggggggggggk.',
    '.kgkkkkggkkkkgk.',
    '.kgkcckggkcckgk.',
    '.kgkcckggkcckgk.',
    '.kgkkkkggkkkkgk.',
    '.kggggggggggGGk.',
    '.kgkkkkkkkkkkgk.',
    '.kgkwkwkwkwkkgk.',
    '.kggkkkkkkkkGGk.',
    '..kkkkkkkkkkkk..',
    '...kGk....kGk...',
    '..kkkk....kkkk..'
  ]),
  cap: built((b) => {
    D.rect(b, 4, 7, 8, 5, 'B');
    D.poly(b, [[8, 2], [15, 6], [8, 10], [1, 6]], 'b');
    D.rect(b, 5, 5, 3, 1, 'w');
    D.line(b, 14, 6, 14, 11, 'y');
    D.rect(b, 13, 11, 3, 2, 'y');
    D.outline(b);
  }),
  doc: built((b) => {
    D.rect(b, 3, 1, 10, 14, 'w');
    D.poly(b, [[10, 1], [13, 4], [10, 4]], 'g');
    D.rect(b, 5, 6, 6, 1, 'G'); D.rect(b, 5, 8, 6, 1, 'G'); D.rect(b, 5, 10, 4, 1, 'G');
    D.rect(b, 9, 11, 1, 1, 'l'); D.rect(b, 10, 12, 1, 1, 'l'); D.rect(b, 11, 11, 1, 1, 'l'); D.rect(b, 12, 10, 1, 1, 'l');
    D.outline(b);
  }),
  chat: built((b) => {
    D.rect(b, 1, 2, 14, 9, 'c');
    D.rect(b, 1, 10, 14, 1, 'C');
    D.poly(b, [[3, 11], [8, 11], [3, 14]], 'c');
    D.rect(b, 4, 6, 2, 2, 'w'); D.rect(b, 7, 6, 2, 2, 'w'); D.rect(b, 10, 6, 2, 2, 'w');
    D.outline(b);
  }),
  coin: built((b) => {
    D.disc(b, 8, 8, 6.2, 'Y'); D.disc(b, 8, 8, 5, 'y');
    D.poly(b, [[8, 4], [11, 8], [8, 12], [5, 8]], 'Y');
    D.rect(b, 5, 5, 2, 1, 'w'); D.rect(b, 4, 6, 1, 2, 'w');
    D.outline(b);
  }),
  gavel: fromStrings([
    '................',
    '...kkkkkkkkkk...',
    '..kooooooooyOk..',
    '..koyyyyyyyyOk..',
    '..koooooooooOk..',
    '...kkkkkkkkkk...',
    '.......kNk......',
    '.......kNk......',
    '.......kNk......',
    '.......kNk......',
    '..kkkkkkkkkkkk..',
    '..knnnnnnnnnNk..',
    '..kNNNNNNNNNNk..',
    '..kkkkkkkkkkkk..',
    '................',
    '................'
  ]),
  ballot: built((b) => {
    D.rect(b, 2, 7, 12, 8, 'b'); D.rect(b, 2, 13, 12, 2, 'B');
    D.rect(b, 5, 1, 6, 8, 'w');
    D.rect(b, 6, 4, 1, 1, 'l'); D.rect(b, 7, 5, 1, 1, 'l'); D.rect(b, 8, 4, 1, 1, 'l'); D.rect(b, 9, 3, 1, 1, 'l');
    D.rect(b, 4, 8, 8, 1, 'k');
    D.rect(b, 5, 10, 2, 2, 'y');
    D.outline(b);
  }),
  swap: fromStrings([
    '................',
    '..........kk....',
    '..........kyk...',
    '..kkkkkkkkkyyk..',
    '..kyyyyyyyyyyyk.',
    '..kkkkkkkkkyyk..',
    '..........kyk...',
    '..........kk....',
    '................',
    '....kk..........',
    '...kck..........',
    '..kccckkkkkkkkk.',
    '.kcccccccccccck.',
    '..kccckkkkkkkkk.',
    '...kck..........',
    '....kk..........'
  ]),
  neuron: built((b) => {
    const A = [[2, 3], [2, 8], [2, 13]], M = [[7, 5], [7, 11]], O = [[13, 8]];
    for (const a of A) for (const m of M) D.line(b, a[0] + 1, a[1] + 1, m[0] + 1, m[1] + 1, 'G');
    for (const m of M) for (const o of O) D.line(b, m[0] + 1, m[1] + 1, o[0] + 1, o[1] + 1, 'G');
    for (const a of A) D.disc(b, a[0] + 1, a[1] + 1, 1.6, 'c');
    for (const m of M) D.disc(b, m[0] + 1, m[1] + 1, 1.6, 'm');
    for (const o of O) D.disc(b, o[0] + 1, o[1] + 1, 2, 'y');
    D.outline(b);
  }),
  code: fromStrings([
    '................',
    '................',
    '.kkkkkkkkkkkkkk.',
    '.kNNNNNNNNNNNNk.',
    '.kNlNNNNNNNNNNk.',
    '.kNNlNNNNNNNNNk.',
    '.kNNNlNNNNNNNNk.',
    '.kNNlNNNNNNNNNk.',
    '.kNlNNNNyyyyNNk.',
    '.kNNNNNNNNNNNNk.',
    '.kkkkkkkkkkkkkk.',
    '.....kkkkkk.....',
    '....kkkkkkkk....',
    '................',
    '................',
    '................'
  ]),
  rocket: fromStrings([
    '.......kk.......',
    '......krrk......',
    '.....krrrrk.....',
    '.....kwwwwk.....',
    '.....kwccwk.....',
    '.....kwccwk.....',
    '.....kwwwwk.....',
    '....kkwwwwkk....',
    '...krkwwwwkrk...',
    '..krrkwwwwkrrk..',
    '..kkkkkGGkkkkk..',
    '.....kyyyyk.....',
    '......kyyk......',
    '.......oo.......',
    '................',
    '................'
  ]),
  window: fromStrings([
    '................',
    '................',
    '.kkkkkkkkkkkkkk.',
    '.kbbbbbbbbbbbbk.',
    '.kbrbybbbbbbbbk.',
    '.kkkkkkkkkkkkkk.',
    '.kwwwwwwwwwwwwk.',
    '.kwookkkwwlllwk.',
    '.kwooookwwwwwwk.',
    '.kwwwwwwwkkkkwk.',
    '.kwwwwwwwwwwwwk.',
    '.kwkkkkkkkwwwwk.',
    '.kwwwwwwwwwwwwk.',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................'
  ]),
  mic: fromStrings([
    '................',
    '.....kkkkkk.....',
    '....kggggggk....',
    '....kgwgggGk....',
    '....kgwgggGk....',
    '....kggggggk....',
    '..k.kggggGGk.k..',
    '..k.kkggGGkk.k..',
    '..kk.kkkkkk.kk..',
    '...kk......kk...',
    '....kkkkkkkk....',
    '.......kk.......',
    '.......kk.......',
    '......kkkk......',
    '.....kooook.....',
    '................'
  ]),
  server: fromStrings([
    '................',
    '..kkkkkkkkkkkk..',
    '..kgggggggglrk..',
    '..kgkkkkkkkgGk..',
    '..kkkkkkkkkkkk..',
    '..kgggggggglyk..',
    '..kgkkkkkkkgGk..',
    '..kkkkkkkkkkkk..',
    '..kggggggggllk..',
    '..kgkkkkkkkgGk..',
    '..kkkkkkkkkkkk..',
    '......kkkk......',
    '.....kGGGGk.....',
    '................',
    '................',
    '................'
  ]),
  db: fromStrings([
    '................',
    '..kkkkkkkkkkkk..',
    '.kwwcccccccccck.',
    '.kcccccccccccck.',
    '..kkkkkkkkkkkk..',
    '.kbbbbbbbbbbbbk.',
    '.kbwbbbbbbbbbBk.',
    '..kkkkkkkkkkkk..',
    '.kbbbbbbbbbbbbk.',
    '.kbwbbbbbbbbbBk.',
    '..kkkkkkkkkkkk..',
    '.kbbbbbbbbbbbbk.',
    '.kbwbbbbbbbbbBk.',
    '..kBBBBBBBBBBk..',
    '...kkkkkkkkkk...',
    '................'
  ]),
  block: built((b) => {
    const box = (x, y, w, h, f, s) => { D.rect(b, x, y, w, h, f); D.rect(b, x + w - 2, y, 2, h, s); D.rect(b, x + 1, y + 1, 2, 1, 'w'); };
    D.rect(b, 6, 3, 4, 2, 'G'); D.rect(b, 3, 7, 2, 2, 'G');
    box(0, 1, 6, 6, 'p', 'P'); box(10, 1, 6, 6, 'c', 'C'); box(3, 9, 6, 6, 'y', 'Y');
    D.outline(b);
  }),
  wrench: built((b) => {
    D.line(b, 3, 12, 10, 5, 'g', 2);
    D.disc(b, 11, 4, 3.4, 'g');
    D.rect(b, 12, 1, 3, 3, '.');
    D.disc(b, 3, 13, 1.5, 'G');
    D.outline(b);
  }),
  medal: built((b) => {
    D.poly(b, [[3, 0], [7, 0], [9, 7], [6, 7]], 'r');
    D.poly(b, [[9, 0], [13, 0], [10, 7], [7, 7]], 'b');
    D.disc(b, 8, 11, 4.2, 'G'); D.disc(b, 8, 11, 3.2, 'g');
    D.rect(b, 6, 9, 2, 1, 'w'); D.rect(b, 7, 11, 2, 2, 'G');
    D.outline(b);
  }),
  star: built((b) => {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? 3 : 7; pts.push([8 + Math.cos(a) * r, 8.4 + Math.sin(a) * r]); }
    D.poly(b, pts, 'y');
    D.rect(b, 7, 4, 1, 2, 'w'); D.rect(b, 8, 10, 3, 2, 'Y');
    D.outline(b);
  }),
  pkg: built((b) => {
    D.rect(b, 2, 4, 12, 10, 'o'); D.rect(b, 2, 11, 12, 3, 'O');
    D.rect(b, 2, 2, 12, 3, 'n'); D.rect(b, 7, 2, 2, 12, 'y');
    D.outline(b);
  }),
  book: built((b) => {
    D.rect(b, 2, 2, 12, 12, 'r'); D.rect(b, 2, 2, 2, 12, 'R');
    D.rect(b, 4, 12, 10, 2, 'w');
    D.rect(b, 6, 4, 6, 1, 'y'); D.rect(b, 6, 6, 4, 1, 'y');
    D.outline(b);
  }),
  mail: built((b) => {
    D.rect(b, 1, 3, 14, 10, 'w');
    D.line(b, 1, 3, 8, 9, 'G'); D.line(b, 15, 3, 8, 9, 'G');
    D.rect(b, 7, 8, 2, 2, 'r');
    D.outline(b);
  }),
  trophy: built((b) => {
    D.rect(b, 4, 1, 8, 7, 'y'); D.rect(b, 4, 7, 8, 1, 'Y'); D.rect(b, 6, 8, 4, 3, 'y');
    D.rect(b, 2, 2, 2, 4, 'Y'); D.rect(b, 12, 2, 2, 4, 'Y');
    D.rect(b, 5, 11, 6, 3, 'N'); D.rect(b, 5, 3, 1, 3, 'w');
    D.outline(b);
  }),
  gem: built((b) => {
    D.poly(b, [[8, 2], [14, 7], [8, 14], [2, 7]], 'c');
    D.poly(b, [[8, 2], [11, 7], [8, 14], [5, 7]], 'w');
    D.rect(b, 3, 7, 10, 1, 'C');
    D.outline(b);
  }),
  sun: built((b) => {
    D.disc(b, 8, 8, 4.2, 'y'); D.disc(b, 7, 7, 1.5, 'w');
    for (const [x, y] of [[8, 1], [8, 15], [1, 8], [15, 8], [3, 3], [13, 3], [3, 13], [13, 13]]) D.rect(b, x, y, 1, 1, 'o');
    D.outline(b, 'O');
  }),
  moon: built((b) => {
    D.disc(b, 8, 8, 6, 'w'); D.disc(b, 11, 6, 4.8, '.');
    D.rect(b, 4, 9, 2, 2, 'g'); D.rect(b, 7, 12, 1, 1, 'g');
    D.outline(b, 'B');
  }),
  stump: built((b) => {
    D.rect(b, 3, 3, 10, 3, 'l'); D.rect(b, 2, 5, 12, 2, 'L');
    D.rect(b, 6, 7, 4, 6, 'n'); D.rect(b, 4, 12, 8, 2, 'N');
    D.rect(b, 4, 4, 2, 1, 'w');
    D.outline(b);
  })
};

const spriteCache = {};
function spriteCanvas(name) {
  if (spriteCache[name]) return spriteCache[name];
  const g = SPRITES[name] || SPRITES.gem;
  const cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const cx = cv.getContext('2d');
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const ch = g[y][x];
    if (ch !== '.' && PAL[ch]) { cx.fillStyle = PAL[ch]; cx.fillRect(x, y, 1, 1); }
  }
  return (spriteCache[name] = cv);
}
export function drawSprite(ctx, name, x = 0, y = 0, scale = 1) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(spriteCanvas(name), x, y, S * scale, S * scale);
}
/* paint every <canvas data-sprite="name"> inside root */
export function paintSprites(root = document) {
  root.querySelectorAll('canvas[data-sprite]').forEach((cv) => {
    cv.width = S; cv.height = S;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, S, S);
    drawSprite(ctx, cv.dataset.sprite, 0, 0, 1);
  });
}
