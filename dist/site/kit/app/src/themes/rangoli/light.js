// The light on the village: where the sun or the moon stands, its colour and the sky's, the weather's grey, wind, wet and
// veil, and how far the lamps carry.

import { P } from './seasons.js';
import { clamp, cos, hypot, lerp, PI, sin } from './shapes.js';

const bright = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), kept = new Map();
/** A colour's name (seasons.js) or a #rrggbb, as the light sees it. */
export const lin = c => { let v = kept.get(c); if (!v) kept.set(c, v = [1, 3, 5].map(i => bright(parseInt((P[c] || c).slice(i, i + 2), 16) / 255))); return v; };
export const mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const unit = v => { const l = hypot(...v); return v.map(q => q / l); }, grey = v => { const g = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; return [g * 0.95, g, g * 1.06]; };

/**
 * The hours: the sun's (or the moon's) colour and strength, the light of the sky and from the ground, the sky from the top
 * down to the rim of the land, the far air, the clouds lit and shaded, the disc, the stars, the lamps and the exposure.
 */
export const HOUR = {
  dawn: { sun: [2.0, 1.22, 0.74], sky: [0.44, 0.46, 0.62], gnd: [0.3, 0.2, 0.16], top: '#3a6da8', mid: '#c793a4', low: '#ffc98a', haze: '#d9a08a', cloudA: '#ffd9b0', cloudB: '#a37a9c', disc: '#ffb765', stars: 0.12, lamp: 0.35, expo: 1.0 },
  day: { sun: [1.95, 1.62, 1.16], sky: [0.42, 0.52, 0.62], gnd: [0.28, 0.23, 0.14], top: '#1c6cab', mid: '#4b9cc9', low: '#a9d6d2', haze: '#86b8b4', cloudA: '#fff8e6', cloudB: '#9cc0d2', disc: '#fff2c4', stars: 0, lamp: 0, expo: 0.95 },
  dusk: { sun: [1.75, 0.8, 0.38], sky: [0.34, 0.29, 0.5], gnd: [0.26, 0.13, 0.12], top: '#26356f', mid: '#a04f78', low: '#ff9a45', haze: '#a8616a', cloudA: '#ffb066', cloudB: '#6a3f78', disc: '#ff8a3a', stars: 0.3, lamp: 0.85, expo: 1.05 },
  night: { sun: [0.23, 0.4, 0.66], sky: [0.08, 0.155, 0.27], gnd: [0.03, 0.07, 0.1], top: '#061633', mid: '#0c3866', low: '#2a7590', haze: '#174a62', cloudA: '#5f9dbd', cloudB: '#1d4c74', disc: '#fff3cf', stars: 1, lamp: 1, expo: 1.18 },
};
/** The weather: how much of the sun is lost, clouds, wind, wet, snow, and what hangs in the air. */
export const AIR = {
  clear: { grey: 0, wind: 0.12, clouds: 0.18, cover: 0.3 }, cloudy: { grey: 0.4, wind: 0.25, clouds: 0.6, cover: 0.78 }, fog: { grey: 0.7, wind: 0.04, clouds: 0, cover: 0.5, veil: 0.8, col: '#c3ccd6' }, haze: { grey: 0.3, wind: 0.05, clouds: 0, cover: 0.1, veil: 0.5, col: '#dcae80' },
  dust: { grey: 0.4, wind: 1, clouds: 0, cover: 0.2, veil: 0.72, col: '#cf8b46', dust: true }, rain: { grey: 0.7, wind: 0.35, clouds: 0.2, cover: 1, wet: 1, veil: 0.22, col: '#9fb4bd' }, snow: { grey: 0.5, wind: 0.14, clouds: 0.2, cover: 0.85, snow: 1, veil: 0.25, col: '#d5dfec' }, storm: { grey: 0.86, wind: 0.85, clouds: 0.3, cover: 1.05, wet: 1.6, veil: 0.3, col: '#6d8490' },
};
/** The light for a look. `sunAt` and `moonAt` are where the disc hangs: across from the middle, and up from the land's rim. */
export function lightOf({ time = 'day', wx = 'clear', u = 0.5, moon, south, white }) {
  const h = HOUR[time] || HOUR.day, a = AIR[wx] || AIR.clear, s = south ? -1 : 1, q = clamp(u), G = a.grey, dull = (c, k = 0.75) => { const v = lin(c); return mix(v, grey(v).map(w => w * (time === 'night' ? 0.8 : 0.72)), G * k); }, full = time === 'night' ? 0.62 + 0.5 * (moon?.lit ?? 0.7) : time === 'day' ? 1 : lerp(1, 0.7, time === 'dusk' ? q : 1 - q);
  const at = time === 'dawn' ? [-0.95, 0.34 + q * 0.24, 0.2] : time === 'dusk' ? [0.95, 0.56 - q * 0.24, 0.12] : time === 'night' ? [0.5, 0.8, 0.22] : [-cos(lerp(0.75, PI - 0.75, q)) * 0.95, 0.75 + sin(q * PI) * 0.3, 0.42];
  const disc = time === 'day' ? [lerp(-0.62, 0.62, q), 0.52 + sin(q * PI) * 0.3] : time === 'dawn' ? [-0.52, 0.12 + q * 0.4] : [0.52, 0.5 - q * 0.42], sky = mix(h.sky, grey(h.sky), G * 0.6).map((v, i) => v * (1 + G * 0.15) + h.sun[i] * G * 0.07);
  return {
    dir: unit([at[0] * s, at[1], at[2]]), sun: h.sun.map(v => v * full * (1 - G * 0.9)), sky: white ? sky.map((v, i) => v * [1.08, 1.12, 1.2][i]) : sky, ground: (white ? h.gnd.map((v, i) => v * 0.5 + sky[i] * 0.6) : h.gnd).map(v => v * (1 - G * 0.4)),
    top: dull(h.top), mid: dull(h.mid), low: dull(h.low), haze: dull(h.haze, 0.6), cloudA: dull(h.cloudA, 0.8), cloudB: dull(h.cloudB, 0.8).map(v => v * (1 - G * 0.45)), disc: lin(h.disc), stars: h.stars * clamp(1 - G * 1.6) * (a.veil > 0.4 ? 0.3 : 1), lamp: Math.max(h.lamp, a.veil > 0.6 || a.wet ? 0.45 : 0), exposure: h.expo,
    clouds: a.clouds, cover: a.cover, wind: a.wind, wet: a.wet || 0, snow: a.snow || (white ? 0.8 : 0), veil: [...lin(a.col || '#ffffff'), a.veil || 0], dusty: a.dust ? 1 : 0, sunAt: time === 'night' || G > 0.6 ? null : [disc[0] * s, disc[1]], moonAt: time === 'night' && G < 0.6 ? [0.52 * s, 0.68] : null,
  };
}
