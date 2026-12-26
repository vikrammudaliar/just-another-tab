// Two of the rarer sights on the dunes: a mirage that trembles on the hot sand and is gone, and a
// tornado that wanders from dune to dune, taking up the sand of each and letting it fall.

import { behind } from './life.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

/** The widest, flattest stretch of open sand on one of the nearer dunes. */
function hollow(d, r) {
  let best = null, score = -1e9;
  for (let i = 0; i < 260; i++) {
    const x = d.W * (0.12 + r() * 0.76), k = 1 + Math.floor(r() * 3), c = Math.round(d.colOf(x)), top = d.crest[k][c], end = Math.min(d.H * 0.88, d.front[k][c]); if (top > 1e4 || end - top < d.H * 0.05) continue;
    const y = top + (end - top) * (0.35 + r() * 0.35), w = d.H * 0.13, p = d.pick(x, y), a = d.pick(x - w, y - w * 0.2), b = d.pick(x + w, y - w * 0.2), m = d.pick(x, y - w * 0.32); if (!p || p.k !== k) continue;
    let s = Math.min(end - y, y - top, d.H * 0.06) * 2 - (a?.k === k ? 0 : 120) - (b?.k === k ? 0 : 120) - (m?.k === k ? 0 : 120) - (a && b ? Math.abs(a.j - p.j) + Math.abs(b.j - p.j) : 80) * 0.5 - Math.abs(x / d.W - 0.5) * 20;
    if (s > score) { score = s; best = { x, y, k, z: p.Z }; }
  }
  return best;
}

/** A mirage: a sheet of sky lying on hot sand, with the dunes behind upside down in it and palms that are not there,
 *  all of it trembling. It never quite touches the ground, and goes when it is looked at too closely. */
export class Mirage {
  constructor(d, r) {
    this.at = hollow(d, r); this.age = 0; this.life = 36; if (!this.at) { this.age = 99; return; }
    this.w = d.H * 0.33 / this.at.z ** 0.35; this.deep = this.w * 0.105;   // half as wide, and half as deep, as the sheet
    const w = this.w, frond = () => Array.from({ length: 10 }, (_, j) => [(j / 9) * Math.PI * 1.24 - 0.12 * Math.PI + (r() - 0.5) * 0.16, 0.34 + r() * 0.1]), mid = (r() - 0.5) * 0.5;
    this.palms = Array.from({ length: 7 }, (_, i) => ({ x: w * (mid + (i / 6 - 0.5) * 0.75 + (r() - 0.5) * 0.08), h: w * (0.24 + r() * 0.2), lean: (r() - 0.5) * 0.6, ph: r() * TAU, fronds: frond() }));
    this.tall = w * 0.56; this.ph = r() * TAU;
    this.trees = document.createElement('canvas'); this.sheet = document.createElement('canvas'); this.key = '';
  }
  /** near: the pointer has come close to it */
  update(dt, near) { this.age += dt; if (near && this.age > 5) this.age = Math.max(this.age, this.life - 3); return this.age < this.life; }
  covers(x, y) { return this.at && Math.abs(x - this.at.x) < this.w * 0.8 && Math.abs(y - this.at.y + this.deep) < this.deep * 2.4; }
  palm(g, p, t, wind, flip = 1) {
    const h = p.h, tx = p.lean * h + Math.sin(t * 0.9 + p.ph) * h * 0.02 + wind * h * 0.06, ty = -h * flip;
    g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8, at = u => [tx * u * u, ty * u]; g.lineWidth = h * (0.062 - 0.03 * a); g.beginPath(); g.moveTo(...at(a)); g.lineTo(...at(b)); g.stroke(); }
    for (const [a, l] of p.fronds) {
      const sway = Math.sin(t * 1.4 + p.ph + a * 2) * 0.05 + wind * 0.12, L = l * h * 1.15, dx = Math.cos(a - sway), dy = -Math.sin(a - sway), ex = tx + dx * L, ey = ty + (dy * L * 0.6 + L * 0.42) * flip, mx = tx + dx * L * 0.55, my = ty + (dy * L * 0.75 - L * 0.12) * flip;
      g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my - h * 0.025 * flip, ex, ey); g.quadraticCurveTo(mx, my + h * 0.075 * flip, tx, ty); g.fill();
    }
  }
  /** @param {CanvasImageSource} land the dunes as drawn, to be seen upside down in it
   *  @param {{sky: string, glow: string, ghost: string}} c the colours for this light */
  draw(g, d, t, land, px, c) {
    if (!this.at || this.age >= this.life) return;
    const { x, y, k } = this.at, { w, deep, tall } = this, show = smooth(this.age / 5) * smooth((this.life - this.age) / 3), x0 = x - w, top = y - deep;
    const T = this.trees, S = this.sheet, key = c.ghost + px + w;
    if (this.key !== key) {   // the palms stay as they are; only the air moves
      this.key = key; T.width = Math.ceil(w * 2 * px); T.height = Math.ceil(tall * px); S.width = T.width; S.height = Math.ceil(deep * 2 * px);
      const q = T.getContext('2d'); q.scale(px, px); q.strokeStyle = q.fillStyle = c.ghost;
      for (const p of this.palms) { q.save(); q.translate(w + p.x, tall); this.palm(q, p, 0, 0); q.restore(); }
      q.globalCompositeOperation = 'destination-out'; const m = q.createLinearGradient(0, tall * 0.8, 0, tall); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,0.9)'); q.fillStyle = m; q.fillRect(0, 0, w * 2, tall);
    }
    // what lies in it: the sky, with the far dunes and the palms hanging down from its farther edge
    const q = S.getContext('2d'); q.setTransform(px, 0, 0, px, 0, 0); q.globalAlpha = 1;
    const sky = q.createLinearGradient(0, 0, 0, deep * 2); sky.addColorStop(0, c.sky); sky.addColorStop(1, c.glow); q.fillStyle = sky; q.fillRect(0, 0, w * 2, deep * 2);
    q.save(); q.scale(1, -1); q.globalAlpha = 0.5;
    const lw = land.width / d.W, up = d.H * 0.24; q.drawImage(land, Math.max(0, x0) * lw, Math.max(0, top - up) * lw, w * 2 * lw, up * lw, Math.max(0, -x0), -deep * 1.9, w * 2, deep * 1.9);
    q.restore(); const pale = q.createLinearGradient(0, 0, 0, deep * 1.7); pale.addColorStop(0, `${c.glow}00`); pale.addColorStop(1, `${c.glow}d8`); q.globalAlpha = 1; q.fillStyle = pale; q.fillRect(0, 0, w * 2, deep * 2);
    q.save(); q.scale(1, -1); q.globalAlpha = 0.75; q.drawImage(T, 0, -deep * 1.5, w * 2, deep * 1.5); q.restore();
    const step = Math.max(1, Math.round(d.H / 700));
    behind(g, d, k, x0 - 8, x + w + 8, () => {
      g.save();
      // the palms, standing a little clear of the sand
      g.globalAlpha = show * 0.62; const base = top + deep * 0.25;
      for (let v = 0; v < tall; v += step) { const s = v / tall, off = (Math.sin(v * 0.33 + t * 6.1) * 0.5 + Math.sin(v * 0.11 - t * 3.3 + this.ph)) * w * (0.003 + 0.007 * s); g.drawImage(T, 0, v * px, T.width, step * px, x0 + off, base - tall + v, w * 2, step + 0.3); }
      // the sheet itself, in slivers that slide past one another; it lies on this dune only
      g.beginPath(); const a = clamp(Math.floor(d.colOf(x0)), 0, d.C - 1), b = clamp(Math.ceil(d.colOf(x + w)), 0, d.C - 1);
      g.moveTo(d.pxOf(a), y + deep * 3); for (let i = a; i <= b; i += 2) g.lineTo(d.pxOf(i), Math.min(y + deep * 3, d.crest[k][i] + deep * 0.2)); g.lineTo(d.pxOf(b), y + deep * 3); g.closePath(); g.clip();
      for (let v = 0; v < deep * 2; v += step) {
        const u = v / deep - 1, wide = Math.sqrt(Math.max(0, 1 - u * u)), n = Math.floor(v / (step * 2)), jag = Math.sin(n * 2.4 + t * 1.1) * 0.5 + Math.sin(n * 5.3 - t * 1.9) * 0.5;
        const off = Math.sin(v * 0.6 + t * 4.2) * w * 0.006 + Math.sin(n * 1.7 + t * 1.3) * w * 0.008;
        const strip = (from, to, alpha) => { const l = clamp(from, -1, 1), h = clamp(to, -1, 1); if (h - l < 0.01) return; g.globalAlpha = show * alpha; g.drawImage(S, (l + 1) * w * px, v * px, (h - l) * w * px, step * px, x + l * w + off, top + v, (h - l) * w, step + 0.3); };
        const l = -wide * (0.84 + 0.1 * jag), h = wide * (0.84 + 0.1 * Math.sin(n * 3.1 - t * 1.4));
        strip(l - 0.05, h + 0.05, 0.35); strip(l, h, 0.9);
        if (n % 3 === 0) { strip(l - 0.17 - 0.05 * jag, l - 0.07, 0.5); strip(h + 0.07, h + 0.16 - 0.05 * jag, 0.5); }   // and some that have come loose
      }
      g.restore();
    });
  }
}

export class Tornado {
  /** It crosses the scene from one side to the other and from the far dunes to the near ones, or the other way. */
  constructor(d, r) {
    this.dir = r() < 0.5 ? 1 : -1; this.x = this.dir > 0 ? -d.H * 0.08 : d.W + d.H * 0.08; this.way = r() < 0.5 ? [4, 3, 2, 1] : [1, 2, 3, 4]; this.k = this.way[0];
    this.age = 0; this.foot = null; this.ph = r() * TAU; this.tall = 0; this.past = [[0, this.k]];   // which dune it stood on, and since when
    this.motes = Array.from({ length: 2400 }, () => ({ u: r(), a: Math.floor(r() * 4) * TAU / 4 + (r() + r() - 1) * 0.75, v: 0.6 + r() * 0.8, m: r() < 0.75 ? 0.86 + r() * 0.2 : 0.3 + r() * 1.1, s: r(), k: this.k }));
  }
  update(dt, d, r, lift) {
    this.age += dt; this.x += this.dir * dt * d.W * 0.036 * (1 + 0.45 * Math.sin(this.age * 0.7 + this.ph));
    const x = clamp(this.x, 0, d.W), c = clamp(Math.round(d.colOf(x)), 2, d.C - 3), u = clamp((this.dir > 0 ? x : d.W - x) / d.W, 0, 0.9999) * this.way.length;
    // it stays on one dune for a while, then goes over the crest between it and the next
    const n = Math.floor(u), a = this.way[Math.max(0, u % 1 < 0.5 ? n - 1 : n)], b = this.way[Math.min(this.way.length - 1, u % 1 < 0.5 ? n : n + 1)], e = smooth(((u + 0.5) % 1 - 0.22) / 0.56);
    const on = k => { const top = d.crest[k][c], end = Math.min(d.H, d.front[k][c]); return top > 1e4 ? d.H * 0.7 : top + clamp(end - top, d.H * 0.01, d.H * 0.13) * 0.45; };
    const y = on(a) + (on(b) - on(a)) * e, z = d.rows[a].z + (d.rows[b].z - d.rows[a].z) * e, near = Math.min(a, b), far = Math.max(a, b);
    this.foot = this.foot == null ? y : this.foot + (y - this.foot) * Math.min(1, dt * 3); this.tall = d.H * 0.42 * (2.25 / z) ** 0.5;
    const k = this.foot >= d.crest[near][c] ? near : far; if (k !== this.k) { this.k = k; this.past.unshift([this.age, k]); }
    // sand goes in at the foot in the colour of the dune it stands on, and keeps it all the way up
    for (const p of this.motes) { p.u += dt * 0.2 * p.v; if (p.u > 1) { p.u -= 1; p.k = this.k; } }
    if (this.x > 0 && this.x < d.W && this.foot < d.front[this.k][c]) lift(this.x, this.foot, dt);
    return this.dir > 0 ? this.x < d.W + d.H * 0.25 : this.x > -d.H * 0.25;
  }
  // the dune whose sand is u of the way up by now
  sandAt(u) { const when = this.age - u * 5; return (this.past.find(([at]) => at <= when) || this.past.at(-1))[1]; }
  // its middle and its width, u of the way up
  spine(u, t) { return [this.x + Math.sin(u * 3.2 - t * 1.5 + this.ph) * this.tall * 0.055 * u + this.dir * this.tall * 0.16 * u * u, this.foot - u * this.tall, this.tall * (0.022 + 0.05 * u + 0.13 * u ** 2.6)]; }
  /** @param {(k: number) => string[]} tones the sand of a dune: shaded, middling and lit */
  draw(g, d, t, tones, L) {
    const w = this.tall * 0.5, clear = c => c.replace('rgb(', 'rgba(').replace(')', ',0)'); const all = [0, 1, 2, 3, 4, 5].map(k => tones(k).map(c => `rgb(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))})`));
    behind(g, d, this.k, this.x - w, this.x + w, () => {
      // the body: soft bands of dust, thinning toward the top, darker on the side away from the light
      const n = 46, side = L[0] > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const u = i / n, [x, y, b] = this.spine(u, t), a = 0.4 * (1 - u) ** 0.8 * Math.min(1, u * 9 + 0.35), h = this.tall / n * 1.5, tones = all[this.sandAt(u)];
        const q = g.createLinearGradient(x - b, 0, x + b, 0); q.addColorStop(0, clear(tones[side > 0 ? 0 : 2])); q.addColorStop(side > 0 ? 0.3 : 0.7, tones[0]); q.addColorStop(side > 0 ? 0.75 : 0.25, tones[1]); q.addColorStop(1, clear(tones[side > 0 ? 2 : 0]));
        g.globalAlpha = a; g.fillStyle = q; g.beginPath(); g.ellipse(x, y, b, h, 0, 0, TAU); g.fill();
      }
      // the sand winding up it, the far side fainter
      for (const near of [false, true]) for (const k of new Set(this.motes.map(p => p.k))) for (let s = 0; s < 3; s++) {
        g.fillStyle = all[k][s]; g.globalAlpha = near ? 0.9 : 0.4; g.beginPath();
        for (const p of this.motes) { if (p.k !== k) continue; const w = p.a - p.u * 9 + t * 6.5, z = Math.sin(w); if ((z > 0) !== near) continue; const cx = Math.cos(w), lit = cx * side > 0.35 ? 2 : cx * side < -0.35 ? 0 : 1; if (lit !== s || p.s < p.u * p.u * 0.5) continue; const [x, y, b] = this.spine(p.u, t); g.rect(x + cx * b * p.m, y + z * b * 0.2, 1 + p.s * 0.9 + Math.abs(z) * 1.6, 1 + p.s * 0.4); }
        g.fill();
      }
      // dust thrown up round its foot
      const tones = all[this.k];
      for (let i = 0; i < 9; i++) { const a = t * 2.4 + i * 0.7, r = this.tall * (0.05 + 0.03 * Math.sin(i * 2.3 + t)), x = this.x + Math.cos(a) * r, y = this.foot + Math.sin(a) * r * 0.25 - r * 0.2, q = g.createRadialGradient(x, y, 0, x, y, r); g.globalAlpha = 0.3; q.addColorStop(0, tones[1]); q.addColorStop(1, clear(tones[1])); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.globalAlpha = 1;
    });
  }
}
