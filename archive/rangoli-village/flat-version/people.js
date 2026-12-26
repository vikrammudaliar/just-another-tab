// The villagers, a hundred units tall with their feet at (0, 0), in the manner of the old scroll painters: big heads,
// long fish-shaped eyes, bright cloth with borders. person() draws one from a pose; POSES says how each thing they do is
// held, so that every hand and foot is worked out from where it has to be.

import { P } from './palettes.js';
import { PI, TAU, abs, at, atan2, clamp, cord, cos, disc, dots, elbow, lay, lerp, line, marigold, max, mixHex, oval, petal, sin } from './pen.js';

const E = 1.25, SKIN = ['#a8653c', '#8f5230', '#bd7a4c', '#8a5031'];

/**
 * What they are doing, as a function of time: hands [x, y] in front of (+) or behind (-) the body from the shoulders'
 * middle, facing right; hop off the ground; lean forward; turn of the face; stride; how far the skirt flies.
 */
export const POSES = {
  stand: t => ({ a: [-13, 27 + sin(t) * 0.6], b: [13, 27 + sin(t) * 0.6] }),
  walk: (t, p) => ({ a: [-9 - sin(p) * 11, 25], b: [11 + sin(p) * 11, 25], step: 1 }),
  carry: (t, p) => ({ a: [-11 - sin(p) * 7, 24], b: [9, -33], step: 1, sway: sin(p) * 2 }),   // a pot on the head, a hand up to it
  wave: t => ({ a: [-13, 26], b: [19 + sin(t * 9) * 5, -24], face: 0 }),
  joy: t => ({ a: [-18 + sin(t * 8) * 2, -24], b: [18 - sin(t * 8) * 2, -24], hop: abs(sin(t * 7)) * 9, fly: 0.5, face: 0 }),
  garba: (t, p) => { const c = sin(p * 0.5) ** 8, s = sin(p); return { a: [lerp(-24, -3, c), lerp(-6 + s * 9, -17, c)], b: [lerp(24, 4, c), lerp(-10 - s * 9, -18, c)], hop: abs(sin(p)) * 3.4, step: 0.7, fly: 0.75 + 0.35 * s, sway: s * 5, tilt: s * 0.12 }; },
  dandiya: (t, p) => { const c = max(0, sin(p)) ** 3, s = cos(p); return { a: [lerp(-22, 2, c), -13 + s * 7], b: [lerp(24, 8, c), -17 - s * 7], hop: abs(sin(p)) * 3.4, step: 0.7, fly: 0.7 + 0.35 * s, sway: s * 4, sticks: true, tilt: s * 0.1 }; },
  clap: t => { const c = abs(sin(t * 5)); return { a: [2 - c * 9, 3], b: [6 + c * 11, 2], hop: abs(sin(t * 5)) * 2 }; },
  drum: t => ({ a: [-11, 18 - abs(sin(t * 8)) * 6], b: [20, 17 - abs(cos(t * 8 + 0.6)) * 7], hop: abs(sin(t * 4)) * 2.5, drum: true, tilt: sin(t * 4) * 0.1 }),
  flute: t => ({ a: [13, -7], b: [23, -9 + sin(t * 6)], flute: true, tilt: sin(t * 1.6) * 0.1, sway: sin(t * 1.6) * 2 }),
  draw: t => ({ a: [2, 21 - sin(t * 2) * 6], b: [6, 13 + sin(t * 2) * 6], lean: 0.16 + sin(t * 2) * 0.05, rope: true }),   // hauling at the well
  strew: t => ({ a: [4, 24], b: [22 + sin(t * 3) * 6, 37], lean: 1.02, squat: 0.35, pinch: true }),   // laying a kolam, bent from the waist
  plant: t => { const d = sin(t * 2.6); return { a: [12, 27], b: [18, 34 + d * 7], lean: 1.05, squat: 0.25, sheaf: 'lime' }; },
  reap: t => { const d = sin(t * 2.4); return { a: [15 - d * 2, 30], b: [22 + d * 9, 33], lean: 0.92, squat: 0.25, sickle: true, sheaf: 'yellow' }; },
  sit: t => ({ a: [-7, 23], b: [11, 21 + sin(t * 0.8)], sit: true }),
  talk: t => ({ a: [-7, 23], b: [20 + sin(t * 2.1) * 3, 3 + cos(t * 2.7) * 4], sit: true, tilt: sin(t * 1.3) * 0.07 }),
  grind: t => ({ a: [10 + cos(t * 3) * 5, 25 + sin(t * 3) * 2], b: [18 + cos(t * 3) * 5, 25 + sin(t * 3) * 2], sit: true, lean: 0.16 + cos(t * 3) * 0.06, quern: true }),
  warm: t => ({ a: [17, 13 + sin(t * 5) * 1.6], b: [23, 11 - sin(t * 5) * 1.6], sit: true, lean: 0.12 }),   // hands held out to the fire
  swing: () => ({ a: [-8, -14], b: [9, -14], sit: 'swing' }),
  lamp: t => ({ a: [7, 13], b: [17, 13 + sin(t) * 0.8], holds: 'lamp' }),
  sparkle: t => ({ a: [-13, 26], b: [22 + sin(t * 4) * 8, -13 + cos(t * 4) * 8], holds: 'spark', hop: abs(sin(t * 6)) * 3, face: 0.3 }),
  brolly: (t, p) => ({ a: [-10 - sin(p) * 6, 25], b: [12, 2], step: 1, holds: 'brolly' }),
  still: t => ({ a: [-13, 27], b: [12, 2 + sin(t) * 0.5], holds: 'brolly' }),
  throw: t => { const u = (t * 0.55) % 1, k = u < 0.35 ? u / 0.35 : max(0, 1 - (u - 0.35) * 2.2); return { a: [-14, 14], b: [lerp(-6, 27, k), lerp(8, -20, k)], hop: k * 4, fly: 0.3 * k, holds: u < 0.3 ? 'gulal' : 0, face: 0.4 }; },
  kite: t => ({ a: [8, -4 + sin(t * 3) * 6], b: [14, -14 - sin(t * 3) * 6], tilt: -0.25, face: 0.5 }),
  drive: t => ({ a: [13, 12], b: [21, 13 + sin(t * 2)], sit: true }),
  lead: (t, p) => ({ a: [-24, 8], b: [11 + sin(p) * 9, 25], step: 1 }),
  stir: t => ({ a: [13 + cos(t * 3) * 4, 12], b: [18 + cos(t * 3) * 4, 6 + sin(t * 3) * 2], ladle: true, lean: 0.14 }),
};

/** How someone looks: girl, boy, woman, man, granny, grandpa; two powders of cloth and one of border; their skin. */
export function wear(r, kind, cols) { const pick = () => cols[Math.floor(r() * cols.length)]; const a = pick(); let b = pick(), c = pick(), n = 0; while (b === a && n++ < 9) b = pick(); while ((c === a || c === b) && n++ < 20) c = pick(); return { kind, a, b, c, skin: SKIN[Math.floor(r() * SKIN.length)], print: Math.floor(r() * 3), id: r() * 10 }; }

/**
 * Draw a villager. @param {object} m from wear() @param {object} q the pose @param {{dir?: number, phase?: number,
 * look?: number, t?: number, head?: string, cold?: boolean, sad?: boolean, veil?: number}} o  look turns the face (-1 to 1)
 */
export function person(g, x, y, h, m, q, { dir = 1, phase = 0, look = null, t = 0, head = null, cold = false, trail = 0 } = {}) {
  const kid = m.kind === 'girl' || m.kind === 'boy', her = m.kind === 'girl' || m.kind === 'woman' || m.kind === 'granny', old = m.kind === 'granny' || m.kind === 'grandpa', skin = m.skin, hair = old ? '#e9e2da' : P.ink;
  const step = q.step || 0, sit = q.sit, squat = q.squat || 0, face = clamp(look ?? q.face ?? 0.6, -1, 1), s = h / 100, hop = q.hop || 0;
  g.save(); g.translate(x, y); g.scale(dir * s, s); g.lineJoin = g.lineCap = 'round'; g.translate(q.sway || 0, -hop);
  const hip = sit ? (sit === 'swing' ? -20 : -14) : -46 + squat * 13, top = hip - 24, foot = i => { const p = phase + (i ? PI : 0); return [(i ? 5 : -5) + sin(p) * 13 * step, -max(0, cos(p)) * 6 * step]; };
  const shoe = (fx, fy) => { oval(g, skin, fx + 3, fy - 1.6, 5.4, 2.4, 0, E * 0.8); if (her) line(g, 'brass', 1.1, () => { g.moveTo(fx - 2, fy - 4); g.lineTo(fx + 2.6, fy - 4); }); };
  // a braid, or the cloth's loose end, flying behind
  const fly = q.fly || 0, wag = sin(t * 2.2 + m.id) * 2 + trail * 5;
  if (her && !sit) cord(g, m.b, 7, E, [[-7, top + 4], [-17 - fly * 10 - wag, top + 18], [-15 - fly * 17 - wag * 1.6, hip + 12 - fly * 10]], true);
  // below the waist
  if (sit === 'swing') { cord(g, her ? m.a : 'cream', 11, E, [[-3, hip - 2], [14, hip], [16 + trail * 6, -3]]); cord(g, skin, 5, E * 0.8, [[16 + trail * 6, -3], [17 + trail * 9, 7]]); oval(g, skin, 20 + trail * 9, 8, 5, 2.4, 0, E * 0.8); }
  else if (sit) { lay(g, her ? m.a : 'cream', E, () => { g.moveTo(-15, hip - 4); g.bezierCurveTo(-32, hip + 8, -28, 1, -8, 0); g.lineTo(14, 0); g.bezierCurveTo(33, 1, 31, hip + 6, 13, hip - 4); g.closePath(); }); line(g, her ? m.c : 'marigold', 2.6, () => { g.moveTo(-23, -2.6); g.quadraticCurveTo(0, -6, 26, -2.6); }); oval(g, skin, 17, -2.4, 6, 2.5, 0, E * 0.8); }
  else if (her) {
    for (const i of [0, 1]) shoe(...foot(i));
    const w = (kid ? 20 : 21) + fly * 13, sw = -sin(phase) * step * 2.5 - trail * 4, hem = -6, waist = 9, y0 = hip - 3;
    const skirt = (a, b) => () => { const x0 = lerp(waist, w, a ** 0.8), x1 = lerp(waist, w, b ** 0.8), ya = lerp(y0, hem, a), yb = lerp(y0, hem, b); g.moveTo(-x0 + sw * a, ya); g.quadraticCurveTo(-lerp(x0, x1, 0.6) - 1 + sw * b, (ya + yb) / 2, -x1 + sw * b, yb); const n = 5; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, v = (i + 1) / n; g.quadraticCurveTo(lerp(-x1, x1, u) + sw * b, yb + 4.4 * b, lerp(-x1, x1, v) + sw * b, yb + (v < 1 ? 1.2 * b : 0)); } g.quadraticCurveTo(lerp(x0, x1, 0.6) + 1 + sw * b, (ya + yb) / 2, x0 + sw * a, ya); g.quadraticCurveTo(sw * a, ya + 3 * a, -x0 + sw * a, ya); };
    lay(g, m.a, E, skirt(0, 1)); lay(g, m.c, E * 0.7, skirt(0.76, 0.97)); lay(g, m.b, 0, skirt(0.83, 0.9));
    const d = []; for (let k = 0; k < 3; k++) for (let i = 0; i <= k + 2; i++) { const v = 0.24 + k * 0.19; d.push([lerp(-1, 1, (i + 0.5) / (k + 3)) * lerp(waist, w, v ** 0.8) * 0.94 + sw * v, lerp(y0, hem, v) + 1]); }
    if (m.print === 0) dots(g, 'chalk', 1.25, d); else if (m.print === 1) d.forEach(([a, b]) => { dots(g, m.b, 1.9, [[a, b]]); dots(g, 'chalk', 0.8, [[a, b]]); }); else for (const u of [-0.66, -0.33, 0, 0.33, 0.66]) line(g, m.b, 1.4, () => { g.moveTo(u * waist, y0 + 2); g.quadraticCurveTo(u * w * 0.8, (y0 + hem) / 2, u * w * 0.98 + sw * 0.75, lerp(y0, hem, 0.75)); });
  } else {
    for (const i of [0, 1]) { const [fx, fy] = foot(i), kx = (i ? 5 : -5) * 0.9 + (fx - (i ? 5 : -5)) * 0.62, ky = (hip + fy) / 2; cord(g, skin, 6, E * 0.9, [[kx, ky], [fx, fy - 3]]); shoe(fx, fy); cord(g, i ? 'cream' : mixHex(P.cream, P.earth, 0.12), 11.5, E, [[(i ? 4 : -4), hip], [kx, ky], [lerp(kx, fx, 0.45), lerp(ky, fy, 0.45)]]); }
  }
  // the trunk, bent forward from the hip
  g.save(); g.translate(0, hip); g.rotate(q.lean || 0); g.translate(0, -hip);
  const S = [0, top + 2], arm = (hand, from, bend) => { const X = S[0] + from, Y = S[1] + 3, L = 16.5, [k, e] = elbow(X, Y, S[0] + hand[0], S[1] + hand[1], L, L, bend); cord(g, skin, 5.2, E * 0.9, [[X, Y], k, e]); cord(g, her ? m.b : m.a, 7, E * 0.8, [[X, Y], [lerp(X, k[0], 0.62), lerp(Y, k[1], 0.62)]]); if (her) for (const u of [0.62, 0.76]) line(g, u < 0.7 ? 'brass' : m.c, 1.7, () => { const px = lerp(k[0], e[0], u), py = lerp(k[1], e[1], u), a = atan2(e[1] - k[1], e[0] - k[0]) + PI / 2; g.moveTo(px - cos(a) * 3, py - sin(a) * 3); g.lineTo(px + cos(a) * 3, py + sin(a) * 3); }); disc(g, skin, e[0], e[1], 3.1, E * 0.7); return e; };
  const back = q.a, front = q.b; let ha, hb;
  ha = arm(back, -9, back[1] < 0 ? -1 : 1);
  if (her) {
    lay(g, m.b, E, () => { g.moveTo(-9, hip - 1); g.quadraticCurveTo(-8, top + 14, -11, top + 4); g.quadraticCurveTo(0, top - 1, 11, top + 4); g.quadraticCurveTo(8, top + 14, 9, hip - 1); g.closePath(); }); lay(g, skin, 0, () => { g.moveTo(-6.6, hip - 6.4); g.lineTo(6.6, hip - 6.4); g.lineTo(7.4, hip - 2.6); g.lineTo(-7.4, hip - 2.6); g.closePath(); });
    lay(g, m.a, E * 0.8, () => { g.moveTo(9, hip); g.quadraticCurveTo(0, top + 14, -10.5, top + 3); g.lineTo(-3.5, top + 1.4); g.quadraticCurveTo(7, top + 10, 10, hip - 8); g.closePath(); }); line(g, m.c, 1.6, () => { g.moveTo(-3.8, top + 2.6); g.quadraticCurveTo(6, top + 10.5, 9, hip - 8); });
    line(g, m.c, 3, () => { g.moveTo(-9, hip - 1); g.lineTo(9, hip - 1); });
  } else {
    const long = sit ? hip + 2 : hip + 15; lay(g, m.a, E, () => { g.moveTo(-13, long); g.quadraticCurveTo(-10, top + 16, -12, top + 4); g.quadraticCurveTo(0, top - 1, 12, top + 4); g.quadraticCurveTo(10, top + 16, 13, long); g.quadraticCurveTo(0, long + 3, -13, long); }); line(g, m.c, 2.3, () => { g.moveTo(-12.4, long - 2.4); g.quadraticCurveTo(0, long + 0.4, 12.4, long - 2.4); g.moveTo(2, top + 3); g.lineTo(2, top + 14); }); dots(g, 'chalk', 0.8, [[2, top + 6], [2, top + 9], [2, top + 12]]);
    if (!kid) cord(g, m.b, 4.6, E * 0.7, [[-9, top + 3], [-2, top + 13], [-9, hip + 1]], true); else line(g, m.b, 3, () => { g.moveTo(-11, hip); g.lineTo(11, hip); });
  }
  if (cold) { lay(g, m.c, E, () => { g.moveTo(-15, hip - 1); g.quadraticCurveTo(-16, top, 0, top - 1); g.quadraticCurveTo(16, top, 14, hip - 6); g.quadraticCurveTo(4, top + 16, -4, hip); g.closePath(); }); dots(g, 'chalk', 1, [[-9, top + 8], [-9, top + 14], [-4, top + 10], [5, top + 6], [9, top + 9]]); }
  // the head, turned toward whoever it is looking at
  const H = kid ? 1.24 : 1.06; g.save(); g.translate(0, top - 1); g.rotate((q.tilt || 0) - (q.lean || 0) * 0.55); cord(g, skin, 6, E * 0.8, [[0, 2], [0, -4]]); g.scale(H, H);
  const f = face * 4.2; g.translate(0, -13.5);
  if (her) {
    if (kid) for (const k of [-1, 1]) { disc(g, hair, k * 11 - f * 0.5, 1, 5, E); disc(g, m.c, k * 10 - f * 0.5, -2, 2.2); }
    else { disc(g, hair, -9.5 - f * 0.7, 3.5, 6.4, E); dots(g, 'chalk', 1.5, [0, 1, 2, 3, 4, 5].map(i => [-9.5 - f * 0.7 + cos(i * 1.05 + 1.6) * 6.2, 3.5 + sin(i * 1.05 + 1.6) * 6.2])); }
    oval(g, hair, 0, -1.2, 11.6, 12.4, 0, E); oval(g, skin, f * 0.45, 1.6, 9.8, 10.8); lay(g, hair, 0, () => { g.moveTo(-11 + f * 0.3, 0); g.quadraticCurveTo(-9 + f, -9, f, -9.4); g.quadraticCurveTo(9 + f * 0.4, -9, 11, 0); g.quadraticCurveTo(11, -13, 0, -13.2); g.quadraticCurveTo(-11, -13, -11 + f * 0.3, 0); }); line(g, 'red', 1.3, () => { g.moveTo(f, -9.4); g.lineTo(f * 0.8, -12.6); }); dots(g, 'brass', 1.4, [[f, -7.6]]);
  } else {
    oval(g, skin, 0, 0.6, 10.6, 11.8, 0, E); for (const k of [-1, 1]) oval(g, skin, k * 10.4 - f * 0.8, 1.6, 2, 3, 0, E * 0.6);
    if (kid || head === 'bare') lay(g, hair, 0, () => { g.moveTo(-10.6, 0); g.quadraticCurveTo(-7 + f, -7, f, -5.6); g.quadraticCurveTo(8 + f, -7.4, 10.6, 0); g.quadraticCurveTo(12, -13.4, 0, -13.4); g.quadraticCurveTo(-12, -13.4, -10.6, 0); });
    else { lay(g, m.b, E, () => { g.moveTo(-12, -4.6); g.bezierCurveTo(-16, -17, -4, -19, 1, -17.4); g.bezierCurveTo(12, -19, 15, -9, 12, -4.6); g.quadraticCurveTo(f, -8.4, -12, -4.6); }); for (const k of [0, 1, 2]) line(g, k === 1 ? m.c : 'chalk', k === 1 ? 2 : 0.8, () => { g.moveTo(-12 + k * 2, -7 - k * 2.6); g.quadraticCurveTo(2 + f, -13 - k * 2, 11.4 - k, -9.4 - k * 2.2); }); cord(g, m.b, 4, E * 0.8, [[-11, -6], [-17 - wag * 0.6, 0], [-15 - wag, 9]], true); disc(g, 'brass', f * 0.9, -11.6, 1.9, E * 0.5); }
  }
  // the face: long eyes edged in kohl, brows, nose, mouth, and what is worn on it
  const ex = 4.7, wide = 1 - abs(face) * 0.1; for (const k of [-1, 1]) { const X = f + k * ex * wide, sz = 1 - max(0, -k * face) * 0.22, bl = (t + m.id * 3) % 4.4 < 0.13; if (bl) line(g, P.ink, 1, () => { g.moveTo(X - 3.4 * sz, 1); g.quadraticCurveTo(X, 2.4, X + 3.4 * sz, 1); }); else { lay(g, 'chalk', 0, () => { g.moveTo(X - 3.9 * sz, 1); g.quadraticCurveTo(X, -3.4, X + 3.9 * sz, 0.6); g.quadraticCurveTo(X, 4, X - 3.9 * sz, 1); }); disc(g, P.ink, X + face * 1.1, 0.5, 1.75); line(g, P.ink, 0.95, () => { g.moveTo(X - 4.2 * sz, 1.2); g.quadraticCurveTo(X, -3.6, X + 4.4 * sz, 0.2); }); } line(g, hair, 1, () => { g.moveTo(X - 3.4 * sz, -4.2); g.quadraticCurveTo(X, -6.3, X + 3.4 * sz, -4.4); }); }
  line(g, mixHex(skin, P.ink, 0.5), 0.85, () => { g.moveTo(f + face * 1.3, 1); g.quadraticCurveTo(f + 2.2 + face * 1.6, 4.6, f + face * 0.6, 5); });
  if (her) { lay(g, 'red', 0, () => { g.moveTo(f - 2.5, 7.4); g.quadraticCurveTo(f, 6.3, f + 2.5, 7.4); g.quadraticCurveTo(f, 10.4, f - 2.5, 7.4); }); disc(g, 'red', f, -4.4, 1.35); for (const k of [-1, 1]) { const X = k * 9.6 + f * 0.3; disc(g, 'brass', X, 7, 1.9, E * 0.4); disc(g, 'red', X, 9.6, 1.1); } dots(g, 'brass', 0.8, [[f + 2.6 * (face < 0 ? -1 : 1), 4]]); }
  else if (kid) line(g, 'red', 1.3, () => { g.moveTo(f - 2.8, 7.2); g.quadraticCurveTo(f, 9.6, f + 2.8, 7.2); });
  else { if (m.kind === 'grandpa') lay(g, hair, E * 0.5, () => { g.moveTo(-9.6 + f * 0.4, 4); g.quadraticCurveTo(-6, 19, f, 19); g.quadraticCurveTo(8, 18, 9.8 + f * 0.3, 4); g.quadraticCurveTo(f + 4, 8, f, 6.4); g.quadraticCurveTo(f - 4, 8, -9.6 + f * 0.4, 4); }); line(g, 'red', 1.2, () => { g.moveTo(f - 1.8, 9.2); g.quadraticCurveTo(f, 10, f + 1.8, 9.2); }); lay(g, hair, 0, () => { g.moveTo(f, 6); g.bezierCurveTo(f - 3, 5.4, f - 5, 9, f - 8, 5.4); g.bezierCurveTo(f - 6, 10.4, f - 2, 9, f, 7.6); g.bezierCurveTo(f + 2, 9, f + 6, 10.4, f + 8, 5.4); g.bezierCurveTo(f + 5, 9, f + 3, 5.4, f, 6); }); line(g, 'red', 1.2, () => { g.moveTo(f, -4.6); g.lineTo(f, -2.2); }); }
  if (kid) for (const k of [-1, 1]) oval(g, 'rose', f + k * 6.4, 5, 1.7, 1.2);
  if (m.splat) m.splat.slice(0, 2).forEach(([a, b, c]) => disc(g, c, (a < 0 ? -7 : 7) + f * 0.4, 6 + b * 2, 2.5));
  if (her) line(g, 'brass', 1.5, () => { g.moveTo(-5, 13.4); g.quadraticCurveTo(0, 18.6, 5, 13.4); });
  if (head === 'pot') { lay(g, m.c, E * 0.8, () => g.ellipse(0, -14, 7, 2.6, 0, 0, TAU)); pot(g, 0, -15, 1); }
  if (head === 'bundle') { for (let i = -3; i <= 3; i++) at(g, i * 1.6, -14, i * 0.34 + 1.4, 1, () => lay(g, i % 2 ? 'yellow' : 'marigold', E * 0.5, () => petal(g, 20, 4, 0.7))); for (let i = -3; i <= 3; i++) at(g, i * 1.6, -14, i * 0.2 - 1.5, 1, () => lay(g, 'straw', E * 0.5, () => petal(g, 14, 3.4, 0.7))); }
  if (head === 'basket') { for (const [a, c] of [[-6, 'orange'], [0, 'yellow'], [6, 'pink'], [-3, 'marigold'], [3, 'red']]) marigold(g, a, -21 - (abs(a) < 4 ? 3 : 0), 4, c, 'marigold'); lay(g, 'straw', E, () => { g.moveTo(-12, -20); g.lineTo(12, -20); g.quadraticCurveTo(8, -13, 0, -13); g.quadraticCurveTo(-8, -13, -12, -20); }); }
  if (m.splat && !her) disc(g, m.splat[0][2], 3, -11, 3); if (head === 'crown') { marigold(g, 0, -17, 3); }
  g.restore();
  if (her && !kid) line(g, 'brass', 1.6, () => { g.moveTo(-6, top + 3); g.quadraticCurveTo(0, top + 12, 6, top + 3); });
  if (m.splat) m.splat.forEach(([a, b, c]) => { disc(g, c, a * 7, top + 13 + b * 7, 3.6); });
  if (q.drum) { cord(g, 'red', 1.6, 0, [[-9, top + 3], [-6, hip - 6]]); lay(g, 'red', E, () => { g.moveTo(-7, hip - 13); g.quadraticCurveTo(8, hip - 19, 23, hip - 13); g.lineTo(23, hip + 3); g.quadraticCurveTo(8, hip + 9, -7, hip + 3); g.closePath(); }); for (let i = 0; i < 5; i++) line(g, 'yellow', 1.2, () => { g.moveTo(-5 + i * 5.4, hip - 14); g.lineTo(-1 + i * 5.4, hip + 4); g.lineTo(1 + i * 5.4, hip - 15); }); for (const k of [-7, 23]) oval(g, 'cream', k, hip - 5, 3.2, 8.6, 0, E); }
  hb = arm(front, 9, front[1] < 10 || front[0] > 15 ? 1 : -1);
  if (q.flute) { cord(g, 'marigold', 2.6, E * 0.7, [[7, top - 11], [35, top - 5]]); }
  if (q.sticks) for (const [p, k] of [[ha, -1], [hb, 1]]) cord(g, k > 0 ? 'red' : 'yellow', 2.2, E * 0.6, [[p[0] - k * 1, p[1] + 3], [p[0] - k * 7, p[1] - 15]]);
  if (q.sheaf) for (const k of [-0.5, 0, 0.5]) at(g, ha[0], ha[1], -(q.lean || 0) + k, 1, () => lay(g, q.sheaf, E * 0.4, () => petal(g, 15, 3, 0.7)));
  if (q.sickle) at(g, hb[0], hb[1], -0.4, 1, () => line(g, 'cloud', 2.2, () => g.arc(7, -3, 8, 2.6, 5.6)));
  if (q.ladle) cord(g, 'earth', 2.2, E * 0.6, [[hb[0] - 2, hb[1] - 6], [hb[0] + 5, hb[1] + 24]]);
  if (q.holds === 'lamp') { lay(g, 'brass', E * 0.7, () => g.ellipse(17, hb[1] - 2, 8, 2, 0, 0, TAU)); for (const k of [12, 22]) marigold(g, k, hb[1] - 4, 2.2); }
  if (q.holds === 'gulal') { disc(g, m.powder || 'pink', hb[0], hb[1] - 3, 4); }
  if (q.holds === 'spark') cord(g, 'stone', 1, 0, [hb, [hb[0] + 5, hb[1] - 9]]);
  if (q.holds === 'brolly') { cord(g, 'brown', 1.8, E * 0.5, [[hb[0], hb[1] + 5], [hb[0] - 5, top - 43]]); at(g, hb[0] - 5, top - 36, -0.06, 1, () => { const n = 7, w = 31; lay(g, m.c, E, () => { g.moveTo(-w, 0); g.quadraticCurveTo(-w * 0.72, -21, 0, -22); g.quadraticCurveTo(w * 0.72, -21, w, 0); for (let i = n; i > 0; i--) g.quadraticCurveTo(lerp(-w, w, (i - 0.5) / n), -5, lerp(-w, w, (i - 1) / n), 0); }); for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) line(g, 'chalk', 0.9, () => { g.moveTo(0, -22); g.quadraticCurveTo(w * k * 1.1, -16, w * k * 1.12, -2.4); }); dots(g, 'yellow', 1.3, [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map(k => [w * k, -5 - 7 * (1 - k * k)])); }); }
  const out = { hand: hb, back: ha }; const c = cos(q.lean || 0), z = sin(q.lean || 0), w = p => [x + dir * s * (p[0] * c - (p[1] - hip) * z + (q.sway || 0)), y + s * (p[0] * z + (p[1] - hip) * c + hip - hop)];
  g.restore();
  if (q.quern) { lay(g, 'stone', E, () => g.ellipse(27, -4, 17, 5, 0, 0, TAU)); oval(g, 'cloud', 27, -8, 14, 4, 0, E); disc(g, 'cream', 27, -8.6, 2); }
  g.restore(); out.hand = w(hb); out.back = w(ha); out.top = y - s * (-(top) + 34 + hop); return out;
}

/** A brass pot, its foot at (0, 0). */
export function pot(g, x, y, s, col = 'brass') { at(g, x, y, 0, s, () => { lay(g, col, E, () => { g.moveTo(-4, 0); g.bezierCurveTo(-14, -4, -12, -15, -4.6, -16); g.lineTo(-6.6, -19.4); g.lineTo(6.6, -19.4); g.lineTo(4.6, -16); g.bezierCurveTo(12, -15, 14, -4, 4, 0); g.closePath(); }); line(g, 'chalk', 1.1, () => { g.moveTo(-9.8, -9); g.quadraticCurveTo(0, -6, 9.8, -9); }); dots(g, 'red', 1, [[-6, -5.4], [-2, -4.4], [2, -4.4], [6, -5.4]]); }); }

