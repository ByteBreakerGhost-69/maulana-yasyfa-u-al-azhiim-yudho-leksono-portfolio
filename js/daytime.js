/* The town clock (morning <-> night) and the drifting petals / fireflies over the page. */

import { setNight, halo, E, hash, clamp01 } from './art.js';

const DURATION = 3800; // ms for a full sunrise or sunset

export function createClock(startNight) {
  let value = startNight ? 1 : 0, from = value, to = value, began = 0;
  setNight(value);
  return {
    get value() { return value; },
    get moving() { return value !== to; },
    set(night, instant) {
      from = value; to = night ? 1 : 0; began = performance.now();
      if (instant) { value = from = to; setNight(value); }
    },
    update(now) {
      if (value === to) return false;
      const p = clamp01((now - began) / (DURATION * Math.abs(to - from) || 1));
      value = p >= 1 ? to : from + (to - from) * p;
      setNight(value);
      return true;
    }
  };
}

export function createAmbient(canvas) {
  const c = canvas.getContext('2d');
  let W = 0, H = 0;
  return {
    resize(scale) {
      W = Math.ceil(innerWidth / scale); H = Math.ceil(innerHeight / scale);
      canvas.width = W; canvas.height = H;
      canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    },
    draw(m, night) {
      c.clearRect(0, 0, W, H);
      const count = Math.min(18, Math.round((W * H) / 6500));
      for (let i = 0; i < count; i++) {
        if (night > 0.6) {
          const x = Math.round(hash(i + 1) * W + Math.sin(m * 0.4 + i * 2) * 14);
          const y = Math.round(hash(i + 2) * H + Math.cos(m * 0.55 + i) * 10);
          const g = (0.5 + 0.5 * Math.sin(m * 2 + i * 3)) * clamp01((night - 0.6) * 3);
          if (g > 0.15) { halo(c, x, y, 5, '#c9ff6a', g); c.globalAlpha = g; E(c, '#f6ffb8', x, y, 1, 1); c.globalAlpha = 1; }
        } else if (night < 0.4) {
          const p = (m * (0.025 + hash(i) * 0.02) + hash(i + 5)) % 1;
          const x = Math.round((hash(i + 2) * W + p * 90 + Math.sin(m * 1.6 + i) * 6) % W), y = Math.round(p * (H + 10)) - 5;
          c.globalAlpha = 0.9;
          if (i % 3 === 0) { E(c, '#ffffff', x, y, 1, 1); E(c, '#ffd23f', x + 1, y + 1, 1, 1); }
          else { const flip = Math.floor(m * 3 + i) % 2; E(c, '#ff9fc0', x, y, flip ? 2 : 1, 1); E(c, '#ffc9da', x + (flip ? 1 : 0), y + 1, flip ? 1 : 2, 1); }
          c.globalAlpha = 1;
        }
      }
    }
  };
}
