// What is planted when, in what light, and the studio the garden stands in: a pale sky, hills of frosted glass, a blurred
// garden far off, and a smooth pale floor for the coloured light to fall on.

import { TAU, mixHex, rgba, rngOf } from './glass.js';

// the hour: the sky from its top down, the floor from far to near, the hills, the glow round the sun, how long shadows
// fall, and the light the glass is seen in
export const HOUR = {
  dawn: { sky: ['#dfaec6', '#f6d3cb', '#fdebdb'], floor: ['#f3dcd6', '#fbf1ec'], hill: ['#e6bfd0', '#d3c3e2', '#f0cfc6'], glow: '#ffd9a8', sun: '#ffb07a', cast: [0.95, 0.24], shade: ['#7a5a8c', 0.24], light: { light: [1.04, 0.97, 0.94], amb: 0.95, gather: 0.8 } },
  day: { sky: ['#a9cbe8', '#d6e6f1', '#f4f6f6'], floor: ['#e8eef2', '#fcfcfb'], hill: ['#b9d5e6', '#c4e0dc', '#d6e8d8'], glow: '#fffbe6', sun: '#ffd23c', cast: [0.52, 0.3], shade: ['#5a6690', 0.2], light: {} },
  dusk: { sky: ['#4a3f86', '#b9688f', '#ffb184'], floor: ['#c98490', '#7d5d92'], hill: ['#8a5a9c', '#a8648e', '#c87a86'], glow: '#ffc98a', sun: '#ff7a3a', cast: [1.05, 0.24], shade: ['#2e1c56', 0.34], light: { light: [1.05, 0.93, 0.9], amb: 0.92, gather: 0.85, sky: [1, 0.9, 0.84] } },
  night: { sky: ['#090d2a', '#18204f', '#37407e'], floor: ['#2c3570', '#121839'], hill: ['#26306a', '#2a3a72', '#30407a'], glow: '#a9bcff', sun: '#f4efdc', cast: [0.5, 0.3], shade: ['#050818', 0.4], light: { light: [0.8, 0.86, 1.06], amb: 0.58, gather: 0.75, glow: 0.56, spec: 0.7, sky: [0.8, 0.87, 1] }, night: true },
};
export const AIR = {
  clear: { clouds: 2, wind: 0.25 }, cloudy: { clouds: 6, wind: 0.5, dull: 0.35 }, fog: { clouds: 3, wind: 0.12, dull: 0.35, mist: 1 }, haze: { clouds: 1, wind: 0.12, dull: 0.15, veil: ['#f0cf9a', 0.24] },
  dust: { clouds: 1, wind: 1.1, dull: 0.25, veil: ['#cf9a5a', 0.32], motes: 46 }, rain: { clouds: 6, wind: 0.6, dull: 0.5, rain: 60 }, snow: { clouds: 5, wind: 0.3, dull: 0.25, snow: 70 }, storm: { clouds: 7, wind: 1.6, dull: 0.7, rain: 110 },
};

// Each season's beds. tall: eight stems, four on each side; ground: what stands on the floor, two left and three right;
// low: the little ones in the distance; hang: the fruit on the left branch and the right; bark, leaves; wings: the
// butterflies' colours; birds. A tall entry with fruit bears it along its stem.
const RED = '#e8202e', ORANGE = '#ff7a1c', GOLD = '#ffc21e', BLUE = '#1c6af0', TEAL = '#12a8a0', PLUM = '#7a1c9c', PINK = '#ff5a96';
const vine = (fruit, ...args) => ({ fruit, args });
const BLUEBIRD = ['#1c8ae8', '#ffb04a', '#1c4ae8'], ROBIN = ['#e8323c', '#ffe0b8'], FINCH = ['#ffb81c', '#fff0b0', '#ff7a1c'], KING = ['#0aa8b8', '#ff8a3a', '#0a6ac8'], WREN = ['#8a5ae8', '#f0d8ff'];
export const BEDS = {
  winter: { tall: [['cup', '#5aa8ff', '#fff2c0'], ['bell', '#7ab8ff'], ['cup', '#e85a9a', '#fff2c0'], ['tulip', '#e83a5a'], ['cup', '#8a6af0'], ['bell', '#bcd8ff'], ['cup', '#3ac0d8', '#fff2c0'], ['tulip', '#c83ae0']], ground: [['cabbage', '#8a5ac8'], ['mushroom'], ['carrot'], ['pomegranate'], ['cactus']], low: [['cup', '#a8ccff'], ['bell', '#e8f2ff'], ['cup', '#d8b8ff']], hang: [['persimmon'], ['bauble', '#ff8aa0'], ['bauble', '#8fd0ff'], ['cherry']], leaves: null, bark: '#8a6a5a', wings: [['#5ab8ff', '#e0f0ff'], ['#c88aff', '#ffd0f0'], ['#ff8ab0', '#ffe0e8']], birds: [ROBIN, BLUEBIRD] },
  plum: { tall: [['tulip', PINK], ['cup', '#ff9ac0'], ['tulip', '#ffd23c'], ['cup', PLUM], ['cup', '#ffffff', '#ffcf4a'], ['tulip', '#c83af0'], ['cup', PINK], ['tulip', RED]], ground: [['cabbage'], ['strawberry'], ['carrot'], ['cauliflower'], ['cactus']], low: [['bell', '#b08aff'], ['cup', '#ffb0d0'], ['bell', '#8ab8ff']], hang: [['blossom', '#ff9ac0'], ['cherry'], ['blossom', '#ffc8dc']], leaves: null, bark: '#8a5a44', wings: [['#ff7ab0', '#ffe0a0'], ['#ffb81c', '#fff0b0'], ['#7ab0ff', '#d8c8ff']], birds: [WREN, FINCH] },
  sakura: { tall: [['tulip', RED], ['poppy', PINK, '#ff9ac8', '#ffc0d8'], ['tulip', GOLD], ['cup', '#b05af0'], ['poppy', BLUE, '#3ab8ff', '#1c8af0'], ['tulip', PINK], ['cup', ORANGE], ['tulip', '#c83af0']], ground: [['strawberry'], ['cabbage'], ['carrot'], ['pineapple'], ['cactus']], low: [['bell', '#8a9aff'], ['tulip', PINK], ['daisy', '#ffffff', '#ffb01c', 11]], hang: [['blossom', '#ffb0cc'], ['cherry'], ['blossom', '#ff8ab4']], leaves: ['#7fc86a'], bark: '#9a5a44', petals: '#ffb8d0', wings: [['#ff7ab0', '#ffd0e0'], ['#4ab0ff', '#c8f0ff'], ['#ffc21e', '#fff4c0']], birds: [FINCH, BLUEBIRD], hummer: ['#12a86a', '#ff2a6a'] },
  summer: { tall: [['poppy', RED, ORANGE, GOLD], ['cup', '#ff8a1c'], ['poppy', BLUE, '#1ca8ff', '#1c8af0'], vine(['tomato'], RED), ['poppy', ORANGE, GOLD, RED], ['cup', PLUM], ['daisy', GOLD], ['poppy', RED, '#ff3a5a', ORANGE]], ground: [['strawberry'], ['corn'], ['pineapple'], ['melon'], ['cactus']], low: [['cup', '#5ad07a', '#f0ffb0'], ['poppy', RED, ORANGE], ['bell', '#7a8aff']], hang: [['lemon'], ['cherry'], ['orange']], leaves: ['#3fb85a', '#2a9a6a'], bark: '#a9743c', wings: [['#ff8a1c', '#ffc21e'], ['#1c9af0', '#6ae0ff'], ['#e83a8a', '#ffb0d8'], ['#5ac83a', '#f0f08a']], birds: [BLUEBIRD, FINCH], hummer: ['#12a86a', '#ff2a4a'] },
  autumn: { tall: [['daisy', '#ff6a1c', '#7a3a1c'], ['cup', '#c8281c'], ['marigold', '#ff8a10'], vine(['aubergine'], PLUM), ['cup', GOLD, '#fff2a0'], ['daisy', '#c82a3a', '#ffb01c'], ['marigold', '#ffc21e'], ['cup', PLUM]], ground: [['mushroom'], ['pumpkin'], ['pomegranate'], ['corn'], ['cauliflower']], low: [['daisy', '#ff8a5a', '#8a3a1c', 11], ['marigold', '#ffb01c'], ['cup', '#c84a8a']], hang: [['grapes'], ['persimmon'], ['pomegranate']], leaves: ['#ff8a2a', '#e8481c', '#ffc23a'], bark: '#7a4a2c', fallen: ['#ff8a2a', '#e8481c', '#ffc23a'], wings: [['#ff7a1c', '#ffc83a'], ['#c8283a', '#ff9a5a'], ['#a85af0', '#ffd0a0']], birds: [ROBIN, KING] },
  cool: { tall: [['marigold', '#ff8a10'], ['cup', '#e83a7a'], ['daisy', '#ffc61e'], ['cup', PLUM], ['poppy', RED, ORANGE, GOLD], ['marigold', '#ffc21e'], ['cup', '#3a8af0', '#fff2a0'], ['daisy', '#ff6a8a', '#ffc21e']], ground: [['carrot'], ['cauliflower'], ['pomegranate'], ['cabbage'], ['cactus']], low: [['marigold', '#ff9a1c'], ['daisy', '#ffffff', '#ffb01c', 11], ['cup', '#ff9ac0']], hang: [['orange'], ['lemon'], ['pomegranate']], leaves: ['#3fae5a', '#2a9a6a'], bark: '#a9743c', wings: [['#ff8a1c', '#ffc21e'], ['#e83a8a', '#ffb0d8'], ['#1c9af0', '#8ae8ff']], birds: [KING, ROBIN], hummer: ['#7a2ae0', '#ff8a1c'] },
  spring: { tall: [['poppy', '#ff5a1c', RED, ORANGE], ['daisy', '#ffd21e'], ['tulip', PINK], ['cup', '#ff9a1c'], ['daisy', '#ffe04a'], ['poppy', RED, '#ff3a6a', PINK], ['cup', TEAL, '#fff2a0'], ['tulip', ORANGE]], ground: [['strawberry'], ['cabbage'], ['carrot'], ['pineapple'], ['saguaro']], low: [['daisy', '#ffd21e', '#c97a1c', 11], ['poppy', ORANGE, GOLD], ['bell', '#ff8ac0']], hang: [['lemon'], ['strawberry'], ['blossom', '#ff7a4a']], leaves: ['#7fc83a', '#4ab85a'], bark: '#a06a3c', petals: '#ff8a4a', wings: [['#ffc21e', '#fff0a0'], ['#ff5a8a', '#ffc0a0'], ['#3ab8ff', '#c8f0ff']], birds: [FINCH, KING], hummer: ['#1c8ae8', '#ff4a1c'] },
  hot: { tall: [['daisy', '#ffc61e'], ['cup', '#ff4a2a'], ['poppy', '#ff9a1c', GOLD, RED], vine(['tomato'], RED), vine(['aubergine'], PLUM), ['cup', '#ff5a96'], ['poppy', RED, ORANGE, GOLD], ['daisy', '#ffb01c']], ground: [['dragonfruit'], ['melon'], ['pineapple'], ['corn'], ['saguaro']], low: [['cup', '#ff8a1c'], ['daisy', '#ffd23c', '#c97a1c', 11], ['cup', '#ff6a9a']], hang: [['lychee'], ['mango'], ['lychee']], leaves: ['#3fae4a', '#2a8a5a'], bark: '#a9743c', wings: [['#ff6a1c', '#ffd23c'], ['#12b8a8', '#b0ffe0'], ['#e8283c', '#ffb07a']], birds: [KING, FINCH], hummer: ['#12a86a', '#ff2a6a'] },
  monsoon: { tall: [['lotus', PINK], ['cup', TEAL, '#fff2a0'], ['lotus', '#ffffff'], ['cup', '#8a3af0'], ['lotus', '#ff8ac0'], ['bell', '#5a7aff'], ['cup', BLUE, '#ffe07a'], ['lotus', '#e83a9a']], ground: [['dragonfruit'], ['corn'], ['mushroom'], ['pineapple'], ['cabbage']], low: [['lotus', PINK], ['cup', '#8ad0ff'], ['lotus', '#ffd0e8']], hang: [['mango'], ['grapes', '#4a2a9a'], ['lychee']], leaves: ['#1f9e4a', '#12805a'], bark: '#8a6238', wings: [['#1cb8c8', '#a0ffe8'], ['#c83af0', '#ffc0f0'], ['#ffb81c', '#fff0a0']], birds: [KING, WREN], hummer: ['#0a9a8a', '#c82af0'] },
  postmonsoon: { tall: [['marigold', '#ff7a10'], ['lotus', PINK], ['marigold', '#ffc21e'], vine(['aubergine'], PLUM), ['daisy', '#ffd21e'], ['marigold', '#ff5a1c'], ['cup', PLUM], ['poppy', ORANGE, RED, GOLD]], ground: [['pumpkin'], ['pomegranate'], ['cauliflower'], ['dragonfruit'], ['corn']], low: [['marigold', '#ff9a1c'], ['marigold', '#ffd23c'], ['cup', '#ff7ab0']], hang: [['pomegranate'], ['orange'], ['grapes']], leaves: ['#3fae5a', '#8ab83a'], bark: '#a06a3c', wings: [['#ff8a1c', '#ffd23c'], ['#a83af0', '#ffb0e8'], ['#1ca8c8', '#c0fff0']], birds: [BLUEBIRD, ROBIN], hummer: ['#12a86a', '#ff8a1c'] },
};
export const STEM = { deep: '#167a44', mid: '#4fc47e', pale: '#c9f5d2', shine: '#ffffff' };

// where they stand: [across the window, how near 0..1, size, height of the stem, lean]
export const TALL = [[0.04, 0.7, 1.16, 290, 0.06], [0.12, 0.25, 0.94, 176, -0.05], [0.178, 0.55, 1.2, 318, -0.02], [0.335, 0.2, 0.9, 160, 0.05], [0.768, 0.35, 1.02, 232, -0.12], [0.838, 0.12, 0.92, 262, 0.02], [0.9, 0.55, 1.02, 190, -0.06], [0.967, 0.6, 1.16, 312, -0.06]];
export const GROUND = [[0.118, 0.92, 0.95], [0.268, 0.7, 1.02], [0.7, 0.76, 1], [0.823, 0.95, 0.95], [0.944, 1.04, 0.92]];
export const LOW = [[0.36, 0.04, 0.42, 74, 0.05], [0.41, 0.12, 0.44, 54, -0.05], [0.455, 0, 0.36, 66, 0.04], [0.55, 0.02, 0.36, 60, 0], [0.592, 0.1, 0.45, 78, 0.06], [0.645, 0.02, 0.4, 56, -0.06]];

/** Paints everything that keeps still, once: g is in window units. pics are a few flowers for the far garden. */
export function paintBack(g, W, H, k, look, h, air, bed, pics, u) {
  const dusk = look.time === 'dusk', dull = c => mixHex(c, h.night ? '#1a1f3a' : dusk ? '#453f63' : '#a9b0bb', (air.dull || 0) * (h.night ? 0.5 : dusk ? 0.95 : 0.55)), r = rngOf(31), hz = H * 0.7;
  const down = (cs, a, b) => { const q = g.createLinearGradient(0, a, 0, b); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), dull(c))); return q; };
  g.fillStyle = down(h.sky, 0, hz); g.fillRect(0, 0, W, hz + 2);
  const glow = (x, y, R, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, rgba(c, a)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
  const [sx, sy] = sunAt(look, W, H); glow(sx, sy, H * 0.75, h.glow, (h.night ? 0.24 : 0.8) * (1 - (air.dull || 0)));
  if (h.night && !air.dull) for (let i = 0; i < 130; i++) { const s = 0.4 + r() * 1.1; g.globalAlpha = 0.25 + r() * 0.6; g.fillStyle = '#e6ecff'; g.beginPath(); g.arc(r() * W, r() * hz * 0.86, s, 0, TAU); g.fill(); } g.globalAlpha = 1;
  // hills of frosted glass, each with light along its top edge
  h.hill.forEach((c, i) => {
    const y = x => hz - H * (0.15 - i * 0.045) - Math.sin(x / W * (3.1 + i * 1.3) + i * 2.1 + 0.6) * H * 0.045 - Math.sin(x / W * (7 + i * 2) + i) * H * 0.012;
    const path = () => { g.beginPath(); g.moveTo(-5, hz + 9); for (let x = -5; x <= W + 8; x += 8) g.lineTo(x, y(x)); g.lineTo(W + 8, hz + 9); g.closePath(); };
    path(); const q = g.createLinearGradient(0, hz - H * 0.22, 0, hz); q.addColorStop(0, rgba(dull(mixHex(c, '#ffffff', h.night ? 0.08 : 0.35)), 0.72)); q.addColorStop(1, rgba(dull(c), 0.4)); g.fillStyle = q; g.fill();
    g.save(); g.clip(); g.beginPath(); for (let x = -5; x <= W + 8; x += 8) g.lineTo(x, y(x) + 2.5); g.strokeStyle = `rgba(255,255,255,${h.night ? 0.2 : 0.75})`; g.lineWidth = 3; g.stroke(); g.beginPath(); for (let x = -5; x <= W + 8; x += 8) g.lineTo(x, y(x) + 11); g.strokeStyle = `rgba(255,255,255,${h.night ? 0.05 : 0.2})`; g.lineWidth = 9; g.stroke(); g.restore();
  });
  // the floor
  g.fillStyle = down(h.floor, hz, H); g.fillRect(0, hz, W, H - hz); { const q = g.createLinearGradient(0, hz - 14, 0, hz + 22); q.addColorStop(0, rgba(dull(h.floor[0]), 0)); q.addColorStop(0.42, rgba(dull(h.floor[0]), 0.95)); q.addColorStop(1, rgba(dull(h.floor[0]), 0)); g.fillStyle = q; g.fillRect(0, hz - 14, W, 36); }
  // the garden far off, out of focus
  const q = 0.25, c = document.createElement('canvas'); c.width = Math.ceil(W * q); c.height = Math.ceil(H * q); const b = c.getContext('2d'); b.setTransform(q, 0, 0, q, 0, 0); b.filter = `blur(${(1.3 * u).toFixed(1)}px)`;
  for (let i = 0; i < 46; i++) { const x = (i + r()) / 46 * W, mid = Math.abs(x / W - 0.5) < 0.2, hh = H * (mid ? 0.025 + r() * 0.035 : 0.05 + r() * 0.13), p = pics[Math.floor(r() * pics.length)], s = u * (0.26 + r() * 0.24) * (mid ? 0.7 : 1); b.strokeStyle = h.night ? '#2f7a6a' : '#6cc08a'; b.lineWidth = 3 * u; b.beginPath(); b.moveTo(x, hz + 8); b.quadraticCurveTo(x + 5, hz - hh * 0.5, x + (r() - 0.5) * 24, hz - hh); b.stroke(); b.drawImage(p.c, x - p.ox * s, hz - hh - p.oy * s, p.w * s, p.h * s); }
  b.filter = 'none'; g.globalAlpha = h.night ? 0.6 : 0.62; g.drawImage(c, 0, 0, W, H); g.globalAlpha = 1;
  // patches of coloured light lying on the floor
  g.save(); g.beginPath(); g.rect(0, hz, W, H - hz); g.clip(); g.translate(0, hz); g.scale(1, 0.24); const cs = bed.wings.flat();
  for (let i = 0; i < 9; i++) glowAt(g, r() * W, H * (0.15 + r()), H * (0.12 + r() * 0.2), cs[i % cs.length], (h.night ? 0.17 : 0.13) * (1 - (air.dull || 0) * 0.7)); g.restore();
  if (air.veil) { const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, rgba(air.veil[0], air.veil[1] * 0.4)); v.addColorStop(0.7, rgba(air.veil[0], air.veil[1] * (h.night ? 0.5 : 1.5))); v.addColorStop(1, rgba(air.veil[0], air.veil[1] * 0.4)); g.fillStyle = v; g.fillRect(0, 0, W, H); }
}
function glowAt(g, x, y, R, c, a) { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, rgba(c, a)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }

/** Where the sun or the moon is, and how big. */
export function sunAt({ time, u = 0.5 }, W, H) {
  const y = time === 'dawn' ? 0.5 - 0.24 * u : time === 'dusk' ? 0.26 + 0.24 * u : 0.215 - 0.05 * Math.sin(Math.PI * u);
  return [W * (0.695 + (time === 'day' || time === 'night' ? 0.03 * u : 0)), H * y, H * 0.045];
}
