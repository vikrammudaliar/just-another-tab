// What moves about on the dunes: someone walking a crest, trees on the ridges, a caravan now and then. All of it is
// drawn dark against the sand, stands on the field of heights and passes behind the dunes in front.

const TAU = Math.PI * 2;

/** Runs draw() with everything hidden by nearer dunes cut away. */
export function behind(g, d, k, x0, x1, draw) {
  const f = d.front[k], a = Math.max(0, Math.floor(d.colOf(x0))), b = Math.min(d.C - 1, Math.ceil(d.colOf(x1)));
  if (b <= a) return;
  g.save(); g.beginPath(); g.moveTo(d.pxOf(a), -10);
  for (let c = a; c <= b; c++) g.lineTo(d.pxOf(c), f[c]);
  g.lineTo(d.pxOf(b), -10); g.closePath(); g.clip(); draw(); g.restore();
}
/** Where a crest is at x on the screen, a little smoothed so nothing walking it jolts; seen: whether it shows there. */
export function onCrest(d, k, x) {
  const c = d.colOf(x), i = Math.floor(c), a = d.crest[k]; let y = 0, n = 0;
  for (let j = i - 3; j <= i + 4; j++) if (a[j] < 1e4) { const w = 4.2 - Math.abs(j - c); y += a[j] * w; n += w; }
  if (!n) return null;
  y /= n; const row = d.crestRow[k][Math.max(0, Math.min(d.C - 1, i))];
  return { y, Z: d.Z[row], X: ((x - d.W / 2) / d.H) * d.Z[row], seen: d.front[k][Math.max(0, Math.min(d.C - 1, i))] - y };
}
const crestY = (d, k, x, wide) => { let y = 0, n = 0; const c = d.colOf(x), w = Math.max(2, d.colOf(wide) - d.colOf(0)); for (let i = Math.ceil(c - w); i < c + w; i++) { const v = d.crest[k][Math.max(0, Math.min(d.C - 1, i))], q = w - Math.abs(i - c); if (v < 1e4) { y += v * q; n += q; } } return n ? y / n : null; };
const pad = typeof document === 'undefined' ? null : document.createElement('canvas');
/**
 * The shadow of whatever draw() draws, h tall with its feet at the origin: the same shape, laid down over the sand away
 * from the light. It leans with the crest as a whole, not with every ripple under it, so it glides as its owner walks.
 */
function shadow(g, d, k, x, y, h, L, alpha, draw) {
  const S = 72, w = pad; w.width = S * 2; w.height = S + 12; const q = w.getContext('2d'), u = S / (h * 1.12);
  q.setTransform(u, 0, 0, u, S, S); q.fillStyle = q.strokeStyle = '#180a14'; draw(q);
  const long = Math.min(1.5, 0.62 / Math.max(0.3, L[1])), dir = L[0] > 0 ? -1 : 1, far = crestY(d, k, x + dir * long * h, h), here = crestY(d, k, x, h), lie = far == null || here == null ? 0 : Math.max(-0.3, Math.min(0.7, (far - here) / (long * h)));
  const a = Math.max(0, Math.floor(d.colOf(x - h * 3.5))), b = Math.min(d.C - 1, Math.ceil(d.colOf(x + h * 3.5))); if (b <= a) return;
  g.save(); g.beginPath(); g.moveTo(d.pxOf(a), d.H + 9); for (let c = a; c <= b; c++) g.lineTo(d.pxOf(c), Math.min(d.H + 9, d.crest[k][c] + 0.5)); g.lineTo(d.pxOf(b), d.H + 9); g.closePath(); g.clip();   // only on its own dune, never on what is behind
  g.globalAlpha *= alpha; g.imageSmoothingQuality = 'high'; g.translate(x, y); g.transform(1, lie * dir, -dir * long, -(0.4 + lie * long), 0, 0); g.scale(1 / u, 1 / u); g.drawImage(w, -S, -S); g.restore();
}

/** Someone in a long robe, h tall, feet at the origin, facing right. */
function person(g, h, step, lean = 0) {
  const s = Math.sin(step);
  g.lineCap = 'round'; g.lineWidth = h * 0.09;
  for (const q of [s, -s]) { g.beginPath(); g.moveTo(0, -h * 0.4); g.quadraticCurveTo(q * h * 0.07, -h * 0.2, q * h * 0.15, -Math.max(0, -Math.cos(step) * q) * h * 0.04); g.stroke(); }
  g.save(); g.rotate(lean);
  g.beginPath(); g.moveTo(-h * 0.075, -h * 0.8); g.quadraticCurveTo(0, -h * 0.87, h * 0.08, -h * 0.79); g.quadraticCurveTo(h * 0.12, -h * 0.5, h * 0.13 + s * h * 0.02, -h * 0.2); g.lineTo(-h * 0.17 - Math.abs(s) * h * 0.03, -h * 0.18); g.quadraticCurveTo(-h * 0.13, -h * 0.55, -h * 0.075, -h * 0.8); g.fill();
  g.beginPath(); g.ellipse(h * 0.015, -h * 0.91, h * 0.07, h * 0.085, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(-h * 0.07, -h * 0.93); g.quadraticCurveTo(-h * 0.2 - s * h * 0.03, -h * 0.8, -h * 0.24, -h * 0.66 + s * h * 0.03); g.quadraticCurveTo(-h * 0.12, -h * 0.72, 0, -h * 0.8); g.fill();   // the end of a scarf
  g.lineWidth = h * 0.028; g.beginPath(); g.moveTo(h * 0.2 + s * h * 0.05, -h * 0.75); g.lineTo(h * 0.25 - s * h * 0.05, 0); g.stroke();   // a staff
  g.lineWidth = h * 0.06; g.beginPath(); g.moveTo(h * 0.05, -h * 0.7); g.lineTo(h * 0.21, -h * 0.56); g.stroke();
  g.restore();
}
/** A camel, h tall at the head, feet at the origin, facing right; loaded or not. */
function camel(g, h, step, load) {
  const bob = Math.sin(step * 2) * h * 0.01; g.save(); g.translate(0, bob);
  g.lineCap = g.lineJoin = 'round';
  for (const [x, ph, back] of [[-0.25, 0, 1], [0.2, 0.6, 0], [-0.2, Math.PI, 1], [0.25, Math.PI + 0.6, 0]]) {
    const s = Math.sin(step + ph), up = Math.max(0, Math.cos(step + ph)) * 0.05;
    const kx = x + s * 0.05 + (back ? -0.02 : 0.02), fx = x + s * 0.12;
    g.lineWidth = h * 0.062; g.beginPath(); g.moveTo(x * h, -0.48 * h); g.lineTo(kx * h, -0.26 * h); g.stroke();
    g.lineWidth = h * 0.036; g.beginPath(); g.moveTo(kx * h, -0.26 * h); g.lineTo(fx * h, (-up - 0.015) * h - bob); g.lineTo((fx + 0.035) * h, (-up - 0.012) * h - bob); g.stroke();
  }
  g.beginPath(); g.moveTo(-0.36 * h, -0.5 * h);
  for (const p of [[-0.37, -0.66, -0.24, -0.7], [-0.12, -0.74, -0.05, -0.9], [0.0, -0.97, 0.06, -0.88], [0.12, -0.72, 0.24, -0.66], [0.36, -0.6, 0.42, -0.7], [0.47, -0.84, 0.46, -0.93], [0.48, -1.01, 0.56, -0.99], [0.66, -0.97, 0.69, -0.92], [0.7, -0.87, 0.6, -0.87], [0.55, -0.87, 0.54, -0.8], [0.53, -0.58, 0.4, -0.49], [0.3, -0.43, 0.2, -0.43], [0.0, -0.37, -0.2, -0.45], [-0.32, -0.42, -0.36, -0.5]]) g.quadraticCurveTo(p[0] * h, p[1] * h, p[2] * h, p[3] * h);
  g.fill();
  g.lineWidth = h * 0.02; g.beginPath(); g.moveTo(-0.355 * h, -0.62 * h); g.quadraticCurveTo(-0.43 * h, -0.5 * h, -0.4 * h + Math.sin(step) * h * 0.02, -0.36 * h); g.stroke();
  if (load) { g.fillStyle = load; g.beginPath(); g.moveTo(-0.17 * h, -0.76 * h); g.quadraticCurveTo(0, -1.05 * h, 0.17 * h, -0.74 * h); g.lineTo(0.15 * h, -0.5 * h); g.lineTo(-0.15 * h, -0.5 * h); g.fill(); }
  g.restore();
}

/** Someone on their way along a crest, turning back at the edges or where the dune is hidden. */
export class Walker {
  constructor(d, k, r) { this.k = k; this.r = r; this.dir = r() < 0.5 ? -1 : 1; this.step = 0; this.pause = 0; this.x = d.W * (0.3 + r() * 0.4); this.turn = this.dir; this.place(d); }
  // a stretch of crest that can be seen
  place(d) { for (let i = 0; i < 40; i++) { const x = d.W * (0.12 + this.r() * 0.76), c = onCrest(d, this.k, x); if (c && c.seen > d.H * 0.05) { this.x = x; return; } } }
  update(dt, d, hurry) {
    this.turn += (this.dir - this.turn) * Math.min(1, dt * 5);
    if (this.pause > 0) { this.pause -= dt; return; }
    const v = d.H * 0.0125 * hurry; this.x += this.dir * v * dt; this.step += dt * 5.2 * hurry;
    const c = onCrest(d, this.k, this.x + this.dir * d.H * 0.02);
    if (this.x < d.W * 0.03 || this.x > d.W * 0.97 || !c || c.seen < d.H * 0.012) { this.dir = this.x < d.W * 0.03 ? 1 : this.x > d.W * 0.97 ? -1 : -this.dir; this.x += this.dir * 2; }
    else if (this.r() < dt / 40) this.pause = 3 + this.r() * 5;   // stops to look
  }
  draw(g, d, L, ink, night, windy) {
    const c = onCrest(d, this.k, this.x); if (!c) return;
    const h = Math.max(13, (d.H * 0.052) / c.Z ** 0.6);
    behind(g, d, this.k, this.x - h * 5, this.x + h * 5, () => {
      const figure = q => { q.scale(this.turn || 0.01, 1); person(q, h, this.pause > 0 ? 0.4 : this.step, windy * 0.18); };
      shadow(g, d, this.k, this.x, c.y + h * 0.02, h, L, night ? 0.35 : 0.42, figure);
      g.save(); g.translate(this.x, c.y + h * 0.02); g.fillStyle = g.strokeStyle = ink; figure(g); g.restore();
    });
  }
}

/** A line of camels and their driver, crossing the screen once. */
export class Caravan {
  constructor(d, k, r) { this.k = k; this.dir = r() < 0.5 ? -1 : 1; this.n = 4 + Math.floor(r() * 3); this.h = Math.max(20, (d.H * 0.075) / d.rows[k].z ** 0.6); this.x = this.dir > 0 ? -10 : d.W + 10; this.step = 0; this.loads = Array.from({ length: this.n }, () => r()); }
  update(dt, d) { this.x += this.dir * dt * d.H * 0.024; this.step += dt * 3.1; const tail = this.x - this.dir * this.h * 1.75 * (this.n + 1); return this.dir > 0 ? tail < d.W + 20 : tail > -20; }
  draw(g, d, L, ink, night, windy, cloth) {
    for (let i = 0; i <= this.n; i++) {
      const x = this.x - this.dir * this.h * (i ? 0.35 + i * 1.6 : 0), c = onCrest(d, this.k, x); if (!c || x < -60 || x > d.W + 60) continue;
      const a = crestY(d, this.k, x - this.h * 0.4, this.h * 0.4), b = crestY(d, this.k, x + this.h * 0.4, this.h * 0.4), tilt = a != null && b != null ? Math.atan2(b - a, this.h * 0.8) * 0.7 : 0, y = c.y * 0.4 + crestY(d, this.k, x, this.h * 0.35) * 0.6;
      behind(g, d, this.k, x - this.h * 4, x + this.h * 4, () => {
        const beast = q => { q.rotate(tilt); q.scale(this.dir, 1); if (i) camel(q, this.h, this.step + i * 1.3, null); else person(q, this.h * 0.78, this.step * 1.5); };
        shadow(g, d, this.k, x, y + this.h * 0.03, this.h, L, night ? 0.3 : 0.36, beast);
        g.save(); g.translate(x, y + this.h * 0.03); g.rotate(tilt); g.scale(this.dir, 1); g.fillStyle = g.strokeStyle = ink;
        if (i) camel(g, this.h, this.step + i * 1.3, this.loads[i - 1] < 0.7 ? cloth[i % cloth.length] : null); else person(g, this.h * 0.78, this.step * 1.5);
        g.restore();
      });
    }
  }
}

/** Small stands of trees on the crests, each drawn once and swayed. */
export class Trees {
  constructor(d, kind, bloom, r) {
    this.kind = kind; this.list = [];
    for (const k of [2, 3, 1]) {
      const n = k === 1 ? 1 : 1 + Math.floor(r() * 2);
      for (let s = 0, tries = 0; s < n && tries < 40; tries++) {
        const x = d.W * (0.06 + r() * 0.88), c = onCrest(d, k, x);
        if (!c || c.seen < d.H * 0.03 || this.list.some(t => Math.abs(t.x - x) < d.W * 0.12)) continue;
        const m = 2 + Math.floor(r() * 3);
        for (let i = 0; i < m; i++) this.list.push({ k, x: x + (i - m / 2) * d.H * (0.02 + r() * 0.014) / c.Z ** 0.5, h: (d.H * (0.05 + r() * 0.03)) / c.Z ** 0.55, ph: r() * TAU, img: this.tree(kind, bloom, r) });
        for (const q of this.list) if (!q.shade) { q.shade = document.createElement('canvas'); q.shade.width = q.shade.height = 128; const x = q.shade.getContext('2d'); x.drawImage(q.img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#180a14'; x.fillRect(0, 0, 128, 128); }
        s++;
      }
    }
    this.list.sort((a, b) => b.k - a.k);
  }
  tree(kind, bloom, r) {
    const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
    g.translate(S / 2, S); g.strokeStyle = g.fillStyle = kind === 'pine' ? '#1d1a18' : '#33201f'; g.lineCap = 'round';
    g.lineWidth = 4.5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo((r() - 0.5) * 10, -50, 0, -104); g.stroke();
    if (kind === 'pine') {   // layered boughs, each a cloud of needles
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
        const y = -34 - i * 9.6, w = (44 - i * 4) * (0.6 + r() * 0.5);
        g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, y + 7); g.lineTo(s * w * 0.8, y); g.stroke();
        for (let j = 0; j < 26; j++) { const u = r(); g.beginPath(); g.ellipse(s * w * u, y - r() * 6 - (1 - u) * 3, 2 + r() * 4, 1.4 + r() * 1.8, 0, 0, TAU); g.fill(); }
      }
    } else {
      const tips = [];
      const bough = (x, y, a, len, w) => { const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (w > 1.1) for (const q of [-0.5, 0.45]) bough(X, Y, a + q + (r() - 0.5) * 0.4, len * 0.74, w * 0.62); tips.push([X, Y]); };
      g.clearRect(-S / 2, -S, S, 60); for (const a of [-2.3, -1.55, -0.85]) bough(0, -52, a, 24, 3.6);
      for (const [x, y] of tips) for (let j = 0; j < 9; j++) { g.fillStyle = bloom[Math.floor(r() * bloom.length)]; g.globalAlpha = 0.75 + r() * 0.25; g.beginPath(); g.arc(x + (r() - 0.5) * 22, y + (r() - 0.5) * 17, 1.8 + r() * 3.6, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    return c;
  }
  draw(g, d, L, t, wind, night) {
    for (const q of this.list) {
      const c = onCrest(d, q.k, q.x); if (!c) continue;
      behind(g, d, q.k, q.x - q.h * 4, q.x + q.h * 4, () => {
        shadow(g, d, q.k, q.x, c.y + q.h * 0.05, q.h, L, night ? 0.25 : 0.32, w => w.drawImage(q.shade, -q.h / 2, -q.h, q.h, q.h));
        g.save(); g.translate(q.x, c.y + q.h * 0.05); g.transform(1, 0, -(Math.sin(t * 1.1 + q.ph) * 0.03 + wind * 0.22 + Math.sin(t * 7 + q.ph) * wind * 0.05), 1, 0, 0); g.drawImage(q.img, -q.h / 2, -q.h, q.h, q.h);
        if (night) { g.globalAlpha = 0.45; } g.restore();
      });
    }
  }
}
