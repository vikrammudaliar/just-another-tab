// Who is about, and what they do. cast() picks the company for the hour, the season, the weather and the festival; each
// of them is an Actor that moves, draws itself and answers a click.

import { cart, cow, goat, peacock, rooster } from './animals.js';
import { person, POSES, pot, wear } from './people.js';
import { PI, TAU, abs, clamp, cos, disc, ease, flame, hypot, lamp, lay, lerp, line, marigold, max, min, near, oval, sin } from './pen.js';

const CLOTH = ['pink', 'orange', 'green', 'teal', 'violet', 'red', 'yellow', 'blue', 'marigold', 'rose'];
const SIZE = { woman: 23, man: 24, granny: 21, grandpa: 22, girl: 15.5, boy: 16 };

/** Someone or something that moves. go: 'stay', 'lane' (from one side to the other) or 'ring' (round the dance). */
export class Actor {
  constructor(o) { Object.assign(this, { x: 0, y: 84, dir: 1, v: 0, phase: 0, step: 0, go: 'stay', glad: 0, wait: 0, trail: 0, look: null, id: 0 }, o); this.home = this.x; }
  get reach() { return this.h * (this.wide || 0.36); }
  hit(x, y) { return abs(x - this.x) < this.reach && y < this.y + 2 && y > this.y - this.h * (this.tall || 1.08) - (this.up || 0); }
  move(e, dt) {
    this.glad = max(0, this.glad - dt); const pace = e.hurry * (this.glad ? 0 : 1);
    if (this.go === 'lane') {
      if (this.wait > 0) { this.wait -= dt; return; } const v = this.v * pace; this.x += this.dir * v * dt; this.step = near(this.step, v ? 1 : 0, 6, dt); this.phase += v * dt / (this.h * 0.01 * (this.stride || 13)); this.trail = near(this.trail, v ? 0.8 : 0, 3, dt);
      const off = (this.long || 14); if (this.dir > 0 ? this.x > e.S.w + off : this.x < -off) { if (this.once) this.gone = true; else { this.dir *= -1; this.wait = 3 + e.r() * 9; this.redress?.(e); } }
    } else if (this.go === 'ring') { const w = this.ring; this.a += dt * w.v * pace * (1 + e.quick); this.phase += dt * 4.2 * (1 + e.quick * 0.7); this.x = w.x + cos(this.a) * w.rx; this.y = w.y + sin(this.a) * w.ry; this.dir = sin(this.a) * w.v > 0 ? -1 : 1; this.trail = 0.4; }
    else if (this.roam) { this.wait -= dt; if (this.wait < 0) { if (this.to === undefined) { this.to = this.home + (e.r() - 0.5) * this.roam * 2; this.dir = this.to > this.x ? 1 : -1; } else if (abs(this.to - this.x) < 0.4) { this.to = undefined; this.wait = 4 + e.r() * 8; } }
      const on = this.to !== undefined && this.wait < 0; if (on) this.x += this.dir * this.v * dt; this.step = near(this.step, on ? 1 : 0, 6, dt); this.phase += (on ? this.v : 0) * dt / (this.h * 0.01 * (this.stride || 13)); }
    this.act?.(e, dt);
  }
}

/** A villager with a job; job may be a function of the scene. */
class Villager extends Actor {
  constructor(o) { super({ h: SIZE[o.m.kind] * (o.big || 1), ...o }); }
  poke(e) { this.glad = 1.9; e.cue?.(this.m.kind === 'girl' || this.m.kind === 'boy' ? 'giggle' : 'anklet', this.x / e.S.w); e.puff(this.x, this.y - this.h * 0.95, 12, [this.m.a, this.m.b, this.m.c]); }
  draw(g, e) {
    const t = e.t + this.id * 1.7, sits = POSES[this.job](t, this.phase).sit, glad = this.glad > 0; let q = POSES[glad ? (sits ? 'talk' : 'joy') : this.job](t, this.phase); if (glad && sits) q = { ...q, b: [17, -22 + sin(t * 9) * 4], sit: sits }; if (this.step < 1 && q.step) q = { ...q, step: this.step };
    const near_ = e.pointer && e.pointer.age < 4 && hypot(e.pointer.x - this.x, e.pointer.y - this.y + this.h * 0.8) < 46; this.eye = lerp(this.eye ?? 0.6, near_ ? clamp((e.pointer.x - this.x) * this.dir / 14, -1, 1) : q.face ?? this.gaze ?? 0.6, 0.12);
    const hold = person(g, this.x, this.y + (this.dy || 0), this.h, this.m, q, { dir: this.dir, phase: this.phase, look: this.eye, t, head: glad && this.head === 'pot' ? null : this.head, cold: e.look.cold || e.look.air.dust, trail: this.trail + (e.look.air.dust ? 1.4 : 0) });
    if (glad && this.head === 'pot') pot(g, this.x, this.y - this.h * 1.12 - abs(sin(t * 7)) * 4, this.h * 0.0105);
    this.hold = hold; this.more?.(g, e, hold, t);
  }
}

/** An animal: what draws it and how it answers. */
class Beast extends Actor {
  constructor(o) { super({ wide: 0.6, stride: 15, ...o }); this.down = 0; this.fan = 0; }
  poke(e) { this.glad = 2.2; e.cue?.(this.says, this.x / e.S.w); if (this.kind === 'cow') { this.down = 0; e.cue?.('cowbells', this.x / e.S.w); } if (this.kind === 'peacock') this.show = 7; if (this.kind === 'goat' || this.kind === 'hen' || this.kind === 'rooster') this.jump = 1; e.puff(this.x + this.dir * this.h * 0.5, this.y - this.h, 8, ['pink', 'yellow', 'chalk']); }
  act(e, dt) {
    const t = e.t + this.id * 3, still = this.step < 0.2, graze = still && !this.glad && !e.look.night && sin(t * 0.35) > 0.1; this.down = near(this.down, graze ? 0.86 + sin(t * 2.4) * 0.08 : 0, 2.4, dt);
    this.show = max(0, (this.show || 0) - dt); if (this.kind === 'peacock') { if (!this.show && e.r() < dt * (e.look.wet ? 0.3 : 0.05)) this.show = 9; this.fan = near(this.fan, this.show ? 1 : 0, 2.2, dt); if (this.show) this.to = undefined; } this.jump = max(0, (this.jump || 0) - dt * 1.8);
  }
  draw(g, e) {
    const o = { ...this.o, dir: this.dir, phase: this.phase, step: this.step, t: e.t, id: this.id, down: this.down, shut: e.look.night && !this.glad && this.go === 'stay' ? 1 : 0 }, y = this.y - sin((this.jump || 0) * PI) * this.h * 0.5;
    if (this.kind === 'cow') { cow(g, this.x, y, this.h, o); if (this.cart) { const d = -this.dir, x = this.x + d * this.h * 1.52; cart(g, x, this.y + 0.6, this.h * 1.06, this.dir, this.dir * this.x / 5.4); person(g, x + this.dir * 6, this.y - this.h * 0.52, 19, this.cart, POSES.drive(e.t), { dir: this.dir, t: e.t, cold: e.look.cold }); } }
    else if (this.kind === 'goat') goat(g, this.x, y, this.h, o); else if (this.kind === 'peacock') peacock(g, this.x, y, this.h, { ...o, fan: ease(this.fan), peck: this.down * 0.8, white: this.white }); else rooster(g, this.x, y, this.h, { ...o, hen: this.kind === 'hen', peck: this.down * abs(sin(e.t * 5 + this.id)), crow: this.glad ? 1 : 0 });
  }
}

/** A thing that stands about: how it is drawn, and what a click does. */
class Thing extends Actor { constructor(o) { super({ h: 10, ...o }); } poke(e) { this.glad = 2; this.on?.(e); } draw(g, e) { this.paint(g, e, this); } }

const brass = (S, tall) => new Thing({ x: S.dance[0], y: S.dance[1] + 0.2, h: tall, wide: 0.22, light: [0, -tall, 26], on: e => { e.quick = 1; e.cue?.('drum', 0.5); }, paint: (g, e, o) => {   // the tall lamp the dance goes round
  const x = o.x, y = o.y, h = o.h; lay(g, 'brass', 0.34, () => { g.moveTo(x - 4, y); g.quadraticCurveTo(x - 1, y - 1.6, x - 0.8, y - 3.4); g.lineTo(x - 0.8, y - h); g.lineTo(x + 0.8, y - h); g.lineTo(x + 0.8, y - 3.4); g.quadraticCurveTo(x + 1, y - 1.6, x + 4, y); g.closePath(); }); for (const [q, w] of [[0.3, 1.7], [0.56, 1.5], [0.8, 1.3]]) oval(g, 'marigold', x, y - h * q, w, 0.8, 0, 0.3); oval(g, 'brass', x, y - h, 4.4, 1.1, 0, 0.34); for (const k of [-3.4, -1.2, 1.2, 3.4]) flame(g, x + k, y - h - 0.5, 2 * (1 + (e.look.dark ? 0.2 : 0)), e.t, k); marigold(g, x, y - h * 0.44, 1.1);
} });

const fire = S => new Thing({ x: S.fire, y: 85, h: 9, wide: 0.6, light: [0, -4, 44], on: e => { e.cue?.('pour', 0.6); e.puff(S.fire, 78, 26, ['yellow', 'orange', 'red'], -9); }, paint: (g, e, o) => { for (const k of [-1, 1]) lay(g, 'brown', 0.34, () => { g.moveTo(o.x - 5 * k, 85); g.lineTo(o.x - 4 * k, 83.4); g.lineTo(o.x + 4.4 * k, 85); g.lineTo(o.x + 3.6 * k, 86.2); g.closePath(); }); for (const [d, s] of [[-2.2, 5], [2.2, 5.4], [0, 8]]) flame(g, o.x + d, 84.4, s * (o.glad ? 1.35 : 1), e.t, d); if (e.r() < 0.12) e.puff(o.x, 77, 1, ['orange', 'yellow'], -7); } });

/** The company. @returns {Actor[]} */
export function cast(S, look, r) {
  const out = [], { time, season, festival: F } = look, put = a => (a.id = out.length, out.push(a), a), kid = () => (r() < 0.5 ? 'girl' : 'boy'), adult = () => (r() < 0.62 ? 'woman' : 'man');
  const dressed = k => { const m = wear(r, k, CLOTH); if (F === 'onam') Object.assign(m, { a: 'cream', b: r() < 0.5 ? 'green' : 'red', c: 'brass', print: 2 }); if (F === 'holi') Object.assign(m, { a: 'chalk', splat: Array.from({ length: 4 }, () => [r() * 2 - 1, r() * 2 - 1, CLOTH[Math.floor(r() * CLOTH.length)]]), powder: CLOTH[Math.floor(r() * CLOTH.length)] }); return m; };
  const who = (kind, job, x, y, o = {}) => put(new Villager({ m: dressed(kind), job, x, y, ...o })), beast = (kind, says, x, y, h, o = {}) => put(new Beast({ kind, says, x, y, h, v: 2.4, ...o }));
  const { mid } = S, day = time === 'day', dawn = time === 'dawn', dusk = time === 'dusk', night = time === 'night', out_ = !look.wet, dance = (dusk || night || F === 'onam' || F === 'navaratri') && F !== 'holi' && F !== 'pongal';

  // on the verandah, and round the tree
  const porch = S.house + 11; if (look.wet || night) { who('granny', 'talk', porch - 4, 75.6, { big: 0.86 }); who(kid(), 'sit', porch + 5.4, 75.7, { dir: -1, big: 0.9 }); } else who(dawn ? 'woman' : 'granny', dawn || r() < 0.5 ? 'grind' : 'talk', porch - 2, 75.6, { big: 0.86 });
  if (out_ && !night) { who('grandpa', 'talk', S.tree - 6, 78.6, { big: 0.84 }); who(r() < 0.5 ? 'man' : 'grandpa', 'talk', S.tree + 5.4, 78.6, { dir: -1, big: 0.84 }); }
  // the swing under the bough
  if (out_ && !look.night) { const w = who(kid(), 'swing', S.swing, 78, { dir: -1 }); w.act = function (e, dt) { this.push = max(0.24, (this.push || 0.3) - dt * 0.02); if (this.glad) this.push = 0.62; this.q = (this.q || 0) + dt * 1.9; const a = sin(this.q) * this.push; this.x = S.swing - 3 + sin(a) * 23; this.y = 53 + cos(a) * 23 + 2.5; this.trail = -cos(this.q) * this.push * 3; this.lean = a; }; const draw = w.draw; w.draw = function (g, e) { const x = this.x, y = this.y - this.h * 0.2; for (const k of [-1.5, 1.5]) line(g, 'chalk', 0.34, () => { g.moveTo(S.swing - 3 + k, 53); g.lineTo(x + k, y); }); lay(g, 'red', 0.3, () => g.roundRect(x - 2.6, y - 0.2, 5.2, 1.1, 0.4)); draw.call(this, g, e); }; }

  // the well
  if (out_ && !night && F !== 'holi') { const w = who('woman', 'draw', S.well - 8.6, 84); w.more = (g, e, hold) => { const t = e.t + w.id * 1.7, y = 71 + sin(t * 2 - 0.6) * 4; line(g, 'cream', 0.34, () => { g.moveTo(...hold.hand); g.lineTo(S.well - 1.4, 62.4); g.moveTo(S.well + 1.4, 62.4); g.lineTo(S.well + 1.4, y - 3); }); pot(g, S.well + 1.4, y + 1, 0.2); }; }

  // the field: planting in the rains, reaping when it is gold
  if ((day || dawn) && (out_ || season === 'monsoon') && !F) { const job = { paddy: 'plant', wheat: 'reap', kans: 'plant', mustard: 'reap' }[look.crop]; if (job && !(look.wet && season !== 'monsoon')) for (let i = 0; i < 3; i++) who(i === 1 ? 'man' : 'woman', job, mid - 8 + i * 13, 77.6 + (i % 2) * 0.8, { big: 0.74, dir: i % 2 ? -1 : 1, roam: 3, v: 0.8 }); }

  // the animals
  const milch = dance || F ? {} : beast('cow', 'moo', S.beast + 1, 84.6, 16.5, { dir: -1, o: { cloth: look.rings[0], trim: look.rings[1] } }); milch.tall = 1.4; if ((dawn || day) && !F) { beast('cow', 'moo', S.beast - 12, 86, 9.4, { roam: 5, v: 2, dir: 1, o: { calf: true } }).tall = 1.4; }
  if (!night) { beast('goat', 'baa', S.house + 33, 88.6, 9, { roam: 7, o: r() < 0.5 ? {} : { coat: 'cream', patch: 'rust', bell: 'teal' } }).tall = 1.4; if (!look.cold && !dance && !F) { const p = beast('peacock', 'peacock', mid - 19 + r() * 5, 86.8, 9, { roam: 5, v: 1.8, dir: r() < 0.5 ? -1 : 1, wide: 0.9 }); p.tall = 2; } }
  if (dawn || day) { const k = beast('rooster', 'rooster', S.ridge[0] + 8, 36.3, 6.4, { v: 1.4, roam: 7 }); k.tall = 1.3; for (let i = 0; i < 2; i++) beast('hen', 'cluck', S.house + 9 + i * 8, 87.6 + i, 5.4, { roam: 7, v: 1.8 }).tall = 1.2; }

  // along the lane
  const lane = (i, o) => { const d = r() < 0.5 ? 1 : -1; return { go: 'lane', dir: d, x: d > 0 ? 8 + r() * S.w * 0.4 : S.w - 8 - r() * S.w * 0.4, wait: i * 4, v: 6.4, ...o }; };
  if (look.wet) { for (let i = 0; i < 2; i++) who(adult(), 'brolly', 0, 85.6 + i * 0.8, lane(i)); for (let i = 0; i < 2; i++) who(kid(), 'joy', mid + 6 + i * 13, 85 + i, { dir: i ? -1 : 1 }); }
  else if ((day || dawn) && !F) { who('woman', 'carry', 0, 85.8, { ...lane(0), head: 'pot' }); if (r() < 0.6) { const l = lane(0); who('woman', 'carry', l.x, 85.2, { ...l, head: 'pot' }); } const m = r() < 0.5 && look.crop === 'wheat' ? 'bundle' : 'basket'; who('man', 'carry', 0, 86.4, { ...lane(2), head: m }); }
  if (day && out_ || dusk && !F && out_) { const l = lane(5); beast('cow', 'moo', l.dir > 0 ? -22 : S.w + 22, 87, 17, { ...l, x: l.dir > 0 ? -22 : S.w + 22, v: 5, long: 52, cart: dressed('man'), o: { bull: true, cloth: 'teal', trim: 'marigold' }, tall: 1.4 }); }

  // cold: a fire, and hands held out to it
  if (look.cold && out_ && !F) { put(fire(S)); for (const [k, d] of [['man', -11], ['woman', 11], ['boy', -18]]) who(k, 'warm', S.fire + d, 86, { dir: d < 0 ? 1 : -1, big: 0.94 }); }
  else if (dawn && out_ && !F) { const w = who('woman', 'strew', S.eave - 1, 86.4); w.more = (g, e) => { w.laid = min(1, (w.laid || 0) + e.dt / 26); e.kolam(g, S.eave + 9, 87.2, w.laid); }; }

  // the dance
  const clapping = F === 'onam', dandiya = F === 'navaratri' || F !== 'onam' && r() < 0.3;
  if (dance && (out_ || F) && !(look.cold && !F)) {
    const n = F ? 8 : 7, rg = { x: S.dance[0], y: S.dance[1] + 0.6, rx: min(25, S.w * 0.17), ry: 3.7, v: 0.3 }; for (let i = 0; i < n; i++) { const w = who(i % 3 === 2 && !clapping ? 'man' : 'woman', clapping ? 'clap' : dandiya ? 'dandiya' : 'garba', 0, 0, { go: 'ring', ring: rg, a: i / n * TAU, phase: i * PI, big: 0.86 }); w.poke = e => { w.glad = 1; e.quick = 1; e.cue?.('drum', w.x / S.w); }; }
    put(brass(S, 15)); const d = who('man', 'drum', mid - 38 > S.well + 9 ? mid - 36 : S.well + 11, 86); d.poke = e => { e.quick = 1; d.glad = 0; e.cue?.('drum', d.x / S.w); }; const f = who('man', 'flute', mid + 33, 86, { dir: -1 }); f.poke = e => { e.cue?.('bansuri', f.x / S.w); e.puff(f.x - 5, f.y - 24, 14, ['sky', 'chalk', 'yellow'], -4); };
  } else if (look.wet && (dusk || night)) { who('man', 'drum', S.house + 24, 75.6, { big: 0.86 }); }

  if (F === 'pongal') {   // the new rice boils over its pot
    put(new Thing({ x: mid, y: 85, h: 17, wide: 0.5, light: [0, -3, 34], on: e => { e.boil = 1; e.cue?.('wash', 0.5); }, paint: (g, e, o) => { e.boil = max(0, (e.boil || 0) - e.dt * 0.4); for (const k of [-5, 0, 5]) lay(g, 'rust', 0.34, () => g.roundRect(mid + k - 2.2, 82.4, 4.4, 3, 0.6)); for (const k of [-3, 0, 3]) flame(g, mid + k, 83, 3.4, e.t, k); pot(g, mid, 82, 0.62); for (const k of [-6.2, 0, 6.2]) marigold(g, mid + k, 77 + (k ? 0 : 0.7), 0.95); const s = 1 + sin(e.t * 3) * 0.08 + e.boil * 0.9; for (let i = 0; i < 9; i++) disc(g, 'chalk', mid + (i - 4) * 1.05 * s, 70 - (1 - ((i - 4) / 4) ** 2) * 2.4 * s + sin(e.t * 6 + i * 2) * 0.35, 1.5 * s); if (e.r() < 0.2 + e.boil) e.puff(mid + (e.r() - 0.5) * 8, 69, 1, ['chalk', 'cream'], -8); } }));
    who('woman', 'stir', mid - 11, 86); who('woman', 'clap', mid + 12, 86, { dir: -1 }); for (const [x, d] of [[-21, 1], [21, -1]]) who(kid(), 'joy', mid + x, 86.4, { dir: d }); const d = who('man', 'drum', mid + 31, 86, { dir: -1 }); d.poke = e => e.cue?.('drum', d.x / S.w); out.push(kite(S, 0), kite(S, 1), kite(S, 2));
  } else if (F === 'holi') {   // colour thrown by handfuls
    for (let i = 0; i < 7; i++) { const w = who(i % 3 ? kid() : adult(), i % 3 === 1 ? 'joy' : 'throw', mid - 39 + i * 13 + r() * 3, 85 + (i % 2) * 1.6, { dir: i < 3 ? 1 : i > 3 ? -1 : 1 }); w.act = function (e, dt) { if (this.job !== 'throw') return; const u = ((e.t + this.id * 1.7) * 0.55) % 1; if (u > 0.33 && this.was <= 0.33 && this.hold) { e.puff(this.hold.hand[0] + this.dir * 3, this.hold.hand[1], 34, [this.m.powder], -6, this.dir * 9, 1.5); this.m.powder = CLOTH[Math.floor(e.r() * CLOTH.length)]; e.stain(this.x + this.dir * (9 + e.r() * 12), 86 + e.r() * 9, this.m.powder); } this.was = u; }; }
    if (look.dark) put(fire(S));
  } else if (F === 'diwali' && (dusk || night)) { for (const [x, d] of [[-46, 1], [40, 1], [49, -1]]) { const w = who(kid(), 'sparkle', mid + x, 87, { dir: d }); w.more = (g, e, hold) => { const [x0, y0] = [hold.hand[0] + w.dir * 0.8, hold.hand[1] - 1.6]; for (let i = 0; i < 11; i++) { const a = e.r() * TAU, l = 0.8 + e.r() * 2.4; line(g, i % 3 ? 'yellow' : 'chalk', 0.22, () => { g.moveTo(x0, y0); g.lineTo(x0 + cos(a) * l, y0 + sin(a) * l); }); } w.light = [x0 - w.x, y0 - w.y, 20]; }; } }
  else if (F === 'diwali' && out_) { const w = who('woman', 'strew', mid - 12, 86.4); w.more = (g, e) => { w.laid = min(1, (w.laid || 0) + e.dt / 26); e.kolam(g, mid + 1, 86.6, w.laid); }; who('woman', 'lamp', mid + 16, 86, { dir: -1 }); who(kid(), 'joy', mid + 25, 86.4, { dir: -1 }); }
  if (day && out_ && !F && !look.cold && look.crop !== 'paddy') { const k = who(kid(), 'kite', S.eave + 17, 86); const f = kite(S, 0, k); out.push(f); }
  if (dusk && out_) { const w = who('woman', 'lamp', 0, 86.8, lane(1, { v: 4.4 })); w.light = [4, -14, 24]; w.job = 'lamp'; w.more = (g, e, hold) => { const p = hold.hand; lamp(g, p[0] + w.dir * 1, p[1] - 0.6, 1.8); flame(g, p[0] + w.dir * 1, p[1] - 1, 2, e.t, 3); w.light = [p[0] - w.x, p[1] - w.y - 1, 24]; }; }
  return out;
}

/** A paper kite, its string down to whoever flies it. */
export function kite(S, i, hand = null) {
  const x = [S.mid - 47, S.mid + 44, S.mid - 62][i], y = [19, 13, 9][i], cols = [['pink', 'yellow'], ['orange', 'aqua'], ['lime', 'violet']][i];
  return new Thing({ x, y: y + 5, h: 10, wide: 0.6, id: i, on: e => e.cue?.('gust', x / S.w), act(e, dt) { const w = 1 + e.look.air.wind; this.q = (this.q || i) + dt * w * (this.glad ? 4 : 1); this.x = x + sin(this.q * 0.9) * 5 + sin(this.q * 2.3) * 1.4; this.y = y + 5 + sin(this.q * 1.4) * 2.6; }, paint(g, e, o) { const cx = o.x, cy = o.y - 5, a = 0.5 + sin(o.q * 1.7) * 0.3, H = hand?.hold ? hand.hold.hand : [cx + (i === 1 ? 14 : -10), 78]; line(g, 'chalk', 0.16, () => { g.moveTo(cx, cy); g.quadraticCurveTo(lerp(cx, H[0], 0.6), lerp(cy, H[1], 0.45) + 7, ...H); }); g.save(); g.translate(cx, cy); g.rotate(a); lay(g, cols[0], 0.34, () => { g.moveTo(0, -4.6); g.lineTo(4, 0); g.lineTo(0, 4.6); g.lineTo(-4, 0); g.closePath(); }); lay(g, cols[1], 0, () => { g.moveTo(0, -4.4); g.lineTo(0, 4.4); g.lineTo(-3.8, 0); g.closePath(); }); disc(g, 'red', 0, 0, 0.9); for (let k = 0; k < 6; k++) disc(g, cols[k % 2], sin(o.q * 5 + k) * 0.6, 5.6 + k * 1.3, 0.55); g.restore(); } });
}
export { Villager, Thing, CLOTH };
