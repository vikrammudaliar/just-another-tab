// The light and the weather over the town, by hour: white in the day, black at night, long and pink between.
import { clamp, mix, rgb } from './shapes.js';
const { sin, cos, max, hypot, PI } = Math;

// zenith and horizon light the clay from above and the sides, bounce comes back off the ground
const HOUR = {
  dawn: { zenith: '#bcc4ec', horizon: '#f4dadd', sky: 0.48, sun: '#ffc39a', k: 0.8, fog: '#f1e2e0', lit: 0.3, glow: 0.4, ink: 0 },
  day: { zenith: '#e4eefc', horizon: '#e9ecf6', sky: 0.46, sun: '#fff6e9', k: 0.8, fog: '#eef2f7', lit: 0, glow: 0, ink: 0 },
  dusk: { zenith: '#b0b4e6', horizon: '#efd3da', sky: 0.5, sun: '#ffb58a', k: 0.85, fog: '#e9ced4', lit: 0.5, glow: 0.62, ink: 0 },
  night: { zenith: '#96a6d0', horizon: '#6a76a0', sky: 0.8, sun: '#a9c0ff', k: 0.42, fog: '#0c0e14', lit: 0.56, glow: 1, ink: 1 },
};
const AIR = {   // sun left, sky dimming, cloud shadows, fog (thickness, height, banks), wind, wet
  clear: { sun: 1, sky: 1, clouds: 0.1, fog: [0.02, 0.5, 0], wind: 0.02, wet: 0 },
  cloudy: { sun: 0.62, sky: 0.98, clouds: 0.75, fog: [0.04, 0.5, 0.4], wind: 0.05, wet: 0 },
  fog: { sun: 0.12, sky: 0.98, clouds: 0, fog: [0.86, 0.42, 0.85], wind: 0.01, wet: 0.2 },
  haze: { sun: 0.7, sky: 0.95, clouds: 0, fog: [0.4, 0.1, 0.35], wind: 0.01, wet: 0, warm: '#f1d3a0' },
  dust: { sun: 0.45, sky: 0.85, clouds: 0.2, fog: [0.62, 0.09, 0.7], wind: 0.17, wet: 0, warm: '#dda860' },
  rain: { sun: 0.1, sky: 0.8, clouds: 0, fog: [0.12, 0.3, 0.6], wind: 0.05, wet: 0.9, rain: 1 },
  snow: { sun: 0.24, sky: 0.98, clouds: 0, fog: [0.12, 0.3, 0.5], wind: 0.025, wet: 0, snow: 1 },
  storm: { sun: 0.03, sky: 0.55, clouds: 0, fog: [0.16, 0.25, 0.8], wind: 0.14, wet: 1, rain: 1.6 },
};
export const HOURS = Object.keys(HOUR), AIRS = Object.keys(AIR);
const scale = (c, k) => c.map(v => v * k);

/** Everything the camera needs to know of the hour, the weather and the season. u is how far through the hour it is. */
export function lightOf({ time, wx, u = 0.5, moon }, year) {
  const h = HOUR[time] || HOUR.day, a = AIR[wx] || AIR.clear, night = time === 'night'; u = clamp(u);
  // the sun goes over from right to left, low at either end; the moon the same way
  const g = time === 'dawn' ? mix(0.02, 0.16, u) : time === 'dusk' ? mix(0.86, 0.985, u) : time === 'day' ? mix(0.16, 0.84, u) : mix(0.25, 0.75, u), up = 0.34 + 1.05 * sin(g * PI), x = cos(g * PI) * 1.05, z = -0.3, l = hypot(x, up, z), sun = [x / l, up / l, z / l];
  const dim = night ? 1 : a.sky, full = night ? 0.45 + 0.75 * (moon?.lit ?? 1) : 1, low = time === 'dusk' ? 1 - 0.25 * u : time === 'dawn' ? 0.8 + 0.2 * u : 1, grey = 1 - a.sun, tint = c => { const m = (c[0] + c[1] + c[2]) / 3; return c.map((v, i) => mix(v, m * [0.95, 1, 1.08][i], grey * 0.6) * (a.warm ? mix(1, rgb(a.warm)[i] / 0.7, 0.55) : 1)); };
  const zenith = scale(tint(rgb(h.zenith)), h.sky * dim * low), horizon = scale(tint(rgb(h.horizon)), h.sky * dim * low), sunCol = scale(rgb(h.sun), h.k * a.sun * full), fogCol = a.warm ? rgb(a.warm).map((v, i) => mix(v * (night ? 0.06 : 0.8), rgb(h.fog)[i], night ? 0.3 : 0.25)) : scale(rgb(h.fog), night ? (wx === 'fog' ? 3.2 : 2) : dim * 0.86);
  const gloom = !night && (wx === 'storm' ? 0.85 : wx === 'rain' || wx === 'fog' ? 0.35 : 0), snow = max(year.snow, a.snow ? 1 : 0);
  return {
    bake: { sun, soft: wx === 'clear' ? 0.045 : 0.14, zenith, horizon, bounce: scale(zenith.map((v, i) => (v + horizon[i]) / 2 + sunCol[i] * 0.4), 0.85), lit: max(h.lit, gloom * 0.6), glow: max(h.glow, gloom), ink: h.ink, snow },
    sunCol, skyCol: zenith.map((v, i) => (v * 0.62 + horizon[i] * 0.38) * 1.02), fog: [...a.fog, 0], fogCol, clouds: a.clouds, wind: a.wind, wet: a.wet, rain: a.rain || 0, ice: year.ice * (wx === 'rain' ? 0.5 : 1), night, dark: max(h.glow, gloom),
    water: rgb('#00b6d8'), bloom: night ? 0.42 : 0.1 + 0.4 * max(h.glow, gloom), cut: night ? 0.24 : 1.25, veil: night ? [0.004, 0.004, 0.006] : fogCol.map(v => v * 0.96), exp: night ? 2.1 : 1.02 * (wx === 'storm' ? 1.5 : wx === 'rain' ? 1.32 : wx === 'cloudy' || wx === 'fog' || wx === 'snow' ? 1.14 : 1), grade: time === 'dusk' ? [1.03, 0.98, 1] : [1, 1, 1],
  };
}
