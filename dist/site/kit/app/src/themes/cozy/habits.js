// What the cat does, and when: it sleeps curled up, lies and looks about, sits, watches the window, washes, stretches,
// treads its bed before it lies down. Each is a pose or a few in turn (motion.js takes the body there); on top go the
// small live things: breath, glances, ears that turn by themselves, a tail that follows, a paw licked and drawn over an ear.
import { BONES } from './bones.js';
import { apply } from './gl.js';
import { Body, IX, clamp, ease, lerp, near, smooth } from './motion.js';

// each habit: the pose, which way it faces (0 is right, -π/2 is toward us, π/2 the window), how long it lasts, how open its eyes are
const DO = {
  sleep: { pose: 'curl', turn: 3.0, for: [50, 110], open: 0 },
  lie: { pose: 'lie', turn: -2.2, for: [18, 40], open: 0.85, look: 1 },
  doze: { pose: 'lie', turn: -2.35, for: [16, 34], open: 0.12, nod: 1 },
  sit: { pose: 'sit', turn: -1.95, for: [16, 34], open: 1, look: 1 },
  watch: { pose: 'sit', turn: 2.25, for: [18, 36], open: 1, look: 1, away: 1 },
  wash: { pose: 'sit', turn: -1.85, for: [11, 17], open: 0.05 },
  stretch: { pose: 'stand', turn: -2.45, for: [0.8, 1.6], open: 0.9, look: 1 },
  play: { pose: 'sit', turn: -1.8, for: [6, 9], open: 1, look: 1 },
};
const NEXT = { sleep: ['stretch', 'lie'], stretch: ['sit', 'watch', 'wash'], lie: ['doze', 'sit', 'sleep', 'sleep', 'watch'], doze: ['sleep', 'lie'], sit: ['watch', 'wash', 'wash', 'lie'], watch: ['sit', 'lie', 'lie'], wash: ['lie', 'sit', 'sleep'], play: ['sit', 'lie'] };

/** A value on a spring: [where, how fast]. */
const spring = (s, to, w, damp, dt) => { s[1] += (w * w * (to - s[0]) - 2 * damp * w * s[1]) * dt; s[0] += s[1] * dt; return s[0]; };
/** Slow wandering between -1 and 1 that never quite repeats. */
const drift = (t, k) => (Math.sin(t * 0.37 + k) + Math.sin(t * 0.61 + k * 2.3) * 0.7 + Math.sin(t * 0.97 + k * 4.1) * 0.4) / 2.1;
/** A breath: in, a little quicker than out, then a rest. u: how far through, 0 to 1 */
const breath = u => { u -= Math.floor(u); return u < 0.38 ? smooth(u / 0.38) : u < 0.86 ? 1 - smooth((u - 0.38) / 0.48) : 0; };

export class Habits {
  constructor(cat, r, at) {
    this.cat = cat; this.r = r; this.at = at; this.t = r() * 50; this.body = new Body(); this.keys = []; this.eyes = 0; this.blink = 3; this.shut = 0; this.air = 0;
    this.yaw = [0, 0]; this.tip = [0, 0]; this.roll = [0, 0]; this.gaze = [0, 0]; this.glance = 0; this.settled = 0; this.ear = [0, 1].map(() => ({ to: [0, 0], x: [0, 0], z: [0, 0], next: r() * 3, flick: 0 }));
    this.tail = Array.from({ length: 7 }, () => [0, 0]); this.lift = Array.from({ length: 7 }, () => [0, 0]); this.flick = 0; this.want = 0; this.purr = 0; this.startle = 0; this.dream = 0; this.act = 0; this.bat = { t: 9, wait: 0.4, paw: 1 }; this.hold = [0, 0]; this.whisk = [0, 0];
    this.settle(r() < 0.36 ? 'sleep' : r() < 0.45 ? 'lie' : r() < 0.6 ? 'sit' : 'watch');
  }
  /** At once, as when the page opens. */
  settle(what) { const d = DO[what]; this.what = what; this.left = this.span(d); this.body.set(d.pose, d.turn); this.pose = d.pose; this.eyes = d.open; this.keys = []; this.key = null; this.act = 0; this.settled = 1; }
  span(d) { return d.for[0] + (d.for[1] - d.for[0]) * this.r(); }
  get turn() { return this.body.turn; }
  get busy() { return !!this.key || !this.body.turned || this.settled < 0.5; }
  get asleep() { return this.what === 'sleep'; }
  /** Nothing about it moves but its breath. */
  get still() { return this.asleep && !this.busy && this.dream <= 0; }

  /** Go and do something: up on its feet first when it means getting up, or turning round. */
  go(what) {
    if (this.what === what && !this.keys.length) { this.left = Math.max(this.left, this.span(DO[what]) * 0.6); return; }
    const d = DO[what], now = this.body.turn, far = Math.abs(near(now, d.turn)) > 0.7, down = this.pose === 'curl', K = []; this.act = 0;
    if (down) K.push({ pose: 'lie', turn: now - 0.35, time: 0.95 }, { pose: 'sit', turn: now - 0.35, time: 0.42 });
    if (far || down || what === 'stretch' || what === 'sleep') K.push({ pose: 'stand', turn: d.turn, time: 0.55, turned: 1 });
    if (what === 'stretch') K.push({ pose: 'stretch', turn: d.turn, time: 2.5 }, { pose: 'lean', turn: d.turn, time: 1.5 });
    if (what === 'sleep') K.push({ pose: 'knead', turn: d.turn, time: 3.4, knead: 1 }, { pose: 'lie', turn: d.turn - 0.3, time: 1.0 });
    K.push({ pose: d.pose, turn: d.turn, time: 0.9, turned: 1 }); this.what = what; this.left = this.span(d); this.keys = K; this.next();
  }
  next() { const k = this.key = this.keys.shift() || null; if (!k) return; this.pose = k.pose; this.gone = 0; this.settled = 0; this.body.head(k.pose, k.turn); }
  /** Stroked or clicked. */
  pet() { const was = this.asleep || this.what === 'doze'; this.purr = 6; this.ear.forEach(e => (e.flick = 1)); if (was) this.go('lie'); else if (this.r() < 0.3) this.go('stretch'); else this.left += 6; return was; }
  jump() { this.startle = 1; this.ear.forEach(e => (e.flick = 1)); if (this.asleep || this.what === 'doze') this.go('lie'); }

  /** @param look where the thing worth looking at is, in the room, or null */
  update(dt, look) { const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) this.tick(dt / n, look); this.wear(); }
  tick(dt, look) {
    const t = (this.t += dt), r = this.r, d = DO[this.what], B = this.body, key = this.key; B.step(dt);
    if (key) { this.gone += dt; if (this.gone > key.time && (!key.turned || B.turned)) this.next(); } else { this.settled += dt; if ((this.left -= dt) < 0) { const n = NEXT[this.what]; this.go(n[Math.floor(r() * n.length)]); } }
    const busy = this.busy, awake = !this.asleep || busy, low = this.pose === 'lie' || this.pose === 'curl';

    // where it looks. A cat holds its gaze, then moves it at once: eyes first, the head after, and again when the thing has gone too far
    let yaw = 0, tip = 0; this.glance -= dt; const seeing = d.look && (!busy || this.pose === d.pose);
    if (look && seeing) { const x = look[0] - this.at.x, y = look[1] - this.at.y, z = look[2] - this.at.z - (low ? 0.17 : 0.28); yaw = clamp(near(B.turn, Math.atan2(y, x)), -1.25, 1.25); tip = clamp(-Math.atan2(z, Math.hypot(x, y)), -0.6, 0.55); this.idle = null; if (Math.abs(yaw - this.gaze[0]) + Math.abs(tip - this.gaze[1]) > 0.10 && this.glance < 0) { this.gaze = [yaw, tip]; this.glance = 0.16; } }
    else if (seeing) { if (this.glance < 0 || !this.idle) { this.idle = 1; const wide = d.away ? 0.55 : 0.8; this.gaze = r() < 0.3 ? [0, d.away ? -0.12 : 0.02] : [(r() * 2 - 1) * wide, (r() - 0.55) * 0.36 - (d.away ? 0.14 : 0)]; this.glance = 1.4 + r() * r() * 7; } }
    else { this.gaze = busy ? [clamp((B.toTurn - B.turn) * 0.7, -0.85, 0.85), key?.knead ? 0.1 : 0.05] : [0, 0]; this.idle = null; }   // turning round, the head goes first
    const quick = busy ? 6 : look ? 9.5 : 6.5; spring(this.yaw, this.gaze[0], quick, 0.92, dt); spring(this.tip, this.gaze[1], quick * 0.95, 0.95, dt); spring(this.roll, -this.gaze[0] * 0.16 + (this.purr > 0 && !busy ? 0.20 * Math.sin(t * 1.15) : 0), 5, 0.9, dt);

    // ears: each turns to what it hears, on its own; a quick double flick now and then
    this.ear.forEach((e, i) => { if ((e.next -= dt) < 0) { e.next = awake ? 0.7 + r() * 4 : 5 + r() * 12; const back = r() < 0.35; e.to = awake ? [back ? -0.10 : 0.04, (back ? 0.75 : -0.15) * (0.4 + r() * 0.6)] : [-0.05, r() * 0.3]; if (r() < (awake ? 0.22 : 0.4)) e.flick = 1; if (look && awake) e.to = [0.06, -0.15]; }
      const f = e.flick; e.flick = Math.max(0, f - dt * 3.4); const jerk = f > 0 ? Math.sin(f * 12.6) * f * 0.75 : 0, st = this.startle > 0 ? -0.25 : 0; spring(e.x, e.to[0] + jerk + st, 26, 0.55, dt); spring(e.z, e.to[1] + jerk * 0.9, f > 0 ? 28 : 13, 0.7, dt); });
    this.startle = Math.max(0, this.startle - dt * 0.8);

    // the tail is led from its root and each joint follows the one before it, late
    const w = this.what, sweep = busy ? 0.10 : w === 'watch' || w === 'play' ? 0.30 : this.asleep ? 0.015 : this.purr > 0 ? 0.20 : 0.10; this.flick = Math.max(0, this.flick - dt); if (r() < dt / (w === 'watch' || w === 'play' ? 3 : this.asleep ? 22 : 8)) this.flick = 0.9;
    this.want = ease(this.want, clamp(drift(t * (w === 'watch' || w === 'play' ? 2.6 : 1.4), 3) * 1.6, -1, 1) * sweep - B.vt * 0.10, 5, dt);
    this.tail.forEach((s, i) => { const from = i ? this.tail[i - 1][0] * 1.06 : this.want * 0.55, tick = i > 3 && this.flick > 0 ? Math.sin(this.flick * 14) * (i - 3) * 0.11 * Math.min(1, this.flick * 2) : 0; spring(s, from + tick, i ? 11 - i * 0.5 : 6, 0.8, dt); });
    this.lift.forEach((s, i) => spring(s, i > 3 && this.flick > 0 ? 0.13 * (i - 3) * Math.sin(this.flick * 7) : 0, 9, 0.7, dt));

    // breath, and small jerks of the paws in a dream
    this.air += dt * (this.asleep && !busy ? 0.30 : busy ? 0.75 : 0.44); this.purr = Math.max(0, this.purr - dt); if (this.asleep && !busy && this.settled > 8 && r() < dt / 26) this.dream = 1.6; this.dream = Math.max(0, this.dream - dt);
    spring(this.whisk, clamp(-this.tip[1] * 0.006 + (look ? 0.004 : 0) + (this.dream > 0 ? Math.sin(t * 40) * 0.004 : 0), -0.012, 0.012), 14, 0.5, dt);

    // eyes: a blink is quick to shut and slower to open; a stroked cat blinks slowly
    this.eyes = ease(this.eyes, busy ? (this.pose === 'curl' ? 0 : w === 'sleep' ? 0.35 : this.pose === 'stretch' ? 0.05 : 0.9) : d.open, busy ? 3 : 1.6, dt); if ((this.blink -= dt) < 0) { this.blink = 1.8 + r() * 5.5; this.shut = 1; this.slowly = this.purr > 0 || r() < 0.12 ? 0.28 : 1; }
    this.shut = Math.max(0, this.shut - dt * 3.6 * this.slowly); this.act += busy ? 0 : dt;
    const B2 = this.bat; B2.t += dt; if (w === 'play' && !busy && (B2.wait -= dt) < 0) { B2.t = 0; B2.wait = 0.42 + r() * 0.8; B2.paw = r() < 0.3 ? 1 - B2.paw : B2.paw; }
    this.hold[0] = ease(this.hold[0], w === 'wash' && !busy && this.left > 0.7 ? 1 : 0, 5, dt); this.hold[1] = ease(this.hold[1], w === 'play' && !busy ? 1 : 0, 6, dt);
  }

  /** Put it all together, and onto the mesh. */
  wear() {
    const t = this.t, cat = this.cat, B = this.body, d = DO[this.what], busy = this.busy, X = [], add = (n, a, b, c) => { const q = X[IX[n]] ||= [0, 0, 0]; q[0] += a; q[1] += b; q[2] += c; }, yaw = this.yaw[0], tip = this.tip[0], in1 = breath(this.air), in2 = breath(this.air - 0.07), deep = this.asleep && !busy ? 1.5 : 1;
    // the neck carries the head round, the chest goes a little with it
    add('chest', 0, tip * 0.06, yaw * 0.10 + clamp(B.vt * 0.10, -0.16, 0.16)); add('sp2', 0, 0, clamp(B.vt * 0.10, -0.16, 0.16)); add('neck', this.roll[0] * 0.3, tip * 0.38 - 0.012 * in1, yaw * 0.36); add('head', this.roll[0] * 0.8, tip * 0.58 + 0.008 * in1, yaw * 0.52);
    if (!busy && !this.asleep) { add('hips', drift(t, 1) * 0.018, 0, drift(t, 5) * 0.02); add('chest', drift(t, 8) * 0.015, drift(t, 2) * 0.015, 0); }
    if (d.nod && !busy) { const n = (t * 0.075) % 1, k = n < 0.8 ? (n / 0.8) ** 2 : 1 - smooth((n - 0.8) / 0.07 > 1 ? 1 : (n - 0.8) / 0.07); add('neck', 0, 0.17 * k, 0); add('head', 0, 0.24 * k, 0); }   // the head sinks, and comes up with a start
    if (this.startle) { add('neck', 0, -0.32 * this.startle, 0); add('chest', 0, -0.08 * this.startle, 0); }
    if (this.pose === 'stretch' && busy) { const k = smooth(clamp((this.gone - 0.9) / 0.5, 0, 1)); add('chest', 0, 0.02 * k * Math.sin(t * 38), 0); add('neck', 0, -0.14 * k, 0); add('head', 0, -0.12 * k, 0); }   // the pull of it, right to a tremble
    B.hold = [null, null, null, null]; cat.lick = 0; const kn = this.key?.knead, lean = [0, 0, 0];
    if (kn) { const p = this.gone * 3.6, e = Math.min(1, this.gone * 1.5, (3.4 - this.gone) * 2); [1, 3].forEach((i, k) => { const s = Math.sin(p + k * Math.PI), u = Math.max(0, s), at = B.goal.paws[i]; B.hold[i] = { p: [at[0] + 0.010 * u, at[1], at[2] + 0.017 * u], w: Math.max(0, e), bend: 0.5 * u - 0.15, flat: 1 }; }); add('chest', 0.05 * Math.sin(p) * e, 0, 0); lean[2] = -0.002 * Math.abs(Math.sin(p)); }
    if (this.purr > 0) lean[2] += 0.0002 * Math.sin(t * 150);

    // washing: a few licks of the paw, then the paw over the ear and down the cheek, the head pushing into it
    const hw = this.hold[0]; let wash = null;
    if (hw > 0.01) { const c = this.act % 5.6, licking = c < 2.3; let e = 0; if (licking) { e = Math.min(1, c * 4, (2.3 - c) * 4); const n = Math.sin(c * 17); cat.lick = Math.max(0, n) * e * hw; add('neck', 0, (0.34 + 0.02 * n) * hw, 0.05 * hw); add('head', 0.05 * hw, (0.34 + 0.09 * n * e) * hw, 0.10 * hw); wash = [0, n * e]; }
      else { const s = ((c - 2.3) % 1.1) / 1.1, u = s < 0.35 ? 1 - smooth(s / 0.35) : smooth((s - 0.35) / 0.65), k = Math.min(1, (c - 2.3) * 3, (5.6 - c) * 3), up = (1 - u) * k; add('neck', 0.06 * hw * k, 0.34 * hw, (0.05 + 0.10 * k) * hw); add('head', (0.05 + 0.34 * k * (0.6 + 0.4 * up)) * hw, (0.34 + 0.10 * u * k) * hw, (0.10 + 0.14 * k) * hw); wash = [up, 0]; } }
    for (const [n, i] of [['L', 0], ['R', 1]]) { const e = this.ear[i], s = i ? -1 : 1; add('ear' + n, -e.x[0] * s, 0, e.z[0] * s); if (wash && !i) add('earL', -0.55 * wash[0] * hw, 0, 0.3 * wash[0] * hw); }
    this.tail.forEach((s, i) => add('t' + i, 0, this.lift[i][0], s[0]));
    if (this.dream > 0) { const k = Math.sin(Math.min(1, this.dream) * Math.PI / 2) * 0.10; ['pawL', 'pawR', 'footR'].forEach((n, i) => add(n, 0, k * Math.max(0, Math.sin(t * 23 + i * 2)) * Math.sin(t * 5 + i), 0)); }
    const drop = hw * 0.004; lean[2] -= drop; if (hw > 0.01) add('chest', -0.05 * hw, 0.05 * hw, 0);

    let M = B.bones(X, lean);
    if (wash) {   // now the head is known, bring the paw to it
      const on = (p, q, u) => p.map((v, i) => lerp(v, q[i], u)), H = p => apply(M[IX.head], p), mouth = [0.232, 0.004, 0.190], cheek = [0.196, 0.062, 0.215], over = [0.152, 0.066, 0.268], u = wash[0], path = u < 0.5 ? on(mouth, cheek, u * 2) : on(cheek, over, u * 2 - 1);
      B.hold[1] = { p: H(path), w: smooth(clamp(hw, 0, 1)), bend: 0.55 + 0.35 * u }; M = B.bones(X, lean); }
    if (this.hold[1] > 0.01) {   // batting: up and back, then out in a flash
      const b = this.bat, i = b.paw ? 3 : 1, s = i === 3 ? -1 : 1, u = b.t, out = u < 0.10 ? -0.25 * smooth(u / 0.10) : u < 0.20 ? lerp(-0.25, 1, smooth((u - 0.10) / 0.10)) : u < 0.55 ? 1 - smooth((u - 0.20) / 0.35) : 0, S = apply(M[IX[i === 3 ? 'armR' : 'armL']], BONES[IX.armL][2].map((v, k) => (k === 1 ? v * s : v))), a = this.yaw[0] * 0.8 - s * 0.10, r = 0.070 + 0.052 * out;
      B.hold[i] = { p: [S[0] + Math.cos(a) * r, S[1] + Math.sin(a) * r, S[2] - 0.030 + 0.050 * Math.max(0, out)], w: smooth(this.hold[1]), bend: 1.0 - 0.75 * Math.max(0, out) }; lean[0] += 0.010 * Math.max(0, out); M = B.bones(X, lean); }

    cat.look = [clamp((this.gaze[0] - yaw) * 0.55 + yaw * 0.10, -0.32, 0.32), clamp(-(this.gaze[1] - tip) * 0.6 - tip * 0.15, -0.25, 0.25)]; cat.whisk0 = this.whisk[0];
    const lid = this.shut > 0 ? 1 - Math.min(1, this.shut > 0.72 ? (1 - this.shut) / 0.28 : this.shut / 0.72) * 0.97 : 1; cat.open = clamp(this.startle > 0 ? 1.05 : this.eyes * lid, 0, 1.05); cat.happy = this.joy = ease(this.joy || 0, this.purr > 0 && !busy && !this.asleep ? 1 : 0, 5, 1 / 60);
    cat.pose(M, { ...this.at, turn: B.turn, breath: [in1 * deep * 0.8, in2 * deep * 1.1] });
  }
}
