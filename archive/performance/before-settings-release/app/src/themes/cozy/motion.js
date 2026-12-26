// How the cat's body moves. A pose is only where it is heading: every joint is drawn there by a spring of its own, so the
// head arrives first, the tail last, and one movement flows into the next. Its paws belong to the bed, not to the body:
// each stays where it was put down until the body has moved too far from it, then lifts, and is set down again; the legs
// are bent to reach (two bones, solved exactly).
import { mul, place, apply } from './gl.js';
import { BONES } from './bones.js';
import { POSES } from './cat.js';

export const IX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt)), smooth = u => u * u * (3 - 2 * u);
export const near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

/* turns as quaternions [x, y, z, w] */
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qe = ([x, y, z]) => { const s = Math.sin, c = Math.cos; return qm(qm([0, 0, s(z / 2), c(z / 2)], [0, s(y / 2), 0, c(y / 2)]), [s(x / 2), 0, 0, c(x / 2)]); };
const qn = q => { const l = 1 / Math.hypot(...q); return q.map(v => v * l); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The matrix that turns by q about the point h, then moves h to `to`. */
const about = (q, h, to = h) => { const [x, y, z, w] = q, m = new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, 0, 0, 0, 1]), p = apply(m, h); m[12] = to[0] - p[0]; m[13] = to[1] - p[1]; m[14] = to[2] - p[2]; return m; };
/** The least turn that brings direction a to direction b. */
const between = (a, b) => { const c = cross(a, b), w = len(a) * len(b) + dot(a, b); return w < 1e-9 ? [0, 0, 1, 0] : qn([...c, w]); };

/** The turn in a matrix. */
const turnOf = m => { const t = m[0] + m[5] + m[10]; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(m[6] - m[9]) / s, (m[8] - m[2]) / s, (m[1] - m[4]) / s, s / 4]; } const i = m[0] > m[5] && m[0] > m[10] ? 0 : m[5] > m[10] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, e = (r, c) => m[c * 4 + r], s = Math.sqrt(Math.max(1e-9, 1 + e(i, i) - e(j, j) - e(k, k))) * 2, q = [0, 0, 0, (e(k, j) - e(j, k)) / s]; q[i] = s / 4; q[j] = (e(j, i) + e(i, j)) / s; q[k] = (e(k, i) + e(i, k)) / s; return q; };
const fk = Q => { const M = []; BONES.forEach(([, p, h], i) => { const m = about(Q[i], h); M[i] = p < 0 ? m : mul(M[p], m); }); return M; };
export const FEET = [['thighL', 'shinL', 'footL'], ['armL', 'foreL', 'pawL'], ['thighR', 'shinR', 'footR'], ['armR', 'foreR', 'pawR']].map(n => n.map(k => IX[k]));   // in the order a walking cat moves them
// where each pose sits on the bed (forward), and whether its paws carry it
const STAND = { stand: { x: 0, up: 1 }, sit: { x: 0.035, up: 1 }, lie: { x: -0.030 }, curl: { x: 0 }, stretch: { x: -0.03, up: 1 }, lean: { x: 0.032, up: 1, pin: 1 }, knead: { x: 0, up: 1 } };
/** Each pose, ready: turns of the joints, how high the hips are, where the paws rest (in the cat's own frame). */
const READY = {};
export const ready = name => READY[name] ??= (() => {
  const Q = BONES.map(b => qe(POSES[name][b[0]] || [0, 0, 0])), M = fk(Q); let low = 9; BONES.forEach(([, , h, t, r0, r1], i) => { low = Math.min(low, apply(M[i], h)[2] - r0, apply(M[i], t)[2] - r1); });
  const S = STAND[name], whole = i => (i < 0 ? [0, 0, 0, 1] : qm(whole(BONES[i][1]), Q[i])); return { Q, flat: FEET.map(f => whole(f[2])), z: -low, x: S.x, up: !!S.up, pin: !!S.pin, paws: FEET.map(([, , c]) => { const p = apply(M[c], BONES[c][3]); return [p[0] + S.x, p[1], S.up ? 0.0195 : p[2] - low]; }) };
})();

// how quickly each joint follows, and which lead
const PACE = BONES.map(([n]) => n === 'head' ? 6.6 : n === 'neck' ? 6.0 : n === 'chest' ? 5.2 : n === 'sp2' ? 4.8 : n === 'sp1' ? 4.4 : n === 'hips' ? 4.2 : /^t\d/.test(n) ? 4.4 - n[1] * 0.28 : /^ear/.test(n) ? 9 : /^(arm|fore|paw)/.test(n) ? 5.4 : 4.6);
const SAGGY = BONES.map(([n]) => (/^t\d/.test(n) ? 0.62 : 0.92));   // how well each comes to rest without swinging past

export class Body {
  constructor() { this.set('curl', 0); }
  /** At once, at rest. */
  set(name, turn) {
    const P = ready(name); this.goal = P; this.Q = P.Q.map(q => q.slice()); this.aim = P.Q.map(q => q.slice()); this.W = P.Q.map(() => [0, 0, 0]); this.z = P.z; this.vz = 0; this.x = P.x; this.vx = 0; this.turn = this.toTurn = turn; this.vt = 0; this.sway = [0, 0]; this.crouch = 0; this.hold = [null, null, null, null]; this.soon = 1;
    this.paws = P.paws.map(p => ({ p: this.out(p, turn), k: 1, lift: 0 })); this.paws.forEach((f, i) => (f.q = P.flat[i].slice()));
  }
  head(name, turn) { this.goal = ready(name); this.toTurn = this.turn + near(this.turn, turn); }
  /** From the cat's frame to the bed's, and back. */
  out([x, y, z], a = this.turn) { const s = Math.sin(a), c = Math.cos(a); return [x * c - y * s, x * s + y * c, z]; }
  in([x, y, z], a = this.turn) { const s = Math.sin(a), c = Math.cos(a); return [x * c + y * s, -x * s + y * c, z]; }
  get turned() { return Math.abs(this.toTurn - this.turn) < 0.12; }
  get stepping() { return this.paws.some(f => f.k < 1); }

  step(dt) {
    this.soon = 1 - Math.exp(-14 * Math.max(dt, 1 / 60));
    const G = this.goal;
    // the body goes to its pose
    for (let i = 0; i < BONES.length; i++) {
      const a = this.aim[i], g = G.Q[i], s = dot(a, g) + a[3] * g[3] < 0 ? -1 : 1, k = 1 - Math.exp(-7 * dt); this.aim[i] = qn(a.map((v, j) => v + (g[j] * s - v) * k));
      const q = this.Q[i], e = qm(this.aim[i], [-q[0], -q[1], -q[2], q[3]]), f = (e[3] < 0 ? -2 : 2), w = this.W[i], p = PACE[i], c = 2 * SAGGY[i] * p; for (let j = 0; j < 3; j++) w[j] += (p * p * e[j] * f - c * w[j]) * dt; this.Q[i] = qn(qm([w[0] * dt / 2, w[1] * dt / 2, w[2] * dt / 2, 1], q));
    }
    this.busyFeet = ease(this.busyFeet || 0, this.stepping && G.up ? 1 : 0, 6, dt); this.vz += (21 * (G.z - this.busyFeet * 0.006 - this.z) - 9.0 * this.vz) * dt; this.z += this.vz * dt; this.vx += (19 * (G.x - this.x) - 8.4 * this.vx) * dt; this.x += this.vx * dt;
    const d = this.toTurn - this.turn, want = clamp(d * 2.6, -1.9, 1.9); this.vt = ease(this.vt, want, 4.5, dt); this.turn += this.vt * dt;
    // paws: which one has been left behind the most?
    const lead = clamp(this.vt * 0.24, -0.45, 0.45), air = this.paws.filter(f => f.k < 1).length; let worst = -1, far = G.pin ? 9 : 0.020;
    this.paws.forEach((f, i) => { const g = G.flat[i], s = dot(f.q, g) + f.q[3] * g[3] < 0 ? -1 : 1, k = 1 - Math.exp(-6 * dt); f.q = qn(f.q.map((v, j) => v + (g[j] * s - v) * k)); });   // a paw stays flat on the bed whatever the leg does
    this.paws.forEach((f, i) => {
      const at = this.out(G.paws[i], this.turn + (Math.abs(d) > 0.1 ? lead : d)); f.to = at; if (this.hold[i]) return;
      if (f.k < 1) { f.k = Math.min(1, f.k + dt / f.time); const u = smooth(f.k), e = Math.sin(Math.PI * f.k); if (f.k < 0.75) f.end = f.end.map((v, j) => ease(v, at[j], 9, dt)); f.p = f.from.map((v, j) => lerp(v, f.end[j], u)); f.lift = e * f.high; f.p[2] += f.lift; if (f.k >= 1) { f.lift = 0; f.down = 0.08; } return; }
      f.down = (f.down || 0) - dt; const r = Math.hypot(at[0] - f.p[0], at[1] - f.p[1]), over = r + (f.stuck || 0) * 2; f.p[2] = ease(f.p[2], at[2], 8, dt);
      if (!G.up && this.z < 0.0) { f.p = f.p.map((v, j) => ease(v, at[j], 3.4, dt)); return; }   // lying: they are drawn in under it
      if (r < 0.020 && !G.pin) { const k = 1 - Math.exp(-(Math.abs(this.vt) > 0.2 ? 0 : 2.2) * dt); f.p[0] += (at[0] - f.p[0]) * k; f.p[1] += (at[1] - f.p[1]) * k; }
      if (over > far && f.down < 0) { const other = this.paws[(i + 2) % 4]; if (other.k >= 1) { far = over; worst = i; } }   // never both of a pair at once
    });
    if (worst >= 0 && this.paws.every(f => f.k >= 1 || (air < 2 && f.k > 0.45))) { const f = this.paws[worst], r = Math.hypot(f.to[0] - f.p[0], f.to[1] - f.p[1]); Object.assign(f, { k: 0, from: f.p.slice(), end: f.to.slice(), time: 0.24 + Math.min(0.14, r * 1.3), high: 0.012 + Math.min(0.020, r * 0.22) }); }
    // the weight goes over the paws that are down
    let sx = 0, sy = 0; this.paws.forEach((f, i) => { if (f.k < 1) { sy += (i < 2 ? -1 : 1); sx += i % 2 ? -1 : 1; } }); this.sway[0] = ease(this.sway[0], sy * 0.006, 7, dt); this.sway[1] = ease(this.sway[1], sx * 0.004, 7, dt);
  }

  /** The bones' matrices now. extra: small turns laid on top, by bone; reach: places for paws to be instead, in the cat's frame */
  bones(extra, lean = [0, 0, 0]) {
    const Q = this.Q.map((q, i) => (extra[i] ? qm(q, qe(extra[i])) : q)), M = fk(Q), root = [this.x + lean[0] + this.sway[1], lean[1] + this.sway[0], this.z + lean[2]]; for (const m of M) { m[12] += root[0]; m[13] += root[1]; m[14] += root[2]; }
    // the tail lies on the bed, never in it
    for (let i = IX.t0; i <= IX.t6; i++) { const [, , h, t, , r1] = BONES[i], a = apply(M[i], h), b = apply(M[i], t), low = r1 - 0.001 - b[2]; if (low > 0) { const d = sub(b, a), l = len(d), z = clamp(d[2] + low, -l, l), flat = Math.hypot(d[0], d[1]) || 1e-6, k = Math.sqrt(Math.max(0, l * l - z * z)) / flat, m = about(between(d, [d[0] * k, d[1] * k, z]), a); for (let j = i; j <= IX.t6; j++) M[j] = mul(m, M[j]); } }
    FEET.forEach(([a, b, c], i) => {
      const f = this.paws[i], hold = this.hold[i]; let toe = this.in(f.p); if (hold) toe = toe.map((v, j) => lerp(v, hold.p[j], hold.w));
      let C = about(extra[c] ? qm(f.q, qe(extra[c])) : f.q, BONES[c][2], apply(M[c], BONES[c][2])); const bend = f.lift * 26 + (hold?.flat ? hold.bend * hold.w : 0); if (bend) { const h = apply(C, BONES[c][2]), ax = apply(C, plus(BONES[c][2], [0, 1, 0])); const n = sub(ax, h); C = mul(about([n[0] * Math.sin(bend / 2), n[1] * Math.sin(bend / 2), n[2] * Math.sin(bend / 2), Math.cos(bend / 2)], h), C); }
      const S = apply(M[a], BONES[a][2]), E = apply(M[a], BONES[a][3]), H0 = apply(M[c], BONES[c][2]), L1 = len(sub(E, S)), L2 = len(sub(H0, E)), most = (L1 + L2) * 0.997, least = Math.abs(L1 - L2) + 0.012; let A, B, H;
      for (let pass = hold && !hold.flat ? 0 : 2; pass < 3; pass++) {
        const v = sub(apply(C, BONES[c][3]), apply(C, BONES[c][2])); H = sub(toe, v); let n = sub(H, S), r = len(n); f.stuck = Math.max(0, r - most); const rr = clamp(r, least, most); if (rr !== r) { H = plus(S, n, rr / r); r = rr; } n = n.map(q => q / len(n));
        // the elbow (or knee) keeps to the side the pose has it on
        const pole = sub(E, S); let side = plus(pole, n, -dot(pole, n)); if (len(side) < 1e-4) side = [0.01, 0, 0]; side = side.map(q => q / (len(side) || 1)); if (f.side) { side = side.map((q, j) => lerp(f.side[j], q, this.soon)); side = plus(side, n, -dot(side, n)); const l = len(side) || 1; side = side.map(q => q / l); } f.side = side; const x = (L1 * L1 - L2 * L2 + r * r) / (2 * r), y = Math.sqrt(Math.max(0, L1 * L1 - x * x)), K = plus(plus(S, n, x), side, y);
        A = mul(about(between(sub(E, S), sub(K, S)), S), M[a]); B = mul(about(between(sub(H0, E), sub(H, K)), E, K), M[b]);
        if (hold && !hold.flat) { const q = qm(turnOf(B), qe([0, hold.bend, 0])), g = f.q, s = dot(q, g) + q[3] * g[3] < 0 ? -1 : 1; C = about(qn(g.map((v, j) => lerp(v, q[j] * s, hold.w))), BONES[c][2]); }   // a raised paw goes with its arm
      }
      M[a] = A; M[b] = B; const h = apply(C, BONES[c][2]); C[12] += H[0] - h[0]; C[13] += H[1] - h[1]; C[14] += H[2] - h[2]; M[c] = C;
    });
    return M;
  }
}
