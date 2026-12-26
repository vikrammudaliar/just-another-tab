// What the cat does, and when: it sleeps curled up, lies and looks about, sits, watches the window, washes, stretches.
// Each move goes through the poses a cat would go through, turning on its feet in between.
import { BONES } from './bones.js';
const IX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt)), smooth = u => u * u * u * (u * (u * 6 - 15) + 10);
const near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// each habit: the pose, which way it faces (0 is right, -π/2 is toward us, π/2 the window), how long it lasts, how open its eyes are
const DO = {
  sleep: { pose: 'curl', turn: 3.0, for: [50, 110], open: 0 },
  lie: { pose: 'lie', turn: -2.2, for: [18, 40], open: 0.85, look: 1 },
  doze: { pose: 'lie', turn: -2.35, for: [16, 34], open: 0.12, nod: 1 },
  sit: { pose: 'sit', turn: -1.95, for: [16, 34], open: 1, look: 1 },
  watch: { pose: 'sit', turn: 2.25, for: [18, 36], open: 1, look: 1, away: 1 },
  wash: { pose: 'sit', turn: -1.85, for: [9, 14], open: 0.05, wash: 1 },
  stretch: { pose: 'stretch', turn: -2.45, for: [3.2, 4], open: 0.1 },
  play: { pose: 'sit', turn: -1.8, for: [6, 9], open: 1, look: 1, bat: 1 },
};
const NEXT = { sleep: ['stretch', 'lie'], stretch: ['sit', 'watch', 'wash'], lie: ['doze', 'sit', 'sleep', 'sleep', 'watch'], doze: ['sleep', 'lie'], sit: ['watch', 'wash', 'lie', 'lie'], watch: ['sit', 'lie', 'lie'], wash: ['lie', 'sit', 'sleep'], play: ['sit', 'lie'] };

export class Habits {
  constructor(cat, r, at) {
    this.cat = cat; this.r = r; this.at = at; this.t = r() * 50; this.now = cat.rots('curl'); this.from = null; this.u = 1; this.queue = []; this.turn = DO.sleep.turn; this.eyes = 0; this.ears = [0, 0]; this.blink = 3; this.nap = 0.4;
    this.head = [0, 0]; this.want = null; this.purr = 0; this.flick = 0; this.swing = 0.3; this.startle = 0; this.step = 0; this.batU = 0;
    this.settle(r() < 0.36 ? 'sleep' : r() < 0.45 ? 'lie' : r() < 0.6 ? 'sit' : 'watch');
  }
  /** At once, as when the page opens. */
  settle(what) { const d = DO[what]; this.what = what; this.left = this.span(d); this.now = this.cat.rots(d.pose); this.pose = d.pose; this.turn = d.turn; this.eyes = d.open; this.queue = []; this.u = 1; this.from = null; }
  span(d) { return d.for[0] + (d.for[1] - d.for[0]) * this.r(); }
  /** Go and do something: through standing up when it means getting up, or turning round. */
  go(what) {
    if (this.what === what && !this.queue.length) { this.left = Math.max(this.left, this.span(DO[what]) * 0.6); return; }
    const d = DO[what], far = Math.abs(near(this.turn, d.turn)) > 0.7, up = this.pose !== d.pose || far; this.queue = [];
    if (this.pose === 'curl') this.queue.push({ pose: 'lie', turn: this.turn - 0.5, time: 1.3 });
    if (up && (far || this.pose === 'curl' || d.pose === 'curl' || d.pose === 'stretch' || this.pose === 'stretch')) { this.queue.push({ pose: 'stand', turn: this.turn - (this.pose === 'curl' ? 0.5 : 0), time: 0.9 }); if (far || this.pose === 'curl') this.queue.push({ pose: 'stand', turn: d.turn, time: 0.35 + Math.abs(near(this.turn, d.turn)) * 0.55, walk: 1 }); }
    if (d.pose === 'curl') this.queue.push({ pose: 'lie', turn: d.turn - 0.3, time: 1.0 });
    this.queue.push({ pose: d.pose, turn: d.turn, time: d.pose === 'curl' ? 1.7 : 1.1 }); this.what = what; this.left = this.span(d); this.next();
  }
  next() { const q = this.queue.shift(); if (!q) return; this.leg = q; this.from = this.now.map(a => a.slice()); this.to = this.cat.rots(q.pose); this.turn0 = this.turn; this.dTurn = near(this.turn, q.turn); this.u = 0; }
  get asleep() { return this.what === 'sleep'; }
  /** Stroked or clicked. */
  pet() { const was = this.asleep || this.what === 'doze'; this.purr = 6; this.ears = [1, 1]; if (was) this.go('lie'); else if (this.r() < 0.3) this.go('stretch'); else this.left += 6; return was; }
  jump() { this.startle = 1; this.ears = [1, 1]; if (this.asleep || this.what === 'doze') this.go('lie'); }

  /** @param look where the thing worth looking at is, in the room, or null */
  update(dt, look) {
    const t = (this.t += dt), r = this.r, cat = this.cat, d = DO[this.what];
    if (this.u < 1) { this.u = Math.min(1, this.u + dt / this.leg.time); const k = smooth(this.u); this.now = this.from.map((a, i) => a.map((v, j) => v + (this.to[i][j] - v) * k)); this.turn = this.turn0 + this.dTurn * k; if (this.u >= 1) { this.pose = this.leg.pose; this.next(); } }
    else if ((this.left -= dt) < 0) { const n = NEXT[this.what]; this.go(n[Math.floor(r() * n.length)]); }
    const busy = this.u < 1, R = this.now.map(a => a.slice()), add = (n, a, b, c) => { const q = R[IX[n]]; q[0] += a; q[1] += b; q[2] += c; };
    // stepping round on its feet
    if (busy && this.leg.walk) { this.step += dt * 9; const s = Math.sin(this.step) * Math.sin(this.u * Math.PI); for (const [n, k] of [['armL', 1], ['armR', -1], ['thighL', -1], ['thighR', 1]]) add(n, 0, s * 0.35 * k, 0); add('foreL', 0, Math.max(0, s) * 0.5, 0); add('foreR', 0, Math.max(0, -s) * 0.5, 0); }
    // the head follows what there is to see, eyes first
    let yaw = 0, tip = 0; const seeing = d.look && !busy || (busy && d.look && this.leg.pose === d.pose);
    if (look && seeing) { const x = look[0] - this.at.x, y = look[1] - this.at.y, z = look[2] - this.at.z - 0.24; yaw = clamp(near(this.turn, Math.atan2(y, x)), -1.25, 1.25); tip = clamp(-Math.atan2(z, Math.hypot(x, y)), -0.6, 0.55); }
    else if (seeing) { yaw = Math.sin(t * 0.23) * 0.45 + Math.sin(t * 0.61) * 0.2; tip = Math.sin(t * 0.17) * 0.12 - (d.away ? 0.15 : 0); }
    const h0 = this.head[0], h1 = this.head[1]; this.head = [ease(h0, yaw, 3.2, dt), ease(h1, tip, 3, dt)];
    add('neck', 0, this.head[1] * 0.35, this.head[0] * 0.4); add('head', -this.head[0] * 0.12 + (this.purr > 0 && !busy ? 0.16 * Math.sin(t * 1.3) * Math.min(1, this.purr) : 0), this.head[1] * 0.6, this.head[0] * 0.55);
    cat.look = [clamp((yaw - this.head[0]) * 0.5 + this.head[0] * 0.10, -0.32, 0.32), clamp(-(tip - this.head[1]) * 0.6 - this.head[1] * 0.15, -0.25, 0.25)];
    if (d.nod && !busy) { const n = 0.5 + 0.5 * Math.sin(t * 0.5); add('neck', 0, 0.18 * n * n, 0); add('head', 0, 0.22 * n * n, 0); }
    if (d.wash && !busy) {   // a paw to the cheek, over and over
      const k = Math.min(1, this.left * 1.5, 3), w = Math.sin(t * 5.2); add('armL', 0.1 * k, -1.30 * k, -0.34 * k); add('foreL', 0, (-1.35 + 0.22 * w) * k, 0); add('pawL', 0, 0.5 * k, 0); add('neck', 0.1 * k, 0.30 * k, 0.16 * k); add('head', 0.24 * k, (0.12 + 0.13 * w) * k, 0.12 * k); }
    this.batU = ease(this.batU, d.bat && !busy ? 1 : 0, 5, dt); if (this.batU > 0.02) { const b = this.batU, s = Math.max(0, Math.sin(t * 6.5)); add('armR', 0, (-0.75 - 0.75 * s) * b, 0); add('foreR', 0, (-0.75 + 0.55 * s) * b, 0); add('pawR', 0, 0.5 * b, 0); }
    // ears: a flick now and then, both back up when startled
    if (r() < dt / 5) this.ears[r() < 0.5 ? 0 : 1] = 1; this.ears = this.ears.map(e => Math.max(0, e - dt * 2.6)); const ek = e => Math.sin(e * 9) * e * 0.42; add('earL', ek(this.ears[0]) - 0.02, 0, -ek(this.ears[0]) * 0.6); add('earR', -ek(this.ears[1]), 0, ek(this.ears[1]) * 0.6);
    this.startle = Math.max(0, this.startle - dt * 0.8); if (this.startle) { add('neck', 0, -0.35 * this.startle, 0); add('earL', -0.15 * this.startle, 0, 0); add('earR', 0.15 * this.startle, 0, 0); }
    // the tail: the tip twitches in sleep, sweeps when it is watching something
    this.swing = ease(this.swing, this.asleep ? 0.05 : this.what === 'watch' || this.what === 'play' ? 0.34 : this.purr > 0 ? 0.25 : 0.14, 1.2, dt); this.flick = Math.max(0, this.flick - dt); if (r() < dt / 9) this.flick = 1;
    for (let i = 1; i < 7; i++) { const lag = t * (this.what === 'watch' ? 1.7 : 1.1) - i * 0.55; add('t' + i, 0, 0, Math.sin(lag) * this.swing * (0.2 + i * 0.13)); if (i > 3 && this.flick > 0) add('t' + i, 0, 0.32 * Math.sin(this.flick * 6.28) * (i - 3) * 0.6, 0); }
    // eyes
    this.purr = Math.max(0, this.purr - dt); this.eyes = ease(this.eyes, busy && this.leg.pose !== 'curl' && this.what !== 'sleep' ? 0.9 : d.open, busy ? 2 : 1.6, dt); if ((this.blink -= dt) < -0.16) this.blink = 1.6 + r() * 4.5;
    cat.open = clamp(this.startle > 0 ? 1.05 : this.eyes * (this.blink < 0 ? 0.05 : 1), 0, 1.05); cat.happy = ease(cat.happy, this.purr > 0 && !busy && !this.asleep ? 1 : 0, 5, dt);
    const calm = this.asleep ? 1.15 : 1.9; cat.pose(R, { ...this.at, turn: this.turn, breath: (0.5 + 0.5 * Math.sin(t * calm)) * (this.asleep ? 1.5 : 0.8) + (this.purr > 0 ? 0.25 * Math.sin(t * 34) : 0) });
  }
}
