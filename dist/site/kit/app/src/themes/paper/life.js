// What passes through the paper coast: ships along the horizon, a whale that comes up between the waves to blow, dolphins
// that leap where the sea is clicked, and, rarely, something that seldom comes by: a sea serpent, a ghost ship with its
// lamps lit, or a great folded crane. All of it is cut paper: each piece a flat colour with its own soft shade and a
// thin lit edge, slipped between the rows of the sea so the waves in front hide the rest of it.

const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], u)).toString(16).padStart(2, '0')).join(''); };

// the animals, a unit long, nose to the right, y down, 0 at the middle of the body
const WHALE = new Path2D('M.5,.03 C.49,-.1 .34,-.155 .16,-.15 C-.04,-.145 -.2,-.09 -.33,-.03 C-.39,-.005 -.42,-.02 -.46,-.075 C-.5,-.12 -.56,-.13 -.6,-.11 C-.57,-.07 -.55,-.05 -.52,-.02 C-.56,.0 -.59,.03 -.6,.07 C-.55,.08 -.49,.07 -.44,.035 C-.34,.06 -.22,.11 -.05,.135 C.14,.16 .36,.15 .46,.1 C.49,.085 .505,.06 .5,.03 Z');
const BELLY = new Path2D('M.495,.05 C.36,.065 .2,.05 .04,.075 C-.03,.09 -.05,.11 -.06,.134 C.14,.16 .36,.15 .46,.1 C.485,.088 .5,.07 .495,.05 Z');
const FIN = new Path2D('M.2,.07 C.16,.13 .08,.2 .0,.23 C.0,.17 .05,.1 .1,.06 Z');
const DOLPHIN = new Path2D('M.5,.05 C.46,.02 .42,.01 .38,-.01 C.34,-.09 .2,-.13 .06,-.125 C.02,-.17 -.04,-.21 -.1,-.21 C-.09,-.16 -.09,-.13 -.1,-.1 C-.22,-.07 -.33,-.02 -.4,.02 C-.45,-.02 -.5,-.05 -.56,-.05 C-.53,.0 -.52,.03 -.5,.05 C-.53,.08 -.55,.12 -.55,.16 C-.49,.14 -.43,.1 -.39,.06 C-.25,.08 -.05,.1 .1,.08 C.2,.075 .3,.07 .38,.055 C.42,.065 .46,.07 .5,.05 Z');
const DBELLY = new Path2D('M.38,.055 C.28,.02 .1,.03 -.1,.06 C-.2,.07 -.3,.065 -.39,.06 C-.25,.08 -.05,.1 .1,.08 C.2,.075 .3,.07 .38,.055 Z');

const SHIPS = ['steamer', 'schooner', 'freighter'];

export class CoastLife {
  constructor(coast) {
    this.c = coast; this.R = Math.random;
    this.ship = null; this.nextShip = 0; this.whale = null; this.nextWhale = 5 + this.R() * 6; this.pods = []; this.bits = []; this.smoke = [];
    this.rare = null; this.nextRare = this.R() < 1 / 12 ? 9 + this.R() * 14 : 180 + this.R() * 300;
    this.lamp = 0; this.first = true;
  }

  // a flat piece of paper: its shade behind it, then itself, then the light along its cut edge
  cut(g, path, col, sh = 2) {
    const night = this.c.look.time === 'night', m = g.getTransform(), s = Math.hypot(m.a, m.b) / this.c.k;
    g.save(); g.translate(0, 0); const q = sh / s; g.translate(q * 0.6, q); g.fillStyle = night ? 'rgba(4,8,26,.35)' : 'rgba(30,26,60,.2)'; g.fill(path); g.restore();
    g.fillStyle = col; g.fill(path);
    g.save(); g.clip(path); g.lineWidth = 1.6 / s; g.strokeStyle = night ? 'rgba(190,205,240,.2)' : 'rgba(255,255,250,.45)'; g.translate(0, 0.5 / s); g.stroke(path); g.restore();
  }

  /* ---------- what a click does; true when it was meant for something here ---------- */

  poke(x, y) {
    const c = this.c, { W, H } = c, w = this.whale, L = c.light, b = c.boat;
    if (w && w.at && Math.abs(x - w.at[0]) < w.s * 0.6 && Math.abs(y - w.at[1]) < w.s * 0.35) { if (w.st !== 'leap') { w.st = 'leap'; w.u = 0; w.x0 = w.x; c.cue?.('whale', x / W); } return true; }
    if (b.at && Math.hypot(x - b.at[0], y - b.at[1] + b.size * 0.5) < b.size) { b.hop = 1; c.cue?.('toot', x / W); return true; }
    const s = this.ship;
    if (s && s.at && Math.abs(x - s.at[0]) < s.s * 0.8 && y > s.at[1] - s.s * 0.9 && y < s.at[1] + s.s * 0.2) { s.hoot = 1.6; c.cue?.('toot', x / W); return true; }
    if (Math.abs(x - L.x) < L.bw && y > L.top - L.tw * 2 && y < L.base) { this.lamp = 12; c.cue?.('chime', x / W); return true; }
    // out at sea: a pod of dolphins leaps where it was clicked
    if (y > H * 0.6 && y < H * 0.88 && x > W * 0.04 && x < W * 0.96) {
      const dir = x > W * 0.55 ? -1 : 1, row = clamp(Math.floor((y / H - 0.6) / 0.055), 1, 4);
      if (this.pods.length < 9) { for (let i = 0; i < 3; i++) this.pods.push({ x: x - dir * i * H * 0.075, dir, row, u: -0.05 - i * 0.2, s: H * (0.1 + row * 0.012) * (i === 2 ? 0.72 : 1), hops: i === 2 ? 1 : 2 }); c.cue?.('dolphin', x / W); }
    }
    return false;
  }

  splash(x, y, n, up, row) {
    const H = this.c.H, R = this.R;
    for (let i = 0; i < n && this.bits.length < 120; i++) this.bits.push({ x: x + (R() - 0.5) * H * 0.04, y, vx: (R() - 0.5) * H * 0.16, vy: -H * up * (0.5 + R() * 0.7), s: H * (0.003 + R() * 0.005), row, life: 1.5 });
  }

  sight(name, now) {
    const c = this.c, { W, H } = c, night = c.look.time === 'night', rough = ['rain', 'storm', 'dust', 'snow'].includes(c.look.wx), R = this.R;
    const ok = [...(rough ? [] : ['serpent']), ...(night || c.look.wx === 'fog' ? ['ghost'] : []), ...(!night && !rough && c.look.wx !== 'fog' ? ['crane'] : [])];
    this.nextRare = 180 + R() * 300;
    const k = ok.includes(name) ? name : ok[Math.floor(R() * ok.length)];
    if (!k) return;
    this.rare = { k, t: 0, x: now ? W * 0.28 : k === 'crane' ? -H * 0.15 : W * 0.1, told: false };
  }

  step(dt) {
    const c = this.c, { W, H, t } = c, R = this.R, { wx } = c.look, night = c.look.time === 'night';
    this.lamp = Math.max(0, this.lamp - dt);
    if (c.boat.hop) c.boat.hop = Math.max(0, c.boat.hop - dt * 0.9);
    // a ship on the horizon most of the time, the first already on its way when the page opens
    if (!this.ship && (this.nextShip -= dt) <= 0) {
      const kind = SHIPS[Math.floor(R() * (wx === 'storm' ? 1 : 3))];
      this.ship = { kind, x: this.first ? W * (0.1 + R() * 0.22) : W * 0.01, s: H * (kind === 'freighter' ? 0.095 : 0.075), puff: 0, cargo: Array.from({ length: 7 }, () => R() * 5 | 0) };
      this.first = false;
    }
    const s = this.ship;
    if (s) {
      s.x += W / 95 * dt * (s.kind === 'schooner' ? 0.8 : 1); s.hoot = Math.max(0, (s.hoot || 0) - dt);
      if (s.kind !== 'schooner' && (s.puff -= dt) <= 0) { s.puff = s.hoot ? 0.16 : 0.75; this.smoke.push({ x: s.x + s.s * (s.kind === 'steamer' ? 0.02 : -0.36), y: -s.s * 0.62, r: s.s * 0.05, age: 0, v: 5 + R() * 5 }); }
      if (s.x > W * 0.72) { this.ship = null; this.nextShip = 12 + R() * 25; }
    }
    for (const q of this.smoke) { q.age += dt; q.x -= q.v * dt; q.y -= H * 0.008 * dt * (1 + 2 / (1 + q.age)); q.r += H * 0.0022 * dt; }
    this.smoke = this.smoke.filter(q => q.age < 7);
    // the whale: up to breathe two or three times, then down with its tail in the air
    if (!this.whale && this.rare?.k !== 'serpent' && (this.nextWhale -= dt) <= 0) { const dir = R() < 0.5 ? 1 : -1; this.whale = { dir, x: W * (dir > 0 ? 0.16 + R() * 0.16 : 0.42 + R() * 0.14), s: H * 0.27, st: 'rise', u: 0, blows: 2 + (R() * 2 | 0) }; }
    const w = this.whale;
    if (w) {
      const v = H * 0.03;
      w.x += w.dir * v * dt * (w.st === 'leap' ? 4 : 1);
      if (w.st === 'rise') { w.u += dt / 7; if (!w.blew && w.u > 0.34) { w.blew = true; w.spout = 1; c.cue?.('mist', w.x / W); } if (w.u >= 1) { w.u = 0; w.blew = false; if (--w.blows <= 0) w.st = 'dive'; } }
      else if (w.st === 'dive') { w.u += dt / 5.5; if (w.u >= 1) { this.whale = null; this.nextWhale = 16 + R() * 22; } }
      else { const u0 = w.u; w.u += dt / 2.6; if (u0 < 0.12 && w.u >= 0.12) this.splash(w.x, c.sea(3, w.x), 16, 0.3, 3); if (u0 < 0.86 && w.u >= 0.86) { this.splash(w.x, c.sea(3, w.x), 34, 0.42, 3); c.swell.push({ x: w.x, t0: t, s: 1.4 }); c.cue?.('wash', w.x / W); } if (w.u >= 1) { this.whale = null; this.nextWhale = 14 + R() * 16; } }
      if (w && w.spout) w.spout = Math.max(0, w.spout - dt / 2.4);
    }
    for (const d of this.pods) {
      const u0 = d.u; d.u += dt / 1.15; d.x += d.dir * H * 0.17 * dt * (d.u > 0 ? 1 : 0.4);
      if (u0 < 0.03 && d.u >= 0.03 || u0 < 0.92 && d.u >= 0.92) this.splash(d.x, c.sea(d.row, d.x), 7, 0.16, d.row);
      if (d.u >= 1 && --d.hops > 0) d.u = -0.25;
    }
    this.pods = this.pods.filter(d => d.u < 1);
    for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += H * 0.75 * dt; b.life -= dt; }
    this.bits = this.bits.filter(b => b.life > 0 && b.y < H);
    if (!this.rare && !this.whale && (this.nextRare -= dt) <= 0) this.sight();   // the sea to itself
    const q = this.rare;
    if (q) {
      q.t += dt; q.x += (q.k === 'crane' ? W / 26 : q.k === 'ghost' ? W / 60 : W / 75) * dt;
      if (!q.told && q.t > 1.6) { q.told = true; c.cue?.('ting', q.x / W); }
      if (q.t > { serpent: 30, ghost: 34, crane: 34 }[q.k]) this.rare = null;
    }
  }

  /* ---------- drawing, called between the rows of the sea ---------- */

  /** in the sky, behind the hills */
  sky(g) {
    const q = this.rare, c = this.c, { W, H, t, P } = c; if (q?.k !== 'crane') return;
    // a great crane folded from one sheet, its wings creasing slowly
    const s = H * 0.085, f = Math.sin(t * 2.1), [jx, jy] = c.jig(210, 1), x = q.x - c.par.x * 9 + jx, y = H * 0.27 + Math.sin(t * 0.5) * H * 0.012 + jy, cols = ['#fffdf6', mix(P.red, '#ffffff', 0.12), mix(P.red, '#ffffff', 0.35), '#f1e6d8'];
    const fold = (pts, col) => { const p = new Path2D(); pts.forEach(([a, b], i) => (i ? p.lineTo(a, b) : p.moveTo(a, b))); p.closePath(); this.cut(g, p, col, 1.5); };
    g.save(); g.translate(x, y); g.scale(s, s);
    fold([[-0.1, 0], [0.3, -0.05], [-0.25, -0.75 * f - 0.15]], cols[3]);
    fold([[-0.35, 0.05], [-1.05, -0.38], [-0.2, 0.16]], cols[1]);
    fold([[0.25, 0.06], [0.82, -0.5], [0.42, 0.12]], cols[0]); fold([[0.82, -0.5], [1.06, -0.34], [0.77, -0.42]], cols[2]);
    fold([[-0.4, 0.02], [0.4, 0.0], [0.05, 0.26]], cols[2]);
    fold([[-0.3, 0.05], [0.34, 0.02], [0.0, -0.95 * f - 0.2]], cols[1]); fold([[0.05, 0.03], [0.34, 0.02], [0.0, -0.95 * f - 0.2]], cols[0]);
    g.restore();
  }

  /** on the horizon, before the cliff */
  horizon(g) {
    const c = this.c, { W, H, t, P } = c, night = c.look.time === 'night', s = this.ship, dx = -c.par.x * 15;
    const far = col => mix(col, P.sky[2], night ? 0.2 : 0.16), y0 = H * 0.603;
    for (const q of this.smoke) { g.globalAlpha = 0.8 * (1 - q.age / 7); g.fillStyle = mix(P.cloud, night ? '#1a2546' : '#8a8aa0', 0.25); g.beginPath(); g.arc(q.x + dx, y0 + q.y, q.r, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    if (s) {
      const [jx, jy, jr] = c.jig(201, 0.7), k = s.s, y = y0 + Math.sin(t * 0.8) * k * 0.012;
      s.at = [s.x + dx, y];
      g.save(); g.translate(s.x + dx + jx, y + jy); g.rotate(Math.sin(t * 0.7) * 0.012 * (c.rough || 1) + jr); g.scale(k, k);
      const box = (x, yy, w, h, col) => { const p = new Path2D(); p.rect(x, yy, w, h); this.cut(g, p, far(col), 1); }, poly = (d, col) => this.cut(g, new Path2D(d), far(col), 1);
      const win = P.lit ? '#ffd27a' : mix(P.dark, P.sky[0], 0.3);
      if (s.kind === 'steamer') {
        poly('M-.06,-.62 L.1,-.62 L.12,-.3 L-.08,-.3Z', P.red); box(-0.07, -0.55, 0.18, 0.05, P.white);
        box(-0.34, -0.34, 0.66, 0.14, P.white); box(-0.26, -0.43, 0.42, 0.1, P.white);
        poly('M-.6,-.22 L.66,-.24 L.52,.12 L-.5,.12Z', P.dark);
        g.fillStyle = win; for (let i = 0; i < 7; i++) g.fillRect(-0.3 + i * 0.085, -0.29, 0.04, 0.05);
      } else if (s.kind === 'schooner') {
        box(-0.2, -0.95, 0.018, 0.85, P.dark); box(0.18, -1.05, 0.018, 0.95, P.dark);
        poly('M-.18,-.9 C-.02,-.6 .02,-.4 .04,-.2 L-.18,-.2Z', P.white); poly('M.2,-1 C.38,-.7 .42,-.4 .42,-.2 L.2,-.2Z', P.white); poly('M-.22,-.8 L-.55,-.18 L-.22,-.2Z', mix(P.red, P.white, 0.25)); poly('M.15,-.85 L.0,-.2 L.15,-.2Z', mix(P.white, P.sky[1], 0.3));
        poly('M-.58,-.15 L.62,-.17 C.5,.0 .44,.1 .36,.12 L-.42,.12Z', P.roof);
      } else {
        const cargo = [P.red, '#e6a03a', '#4f9aa6', P.white, '#6f9a6a'];
        s.cargo.forEach((n, i) => { box(-0.22 + i * 0.115, -0.3, 0.105, 0.1, night ? mix(cargo[n], '#1a2546', 0.6) : cargo[n]); if (i % 3 !== 1) box(-0.22 + i * 0.115, -0.4, 0.105, 0.1, night ? mix(cargo[(n + 2) % 5], '#1a2546', 0.6) : cargo[(n + 2) % 5]); });
        box(-0.42, -0.52, 0.15, 0.34, P.white); box(-0.39, -0.62, 0.06, 0.1, P.red);
        g.fillStyle = win; g.fillRect(-0.4, -0.47, 0.11, 0.045);
        poly('M-.58,-.22 L.72,-.25 L.6,.12 L-.52,.12Z', P.dark);
      }
      g.restore();
    }
    const q = this.rare;
    if (q?.k === 'ghost') {   // a galleon that isn't quite there, its lamps lit
      const a = Math.min(1, q.t / 3, (34 - q.t) / 4) * 0.85, k = H * 0.15, x = q.x + dx, y = y0 + Math.sin(t * 0.7) * k * 0.03;
      g.save(); g.globalAlpha = Math.max(0, a); g.translate(x, y); g.rotate(Math.sin(t * 0.6) * 0.03); g.scale(k, k);
      const pale = night ? '#a9d8d2' : '#dff2ee', p = (d, col) => this.cut(g, new Path2D(d), col, 1);
      p('M-.29,-1 L-.27,-1 L-.27,-.1 L-.29,-.1Z M.04,-1.12 L.06,-1.12 L.06,-.1 L.04,-.1Z M.36,-.95 L.38,-.95 L.38,-.1 L.36,-.1Z', mix(pale, '#22405a', 0.5));
      for (const [mx, w, top] of [[-0.28, 0.15, -0.92], [0.05, 0.19, -1.04], [0.37, 0.13, -0.86]]) for (let j = 0; j < 3; j++) { const yy = top + j * 0.26, ww = w * (0.72 + j * 0.16); p(`M${mx - ww},${yy} L${mx + ww},${yy} Q${mx + ww * 1.25},${yy + 0.12} ${mx + ww * 0.95},${yy + 0.21} L${mx + ww * 0.2},${yy + 0.17} L${mx - ww * 0.3},${yy + 0.22} L${mx - ww * 0.95},${yy + 0.18}Z`, mix(pale, '#ffffff', j * 0.12)); }
      p('M-.66,-.36 L-.5,-.34 L-.46,-.16 L.5,-.16 L.86,-.32 C.7,-.1 .62,.06 .5,.12 L-.5,.12 C-.6,0 -.64,-.2 -.66,-.36Z', mix(pale, '#2a5068', 0.55));
      g.fillStyle = '#ffe9a0'; for (const lx of [-0.6, -0.3, 0, 0.3, 0.62]) { g.globalAlpha = Math.max(0, a) * (0.7 + 0.3 * Math.sin(t * 5 + lx * 20)); g.beginPath(); g.arc(lx, -0.05, 0.022, 0, TAU); g.fill(); }
      g.restore();
    }
  }

  /** just behind row i + 1 of the sea, so that row and the ones in front hide what is under water */
  between(g, i) {
    const c = this.c, { W, H, t, P } = c, night = c.look.time === 'night', dark = col => (night ? mix(col, '#1a2546', 0.55) : col);
    const w = this.whale;
    if (i === 2 && w) {
      const x = w.x - c.par.x * 30, y0 = c.sea(3, x) + H * 0.02, k = w.s, [jx, jy, jr] = c.jig(220, 1);
      let y, a;
      if (w.st === 'rise') { const u = Math.sin(Math.PI * clamp(w.u, 0, 1)); y = y0 + k * (0.2 - u * 0.22); a = lerp(-0.12, 0.14, w.u); }
      else if (w.st === 'dive') { y = y0 + k * (0.1 + w.u * w.u * 0.55); a = Math.min(1.25, w.u * 2.4); }
      else { y = y0 + k * 0.3 - Math.sin(Math.PI * w.u) * k * 1.05; a = lerp(-1.05, 0.95, w.u); }
      w.at = [x, y];
      if (w.spout > 0 && w.st === 'rise') {   // the blow: drops of paper on two curls
        const u = 1 - w.spout, hx = x + w.dir * k * 0.24, hy = y - k * 0.15; g.fillStyle = P.foam; g.globalAlpha = Math.min(1, w.spout * 2.2);
        for (const sd of [-1, 1]) for (let j = 0; j < 9; j++) { const v = j / 8, grow = Math.min(1, u * 5), px = hx + sd * k * 0.17 * v * v * grow * (1 + u * 0.3), py = hy - k * 0.42 * grow * (v - v ** 4 * 0.32) + u * k * 0.14 * v; g.beginPath(); g.arc(px, py, k * (0.011 + 0.02 * v), 0, TAU); g.fill(); }
        g.globalAlpha = 1;
      }
      g.save(); g.translate(x + jx, y + jy); g.scale(w.dir, 1); g.rotate(a + jr * 2); g.scale(k, k);
      const skin = dark(mix('#3d5f86', P.sea[4], 0.35));
      this.cut(g, WHALE, skin, 3); g.fillStyle = dark('#e6ecec'); g.fill(BELLY); g.strokeStyle = mix(skin, dark('#e6ecec'), 0.45); g.lineWidth = 0.006; g.save(); g.clip(BELLY); for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(0.5, 0.07 + j * 0.018); g.quadraticCurveTo(0.2, 0.075 + j * 0.02, -0.05, 0.1 + j * 0.012); g.stroke(); } g.restore();
      this.cut(g, FIN, mix(skin, '#101c38', 0.2), 1.5);
      g.fillStyle = '#10182c'; g.beginPath(); g.arc(0.36, 0.02, 0.013, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0.364, 0.015, 0.004, 0, TAU); g.fill();
      g.restore();
    }
    const q = this.rare;
    if (i === 1 && q?.k === 'serpent') {   // humps rolling along behind a small horned head
      const up = Math.min(1, q.t / 2.5, (30 - q.t) / 3), k = H * 0.12, green = dark('#4f9a76'), pale = dark('#d8e2a0');
      const x = q.x - c.par.x * 23, ring = (cx, r, th) => { const y = c.sea(2, cx) + H * 0.025 + k * (1 - up), p = new Path2D(); p.arc(cx, y, r, Math.PI, 0); p.lineTo(cx + r - th, y); p.arc(cx, y, r - th, 0, Math.PI, true); p.closePath(); this.cut(g, p, green, 2); for (let j = 1; j < 6; j++) { const a = Math.PI + j / 6 * Math.PI, f = new Path2D(), bx = cx + Math.cos(a) * r, by = y + Math.sin(a) * r, s = r * 0.17; f.moveTo(bx - Math.sin(a) * s * 0.7, by + Math.cos(a) * s * 0.7); f.lineTo(bx + Math.cos(a) * s, by + Math.sin(a) * s); f.lineTo(bx + Math.sin(a) * s * 0.7, by - Math.cos(a) * s * 0.7); f.closePath(); this.cut(g, f, pale, 1); } };
      for (let j = 2; j >= 0; j--) ring(x - k * (0.95 + j * 0.92), k * (0.42 - j * 0.07) * (0.86 + 0.14 * Math.sin(t * 2.2 - j * 1.1)), k * (0.23 - j * 0.04));
      const y = c.sea(2, x) + H * 0.025 + k * 1.2 * (1 - up), nod = Math.sin(t * 1.4) * 0.05, [jx, jy] = c.jig(230, 1);
      g.save(); g.translate(x + jx, y + jy); g.scale(k, k); g.rotate(nod);
      this.cut(g, new Path2D('M-.3,.2 C-.24,-.3 -.36,-.62 -.1,-.86 C.02,-.98 .2,-.98 .3,-.9 C.42,-.87 .52,-.84 .54,-.77 C.54,-.7 .42,-.68 .3,-.69 C.16,-.7 .1,-.66 .08,-.54 C.04,-.3 .14,-.1 .12,.2Z'), green, 2);
      this.cut(g, new Path2D('M.0,-.93 L-.04,-1.14 L.08,-.97Z M.12,-.97 L.12,-1.15 L.2,-.96Z'), pale, 1); this.cut(g, new Path2D('M-.27,-.62 L-.42,-.66 L-.28,-.5Z M-.28,-.42 L-.42,-.42 L-.27,-.28Z M-.27,-.2 L-.41,-.16 L-.27,-.05Z'), pale, 1);
      g.fillStyle = '#17203a'; g.beginPath(); g.arc(0.22, -0.83, 0.026, 0, TAU); g.fill(); g.restore();
    }
    for (const d of this.pods) if (d.row === i + 1 && d.u > 0) {
      const y = c.sea(d.row, d.x) + H * 0.045 - Math.sin(Math.PI * d.u) * H * 0.13, k = d.s, skin = dark('#5d8fae'), [jx, jy] = c.jig(240 + d.s | 0, 1);
      g.save(); g.translate(d.x + jx, y + jy); g.scale(d.dir, 1); g.rotate(lerp(-0.95, 0.95, d.u)); g.scale(k, k);
      this.cut(g, DOLPHIN, skin, 2); g.fillStyle = dark('#e8efee'); g.fill(DBELLY); g.fillStyle = '#10182c'; g.beginPath(); g.arc(0.3, -0.03, 0.014, 0, TAU); g.fill(); g.restore();
    }
    if (this.bits.length) { g.fillStyle = P.foam; for (const b of this.bits) if (b.row === i + 1) { g.beginPath(); g.arc(b.x, b.y, b.s, 0, TAU); g.fill(); } }
  }
}
