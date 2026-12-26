// Life by the water, drawn by hand over the picture: the camp on the left spit (a tent with its lamps, a fire, one person
// toasting something over it, one at the telescope, a dog that cannot settle), whoever comes to drink on the right one,
// and two swans. By day the fire is out, one of them reads and the other fishes.

import { TAU, clamp, ease, mix } from './astro.js';
import { trace, TALL } from './beasts.js';

const { sin, cos, PI, hypot, abs, max, min } = Math;
const css = (c, a = 1) => `rgba(${c.map(v => clamp(v) * 255 | 0).join()},${a})`;
const lerp = (a, b, u) => a.map((v, i) => mix(v, b[i], u));

// how they stand, in their own heights from the feet, facing right: hip, neck, head, two hands, two feet
const POSE = {
  look: [[-0.13, -0.47], [0.05, -0.76], [0.15, -0.835], [0.27, -0.7], [0.24, -0.6], [-0.14, 0], [0.06, 0]],
  point: [[-0.12, -0.5], [-0.11, -0.8], [-0.07, -0.915], [0.24, -1.05], [-0.16, -0.44], [-0.18, 0], [-0.02, 0]],
  gaze: [[-0.12, -0.5], [-0.12, -0.8], [-0.11, -0.92], [0.02, -0.55], [-0.2, -0.46], [-0.18, 0], [-0.02, 0]],
  wave: [[-0.12, -0.5], [-0.12, -0.8], [-0.13, -0.92], [-0.3, -1.08], [0.04, -0.45], [-0.2, 0], [0, 0]],
  fish: [[-0.12, -0.48], [-0.08, -0.79], [-0.03, -0.905], [0.16, -0.6], [0.1, -0.54], [-0.22, 0], [0.04, 0]],
  toast: [[0, -0.2], [0.02, -0.52], [0.06, -0.64], [0.3, -0.36], [0.22, -0.3], [0.27, 0], [0.36, 0]],
  sip: [[0, -0.2], [-0.02, -0.53], [0, -0.65], [0.12, -0.6], [0.18, -0.24], [0.27, 0], [0.36, 0]],
  read: [[0, -0.2], [0, -0.52], [0.05, -0.63], [0.22, -0.37], [0.2, -0.35], [0.25, 0], [0.35, 0]],
  hail: [[0, -0.2], [0, -0.53], [0.01, -0.65], [-0.18, -0.82], [0.2, -0.3], [0.27, 0], [0.36, 0]],
};
// the joint between a hip and a foot, or a shoulder and a hand
function joint(a, b, l, side) { const dx = b[0] - a[0], dy = b[1] - a[1], d = max(0.001, hypot(dx, dy)), h = Math.sqrt(max(0, l * l - d * d / 4)) * side; return [a[0] + dx / 2 - dy / d * h, a[1] + dy / 2 + dx / d * h]; }

export class Camp {
  constructor(e) { this.e = e; this.lamp = 1; this.lampTo = 1; this.stir = 0; this.stroll = 0; this.sparks = []; this.guest = null; this.nextGuest = e.r() < 0.7 ? 0 : 12 + e.r() * 20; this.aim = -0.9; const at = (pose, wait) => ({ from: pose, to: pose, q: 1, wait }); this.seer = at('look', 5); this.toaster = at('toast', 7); this.dog = { x: 0, v: 0, d: 1, wait: 3, sit: 1, hop: 0 }; this.swans = [{ q: 0.36, y: 0.35, d: 1, ph: 1, up: 0 }, { q: 0.41, y: 0.42, d: 1, ph: 3, up: 0 }]; this.fish = 0; }

  /** Work out where everything stands in a new window. */
  settle() {
    const { e } = this, { W, H } = e, half = W / 2 / e.f, S = this.S = min(H * 0.082, W * 0.115), ground = sx => { const az = 2 * Math.atan((sx - W / 2) / e.f / 2), R = 1.26, y = max(0, e.lens.land.height(az, R)) - 0.15, v = [sin(az) * R, y, cos(az) * R], l = hypot(...v), k = 2 / (1 + v[2] / l) / l * e.f; return [W / 2 + v[0] * k, e.hy - v[1] * k, v]; };
    const at = q => ground(W / 2 + half * e.f * q), wide = W > H; this.tent = at(wide ? -0.86 : -0.8); this.fire = at(wide ? -0.655 : -0.5); this.sit = [this.fire[0] - S * 0.68, this.fire[1]]; this.scope = at(wide ? -0.49 : -0.3); this.dogAt = [this.fire[0] + S * 0.75, this.fire[1]]; this.spot = at(0.72); this.edge = W + H * 0.2;
    this.banks = Array.from({ length: 34 }, (_, i) => { const x = W / 2 * (1.36 + i * 0.04), az = 2 * Math.atan((x - W / 2) / e.f / 2); let R = 1.27; while (R > 0.7 && e.lens.land.height(az, R) > 0) R -= 0.01; const v = [sin(az) * R, -0.15, cos(az) * R], l = hypot(...v); return [ground(x)[1], e.hy + 0.3 / (1 + v[2] / l) / l * e.f]; });
    this.scope[0] = max(this.scope[0], this.fire[0] + S * 1.5); this.scope[1] = ground(this.scope[0])[1];
  }
  /** The bank on the right at x: the height of its top, and of the water before it. */
  bank(x) { const u = clamp((x / this.e.W * 2 - 1.36) / 0.04, 0, 32.999), i = u | 0; return [0, 1].map(k => mix(this.banks[i][k], this.banks[i + 1][k], u - i)); }
  /** Where the fire is on the land, for its light. */
  flame() { const v = this.fire[2], l = [v[0], v[1] + 0.15 + 0.035, v[2]]; return [...l, this.burning ? 0.95 : 0]; }
  get burning() { const L = this.e.light; return !L.day && !L.rain; }

  step(dt) {
    const { e } = this, { r } = e, day = e.light.day; this.lamp += (this.lampTo - this.lamp) * min(1, dt * 4); this.stir = max(0, this.stir - dt * 0.5);
    const move = (p, next) => { p.q = min(1, p.q + dt * 1.6); if ((p.wait -= dt) < 0) { const to = next(p.to); if (to !== p.to) { p.from = p.to; p.to = to; p.q = 0; } p.wait = 4 + r() * 7; } }, turn = (p, to, wait) => { p.from = p.to; p.to = to; p.q = 0; p.wait = wait; }; this.turn = turn;
    move(this.seer, was => (day && !e.view ? 'fish' : e.view ? 'look' : was === 'look' ? (r() < 0.55 ? 'point' : 'gaze') : 'look')); if (day !== this.wasDay) { this.wasDay = day; this.seer.wait = this.toaster.wait = 0; } move(this.toaster, was => (day ? 'read' : was === 'toast' ? 'sip' : 'toast'));
    this.stroll += ((day && !e.view ? 1 : 0) - this.stroll) * min(1, dt * 0.9); const target = e.sightAt || null; let a = -0.95; if (target) { const [x, y] = target; a = Math.atan2(y - (this.scope[1] - this.S * 0.8), x - this.scope[0]); if (a > -0.12 && a < PI / 2) a = -0.12; if (a < -PI + 0.12 || a > PI / 2) a = -PI + 0.12; } this.aim += (a - this.aim) * min(1, dt * (target ? 4 : 1.5)); this.aimed = abs(a - this.aim) < 0.03;
    if (this.burning && r() < dt * (3 + this.stir * 60)) this.sparks.push({ x: (r() - 0.5) * 0.2, y: -0.2, vx: (r() - 0.5) * 0.25, vy: -0.5 - r() * 0.7, t: 0, l: 1 + r() * 1.6 }); for (const s of this.sparks) { s.t += dt; s.x += (s.vx + 0.18 * sin(s.t * 5 + s.l * 9)) * dt; s.y += s.vy * dt; } this.sparks = this.sparks.filter(s => s.t < s.l);
    const d = this.dog; d.hop = max(0, d.hop - dt * 1.4); if ((d.wait -= dt) < 0) { if (d.v) { d.v = 0; d.wait = 5 + r() * 9; } else { d.to = (r() - 0.35) * 1.1; d.d = d.to > d.x ? 1 : -1; d.v = 0.45; d.wait = 9; } } if (d.v) { d.x += d.d * d.v * dt; if ((d.to - d.x) * d.d < 0) { d.v = 0; d.wait = 5 + r() * 9; } } d.sit += ((d.v ? 0 : 1) - d.sit) * min(1, dt * 5);
    for (const s of this.swans) { s.up = max(0, s.up - dt * 0.4); s.q += s.d * dt * (0.0035 + s.up * 0.02); if (s.q > 0.66) s.d = -1; if (s.q < 0.34) s.d = 1; if (r() < dt * 0.35) e.ring(...this.swanAt(s), 0.25); }
    if (day && (this.fish -= dt) < 0) { this.fish = 6 + r() * 10; const b = this.bob(); e.ring(b[0], b[1], 0.35); }
    this.visit(dt);
  }
  /** Whoever is by the telescope goes to look. */
  attend() { this.turn?.(this.seer, 'look', 12); }
  swanAt(s) { const { W, H, hy } = this.e; return [W * s.q, hy + H * 0.155 * s.y]; }
  bob() { return [this.scope[0] + this.S * 2.45, this.fire[1] + this.S * 0.7]; }

  // someone comes down to the water, drinks, looks about, and goes home
  visit(dt) {
    const { e } = this, { r } = e; let g = this.guest; if (!g) { if ((this.nextGuest -= dt) < 0 && !e.light.rain) { const kind = e.light.year.guest; g = this.guest = { kind, x: r() < 0.6 ? this.spot[0] : this.edge, d: -1, act: 'stand', wait: 2 + r() * 3, neck: 0, walk: 0, ph: 0, t: 0, stay: 70 + r() * 70, near: 0 }; if (g.x === this.edge) g.act = 'come'; } return; }
    g.t += dt; g.near = max(0, g.near - dt * 0.4); const speed = { asianElephant: 0.36, wolf: 0.7, tiger: 0.55, crane: 0.34, peacock: 0.3 }[g.kind] || 0.46, going = g.act === 'come' || g.act === 'go' || g.act === 'run', v = speed * this.S * (g.act === 'run' ? 2.6 : 1); g.walk += ((going ? 1 : 0) - g.walk) * min(1, dt * 4);
    if (going) { g.d = g.act === 'come' ? -1 : 1; g.x += g.d * v * dt; g.ph += dt * (g.act === 'run' ? 11 : 5.2) * (g.kind === 'asianElephant' ? 0.6 : 1); if (g.act === 'come' && g.x <= this.spot[0]) { g.act = 'drink'; g.wait = 6; } if (g.x > this.edge + this.S) { this.guest = null; this.nextGuest = 25 + r() * 40; return; } }
    else if ((g.wait -= dt) < 0) { g.act = g.t > g.stay ? 'go' : g.act === 'drink' ? 'stand' : 'drink'; g.wait = g.act === 'drink' ? 5 + r() * 5 : 4 + r() * 6; }
    const down = g.act === 'drink' ? 1 : 0; g.neck += (down - g.neck) * min(1, dt * 1.7); if (down && g.neck > 0.95 && r() < dt * 0.7) e.ring(g.x - this.S * 0.9, this.spot[1] + this.S * 0.34, 0.3);
  }

  /** A click: was it on anybody? @returns whether it was */
  poke(x, y) {
    const { e, S } = this, pan = x / e.W, on = (px, py, d) => hypot(px - x, py - y) < d;
    const g = this.guest; if (g) { const h = this.tall(g.kind); if (abs(x - g.x) < h * 0.75 && y > this.spot[1] - h * 1.1 && y < this.spot[1] + S * 0.15) { e.cue?.({ asianElephant: 'trumpet', roe: 'stag', doe: 'stag', moose: 'stag' }[g.kind] || g.kind, pan); g.neck *= 0.2; g.poked = (g.poked || 0) + 1; if (g.poked > 1 && g.kind !== 'asianElephant') { g.act = 'run'; } else { g.act = 'stand'; g.wait = 5; g.near = 1; } return true; } }
    if (on(this.scope[0], this.scope[1] - S * 0.7, S * 0.42)) { e.peer(); return true; }
    if (on(this.scope[0] + S * mix(-0.62, 0.72, this.stroll), this.scope[1] - S * 0.6, S * 0.4)) { this.turn?.(this.seer, 'wave', 2.4); e.cue?.('blip', pan); return true; }
    if (on(this.dogAt[0] + this.dog.x * S, this.dogAt[1] - S * 0.2, S * 0.26)) { this.dog.hop = 1; e.cue?.('yip', pan); return true; }
    if (on(this.fire[0], this.fire[1] - S * 0.2, S * 0.3)) { this.stir = 1; e.cue?.(this.burning ? 'gust' : 'drip', pan); return true; }
    if (on(this.sit[0], this.sit[1] - S * 0.35, S * 0.36)) { this.turn?.(this.toaster, 'hail', 2.4); e.cue?.('blip', pan); return true; }
    if (abs(x - this.tent[0]) < S * 1.05 && y < this.tent[1] && y > this.tent[1] - S * 1.1) { this.lampTo = this.lampTo ? 0 : 1; e.cue?.('pop', pan); return true; }
    for (const s of this.swans) { const [sx, sy] = this.swanAt(s); if (on(sx, sy - S * 0.15, S * 0.4)) { s.up = 1; e.cue?.('duck', pan); e.ring(sx, sy, 0.8); return true; } }
    return false;
  }
  tall(kind) { return this.S * TALL[kind] / 172 * { asianElephant: 1, wolf: 1.35, tiger: 1.25, peacock: 1.3, roe: 1.25 }[kind] || this.S * TALL[kind] / 172 * 1.1; }

  /* ---------- drawing ---------- */

  /** level: for the mirror in the lake, the height where everything meets the water. */
  draw(g, level) {
    const { e, S } = this, L = e.light, t = e.t, fire = this.burning ? 0.9 + 0.1 * sin(t * 11) * sin(t * 7.3) + this.stir * 0.3 : 0, F = this.fire; g.lineCap = g.lineJoin = 'round';
    const dimmed = 1 - 0.5 * (e.fx.eclipse || 0), lit = (c, k = 1) => c.map((v, i) => v * (L.all[i] * 0.95 + L.sun[i] * 0.55) * k * dimmed), warm = (c, x, reachTo = 3.4) => { const cool = lit(c); if (!fire) return css(cool); const d = clamp(1 - abs(x - F[0]) / S / reachTo), q = g.createLinearGradient(x - S * 0.22, 0, x + S * 0.22, 0), hot = c.map((v, i) => cool[i] + (v * 0.85 + 0.1) * [1, 0.56, 0.24][i] * d * fire), side = x < F[0]; q.addColorStop(side ? 0.35 : 0, css(side ? cool : hot)); q.addColorStop(side ? 1 : 0.65, css(side ? hot : cool)); return q; };
    this.warm = warm; this.lit = lit;
    for (const s of this.swans) this.drawSwan(g, s, lit, level);
    this.drawTent(g, lit); this.drawGuest(g, lit); e.onBank?.(g, lit, level);
    // a log to sit on, and the fire
    g.strokeStyle = warm([0.36, 0.26, 0.2], this.sit[0]); g.lineWidth = S * 0.13; g.beginPath(); g.moveTo(this.sit[0] - S * 0.26, this.sit[1] - S * 0.09); g.lineTo(this.sit[0] + S * 0.1, this.sit[1] - S * 0.09); g.stroke();
    this.person(g, this.toaster, this.sit[0], this.sit[1], S * 0.98, 1, [[0.72, 0.24, 0.24], [0.2, 0.24, 0.36], [0.85, 0.63, 0.5], [0.95, 0.78, 0.36]]);
    this.drawFire(g, fire, lit); this.drawDog(g); this.drawScope(g, lit);
    const sx = this.scope[0] + S * mix(-0.62, 0.72, this.stroll); this.person(g, this.seer, sx, this.scope[1] + S * 0.02, S, 1, [[0.2, 0.42, 0.6], [0.24, 0.2, 0.24], [0.66, 0.45, 0.34], [0.86, 0.36, 0.3]]);
  }

  person(g, p, x, y, h, d, [coat, legs, skin, hat]) {
    const u = ease(p.q), P = POSE[p.from].map((a, i) => lerp(a, POSE[p.to][i], u)), t = this.e.t, breathe = sin(t * 1.7 + x) * 0.006, at = q => [x + q[0] * h * d, y + (q[1] + (q[1] < -0.3 ? breathe : 0)) * h], warm = this.warm;
    if (p.to === 'wave' || p.to === 'hail') P[3] = [P[3][0] + 0.07 * sin(t * 9) * u, P[3][1]]; const [hip, neck, head, h1, h2, f1, f2] = P, line = (w, c, ...pts) => { g.strokeStyle = c; g.lineWidth = w * h; g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...at(q))); g.stroke(); };
    const sh = [mix(hip[0], neck[0], 0.9), mix(hip[1], neck[1], 0.88)], C = warm(coat, x), B = warm(legs, x), K = warm(skin, x);
    line(0.085, warm(legs.map(v => v * 0.75), x), hip, joint(hip, f1, 0.265, 1), f1); line(0.075, warm(coat.map(v => v * 0.75), x), sh, joint(sh, h2, 0.19, -1), h2); line(0.09, B, hip, joint(hip, f2, 0.265, 1), f2); for (const f of [f1, f2]) line(0.06, warm([0.14, 0.12, 0.14], x), f, [f[0] + 0.06, f[1] - 0.01]);
    line(0.19, C, [hip[0], hip[1] - 0.03], [mix(hip[0], neck[0], 0.8), mix(hip[1], neck[1], 0.8)]); line(0.06, K, neck, head); const c = at(head); g.fillStyle = K; g.beginPath(); g.arc(...c, h * 0.075, 0, TAU); g.fill(); g.fillStyle = warm(hat, x); g.beginPath(); g.arc(c[0] - h * 0.008 * d, c[1] - h * 0.018, h * 0.081, PI * 0.98, TAU * 1.0); g.fill(); g.beginPath(); g.arc(c[0] - h * 0.012 * d, c[1] - h * 0.102, h * 0.022, 0, TAU); g.fill();
    const to = p.to, hand = at(h1); if (to === 'toast' && u > 0.6) { const f = this.fire; g.strokeStyle = warm([0.5, 0.38, 0.26], x); g.lineWidth = h * 0.016; g.beginPath(); g.moveTo(...hand); g.lineTo(f[0] - h * 0.04, f[1] - h * 0.46); g.stroke(); g.fillStyle = css([1, 0.9, 0.78]); g.beginPath(); g.ellipse(f[0] - h * 0.035, f[1] - h * 0.462, h * 0.034, h * 0.026, 0.4, 0, TAU); g.fill(); }
    if (to === 'sip') { g.fillStyle = warm([0.9, 0.9, 0.92], x); g.fillRect(hand[0] - h * 0.01, hand[1] - h * 0.05, h * 0.06, h * 0.06); } if (to === 'read') { const [a, b] = hand; g.fillStyle = css(this.lit([1, 0.98, 0.92])); g.beginPath(); g.moveTo(a, b); g.lineTo(a - h * 0.1, b - h * 0.1); g.lineTo(a - h * 0.02, b - h * 0.16); g.lineTo(a + h * 0.06, b - h * 0.04); g.fill(); }
    if (to === 'fish') { const b = this.bob(), tip = [x + h * 1.45, y - h * 1.12 + sin(t * 0.9) * h * 0.02]; g.strokeStyle = css(this.lit([0.36, 0.26, 0.2])); g.lineWidth = h * 0.02; g.beginPath(); g.moveTo(hand[0] - h * 0.1, hand[1] + h * 0.05); g.quadraticCurveTo(hand[0] + h * 0.6, hand[1] - h * 0.42, ...tip); g.stroke(); g.strokeStyle = css(this.lit([0.8, 0.84, 0.9]), 0.8); g.lineWidth = max(0.6, h * 0.007); g.beginPath(); g.moveTo(...tip); g.quadraticCurveTo(tip[0] + h * 0.12, tip[1] + h * 0.9, b[0], b[1]); g.stroke(); g.fillStyle = '#e8503a'; g.beginPath(); g.arc(b[0], b[1] + sin(t * 2) * h * 0.01, h * 0.026, 0, TAU); g.fill(); }
    if (to !== 'sip' && to !== 'read') line(0.07, C, sh, joint(sh, h1, 0.2, to === 'point' || to === 'wave' || to === 'hail' ? 0.4 : -1), h1); else line(0.07, C, sh, joint(sh, h1, 0.19, -1), h1); g.fillStyle = K; g.beginPath(); g.arc(...hand, h * 0.036, 0, TAU); g.fill();
  }

  drawTent(g, lit) {
    const { e, S } = this, [x, y] = this.tent, L = e.light, on = L.day ? 0 : this.lamp, f = 0.94 + 0.04 * sin(e.t * 2.1) + 0.02 * sin(e.t * 13), w = S * 0.98, h = S * 0.98, c = [0.95, 0.55, 0.26], glow = (k, a) => { const base = lit(c, k); return css(base.map((v, i) => v + [1, 0.6, 0.27][i] * on * f * a)); };
    if (on > 0.05) { const q = g.createRadialGradient(x, y - h * 0.4, 0, x, y - h * 0.4, S * 2.6); q.addColorStop(0, `rgba(255,165,80,${0.3 * on * f})`); q.addColorStop(1, 'rgba(255,165,80,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - S * 2.6, y - h * 0.4 - S * 2.6, S * 5.2, S * 5.2); g.globalCompositeOperation = 'source-over'; }
    const side = g.createLinearGradient(x, y - h, x, y), poly = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](x + q[0] * w, y + q[1] * h)); g.closePath(); g.fill(); };
    side.addColorStop(0, glow(0.8, 0.34)); side.addColorStop(1, glow(0.62, 0.62)); poly(side, [-1.0, -0.03], [-0.5, -0.86], [0.18, -0.98], [-0.32, 0.02]);
    const front = g.createLinearGradient(x, y - h, x, y); front.addColorStop(0, glow(1, 0.5)); front.addColorStop(1, glow(0.95, 0.86)); poly(front, [-0.32, 0.02], [0.18, -0.98], [0.84, 0]);
    poly(on > 0.05 ? css([1, 0.86 * f, 0.55 * f], 0.35 + 0.65 * on) : css(lit([0.3, 0.2, 0.18])), [0.05, 0.01], [0.19, -0.66], [0.46, 0]); poly(glow(1.1, 0.66), [0.46, 0], [0.19, -0.66], [0.29, -0.3], [0.6, 0]);
    g.strokeStyle = css(lit([0.8, 0.75, 0.68]), 0.8); g.lineWidth = max(0.7, S * 0.012); g.beginPath(); g.moveTo(x + 0.18 * w, y - 0.98 * h); g.lineTo(x + 1.12 * w, y + 0.02 * h); g.moveTo(x - 0.5 * w, y - 0.86 * h); g.lineTo(x - 1.3 * w, y); g.stroke();
    // little lamps on a string, from the tent to a pole
    const px = x + S * 1.32, a = [x + 0.18 * w, y - 0.98 * h], b = [px, y - S * 1.22]; g.strokeStyle = css(lit([0.36, 0.28, 0.24])); g.lineWidth = S * 0.035; g.beginPath(); g.moveTo(px, y + S * 0.01); g.lineTo(...b); g.stroke(); g.lineWidth = max(0.6, S * 0.01); g.beginPath(); const mid = [(a[0] + b[0]) / 2, max(a[1], b[1]) + S * 0.3]; g.moveTo(...a); g.quadraticCurveTo(...mid, ...b); g.stroke();
    for (let i = 1; i < 8; i++) { const u = i / 8, X = (1 - u) ** 2 * a[0] + 2 * u * (1 - u) * mid[0] + u * u * b[0], Y = (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * mid[1] + u * u * b[1] + S * 0.03; if (on > 0.05) this.shine(g, X, Y, S * 0.17, [255, 196, 110], 0.6 * on); g.fillStyle = on > 0.05 ? '#ffe9b8' : css(lit([0.95, 0.93, 0.85])); g.beginPath(); g.arc(X, Y, S * 0.024, 0, TAU); g.fill(); }
  }
  shine(g, x, y, r, c, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; }

  drawFire(g, k, lit) {
    const { S } = this, [x, y] = this.fire, t = this.e.t; g.strokeStyle = css(lit([0.3, 0.22, 0.18])); g.lineWidth = S * 0.07; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x - s * S * 0.17, y); g.lineTo(x + s * S * 0.12, y - S * 0.1); } g.stroke();
    if (!k) { g.strokeStyle = css(lit([0.9, 0.9, 0.95]), 0.1); g.lineWidth = S * 0.035; g.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14; g[i ? 'lineTo' : 'moveTo'](x + sin(t * 0.7 - u * 5) * S * 0.16 * u + u * S * 0.2, y - S * 0.1 - u * S * 1.1); } g.stroke(); return; }
    this.shine(g, x, y - S * 0.2, S * 2.7, [255, 130, 50], 0.36 * k); this.shine(g, x, y - S * 0.2, S * 0.8, [255, 190, 90], 0.5 * k); g.globalCompositeOperation = 'lighter';
    for (const [w, h, c, o] of [[0.17, 0.5, 'rgba(255,84,24,.75)', 0], [0.12, 0.38, 'rgba(255,150,40,.85)', 2], [0.07, 0.24, 'rgba(255,232,150,.95)', 4]]) for (let i = -1; i <= 1; i++) { const H = S * h * k * (1 - abs(i) * 0.36) * (0.84 + 0.2 * sin(t * (9 + i * 2) + o + i)), X = x + i * S * w * 0.62, sw = sin(t * 6 + i * 2 + o) * S * 0.05, W = S * w * 0.62; g.fillStyle = c; g.beginPath(); g.moveTo(X - W, y - S * 0.05); g.quadraticCurveTo(X - W * 1.1, y - H * 0.5, X + sw, y - H); g.quadraticCurveTo(X + W * 1.1, y - H * 0.45, X + W, y - S * 0.05); g.quadraticCurveTo(X, y + S * 0.03, X - W, y - S * 0.05); g.fill(); }
    for (const s of this.sparks) { g.fillStyle = `rgba(255,${170 - s.t / s.l * 90 | 0},70,${1 - s.t / s.l})`; g.beginPath(); g.arc(x + s.x * S, y + s.y * S, max(0.8, S * 0.014), 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over';
  }

  drawDog(g) {
    const { S, dog: d, e } = this, t = e.t, x = this.dogAt[0] + d.x * S, y = this.dogAt[1] - sin(d.hop * PI) * S * 0.2, h = S * 0.36, s = d.sit, c = this.warm([0.82, 0.6, 0.36], x), wag = sin(t * (d.hop ? 22 : 9)) * 0.3, at = (a, b) => [x + a * h * d.d, y + b * h], stroke = (w, ...p) => { g.lineWidth = w * h; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...at(...q))); g.stroke(); };
    g.strokeStyle = g.fillStyle = c; const st = d.v ? sin(t * 14) * 0.14 : 0; stroke(0.1, [0.42, -0.5], [0.42 + st, 0]); stroke(0.1, [0.32, -0.5], [0.34 - st, 0]); stroke(0.12, [-0.4, -0.45 + s * 0.22], [-0.42 - st + s * 0.16, 0]); stroke(0.12, [-0.3, -0.45 + s * 0.22], [-0.3 + st + s * 0.22, 0]);
    stroke(0.33, [0.34, -0.6], [-0.36, -0.56 + s * 0.36]); stroke(0.09, [-0.48, -0.6 + s * 0.4], [-0.78, -0.86 + s * 0.42 + wag]); stroke(0.2, [0.4, -0.68], [0.54, -0.94]); g.beginPath(); g.arc(...at(0.56, -1), h * 0.19, 0, TAU); g.fill(); stroke(0.13, [0.6, -0.96], [0.82, -0.92]); stroke(0.1, [0.44, -1.1], [0.36, -0.9]); g.fillStyle = this.warm([0.1, 0.08, 0.08], x); g.beginPath(); g.arc(...at(0.89, -0.94), h * 0.045, 0, TAU); g.arc(...at(0.62, -1.05), h * 0.03, 0, TAU); g.fill();
  }

  drawScope(g, lit) {
    const { S } = this, [x, y] = this.scope, top = y - S * 0.62, a = this.aim, c = cos(a), wood = this.warm([0.55, 0.4, 0.28], x, 4), brass = [0.93, 0.93, 0.98]; g.strokeStyle = wood; g.lineWidth = S * 0.034; g.beginPath(); for (const k of [-0.24, 0.02, 0.25]) { g.moveTo(x, top); g.lineTo(x + k * S, y + S * 0.02); } g.stroke();
    g.save(); g.translate(x, top - S * 0.05); g.rotate(a); const q = g.createLinearGradient(0, -S * 0.08, 0, S * 0.08), A = lit(brass), B = lit(brass, 0.55); q.addColorStop(0, css(c < 0 ? B : A)); q.addColorStop(1, css(c < 0 ? A : B)); g.fillStyle = q; g.fillRect(-S * 0.3, -S * 0.06, S * 0.62, S * 0.12); g.fillRect(S * 0.3, -S * 0.08, S * 0.2, S * 0.16); g.fillStyle = css(lit([0.85, 0.3, 0.26])); g.fillRect(S * 0.24, -S * 0.07, S * 0.05, S * 0.14); g.fillStyle = css(lit([0.2, 0.2, 0.24])); g.fillRect(-S * 0.4, -S * 0.035, S * 0.11, S * 0.07); g.fillRect(-S * 0.1, -S * 0.11, S * 0.24, S * 0.035); g.restore();
  }

  drawSwan(g, s, lit, level) {
    const { S, e } = this, [x, own] = this.swanAt(s), y = level ?? own, h = S * (0.34 + s.y * 0.2), white = lit([1, 1, 1], e.light.night ? 1.25 : 1.08), sleep = e.light.night && !s.up, t = e.t, bob = sin(t * 1.3 + s.ph) * h * 0.02;
    const body = a => { g.fillStyle = css(white, a); g.beginPath(); g.moveTo(-h * 0.75, -h * 0.34 - s.up * h * 0.3); g.quadraticCurveTo(-h * 0.2, -h * (0.62 + s.up * 0.5 * abs(sin(t * 9))), h * 0.3, -h * 0.3); g.quadraticCurveTo(h * 0.62, -h * 0.1, h * 0.36, 0); g.lineTo(-h * 0.38, 0); g.quadraticCurveTo(-h * 0.66, -h * 0.06, -h * 0.75, -h * 0.34); g.fill(); g.strokeStyle = css(white, a); g.lineWidth = h * 0.13; g.beginPath(); if (sleep) { g.moveTo(h * 0.36, -h * 0.2); g.quadraticCurveTo(h * 0.55, -h * 0.72, h * 0.05, -h * 0.5); } else { g.moveTo(h * 0.36, -h * 0.2); g.bezierCurveTo(h * 0.78, -h * 0.5, h * 0.18, -h * 0.72, h * 0.42, -h * 1.02); g.lineTo(h * 0.52, -h * 1.0); } g.stroke(); if (!sleep) { g.strokeStyle = css(lit([1, 0.52, 0.16]), a); g.lineWidth = h * 0.07; g.beginPath(); g.moveTo(h * 0.58, -h * 0.99); g.lineTo(h * 0.72, -h * 0.94); g.stroke(); } };
    g.save(); g.translate(x, y + bob); g.scale(s.d, 1); body(1); g.restore();
  }

  drawGuest(g, lit) {
    const G = this.guest; if (!G) return; const { S, e } = this, t = e.t, k = G.kind, h = this.tall(k), y = this.spot[1] + S * 0.03, bird = k === 'crane' || k === 'peacock', big = k === 'asianElephant', n = ease(G.neck);
    const pose = { walk: G.walk * (big ? 0.7 : 1), ph: G.ph, neck: big ? -0.1 * n + 0.05 * sin(t * 0.8) : -n * { crane: 1.9, peacock: 1.3, wolf: 0.95, tiger: 0.5, moose: 0.8 }[k] || -n * 1.25, trunk: big ? (G.near ? 1.1 * G.near : 0.16 * sin(t * 0.9) - n * 0.12) : 0, tail: 0.16 * sin(t * 1.9), ear: max(0, sin(t * 0.9 + 1)) ** 12 * 0.5, flap: big ? 0.5 + 0.5 * sin(t * 1.4) : 0, front: n * (bird ? 0 : big ? 0 : 40) };
    pose.neck += (1 - n) * 0.04 * sin(t * 0.7); const T = trace(k, pose, true), tint = { wolf: [0.42, 0.44, 0.5], tiger: [0.92, 0.5, 0.18], asianElephant: [0.42, 0.4, 0.42], crane: [0.82, 0.85, 0.9], peacock: [0.08, 0.34, 0.5], moose: [0.46, 0.32, 0.24], stag: [0.5, 0.31, 0.2], roe: [0.58, 0.37, 0.22], doe: [0.6, 0.4, 0.26] }[k] || [0.4, 0.3, 0.25];
    g.save(); g.translate(G.x, y); g.scale((G.d < 0 ? 1 : -1) * h / 1000, h / 1000); if (T.behind) { g.fillStyle = css(lit(tint, 0.6)); g.fill(T.behind, 'evenodd'); } const q = g.createLinearGradient(0, -1000, 0, 0); q.addColorStop(0, css(lit(tint, 1.05))); q.addColorStop(1, css(lit(tint, 0.68))); g.fillStyle = q; g.fill(T.body, 'evenodd'); if (T.gap) { g.fillStyle = css(lit(tint, 0.62)); g.fill(T.gap); } g.fillStyle = css(lit(tint, 0.36), k === 'tiger' ? 1 : 0.8); g.fill(T.cuts); g.restore();
  }
}
