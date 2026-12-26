// What the year, the hour, the weather and the festivals change: the floor the village is laid on, the powders of the
// great rangoli and the flower it is built from, what grows, what falls, and how much light there is.

/** The powders. They are laid at full strength; the hour's light is thrown over them afterwards (powder.js). */
export const P = {
  chalk: '#fdf6e8', pink: '#f0287c', rose: '#f98bb8', blush: '#fcc6d6', orange: '#fb7d1b', marigold: '#ffae16', yellow: '#ffd83d', lime: '#b4d63c', green: '#46ad48',
  leaf: '#1c7f45', pine: '#0f5c42', teal: '#0fa39f', aqua: '#58d0d0', sky: '#52b4ee', blue: '#2458c8', navy: '#1b2f7a', violet: '#7a3bb5', lilac: '#bd92e0', red: '#d9232e', rust: '#b9431f',
  brown: '#6b3518', earth: '#a35a2c', ochre: '#e39a3a', straw: '#e8b84c', cream: '#fbe9c8', ink: '#25131a', brass: '#efb02e', stone: '#a99b97', cloud: '#d5dcec', snow: '#f3f7ff',
};

const Y = (floor, rings, flower, inner, land, tree, more = {}) => ({ floor, rings, flower, inner, land, tree, fall: null, crop: 'paddy', ...more });
/**
 * A season: the floor; six powders for the great rangoli; the petal of its big ring and of its inner one; the land's three
 * greens, far to near; the tree's leaves (dark, mid, light) and what it bears; what drifts down; what the field holds.
 */
export const YEAR = {
  cool: Y('#5e1b3c', ['marigold', 'orange', 'pink', 'yellow', 'violet', 'green'], 'marigold', 'leaf', ['#3f8f52', '#8dbb3c', '#e9b92f'], ['pine', 'leaf', 'green'], { bears: 'guava', crop: 'wheat' }),
  winter: Y('#1f3463', ['sky', 'blue', 'cloud', 'aqua', 'violet', 'rose'], 'star', 'lotus', ['#5d86b8', '#8db4d8', '#dfe9f7'], ['navy', 'blue', 'cloud'], { bears: 'bare', crop: 'snow', white: true }),
  plum: Y('#571a4b', ['pink', 'rose', 'violet', 'yellow', 'red', 'lime'], 'blossom', 'leaf', ['#5b8f4c', '#97b944', '#e7d13b'], ['violet', 'pink', 'rose'], { bears: 'blossom', fall: ['pink', 'rose'], crop: 'mustard' }),
  sakura: Y('#154f5b', ['rose', 'blush', 'pink', 'aqua', 'yellow', 'lime'], 'blossom', 'lotus', ['#2f8f6b', '#64b867', '#b4d63c'], ['pink', 'rose', 'blush'], { bears: 'blossom', fall: ['rose', 'blush'], crop: 'tulip' }),
  spring: Y('#7c2a1a', ['orange', 'red', 'yellow', 'marigold', 'pink', 'lime'], 'flame', 'leaf', ['#5d9a3c', '#a9c437', '#ffd83d'], ['red', 'orange', 'marigold'], { bears: 'flame', fall: ['orange', 'red'], crop: 'mustard' }),
  summer: Y('#8a2f1f', ['yellow', 'orange', 'teal', 'red', 'marigold', 'aqua'], 'sun', 'lotus', ['#237c4c', '#46ad48', '#b4d63c'], ['pine', 'leaf', 'green'], { bears: 'mango', crop: 'paddy' }),
  hot: Y('#933418', ['yellow', 'marigold', 'red', 'orange', 'teal', 'yellow'], 'sun', 'leaf', ['#9a7a33', '#cf9a3c', '#e8b84c'], ['pine', 'leaf', 'lime'], { bears: 'mango', crop: 'dry' }),
  monsoon: Y('#0b4a49', ['pink', 'aqua', 'rose', 'lime', 'violet', 'yellow'], 'lotus', 'feather', ['#0f6b52', '#2a9a50', '#7fcf4a'], ['pine', 'leaf', 'green'], { bears: 'kadamba', crop: 'paddy' }),
  autumn: Y('#4c2218', ['orange', 'red', 'marigold', 'yellow', 'pink', 'teal'], 'marigold', 'paisley', ['#7a6a2c', '#c58a2f', '#efb02e'], ['rust', 'orange', 'marigold'], { bears: 'leaves', fall: ['orange', 'red', 'marigold'], crop: 'wheat' }),
  postmonsoon: Y('#2a2168', ['marigold', 'pink', 'orange', 'sky', 'yellow', 'violet'], 'paisley', 'lotus', ['#1d7a56', '#4bab4d', '#a9cf43'], ['pine', 'leaf', 'green'], { bears: 'jasmine', fall: ['chalk'], crop: 'kans' }),
};

/** The hour: the light on the floor, how far lamps carry, and the colour of the sun's flower. */
export const HOUR = {
  dawn: { amb: [1.02, 0.84, 0.84], lamp: 0.35, tint: '#8a2f5a', k: 0.24 },
  day: { amb: [1, 1, 1], lamp: 0, tint: '#ffffff', k: 0 },
  dusk: { amb: [0.86, 0.6, 0.62], lamp: 0.8, tint: '#5a1c4a', k: 0.34 },
  night: { amb: [0.42, 0.44, 0.68], lamp: 1.15, tint: '#141238', k: 0.5 },
};

/** The weather: how grey the light goes, the wind, and what is in the air. */
export const AIR = {
  clear: { grey: 0, wind: 0.12, clouds: 0 }, cloudy: { grey: 0.16, wind: 0.25, clouds: 3 }, fog: { grey: 0.12, wind: 0.05, clouds: 0, veil: 0.55, veilCol: '#cfc9d6' },
  haze: { grey: 0.05, wind: 0.05, clouds: 0, veil: 0.3, veilCol: '#d8a878' }, dust: { grey: 0.08, wind: 1, clouds: 0, veil: 0.5, veilCol: '#d08a42', dust: true },
  rain: { grey: 0.15, wind: 0.35, clouds: 4, wet: 1 }, snow: { grey: 0.06, wind: 0.15, clouds: 3, snow: 1 }, storm: { grey: 0.28, wind: 0.8, clouds: 5, wet: 1.7 },
};

/** The festivals dress the season they fall in: the great rangoli's powders and petal, and the crowd (life.js). */
export const FESTIVALS = {
  pongal: { name: 'Pongal', rings: ['yellow', 'green', 'red', 'marigold', 'pink', 'lime'], flower: 'sun', inner: 'leaf' },
  holi: { name: 'Holi', rings: ['pink', 'yellow', 'sky', 'green', 'violet', 'orange'], flower: 'flame', inner: 'paisley' },
  onam: { name: 'Onam', rings: ['marigold', 'yellow', 'chalk', 'red', 'violet', 'orange'], flower: 'pookalam', inner: 'marigold', floor: '#3d2a14' },
  navaratri: { name: 'Navaratri', rings: ['red', 'marigold', 'green', 'pink', 'violet', 'yellow'], flower: 'paisley', inner: 'feather' },
  diwali: { name: 'Diwali', rings: ['pink', 'marigold', 'violet', 'orange', 'aqua', 'yellow'], flower: 'diya', inner: 'lotus', floor: '#34124e' },
};

// The days that move with the moon, as the first and last month-day the village keeps each (India's dates: Holi's bonfire
// and its colours, Onam's last three days, Navaratri to Dussehra, Diwali with the day before and after). Worked out from the
// sun's and moon's places and checked against published calendars; Pongal keeps the sun's year, 13 to 16 January.
export const DAYS = {
  2026: { holi: [303, 304], onam: [824, 826], navaratri: [1011, 1020], diwali: [1107, 1109] },
  2027: { holi: [321, 322], onam: [910, 912], navaratri: [930, 1009], diwali: [1028, 1030] },
  2028: { holi: [310, 311], onam: [830, 901], navaratri: [919, 927], diwali: [1016, 1018] },
  2029: { holi: [228, 301], onam: [820, 822], navaratri: [1008, 1016], diwali: [1104, 1106] },
  2030: { holi: [319, 320], onam: [907, 909], navaratri: [928, 1006], diwali: [1025, 1027] },
  2031: { holi: [308, 309], onam: [828, 830], navaratri: [1017, 1025], diwali: [1113, 1115] },
  2032: { holi: [326, 327], onam: [914, 916], navaratri: [1005, 1014], diwali: [1101, 1103] },
  2033: { holi: [315, 316], onam: [905, 907], navaratri: [924, 1003], diwali: [1021, 1023] },
  2034: { holi: [304, 305], onam: [826, 828], navaratri: [1013, 1022], diwali: [1109, 1111] },
  2035: { holi: [323, 324], onam: [912, 914], navaratri: [1002, 1011], diwali: [1029, 1031] },
};
/** The festival on this day, if any. @param {Date} d */
export function festivalOn(d) {
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  if (md >= 113 && md <= 116) return 'pongal';
  for (const [name, [a, b]] of Object.entries(DAYS[d.getFullYear()] || {})) if (md >= a && md <= b) return name;
  return null;
}

/** Everything the look decides, in one place. */
export function dress({ season, time, wx, festival }) {
  const y = YEAR[season] || YEAR.summer, h = HOUR[time] || HOUR.day, a = AIR[wx] || AIR.clear, f = FESTIVALS[festival] || null;
  const fine = !a.wet && !a.snow && !a.dust, night = time === 'night', white = !!y.white || wx === 'snow';
  return { ...y, ...(f ? { rings: f.rings, flower: f.flower, inner: f.inner, floor: f.floor || y.floor } : {}), hour: h, air: a, festival: f ? festival : null, season, time, wx, night, dark: night || time === 'dusk', fine, white, wet: !!a.wet, cold: white || season === 'cool' && time !== 'day' };
}
