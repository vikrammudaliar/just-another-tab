// How far the light has travelled inside the current phase, and how golden or blue the hour is.
// The painting for a phase stays the same; the sun (or moon) moves along it and a thin wash of light changes on top.

import { sunNear } from './sun.js';

const MIN = 60000, EDGE = 45 * MIN, DAY_MS = 86400000;
const clamp = v => Math.max(0, Math.min(1, v));
const ramp = (v, from, to) => clamp((v - from) / (to - from));

/** Where a forced (previewed) phase shows its light. */
export const PREVIEW_U = { dawn: 0.62, day: 0.42, dusk: 0.42, night: 0.45 };

/**
 * Golden hour before sunset (and, softer, after sunrise); blue hour either side of the night.
 * @param {string} phase dawn | day | dusk | night
 * @param {number} u progress through the phase, 0..1
 * @param {number} span the phase's length in minutes
 * @returns {{golden: number, blue: number}} 0..1 each; at night "blue" lifts the dark, at dawn and dusk it cools
 */
export function lightFrom(phase, u, span) {
  if (phase === 'day') {
    const toEnd = (1 - u) * span, fromStart = u * span;
    return { golden: Math.max(ramp(75 - toEnd, 0, 75), 0.7 * ramp(60 - fromStart, 0, 60)), blue: 0 };
  }
  if (phase === 'dusk') return { golden: 0, blue: ramp(u * 90 - 45, 5, 45) };    // minutes after sunset
  if (phase === 'dawn') return { golden: 0, blue: ramp(45 - u * 90, 5, 45) };    // minutes before sunrise
  const fromStart = u * span, toEnd = (1 - u) * span;
  return { golden: 0, blue: Math.max(ramp(45 - fromStart, 0, 45), ramp(45 - toEnd, 0, 45)) };
}

/**
 * @param {Date} now
 * @param {string} phase the phase phaseAt() gave for now
 * @returns {{u: number, span: number, golden: number, blue: number, sun: object}}
 */
export function lightAt(now, phase, lat, lon) {
  const t = now.getTime(), sun = sunNear(now, lat, lon);
  if (sun.polar) {
    const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
    return { u: (t - midnight.getTime()) / DAY_MS, span: 1440, golden: 0, blue: 0, sun };
  }
  const rise = sun.sunrise.getTime(), set = sun.sunset.getTime();
  let start, end;
  if (phase === 'dawn') { start = rise - EDGE; end = rise + EDGE; }
  else if (phase === 'dusk') { start = set - EDGE; end = set + EDGE; }
  else if (phase === 'day') { start = rise + EDGE; end = set - EDGE; }
  else if (t >= set) { start = set + EDGE; end = (sunNear(new Date(t + DAY_MS), lat, lon).sunrise?.getTime() ?? t + 6 * 3600000) - EDGE; }
  else { start = (sunNear(new Date(t - DAY_MS), lat, lon).sunset?.getTime() ?? t - 6 * 3600000) + EDGE; end = rise - EDGE; }
  const span = Math.max(1, (end - start) / MIN);
  const u = end > start ? clamp((t - start) / (end - start)) : 0.5;
  return { u, span, ...lightFrom(phase, u, span), sun };
}
