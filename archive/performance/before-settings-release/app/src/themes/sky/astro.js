// Where everything in the sky is. Roughly, but far finer than the picture shows: the sidereal time and the sun from the
// usual low-precision formulas, the moon from its main terms (to a degree), the planets from JPL's Keplerian elements
// for 1800 to 2050 (to a fraction of a degree), the stars from the Hipparcos catalogue (data.js).
//
// Directions are unit vectors: equatorial ones [x, y, z], and the view's own [right, up, ahead], looking along the
// horizon toward the equator. The view is a stereographic one about that point of the horizon, which keeps the figures'
// shapes, holds almost the whole half of the sky, and leaves the horizon straight, so the lake can mirror it.

import { STARS, NAMES, LABELS, LINES } from './data.js';

export const TAU = Math.PI * 2, RAD = Math.PI / 180;
const { sin, cos, atan2, hypot, asin, max, min } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, u) => a + (b - a) * u, ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
export const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const norm = d => ((d % 360) + 360) % 360;

export const daysJ2000 = ms => ms / 86400000 - 10957.5;
export const lstAt = (d, lon) => norm(280.46061837 + 360.98564736629 * d + lon);
const OBL = 23.4393 * RAD;
export const vec = (ra, dec) => [cos(dec * RAD) * cos(ra * RAD), cos(dec * RAD) * sin(ra * RAD), sin(dec * RAD)];
export const raDec = v => [norm(atan2(v[1], v[0]) / RAD), asin(clamp(v[2], -1, 1)) / RAD];
// an ecliptic direction (longitude and latitude in degrees) as an equatorial one
export function ecl(lon, lat) {
  const [x, y, z] = vec(lon, lat); return [x, y * cos(OBL) - z * sin(OBL), y * sin(OBL) + z * cos(OBL)];
}
const sunLon = d => { const g = (357.528 + 0.9856003 * d) * RAD; return 280.46 + 0.9856474 * d + 1.915 * sin(g) + 0.02 * sin(2 * g); };
export const sunAt = d => ecl(sunLon(d), 0);
/** The moon's direction; with a phase that is not today's (a preview), where a moon of that phase would be. */
export function moonAt(d, phase) {
  const L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD, lon = L + 6.289 * sin(M), lat = 5.128 * sin(F);
  if (phase) { const lit = (1 - cos((lon - sunLon(d)) * RAD)) / 2; if (Math.abs(lit - phase.lit) > 0.2) return ecl(sunLon(d) + (phase.waxing ? 1 : -1) * Math.acos(clamp(1 - 2 * phase.lit, -1, 1)) / RAD, lat); }
  return ecl(lon, lat);
}
// JPL's approximate Keplerian elements (a, e, I, L, long. perihelion, long. node) at J2000, and their rates a century
export const ORBITS = {
  Mercury: [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081], -0.4, [0.92, 0.86, 0.78]],
  Venus: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418], -4.4, [1, 0.98, 0.9]],
  Earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0], 0, [1, 1, 1]],
  Mars: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343], -1.5, [1, 0.56, 0.36]],
  Jupiter: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106], -9.4, [1, 0.93, 0.8]],
  Saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794], -8.9, [1, 0.87, 0.62]],
};
function helio(name, T) {
  const [e0, rate] = ORBITS[name], [a, e, I, L, wb, O] = e0.map((v, i) => v + rate[i] * T);
  const w = (wb - O) * RAD, M = ((L - wb) % 360) * RAD, i = I * RAD, o = O * RAD;
  let E = M + e * sin(M); for (let k = 0; k < 6; k++) E -= (E - e * sin(E) - M) / (1 - e * cos(E));
  const x = a * (cos(E) - e), y = a * Math.sqrt(1 - e * e) * sin(E);
  return [(cos(w) * cos(o) - sin(w) * sin(o) * cos(i)) * x + (-sin(w) * cos(o) - cos(w) * sin(o) * cos(i)) * y, (cos(w) * sin(o) + sin(w) * cos(o) * cos(i)) * x + (-sin(w) * sin(o) + cos(w) * cos(o) * cos(i)) * y, sin(w) * sin(i) * x + cos(w) * sin(i) * y];
}
/** A planet's direction, magnitude, distance (in the earth's from the sun) and how much of it is lit. */
export function planetAt(name, d) {
  const T = d / 36525, p = helio(name, T), e = helio('Earth', T), g = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], far = hypot(...g), r = hypot(...p), full = (1 + (r * r + far * far - hypot(...e) ** 2) / (2 * r * far)) / 2;   // how much of its lit side is toward us
  const v = [g[0] / far, (g[1] * cos(OBL) - g[2] * sin(OBL)) / far, (g[1] * sin(OBL) + g[2] * cos(OBL)) / far]; return { v, far, full, mag: max(-4.9, ORBITS[name][2] + 5 * Math.log10(r * far) - 2.5 * Math.log10(max(0.05, full))) };
}
export const sunFar = d => hypot(...helio('Earth', d / 36525));
/** How far the moon is, in km, to about a hundredth. */
export const moonFar = d => { const M = (134.963 + 13.064993 * d) * RAD, D = (297.85 + 12.190749 * d) * RAD; return 385001 - 20905 * cos(M) - 3699 * cos(2 * D - M) - 2956 * cos(2 * D); };
export const PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

// the great meteor showers: peak (month, day), radiant (ra, dec), how strong at the peak
export const SHOWERS = [['Quadrantids', 1, 3, 230, 49, 110], ['Lyrids', 4, 22, 271, 34, 18], ['Eta Aquariids', 5, 6, 338, -1, 50], ['Perseids', 8, 12, 48, 58, 100], ['Orionids', 10, 21, 95, 16, 20], ['Leonids', 11, 17, 152, 22, 15], ['Geminids', 12, 14, 112, 33, 150]];
/** The shower that is on, if one is: how many meteors a second it adds, and where they seem to come from. */
export function showerOn(ms) {
  const now = new Date(ms); let on = null;
  for (const [name, mo, day, ra, dec, zhr] of SHOWERS) { const near = Math.exp(-(((ms - new Date(now.getFullYear(), mo - 1, day, 22).getTime()) / 86400000 / 3) ** 2)); if (near > 0.05) on = { name, v: vec(ra, dec), rate: zhr * near / 60 / 8 }; }
  return on;
}

// a star's colour from its B-V index, a little richer than the eye would have it
const HUES = [[-0.3, [0.6, 0.73, 1]], [0, [0.76, 0.85, 1]], [0.4, [0.97, 0.98, 1]], [0.8, [1, 0.93, 0.78]], [1.2, [1, 0.8, 0.56]], [1.6, [1, 0.64, 0.38]], [2.2, [1, 0.5, 0.28]]];
export function starHue(bv) { let i = 0; while (i < HUES.length - 2 && bv > HUES[i + 1][0]) i++; const [a, A] = HUES[i], [b, B] = HUES[i + 1], u = clamp((bv - a) / (b - a)); return A.map((v, k) => mix(v, B[k], u)); }

let SKY = null;
/** The catalogues, read once. */
export function sky() {
  if (SKY) return SKY;
  const stars = STARS.split(';').map(s => { const [ra, dec, mag, bv] = s.split(',').map(Number); return { v: vec(ra, dec), mag, hue: starHue(bv) }; });
  const figures = {}; for (const s of LABELS.split(';')) { const [id, name, ra, dec, rank] = s.split(','); figures[id] ||= { id, name, v: vec(+ra, +dec), rank: +rank, lines: [] }; }
  for (const s of LINES.split(';')) { const [id, pts] = s.split('|'); figures[id].lines.push(pts.split(' ').map(p => vec(...p.split(',').map(Number)))); }
  for (const s of NAMES.split(';')) { const [i, name, c] = s.split(':'); stars[+i].name = name; stars[+i].con = figures[c]; }
  return (SKY = { stars, figures: Object.values(figures) });
}

// equatorial to galactic (J2000), by rows
export const GALACTIC = [-0.0548755604, -0.8734370902, -0.4838350155, 0.4941094279, -0.44482963, 0.7469822445, -0.867666149, -0.1980763734, 0.4559837762];
export const galactic = v => { const G = GALACTIC, x = G[0] * v[0] + G[1] * v[1] + G[2] * v[2], y = G[3] * v[0] + G[4] * v[1] + G[5] * v[2], z = G[6] * v[0] + G[7] * v[1] + G[8] * v[2]; return [atan2(y, x), asin(clamp(z, -1, 1))]; };

/** The rows that turn an equatorial direction into the view's [right, up, ahead], at a sidereal time and a latitude. */
export function facing(lst, lat) {
  const L = lst * RAD, p = lat * RAD, s = lat >= 0 ? -1 : 1, c = cos(L), n = sin(L);
  return [-s * n, s * c, 0, cos(p) * c, cos(p) * n, sin(p), -s * sin(p) * c, -s * sin(p) * n, s * cos(p)];
}
export const turn = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
/** A view direction on the screen, for a view {x: centre, y: the horizon, f: px per unit}. */
export const project = (cam, v) => { const k = 2 / max(0.05, 1 + v[2]); return [cam.x + v[0] * k * cam.f, cam.y - v[1] * k * cam.f]; };
export const unproject = (cam, x, y) => { const X = (x - cam.x) / cam.f, Y = (cam.y - y) / cam.f, s = (X * X + Y * Y) / 4; return [X / (1 + s), Y / (1 + s), (1 - s) / (1 + s)]; };

const sunHeight = (ms, lat, lon) => { const d = daysJ2000(ms); return asin(turn(facing(lstAt(d, lon), lat), sunAt(d))[1]) / RAD; };
/**
 * How far to move the clock so that the sky is that of an hour of the day: nothing when the hour is the real one, and to
 * the nearest moment that suits when the page shows another (a preview).
 */
export function shiftFor(ms, lat, lon, time, u = 0.5) {
  const STEP = 6 * 60000, N = 250, h = []; for (let i = -N; i <= N; i++) h.push(sunHeight(ms + i * STEP, lat, lon));
  const is = i => { const a = h[i], up = h[min(2 * N, i + 1)] >= h[max(0, i - 1)]; return (a > 9.5 ? 'day' : a < -9.5 ? 'night' : up ? 'dawn' : 'dusk') === time; };
  let best = null; for (let i = 0; i <= 2 * N; i++) if (is(i)) { let j = i; while (j < 2 * N && is(j + 1)) j++; const cut = i === 0 || j === 2 * N, at = (mix(i, j, clamp(u)) - N) * STEP; if (!cut || (i < N && j > N)) { const far = Math.abs(at) + (cut ? 6e6 : 0); if (!best || far < best.far) best = { at, far, cut }; } i = j; }
  if (!best || best.cut && is(N)) return 0;
  return Math.abs(best.at) < (time === 'day' || time === 'night' ? 50 : 16) * 60000 ? 0 : best.at;
}
