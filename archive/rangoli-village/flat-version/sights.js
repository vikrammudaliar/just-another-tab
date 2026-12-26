// The rare things: a ting, and for half a minute something goes by that the village will talk about for years. Each says
// when it can come and how long it stays; make() sets it up, step() moves it, draw() draws it (over the villagers, or
// behind them with back), and lights are what it throws on the floor. R.x, R.y and R.R are where a click finds it.

import { elephant, horse, peacock, tiger } from './animals.js';
import { person, POSES, wear } from './people.js';
import { PI, TAU, abs, at, clamp, cord, cos, disc, ease, flame, flower, lay, lerp, line, max, rngOf, sin } from './pen.js';

const troop = (e, R, list) => { const r = rngOf(R.seed); R.crew = list.map(([kind, job, off, h]) => ({ m: wear(r, kind, ['pink', 'orange', 'yellow', 'teal', 'red', 'violet', 'green', 'marigold']), job, off, h, id: r() * 9 })); };
const crossing = (R, S, q, long) => { const from = -long, to = S.w + long; R.x = R.d > 0 ? lerp(from, to, q) : lerp(to, from, q); R.v = (to - from) / R.len; };
const crewOf = (g, e, R, y) => R.crew.forEach(c => person(g, R.x + R.d * c.off, y + (c.id % 2) * 0.7, c.h, c.m, POSES[R.cheer > 0 ? 'joy' : c.job](e.t + c.id, e.t * 3.4 + c.id), { dir: R.d, phase: e.t * 3.4 + c.id, t: e.t + c.id, trail: 0.7 }));
/** A tasselled parasol on a pole, its top at (0, 0). */
const parasol = (g, s, a, b) => { lay(g, a, 0.34, () => { g.moveTo(-s, s * 0.55); g.quadraticCurveTo(-s * 0.7, -s * 0.1, 0, -s * 0.12); g.quadraticCurveTo(s * 0.7, -s * 0.1, s, s * 0.55); g.closePath(); }); for (let i = 0; i < 7; i++) { const x = lerp(-s, s, i / 6); disc(g, i % 2 ? b : 'chalk', x * 0.97, s * 0.66, s * 0.09); line(g, 'chalk', 0.2, () => { g.moveTo(0, -s * 0.12); g.lineTo(x, s * 0.55); }); } flower(g, 0, s * 0.24, s * 0.2, b, 'chalk', 6); disc(g, 'brass', 0, -s * 0.2, s * 0.09, 0.2); };

export const SIGHTS = {
  elephant: {   // a temple elephant on its way to a festival
    len: 44, cue: 'elephant', when: c => !c.look.wet, make: (e, R) => troop(e, R, [['man', 'drum', 34, 21], ['woman', 'garba', 25, 20], ['man', 'drum', -31, 21], ['girl', 'garba', -40, 15]]),
    step: (e, R, q, dt) => { crossing(R, e.S, q, 52); R.y = 72; R.R = 17; R.cheer = max(0, (R.cheer || 0) - dt); if (R.poke) { R.poke = 0; R.cheer = 2.6; e.cue?.('elephant', R.x / e.S.w); e.puff(R.x + R.d * 26, 44, 60, ['pink', 'yellow', 'sky', 'orange'], -10); } R.up = lerp(R.up || 0, R.cheer > 0 ? 1 : 0.12 + 0.1 * sin(e.t), clamp(dt * 3)); },
    draw: (g, e, R) => { crewOf(g, e, R, 86); elephant(g, R.x, 87, 29, { dir: R.d, phase: R.x * R.d / 3.4, step: 1, t: e.t, trunk: R.up, rider: G => { cord(G, 'brass', 2.4, 1, [[8, -10], [8, -64]]); at(G, 8, -66, 0, 1, () => parasol(G, 30, 'red', 'yellow')); person(G, -2, 4, 56, R.crew[0].m, POSES[R.cheer > 0 ? 'wave' : 'drive'](e.t), { t: e.t }); } }); },
    lights: (e, R) => [{ x: R.x, y: 60, r: 40, a: 0.5 }],
  },
  tiger: {   // it comes out of the hills, strolls down the lane and goes
    len: 34, cue: 'tiger', when: c => !c.look.festival, step: (e, R, q, dt) => { R.roar = max(0, (R.roar || 0) - dt); if (R.poke) { R.poke = 0; R.roar = 1.7; e.cue?.('tiger', R.x / e.S.w); e.scare(); } const x = R.x; crossing(R, e.S, q, 22); R.ph = (R.ph || 0) + (R.roar ? 0 : abs(R.x - (x ?? R.x)) / 3.1); R.y = 80; R.R = 14; if (!R.seen && q > 0.12) { R.seen = 1; e.scare(); } },
    draw: (g, e, R) => tiger(g, R.x, 88, 16.5, { dir: R.d, phase: R.ph, step: R.roar ? 0 : 1, t: e.t, roar: ease(R.roar) }),
  },
  baraat: {   // a wedding going by: the groom on a white mare, a band, and everybody's uncle dancing
    len: 46, cue: 'drum', when: c => !c.look.wet && c.look.festival !== 'holi', make: (e, R) => { troop(e, R, [['man', 'drum', 24, 21], ['man', 'joy', 32, 22], ['woman', 'garba', 41, 21], ['man', 'flute', 50, 22], ['woman', 'garba', -19, 21], ['man', 'joy', -28, 22], ['girl', 'clap', -36, 15]]); R.groom = { ...R.crew[1].m, kind: 'man', a: 'cream', b: 'red', c: 'brass' }; },
    step: (e, R, q, dt) => { crossing(R, e.S, q, 62); R.y = 72; R.R = 14; R.cheer = max(0, (R.cheer || 0) - dt); if (R.poke) { R.poke = 0; R.cheer = 3; e.cue?.('drum', R.x / e.S.w); for (let i = 0; i < 6; i++) e.puff(R.x + (i - 3) * 10, 58, 14, ['pink', 'red', 'marigold'], -9); } },
    draw: (g, e, R) => { crewOf(g, e, R, 86.4); horse(g, R.x, 87, 21, { dir: R.d, phase: R.x * R.d / 3, step: 0.8, t: e.t, rider: G => { person(G, 0, 24, 92, R.groom, { ...POSES.drive(e.t), sit: true }, { t: e.t }); cord(G, 'brass', 3, 1.4, [[-26, 0], [-20, -112]]); at(G, -14, -116, 0, 1, () => parasol(G, 48, 'pink', 'yellow')); } }); for (const k of [-11, 12]) { const x = R.x + R.d * k, y = 61 + sin(e.t * 3 + k) * 0.5; cord(g, 'brown', 0.6, 0.2, [[x, 87], [x, y]]); lay(g, 'yellow', 0.34, () => { g.moveTo(x - 1.7, y); g.lineTo(x - 2.3, y - 4); g.lineTo(x + 2.3, y - 4); g.lineTo(x + 1.7, y); g.closePath(); }); flame(g, x, y - 0.6, 2, e.t, k); } },
    lights: (e, R) => [-11, 12].map(k => ({ x: R.x + R.d * k, y: 59, r: 34, a: 0.8 })),
  },
  golden: {   // a peacock of gold, that opens its tail before the great rangoli
    len: 32, cue: 'tinkle', when: c => !c.look.wet || c.look.season === 'monsoon', make: (e, R) => { R.x = -20; }, step: (e, R, q, dt) => { const to = e.S.mid - R.d * 4, from = R.d > 0 ? -20 : e.S.w + 20, u = q < 0.26 ? ease(q / 0.26) : 1; R.x = q < 0.76 ? lerp(from, to, u) : lerp(to, R.d > 0 ? e.S.w + 24 : -24, ((q - 0.76) / 0.24) ** 1.5); R.on = q < 0.26 || q > 0.76; R.y = 72; R.R = 16; R.fan = clamp((R.fan || 0) + (q > 0.28 && q < 0.7 ? dt : -dt * 1.4)); if (R.poke) { R.poke = 0; e.cue?.('peacock', R.x / e.S.w); e.puff(R.x, 62, 80, ['yellow', 'marigold', 'chalk'], -12, 0, 2.6); e.relay(); } if (e.r() < dt * 9) e.puff(R.x + (e.r() - 0.5) * 34 * R.fan, 80 - e.r() * 26 * R.fan, 1, ['yellow', 'chalk'], -3); },
    draw: (g, e, R) => { g.save(); peacock(g, R.x, 87, 16, { dir: R.d, phase: R.x / 1.6, step: R.on ? 1 : 0, t: e.t, fan: ease(R.fan), gold: true }); g.restore(); }, lights: (e, R) => [{ x: R.x, y: 72, r: 60, a: 0.55 + 0.4 * (R.fan || 0) }],
  },
  wheel: {   // the great rangoli gets up and turns
    len: 26, cue: 'chime', when: () => true, step: (e, R, q, dt) => { R.rush = max(0, (R.rush || 0) - dt * 0.4); if (R.poke) { R.poke = 0; R.rush = 1; e.cue?.('chime', 0.5); } const env = ease(q * 5) * ease((1 - q) * 5); R.a = (R.a || 0) + dt * 0.26 * env * (1 + R.rush * 3) * R.d; e.spin = q > 0.985 ? 0 : R.a; e.glint = env * 0.9; [R.x, R.y, R.R] = [e.S.mid - 40, 34, 13]; if (e.r() < dt * 14 * env) { const a = e.r() * TAU, d = 34 + e.r() * 16; e.puff(e.S.mid + cos(a) * d, 40 + sin(a) * d, 1, e.look.rings.slice(0, 4), -2, cos(a + PI / 2) * 6 * R.d); } }, draw() {}, leave: e => { e.spin = 0; e.glint = 0; },
  },
  kites: {   // everyone's kite is up at once
    len: 36, cue: 'gust', when: c => !c.look.dark && !c.look.wet, back: true, make: (e, R) => { const r = rngOf(R.seed); R.list = Array.from({ length: 26 }, (_, i) => ({ x: r() * 1.3 - 0.15, y: 6 + r() * 42, s: 0.6 + r() * 0.7, v: 0.02 + r() * 0.03, p: r() * 9, c: e.look.rings[i % 6], k: ['yellow', 'chalk', 'pink', 'aqua'][i % 4] })); },
    step: (e, R, q, dt) => { R.fast = max(0, (R.fast || 0) - dt * 0.5); if (R.poke) { R.poke = 0; R.fast = 1; e.cue?.('gust', 0.5); } for (const k of R.list) k.x += R.d * k.v * dt * (1 + R.fast * 4); const k = R.list[3]; [R.x, R.y, R.R] = [k.x * e.S.w, k.y, 9]; },
    draw: (g, e, R, q) => { const up = ease(q * 7), off = ease((q - 0.86) * 7); for (const k of R.list) { const x = k.x * e.S.w + sin(e.t * 0.8 + k.p) * 3, y = lerp(86, k.y, up) - off * 60 + sin(e.t * 1.3 + k.p) * 2, c = e.clear(x, y); if (c <= 0) continue; g.globalAlpha = c; at(g, x, y, sin(e.t * 1.1 + k.p) * 0.4 + R.d * 0.3, k.s, () => { for (let i = 0; i < 7; i++) disc(g, i % 2 ? k.c : k.k, sin(e.t * 5 + i + k.p) * 0.8, 5.6 + i * 1.3, 0.55); lay(g, k.c, 0.36, () => { g.moveTo(0, -5); g.lineTo(4.3, 0); g.lineTo(0, 5); g.lineTo(-4.3, 0); g.closePath(); }); lay(g, k.k, 0, () => { g.moveTo(0, -4.7); g.lineTo(4, 0); g.lineTo(0, 0); g.closePath(); g.moveTo(0, 4.7); g.lineTo(-4, 0); g.lineTo(0, 0); g.closePath(); }); }); } g.globalAlpha = 1; },
  },
  lanterns: {   // paper lanterns let go from the lane
    len: 40, cue: 'chime', when: c => c.look.dark && c.look.fine, back: true, make: (e, R) => { const r = rngOf(R.seed); R.list = Array.from({ length: 22 }, (_, i) => ({ x: r(), at: r() * 0.4, v: 3.6 + r() * 2, s: 0.7 + r() * 0.6, p: r() * 9, c: ['orange', 'marigold', 'pink', 'red'][i % 4] })); },
    step: (e, R, q, dt) => { if (R.poke) { R.poke = 0; e.cue?.('chime', 0.5); R.list.forEach(l => { l.v *= 1.25; }); } let best = null; for (const l of R.list) { l.y = 84 - max(0, R.t - l.at * R.len) * l.v; if (l.y < 70 && l.y > 12 && !best) best = l; } [R.x, R.y, R.R] = best ? [best.x * e.S.w, best.y, 9] : [e.S.mid, 80, 6]; },
    draw: (g, e, R) => { for (const l of R.list) { const x = l.x * e.S.w + sin(e.t * 0.5 + l.p) * 3; if (l.y > 83.9 || l.y < -10) continue; g.globalAlpha = e.clear(x, l.y); at(g, x, l.y, sin(e.t * 0.7 + l.p) * 0.1, l.s, () => { lay(g, l.c, 0.36, () => { g.moveTo(-3, 4); g.quadraticCurveTo(-6, -3, -3, -6); g.quadraticCurveTo(0, -7.6, 3, -6); g.quadraticCurveTo(6, -3, 3, 4); g.closePath(); }); lay(g, 'yellow', 0, () => { g.ellipse(0, 0.6, 2.3, 3, 0, 0, TAU); }); flower(g, 0, -2.6, 1.5, 'chalk', 'red', 6); flame(g, 0, 4, 2.4, e.t, l.p); }); } g.globalAlpha = 1; },
    lights: (e, R) => R.list.filter(l => l.y < 84 && l.y > -6).slice(0, 9).map(l => ({ x: l.x * e.S.w, y: l.y, r: 26, a: 0.6 * e.clear(l.x * e.S.w, l.y) })),
  },
  petals: {   // flowers fall out of a clear sky
    len: 24, cue: 'tinkle', when: () => true, step: (e, R, q, dt) => { if (R.poke) { R.poke = 0; e.cue?.('mist', 0.5); R.n = 60; } R.n = (R.n || 0) + dt * 26 * ease(q * 5) * ease((1 - q) * 4); [R.x, R.y, R.R] = [e.S.mid + sin(e.t * 0.4) * 50, 60, 8]; while (R.n > 1) { R.n--; e.bits.push({ kind: e.r() < 0.4 ? 'bloom' : 'petal', x: e.r() * e.S.w, y: -4, vx: (e.r() - 0.4) * 4, vy: 9 + e.r() * 7, g: 0, t: 0, life: 9, s: 0.9 + e.r() * 0.9, c: ['pink', 'marigold', 'rose', 'yellow', 'chalk', 'red'][Math.floor(e.r() * 6)], a: e.r() * 6, w: e.r() * 4 - 2, land: 80 + e.r() * 16 }); } }, draw() {},
  },
};
