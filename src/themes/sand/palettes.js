// The colours of the dunes. Each season has six sands, the nearest dune first, and a way of lying: silk hangs in folds
// with a light along each edge, felt is soft and grainy, desert sand is ribbed by the wind.

const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const css = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
export const mixHex = (a, b, u) => css(mix(hex(a), hex(b), u));

/** ripple: wind ribs; fold: how deep the drapery hangs; rim: light along the edges; grain: how coarse the sand looks;
 *  ink: the sand the time is written in; trees: what grows on the crests, if anything. */
export const SEASONS = {
  // navy, vermilion and white silk
  cool: { sands: ['#14233b', '#25405f', '#f47a2c', '#e5431a', '#dfe4eb', '#eef0f4'], ripple: 0.25, fold: 0.8, rim: 0.9, grain: 0.35, ink: '#16243b' },
  // mustard, flame of the forest and new leaves
  spring: { sands: ['#a5231f', '#f2a516', '#6f9455', '#fbd04a', '#ec6b3c', '#c79ac6'], ripple: 0.45, fold: 0.5, rim: 0.3, grain: 0.7, ink: '#4a1a1c', trees: 'blossom', bloom: ['#f0532a', '#ff8a3c'] },
  // the open desert: coral, marigold, bone, sky and lapis
  hot: { sands: ['#d9483f', '#ffb52b', '#e9dfd2', '#66c3dc', '#2f7ad2', '#2456a8'], ripple: 1, fold: 0.12, rim: 0.12, grain: 0.75, ink: '#172a4e' },
  // wet greens under slate
  monsoon: { sands: ['#0c3f39', '#1b7461', '#5aae70', '#c2d474', '#5d9fab', '#93b8c4'], ripple: 0.3, fold: 0.7, rim: 0.45, grain: 0.45, ink: '#0f3532', trees: 'pine' },
  // festival colours in felt
  postmonsoon: { sands: ['#c02f55', '#1d766b', '#3f7cc2', '#ffc21c', '#f7871a', '#df3440'], ripple: 0.2, fold: 0.1, rim: 0.15, grain: 1, ink: '#23264f' },
  // one blue, from the deep to the pale, moving like water
  winter: { sands: ['#1c4c70', '#2f7196', '#5fa3c0', '#8cc3d7', '#b4d9e5', '#cfe4ec'], ripple: 0.12, fold: 1, rim: 1, grain: 0.25, ink: '#173a57' },
  plum: { sands: ['#54163a', '#a92c62', '#e88ba8', '#f3ddd2', '#978cc0', '#6d6aa3'], ripple: 0.4, fold: 0.6, rim: 0.5, grain: 0.5, ink: '#431531', trees: 'blossom', bloom: ['#d6336c', '#f06a94'] },
  sakura: { sands: ['#96305a', '#f19cb4', '#f8dde1', '#9fc29c', '#76aeca', '#bfaedb'], ripple: 0.3, fold: 0.55, rim: 0.5, grain: 0.6, ink: '#5a2440', trees: 'blossom', bloom: ['#f7a8c0', '#fbd3de'] },
  summer: { sands: ['#0e5a66', '#ff7657', '#ffcf5e', '#f0e6d3', '#4fb4c8', '#2a6bb2'], ripple: 0.85, fold: 0.2, rim: 0.2, grain: 0.7, ink: '#123c4c' },
  // red cloth over navy, green, ochre and far slate hills
  autumn: { sands: ['#18233b', '#dd3a27', '#4e6e5f', '#d8953a', '#edc45c', '#40608c'], ripple: 0.15, fold: 1, rim: 0.3, grain: 0.35, ink: '#1c2438', trees: 'pine' },
};

/** The sky, top and at the horizon, and how the light falls: its colour, and how much is left in the shadows. */
export const HOURS = {
  dawn: { sky: ['#f3e4e4', '#fbd9c4'], light: [1.03, 0.95, 0.92], shade: 0.95 },
  day: { sky: ['#eef1f1', '#fbf8f1'], light: [1.03, 1.02, 0.99], shade: 1 },
  dusk: { sky: ['#e3c3cb', '#fdc492'], light: [1.05, 0.92, 0.8], shade: 0.9 },
  night: { sky: ['#050b1c', '#123663'], light: [0.82, 0.8, 0.98], shade: 0.62 },
};
export const WEATHER = {   // [what the sky greys to by day, by night, how much], haze over the far dunes, how flat the light
  clear: [null, null, 0, 0.1, 0], cloudy: ['#d9dee2', '#1b2436', 0.55, 0.16, 0.35], fog: ['#dcdfe2', '#2b3548', 0.75, 0.75, 0.55],
  haze: ['#eedfc2', '#2f2f3c', 0.6, 0.5, 0.25], dust: ['#dcae72', '#3a2c22', 0.75, 0.6, 0.3], rain: ['#bcc7cf', '#141c2b', 0.75, 0.32, 0.6],
  snow: ['#e3e8ee', '#26324a', 0.6, 0.3, 0.4], storm: ['#8d98a6', '#0c1220', 0.8, 0.3, 0.6],
};

const toHsl = ([r, g, b]) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [220, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
const fromHsl = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
/** The same sand in shadow: deeper, and turned toward red if it is warm or blue if it is cool, never just greyed. */
export function shadeOf(rgb) {
  let [h, s, l] = toHsl(rgb);
  if (l > 0.8 && s < 0.45) return mix(rgb, [0.45, 0.47, 0.58], 0.62);
  if (h < 75) h -= Math.min(h, 17) * 0.95; else if (h < 225) h += Math.min(18, (225 - h) * 0.3);
  return fromHsl(h, Math.min(1, s * 1.08), l * (l > 0.6 ? 0.56 : 0.4));
}
export { mix };
