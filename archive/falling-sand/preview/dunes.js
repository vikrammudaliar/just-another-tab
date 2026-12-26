// The lie of the land: six rows of dunes as a field of heights, seen in perspective. Each dune has a crest that wanders
// from side to side, peaks along it, and from every peak a spur that winds down toward the viewer, so one flank takes the
// light and the other falls into shade. The field is kept on a grid laid out evenly across the screen (columns) and into
// the distance (rows). Loose
// sand lies on top of it, moves only when it is steeper than sand will stand, and so shapes the land grain by grain.

export const FAR = 7.5, NEAR = 0.82, HORIZON = 0.46, EYE = 0.64, MARGIN = 0.08;
// each row of dunes, nearest first: how far off, and where on the screen its crest and its peaks come (from the top)
const ROWS = [[1.2, 0.9, 0.8], [1.66, 0.815, 0.705], [2.25, 0.74, 0.64], [3.05, 0.675, 0.59], [4.15, 0.625, 0.555], [5.6, 0.585, 0.527]];
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const SLOPE = 0.6;

export class Dunes {
  constructor(W, H, seed, fold) {
    this.W = W; this.H = H; this.fold = fold;
    this.C = Math.min(860, Math.max(260, Math.ceil(W * (1 + 2 * MARGIN) / 2.1))); this.R = 540;
    const { C, R } = this, r = rngOf(seed), n = C * R;
    this.data = new Float32Array(C * R * 4);   // height, which dune (its row), another sand over it, that sand's colour (and, as a fraction, how deep loose sand lies)
    this.base = new Float32Array(C * R); this.ids = new Float32Array(C * R);
    this.Z = Float32Array.from({ length: R }, (_, j) => NEAR * (FAR / NEAR) ** (j / (R - 1)));
    this.sand = new Float32Array(n); this.cover = new Float32Array(n); this.tint = new Uint8Array(n); this.moving = new Uint8Array(n);
    this.rough = Float32Array.from({ length: n }, () => 0.95 + 0.1 * r());   // no two places hold quite the same slope
    this.TC = (C >> 4) + 1; this.awake = new Uint8Array(this.TC * ((R >> 4) + 1)); this.changed = new Uint8Array(this.awake.length).fill(1);
    this.rows = ROWS.map(([z, y, py], k) => {
      const hgt = v => EYE - (v - HORIZON) * z, half = 1.35 * z, gap = k ? z - ROWS[k - 1][0] : 0.42, span = 0.52 * z;
      const n = Math.round((2 * half) / span), off = r();
      const peaks = Array.from({ length: n }, (_, i) => ({
        x: -half + ((i + 0.05 + 0.75 * r() + off * 0.3) / n) * 2 * half, a: (hgt(py) - hgt(y)) * (i % 2 ? 0.35 + 0.45 * r() : 0.85 + 0.4 * r()) + 0.02,
        lee: (0.2 + 0.12 * r()) * z, wind: (0.46 + 0.24 * r()) * z, s: (r() < 0.5 ? -1 : 1) * (0.13 + 0.15 * r()) * z, f: 2.2 + r() * 1.6, ph: r() * TAU, lean: (r() - 0.4) * 0.28 * z,
      }));
      return { z, gap, b: hgt(y), peaks, w1: 2.4 / z, w2: 5.1 / z, p1: r() * TAU, p2: r() * TAU, p3: r() * TAU };
    });
    for (let j = 0; j < R; j++) this.shape(j);
    this.lay(); this.outline();
  }
  xAt(c) { return ((c / (this.C - 1)) * (1 + 2 * MARGIN) - MARGIN - 0.5) * (this.W / this.H); }   // times the distance, the place on the ground
  colOf(px) { return ((px / this.W + MARGIN) / (1 + 2 * MARGIN)) * (this.C - 1); }
  pxOf(c) { return ((c / (this.C - 1)) * (1 + 2 * MARGIN) - MARGIN) * this.W; }
  rowOf(z) { return (Math.log(z / NEAR) / Math.log(FAR / NEAR)) * (this.R - 1); }
  yOf(h, z) { return (HORIZON + (EYE - h) / z) * this.H; }

  /** One row of the land itself, which never changes. */
  shape(j) {
    const { C, base, ids } = this, Z = this.Z[j], fold = this.fold;
    // only the dunes near this row count
    const near = this.rows.map((d, k) => [d, k]).filter(([d]) => Z < d.z + 1.1 * d.gap + 0.25 && Z > d.z - 1.75 * d.gap);
    const past = Math.min(5, this.rows.filter(d => Z >= d.z + 1.1 * d.gap + 0.25).length);
    const floor = -0.02 - 0.09 * (Z - 1) - Math.max(0, Z - 5.6) * 0.5;   // the hollows between them, deeper the farther off, so far crests stand clear
    for (let c = 0; c < C; c++) {
      const X = this.xAt(c) * Z;
      let h = floor, id = past;
      for (const [d, k] of near) {
        const wob = 0.5 * Math.sin(X * d.w1 + d.p1) + 0.3 * Math.sin(X * d.w2 + d.p2);
        const v = (d.z + 0.2 * d.gap * wob - Z) / d.gap;   // 0 on the crest, 1 about where the dune in front begins, less than 0 behind
        const run = v > 0 ? Math.max(0, 1 - v / 1.65) ** 1.55 : Math.max(0, 1 + v * 1.15) ** 1.3;
        // a dune's sand reaches a little way down behind its crest, and there the next one's begins
        if (k < 5) id = Math.max(id, Math.min(k + 1, k + 0.5 + (-v * d.gap - 0.42 * (this.rows[k + 1].z - d.z)) / (0.012 * Z)));
        if (run <= 0) continue;
        let p = 0;
        for (const q of d.peaks) {
          const w = Math.max(v, 0), sx = q.x + q.lean * w + q.s * Math.sin(w * q.f);
          let e = X - sx; e = e < 0 ? -e / q.wind : e / q.lee;
          e = Math.sqrt(e * e + 0.0009 + 0.07 * w * w) / (1 + 0.5 * w);
          if (e < 1) { const y = q.a * (1 - e) ** 2 * (1 + 0.75 * e) * (v > 0 ? Math.max(0, 1 - v / 1.8) ** 0.95 : run); p = smax(p, y, Math.min(0.012, y + 1e-6)); }
        }
        let y = floor + (d.b * (1 + 0.12 * Math.sin(X * d.w1 * 0.8 + d.p3)) - floor) * run + p;
        if (fold > 0.05) {   // drapery: soft waves running down from the crest, each with one steep side
          const s = X / d.z, u = s * 3.1 + 1.5 * Math.sin(s * 1.7 + d.p2) + v * 1.25 + 0.55 * Math.sin(v * 2.6 + s * 2.2 + d.p1), m = Math.min(1, Math.max(0, v + 0.12) * 2.2);
          const saw = q => { q -= Math.floor(q); const e = q < 0.66 ? q / 0.66 : (1 - q) / 0.34; return e * e * (3 - 2 * e); };
          y += fold * m * run * d.z * (0.026 * saw(u) + (k < 4 ? 0.011 : 0.005) * saw(u * 2.3 + v + 0.4 * Math.sin(s * 5 + d.p3)) + (k < 3 ? 0.004 : 0) * saw(u * 5.1 + 1.7 * v));
        }
        h = smax(h, y, 0.018);
      }
      const i = j * C + c; base[i] = j ? h : -1;   // the nearest row hangs below the edge of the screen, so no gap shows
      ids[i] = Math.max(0, id);
    }
  }
  /* ---------- loose sand ---------- */

  /** Sand comes to rest at a place on the grid: vol is how much higher it leaves one cell. colour -1 is the dune's own. */
  drop(c, j, vol, colour = -1) {
    c = Math.round(c); j = Math.round(j);
    if (c < 1 || j < 2 || c > this.C - 2 || j > this.R - 2) return;
    const i = j * this.C + c; this.sand[i] += vol; this.tinge(i, colour, vol / (0.002 * this.Z[j])); this.wake(c, j); this.moving[i] = 1;
  }
  // the colour on top: grains of another sand cover what lies there little by little, and are covered in turn
  tinge(i, colour, much) {
    const top = colour === 7 ? 0.38 : 1;   // the clock's sand only ever dusts a dune, it never paints it over
    if (colour < 0) this.cover[i] = Math.max(0, this.cover[i] - much);
    else if (this.tint[i] === colour || this.cover[i] <= 0) { this.tint[i] = colour; this.cover[i] = Math.min(top, this.cover[i] + much); }
    else { this.cover[i] -= much; if (this.cover[i] < 0) { this.tint[i] = colour; this.cover[i] = Math.min(top, -this.cover[i]); } }
  }
  wake(c, j) { this.awake[(j >> 4) * this.TC + (c >> 4)] = 3; this.changed[(j >> 4) * this.TC + (c >> 4)] = 1; }
  /**
   * One step of the sand: wherever it stands steeper than it can hold it lets go and runs to the lowest place beside
   * it, and once it is running it goes on until the slope is gentler. Only the tiles where something moves are looked at.
   * @param {(c: number, j: number, to: number, down: number) => void} [seen] told of some of the grains that run
   */
  settle(seen) {
    const { C, R, TC, base, sand, rough, moving, awake, Z, cover, tint } = this, du = ((1 + 2 * MARGIN) / (C - 1)) * (this.W / this.H), dv = Math.log(FAR / NEAR) / (R - 1), dg = Math.hypot(du, dv);
    const to = [-1, 1, -C, C, -C - 1, -C + 1, C - 1, C + 1], far = [du, du, dv, dv, dg, dg, dg, dg]; this.beat = (this.beat || 0) + 1; const flip = this.beat & 1;
    for (let q = 0; q < awake.length; q++) {
      const T = flip ? q : awake.length - 1 - q; if (!awake[T]) continue;
      awake[T]--;
      const c0 = (T % TC) << 4, j0 = Math.floor(T / TC) << 4, c1 = Math.min(C - 1, c0 + 16), j1 = Math.min(R - 1, j0 + 16);
      for (let j = Math.max(2, j0); j < j1; j++) for (let n = Math.max(1, c0); n < c1; n++) {
        const c = (flip ^ j) & 1 ? n : Math.max(1, c0) + c1 - 1 - n, i = j * C + c, s = sand[i]; if (s < 4e-6 * Z[j]) continue;
        const h = base[i] + s, z = Z[j]; let best = 0, at = -1;
        for (let k = 0; k < 8; k++) { const m = i + to[k], g = (h - base[m] - sand[m]) / (far[k] * z); if (g > best) { best = g; at = k; } }
        const hold = SLOPE * rough[i] * (moving[i] ? 0.93 : 1.12);
        if (best <= hold) { moving[i] = 0; continue; }
        const m = i + to[at], run = Math.min(s, (best - hold * 0.96) * far[at] * z * 0.45); if (run < 4e-6 * z) { moving[i] = 0; continue; }
        sand[i] = s - run; sand[m] += run; moving[m] = 1; moving[i] = 1;
        if (cover[i] > 0 || cover[m] > 0) { const u = Math.min(1, run / (0.0016 * z)); this.tinge(m, cover[i] > 0.3 ? tint[i] : -1, u * (cover[i] > 0.3 ? cover[i] : 0.5)); }
        const mc = c + (at === 0 || at === 4 || at === 6 ? -1 : at === 1 || at === 5 || at === 7 ? 1 : 0), mj = j + (at === 2 || at === 4 || at === 5 ? -1 : at === 3 || at > 5 ? 1 : 0);
        this.wake(c, j); this.wake(mc, mj);
        for (const [x, y] of [[c - 1, j], [c + 1, j], [c, j - 1], [c, j + 1]]) { const V = (y >> 4) * TC + (x >> 4); if (!awake[V]) awake[V] = 2; }
        if (seen && at !== 3) seen(c, j, mc - c, run / z);
      }
    }
  }
  /** Heights of the tiles that changed, ready to draw: the loose sand a little smoothed. Returns the rows, or null. */
  lay() {
    const { C, R, TC, changed, base, sand, data, ids, cover, tint, Z } = this; let lo = R, hi = -1;
    for (let T = 0; T < changed.length; T++) {
      if (!changed[T]) continue; changed[T] = 0;
      const c0 = Math.max(0, ((T % TC) << 4) - 2), j0 = Math.max(0, (Math.floor(T / TC) << 4) - 2), c1 = Math.min(C, c0 + 20), j1 = Math.min(R, j0 + 20); lo = Math.min(lo, j0); hi = Math.max(hi, j1 - 1);
      for (let j = j0; j < j1; j++) for (let c = c0; c < c1; c++) {
        const i = j * C + c, o = i * 4, l = c ? 1 : 0, r = c < C - 1 ? 1 : 0, d = j ? C : 0, u = j < R - 1 ? C : 0;
        const s = sand[i] * 0.25 + (sand[i - l] + sand[i + r] + sand[i - d] + sand[i + u]) * 0.125 + (sand[i - l - d] + sand[i + r - d] + sand[i - l + u] + sand[i + r + u]) * 0.0625;
        data[o] = base[i] + s; data[o + 1] = ids[i]; data[o + 2] = cover[i]; data[o + 3] = tint[i] + 0.98 * Math.min(1, s / (0.006 * Z[j]));
      }
    }
    return hi < 0 ? null : [lo, hi];
  }
  /** How much loose sand there is, and a way to let a little of all of it sink away. */
  amount() { let v = 0; for (let j = 0, i = 0; j < this.R; j++) { const z = 1 / this.Z[j]; for (let c = 0; c < this.C; c++, i++) v += this.sand[i] * z; } return v; }
  /** Takes over the loose sand of the same land drawn at another size. */
  adopt(d) {
    if (d.R !== this.R) return;
    for (let c = 0; c < this.C; c++) { const o = Math.round(((this.xAt(c) / (d.W / d.H) + 0.5 + MARGIN) / (1 + 2 * MARGIN)) * (d.C - 1)); if (o < 0 || o >= d.C) continue; for (let j = 0; j < this.R; j++) { const i = j * this.C + c, k = j * d.C + o; this.sand[i] = d.sand[k]; this.cover[i] = d.cover[k]; this.tint[i] = d.tint[k]; } }
    this.changed.fill(1);
  }
  /** Where each dune's edge lies on the screen, and what stands in front of it. */
  outline() {
    const { C, R, data } = this, n = ROWS.length;
    this.crest ||= Array.from({ length: n }, () => new Float32Array(C)); this.crestRow ||= Array.from({ length: n }, () => new Uint16Array(C));
    this.front ||= Array.from({ length: n + 1 }, () => new Float32Array(C));
    for (const a of this.crest) a.fill(1e5);
    for (let j = 0; j < R; j++) for (let c = 0, z = this.Z[j]; c < C; c++) {
      const o = (j * C + c) * 4, k = Math.round(data[o + 1]), y = this.yOf(data[o], z);
      if (y < this.crest[k][c]) { this.crest[k][c] = y; this.crestRow[k][c] = j; }
    }
    this.front[0].fill(this.H + 99);
    for (let k = 0; k < n; k++) for (let c = 0; c < C; c++) this.front[k + 1][c] = Math.min(this.front[k][c], this.crest[k][c]);
  }
  /** The top of the land in a column of the screen. */
  skyline(px) { return this.front[ROWS.length][clamp(Math.round(this.colOf(px)), 0, this.C - 1)]; }
  /** The sand seen at a point of the screen, or null for the sky. */
  pick(px, py) {
    const c = clamp(Math.round(this.colOf(px)), 0, this.C - 1);
    for (let j = 0; j < this.R; j++) { const h = this.data[(j * this.C + c) * 4], Z = this.Z[j]; if (this.yOf(h, Z) <= py) return { X: this.xAt(c) * Z, Z, y: h, c, j, k: Math.round(this.data[(j * this.C + c) * 4 + 1]) }; }
    return null;
  }
  heightAt(X, Z) {
    const j = clamp(Math.round(this.rowOf(Z)), 0, this.R - 1), c = clamp(Math.round((X / Z / (this.W / this.H) + 0.5 + MARGIN) / (1 + 2 * MARGIN) * (this.C - 1)), 0, this.C - 1);
    return this.data[(j * this.C + c) * 4];
  }
  project(X, h, Z) { return [this.W / 2 + (X / Z) * this.H, this.yOf(h, Z)]; }
}
