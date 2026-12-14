/* The 3D pixel town. A voxel island rendered at low resolution, dithered, outlined and
   scaled up by whole pixels, so it still reads as pixel art. It exposes the same API as
   the 2D world (layout, frame, goTo, setNight, hit, ...) so the rest of the site is unchanged. */
import { M4, program, hexf, GLSL_BAYER, sub, norm, cross, add, scl } from './gl.js';
import { meshGrid } from './voxel.js';
import { buildTown, buildActors, stopAngle, RP, GROUND, N_STOPS } from './town.js';
import { DAY, NIGHT, LIGHT, skyRamp, dusk } from '../world/palette.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const walkEase = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a <= -Math.PI) a += Math.PI * 2; return a; };
const NEAR = 2, FAR = 2400;

export function supports3D() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; }
}

/* ---------------- shaders ---------------- */
const HEAD = '#version 300 es\nprecision highp float;\n';
const FOG_DUSK = `
uniform float uDusk, uFogAmt; uniform vec3 uFog, uCam; uniform vec2 uFogR;
vec3 finish(vec3 col, vec3 w, float b) {
  col *= mix(vec3(1.0), vec3(1.0, 0.604, 0.416), uDusk * 0.45);
  col = 1.0 - (1.0 - col) * (1.0 - vec3(1.0, 0.702, 0.416) * uDusk * 0.12);
  float f = clamp((distance(w, uCam) - uFogR.x) / (uFogR.y - uFogR.x), 0.0, 1.0) * uFogAmt;
  f = floor(f * 6.0 + 0.5 + (b - 0.5) * 0.7) / 6.0;
  return mix(col, uFog, f);
}`;

const VOX_VS = HEAD + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aDay;
layout(location=2) in vec3 aNight;
layout(location=3) in vec4 aInfo;
layout(location=4) in float aId;
uniform mat4 uVP, uM; uniform float uId;
out vec3 vDay, vNight, vN, vW; out float vAo;
flat out float vGlow, vOrder, vObj;
void main() {
  vec3 NR[6] = vec3[6](vec3(1.,0.,0.), vec3(-1.,0.,0.), vec3(0.,1.,0.), vec3(0.,-1.,0.), vec3(0.,0.,1.), vec3(0.,0.,-1.));
  vec4 w = uM * vec4(aPos, 1.0);
  vW = w.xyz; vN = mat3(uM) * NR[int(aInfo.x + 0.5)];
  vDay = aDay; vNight = aNight; vAo = aInfo.y; vGlow = aInfo.z; vOrder = aInfo.w / 255.0;
  vObj = uId >= 0.0 ? uId : aId;
  gl_Position = uVP * w;
}`;

const VOX_FS = HEAD + GLSL_BAYER + FOG_DUSK + `
in vec3 vDay, vNight, vN, vW; in float vAo;
flat in float vGlow, vOrder, vObj;
uniform float uMix, uLit, uNightK;
uniform vec3 uL, uWinDark, uLampCol;
uniform vec3 uLamps[16]; uniform int uLampN;
out vec4 o;
void main() {
  float b = bayer(gl_FragCoord.xy);
  bool night = uMix > b;
  vec3 col = night ? vNight : vDay;
  bool emit = false;
  if (vGlow > 0.5 && vGlow < 1.5) { if (night) { if (uLit > vOrder) emit = true; else col = uWinDark; } }
  else if (vGlow > 1.5 && vGlow < 2.5) emit = true;
  else if (vGlow > 2.5 && night) emit = true;
  if (!emit) {
    vec3 N = normalize(vN);
    float sh = 0.64 + 0.36 * clamp(dot(N, uL), 0.0, 1.0);
    if (N.y < -0.5) sh = 0.5;
    sh *= mix(0.55, 1.0, vAo / 3.0);
    sh = floor(sh * 6.0 + 0.5 + (b - 0.5) * 0.55) / 6.0;
    if (night) {
      float acc = 0.0;
      for (int i = 0; i < 16; i++) { if (i >= uLampN) break; acc += clamp(1.0 - distance(vW, uLamps[i]) / 8.5, 0.0, 1.0); }
      acc = clamp(floor(acc * 3.0 + 0.35 + (b - 0.5) * 0.8) / 3.0, 0.0, 1.0) * uNightK;
      col = mix(col, col * uLampCol * 2.2 + uLampCol * 0.06, acc * 0.65);
    }
    col *= sh;
  }
  o = vec4(finish(col, vW, b), vObj / 255.0);
}`;

const SEA_VS = HEAD + `
layout(location=0) in vec2 aPos;
uniform mat4 uVP; uniform float uY;
out vec3 vW;
void main() { vW = vec3(aPos.x, uY, aPos.y); gl_Position = uVP * vec4(vW, 1.0); }`;

const SEA_FS = HEAD + GLSL_BAYER + FOG_DUSK + `
in vec3 vW;
uniform sampler2D uShore;
uniform float uMix, uT;
uniform vec3 uSeaD[5]; uniform vec3 uSeaN[5];
uniform vec3 uGlintDir, uGlintCol;
out vec4 o;
void main() {
  float b = bayer(gl_FragCoord.xy);
  bool night = uMix > b;
  vec2 p = vW.xz;
  vec2 uv = (p + 128.0) / 256.0;
  float sd = (uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0) ? texture(uShore, uv).r * 16.0 : 16.0;
  float depth = sd + max(0.0, length(p) - 75.0) * 0.07 + (b - 0.5) * 1.6;
  int k = depth < 2.5 ? 0 : depth < 7.0 ? 1 : depth < 16.0 ? 2 : 3;
  float ring = fract(sd * 0.3 - uT * 0.22);
  if (sd < 0.8 + b * 0.6) k = 4;
  else if (sd < 7.0 && ring < 0.1 + 0.06 * b && hash(floor(p * 0.7)) > 0.25) k = sd < 3.5 ? 4 : 0;
  float w = sin(p.x * 0.17 + uT * 0.9 + sin(p.y * 0.11 + uT * 0.4) * 2.5) * sin(p.y * 0.21 - uT * 0.6);
  if (k >= 1 && k <= 3 && w > 0.86) k -= 1;
  vec3 col = night ? uSeaN[k] : uSeaD[k];
  if (!night && k < 4 && hash(floor(p * 0.6) + floor(uT * 1.7) * 17.0) > 0.994) col = uSeaD[4];
  vec3 V = normalize(uCam - vW);
  vec3 N = normalize(vec3(sin(p.x * 0.5 + uT * 1.3) * 0.05 + sin(p.y * 0.37 - uT) * 0.04, 1.0, cos(p.y * 0.45 + uT * 1.1) * 0.05));
  float g = dot(reflect(-V, N), uGlintDir);
  if (g > 0.996 - b * 0.006) col = uGlintCol;
  o = vec4(finish(col, vW, b), 11.0 / 255.0);
}`;

const FULL_VS = HEAD + `
out vec2 vNdc;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0; vNdc = p; gl_Position = vec4(p, 0.0, 1.0); }`;

const SKY_FS = HEAD + GLSL_BAYER + `
in vec2 vNdc;
uniform mat4 uInvVP;
uniform vec3 uRamp[8];
uniform vec3 uSunDir, uMoonDir, uSunCore, uSunHi, uSunGlow, uMoonGlow;
uniform float uSunR, uStarK, uMoonK, uT;
out vec4 o;
vec2 local(vec3 dir, vec3 c) {
  vec3 r = normalize(cross(c, vec3(0.0, 1.0, 0.0))), u = cross(r, c);
  return vec2(-dot(dir, r), dot(dir, u)) / uSunR;
}
void main() {
  vec4 a = uInvVP * vec4(vNdc, -1.0, 1.0), c = uInvVP * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(c.xyz / c.w - a.xyz / a.w);
  float b = bayer(gl_FragCoord.xy);
  float el = dir.y;
  float k = clamp(1.0 - (el + 0.01) / 0.36, 0.0, 1.0) * 7.0 + (b - 0.5) * 0.95;
  vec3 col = uRamp[int(clamp(floor(k + 0.5), 0.0, 7.0))];
  float id = 0.0;
  if (uStarK > 0.0 && el > 0.015) {
    float az = atan(dir.z, dir.x);
    vec2 cell = floor(vec2(az * 260.0, el * 260.0));
    float h = hash(cell);
    if (h > 0.991) {
      float tw = 0.5 + 0.5 * sin(uT * (2.0 + h * 5.0) + h * 80.0);
      if (uStarK * (0.35 + 0.65 * tw) > b) col = h > 0.997 ? vec3(1.0) : vec3(0.62, 0.69, 1.0);
    }
  }
  if (dot(dir, uSunDir) > 0.9) {
    float d = length(local(dir, uSunDir));
    if (d < 2.9) col = mix(col, uSunGlow, d < 1.7 ? 0.38 : d < 2.3 ? 0.24 : 0.12);
    if (d < 1.0) { col = uSunCore; if (length(local(dir, uSunDir) - vec2(-0.3, 0.3)) < 0.5) col = uSunHi; }
    if (d < 1.6) id = 12.0;
  }
  if (uMoonK > 0.0 && dot(dir, uMoonDir) > 0.9) {
    vec2 l = local(dir, uMoonDir);
    float d = length(l);
    if (d < 2.9) col = mix(col, uMoonGlow, (d < 1.7 ? 0.3 : d < 2.3 ? 0.18 : 0.09) * uMoonK);
    if (d < 0.95) {
      col = vec3(0.965, 0.953, 0.875);
      if (length(l - vec2(-0.3, 0.3)) < 0.45) col = vec3(1.0);
      if (length(l - vec2(0.35, -0.15)) < 0.25 || length(l - vec2(-0.4, -0.38)) < 0.17 || length(l - vec2(0.05, 0.5)) < 0.12) col = vec3(0.85, 0.83, 0.72);
    }
    if (d < 1.6) id = 12.0;
  }
  o = vec4(col, id / 255.0);
}`;

const POST_FS = HEAD + `
uniform sampler2D uCol, uDep;
uniform float uHover; uniform vec3 uHi, uInk;
out vec4 o;
float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * ${NEAR.toFixed(1)} * ${FAR.toFixed(1)} / (${FAR.toFixed(1)} + ${NEAR.toFixed(1)} - z * (${FAR.toFixed(1)} - ${NEAR.toFixed(1)})); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), mx = textureSize(uCol, 0) - 1;
  vec4 c = texelFetch(uCol, p, 0);
  int id = int(c.a * 255.0 + 0.5);
  vec3 col = c.rgb;
  float dr = texelFetch(uDep, p, 0).r;
  ivec2 nb[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
  if (id != 11 && id != 12 && dr < 1.0) {
    float d = lin(dr), th = 0.9 + d * 0.045;
    bool edge = false;
    for (int i = 0; i < 4; i++) {
      float dn = texelFetch(uDep, clamp(p + nb[i], ivec2(0), mx), 0).r;
      float ln = dn >= 1.0 ? 1e6 : lin(dn);
      if (ln - d > th) edge = true;
    }
    if (edge) col = mix(col * 0.45, uInk, 0.35);
  }
  int h = int(uHover + 0.5);
  if (h > 0 && id == h) {
    for (int i = 0; i < 4; i++) {
      int n = int(texelFetch(uCol, clamp(p + nb[i], ivec2(0), mx), 0).a * 255.0 + 0.5);
      if (n != h) col = uHi;
    }
  }
  o = vec4(col, 1.0);
}`;

const PTS_VS = HEAD + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aCol;
layout(location=2) in float aSize;
uniform mat4 uVP; uniform float uPx;
out vec4 vCol;
void main() { gl_Position = uVP * vec4(aPos, 1.0); gl_PointSize = clamp(floor(aSize * uPx / gl_Position.w + 0.5), 1.0, 8.0); vCol = aCol; }`;
const PTS_FS = HEAD + GLSL_BAYER + `
in vec4 vCol; out vec4 o;
void main() { if (vCol.a < bayer(gl_FragCoord.xy)) discard; o = vec4(vCol.rgb, 0.0); }`;

const FLAT_VS = HEAD + `
layout(location=0) in vec3 aPos; uniform mat4 uVP;
void main() { gl_Position = uVP * vec4(aPos, 1.0); }`;
const FLAT_FS = HEAD + `uniform vec4 uColor; out vec4 o; void main() { o = uColor; }`;

/* ---------------- the world ---------------- */
export function createWorld3D(canvas, { night = false, reduced = false } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 unavailable');

  const P = {
    vox: program(gl, VOX_VS, VOX_FS), sea: program(gl, SEA_VS, SEA_FS), sky: program(gl, FULL_VS, SKY_FS),
    post: program(gl, FULL_VS, POST_FS), pts: program(gl, PTS_VS, PTS_FS), flat: program(gl, FLAT_VS, FLAT_FS)
  };

  /* meshes */
  const upload = (m) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, m.buf, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.UNSIGNED_BYTE, true, 24, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 24, 15);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, 24, 18);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.UNSIGNED_BYTE, false, 24, 22);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: m.idx.length };
  };
  const town = buildTown();
  const act = buildActors();
  const ground = upload(meshGrid(town.ground));
  const bld = town.buildings.map((b) => ({ ...b, mesh: upload(meshGrid(b.g)), M: M4.mul(M4.T(...b.pos), M4.RY(b.rot)) }));
  const A = {};
  for (const k of ['bot', 'cat', 'blades', 'boat', 'hourHand', 'minHand', 'mastLight', 'beaconLight']) A[k] = upload(meshGrid(act[k]));
  A.walker = Object.fromEntries(Object.entries(act.walker).map(([k, g]) => [k, upload(meshGrid(g))]));
  A.clouds = act.clouds.map((g) => upload(meshGrid(g)));

  /* sea quad */
  const seaVao = gl.createVertexArray(); gl.bindVertexArray(seaVao);
  const S = 1600;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-S, -S, S, -S, S, S, -S, -S, S, S, -S, S]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  const emptyVao = gl.createVertexArray();

  /* shore distance field for foam and shallow water */
  const shoreTex = (() => {
    const N = 256, d = new Float32Array(N * N).fill(99), g = town.ground;
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (g.get(x - 128, 1, z - 128)) d[z * N + x] = 0;
    const D = 1.414;
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      let v = d[z * N + x];
      if (x > 0) v = Math.min(v, d[z * N + x - 1] + 1);
      if (z > 0) { v = Math.min(v, d[(z - 1) * N + x] + 1); if (x > 0) v = Math.min(v, d[(z - 1) * N + x - 1] + D); if (x < N - 1) v = Math.min(v, d[(z - 1) * N + x + 1] + D); }
      d[z * N + x] = v;
    }
    for (let z = N - 1; z >= 0; z--) for (let x = N - 1; x >= 0; x--) {
      let v = d[z * N + x];
      if (x < N - 1) v = Math.min(v, d[z * N + x + 1] + 1);
      if (z < N - 1) { v = Math.min(v, d[(z + 1) * N + x] + 1); if (x < N - 1) v = Math.min(v, d[(z + 1) * N + x + 1] + D); if (x > 0) v = Math.min(v, d[(z + 1) * N + x - 1] + D); }
      d[z * N + x] = v;
    }
    const px = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) px[i] = Math.round(Math.min(d[i], 16) / 16 * 255);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, px);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  })();

  /* dynamic buffers: particles and the lighthouse beam */
  const MAXP = 256;
  const pData = new Float32Array(MAXP * 8);
  const ptsVao = gl.createVertexArray(); gl.bindVertexArray(ptsVao);
  const ptsBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ptsBuf); gl.bufferData(gl.ARRAY_BUFFER, pData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
  const beamData = new Float32Array(4 * 6 * 3);
  const beamVao = gl.createVertexArray(); gl.bindVertexArray(beamVao);
  const beamBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, beamBuf); gl.bufferData(gl.ARRAY_BUFFER, beamData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  /* low-res target */
  let VW = 200, VH = 150, scale = 3, fb = null, colTex = null, depTex = null;
  function makeTarget() {
    if (fb) { gl.deleteFramebuffer(fb); gl.deleteTexture(colTex); gl.deleteTexture(depTex); }
    const tex = (ifmt, fmt, type) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, VW, VH, 0, fmt, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    colTex = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
    depTex = tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* ---------- state ---------- */
  const a0 = stopAngle(0);
  const st = {
    m: night ? 1 : 0, from: night ? 1 : 0, to: night ? 1 : 0, t0: 0, dur: 2800,
    ang: a0, camAng: a0, face: Math.atan2(Math.cos(a0), Math.sin(a0)), walk: null, moving: false, dist: 0, dirSign: 1,
    bot: [0, 0, 0], botInit: false, stop: 0, hover: -1, last: 0, t: 0,
    par: [0, 0], parT: [0, 0], shift: 0, cssW: 800, cssH: 600, inset: 0, hud: 64
  };
  let VP = M4.id(), eye = [0, 0, 0], pxPerUnit = 1, botPos = [0, 0, 0];

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduced) return;
    const r = canvas.getBoundingClientRect();
    st.parT = [clamp((e.clientX - r.left) / st.cssW - 0.5, -0.5, 0.5), clamp((e.clientY - r.top - (r.height - st.cssH)) / st.cssH - 0.5, -0.5, 0.5)];
  });
  canvas.addEventListener('pointerleave', () => { st.parT = [0, 0]; });

  function layout(cssW, cssH, bottomInset = 0) {
    const dpr = window.devicePixelRatio || 1;
    let s = Math.max(2, Math.floor(cssH / 230));
    if (cssW / s > 620) s = Math.ceil(cssW / 620);
    if (cssW / s < 130) s = Math.max(1.5, cssW / 130);
    scale = Math.max(1, Math.round(s * dpr)) / dpr;
    VW = Math.ceil(cssW / scale); VH = Math.ceil(cssH / scale);
    canvas.width = VW; canvas.height = VH;
    canvas.style.width = VW * scale + 'px'; canvas.style.height = VH * scale + 'px';
    st.cssW = cssW; st.cssH = cssH; st.inset = bottomInset;
    const hud = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-h'));
    st.hud = Number.isFinite(hud) ? hud : 64;
    makeTarget();
  }

  /* ---------- day / night ---------- */
  function setNight(on, instant) {
    const to = on ? 1 : 0;
    if (instant || reduced) { st.m = st.from = st.to = to; return; }
    st.from = st.m; st.to = to; st.t0 = performance.now();
  }
  const transitioning = () => st.m !== st.to;

  /* ---------- walking around the ring ---------- */
  function goTo(i, instant) {
    i = clamp(i, 0, N_STOPS - 1);
    st.stop = i;
    const delta = wrap(stopAngle(i) - st.ang);
    return new Promise((resolve) => {
      if (instant || reduced || Math.abs(delta) < 0.001) {
        st.ang += delta; st.camAng = st.ang; st.moving = false; st.walk = null;
        st.face = Math.atan2(Math.cos(st.ang), Math.sin(st.ang)); st.botInit = false;
        resolve(); return;
      }
      st.dirSign = Math.sign(delta);
      st.walk = { from: st.ang, delta, t0: performance.now(), dur: Math.min(2.1, 0.6 + Math.abs(delta) * 0.62), done: resolve };
      st.moving = true;
    });
  }

  function update(now) {
    const dt = Math.min(0.05, st.last ? (now - st.last) / 1000 : 0.016);
    st.last = now; st.t = now / 1000;
    if (st.m !== st.to) {
      const k = clamp((now - st.t0) / st.dur, 0, 1);
      st.m = st.from + (st.to - st.from) * ease(k);
      if (k >= 1) st.m = st.to;
    }
    if (st.walk) {
      const w = st.walk, k = clamp((now - w.t0) / (w.dur * 1000), 0, 1);
      const na = w.from + w.delta * walkEase(k);
      st.dist += Math.abs(na - st.ang) * RP;
      st.ang = na;
      if (k >= 1) { st.walk = null; st.moving = false; w.done(); }
    }
    st.camAng += (st.ang - st.camAng) * Math.min(1, dt * 5.5);
    if (Math.abs(st.ang - st.camAng) < 1e-4) st.camAng = st.ang;
    // facing: along the road while walking, towards the camera when standing
    const want = st.moving
      ? Math.atan2(-Math.sin(st.ang) * st.dirSign, Math.cos(st.ang) * st.dirSign)
      : Math.atan2(Math.cos(st.ang), Math.sin(st.ang));
    st.face += wrap(want - st.face) * Math.min(1, dt * 10);
    for (let i = 0; i < 2; i++) st.par[i] += (st.parT[i] - st.par[i]) * Math.min(1, dt * 3);
    const wantShift = st.stop === 0 && st.cssW > 900 ? 0.34 : 0;
    st.shift += (wantShift - st.shift) * Math.min(1, dt * 4);
    // Byte follows a little behind
    const ba = st.ang - st.dirSign * 0.085, br = RP + 1.8;
    const target = [Math.cos(ba) * br, GROUND + 5.2 + Math.sin(st.t * 2.4) * 0.35, Math.sin(ba) * br];
    if (!st.botInit) { st.bot = target; st.botInit = true; }
    else st.bot = st.bot.map((v, i) => v + (target[i] - v) * Math.min(1, dt * 3.2));
  }

  /* ---------- camera ---------- */
  function camera() {
    const a = st.camAng + st.par[0] * 0.09;
    const ca = Math.cos(a), sa = Math.sin(a);
    const tgt = [ca * 33, 11.5 - st.par[1] * 2, sa * 33];
    eye = [ca * 114, 17.5 - st.par[1] * 4, sa * 114];
    const aspect = VW / VH, portrait = aspect < 0.85;
    const tanV = clamp(Math.max(Math.tan(16 * Math.PI / 180), (portrait ? 0.2 : 0.25) / aspect), 0, 0.66);
    const fov = 2 * Math.atan(tanV);
    const free = st.cssH - st.hud - st.inset;
    const fy = (st.hud + (portrait ? 0.68 : 0.56) * Math.max(free, st.cssH * 0.4)) / st.cssH;
    const proj = M4.persp(fov, aspect, NEAR, FAR, st.shift, 1 - 2 * fy);
    const view = M4.lookAt(eye, tgt);
    VP = M4.mul(proj, view);
    pxPerUnit = VH / (2 * tanV);
    const fwd = norm(sub(tgt, eye)), right = norm(cross(fwd, [0, 1, 0]));
    return { fwd, right, tgt };
  }

  /* ---------- drawing ---------- */
  const ramp16 = [];
  for (let q = 0; q <= 16; q++) ramp16.push(new Float32Array(skyRamp(q / 16).flatMap(hexf)));
  const seaD = new Float32Array(['sea1', 'sea2', 'sea3', 'sea4', 'foam'].flatMap((k) => hexf(DAY[k])));
  const seaN = new Float32Array(['sea1', 'sea2', 'sea3', 'sea4', 'foam'].flatMap((k) => hexf(NIGHT[k])));
  const lampFlat = new Float32Array(16 * 3);

  function common(prog, fogAmt = 1) {
    const u = prog.u;
    gl.uniformMatrix4fv(u.uVP, false, VP);
    if (u.uDusk) gl.uniform1f(u.uDusk, dusk(st.m));
    if (u.uFogAmt) gl.uniform1f(u.uFogAmt, fogAmt);
    if (u.uFog) gl.uniform3fv(u.uFog, frameFog);
    if (u.uCam) gl.uniform3fv(u.uCam, eye);
    if (u.uFogR) gl.uniform2f(u.uFogR, 90, 560);
    if (u.uMix) gl.uniform1f(u.uMix, st.m);
  }
  let frameFog = [1, 1, 1];

  function drawMesh(mesh, M, id = -1) {
    gl.uniformMatrix4fv(P.vox.u.uM, false, M);
    gl.uniform1f(P.vox.u.uId, id);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_INT, 0);
  }

  function frame(now) {
    update(now);
    const t = reduced ? 12.4 : st.t, m = st.m, n = m >= 0.5;
    const { fwd, right } = camera();
    const q = Math.round(m * 16), ramp = ramp16[q];
    frameFog = [ramp[21], ramp[22], ramp[23]];
    const toCam = norm([-fwd[0], 0, -fwd[2]]);
    const Ld = norm(add(add(scl(right, -0.55), [0, 0.78, 0]), scl(toCam, 0.42)));
    const Ln = norm(add(add(scl(right, 0.5), [0, 0.72, 0]), scl(toCam, 0.3)));
    const L = norm(add(scl(Ld, 1 - m), scl(Ln, m)));

    // sun and moon live in the upper right of the view
    const hz = norm([fwd[0], 0, fwd[2]]);
    const sky = (side, el) => norm(add(scl(norm(add(hz, scl(right, side))), Math.cos(el)), [0, Math.sin(el), 0]));
    const sunEl = 0.115 - clamp(m / 0.62, 0, 1) * 0.2;
    const mk2 = clamp((m - 0.38) / 0.62, 0, 1);
    const sunDir = sky(0.3, sunEl), moonDir = sky(0.36, -0.06 + mk2 * 0.17);

    // lights: street lamps plus the walker's lantern
    const lights = town.lights.slice(0, 15);
    const W = walkerMatrices(t, n);
    if (n) lights.push(M4.apply(W.lanternM, [1, 1, 1]).slice(0, 3));
    lights.forEach((p, i) => lampFlat.set(p, i * 3));

    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, VW, VH);
    gl.disable(gl.BLEND);
    gl.colorMask(true, true, true, true);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // sky
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(P.sky.p);
    const u = P.sky.u;
    gl.uniformMatrix4fv(u.uInvVP, false, M4.invert(VP));
    gl.uniform3fv(u.uRamp, ramp);
    gl.uniform3fv(u.uSunDir, sunDir); gl.uniform3fv(u.uMoonDir, moonDir);
    const d = dusk(m);
    const mixc = (a, b, k) => { const A = hexf(a), B = hexf(b); return A.map((v, i) => v + (B[i] - v) * clamp(k, 0, 1)); };
    gl.uniform3fv(u.uSunCore, mixc('#ffe27a', '#ff8a4a', d * 1.2));
    gl.uniform3fv(u.uSunHi, mixc('#fff6cf', '#ffd08a', d));
    gl.uniform3fv(u.uSunGlow, mixc('#fff2b0', '#ffb15a', d));
    gl.uniform3fv(u.uMoonGlow, hexf(LIGHT.moon));
    gl.uniform1f(u.uSunR, 0.026);
    gl.uniform1f(u.uStarK, clamp((m - 0.45) / 0.45, 0, 1));
    gl.uniform1f(u.uMoonK, mk2 > 0 ? 1 : 0);
    gl.uniform1f(u.uT, t);
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    // sea
    gl.useProgram(P.sea.p);
    common(P.sea);
    gl.uniform1f(P.sea.u.uY, 1.5);
    gl.uniform1f(P.sea.u.uT, t);
    gl.uniform3fv(P.sea.u.uSeaD, seaD); gl.uniform3fv(P.sea.u.uSeaN, seaN);
    gl.uniform3fv(P.sea.u.uGlintDir, n ? moonDir : sunDir);
    gl.uniform3fv(P.sea.u.uGlintCol, hexf(n ? '#c9d6ff' : '#fff6cf'));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shoreTex);
    gl.uniform1i(P.sea.u.uShore, 0);
    gl.bindVertexArray(seaVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // voxels
    const V = P.vox;
    gl.useProgram(V.p);
    common(V);
    gl.uniform1f(V.u.uLit, clamp((m - 0.35) / 0.55, 0, 1));
    gl.uniform1f(V.u.uNightK, clamp((m - 0.3) / 0.6, 0, 1));
    gl.uniform3fv(V.u.uL, L);
    gl.uniform3fv(V.u.uWinDark, hexf(NIGHT.gdark2));
    gl.uniform3fv(V.u.uLampCol, hexf(LIGHT.warm));
    gl.uniform3fv(V.u.uLamps, lampFlat);
    gl.uniform1i(V.u.uLampN, lights.length);

    drawMesh(ground, M4.id());
    bld.forEach((b) => drawMesh(b.mesh, b.M));
    // windmill blades
    const wm = town.windmill;
    drawMesh(A.blades, M4.chain(M4.T(wm[0] + 0.6, wm[1] + 0.2, wm[2]), M4.RY(Math.PI / 2), M4.RZ(reduced ? 0.3 : t * (n ? 0.5 : 1.2)), M4.S(0.55), M4.T(-0.5, -0.5, -0.5)));
    // walker, Byte, cat
    drawMesh(A.walker.body, W.base, 8);
    drawMesh(A.walker.leg, W.legL, 8); drawMesh(A.walker.leg, W.legR, 8);
    drawMesh(A.walker.arm, W.armL, 8); drawMesh(A.walker.arm, W.armR, 8);
    if (n) drawMesh(A.walker.lantern, W.lanternM, 8);
    const face = Math.atan2(Math.cos(st.ang), Math.sin(st.ang)) - st.dirSign * 0.5 * (st.moving ? 1 : 0.3);
    drawMesh(A.bot, M4.chain(M4.T(...st.bot), M4.RY(face), M4.S(0.28)), 9);
    botPos = st.bot;
    const home = bld[1];
    const cp = home.toWorld(home.info.cat);
    drawMesh(A.cat, M4.chain(M4.T(...cp), M4.RY(home.rot + Math.sin(t * 0.4) * 0.3), M4.S(0.28)), 10);
    // library clock
    const lib = bld[5], c = lib.info.clock, now2 = new Date();
    const ha = ((now2.getHours() % 12) + now2.getMinutes() / 60) / 12 * Math.PI * 2, ma = now2.getMinutes() / 60 * Math.PI * 2;
    const hand = (mesh, a2) => drawMesh(mesh, M4.chain(lib.M, M4.T(c[0], c[1], c[2]), M4.RZ(-a2), M4.S(0.42, 0.62, 0.3), M4.T(-0.5, 0, 0)), 6);
    hand(A.hourHand, ha); hand(A.minHand, ma);
    // radio mast light and lighthouse blink
    const post = bld[6];
    if ((t % 1.6) < 0.7) drawMesh(A.mastLight, M4.chain(post.M, M4.T(...post.info.mast), M4.S(0.9), M4.T(-0.5, -0.5, -0.5)), 7);
    const lh = bld[4];
    if (!n && (t % 3) < 0.25) drawMesh(A.beaconLight, M4.chain(lh.M, M4.T(lh.info.beacon[0], lh.info.beacon[1] + 0.2, lh.info.beacon[2] + 2.4), M4.S(0.8), M4.T(-0.5, -0.5, -0.5)), 5);
    // boat circling the island
    const ba = 2 + t * 0.02;
    drawMesh(A.boat, M4.chain(M4.T(Math.cos(ba) * 84, 1.5 + Math.sin(t * 1.7) * 0.12, Math.sin(ba) * 84), M4.RY(Math.atan2(-Math.sin(ba), Math.cos(ba)) + Math.PI / 2), M4.RZ(Math.sin(t * 1.3) * 0.05), M4.S(0.45)));
    // clouds drift around the far sky
    gl.uniform1f(V.u.uFogAmt, 0.3);
    A.clouds.forEach((cl, i) => {
      for (let j = 0; j < 2; j++) {
        const k = i * 2 + j, ca = k * 1.07 + t * 0.006, rr = 190 + (k % 3) * 30;
        drawMesh(cl, M4.chain(M4.T(Math.cos(ca) * rr, 36 + (k % 2) * 7, Math.sin(ca) * rr), M4.RY(-ca), M4.S(1.7)));
      }
    });

    // particles and the beam, without touching the object ids in alpha
    gl.colorMask(true, true, true, false);
    drawParticles(t, m, n);
    if (n) drawBeam(t, lh);

    // present: outline, hover highlight
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.colorMask(true, true, true, true);
    gl.viewport(0, 0, VW, VH);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(P.post.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, colTex); gl.uniform1i(P.post.u.uCol, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, depTex); gl.uniform1i(P.post.u.uDep, 1);
    gl.uniform1f(P.post.u.uHover, st.hover >= 0 ? st.hover + 1 : 0);
    gl.uniform3fv(P.post.u.uHi, hexf(n ? LIGHT.warm : '#ffffff'));
    gl.uniform3fv(P.post.u.uInk, hexf(n ? NIGHT.ink : DAY.ink));
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
    return { animating: st.moving || transitioning() };
  }

  function walkerMatrices(t, n) {
    const p = [Math.cos(st.ang) * RP, GROUND, Math.sin(st.ang) * RP];
    const ph = st.dist * 0.95, sw = st.moving ? Math.sin(ph) * 0.7 : 0;
    const bob = st.moving ? Math.abs(Math.cos(ph)) * 0.12 : Math.sin(t * 2) * 0.02;
    const base = M4.chain(M4.T(p[0], p[1] + bob, p[2]), M4.RY(st.face), M4.S(0.28));
    const limb = (x, y, a) => M4.chain(base, M4.T(x, y, 0), M4.RX(a), M4.T(0, -y, 0));
    return {
      base,
      legL: limb(-2, 4, sw), legR: limb(0, 4, -sw),
      armL: limb(-4, 8, -sw * 0.8), armR: limb(3, 8, n ? -0.35 : sw * 0.8),
      lanternM: M4.chain(base, M4.T(3, 8, 0), M4.RX(n ? -0.35 : 0), M4.T(-0.5, -7.2, 0.6))
    };
  }

  function drawParticles(t, m, n) {
    let k = 0;
    const put = (p, c, a, s) => {
      if (k >= MAXP) return;
      pData.set([p[0], p[1], p[2], c[0], c[1], c[2], a, s], k * 8); k++;
    };
    if (!reduced) {
      // chimney smoke
      const cot = bld[1], sp = cot.toWorld(cot.info.smoke);
      const sm = hexf(n ? '#8a8fb8' : '#f4f2ee'), sm2 = hexf(n ? '#5d628f' : '#d3d8df');
      for (let i = 0; i < 9; i++) {
        const ph = (t * 0.3 + i / 9) % 1;
        put([sp[0] + Math.sin(i * 1.7 + t * 0.6) * 0.5 * ph + ph * 2.2, sp[1] + ph * 7, sp[2] + Math.cos(i * 2.1) * 0.4 * ph], ph > 0.5 ? sm2 : sm, 0.95 * (1 - ph), 0.8 + ph * 1.6);
      }
      // fountain
      const fo = bld[0], fp = fo.toWorld(fo.info.spray), wc = hexf(n ? NIGHT.water : '#bfefff'), wf = hexf(n ? NIGHT.foam : '#ffffff');
      for (let i = 0; i < 16; i++) {
        const ph = (t * 1.1 + i / 16) % 1, a = i * 2.4;
        put([fp[0] + Math.cos(a) * ph * 1.7, fp[1] + Math.sin(Math.PI * ph) * 1.8, fp[2] + Math.sin(a) * ph * 1.7], i % 3 ? wc : wf, 0.95, 0.32);
      }
      // gulls by day, fireflies by night
      if (m < 0.4) {
        for (let i = 0; i < 5; i++) {
          const a = t * 0.12 + i * 0.5, r0 = 62 + (i % 2) * 8, y = 30 + Math.sin(t + i) * 2, flap = Math.sin(t * 8 + i) > 0 ? 0.35 : 0;
          const c = [Math.cos(a) * r0, y, Math.sin(a) * r0], tg = [-Math.sin(a), 0, Math.cos(a)];
          put(c, [1, 1, 1], 1, 0.55);
          put(add(add(c, scl(tg, -0.55)), [0, flap, 0]), [0.9, 0.93, 1], 1, 0.45);
        }
      }
      const fk = clamp((m - 0.6) / 0.4, 0, 1);
      if (fk > 0) {
        for (let i = 0; i < 30; i++) {
          const a = i * 0.83 + Math.sin(t * 0.2 + i) * 0.05, r0 = 36 + (i * 7) % 16;
          const blink = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.3);
          put([Math.cos(a) * r0 + Math.sin(t * 0.7 + i) * 0.8, GROUND + 1.5 + ((i * 5) % 6) + Math.sin(t * 1.3 + i) * 0.6, Math.sin(a) * r0], hexf('#e6ff8a'), fk * blink, 0.35);
        }
      }
    }
    if (!k) return;
    gl.useProgram(P.pts.p);
    gl.uniformMatrix4fv(P.pts.u.uVP, false, VP);
    gl.uniform1f(P.pts.u.uPx, pxPerUnit);
    gl.bindVertexArray(ptsVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, ptsBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pData, 0, k * 8);
    gl.drawArrays(gl.POINTS, 0, k);
  }

  function drawBeam(t, lh) {
    const o = lh.toWorld(lh.info.beacon), a = reduced ? 0.6 : t * 0.9;
    let k = 0;
    const tri = (p) => { beamData.set(p, k); k += 3; };
    for (const s of [1, -1]) {
      const dir = [Math.cos(a) * s, 0, Math.sin(a) * s], side = [-dir[2], 0, dir[0]];
      const f = add(o, scl(dir, 70));
      for (const w of [side, [0, 1, 0]]) {
        const o1 = add(o, scl(w, 0.5)), o2 = add(o, scl(w, -0.5)), f1 = add(f, scl(w, 7)), f2 = add(f, scl(w, -7));
        tri(o1); tri(o2); tri(f1); tri(o2); tri(f2); tri(f1);
      }
    }
    gl.useProgram(P.flat.p);
    gl.uniformMatrix4fv(P.flat.u.uVP, false, VP);
    gl.uniform4f(P.flat.u.uColor, 1 * 0.13, 0.95 * 0.13, 0.77 * 0.13, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.bindVertexArray(beamVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, beamBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, beamData);
    gl.drawArrays(gl.TRIANGLES, 0, k / 3);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }

  /* ---------- picking (css pixels relative to the canvas) ---------- */
  const pick = new Uint8Array(4);
  function hit(cx, cy) {
    if (!fb) return null;
    const x = Math.floor(cx / scale), y = VH - 1 - Math.floor(cy / scale);
    if (x < 0 || y < 0 || x >= VW || y >= VH) return null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pick);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const id = pick[3];
    if (id >= 1 && id <= 7) return { type: 'stop', index: id - 1 };
    return { 8: { type: 'walker' }, 9: { type: 'bot' }, 10: { type: 'cat' }, 11: { type: 'sea' }, 12: { type: 'sky' } }[id] || null;
  }

  const toCss = (p) => {
    const c = M4.apply(VP, p);
    return { x: (c[0] / c[3] * 0.5 + 0.5) * VW * scale, y: (1 - (c[1] / c[3] * 0.5 + 0.5)) * VH * scale };
  };

  return {
    layout, frame, setNight, goTo, hit,
    get stop() { return st.stop; },
    get moving() { return st.moving; },
    get busy() { return st.moving || transitioning() || Math.abs(st.ang - st.camAng) > 0.002; },
    setHover(i) { st.hover = i; },
    botScreen() { return toCss(add(botPos, [0, 2.4, 0])); },
    stopScreen(i) { const b = bld[i]; return toCss(b.toWorld([0, b.info.top, 0])); },
    get scale() { return scale; },
    is3D: true
  };
}
