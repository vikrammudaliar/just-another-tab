// Who is about, and what they do all day. Everyone lives by a routine (a generator: walk there, draw water, carry it home,
// talk a while...), finds a way round the great rangoli, the well and each other, and moves from pose to pose without a
// jump. The season, the hour, the weather and the festival decide who comes out (cast).

import { dark, PLACE, SOLID } from './village.js';
import { lin } from './light.js';
import { cow, dog, goat, hen, peacock } from './beasts.js';
import { CARRY, figure, person, REST } from './folk.js';
import { abs, atan2, bone, clamp, cos, ease, hypot, ID, max, min, move, near, PI, sin, size, SKIN as K, spot, TAU, turn, turnX, turnY } from './shapes.js';

/** Nobody but a goat steps nearer the middle than this. */
export const KEEP = 5.62;
const pick = (r, a) => a[Math.floor(r() * a.length)], out = (a, q) => [sin(a) * q, cos(a) * q];
/** As far out as q on the way a, but clear of what stands there. */
const lane = (a, q) => { let p = out(a, q); while (q > KEEP + 0.15 && SOLID.some(s => hypot(p[0] - s[0], p[1] - s[1]) < s[2] + 0.35)) p = out(a, q -= 0.1); return p; };

/* ---------- poses: from a moment (t seconds in, s its own time) to where everything is ---------- */

const beat = s => abs(sin(s)), P = {
  stand: s => ({ bob: sin(s * 2) * 0.004, tip: sin(s * 0.7) * 0.06, look: sin(s * 0.5) * 0.35, side: sin(s * 0.6) * 0.02 }),
  walk: s => ({ stride: 0.105, bob: abs(cos(s)) * 0.012, twist: sin(s) * 0.09, side: sin(s) * 0.025, L: [0.18, 0.44, 0.05 + sin(s) * 0.13], R: [-0.18, 0.44, 0.05 - sin(s) * 0.13], lag: [0, -0.1], flare: 0.08 }),
  run: s => ({ stride: 0.19, bob: abs(cos(s)) * 0.045, lean: 0.2, twist: sin(s) * 0.16, L: [0.17, 0.6, 0.08 + sin(s) * 0.2], R: [-0.17, 0.6, 0.08 - sin(s) * 0.2], lag: [0, -0.35], flare: 0.2, mood: 0.9 }),
  pots: s => ({ ...P.walk(s), twist: sin(s) * 0.05, tip: 0, R: [-0.15, 1.05, 0.02], side: sin(s) * 0.035 }), umbrella: s => ({ ...P.walk(s), R: [-0.1, 0.62, 0.15] }), staff: s => ({ ...P.walk(s), R: [-0.2, 0.55, 0.14 + max(0, sin(s)) * 0.05], lean: 0.06 }),
  talk: s => ({ L: [0.15 + sin(s * 2.1) * 0.05, 0.62 + sin(s * 3.3) * 0.07, 0.18], R: [-0.14, 0.5 + max(0, sin(s * 1.7 + 1)) * 0.16, 0.18], look: sin(s * 0.8) * 0.25, tip: sin(s * 1.9) * 0.1, mood: sin(s * 6) > 0 ? 0.75 : 0.3 }),
  sit: s => ({ sit: 1, L: [0.17, 0.24, 0.17], R: [-0.17, 0.24, 0.17], tip: sin(s * 0.8) * 0.07, look: sin(s * 0.45) * 0.4 }), sitTalk: s => ({ ...P.sit(s), L: [0.16 + sin(s * 2) * 0.05, 0.42 + sin(s * 2.7) * 0.08, 0.2], tip: sin(s * 1.6) * 0.1, mood: sin(s * 5.5) > 0 ? 0.75 : 0.3 }), grind: s => ({ sit: 1, lean: 0.16, L: [0.08 + cos(s * 3.4) * 0.07, 0.24, 0.26 + sin(s * 3.4) * 0.07], R: [-0.14, 0.24, 0.24], nod: 0.15 }),
  draw: s => ({ L: [0.05, 0.62 + sin(s * 3.2) * 0.16, 0.26], R: [-0.05, 0.62 - sin(s * 3.2) * 0.16, 0.26], lean: 0.12 + sin(s * 3.2) * 0.07, bob: sin(s * 6.4) * 0.006 }),
  lay: s => ({ stoop: 1, R: [-0.02 + sin(s * 5) * 0.09, 0.56, 0.42], L: [0.13, 0.62, 0.24], nod: -0.1, step: s * 2, stride: 0.03 }),
  clap: s => { const q = 0.03 + 0.12 * beat(s * 4.5); return { L: [q, 0.72, 0.2], R: [-q, 0.72, 0.2], bob: beat(s * 4.5) * 0.02, tip: sin(s * 2.25) * 0.12, mood: 0.8 }; },
  drum: s => ({ L: [0.235, 0.52 + beat(s * 9) * 0.06, 0.17], R: [-0.235, 0.52 + beat(s * 9 + 1.6) * 0.09, 0.17], bob: beat(s * 4.5) * 0.028, tip: sin(s * 4.5) * 0.16, side: sin(s * 4.5) * 0.06, mood: 0.8 }), flute: s => ({ L: [0.06, 0.76, 0.17], R: [-0.15, 0.75, 0.13], tip: 0.16 + sin(s * 1.5) * 0.08, side: sin(s * 1.5) * 0.07, blink: 0.75 }),
  warm: s => ({ stoop: 0.55, L: [0.09, 0.62 + sin(s * 2) * 0.02, 0.34], R: [-0.09, 0.62 - sin(s * 2) * 0.02, 0.34] }), wave: s => ({ R: [-0.2 + sin(s * 9) * 0.06, 1.02, 0.08], mood: 0.9, tip: -0.1 }), plate: s => ({ ...P.walk(s), L: [0.09, 0.6 + sin(s) * 0.01, 0.24], R: [-0.09, 0.6 + sin(s) * 0.01, 0.24] }), offer: s => ({ L: [0.09 + sin(s * 2.4) * 0.09, 0.66 + cos(s * 2.4) * 0.09, 0.25], R: [-0.09 + sin(s * 2.4) * 0.09, 0.66 + cos(s * 2.4) * 0.09, 0.25] }),
  swing: s => ({ sit: 0.4, L: [0.15, 0.74, 0.03], R: [-0.15, 0.74, 0.03], mood: 0.95, lean: -0.1 + sin(s * 1.9) * 0.24, step: 1.6, stride: 0.08 }), throw: s => { const q = s % 2.2; return q < 0.7 ? { R: [-0.2, 0.62, -0.12], twist: -0.5, mood: 0.8 } : { R: [-0.05, 0.98, 0.26], twist: 0.35, bob: 0.03 * max(0, 1 - (q - 0.7) * 2), mood: 1 }; }, glad: s => ({ L: [0.17, 1.03 + sin(s * 11) * 0.04, 0.05], R: [-0.17, 1.03 - sin(s * 11) * 0.04, 0.05], mood: 1, flare: 0.45, side: sin(s * 11) * 0.06 }), brave: s => ({ ...P.run(s), L: [0.05, 0.86, 0.2], R: [-0.17, 0.5, 0.1] }),
};

/* ---------- anyone who moves ---------- */

class Actor {
  constructor(x, z, r) { Object.assign(this, { x, z, y: 0, r, yaw: r() * TAU, v: 0, s: r() * 9, t: 0, glad: 0, jump: 0, vy: 0, span: 0.55, tall: 1, wide: 0.3, blinkAt: r() * 4 }); }
  /** The routine, forever. */
  *day() { while (true) yield* this.stay(9); }
  *stay(sec, face) { for (let q = 0; q < sec; q += this.dt) { this.v = 0; if (face !== undefined) this.yaw += turn(this.yaw, face) * (1 - Math.exp(-6 * this.dt)); yield; } }
  /** Go to (x, z) at speed v, round what is in the way. */
  *go(x, z, v = 0.8, near_ = 0.25, limit = 40) {
    for (let q = 0; q < limit; q += this.dt) {
      let dx = x - this.x, dz = z - this.z; const d = hypot(dx, dz); if (d < near_) return; dx /= d; dz /= d; const R = hypot(this.x, this.z), rx = this.x / R, rz = this.z / R, inn = -(dx * rx + dz * rz), keep = this.keep ?? KEEP;
      if (R < keep + 0.5 && inn > 0.05 && d > 0.6) { const w = turn(atan2(this.x, this.z), atan2(x, z)) >= 0 ? 1 : -1; dx = rz * w + rx * 0.12; dz = -rx * w + rz * 0.12; const n = hypot(dx, dz); dx /= n; dz /= n; }
      for (const o of this.e.people) if (o !== this && !o.still) { const ex = this.x - o.x, ez = this.z - o.z, m = hypot(ex, ez), W = (this.wide + o.wide) * 2; if (m < W && m > 0.01) { const k = (1 - m / W) * 1.5; dx += ex / m * k - ez / m * k * 0.6; dz += ez / m * k + ex / m * k * 0.6; } }
      const go = v * this.e.hurry, want = atan2(dx, dz); this.yaw += turn(this.yaw, want) * (1 - Math.exp(-7 * this.dt)); const k = max(0.15, cos(turn(this.yaw, want))); this.v = near(this.v, go * k, 6, this.dt); this.x += sin(this.yaw) * this.v * this.dt; this.z += cos(this.yaw) * this.v * this.dt; yield;
    }
  }
  tick(e, dt) {
    this.e = e; this.dt = dt; this.s += dt; this.t += dt; this.glad = max(0, this.glad - dt); if (!this.plan) this.plan = this.day(); if (!(this.glad > 0 && this.halts !== false)) this.plan.next(); else this.v = 0;
    if (!this.still) { const R = hypot(this.x, this.z), keep = this.keep ?? KEEP; if (R < keep && R > 0.01) { this.x *= keep / R; this.z *= keep / R; } const g = e.rare, S = g?.R; for (const [x, z, q] of S ? [...SOLID, [g.x, g.z + 0.35, S]] : SOLID) { const dx = this.x - x, dz = this.z - z, d = hypot(dx, dz), w = q + this.wide * 0.6; if (d < w && d > 0.01 && !this.home) { this.x = x + dx / d * w; this.z = z + dz / d * w; } } }
    if (this.jump || this.vy) { this.vy -= 9 * dt; this.jump = max(0, this.jump + this.vy * dt); if (!this.jump) { this.vy = 0; } } if ((this.blinkAt -= dt) < -0.13) this.blinkAt = 1.5 + this.r() * 4; this.blink = this.blinkAt < 0 ? 1 : 0;
  }
  hop(v = 2.4) { if (!this.jump) { this.vy = v; this.jump = 0.001; } }
  get frame() { return turnY(move(ID, this.x, this.y + this.jump, this.z), this.yaw); }
}

export class Villager extends Actor {
  constructor(kind, x, z, r, o = {}) { super(x, z, r); this.d = person(kind, r, o.wear); Object.assign(this, { act: 'stand', carry: [], job: 'stroll', wide: this.d.kid ? 0.24 : 0.3, tall: this.d.tall, span: this.d.tall * 0.42 }, o); this.pose = { ...REST, L: [...REST.L], R: [...REST.R], lag: [0, 0] }; this.step = r() * 6; if (this.color) Object.assign(this.d, this.color); }
  *day() { yield* JOBS[this.job].call(this); }
  tick(e, dt) {
    super.tick(e, dt); const moving = this.v > 0.08, run = this.v > 1.7, stride = run ? 0.19 : 0.105; this.step = (this.step + this.v * dt / (stride * this.d.tall) * 0.82) % TAU;
    const name = this.glad > 0 ? 'glad' : moving ? run ? 'run' : this.moving || 'walk' : this.act, want = { ...REST, ...(P[name] || P.stand)(moving ? this.step : this.s) }; if (moving) { want.step = this.step; if (e.look.air.dust) Object.assign(want, { lean: 0.22, L: [0.03, 0.82, 0.2] }); } if (this.spinning) want.flare = max(want.flare, 0.75); if (this.tune) this.tune(want, e);
    const k = 1 - Math.exp(-(this.quick || 11) * dt), p = this.pose; for (const [n, v] of Object.entries(want)) if (Array.isArray(v)) v.forEach((q, i) => { p[n][i] += (q - p[n][i]) * k; }); else if (n === 'step') p.step = v; else p[n] += (v - p[n]) * k; p.blink = max(this.blink, want.blink);
    const q = e.pointer; if (q && q.age < 3 && !p.stoop) { const a = turn(this.yaw, atan2(q.x - this.x, q.z - this.z)); if (abs(a) < 1.5) p.look += (clamp(a, -0.9, 0.9) - p.look) * k * 0.4; }
  }
  poke(e) { this.glad = 1.5; this.hop(this.d.old ? 1.2 : 2.5); e.cue?.(this.d.kid ? 'giggle' : this.job === 'drummer' ? 'drum' : this.job === 'flutist' ? 'bansuri' : this.d.she ? 'anklet' : 'giggle', e.pan(this)); e.puff(this.x, this.tall * 0.9, this.z, 26, [pick(this.r, e.look.rings), 'marigold', 'yellow'], 2.4); }
  draw(h, e) {
    const L = e.look, m = size(this.frame, this.d.tall); if (this.sway) this.sway(h, e); const f = figure(h, this.seat ? move(m, 0, 0, 0) : m, this.d, this.pose); if (!this.y) dark(h, this.x, this.z, (this.d.kid ? 0.4 : 0.5) * (1 - this.jump * 0.4), 0.55);
    for (const c of this.carry) { const p = CARRY[c]?.(h, f, this.d, c === 'bowl' ? lin(this.powder || L.rings[0]) : this.s, L.dark); if (c === 'plate' && L.dark && p) e.lamp(p[0], p[1] + 0.25, p[2], 1.7, 0.8); } this.hands = f;
    if (this.sparkler) { const p = f.R; h.put('rod', bone(ID, p, [p[0], p[1] + 0.3, p[2] + 0.05], 0.008), lin('stone')); e.lamp(p[0], p[1] + 0.35, p[2] + 0.05, 1.9, 1); for (let i = 0; i < 9; i++) { const a = this.r() * TAU, b = this.r() * PI, q = 0.06 + this.r() * 0.2; h.put('bead', size(move(ID, p[0] + cos(a) * sin(b) * q, p[1] + 0.32 + cos(b) * q, p[2] + 0.05 + sin(a) * sin(b) * q), 0.014), lin('yellow'), lin('yellow'), 0, { glow: 5 }); } }
  }
}

const PORCH = spot(turnY(move(ID, PLACE.house[0], 0, PLACE.house[1]), PLACE.house[2]), [1.25, 0, 2.25]), WELL = PLACE.well;
/** The jobs: each a routine without an end. */
const JOBS = {
  // round the yard, those going one way inside those going the other; the front, where you see them, more than the back
  *stroll() { let w = this.r() < 0.5 ? 1 : -1; while (true) { for (let i = 0; i < 3 + this.r() * 5; i++) { const a = atan2(this.x, this.z); if (abs(a) > 1.75 && this.r() < 0.5) w = a > 0 ? -1 : 1; yield* this.go(...lane(a + w * 0.55, w > 0 ? 5.85 : 6.75), this.pace || 0.85, 0.6, 3); } if (this.r() < 0.5) { const o = this.e.people.find(p => p !== this && p.d && hypot(p.x - this.x, p.z - this.z) < 2.2); this.act = 'talk'; yield* this.stay(2 + this.r() * 3, o ? atan2(o.x - this.x, o.z - this.z) : turn(0, this.yaw) * 0.3); this.act = 'stand'; } if (this.r() < 0.25) w *= -1; } },
  *water() { while (true) { this.carry = this.umb ? ['umbrella'] : []; this.moving = this.umb ? 'umbrella' : 'walk'; yield* this.go(WELL[0] + 1.05, WELL[1] + 0.75, 0.9); this.act = 'draw'; this.drawing = true; yield* this.stay(6, atan2(-1.05, -0.75)); this.drawing = false; this.act = 'stand'; this.e.puff(WELL[0], 0.9, WELL[1], 14, ['aqua', 'sky', 'chalk'], 1.6); if (!this.umb) { this.carry = ['pots']; this.moving = 'pots'; } const long = this.r() < 0.6; if (long) for (const a of this.r() < 0.5 ? [-0.5, 0.15, 0.75, 1.35] : [-0.5, 0.2, 0.7, 0]) yield* this.go(...lane(a, 6.35), 0.8, 0.5); yield* this.go(PORCH[0] + 0.7, PORCH[2] + 0.7, 0.8); this.act = this.umb ? 'stand' : 'wave'; yield* this.stay(1.5); this.act = 'stand'; } },
  // the powder layers: wherever a ring is being laid again they stoop and lay it; else they stand by, or fetch powder
  *layer() { while (true) { const w = this.e.work; if (w) { const a0 = (this.i - 0.5) / 4 * TAU, ro = w.r + 0.42; this.keep = ro - 0.1; this.ready = false; yield* this.go(...out(a0, ro + 0.1), 1.3, 0.35, 9); this.ready = true; this.act = 'lay'; this.carry = ['bowl']; while (this.e.work === w) { this.v = 0; const a = a0 + min(1, w.q) * TAU / 4, [x, z] = out(a, ro); this.x = near(this.x, x, 8, this.dt); this.z = near(this.z, z, 8, this.dt); this.yaw += turn(this.yaw, a + PI + 0.35) * (1 - Math.exp(-8 * this.dt)); this.powder = this.e.look.rings[(Math.floor(this.s * 0.8) + this.i) % 6]; if (w.on && this.hands && this.r() < this.dt * 26) this.e.sprinkle(this.hands.R, this.powder, a); yield; } this.act = 'stand'; this.keep = KEEP; this.glad = 0.9; this.halts = false; yield* this.stay(1.2); }
    this.carry = ['bowl']; const a = (this.i - 0.5) / 4 * TAU + (this.r() - 0.5) * 0.7; yield* this.go(...out(a, 5.9 + this.r() * 0.4), 0.8, 0.4, 8); for (let q = 0; q < 6 + this.r() * 6 && !this.e.work; q += this.dt) { this.v = 0; this.act = this.r() < 0.004 ? 'talk' : this.act; yield* this.stay(0.2, turn(0, a + PI) * 0.35); } } },
  // chase: one runs, the other after, and now and then they change about
  *chase() { let w = 1; while (true) { const o = this.mate, a = atan2(this.x, this.z); if (this.lead) { if (o && hypot(o.x - this.x, o.z - this.z) < 0.75) { this.lead = false; o.lead = true; this.act = 'glad'; yield* this.stay(1); this.act = 'stand'; continue; } if (this.r() < this.dt * 0.25) w *= -1; yield* this.go(...lane(a + w * 0.45, 6.1 + sin(this.s) * 0.35), 2.15, 0.7, 1.2); } else if (o) { const b = atan2(o.x, o.z), d = turn(a, b); yield* this.go(...(abs(d) > 0.5 ? out(a + Math.sign(d) * 0.45, 6.1) : [o.x, o.z]), 2.35, 0.4, 0.5); } else yield* this.stay(1); yield; } },
  *tyre() { const w = this.way || 1; let a = atan2(this.x, this.z); while (true) { a = atan2(this.x, this.z) + w * 0.4; yield* this.go(...lane(a, 6.6), 1.85, 0.8, 1.5); } },
  *splash() { const [x, z] = [this.x, this.z]; while (true) { yield* this.go(x + (this.r() - 0.5) * 1.6, z + (this.r() - 0.5) * 0.9, 1.5, 0.3, 2); for (let i = 0; i < 3; i++) { this.act = 'glad'; this.hop(2.6); yield* this.stay(0.6); this.e.splash(this.x, this.z); yield* this.stay(0.2); } this.act = 'stand'; yield* this.stay(0.5); } },
  *still() { this.still = true; while (true) yield* this.stay(9, this.face); },
  *drummer() { this.still = true; this.act = 'drum'; while (true) yield* this.stay(9, this.face); }, *flutist() { this.still = true; this.act = 'flute'; while (true) yield* this.stay(9, this.face); },
  // the round dance: eight beats round, and on the last two everyone turns
  *dance() {
    this.still = true; this.quick = 15; while (true) { this.v = 0; const T = this.e.t * this.e.tempo, b = T % 8, n = Math.floor(T / 8), a = this.i / this.n * TAU + T * 0.062, spin = b > 6 ? ease((b - 6) / 2) * TAU : 0, inn = (n % 3 === 1 ? 0.3 : 0.14) * sin(T * PI / 2); this.spinning = b > 6.1 && b < 7.9; const q = 5.95 + inn; this.x = sin(a) * q; this.z = cos(a) * q; const on = a + PI / 2; this.yaw = on + turn(on, 0) * 0.55 + sin(T * PI / 4) * 0.4 + spin; if (this.beat !== Math.floor(T)) { this.beat = Math.floor(T); this.hop(b > 6 ? 0.9 : 0.75); } this.act = 'dancing'; yield; }
  },
  // Holi: a pinch of colour, a run, a throw
  *throw() { while (true) { const a = this.i / this.n * TAU + sin(this.s * 0.2) * 0.4; yield* this.go(...out(a, 5.9 + this.r() * 1.1), 1.5, 0.4, 2.5); const o = pick(this.r, this.e.people.filter(p => p.d && p !== this)); this.act = 'throw'; this.s = 0; const f = o ? atan2(o.x - this.x, o.z - this.z) : 0; yield* this.stay(0.8, f); const col = pick(this.r, ['pink', 'yellow', 'sky', 'green', 'violet', 'orange']); this.e.puff(this.x + sin(f) * 0.6, this.tall * 0.95, this.z + cos(f) * 0.6, 46, [col], 1.8, [sin(f) * 3.4, cos(f) * 3.4], 1.5); this.e.stain(this.x + sin(f) * 1.7, this.z + cos(f) * 1.7, col); if (o && this.r() < 0.6) { o.d.top = lin(col); if (this.r() < 0.4) o.d.a = lin(col); } yield* this.stay(1.2, f); this.act = 'glad'; yield* this.stay(0.6 + this.r()); this.act = 'stand'; } },
  // lighting the lamps along the kerb
  *lamps() { let a = this.i * 1.6 - 0.8; this.moving = 'plate'; while (true) { a += 0.42; yield* this.go(...lane(a, 6.9), 0.7, 0.35, 6); this.act = 'offer'; yield* this.stay(1.8, a); this.act = 'plateStand'; } },
  *lead() { this.moving = 'staff'; let a = atan2(this.x, this.z), w = -1; while (true) { a += w * 0.45; if (abs(a) > 1.9) w *= -1; yield* this.go(...lane(a, 6.35), 0.55, 0.6, 9); if (this.r() < 0.18) yield* this.stay(2.5); } },
};
P.plateStand = () => ({ L: [0.09, 0.6, 0.24], R: [-0.09, 0.6, 0.24] });
P.dancing = () => ({});
/** The dance's own moves, by the beat. */
function steps(e, sticks) { return w => { const T = e.t * e.tempo, b = T % 8, q = beat(T * PI), up = b > 6; w.stride = 0.09; w.step = T * PI; w.flare = up ? 0.85 : 0.22; w.mood = 0.85; w.bob = q * 0.02; w.lag = [0, up ? 0 : -0.12]; if (sticks) { const hi = Math.floor(T) % 2; w.L = [0.05 + q * 0.13, hi ? 0.92 : 0.62, 0.2]; w.R = [-0.05 - q * 0.13, hi ? 0.92 : 0.62, 0.2]; } else if (up) { w.L = [0.26, 0.92, 0.02]; w.R = [-0.26, 0.92, 0.02]; } else { const hi = Math.floor(T / 2) % 2, x = 0.02 + q * 0.19; w.L = [x, hi ? 0.98 : 0.6, 0.18 - q * 0.05]; w.R = [-x, hi ? 0.98 : 0.6, 0.18 - q * 0.05]; w.lean = hi ? -0.06 : 0.16; } w.side = sin(T * PI) * 0.07; }; }

/* ---------- animals, and small things that move ---------- */

export class Beast extends Actor {
  constructor(kind, x, z, r, o = {}) { super(x, z, r); Object.assign(this, { kind, o: {}, step: 0, wag: r() * 6, span: { cow: 0.95, goat: 0.42, hen: 0.26, cock: 0.3, peacock: 0.6, dog: 0.35 }[kind], tall: { cow: 1.5, goat: 0.8, hen: 0.4, cock: 0.5, peacock: 1, dog: 0.5 }[kind], wide: { cow: 0.7, goat: 0.3, hen: 0.16, cock: 0.18, peacock: 0.4, dog: 0.25 }[kind], fan: 0, peck: 0, head: 0 }, o); }
  *day() {
    const r = this.r; if (this.kind === 'cow') { if (this.lead) while (true) { const l = this.lead, d = hypot(l.x - this.x, l.z - this.z); if (d > 1.75) yield* this.go(l.x, l.z, 0.62, 1.6, 0.6); else yield* this.stay(0.3); } this.still = true; while (true) { this.down = r() < 0.6 ? 1 : 0; yield* this.stay(3 + r() * 4); } }
    if (this.kind === 'dog') { this.still = !!this.o.nap; while (true) yield* (this.o.nap ? this.stay(9) : this.go(...out(r() * 4 - 2, 6.5), 1.2)); }
    if (this.kind === 'peacock') while (true) { yield* this.go(...out(this.home0 + (r() - 0.5) * 0.8, 6.5 + r() * 0.8), 0.45, 0.3, 7); if (r() < (this.e.look.wet || this.e.look.season === 'monsoon' ? 0.9 : 0.45)) { this.open = 1; yield* this.stay(6 + r() * 4, atan2(-this.x * 0.1, 5)); this.open = 0; } else { this.down = 1; yield* this.stay(2); this.down = 0; } }
    if (this.kind === 'goat') while (true) { const [x, z] = this.after ? [this.after.x, this.after.z] : out(this.home0 + (r() - 0.5) * 1.4, 6.3 + r()); yield* this.go(x, z, this.after ? 1.5 : 0.7, 0.9, 2.5); this.down = r() < 0.5 ? 1 : 0; yield* this.stay(0.6 + r() * 2); this.down = 0; }
    while (true) { yield* this.go(...out(this.home0 + (r() - 0.5) * 0.5, 6.4 + r() * 1.1), 0.75, 0.15, 2.5); for (let i = 0; i < 1 + r() * 4; i++) { this.down = 1; yield* this.stay(0.2); this.down = 0; yield* this.stay(0.25); } yield* this.stay(r()); }
  }
  tick(e, dt) { super.tick(e, dt); this.wag += dt * 2.4; const small = this.kind === 'hen' || this.kind === 'cock'; this.stride = near(this.stride || 0, this.v > 0.05 ? { cow: 0.14, goat: 0.09, dog: 0.07, peacock: 0.07 }[this.kind] || 0.04 : 0, 8, dt); this.step += this.v * dt / ({ cow: 0.2, goat: 0.13, dog: 0.1, peacock: 0.1 }[this.kind] || 0.055); this.peck = near(this.peck, this.down ? 1 : 0, small ? 22 : 4, dt); this.fan = near(this.fan, this.open || this.glad > 0 ? 1 : 0, 2.6, dt); }
  poke(e) { this.glad = this.kind === 'peacock' ? 5 : 1.1; this.hop({ cow: 1, goat: 3, hen: 2.6, cock: 2.6, peacock: 1, dog: 2 }[this.kind]); e.cue?.({ cow: 'moo', goat: 'baa', hen: 'cluck', cock: 'rooster', peacock: 'peacock', dog: 'yip' }[this.kind], e.pan(this)); if (this.kind === 'hen') e.puff(this.x, 0.3, this.z, 12, ['chalk', 'cream'], 1.6); }
  draw(h, e) {
    const m = this.frame, o = { ...this.o, step: this.step, stride: this.stride, wag: this.wag, blink: this.blink, t: this.s }; dark(h, this.x, this.z, this.span * (this.kind === 'cow' ? 1 : 1.1), 0.5); if (this.kind === 'cow') cow(h, m, { ...o, head: this.peck * 0.75, turn: sin(this.s * 0.4) * 0.3 }); else if (this.kind === 'goat') goat(h, m, { ...o, head: -this.peck * 1.1 }); else if (this.kind === 'peacock') peacock(h, m, { ...o, fan: this.fan, peck: this.peck * (1 - this.fan) }); else if (this.kind === 'dog') dog(h, m, o); else hen(h, m, { ...o, cock: this.kind === 'cock', peck: this.peck, flap: this.glad > 0 || this.jump > 0 ? abs(sin(this.s * 24)) : 0 });
  }
}
/** The fire in the cold: logs and flames. */
class Fire extends Actor { constructor(x, z, r) { super(x, z, r); this.still = true; this.span = 0.5; this.wide = 0.7; } poke(e) { e.puff(this.x, 0.6, this.z, 40, ['marigold', 'yellow', 'orange'], 4, [0, 0], 1, 4); e.cue?.('gust', e.pan(this)); } draw(h, e) { const m = move(ID, this.x, 0, this.z), t = this.s; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; h.put('limb', bone(m, [cos(a) * 0.5, 0.05, sin(a) * 0.5], [-cos(a) * 0.12, 0.24, -sin(a) * 0.12], 0.07), lin('#4a2716'), lin('brown'), K.wood); } for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.05 + i % 3 * 0.08, f = 0.42 + 0.32 * abs(sin(t * (5 + i % 4) + i * 1.9)); h.put('flame', size(move(m, cos(a) * q, 0.1, sin(a) * q), 0.1, f, 0.1), lin('chalk'), lin('chalk'), K.flame, { glow: 1.1, sway: 0.03, seed: i / 9 }); } e.lamp(this.x, 0.8, this.z, 3.2 + sin(t * 13) * 0.12 + sin(t * 7.3) * 0.12, 1.5); if (this.r() < 0.12) e.ember(this.x, 0.7, this.z); dark(h, this.x, this.z, 0.8, 0.5); } }

/* ---------- who comes out ---------- */

/** The company for a look. r is the day's chance. */
export function cast(look, r) {
  const who = [], add = a => (who.push(a), a), man = (k, a, q, o) => add(new Villager(k, ...out(a, q), r, o)), at = (k, x, z, o) => add(new Villager(k, x, z, r, o)), beast = (k, x, z, o) => add(new Beast(k, x, z, r, o)), F = look.festival, wet = look.wet, cold = look.cold, dust = look.air.dust, party = !wet && !dust && !look.air.snow && (look.dark || F === 'navaratri' || F === 'onam');
  const wrap = cold ? ['shawl'] : [], T = PLACE.tree, por = spot(turnY(move(ID, PLACE.house[0], 0, PLACE.house[1]), PLACE.house[2]), [1.3, 0.42, 1.75]);
  // always: a grandmother on the verandah, the old men under the tree
  const gran = at('granny', por[0], por[2], { y: 0.42, home: 1, job: 'still', act: 'grind', face: 0.75, wear: 1, carry: wrap }); gran.sway = h => { h.put('cyl', size(move(ID, gran.x + 0.35, 0.42, gran.z + 0.33), 0.2, 0.09, 0.2), lin('stone'), lin('#6b5f5a')); };
  const old = [at('grandpa', T[0] - 0.95, T[1] + 1.0, { y: 0.48, home: 1, job: 'still', act: 'sitTalk', face: 0.3, wear: 2, carry: wrap }), at('man', T[0] + 0.35, T[1] + 1.25, { y: 0.48, home: 1, job: 'still', act: 'sitTalk', face: -0.5, wear: 5, carry: wrap })]; old[1].s += 3;
  if (F === 'holi' && !wet) { const n = 11; for (let i = 0; i < n; i++) man(pick(r, ['woman', 'man', 'girl', 'boy', 'woman']), i / n * TAU, 6.1, { job: 'throw', i, n }); }
  else if (party) {
    const sticks = F === 'navaratri', n = F === 'navaratri' ? 16 : F === 'diwali' ? 10 : cold ? 9 : 12; for (let i = 0; i < n; i++) { const p = man(F === 'onam' || i % 3 ? 'woman' : 'man', i / n * TAU, 6.1, { job: 'dance', i, n, wear: i * 3 + 1, carry: sticks ? ['sticks'] : [] }); if (F === 'onam') { p.d.a = lin('cream'); p.d.b = lin('marigold'); p.d.top = lin(['red', 'green', 'violet'][i % 3]); } p.sticks = sticks; }
    at('man', -5.2, 5.7, { job: 'drummer', carry: ['drum'], face: 0.75, wear: 1 }); at('man', 5.6, 5.3, { job: 'flutist', carry: ['flute'], face: -0.7, wear: 3 });
    if (F === 'diwali') { for (const [k, a] of [['girl', -0.95], ['boy', 0.98], ['girl', 1.35], ['boy', -2.1]]) man(k, a, 7.0, { job: 'still', act: 'wave', face: a * 0.2, sparkler: true }); for (let i = 0; i < 2; i++) man('woman', i * 1.9 - 1, 6.9, { job: 'lamps', i, carry: ['plate'], act: 'plateStand' }); }
    else if (look.dark) { man('woman', 1.8, 6.9, { job: 'lamps', i: 1, carry: ['plate'], act: 'plateStand' }); man('girl', -1.75, 7.0, { job: 'still', act: 'clap', face: 0.9 }); man('boy', -1.62, 7.15, { job: 'still', act: 'clap', face: 0.9 }); man('girl', 1.5, 6.95, { job: 'still', act: 'clap', face: -0.9 }); }
  } else if (wet) {
    for (const [k, a, n] of [['woman', 0.35, 3], ['man', -1.0, 4], ['woman', 1.3, 7], ['girl', 2.6, 0], ['man', -2.4, 2], ['woman', -0.25, 5]]) man(k, a, 6.4, { carry: ['umbrella'], moving: 'umbrella', act: 'umbrella', wear: n, pace: 0.95 }); man('boy', 0.75, 6.2, { job: 'splash' }); man('girl', 0.95, 6.7, { job: 'splash', wear: 4 }); man('boy', -0.62, 6.3, { job: 'splash', wear: 2 });
  } else {
    if (!look.air.snow && !dust) for (let i = 0; i < 4; i++) man(['woman', 'girl', 'woman', 'woman'][i], (i - 0.5) / 4 * TAU, 5.95, { job: 'layer', i, carry: ['bowl'], wear: [0, 2, 4, 7][i] });
    man('woman', -1.0, 6.3, { job: 'water', wear: 6, carry: wrap }); const kid = man('boy', 0.4, 6.4, { job: 'chase', lead: true, wear: 5 }), kid2 = man('girl', 0.0, 6.3, { job: 'chase', wear: 8 }); kid.mate = kid2; kid2.mate = kid; man('boy', 2.4, 6.5, { job: 'tyre', wear: 3 }).sway = function (h) { const x = this.x + sin(this.yaw) * 0.75, z = this.z + cos(this.yaw) * 0.75, w = turnX(turnY(move(ID, x, 0.34, z), this.yaw + PI / 2), PI / 2); h.put('tyre', size(turnY(w, this.s * 5.5), 0.31), lin('#2a1c1a'), lin('red'), K.stripes, { q: [0, 0, 4, 0] }); dark(h, x, z, 0.22, 0.4); };
    man('woman', 1.0, 6.8, { carry: ['basket', ...wrap], moving: 'pots', act: 'pots', wear: 1, pace: 0.7 }); man('man', -2.3, 6.7, { wear: 6, carry: wrap, pace: 0.8 }); man('woman', 2.0, 6.9, { wear: 9, carry: wrap }); if (!cold) { const f = man('man', 0.9, 6.9, { job: 'lead', carry: ['staff'], wear: 1 }); beast('cow', f.x + 1.4, f.z - 0.6, { lead: f, o: { coat: '#a8683a', patch: '#efe6d8', dress: F === 'pongal' ? 1 : 0 } }); }
  }
  // the fire, and those round it
  if (cold && !wet && !party) { const [x, z] = PLACE.fire; add(new Fire(x, z, r)); for (const [k, a] of [['man', 2.4], ['woman', -2.3], ['boy', -1.2]]) at(k, x + sin(a) * 1.05, z + cos(a) * 1.05, { job: 'still', act: 'warm', face: a + PI, carry: ['shawl'] }); }
  // someone on the swing
  if (!wet && !dust) { const s = at('girl', ...PLACE.swing, { job: 'still', act: 'swing', y: 0.42, face: -0.5, wear: 9, home: 1 }), top = [PLACE.swing[0], 3.5, PLACE.swing[1]]; s.sway = function (h) { const a = sin(this.s * 1.9) * 0.5, L = 2.85, dx = sin(this.face) * sin(a) * L, dz = cos(this.face) * sin(a) * L; this.x = top[0] + dx; this.z = top[2] + dz; this.y = top[1] - cos(a) * L - 0.24; const c = cos(this.face) * 0.26, d = -sin(this.face) * 0.26; for (const q of [-1, 1]) h.put('rod', bone(ID, [top[0] + q * c, top[1], top[2] + q * d], [this.x + q * c, this.y + 0.2, this.z + q * d], 0.014), lin('straw'), lin('straw')); h.put('box', size(turnY(move(ID, this.x, this.y + 0.17, this.z), this.face), 0.62, 0.05, 0.26), lin('red'), lin('yellow'), K.stripes, { q: [0, 0, 6, 0] }); dark(h, this.x, this.z, 0.4, 0.3); }; }
  // the animals
  beast('cow', ...PLACE.cow, { yaw: -0.7, o: { dress: F === 'pongal' || look.season === 'hot' || !!F ? 1 : 0, cols: look.rings } }); if (F === 'pongal') beast('cow', -7.0, 5.3, { yaw: 0.8, still: true, o: { dress: 1, cols: ['yellow', 'pink', 'green'] } });
  beast('dog', 4.6, 5.55, { yaw: -0.8, still: true, o: { nap: 1 } }); if (!look.dark) { for (let i = 0; i < 4; i++) beast('hen', ...out(-0.95 + i * 0.1, 6.9), { home0: -0.95, o: { coat: ['#efe6d8', '#c98a4b', '#efe6d8', '#5a3a2a'][i] } }); if (!wet) beast('cock', ...out(-1.25, 6.8), { home0: -1.2 }); if (!look.air.snow) beast('goat', ...out(-0.35, 6.4), { home0: -0.3, after: who.find(p => p.job === 'chase') }); }
  if (!look.night && !look.air.snow && !dust && look.season !== 'winter') beast('peacock', ...out(wet ? 0.12 : 1.9, 6.8), { home0: wet ? 0.12 : 1.9 });
  return who;
}
/** Give the dancers their steps; the engine calls this once they are placed. */
export function rehearse(e) { for (const p of e.people) if (p.job === 'dance') p.tune = steps(e, p.sticks); }
