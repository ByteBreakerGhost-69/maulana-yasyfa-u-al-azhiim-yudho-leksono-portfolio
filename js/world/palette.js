/* Two hand-picked palettes with the same keys. The night palette is not a darker day:
   it moves to indigo and teal, and every light source turns warm. */

export const DAY = {
  ink: '#2b2032', white: '#fffaf0', shadow: 'rgba(43,32,50,.22)',
  sea1: '#86d6ea', sea2: '#58b6da', sea3: '#3a8fbf', sea4: '#2c74a6', foam: '#eafcff',
  far1: '#b9d3ee', far2: '#9fbde3', far3: '#88a6d4', isl1: '#8cc3a3', isl2: '#6aa88d',
  hill1: '#a8d96c', hill2: '#7fbf57', hill3: '#5a9a48', hill4: '#3f7a40',
  tree1: '#9bd65e', tree2: '#62ae47', tree3: '#3c8040', tree4: '#285c34', trunk: '#7d4e34', trunk2: '#55331f',
  grass1: '#b0e070', grass2: '#7cc152', grass3: '#4f9341',
  path1: '#efdcb3', path2: '#d6bb8a', path3: '#b0936a',
  cob1: '#cdbda2', cob2: '#ab9a7e', cob3: '#86755d',
  stone1: '#e4e0d3', stone2: '#bdb6a4', stone3: '#908878', stone4: '#665e52',
  plas1: '#fff4df', plas2: '#f2ddb9', plas3: '#d5b890',
  blu1: '#e2f1ff', blu2: '#bcd8f2', blu3: '#93b2d6',
  brick1: '#de7c52', brick2: '#bb5b3d', brick3: '#8e4231',
  wood1: '#c98d57', wood2: '#9d643a', wood3: '#704226', wood4: '#4b2b1a',
  roof1: '#ef6b4c', roof2: '#c94b3a', roof3: '#933131',
  slate1: '#7495c9', slate2: '#5674a3', slate3: '#3d557e',
  cop1: '#79d6b6', cop2: '#4fae94', cop3: '#33806e',
  metal1: '#e6ecf3', metal2: '#aeb9c9', metal3: '#717e93',
  glass1: '#dff6ff', glass2: '#9ad7f2', glass3: '#62a8d3', gdark1: '#9ad7f2', gdark2: '#62a8d3',
  lit1: '#dff6ff', lit2: '#9ad7f2', lit3: '#62a8d3',
  gold1: '#ffe384', gold2: '#f6bb43', gold3: '#c3842c',
  red1: '#ff6159', red2: '#c93b3b', teal1: '#45c4b0', teal2: '#2a8f84',
  fR: '#ff6f86', fY: '#ffd84a', fP: '#c590ff', fW: '#ffffff', fB: '#73b9ff',
  lamp: '#f7f2dc', neon: '#8b98a7', neon2: '#8b98a7', water: '#7fd2f0',
  cloud1: '#ffffff', cloud2: '#e8f2fb', cloud3: '#c6dbef'
};

export const NIGHT = {
  ink: '#0a0a1c', white: '#d5daf6', shadow: 'rgba(5,5,20,.35)',
  sea1: '#2f5288', sea2: '#223f72', sea3: '#192f5a', sea4: '#122348', foam: '#7f9dd0',
  far1: '#323d72', far2: '#29315f', far3: '#20274f', isl1: '#24345e', isl2: '#1d2a50',
  hill1: '#225561', hill2: '#1a4350', hill3: '#133440', hill4: '#0e2732',
  tree1: '#246060', tree2: '#1a4a50', tree3: '#12363f', tree4: '#0c2630', trunk: '#30243a', trunk2: '#1f1729',
  grass1: '#275d5e', grass2: '#1c4950', grass3: '#14363f',
  path1: '#535384', path2: '#424171', path3: '#32315c',
  cob1: '#4a4980', cob2: '#3b3a6b', cob3: '#2c2b55',
  stone1: '#6a6ea0', stone2: '#535789', stone3: '#3f4270', stone4: '#2b2d50',
  plas1: '#7177ac', plas2: '#5c6197', plas3: '#474b80',
  blu1: '#6680b8', blu2: '#52699f', blu3: '#405386',
  brick1: '#80507a', brick2: '#653f63', brick3: '#4a2e4c',
  wood1: '#634866', wood2: '#4e3753', wood3: '#39273f', wood4: '#26182c',
  roof1: '#93436a', roof2: '#723454', roof3: '#50243e',
  slate1: '#3f4f88', slate2: '#323f71', slate3: '#25305a',
  cop1: '#31767f', cop2: '#265f6a', cop3: '#1b4653',
  metal1: '#97a3d0', metal2: '#6f7aa8', metal3: '#4d5680',
  glass1: '#fff0b8', glass2: '#ffcc66', glass3: '#f2a043', gdark1: '#2c3870', gdark2: '#1f2858',
  lit1: '#fff0b8', lit2: '#ffcc66', lit3: '#f2a043',
  gold1: '#e9c36a', gold2: '#c4943d', gold3: '#8f6427',
  red1: '#ff5277', red2: '#a3304f', teal1: '#2f8a8a', teal2: '#1f6066',
  fR: '#b4477a', fY: '#b8a04f', fP: '#7451a6', fW: '#a3aad8', fB: '#4065a8',
  lamp: '#fff6c8', neon: '#62f7ff', neon2: '#ff63cc', water: '#4f78c0',
  cloud1: '#535a96', cloud2: '#3d437c', cloud3: '#2c3164'
};

/* the warm glow every light source shares */
export const LIGHT = { warm: '#ffcf6e', hot: '#fff3c4', amber: '#ff9f43', cyan: '#62f7ff', pink: '#ff63cc', moon: '#dfe8ff' };

/* sky ramps, zenith first */
export const SKY = {
  day:   ['#3d9ce8', '#4fabef', '#66baf3', '#80c8f5', '#9cd6f6', '#bce4f5', '#daf0f1', '#f2f5e4'],
  dusk:  ['#2a2766', '#45317e', '#6b3c8e', '#9a4891', '#cb5a86', '#ee7a6e', '#ffa05e', '#ffd07a'],
  night: ['#05071a', '#080c26', '#0d1434', '#121c43', '#17244f', '#1c2d5b', '#223766', '#2c4672']
};

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
export function mix(a, b, t) { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); }

/* 0 = day, 0.5 = sunset, 1 = night; snapped to steps so it reads as a palette swap */
export function skyRamp(m) {
  const q = Math.round(m * 16) / 16;
  if (q <= 0.5) return SKY.day.map((c, i) => mix(c, SKY.dusk[i], q * 2));
  return SKY.dusk.map((c, i) => mix(c, SKY.night[i], (q - 0.5) * 2));
}
/* bell curve peaking at sunset */
export const dusk = (m) => Math.max(0, 1 - Math.abs(m - 0.5) * 2.2);
