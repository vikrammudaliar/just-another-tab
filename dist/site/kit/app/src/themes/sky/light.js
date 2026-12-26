// The colours of the hours, the airs and the year. Every colour is [r, g, b] from 0 to 1, as it is on the screen.
import { clamp, ease, mix } from './astro.js';

const C = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), blend = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
// top, middle and foot of the sky; the glow about the sun; a cloud's lit side and its shaded one; the light on the land
// from the side and from all around; and how much of the night's sky shows, from 0 to 1
const KEYS = {
  dawn: [
    { u: 0, top: '#0a1238', mid: '#2b2f6b', low: '#8b5a86', glow: '#ff9a7a', lit: '#8a6a92', dim: '#2f2f5c', sun: '#6a4a78', all: '#2c3263', dark: 0.75 },
    { u: 0.5, top: '#1f2c68', mid: '#6a5590', low: '#e79a86', glow: '#ffb27c', lit: '#f0a59a', dim: '#5b4a80', sun: '#d98a7a', all: '#4b4a80', dark: 0.32 },
    { u: 1, top: '#2c4084', mid: '#6d6298', low: '#f0a97e', glow: '#ffc27e', lit: '#e6ac94', dim: '#66598c', sun: '#ffc58c', all: '#6d6f9c', dark: 0.06 },
  ],
  day: [
    { u: 0, top: '#6b9fdc', mid: '#a4c8ea', low: '#fbe3c0', glow: '#fff0c4', lit: '#fff6e4', dim: '#b9c4da', sun: '#ffe0ac', all: '#93a9cc', dark: 0 },
    { u: 0.2, top: '#5a9ae2', mid: '#93c4f0', low: '#dff0fa', glow: '#fffbe6', lit: '#ffffff', dim: '#b8cce4', sun: '#fff4dc', all: '#98b4d8', dark: 0 },
    { u: 0.8, top: '#5a9ae2', mid: '#93c4f0', low: '#e6f0f4', glow: '#fff6d8', lit: '#ffffff', dim: '#b8cce4', sun: '#fff0d0', all: '#98b4d8', dark: 0 },
    { u: 1, top: '#6d9bd6', mid: '#b1c6e0', low: '#ffdcae', glow: '#ffe6ac', lit: '#fff0d6', dim: '#bcbfd4', sun: '#ffd292', all: '#96a4c6', dark: 0 },
  ],
  dusk: [
    { u: 0, top: '#2b3b80', mid: '#6d5a92', low: '#f09c70', glow: '#ffb468', lit: '#e09c88', dim: '#61527f', sun: '#ffa868', all: '#66628e', dark: 0.05 },
    { u: 0.5, top: '#1c2662', mid: '#5d4886', low: '#e87f66', glow: '#ff9258', lit: '#e8807a', dim: '#4d3f76', sun: '#d2705c', all: '#454276', dark: 0.32 },
    { u: 1, top: '#0a1138', mid: '#272a66', low: '#7a4a7c', glow: '#ff8a62', lit: '#6f5486', dim: '#292a58', sun: '#5c4272', all: '#2a3062', dark: 0.75 },
  ],
  night: [
    { u: 0, top: '#050b28', mid: '#101c4e', low: '#3b3f7a', glow: '#8a6a96', lit: '#4a5484', dim: '#141c3c', sun: '#56689c', all: '#202c56', dark: 0.94 },
    { u: 0.12, top: '#030719', mid: '#0a1438', low: '#213566', glow: '#3a5a86', lit: '#3a4a74', dim: '#0e1530', sun: '#5a70a4', all: '#1a2549', dark: 1 },
    { u: 0.88, top: '#030719', mid: '#0a1438', low: '#213566', glow: '#3a5a86', lit: '#3a4a74', dim: '#0e1530', sun: '#5a70a4', all: '#1a2549', dark: 1 },
    { u: 1, top: '#050b28', mid: '#121d50', low: '#453f78', glow: '#8a6a96', lit: '#4a5484', dim: '#141c3c', sun: '#56689c', all: '#202c56', dark: 0.94 },
  ],
};
// cover: how much cloud. grey: how far the colours go to grey. mist: haze over the land. wind: how rough the lake is.
const WX = {
  clear: { cover: 0.3, grey: 0, mist: 0.1, wind: 0.12 }, cloudy: { cover: 0.62, grey: 0.22, mist: 0.18, wind: 0.3 }, fog: { cover: 0.5, grey: 0.5, mist: 1, wind: 0.04 },
  haze: { cover: 0.2, grey: 0.35, mist: 0.6, wind: 0.1 }, dust: { cover: 0.3, grey: 0.2, mist: 0.85, wind: 0.8, dust: 1 }, rain: { cover: 0.93, grey: 0.75, mist: 0.4, wind: 0.6, rain: 1 },
  snow: { cover: 0.86, grey: 0.6, mist: 0.45, wind: 0.2, snow: 1 }, storm: { cover: 1, grey: 0.85, mist: 0.45, wind: 1, rain: 1.8 },
};
export const HOURS = Object.keys(KEYS), AIRS = Object.keys(WX);

// the land through the year. grass: the shores. wood: the trees' two colours. conifer: how many are firs. bare: how many
// have no leaves. rock, snow: the peaks, and from what height they are white. bloom: flowers along the water. guest: who
// comes to drink.
export const YEAR = {
  winter: { grass: '#b9c4d6', wood: ['#2d4a48', '#7c7a80'], conifer: 0.8, bare: 1, rock: '#5d6880', snow: 0.02, white: 1, guest: 'wolf' },
  plum: { grass: '#7f8a62', wood: ['#e27fae', '#4a6a4c'], conifer: 0.45, bare: 0.3, rock: '#667089', snow: 0.3, bloom: '#ffb3d1', guest: 'roe', bright: 1 },
  sakura: { grass: '#7fae5c', wood: ['#ffb7d0', '#6aa05a'], conifer: 0.28, bare: 0, rock: '#6d7690', snow: 0.46, bloom: '#ffd0e0', guest: 'doe', bright: 1 },
  summer: { grass: '#6f9446', wood: ['#2f6a44', '#5c9a4c'], conifer: 0.62, bare: 0, rock: '#76809a', snow: 0.72, bloom: '#b48cff', guest: 'moose', flies: 1 },
  autumn: { grass: '#b08a44', wood: ['#e8862e', '#c9452e'], conifer: 0.34, bare: 0.04, rock: '#6c7088', snow: 0.6, bloom: '#e0a840', guest: 'stag', bright: 1 },
  cool: { grass: '#98a060', wood: ['#4c7050', '#8a8a56'], conifer: 0.55, bare: 0.1, rock: '#6a7690', snow: 0.34, bloom: '#ffd84a', guest: 'crane' },
  spring: { grass: '#8fae54', wood: ['#ff6a2a', '#6f9a48'], conifer: 0.25, bare: 0.12, rock: '#71798e', snow: 0.5, bloom: '#ff9a3a', guest: 'peacock', bright: 1 },
  hot: { grass: '#cbae62', wood: ['#7c8a42', '#e8542a'], conifer: 0.2, bare: 0.2, rock: '#8c7f7c', snow: 0.86, bloom: '#e0c070', guest: 'tiger', flies: 0.6 },
  monsoon: { grass: '#4f9446', wood: ['#1f6a44', '#3f9448'], conifer: 0.3, bare: 0, rock: '#5c7a68', snow: 0.9, green: 1, bloom: '#ff8ac0', guest: 'asianElephant', flies: 1 },
  postmonsoon: { grass: '#86b052', wood: ['#3c7a46', '#8aa248'], conifer: 0.35, bare: 0, rock: '#6c7c80', snow: 0.62, green: 0.5, bloom: '#ffffff', guest: 'crane', flies: 0.7 },
};

/** Everything the picture needs to know about the light, for an hour, how far through it, an air and a season. */
export function lightOf({ time = 'night', wx = 'clear', season = 'summer', u = 0.5, moon } = {}, moonUp = 1) {
  const keys = KEYS[time] || KEYS.night, W = WX[wx] || WX.clear, Y = YEAR[season] || YEAR.summer; u = clamp(u);
  let i = 0; while (i < keys.length - 2 && u > keys[i + 1].u) i++; const a = keys[i], b = keys[i + 1], q = ease((u - a.u) / (b.u - a.u)), L = { time, night: time === 'night', day: time === 'day' };
  for (const k of ['top', 'mid', 'low', 'glow', 'lit', 'dim', 'sun', 'all']) L[k] = blend(C(a[k]), C(b[k]), q);
  const g = W.grey, dull = { dawn: '#5c5876', day: '#b4c1cf', dusk: '#4f4868', night: '#141c33' }[time], D = C(dull), day = L.day;
  for (const [k, v] of [['top', day ? 0.94 : 0.8], ['mid', day ? 1.06 : 1], ['low', day ? 1.16 : 1.25]]) L[k] = blend(L[k], D.map(c => Math.min(1, c * v)), g); L.glow = blend(L.glow, D, g * 0.7);
  L.lit = blend(L.lit, D.map(c => Math.min(1, c * (day ? 1.2 : 1.5))), g); L.dim = blend(L.dim, D.map(c => c * (day ? 0.86 : 0.8)), g); L.sun = blend(L.sun, L.all, g * 0.9);
  if (W.dust) { const s = C({ dawn: '#8a5f58', day: '#e2c08e', dusk: '#8c5648', night: '#33261f' }[time]); for (const [k, v] of [['top', 0.62], ['mid', 0.8], ['low', 0.92], ['lit', 0.7], ['dim', 0.7], ['all', 0.45], ['glow', 0.5]]) L[k] = blend(L[k], s, v); }
  const m = (moon?.lit ?? 0.5) * moonUp; if (L.night) { L.top = blend(L.top, C('#0b1740'), m * 0.5); L.mid = blend(L.mid, C('#1a2c62'), m * 0.45); L.sun = L.sun.map(v => v * mix(0.5, 0.98, m) * (1 - g * 0.5)); L.all = L.all.map(v => v * mix(0.92, 1.05, m)); }
  L.cover = W.cover; L.mist = Math.max(W.mist, time === 'dawn' ? 0.34 : 0, L.night ? 0.12 : 0); L.wind = W.wind; L.rain = W.rain || 0; L.snowing = W.snow || 0; L.dust = W.dust || 0;
  L.dark = mix(a.dark, b.dark, q) * (1 - 0.14 * m) * (1 - (W.mist > 0.3 ? W.mist * 0.55 : 0)); L.moonlit = m;
  L.year = Object.fromEntries(Object.entries(Y).map(([k, v]) => [k, Array.isArray(v) ? v.map(C) : typeof v === 'string' && v[0] === '#' ? C(v) : v])); if (W.snow) { L.year.snow = Math.min(L.year.snow, 0.05); L.year.white = 1; L.year.grass = blend(L.year.grass, C('#b9c4d6'), 0.7); }
  return L;
}
