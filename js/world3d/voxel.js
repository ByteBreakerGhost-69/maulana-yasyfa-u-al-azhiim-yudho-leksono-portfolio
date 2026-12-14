/* Voxel grids, a shared material table and a mesher with per-corner ambient occlusion.
   Every material has a morning colour and a night colour; the shader dissolves between
   them with the same 4x4 Bayer dither the 2D town used. */
import { hex } from './gl.js';
import { DAY, NIGHT } from '../world/palette.js';

/* glow kinds */
export const G = { NONE: 0, WINDOW: 1, ALWAYS: 2, NIGHT: 3 };

const mats = [null];            // index 0 = empty
const matKey = new Map();
const col = (c) => (c[0] === '#' ? c : DAY[c] || '#ff00ff');
const colN = (c) => (c[0] === '#' ? c : NIGHT[c] || '#ff00ff');

/* mat('roof1') uses the same key in both palettes; mat('#hex', '#hex') for custom pairs */
export function mat(day, night = day, glow = 0, order = 0, id = 0) {
  const d = col(day), n = night[0] === '#' ? night : colN(night);
  const key = d + n + glow + ':' + order + ':' + id;
  let i = matKey.get(key);
  if (i === undefined) {
    i = mats.length;
    mats.push({ day: hex(d), night: hex(n), glow, order: Math.round(order * 255), id });
    matKey.set(key, i);
  }
  return i;
}
export const matInfo = (i) => mats[i];

export class Grid {
  constructor(x0, y0, z0, sx, sy, sz) {
    Object.assign(this, { x0, y0, z0, sx, sy, sz });
    this.d = new Uint16Array(sx * sy * sz);
    this.id = 0;                    // default object id written into new voxels
  }
  idx(x, y, z) {
    x -= this.x0; y -= this.y0; z -= this.z0;
    if (x < 0 || y < 0 || z < 0 || x >= this.sx || y >= this.sy || z >= this.sz) return -1;
    return x + this.sx * (z + this.sz * y);
  }
  get(x, y, z) { const i = this.idx(x, y, z); return i < 0 ? 0 : this.d[i]; }
  set(x, y, z, m) {
    const i = this.idx(Math.round(x), Math.round(y), Math.round(z));
    if (i < 0) return;
    if (m && this.id && typeof m === 'number') {
      const info = mats[m];
      if (info.id !== this.id) {
        const d = '#' + info.day.map((v) => v.toString(16).padStart(2, '0')).join('');
        const n = '#' + info.night.map((v) => v.toString(16).padStart(2, '0')).join('');
        m = mat(d, n, info.glow, info.order / 255, this.id);
      }
    }
    this.d[i] = m;
  }
  /* inclusive box */
  box(x0, y0, z0, x1, y1, z1, m) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
      for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++)
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
          { const v = typeof m === 'function' ? m(x, y, z) : m; if (v != null) this.set(x, y, z, v); }
  }
  /* vertical cylinder centred on (cx, cz), radius r */
  cyl(cx, cz, r, y0, y1, m, hollow = false) {
    for (let y = y0; y <= y1; y++)
      for (let z = Math.floor(cz - r - 1); z <= Math.ceil(cz + r + 1); z++)
        for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
          const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
          if (d > r) continue;
          if (hollow && d < r - 1.2) continue;
          const v = typeof m === 'function' ? m(x, y, z, d) : m;
          if (v != null) this.set(x, y, z, v);
        }
  }
  sphere(cx, cy, cz, r, m) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++)
        for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy, z + 0.5 - cz);
          if (d > r) continue;
          const v = typeof m === 'function' ? m(x, y, z, d) : m;
          if (v != null) this.set(x, y, z, v);
        }
  }
  /* write a short label with the 3x5 sign font, facing +z, starting at (x, y) top-left */
  text(s, x, y, z, m) {
    [...s.toUpperCase()].forEach((ch, k) => {
      const g = FONT[ch] || FONT[' '];
      for (let i = 0; i < 15; i++) if (g[i] === '1') this.set(x + k * 4 + (i % 3), y - ((i / 3) | 0), z, m);
    });
  }
}

const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', K: '101101110101101',
  L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', W: '101101111111101',
  Y: '101101010010010', ' ': '000000000000000'
};

/* face table: normal index -> [axis, sign] (+x, -x, +y, -y, +z, -z) */
const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];

/* returns { buf: ArrayBuffer (24 bytes per vertex), idx: Uint32Array } */
export function meshGrid(g) {
  let cap = 4096, n = 0, ni = 0;
  let buf = new ArrayBuffer(cap * 24), f = new Float32Array(buf), b = new Uint8Array(buf);
  let idx = new Uint32Array(cap * 1.5);
  const grow = () => {
    cap *= 2;
    const nb = new ArrayBuffer(cap * 24); new Uint8Array(nb).set(b);
    buf = nb; f = new Float32Array(buf); b = new Uint8Array(buf);
    const ni2 = new Uint32Array(cap * 1.5); ni2.set(idx); idx = ni2;
  };
  const solid = (x, y, z) => (g.get(x, y, z) ? 1 : 0);
  const p = [0, 0, 0], q = [0, 0, 0], e = [0, 0, 0];
  for (let y = g.y0; y < g.y0 + g.sy; y++)
    for (let z = g.z0; z < g.z0 + g.sz; z++)
      for (let x = g.x0; x < g.x0 + g.sx; x++) {
        const m = g.get(x, y, z);
        if (!m) continue;
        const info = mats[m];
        for (let k = 0; k < 6; k++) {
          const [d, s] = FACES[k];
          q[0] = x; q[1] = y; q[2] = z; q[d] += s;
          if (solid(q[0], q[1], q[2])) continue;
          if (n + 4 > cap) grow();
          const u = (d + 1) % 3, v = (d + 2) % 3;
          const ao = [0, 0, 0, 0];
          for (let c = 0; c < 4; c++) {
            const [cu, cv] = CORNERS[c];
            p[0] = x; p[1] = y; p[2] = z; if (s > 0) p[d] += 1;
            p[u] += cu; p[v] += cv;
            const du = cu ? 1 : -1, dv = cv ? 1 : -1;
            e[0] = q[0]; e[1] = q[1]; e[2] = q[2]; e[u] += du; const s1 = solid(e[0], e[1], e[2]);
            e[0] = q[0]; e[1] = q[1]; e[2] = q[2]; e[v] += dv; const s2 = solid(e[0], e[1], e[2]);
            e[u] += du; const cc = solid(e[0], e[1], e[2]);
            ao[c] = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
            const vi = n + c, fo = vi * 6, bo = vi * 24 + 12;
            f[fo] = p[0]; f[fo + 1] = p[1]; f[fo + 2] = p[2];
            b[bo] = info.day[0]; b[bo + 1] = info.day[1]; b[bo + 2] = info.day[2];
            b[bo + 3] = info.night[0]; b[bo + 4] = info.night[1]; b[bo + 5] = info.night[2];
            b[bo + 6] = k; b[bo + 7] = ao[c]; b[bo + 8] = info.glow; b[bo + 9] = info.order;
            b[bo + 10] = info.id; b[bo + 11] = 0;
          }
          if (ao[0] + ao[2] > ao[1] + ao[3]) { idx[ni++] = n; idx[ni++] = n + 1; idx[ni++] = n + 2; idx[ni++] = n; idx[ni++] = n + 2; idx[ni++] = n + 3; }
          else { idx[ni++] = n + 1; idx[ni++] = n + 2; idx[ni++] = n + 3; idx[ni++] = n + 1; idx[ni++] = n + 3; idx[ni++] = n; }
          n += 4;
        }
      }
  return { buf: buf.slice(0, n * 24), idx: idx.slice(0, ni), verts: n };
}
