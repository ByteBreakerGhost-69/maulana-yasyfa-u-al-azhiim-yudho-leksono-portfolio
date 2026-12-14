/* The island and its seven places, built voxel by voxel.
   Each building is modelled in its own grid facing +z and then turned to face the sea,
   so the town sits in a ring that the camera orbits like a diorama. */
import { Grid, mat, G } from './voxel.js';
import { rng } from '../world/gfx.js';

export const GROUND = 3;          // top of the grass
export const RB = 32;             // building centres
export const RP = 43.5;           // the walker's path
export const N_STOPS = 7;
export const stopAngle = (i) => Math.PI / 2 - i * (Math.PI * 2 / N_STOPS);

const r = rng(20061);
const pick = (...a) => a[Math.floor(r() * a.length)];
const win = (order) => mat('glass2', 'lit2', G.WINDOW, order);
const winTop = (order) => mat('glass1', 'lit1', G.WINDOW, order);
const lampM = () => mat('lamp', 'lamp', G.NIGHT);

/* front-most z of a vertical cylinder at column x */
const frontZ = (rad, x, cz = 0) => Math.floor(cz + Math.sqrt(Math.max(0, rad * rad - (x + 0.5) ** 2)) - 0.5);

function window2(g, x0, x1, y0, y1, z) {
  const o = r();
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) g.set(x, y, z, y === y1 ? winTop(o) : win(o));
  g.box(x0 - 1, y0 - 1, z + 1, x1 + 1, y0 - 1, z + 1, mat('stone1'));
}
function flowers(g, x0, x1, y, z) {
  g.box(x0, y, z, x1, y, z, mat('wood2'));
  for (let x = x0; x <= x1; x += 1) if ((x + 99) % 2 === 0) g.set(x, y + 1, z, mat(pick('fR', 'fY', 'fP', 'fW')));
}
function lampPost(g, x, y, z, lights, tf) {
  g.box(x, y, z, x, y + 2, z, mat('metal3'));
  g.set(x, y + 3, z, lampM());
  g.set(x, y + 4, z, mat('metal3'));
  lights.push(tf([x + 0.5, y + 3.5, z + 0.5]));
}

/* ---------------- the seven places ---------------- */
const BUILD = {
  home(g, L) {
    g.box(-9, 0, -7, 8, 0, 6, (x, y, z) => mat((x + z) & 1 ? 'cob1' : pick('cob2', 'cob2', 'cob3')));
    // fountain
    g.cyl(0, -1, 4.3, 1, 2, (x, y, z, d) => (d > 3.2 ? mat(y === 2 ? 'stone1' : 'stone2') : y === 1 ? mat('water') : null));
    g.cyl(0, -1, 1.2, 1, 4, mat('stone1'));
    g.cyl(0, -1, 2.3, 5, 5, (x, y, z, d) => mat(d > 1.2 ? 'stone2' : 'water'));
    // gate with a sign
    for (const x of [-9, 7]) {
      g.box(x, 1, 4, x + 1, 10, 5, (xx, y) => mat(y % 3 === 0 ? 'stone2' : 'stone1'));
      g.box(x, 11, 4, x + 1, 11, 5, mat('stone3'));
    }
    g.box(-10, 12, 5, 9, 18, 5, (x, y) => mat(x === -10 || x === 9 || y === 12 || y === 18 ? 'wood3' : 'wood1'));
    g.text('HELLO', -9, 16, 6, mat('gold1', 'gold1', G.NIGHT));
    g.box(-11, 19, 4, 10, 19, 6, mat('roof2'));
    g.box(-10, 20, 5, 9, 20, 5, mat('roof1'));
    L.push([-8.5, 12.5, 6.2], [8.5, 12.5, 6.2]);
    g.set(-9, 12, 6, lampM()); g.set(8, 12, 6, lampM());
    // benches and flower beds
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -7 : 4;
      g.box(x0, 1, -6, x0 + 2, 1, -6, mat('wood1'));
      g.box(x0, 2, -7, x0 + 2, 2, -7, mat('wood2'));
      const fx = s < 0 ? -9 : 6;
      g.box(fx, 1, 2, fx + 2, 1, 3, mat('grass2'));
      for (let x = fx; x <= fx + 2; x++) for (let z = 2; z <= 3; z++) if (r() > 0.35) g.set(x, 2, z, mat(pick('fR', 'fY', 'fP', 'fW', 'fB')));
    }
    return { spray: [0, 6.2, -1], top: 21 };
  },

  profile(g, L) {
    g.box(-9, 0, -7, 8, 0, 6, () => mat(pick('path1', 'path1', 'path2')));
    g.box(-6, 1, -4, 5, 6, 3, (x, y, z) => {
      if ((x === -6 || x === 5) && (z === -4 || z === 3)) return mat('wood3');
      if (y === 6 || y === 1) return mat(y === 1 ? 'plas3' : 'wood3');
      return mat(r() > 0.85 ? 'plas2' : 'plas1');
    });
    for (let i = 0; i <= 4; i++) g.box(-7, 7 + i, -5 + i, 6, 7 + i, 4 - i, mat(i % 2 ? 'roof2' : 'roof1'));
    g.box(-7, 11, -1, 6, 11, 0, mat('roof3'));
    g.box(2, 7, -3, 3, 13, -2, (x, y) => mat(y === 13 ? 'brick3' : y % 2 ? 'brick1' : 'brick2'));
    // door, windows, flower boxes
    g.box(-1, 1, 3, 0, 3, 3, (x) => mat(x ? 'wood2' : 'wood3'));
    g.box(-2, 1, 4, 1, 1, 4, mat('stone2'));
    window2(g, -5, -3, 3, 4, 3); window2(g, 2, 4, 3, 4, 3);
    flowers(g, -5, -3, 2, 4); flowers(g, 2, 4, 2, 4);
    const o1 = r(), o2 = r();
    g.box(-6, 3, -2, -6, 4, 0, win(o1)); g.box(5, 3, -2, 5, 4, 0, win(o2));
    // picket fence
    for (let x = -9; x <= 8; x++) {
      if (x >= -2 && x <= 1) continue;
      g.set(x, 1, 6, mat('wood1'));
      if (x % 2 === 0) g.set(x, 2, 6, mat('white'));
    }
    lampPost(g, -3, 1, 5, L, (p) => p);
    return { smoke: [3, 14.2, -2], cat: [-3.5, 12, -0.5], top: 15 };
  },

  skills(g, L) {
    g.box(-8, 0, -7, 7, 0, 6, (x, y, z) => mat((x + z) & 1 ? 'stone2' : 'stone3'));
    g.cyl(0, 0, 5.5, 1, 11, (x, y) => mat(y % 4 === 0 ? 'stone2' : r() > 0.8 ? 'stone2' : 'stone1'));
    g.cyl(0, 0, 6.4, 12, 12, mat('stone3'), true);
    g.cyl(0, 0, 5.6, 12, 12, mat('stone3'));
    g.sphere(0, 12, 0, 5.3, (x, y, z) => (y < 13 ? null : mat(y > 15 ? 'cop1' : 'cop2')));
    // slit and telescope
    for (let y = 14; y <= 17; y++) for (let z = 1; z <= 5; z++) if (g.get(1, y, z)) g.set(1, y, z, mat('metal3'));
    for (let i = 0; i < 8; i++) {
      const x = 1, y = Math.round(15 + i * 0.55), z = Math.round(2 + i * 0.7);
      g.set(x, y, z, mat(i === 7 ? 'gold1' : i % 3 ? 'metal1' : 'metal2'));
      g.set(x + 1, y, z, mat('metal2'));
    }
    // door and windows
    for (const x of [-1, 0]) g.box(x, 1, frontZ(5.5, x), x, 3, frontZ(5.5, x), mat('wood2'));
    for (const [x, y0] of [[-4, 5], [3, 5], [-1, 7], [0, 7]]) { const o = r(); g.box(x, y0, frontZ(5.5, x), x, y0 + 2, frontZ(5.5, x), win(o)); }
    // crystal clusters (skills are gems)
    const gem = (k) => mat(['teal1', 'fP', 'fB'][k], ['#62f7ff', '#c590ff', '#73b9ff'][k], G.NIGHT);
    [[-7, 4, 0], [6, 4, 1], [-7, -6, 2], [6, -6, 0]].forEach(([x, z, k]) => {
      g.box(x, 1, z, x, 3, z, gem(k)); g.set(x + 1, 1, z, gem(k)); g.set(x, 1, z + 1, gem((k + 1) % 3));
    });
    return { top: 18 };
  },

  projects(g, L) {
    g.box(-10, 0, -7, 9, 0, 6, (x, y, z) => mat((x * 3 + z) % 5 ? 'cob2' : 'cob3'));
    g.box(-8, 1, -4, 7, 7, 3, (x, y) => mat(y === 7 ? 'brick3' : ((x + (y % 2 ? 1 : 0)) % 4 === 0 ? 'brick2' : r() > 0.9 ? 'brick3' : 'brick1')));
    // sawtooth roof with skylights facing +x
    for (let k = 0; k < 3; k++) {
      const a = -8 + k * 6, o = r();
      for (let i = 0; i <= 5 && a + i <= 8; i++) {
        const x = a + i, h = Math.min(i, 4);
        g.box(x, 8, -5, x, 8 + h, 4, (xx, y) => (y === 8 + h ? mat(i % 2 ? 'slate1' : 'slate2') : mat('brick2')));
        if (i === 5) g.box(x, 9, -4, x, 12, 3, (xx, y) => (y === 12 ? mat('slate3') : win(o)));
      }
    }
    // garage door
    g.box(-3, 1, 3, 2, 5, 3, (x, y) => mat(y % 2 ? 'metal2' : 'metal3'));
    g.box(-4, 6, 3, 3, 6, 3, mat('metal3'));
    window2(g, -7, -5, 3, 5, 3); window2(g, 4, 6, 3, 5, 3);
    // neon sign on the roof edge
    g.box(-6, 13, 4, 5, 19, 4, (x, y) => (x === -6 || x === 5 || y === 13 || y === 19 ? mat('neon2', 'neon2', G.NIGHT) : mat('#2b2436', '#1a1426')));
    g.box(-6, 9, 4, -6, 12, 4, mat('metal3')); g.box(5, 9, 4, 5, 12, 4, mat('metal3'));
    g.text('LAB', -5, 18, 5, mat('#7fd8e0', '#62f7ff', G.NIGHT));
    // chimney pipe and crates
    g.box(6, 13, -3, 6, 16, -3, mat('metal2')); g.box(5, 17, -4, 7, 17, -2, mat('metal3'));
    g.box(7, 1, 4, 8, 2, 5, (x, y) => mat(y === 2 ? 'wood1' : 'wood2'));
    g.box(-9, 1, 5, -8, 1, 5, mat('wood1'));
    g.box(-9, 2, 5, -9, 2, 5, mat('wood2'));
    return { neon: [0, 16, 5.2], top: 20 };
  },

  awards(g, L) {
    g.box(-8, 0, -7, 7, 0, 6, () => mat(pick('stone2', 'stone2', 'stone3')));
    // keeper's house
    g.box(-8, 1, -1, -3, 4, 4, (x, y) => mat(y === 1 ? 'blu3' : 'blu1'));
    for (let i = 0; i <= 3; i++) g.box(-9 + i, 5 + i, -2, -2 - i, 5 + i, 5, mat(i % 2 ? 'slate2' : 'slate1'));
    window2(g, -7, -6, 2, 3, 4);
    g.box(-4, 1, 4, -4, 3, 4, mat('wood2'));
    // tower
    const cz = -1;
    for (let y = 1; y <= 22; y++) g.cyl(0, cz, 3.7 - y * 0.03, y, y, mat(Math.floor((y - 1) / 3) % 2 ? 'red1' : 'white'));
    for (const x of [-1, 0]) g.box(x, 1, frontZ(3.6, x, cz), x, 3, frontZ(3.6, x, cz), mat('wood3'));
    for (const y of [8, 14, 19]) { const o = r(); g.box(-1, y, frontZ(3.2, -1, cz), 0, y + 1, frontZ(3.2, 0, cz), win(o)); }
    g.cyl(0, cz, 4.7, 23, 23, mat('metal3'));
    g.cyl(0, cz, 4.7, 24, 24, (x, y, z) => ((x + z) & 1 ? mat('metal2') : null), true);
    g.cyl(0, cz, 4.7, 25, 25, mat('metal2'), true);
    g.cyl(0, cz, 2.3, 24, 26, (x, y, z, d) => mat(d < 1.2 ? 'gold1' : 'glass1', d < 1.2 ? '#fff3c4' : 'lit1', G.NIGHT));
    g.cyl(0, cz, 3.1, 27, 27, mat('roof2'));
    g.cyl(0, cz, 2.1, 28, 28, mat('roof1'));
    g.cyl(0, cz, 1.1, 29, 29, mat('roof1'));
    g.set(-1, 30, -2, mat('gold1')); g.set(0, 30, -2, mat('gold1')); g.set(-1, 30, -1, mat('gold1')); g.set(0, 30, -1, mat('gold1'));
    // trophy
    g.box(3, 1, 3, 6, 1, 5, mat('stone1'));
    g.box(4, 2, 4, 5, 2, 4, mat('gold3'));
    g.box(4, 3, 4, 5, 3, 4, mat('gold2'));
    g.box(3, 4, 3, 6, 5, 5, (x, y, z) => ((x === 3 || x === 6) && (z === 3 || z === 5) ? null : mat(y === 5 ? 'gold1' : 'gold2')));
    g.set(2, 5, 4, mat('gold2')); g.set(7, 5, 4, mat('gold2'));
    return { beacon: [0, 25.5, cz], top: 31 };
  },

  journey(g, L) {
    g.box(-10, 0, -7, 9, 0, 6, mat('stone2'));
    g.box(-9, 1, -6, 8, 1, 4, mat('stone1'));
    g.box(-3, 1, 5, 2, 1, 5, mat('stone1'));
    g.box(-8, 2, -5, 7, 9, 1, (x, y) => mat(y === 2 ? 'plas3' : r() > 0.88 ? 'plas2' : 'plas1'));
    for (const x of [-8, -5, -2, 1, 4, 7]) {
      g.box(x, 2, 3, x, 8, 3, mat('stone1'));
      g.set(x, 2, 3, mat('stone2'));
    }
    g.box(-9, 9, 1, 8, 10, 4, (x, y) => mat(y === 9 ? 'stone2' : 'stone1'));
    // pediment with a triangular face
    for (let i = 0; i <= 4; i++) g.box(-9 + 2 * i, 11 + i, -6, 8 - 2 * i, 11 + i, 4, (x, y, z) => {
      if (z === 4 && x > -9 + 2 * i && x < 8 - 2 * i) return mat('stone1');
      return mat(i % 2 ? 'slate2' : 'slate1');
    });
    // clock (hands are drawn live)
    for (let x = -3; x <= 2; x++) for (let y = 10; y <= 16; y++) {
      const d = Math.hypot(x + 0.5, y + 0.5 - 13);
      if (d <= 1.6) g.set(x, y, 5, mat('white'));
      else if (d <= 2.6) g.set(x, y, 5, mat('gold2'));
    }
    // door and tall windows behind the columns
    g.box(-1, 2, 1, 0, 5, 1, (x, y) => mat(y === 5 ? 'wood4' : x ? 'wood2' : 'wood3'));
    for (const x0 of [-7, -4, 2, 5]) { const o = r(); g.box(x0, 4, 1, x0 + 1, 7, 1, (x, y) => (y === 7 ? winTop(o) : win(o))); }
    lampPost(g, -10, 1, 6, L, (p) => p);
    lampPost(g, 9, 1, 6, L, (p) => p);
    // book stacks on the steps
    g.box(4, 2, 4, 5, 2, 4, mat('red2')); g.set(4, 3, 4, mat('blu2')); g.set(-6, 2, 4, mat('teal1'));
    return { clock: [0, 13, 6.05], top: 16 };
  },

  contact(g, L) {
    g.box(-9, 0, -7, 8, 0, 6, (x, y, z) => mat((x + z) & 1 ? 'stone2' : 'stone1'));
    g.box(-7, 1, -4, 6, 7, 3, (x, y) => mat(y === 1 ? 'blu3' : y === 7 ? 'blu2' : 'blu1'));
    g.box(-7, 8, -4, 6, 8, 3, mat('blu3'));
    g.box(-7, 9, -4, 6, 9, 3, (x, y, z) => (x === -7 || x === 6 || z === -4 || z === 3 ? mat('blu2') : null));
    g.box(-1, 1, 3, 0, 4, 3, (x, y) => mat(y === 4 ? 'red2' : x ? 'red1' : 'red2'));
    g.box(-2, 5, 4, 1, 5, 5, (x) => mat(x & 1 ? 'red1' : 'white'));
    window2(g, -6, -3, 3, 5, 3); window2(g, 2, 5, 3, 5, 3);
    // sign
    g.box(-9, 10, 3, 8, 16, 3, (x, y) => mat(x === -9 || x === 8 || y === 10 || y === 16 ? 'blu3' : 'white'));
    g.text('POST', -7, 15, 4, mat('red1'));
    // radio mast
    for (let y = 10; y <= 26; y++) g.box(3, y, -3, 4, y, -2, (x, yy, z) => (y % 3 === 0 || (x + z + y) % 2 === 0 ? mat('metal2') : null));
    g.box(3, 27, -3, 3, 30, -3, mat('metal1'));
    // mailbox
    g.box(5, 1, 5, 6, 2, 5, (x, y) => mat(y === 2 ? 'red2' : 'red1'));
    g.set(5, 3, 5, mat('red2')); g.set(6, 3, 5, mat('red2'));
    return { mast: [3.5, 31.5, -2.5], top: 31 };
  }
};

/* the ground: island, beach, ring road, hill with the windmill, trees and lamps */
function buildGround(lights) {
  const g = new Grid(-72, 0, -72, 144, 30, 144);
  const edge = (a) => 57 + 2.4 * Math.sin(3 * a + 1) + 1.4 * Math.sin(7 * a + 2) + 0.8 * Math.sin(13 * a);
  const hill = (d) => (d < 22 ? Math.floor(8.6 * (1 - (d / 22) ** 2)) : 0);
  for (let z = -72; z < 72; z++) for (let x = -72; x < 72; x++) {
    const d = Math.hypot(x + 0.5, z + 0.5), a = Math.atan2(z + 0.5, x + 0.5), e = edge(a);
    if (d > e) {
      if (d < e + 6 && ((x * 7 + z * 13) % 23 === 0) && r() > 0.3) g.box(x, 0, z, x, Math.floor(r() * 2) + 1, z, mat(pick('stone2', 'stone3')));
      continue;
    }
    if (d > e - 5) { g.box(x, 0, z, x, 1, z, () => mat(pick('path1', 'path1', 'path2'))); continue; }
    if (d > e - 6.3) { g.box(x, 0, z, x, 2, z, mat(pick('grass1', 'path1'))); continue; }
    if (d >= 40 && d < 47) {
      g.box(x, 0, z, x, 1, z, mat('hill4'));
      g.set(x, 2, z, mat(d < 40.8 || d > 46.2 ? 'cob3' : (x + z) & 1 ? 'cob1' : pick('cob2', 'cob1')));
      continue;
    }
    const h = hill(d);
    g.box(x, 0, z, x, 1, z, mat('hill4'));
    for (let y = 2; y < GROUND + h; y++) g.set(x, y, z, mat(y === GROUND + h - 1 ? (r() > 0.5 ? 'grass1' : 'grass2') : 'hill3'));
    if (d > 23 && d < 52 && r() > 0.985) g.set(x, GROUND, z, mat(pick('fR', 'fY', 'fP', 'fW')));
  }
  const tree = (x, z, s = 1) => {
    const top = topAt(g, x, z);
    const th = Math.round(3 * s);
    g.box(x, top, z, x, top + th, z, mat('trunk'));
    const cy = top + th + 1.5 * s;
    g.sphere(x + 0.5, cy, z + 0.5, 2.6 * s, (xx, y) => mat(y >= cy + 0.8 * s ? 'tree1' : y >= cy - 0.6 * s ? (r() > 0.6 ? 'tree1' : 'tree2') : 'tree3'));
  };
  // trees between the buildings, on the hill and by the beach
  for (let i = 0; i < N_STOPS; i++) {
    const a = stopAngle(i) + Math.PI / N_STOPS;
    tree(Math.round(Math.cos(a) * 31), Math.round(Math.sin(a) * 31), 1.05);
    tree(Math.round(Math.cos(a + 0.12) * 36.5), Math.round(Math.sin(a + 0.12) * 36.5), 0.7);
    const la = stopAngle(i) + Math.PI / N_STOPS;
    lampPost(g, Math.round(Math.cos(la) * 48.6), GROUND, Math.round(Math.sin(la) * 48.6), lights, (p) => p);
    const ba = stopAngle(i) + 0.24;
    tree(Math.round(Math.cos(ba) * 50.5), Math.round(Math.sin(ba) * 50.5), 0.6);
  }
  for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3, d = 13 + (k % 3) * 2.5; tree(Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d), 0.75); }
  // windmill on the hill
  const base = topAt(g, 0, 0);
  for (let y = base; y <= base + 10; y++) g.cyl(0, 0, 3.2 - (y - base) * 0.08, y, y, mat((y - base) % 4 === 3 ? 'wood2' : 'plas1'));
  g.cyl(0, 0, 3.3, base + 11, base + 11, mat('roof2'));
  g.cyl(0, 0, 2.3, base + 12, base + 12, mat('roof1'));
  g.cyl(0, 0, 1.3, base + 13, base + 13, mat('roof1'));
  g.box(2, base + 8, -1, 3, base + 9, 0, mat('wood3'));
  const ho = r(); g.box(-1, base + 4, 2, 0, base + 5, 2, win(ho));
  g.box(-1, base, 2, 0, base + 2, 2, mat('wood2'));
  return { g, windmill: [3.9, base + 9, 0] };
}
function topAt(g, x, z) { let y = g.sy - 1; while (y > 0 && !g.get(x, y, z)) y--; return y + 1; }

/* ---------------- small moving things ---------------- */
function parts(build) { const g = new Grid(-12, -2, -12, 24, 24, 24); build(g); return g; }

export function buildActors() {
  const W = { h: ['#2a1c2c', '#160f1c'], s: ['#d99b6d', '#a2768b'], e: ['#1b1220', '#0a0712'], t: ['#2fa596', '#1f6f78'], T: ['#1f7068', '#164a55'], o: ['#ff8a3d', '#c66a3c'], p: ['#2f3560', '#202447'], P: ['#232849', '#171a36'], w: ['#f4f1ea', '#a9acd4'] };
  const wm = (k) => mat(W[k][0], W[k][1]);
  const walker = {
    body: parts((g) => {
      g.box(-3, 4, -1, 2, 8, 1, (x, y) => wm(y === 4 ? 'T' : 't'));
      g.box(-2, 5, -2, 1, 8, -2, wm('o'));
      g.box(-2, 9, -2, 1, 12, 1, wm('s'));
      g.box(-2, 12, -2, 1, 13, 1, wm('h'));
      g.box(-2, 9, -2, 1, 11, -2, wm('h'));
      g.box(-2, 10, -1, -2, 11, -1, wm('h')); g.box(1, 10, -1, 1, 11, -1, wm('h'));
      g.set(-2, 12, 2, wm('h')); g.set(-1, 12, 2, wm('h')); g.set(0, 12, 2, wm('h'));
      g.set(-2, 10, 1, wm('e')); g.set(1, 10, 1, wm('e'));
          }),
    leg: parts((g) => { g.box(0, 0, -1, 1, 3, 0, (x, y) => wm(y === 0 ? 'w' : y === 3 ? 'P' : 'p')); }),
    arm: parts((g) => { g.box(0, 4, -1, 0, 8, 0, (x, y) => wm(y === 4 ? 's' : 't')); }),
    lantern: parts((g) => { g.box(0, 0, 0, 1, 2, 1, (x, y) => (y === 2 ? mat('#2b2032', '#0a0a1c') : mat('#ffe384', '#fff3c4', G.NIGHT))); })
  };
  const bot = parts((g) => {
    g.box(-3, 0, -2, 3, 4, 2, (x, y, z) => mat(x === -3 || x === 3 || y === 0 || y === 4 ? '#9eabc0' : '#f1f5fb', x === -3 || x === 3 || y === 0 || y === 4 ? '#6f7aa8' : '#a7b2e0'));
    g.box(-2, 1, 3, 2, 3, 3, mat('#1b2440', '#0d1030'));
    g.set(-1, 2, 3, mat('#36d9e6', '#62f7ff', G.ALWAYS)); g.set(1, 2, 3, mat('#36d9e6', '#62f7ff', G.ALWAYS));
    g.box(0, 5, 0, 0, 6, 0, mat('#f1f5fb', '#a7b2e0'));
    g.set(0, 7, 0, mat('#ffd84a', '#ff63cc', G.ALWAYS));
    g.set(-2, -1, 0, mat('#ff8a3d', '#ff8a3d', G.ALWAYS)); g.set(2, -1, 0, mat('#ffd84a', '#ffd84a', G.ALWAYS));
  });
  const cat = parts((g) => {
    const c = mat('#e08a3c', '#8a5a5a'), d = mat('#a85a24', '#5e3a46'), e = mat('#2b2032', '#0a0a1c');
    g.box(-1, 0, -3, 1, 2, 2, (x, y, z) => (z % 2 ? d : c));
    g.box(-1, 2, 2, 1, 4, 4, c);
    g.set(-1, 5, 3, c); g.set(1, 5, 3, c);
    g.set(-1, 3, 5, e); g.set(1, 3, 5, e); g.set(0, 2, 5, mat('#ff9fb0', '#a0607a'));
    g.box(0, 2, -4, 0, 6, -4, d); g.set(0, 6, -3, d);
  });
  const blades = parts((g) => {
    for (let k = 0; k < 4; k++) for (let i = 1; i <= 9; i++) {
      const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k], [px, py] = [-dy, dx];
      g.set(dx * i, dy * i, 0, mat('wood3'));
      if (i > 2) { g.set(dx * i + px, dy * i + py, 0, mat(i % 3 ? 'white' : 'stone2')); g.set(dx * i + px * 2, dy * i + py * 2, 0, mat(i === 9 ? 'wood2' : 'white')); }
    }
    g.box(-1, -1, 0, 1, 1, 1, mat('wood4'));
  });
  const boat = parts((g) => {
    g.box(-4, 0, -2, 4, 1, 1, (x, y, z) => (Math.abs(x) === 4 && y === 0 ? null : mat(y === 1 ? 'wood1' : 'wood2')));
    g.box(-5, 1, -1, -5, 1, 0, mat('wood2')); g.box(5, 1, -1, 5, 1, 0, mat('wood2'));
    g.box(0, 2, 0, 0, 9, 0, mat('wood3'));
    for (let y = 3; y <= 8; y++) g.box(-1 - Math.floor((8 - y) * 0.6), y, 0, -1, y, 0, mat(y === 5 ? 'red1' : 'white'));
    g.box(1, 3, 0, 1 + Math.floor(3 * 0.5), 5, 0, (x, y) => (x - 1 <= 5 - y ? mat('white') : null));
  });
  const cloud = (seed) => parts((g) => {
    const q = rng(seed);
    for (let k = 0; k < 5; k++) {
      const cx = (k - 2) * 3 + (q() - 0.5) * 2, cy = 2 + q() * 2 - Math.abs(k - 2) * 0.6, rr = 3.2 - Math.abs(k - 2) * 0.5 + q();
      g.sphere(cx, cy, (q() - 0.5) * 2, rr, (x, y) => (y < 1 ? null : mat(y >= cy + 1 ? 'cloud1' : y >= cy - 1 ? 'cloud2' : 'cloud3')));
    }
  });
  const hand = (len, m) => parts((g) => { g.box(0, 0, 0, 0, len - 1, 0, m); });
  const dot = (day, night) => parts((g) => g.set(0, 0, 0, mat(day, night, G.ALWAYS)));
  return {
    walker, bot, cat, blades, boat, clouds: [cloud(3), cloud(7), cloud(11)],
    hourHand: hand(2, mat('#2b2032', '#0a0a1c')), minHand: hand(3, mat('red2')),
    mastLight: dot('#ff4f5a', '#ff4f5a'), beaconLight: dot('#ffffff', '#fff3c4')
  };
}

/* everything static, with each building's local frame and live-detail anchors */
export function buildTown() {
  const lights = [];
  const ground = buildGround(lights);
  const ids = ['home', 'profile', 'skills', 'projects', 'awards', 'journey', 'contact'];
  const buildings = ids.map((id, i) => {
    const g = new Grid(-12, 0, -9, 24, 33, 18);
    g.id = i + 1;
    const local = [];
    const info = BUILD[id](g, local);
    const a = stopAngle(i);
    const ca = Math.cos(a), sa = Math.sin(a), rot = Math.PI / 2 - a;
    const toWorld = ([x, y, z]) => {
      // rotate local (x, z) so +z faces outward, then move out to the ring
      const c = Math.cos(rot), s = Math.sin(rot);
      return [RB * ca + c * x + s * z, GROUND + y, RB * sa - s * x + c * z];
    };
    local.forEach((p) => lights.push(toWorld(p)));
    return { id, g, angle: a, rot, pos: [RB * ca, GROUND, RB * sa], info, toWorld };
  });
  return { ground: ground.g, windmill: ground.windmill, buildings, lights };
}
