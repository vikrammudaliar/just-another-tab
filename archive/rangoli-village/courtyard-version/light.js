// The light on the courtyard: where the sun or the moon stands, its colour and the sky's, the weather's grey, wind, wet
// and veil, and how far the lamps carry.

import { P } from './palettes.js';
import { clamp, cos, hypot, lerp, PI, sin } from './shapes.js';

const bright = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), kept = new Map();
/** A powder's name or a #rrggbb, as the light sees it. */
export const lin = c => { let v = kept.get(c); if (!v) kept.set(c, v = [1, 3, 5].map(i => bright(parseInt((P[c] || c).slice(i, i + 2), 16) / 255))); return v; };
export const mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const unit = v => { const l = hypot(...v); return v.map(q => q / l); };

/** The hours: the sun's colour and strength, the sky's, the ground's, the lamps', and the exposure. */
export const HOUR = {
  dawn: { sun: [2.3, 1.28, 0.72], sky: [0.5, 0.44, 0.62], lamp: 0.35, expo: 1.05 },
  day: { sun: [1.95, 1.7, 1.34], sky: [0.42, 0.47, 0.58], lamp: 0, expo: 0.95 },
  dusk: { sun: [1.7, 0.84, 0.48], sky: [0.34, 0.26, 0.46], lamp: 0.85, expo: 1.05 },
  night: { sun: [0.34, 0.42, 0.72], sky: [0.13, 0.13, 0.25], lamp: 1, expo: 1.12 },
};
/** The weather: how much of the sun is lost, clouds passing, wind, wet, snow, and what hangs in the air. */
export const AIR = {
  clear: { grey: 0, wind: 0.12, clouds: 0.22 }, cloudy: { grey: 0.42, wind: 0.25, clouds: 0.6 }, fog: { grey: 0.75, wind: 0.04, clouds: 0, veil: 0.66, col: '#cbc8d2' }, haze: { grey: 0.35, wind: 0.05, clouds: 0, veil: 0.45, col: '#dcae80' },
  dust: { grey: 0.45, wind: 1, clouds: 0, veil: 0.62, col: '#cf8b46', dust: true }, rain: { grey: 0.72, wind: 0.35, clouds: 0.3, wet: 1 }, snow: { grey: 0.5, wind: 0.14, clouds: 0.2, snow: 1 }, storm: { grey: 0.88, wind: 0.85, clouds: 0.4, wet: 1.6 },
};
/** The light for a look. */
export function lightOf({ time = 'day', wx = 'clear', u = 0.5, moon, south, white }) {
  const h = HOUR[time] || HOUR.day, a = AIR[wx] || AIR.clear, s = south ? -1 : 1, q = clamp(u), sky = mix(h.sky, h.sky.map(() => (h.sky[0] + h.sky[1] + h.sky[2]) / 3), a.grey * 0.6), k = time === 'night' ? 0.55 + 0.6 * (moon?.lit ?? 0.7) : time === 'day' ? 1 : lerp(1, 0.72, time === 'dusk' ? q : 1 - q);
  const at = time === 'dawn' ? [-0.95, 0.3 + q * 0.26, 0.12] : time === 'dusk' ? [0.95, 0.56 - q * 0.28, 0.1] : time === 'night' ? [-0.5, 0.85, 0.25] : [-cos(lerp(0.7, PI - 0.7, q)) * 0.95, 0.75 + sin(q * PI) * 0.35, 0.34];
  return { dir: unit([at[0] * s, at[1], at[2]]), sun: h.sun.map(v => v * k * (1 - a.grey * 0.88)), sky: sky.map((v, i) => v * (1 + a.grey * 0.35) + h.sun[i] * a.grey * 0.1), ground: (white ? [0.7, 0.8, 1] : [0.5, 0.3, 0.2]).map((v, i) => v * (h.sun[i] * k * (1 - a.grey * 0.8) * 0.22 + sky[i] * 0.4)), lamp: Math.max(h.lamp, a.veil > 0.5 || a.wet ? 0.35 : 0), exposure: h.expo, clouds: a.clouds, wind: a.wind, wet: a.wet || 0, snow: a.snow || (white ? 0.8 : 0), veil: [...lin(a.col || '#ffffff'), a.veil || 0], dusty: a.dust ? 1 : 0 };
}
