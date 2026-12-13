/* The living town: camera, walker, day/night dissolve and every animated detail. */
import { mk, R, px, disc, glow, bayerMask } from './gfx.js';
import { DAY, NIGHT, LIGHT, skyRamp, dusk, mix as mixCol } from './palette.js';
import { GY, SH, HZ, FEET, STOPS, SPOTS } from './buildings.js';
import { MARGIN, PARALLAX, layerWidth, paintFar, paintMid, paintNear, MID_SPOTS } from './layers.js';
import { drawWalker, drawBot, drawCat, makeCloud, makeStars, drawStars, drawBirds, drawFireflies, drawSmoke, drawSpray, drawBoat, drawBlades, drawBrackets } from './actors.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createWorld(canvas, { night = false, reduced = false } = {}) {
  const ctx = canvas.getContext('2d');
  let VW = 200, VH = 240, scale = 3, oy = 0;
  let [tmp, tctx] = mk(10, 10);
  let [skyC, skyX] = mk(10, 10), skyKey = '';

  /* paint every static layer twice: once for each world */
  const layers = {};
  let regNight = { windows: [], lights: [] };
  for (const name of ['far', 'mid', 'near']) {
    const f = PARALLAX[name], w = layerWidth(f);
    const pair = { f };
    for (const mode of ['day', 'night']) {
      const [c, x] = mk(w, SH);
      const P = mode === 'day' ? DAY : NIGHT, n = mode === 'night';
      if (name === 'far') paintFar(x, P, n, w);
      else if (name === 'mid') paintMid(x, P, n, w);
      else { const reg = paintNear(x, P, n, w); if (n) regNight = reg; }
      pair[mode] = c;
    }
    layers[name] = pair;
  }
  const clouds = { day: [0, 1, 2, 3, 4].map((i) => makeCloud(i * 13 + 5, DAY, false)), night: [0, 1, 2, 3, 4].map((i) => makeCloud(i * 13 + 5, NIGHT, true)) };
  const starData = makeStars();
  const windows = regNight.windows.filter((w) => w.w * w.h >= 20).sort((a, b) => a.x - b.x);

  const st = {
    m: night ? 1 : 0, from: night ? 1 : 0, to: night ? 1 : 0, t0: 0, dur: 2800,
    player: { x: STOPS[0].x, target: STOPS[0].x, dir: 1, dist: 0, speed: 0, moving: false },
    bot: { x: STOPS[0].x - 16, y: FEET - 34 },
    camX: 0, hover: -1, stop: 0, onArrive: null, shoot: null, last: 0, t: 0
  };

  function layout(cssW, cssH, bottomInset = 0) {
    const dpr = window.devicePixelRatio || 1;
    let s = Math.max(2, Math.floor(cssH / 232));
    if (cssW / s > 680) s = Math.ceil(cssW / 680);
    if (cssW / s < 120) s = Math.max(1.5, cssW / 120);
    scale = Math.max(1, Math.round(s * dpr)) / dpr;
    VW = Math.ceil(cssW / scale); VH = Math.ceil(cssH / scale);
    canvas.width = VW; canvas.height = VH;
    canvas.style.width = VW * scale + 'px'; canvas.style.height = VH * scale + 'px';
    ctx.imageSmoothingEnabled = false;
    const lift = Math.max(0, Math.round(bottomInset / scale) - (SH - (GY + 26)));
    oy = VH - SH - lift;
    [tmp, tctx] = mk(VW, SH);
    skyKey = '';
    st.camX = camTarget();
  }

  const camTarget = () => clamp(Math.round(st.player.x - VW / 2), STOPS[0].x - VW / 2 - 30, STOPS[STOPS.length - 1].x - VW / 2 + 30);

  /* ---------- day / night ---------- */
  function setNight(on, instant) {
    const to = on ? 1 : 0;
    if (instant || reduced) { st.m = st.from = st.to = to; return; }
    st.from = st.m; st.to = to; st.t0 = performance.now();
  }
  const transitioning = () => st.m !== st.to;

  /* ---------- walking ---------- */
  function goTo(i, instant) {
    i = clamp(i, 0, STOPS.length - 1);
    st.stop = i;
    const p = st.player, target = STOPS[i].x;
    return new Promise((resolve) => {
      if (instant || reduced || Math.abs(target - p.x) < 1) {
        p.dir = target >= p.x ? 1 : -1; p.x = p.target = target; p.moving = false;
        st.bot.x = p.x - p.dir * 16; st.camX = camTarget(); resolve(); return;
      }
      p.target = target; p.dir = target > p.x ? 1 : -1; p.moving = true;
      const d = Math.abs(target - p.x);
      p.speed = d / Math.min(1.5, 0.32 + d / 460);
      st.onArrive = resolve;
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
    const p = st.player;
    if (p.moving) {
      const step = p.speed * dt, d = p.target - p.x;
      if (Math.abs(d) <= step) { p.x = p.target; p.moving = false; const cb = st.onArrive; st.onArrive = null; if (cb) cb(); }
      else { p.x += Math.sign(d) * step; p.dist += step; }
    }
    const ct = camTarget();
    st.camX += (ct - st.camX) * Math.min(1, dt * (p.moving ? 7 : 5));
    if (Math.abs(ct - st.camX) < 0.3) st.camX = ct;
    const b = st.bot, bx = p.x - p.dir * 15;
    b.x += (bx - b.x) * Math.min(1, dt * 3.2);
    b.y = FEET - 36 + Math.sin(st.t * 2.4) * 2;
  }

  /* ---------- drawing ---------- */
  function sky(m, t) {
    const q = Math.round(m * 16);
    const key = q + ':' + VW + ':' + VH + ':' + oy;
    if (key !== skyKey) {
      skyKey = key;
      [skyC, skyX] = mk(VW, Math.max(1, oy + HZ + 2));
      const ramp = skyRamp(q / 16), H = oy + HZ + 2;
      const wts = [2.6, 2, 1.6, 1.3, 1.05, 0.85, 0.7, 0.55], sum = wts.reduce((a, b) => a + b, 0);
      let y = 0;
      const ys = wts.map((w) => { const y0 = y; y += w / sum * H; return [Math.round(y0), Math.round(y)]; });
      ys.forEach(([a, b], i) => R(skyX, ramp[i], 0, a, VW, b - a + 1));
      ys.forEach(([a], i) => {
        if (!i) return;
        skyX.fillStyle = ramp[i];
        for (let r = -2; r < 0; r++) for (let x = (r & 1); x < VW; x += 2) skyX.fillRect(x, a + r, 1, 1);
        skyX.fillStyle = ramp[i - 1];
        for (let x = 1; x < VW; x += 2) skyX.fillRect(x, a + 1, 1, 1);
      });
    }
    ctx.drawImage(skyC, 0, 0);
  }

  function sunMoon(m, t) {
    const hz = oy + HZ;
    const sx = Math.round(VW * 0.8), sy = Math.round(hz - 74 + clamp(m / 0.62, 0, 1) * 96);
    if (sy < hz + 12) {
      const d = dusk(m);
      glow(ctx, mixCol('#fff2b0', '#ffb15a', d), sx, sy, 26, 0.35);
      disc(ctx, mixCol('#ffe27a', '#ff8a4a', d * 1.2 > 1 ? 1 : d * 1.2), sx, sy, 10);
      disc(ctx, mixCol('#fff6cf', '#ffd08a', d), sx - 2, sy - 2, 6);
      if (d < 0.3) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + t * 0.2; px(ctx, '#fff2b0', sx + Math.round(Math.cos(a) * 14), sy + Math.round(Math.sin(a) * 14)); }
    }
    const mk2 = clamp((m - 0.38) / 0.62, 0, 1);
    const mx = Math.round(VW * 0.86), my = Math.round(hz + 14 - mk2 * 88);
    if (my < hz + 10) {
      glow(ctx, LIGHT.moon, mx, my, 30, 0.22 * mk2 + 0.05);
      disc(ctx, '#f6f3df', mx, my, 9);
      disc(ctx, '#ffffff', mx - 2, my - 2, 5);
      disc(ctx, '#d9d4b8', mx + 3, my + 1, 2); px(ctx, '#d9d4b8', mx - 4, my + 3); disc(ctx, '#e2ddc4', mx - 1, my - 4, 1);
    }
    st.sun = { x: sx, y: sy }; st.moon = { x: mx, y: my };
  }

  function clouds2(m, t) {
    const set = m < 0.5 ? clouds.day : clouds.night;
    const span = VW + 80;
    set.forEach((cv, i) => {
      const speed = (m < 0.5 ? 2.2 : 1.2) * (1 + i * 0.25);
      const x = ((i * 157 + t * speed - st.camX * 0.06) % span + span) % span - 60;
      const y = oy + 18 + ((i * 37) % 60) - (i % 2) * 12;
      if (y + 18 < oy + HZ) ctx.drawImage(cv, Math.round(x), Math.round(y));
    });
  }

  function layer(name) {
    const L = layers[name];
    const sx = Math.round(L.f * (st.camX + MARGIN));
    const lv = Math.round(st.m * 16);
    if (lv < 16) ctx.drawImage(L.day, sx, 0, VW, SH, 0, oy, VW, SH);
    if (lv >= 16) ctx.drawImage(L.night, sx, 0, VW, SH, 0, oy, VW, SH);
    else if (lv > 0) {
      tctx.globalCompositeOperation = 'source-over';
      tctx.clearRect(0, 0, VW, SH);
      tctx.drawImage(L.night, sx, 0, VW, SH, 0, 0, VW, SH);
      tctx.globalCompositeOperation = 'destination-in';
      tctx.fillStyle = tctx.createPattern(bayerMask(lv), 'repeat');
      tctx.fillRect(0, 0, VW, SH);
      tctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(tmp, 0, oy);
    }
    return sx;
  }

  const wx = (x) => Math.round(x - st.camX);
  const visible = (x, pad = 40) => x > st.camX - pad && x < st.camX + VW + pad;

  function frame(now) {
    update(now);
    const t = reduced ? 12.4 : st.t, m = st.m, n = m >= 0.5, P = n ? NIGHT : DAY;
    ctx.clearRect(0, 0, VW, VH);
    sky(m, t);
    const starK = clamp((m - 0.45) / 0.45, 0, 1);
    drawStars(ctx, starData, VW, 0, oy + HZ - 6, t, starK);
    // shooting star
    if (starK > 0.9 && !reduced) {
      if (!st.shoot && Math.random() < 0.004) st.shoot = { x: 40 + Math.random() * (VW - 60), y: 10 + Math.random() * Math.max(20, oy + 40), t0: t };
      if (st.shoot) {
        const k = (t - st.shoot.t0) / 0.7;
        if (k > 1) st.shoot = null;
        else for (let i = 0; i < 10; i++) { const kk = k - i * 0.025; if (kk < 0) continue; px(ctx, i < 2 ? '#ffffff' : '#9fb0ff', st.shoot.x - kk * 60, st.shoot.y + kk * 26); }
      }
    }
    sunMoon(m, t);
    clouds2(m, t);
    if (m < 0.35 && !reduced) drawBirds(ctx, VW, oy + 46, t);
    const sxFar = layer('far');
    // life on the sea
    const boatX = ((40 + t * 3) % 900) - sxFar + 0;
    if (boatX > -20 && boatX < VW + 20) drawBoat(ctx, Math.round(boatX), oy + HZ + 6, n, t);
    if (!n) {
      for (let i = 0; i < 14; i++) {
        const k = Math.floor(t * 1.6 + i * 3.7);
        const gx = (k * 73 + i * 151) % (VW + 10), gy = oy + HZ + 2 + ((k * 31 + i * 17) % 26);
        R(ctx, '#f2fdff', gx, gy, 2 + (i % 3), 1);
      }
    } else if (st.moon) {
      for (let y = oy + HZ + 1; y < oy + HZ + 40; y += 2) {
        const w = Math.max(1, Math.round((10 - (y - oy - HZ) * 0.12) * (0.6 + 0.4 * Math.sin(t * 3 + y))));
        const jx = Math.round(Math.sin(t * 2 + y * 0.7) * 2);
        R(ctx, (y >> 1) % 2 ? '#c9d6ff' : '#8fa4e6', st.moon.x - (w >> 1) + jx, y, w, 1);
      }
    }
    const sxMid = layer('mid');
    const wm = MID_SPOTS.windmill;
    if (wm.x - sxMid > -20 && wm.x - sxMid < VW + 20) drawBlades(ctx, wm.x - sxMid, oy + wm.y, reduced ? 0.4 : t * (n ? 0.5 : 1.3), P);
    layer('near');
    nearLife(t, m, n, P);
    // sunset wash
    const d = dusk(m);
    if (d > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = d * 0.45; ctx.fillStyle = '#ff9a6a'; ctx.fillRect(0, 0, VW, VH);
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = d * 0.12; ctx.fillStyle = '#ffb36a'; ctx.fillRect(0, 0, VW, VH);
      ctx.restore();
    }
    return { animating: st.player.moving || transitioning() || Math.abs(camTarget() - st.camX) > 0.3 };
  }

  function nearLife(t, m, n, P) {
    const Y = (y) => y + oy;
    // smoke, cat, fountain, clock
    if (visible(SPOTS.smoke.x)) drawSmoke(ctx, wx(SPOTS.smoke.x), Y(SPOTS.smoke.y), t, n);
    if (visible(SPOTS.cat.x)) drawCat(ctx, wx(SPOTS.cat.x), Y(SPOTS.cat.y), t, n);
    if (visible(SPOTS.fountain.x)) drawSpray(ctx, wx(SPOTS.fountain.x), Y(SPOTS.fountain.y), t, n);
    if (visible(SPOTS.clock.x)) {
      const d = new Date(), h = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * Math.PI * 2, mi = d.getMinutes() / 60 * Math.PI * 2;
      const cx = wx(SPOTS.clock.x), cy = Y(SPOTS.clock.y);
      for (let s = 1; s <= 4; s++) px(ctx, '#2b2032', cx + Math.round(Math.sin(mi) * s), cy - Math.round(Math.cos(mi) * s));
      for (let s = 1; s <= 2; s++) px(ctx, '#c93b3b', cx + Math.round(Math.sin(h) * s), cy - Math.round(Math.cos(h) * s));
    }
    // mast light
    if (visible(SPOTS.mast.x)) {
      const on = (t % 1.6) < 0.7;
      if (on) { px(ctx, '#ff4f5a', wx(SPOTS.mast.x), Y(SPOTS.mast.y)); if (n) glow(ctx, '#ff4f5a', wx(SPOTS.mast.x), Y(SPOTS.mast.y), 6, 0.35); }
    }
    // windows: during dusk they switch on one by one; at night a few blink off and on again
    if (m > 0 && m < 1) {
      const lit = clamp((m - 0.35) / 0.55, 0, 1);
      windows.forEach((w, i) => { if (i / windows.length >= lit && visible(w.x)) { R(ctx, NIGHT.gdark2, wx(w.x), Y(w.y), w.w, w.h); } });
    } else if (m >= 1 && !reduced) {
      const k = Math.floor(t / 5);
      [k * 7, k * 13 + 3].forEach((j) => { const w = windows[j % windows.length]; if (w && visible(w.x) && (t % 5) > 2.2) R(ctx, NIGHT.gdark2, wx(w.x), Y(w.y), w.w, w.h); });
    }
    // neon flicker
    if (n && visible(SPOTS.neon.x)) {
      const f = Math.sin(t * 13) * Math.sin(t * 2.7);
      if (f > 0.93) { ctx.save(); ctx.globalAlpha = 0.7; R(ctx, '#2b2436', wx(SPOTS.neon.x), Y(SPOTS.neon.y), SPOTS.neon.w, SPOTS.neon.h); ctx.restore(); }
      else glow(ctx, LIGHT.cyan, wx(SPOTS.neon.x + 11), Y(SPOTS.neon.y + 5), 14, 0.12);
    }
    // hover brackets
    if (st.hover >= 0) {
      const b = STOPS[st.hover].box;
      drawBrackets(ctx, wx(b[0]), Y(b[1]) - 2, wx(b[2]), Y(b[3]) + 2, t, n ? LIGHT.warm : '#ffffff');
    }
    // walker and bot
    const p = st.player;
    drawWalker(ctx, wx(p.x), Y(FEET - 20), { dir: p.dir, frame: Math.floor(p.dist / 5), moving: p.moving, night: n, t });
    drawBot(ctx, wx(st.bot.x), Y(st.bot.y), { t, night: n, dir: p.dir });
    // lighthouse beam
    if (n && visible(SPOTS.beacon.x, 200)) {
      const bx = wx(SPOTS.beacon.x), by = Y(SPOTS.beacon.y), a = t * 0.9, cs = Math.cos(a), sn = Math.sin(a);
      const len = 150, spread = 7 + Math.abs(sn) * 10;
      ctx.save(); ctx.globalAlpha = 0.14 + Math.abs(cs) * 0.08; ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.moveTo(bx, by - 2); ctx.lineTo(bx + cs * len, by - spread); ctx.lineTo(bx + cs * len, by + spread); ctx.lineTo(bx, by + 2); ctx.closePath(); ctx.fill();
      ctx.restore();
      if (sn > 0.85) glow(ctx, '#fff3c4', bx, by, 18, 0.35);
    } else if (!n && visible(SPOTS.beacon.x)) {
      if ((t % 3) < 0.25) px(ctx, '#ffffff', wx(SPOTS.beacon.x) + 2, Y(SPOTS.beacon.y) - 2);
    }
    drawFireflies(ctx, st.camX, VW, oy, GY, t, clamp((m - 0.6) / 0.4, 0, 1) * (reduced ? 0 : 1));
    // foreground grass, moving a little faster than the street for depth
    const fx = st.camX * 1.3, gap = 96;
    const g1 = n ? '#12323a' : '#3f7a40', g2 = n ? '#1c4950' : '#62ae47', g3 = n ? '#2f6a6a' : '#9bd65e';
    for (let i = -1; i < VW / gap + 2; i++) {
      const base = Math.floor(fx / gap) + i, x = Math.round(base * gap - fx + ((base * 37) % 40));
      const yy = Y(SH) + 1, sway = reduced ? 0 : Math.round(Math.sin(t * 1.6 + base) * 0.6);
      [4, 7, 10, 6, 8, 5].forEach((h, k) => {
        const bx = x + k * 2;
        R(ctx, g1, bx, yy - h, 1, h);
        px(ctx, g2, bx + (h > 6 ? sway : 0), yy - h - 1);
        if (h > 6) px(ctx, g3, bx + sway, yy - h - 2);
      });
      if (base % 3 === 0) { px(ctx, n ? '#b4477a' : '#ff6f86', x + 5 + sway, yy - 12); px(ctx, n ? '#b8a04f' : '#ffd84a', x + 5 + sway, yy - 11); }
    }
  }

  /* ---------- hit testing (css pixels relative to canvas) ---------- */
  function hit(cx, cy) {
    const ax = cx / scale, ay = cy / scale, wxp = ax + st.camX, sy = ay - oy;
    for (const s of [st.sun, st.moon]) if (s && Math.hypot(ax - s.x, ay - s.y) < 14) return { type: 'sky' };
    const c = SPOTS.cat;
    if (wxp >= c.x - 2 && wxp <= c.x + 12 && sy >= c.y - 4 && sy <= c.y + 8) return { type: 'cat' };
    for (let i = 0; i < STOPS.length; i++) { const b = STOPS[i].box; if (wxp >= b[0] && wxp <= b[2] && sy >= b[1] && sy <= b[3] + 26) return { type: 'stop', index: i }; }
    if (sy > HZ && sy < HZ + 30) return { type: 'sea' };
    if (Math.abs(wxp - st.player.x) < 8 && sy > FEET - 22 && sy < FEET + 2) return { type: 'walker' };
    if (Math.abs(wxp - st.bot.x) < 7 && Math.abs(sy - st.bot.y - 4) < 7) return { type: 'bot' };
    return null;
  }

  return {
    layout, frame, setNight, goTo, hit,
    get stop() { return st.stop; },
    get moving() { return st.player.moving; },
    get busy() { return st.player.moving || transitioning(); },
    setHover(i) { st.hover = i; },
    /* css position of a world point, for DOM bubbles */
    botScreen() { return { x: (st.bot.x - st.camX) * scale, y: (st.bot.y + oy) * scale }; },
    stopScreen(i) { const b = STOPS[i].box; return { x: ((b[0] + b[2]) / 2 - st.camX) * scale, y: (b[1] + oy) * scale }; },
    get scale() { return scale; }
  };
}
