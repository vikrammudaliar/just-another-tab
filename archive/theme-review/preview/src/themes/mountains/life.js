// What answers a click on the Misty peaks, and what lives there. An eagle rides the air over the valley; call it and it
// comes round to where you clicked. A click on the snow sets off an avalanche, on the glacier opens a crevasse, on the pines sends birds up out of them,
// and at night a click on the sky brings a falling star and one in the valley lets a paper lantern go. Rarely, someone
// large and shaggy crosses the ridge of the great peak, a balloon drifts by, or the northern lights come out. Drawn on the
// weather's canvas (animate.js), in the painting's units: 900 tall.

const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Peaks {
  /** @param weather the Weather that draws us: its painting, state and sprite */
  constructor(weather, at) {
    this.w = weather; Object.assign(this, at);   // sky: the skyline as [x, y] every so often; ridge: the great peak's crest
    this.t = 0; this.eagle = null; this.nextEagle = 1.5 + Math.random() * 2; this.snow = []; this.slides = []; this.cracks = []; this.grains = []; this.birds = []; this.lamps = []; this.stars = []; this.shake = 0;
    this.rare = null; this.nextRare = Math.random() < 1 / 12 ? 8 + Math.random() * 14 : 180 + Math.random() * 300;
  }
  get night() { return this.w.state.time === 'night'; }
  skyline(x) { const s = this.sky, i = clamp((x - s[0][0]) / (s[1][0] - s[0][0]), 0, s.length - 1.001), k = Math.floor(i); return lerp(s[k][1], s[k + 1][1], i - k); }

  slope(x) { const s = this.pines, i = clamp((x - s[0][0]) / (s[1][0] - s[0][0]), 0, s.length - 1.001), k = Math.floor(i); return lerp(s[k][1], s[k + 1][1], i - k); }

  touch(x, y) {
    const W = this.w.g.SW, pan = x / W, R = Math.random, cue = this.w.hooks.cue, q = this.rare;
    if (q?.at && Math.hypot(x - q.at[0], y - q.at[1]) < 60) { if (q.k === 'yeti') { q.wave = 2.6; cue?.('bear', pan); } else cue?.('ting', pan); return; }
    const e = this.eagle;
    if (e?.at && Math.hypot(x - e.at[0], y - e.at[1]) < 60) { e.flap = 1.6; e.vy = -46; cue?.('eagle', pan); return; }
    if (y < this.skyline(x) - 4) {
      if (this.night) { this.stars.push({ x, y, t: 0, dir: R() < 0.5 ? 1 : -1 }); cue?.('tinkle', pan); return; }
      if (e) { e.gx = x; e.gy = y; e.stay = 14; } else this.call(x, y);
      cue?.('eagle', pan); return;
    }
    const [[ax, ay], [bx, by]] = this.glacier;
    const wood = this.slope(x);   // where the pines begin
    if (y < wood && y > ay && y < by && x > ax && x < bx) {   // the ice gives: a crack runs across it, blue inside
      const n = 15, wide = 46 + (y - ay) * 0.42 + R() * 26, pts = []; let v = 0;
      for (let i = 0; i <= n; i++) { v += (R() - 0.5) * 15; pts.push([(i / n - 0.5) * wide * 2, v * 0.6 + ((i / n - 0.5) ** 2) * 16, Math.sin(Math.PI * i / n) * (1.4 + (y - ay) * 0.017) * (0.45 + R() * 1.1)]); }
      this.cracks.push({ x, y, t: 0, pts }); if (this.cracks.length > 6) this.cracks.shift(); cue?.('ratchet', pan); return;
    }
    if (y < Math.min(wood, 660)) {   // the snow lets go
      if (this.slides.length < 4) {
        const crown = [[0, 0]]; for (const d of [-1, 1]) for (let i = 1, v = 0; i < 6; i++) { v += R() * 3.4 - 0.4; crown[d < 0 ? 'unshift' : 'push']([d * i * (4.5 + R() * 3), v]); }   // the line the slab breaks along
        this.slides.push({ x, y, x0: x, y0: y, t: 0, w: 20, lean: (R() - 0.5) * 30, end: Math.min(wood + 6, 690, y + 170 + R() * 60), crown, gone: 0 }); cue?.('wash', pan);
      }
      return;
    }
    if (this.night) { if (this.lamps.length < 14) for (let i = 0; i < 3; i++) this.lamps.push({ x: x + (i - 1) * 26 + R() * 10, y: y + i * 6, t: -i * 0.5, s: 0.8 + R() * 0.5, ph: R() * TAU }); cue?.('chime', pan); return; }
    for (let i = 0; i < 13; i++) this.birds.push({ x: x + (R() - 0.5) * 60, y: y + (R() - 0.5) * 24, vx: (R() - 0.5) * 150, vy: -70 - R() * 70, ph: R() * TAU, s: 5 + R() * 3.5 });
    cue?.('flutter', pan);
  }

  call(gx, gy) { const W = this.w.g.SW, dir = Math.random() < 0.5 ? 1 : -1; this.eagle = { x: dir > 0 ? -90 : W + 90, y: 190 + Math.random() * 130, a: 0, gx: gx ?? W * (Math.random() < 0.5 ? 0.16 + Math.random() * 0.1 : 0.72 + Math.random() * 0.1), gy: gy ?? 170 + Math.random() * 150, dir, vx: dir * 90, vy: 0, stay: 26 + Math.random() * 18, flap: 0, nextFlap: 3, ph: 0, size: 36 }; }

  /** a rare sighting: 'yeti', 'balloon' or 'aurora', or whichever suits the hour and weather */
  sight(name, now) {
    const { wx } = this.w.state, clear = wx === 'clear' || wx === 'cloudy', ok = ['yeti', ...(clear && !this.night ? ['balloon'] : []), ...(wx === 'clear' && this.night ? ['aurora'] : [])], k = ok.includes(name) ? name : ok[Math.floor(Math.random() * ok.length)], W = this.w.g.SW;
    this.nextRare = 180 + Math.random() * 300;
    this.rare = { k, t: 0, u: now ? 0.35 : 0, x: now ? W * 0.3 : -70, told: false };
  }

  step(dt) {
    const R = Math.random, W = this.w.g.SW, { wx } = this.w.state; this.t += dt;
    const flying = !this.night && !['rain', 'storm', 'fog', 'dust'].includes(wx);
    if (!this.eagle && flying && (this.nextEagle -= dt) <= 0) this.call();
    const e = this.eagle;
    if (e) {   // it steers for a circle round its place, banking as it turns
      e.stay -= dt; const out = e.stay < 0, dx = e.gx - e.x, dy = e.gy - e.y, d = Math.hypot(dx, dy) || 1, r = 105;
      let ax = 0, ay = 0;
      if (out) { ax = e.dir * 60; ay = -8; } else { const pull = (d - r) * 1.3, sp = Math.hypot(e.vx, e.vy) || 1, cross = Math.sign(dx * e.vy - dy * e.vx) || 1; ax = dx / d * (pull + sp * sp / r * 0.8) + (-dy / d) * -cross * 12; ay = dy / d * (pull + sp * sp / r * 0.8) + dx / d * -cross * 12; }
      e.vx += ax * dt; e.vy += ay * dt * 0.7; const sp = Math.hypot(e.vx, e.vy), to = clamp(sp, 70, d > 320 && !out ? 230 : 110); e.vx *= to / sp; e.vy *= to / sp;
      e.x += e.vx * dt; e.y += e.vy * dt * 0.62; e.bank = lerp(e.bank || 0, clamp((e.vx * ay - e.vy * ax) / 9000, -0.7, 0.7), Math.min(1, dt * 2.5));
      if ((e.nextFlap -= dt) < 0) { e.nextFlap = 3.5 + R() * 5; e.flap = 1.3; } e.flap = Math.max(0, e.flap - dt); e.ph += dt * 11;
      if (out && (e.x < -140 || e.x > W + 140)) { this.eagle = null; this.nextEagle = 9 + R() * 16; }
    }
    for (const s of this.slides) {
      s.t += dt;
      if (s.y >= s.end) { s.gone += dt; continue; }
      const v = Math.min(150, 26 + s.t * 72); s.y += v * dt; s.x += (s.lean + Math.sin(s.t * 2.1 + s.x0) * 14) * dt; s.w += 13 * dt;
      for (let i = 0; i < 6; i++) if (this.snow.length < 640) { const q = (R() + R() - 1); this.snow.push({ x: s.x + q * s.w, y: s.y - Math.abs(q) * 14 - R() * 10, vx: s.lean * 0.4 + q * 26, vy: v * (0.35 + R() * 0.5), r: 3 + R() * 4.5 + s.t * 1.6, t: 0, life: 1.5 + R() * 2, a: 0.35 + R() * 0.5, k: Math.floor(R() * 4), turn: R() * TAU }); }
      for (let i = 0; i < 4; i++) if (this.grains.length < 260) this.grains.push({ x: s.x + (R() - 0.5) * s.w * 1.7, y: s.y + R() * 5, vx: s.lean * 0.5 + (R() - 0.5) * 46, vy: v * (0.8 + R() * 0.5), t: 0, life: 0.5 + R() * 0.7, r: 0.5 + R() * 0.9 });
    }
    this.slides = this.slides.filter(s => s.gone < 6);
    for (const p of this.snow) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 1 - 1.5 * dt; p.vx *= 1 - 0.6 * dt; p.vx += 4 * dt; p.r += 6 * dt; p.turn += 0.25 * dt; }
    this.snow = this.snow.filter(p => p.t < p.life);
    for (const p of this.grains) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; } this.grains = this.grains.filter(p => p.t < p.life);
    for (const c of this.cracks) c.t += dt; this.cracks = this.cracks.filter(c => c.t < 14);
    for (const b of this.birds) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy *= 1 - 0.35 * dt; b.vx += Math.sign(b.vx) * 14 * dt; b.ph += dt * 17; }
    this.birds = this.birds.filter(b => b.y > -30 && b.x > -40 && b.x < W + 40);
    for (const l of this.lamps) { l.t += dt; if (l.t > 0) { l.y -= (16 + l.t * 1.4) * dt; l.x += (Math.sin(l.t * 0.7 + l.ph) * 6 + 5) * dt; } }
    this.lamps = this.lamps.filter(l => l.y > -40 && l.t < 45);
    for (const s of this.stars) s.t += dt; this.stars = this.stars.filter(s => s.t < 1.3);
    if (!this.rare && (this.nextRare -= dt) <= 0) this.sight();
    const q = this.rare;
    if (q) {
      q.t += dt; q.wave = Math.max(0, (q.wave || 0) - dt);
      if (q.k === 'yeti' && !q.wave && !(q.t > 7 && q.t < 11)) q.u += dt / 34; if (q.k === 'balloon') q.x += W / 80 * dt;
      if (!q.told && q.t > 1.4 && (q.k !== 'balloon' || q.x > 0)) { q.told = true; this.w.hooks.cue?.('ting', q.k === 'aurora' ? 0.5 : (q.at?.[0] ?? W * 0.3) / W); }
      if (q.u >= 1 || q.x > W + 80 || q.k === 'aurora' && q.t > 40) this.rare = null;
    }
  }

  draw(g) {
    const { t, night } = this, W = this.w.g.SW, C = this.w.p.palette, dark = C.bird; g.save(); g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round';
    const q = this.rare;
    if (q?.k === 'aurora') {   // curtains of light behind the peaks
      g.save(); g.beginPath(); g.moveTo(-10, -10); g.lineTo(W + 10, -10); for (let i = this.sky.length - 1; i >= 0; i--) g.lineTo(...this.sky[i]); g.closePath(); g.clip(); g.globalCompositeOperation = 'lighter';
      const a = Math.min(1, q.t / 5, (40 - q.t) / 6);
      for (const [y0, h, c, sp] of [[300, 210, '90,240,170', 0.16], [240, 190, '80,190,230', -0.12], [340, 170, '170,110,230', 0.1]]) for (let x = -13; x < W; x += 13) { const v = x / W, y = y0 + Math.sin(v * 7 + t * sp * 2) * 42 + Math.sin(v * 17 - t * sp * 3) * 14, k = Math.max(0, 0.5 + 0.5 * Math.sin(v * 21 + t * sp * 7) * Math.sin(v * 5 - t * 0.2)); if (k < 0.04) continue; const f = g.createLinearGradient(0, y - h, 0, y); f.addColorStop(0, `rgba(${c},0)`); f.addColorStop(0.75, `rgba(${c},${(0.17 * k * a).toFixed(3)})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(x, y - h, 26, h); }
      g.restore();
    }
    for (const s of this.stars) { const u = s.t / 1.3, l = 190 * Math.sin(Math.PI * Math.min(1, u * 1.1)), x = s.x + s.dir * u * 250, y = s.y + u * 95, f = g.createLinearGradient(x, y, x - s.dir * l, y - l * 0.38); f.addColorStop(0, `rgba(255,252,235,${(1 - u).toFixed(2)})`); f.addColorStop(1, 'rgba(255,252,235,0)'); g.save(); g.beginPath(); g.rect(0, 0, W, 700); g.clip(); g.strokeStyle = f; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s.dir * l, y - l * 0.38); g.stroke(); g.restore(); }
    if (q?.k === 'balloon') {
      const x = q.x, y = 235 + Math.sin(t * 0.4) * 9, r = 34; q.at = [x, y];
      g.save(); g.beginPath(); g.moveTo(x, y + r * 1.32); g.bezierCurveTo(x - r * 0.5, y + r * 0.85, x - r * 1.05, y + r * 0.5, x - r, y - r * 0.12); g.bezierCurveTo(x - r * 0.92, y - r * 1.2, x + r * 0.92, y - r * 1.2, x + r, y - r * 0.12); g.bezierCurveTo(x + r * 1.05, y + r * 0.5, x + r * 0.5, y + r * 0.85, x, y + r * 1.32); g.clip();
      ['#d9503f', '#f6e7d2', '#e8a04a', '#f6e7d2', '#d9503f'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * (1.05 - i * 0.24), r * 1.5, 0, 0, TAU); g.fill(); }); const f = g.createLinearGradient(x - r, 0, x + r, 0); f.addColorStop(0, 'rgba(60,60,130,.38)'); f.addColorStop(0.6, 'rgba(255,255,255,.1)'); f.addColorStop(1, 'rgba(255,240,210,.25)'); g.fillStyle = f; g.fillRect(x - r * 1.1, y - r * 1.2, r * 2.2, r * 2.7); g.restore();
      g.strokeStyle = dark; g.lineWidth = 0.9; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(x + d * r * 0.26, y + r * 1.05); g.lineTo(x + d * r * 0.17, y + r * 1.62); } g.stroke(); g.fillStyle = '#7a5236'; g.fillRect(x - r * 0.2, y + r * 1.6, r * 0.4, r * 0.28);
    }
    if (q?.k === 'yeti') {   // along the crest, a stop to look out over the valley
      const crest = this.ridge, f = clamp(q.u, 0, 1) * (crest.length - 1.001), i = Math.floor(f), x = lerp(crest[i][0], crest[i + 1][0], f - i), y = lerp(crest[i][1], crest[i + 1][1], f - i), walk = q.wave || q.t > 7 && q.t < 11 ? 0 : 1, ph = q.t * 5, s = 44, a = Math.min(1, q.u * 14, (1 - q.u) * 14); q.at = [x, y - 24];
      g.save(); g.globalAlpha = clamp(a, 0, 1); g.translate(x, y + 2); g.scale(s, s);
      const coat = night ? '#b9c6ea' : '#eef2fb', deep = night ? '#5a6aa0' : '#8593bd', sway = Math.sin(ph) * 0.03 * walk; g.translate(0, Math.abs(Math.cos(ph)) * -0.03 * walk);
      const limb = (x0, y0, x1, y1, w0, w1, c) => { const a2 = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, cx = Math.cos(a2), sy = Math.sin(a2); g.fillStyle = c; g.beginPath(); g.moveTo(x0 + cx * w0, y0 + sy * w0); g.lineTo(x1 + cx * w1, y1 + sy * w1); g.arc(x1, y1, w1, a2, a2 + Math.PI, true); g.lineTo(x0 - cx * w0, y0 - sy * w0); g.fill(); };
      const arm = (o, c) => { const up = q.wave && !o; if (up) { const hx = 0.3 + Math.sin(t * 11) * 0.1; limb(0.1, -0.84, 0.3, -0.98, 0.09, 0.075, c); limb(0.3, -0.98, hx, -1.26, 0.075, 0.06, c); } else { const sw = Math.sin(ph + o) * 0.17 * walk; limb(0.04, -0.84, 0.07 - sw * 0.5, -0.58, 0.1, 0.08, c); limb(0.07 - sw * 0.5, -0.58, 0.1 - sw, -0.33, 0.08, 0.06, c); } };
      const leg = (o, c) => { const sw = Math.sin(ph + o) * 0.17 * walk + (walk ? 0 : o ? 0.08 : -0.08), lift = Math.max(0, Math.cos(ph + o)) * 0.06 * walk; limb(-0.02, -0.46, sw * 0.6 + 0.03, -0.24, 0.13, 0.095, c); limb(sw * 0.6 + 0.03, -0.24, sw, -0.04 - lift, 0.095, 0.07, c); g.beginPath(); g.ellipse(sw + 0.05, -0.03 - lift, 0.11, 0.045, 0, 0, TAU); g.fill(); };
      arm(Math.PI, deep); leg(Math.PI, deep); leg(0, coat);
      g.fillStyle = coat; g.beginPath(); g.moveTo(-0.17 + sway, -0.42); g.quadraticCurveTo(-0.3, -0.72, -0.12 + sway, -0.95); g.quadraticCurveTo(0.04, -1.04, 0.17 + sway, -0.88); g.quadraticCurveTo(0.24, -0.62, 0.15, -0.42);   // the great hunched back, its hem in tufts
      for (let i2 = 0; i2 < 6; i2++) { g.lineTo(0.12 - i2 * 0.05, -0.34 - (i2 % 2) * 0.07); } g.fill();
      g.strokeStyle = deep; g.lineWidth = 0.022; g.beginPath(); for (const [hx, hy] of [[-0.12, -0.8], [-0.14, -0.62], [0, -0.7], [0.08, -0.56], [-0.04, -0.52], [0.06, -0.8]]) { g.moveTo(hx, hy); g.lineTo(hx - 0.025, hy + 0.1); } g.stroke();
      g.fillStyle = coat; g.beginPath(); g.moveTo(-0.03, -0.96); g.quadraticCurveTo(-0.02, -1.24, 0.13, -1.22); g.quadraticCurveTo(0.29, -1.17, 0.27, -0.98); g.quadraticCurveTo(0.2, -0.82, 0.04, -0.87); g.fill();
      g.fillStyle = night ? '#3a4880' : '#6a7199'; g.beginPath(); g.ellipse(0.19, -1.04, 0.07, 0.09, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0.175, -1.07, 0.014, 0, TAU); g.arc(0.225, -1.07, 0.014, 0, TAU); g.fill();
      arm(0, coat); g.restore();
    }
    for (const c of this.cracks) {   // crevasses opening in the glacier: a dark blue split, its far lip catching the light
      const open = Math.min(1, c.t / 0.5), a = Math.min(1, (14 - c.t) / 4), n = Math.max(2, Math.ceil(c.pts.length * open)), pts = c.pts.slice(0, n), f = g.createLinearGradient(0, c.y - 8, 0, c.y + 8); f.addColorStop(0, night ? '#0e1c46' : '#1f5f9e'); f.addColorStop(1, night ? '#2c4c8c' : '#7cc4ee');
      g.globalAlpha = 0.85 * a; g.fillStyle = f; g.beginPath(); pts.forEach(([x, y, w]) => g.lineTo(c.x + x, c.y + y - w * open)); [...pts].reverse().forEach(([x, y, w]) => g.lineTo(c.x + x, c.y + y + w * open)); g.fill();
      g.strokeStyle = night ? 'rgba(170,195,245,.6)' : 'rgba(255,255,255,.95)'; g.lineWidth = 0.9; g.beginPath(); pts.forEach(([x, y, w]) => g.lineTo(c.x + x, c.y + y + w * open + 0.5)); g.stroke(); g.globalAlpha = 1;
    }
    if (this.slides.length || this.snow.length) {   // the avalanche: a slab breaks away, and powder boils down after it
      const puffs = this.billows ??= [0, 1, 2, 3].map(billow), time = this.w.state.time, tone = { dawn: ['#fff1e8', '#a9a6cf'], day: ['#ffffff', '#93a8d2'], dusk: ['#ffdccb', '#a58bb8'], night: ['#8fa2d8', '#2f3e78'] }[time], key = time;
      if (this.puffKey !== key) { this.puffKey = key; this.lit = puffs.map(p => tint(p.top, tone[0])); this.dim = puffs.map(p => tint(p.all, tone[1])); }
      for (const s of this.slides) { const a = clamp((6 - s.gone) / 4, 0, 1) * Math.min(1, s.t * 4); g.globalAlpha = 0.75 * a; g.strokeStyle = night ? '#1c2a5c' : '#7388bb'; g.lineWidth = 1.5; g.beginPath(); for (const [x, y] of s.crown) g.lineTo(s.x0 + x, s.y0 + y); g.stroke(); g.strokeStyle = tone[0]; g.lineWidth = 0.8; g.beginPath(); for (const [x, y] of s.crown) g.lineTo(s.x0 + x, s.y0 + y - 1.3); g.stroke(); }
      for (const [set, k] of [[this.dim, 0.3], [this.lit, 0.72]]) for (const p of this.snow) {
        const u = p.t / p.life; g.globalAlpha = k * p.a * Math.min(1, u * 9) * (1 - u) ** 1.2; g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(p.turn) * 0.5); g.drawImage(set[p.k], -p.r * 1.7, -p.r * 1.3, p.r * 3.4, p.r * 2.6); g.restore();
      }
      g.fillStyle = tone[0]; for (const p of this.grains) { g.globalAlpha = 0.9 * (1 - p.t / p.life); g.fillRect(p.x, p.y, p.r * 1.4, p.r * 2); } g.globalAlpha = 1;
    }
    for (const l of this.lamps) if (l.t > 0) {
      const a = Math.min(1, l.t) * clamp((45 - l.t) / 8, 0, 1), s = 11 * l.s, f = 0.85 + 0.15 * Math.sin(t * 7 + l.ph), gl = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, s * 5); gl.addColorStop(0, `rgba(255,176,90,${0.42 * a * f})`); gl.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = gl; g.fillRect(l.x - s * 5, l.y - s * 5, s * 10, s * 10);
      const b = g.createLinearGradient(0, l.y - s, 0, l.y + s); b.addColorStop(0, `rgba(238,120,60,${a})`); b.addColorStop(1, `rgba(255,226,150,${a})`); g.fillStyle = b; g.beginPath(); g.moveTo(l.x - s * 0.5, l.y + s); g.bezierCurveTo(l.x - s * 1.1, l.y - s * 0.4, l.x - s * 0.8, l.y - s * 1.15, l.x, l.y - s * 1.15); g.bezierCurveTo(l.x + s * 0.8, l.y - s * 1.15, l.x + s * 1.1, l.y - s * 0.4, l.x + s * 0.5, l.y + s); g.closePath(); g.fill();
    }
    g.strokeStyle = dark; g.lineWidth = 1.7; for (const b of this.birds) { const f = Math.sin(b.ph) * b.s * 0.7; g.beginPath(); g.moveTo(b.x - b.s, b.y - f); g.quadraticCurveTo(b.x - b.s * 0.4, b.y - b.s * 0.4 - f * 0.4, b.x, b.y); g.quadraticCurveTo(b.x + b.s * 0.4, b.y - b.s * 0.4 - f * 0.4, b.x + b.s, b.y - f); g.stroke(); }
    if (this.eagle) this.drawEagle(g, this.eagle);
    g.restore();
  }

  // soaring, seen from the valley: broad wings held in a shallow V, each ending in spread fingers, a fan of a tail
  drawEagle(g, e) {
    const s = e.size, d = e.vx < 0 ? -1 : 1, beat = e.flap > 0 ? Math.sin(e.ph) * 0.42 : Math.sin(this.t * 0.9) * 0.035; e.at = [e.x, e.y];
    e.face = lerp(e.face ?? d, clamp(e.vx / 70, -1, 1), 0.06);
    g.save(); g.translate(e.x, e.y); g.rotate((e.bank || 0) * 0.9 + e.face * 0.1); g.scale(s, s);
    g.fillStyle = '#54413a'; g.beginPath(); g.moveTo(-0.07, 0.1); g.lineTo(-e.face * 0.16 - 0.17, 0.5); g.quadraticCurveTo(-e.face * 0.18, 0.57, -e.face * 0.16 + 0.17, 0.5); g.lineTo(0.07, 0.1); g.fill();   // the tail
    g.strokeStyle = '#e6dccf'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-e.face * 0.14 - 0.12, 0.4); g.lineTo(-e.face * 0.14 + 0.12, 0.4); g.stroke();
    for (const w of [-1, 1]) {
      const up = -0.3 - beat, near = 1 - 0.16 * w * e.face, X = u => w * u * near, Y = u => up * u ** 1.5 + 0.06 * u;
      g.fillStyle = w * e.face > 0 ? '#5d483c' : '#4a3a36'; g.beginPath(); g.moveTo(0, -0.12); g.quadraticCurveTo(X(0.5), Y(0.5) - 0.24, X(1.06), Y(1.06) - 0.1);
      for (let i = 0; i < 5; i++) { const tx = 1.56 - i * 0.1, ty = Y(1.4) - 0.1 + i * 0.105; g.lineTo(X(tx), ty); g.lineTo(X(1.17 - i * 0.05), Y(1.1) + 0.0 + i * 0.062); }   // the fingers
      g.quadraticCurveTo(X(0.55), Y(0.55) + 0.36, 0, 0.16); g.fill();
      g.strokeStyle = 'rgba(214,180,132,.55)'; g.lineWidth = 0.045; g.beginPath(); g.moveTo(X(0.2), Y(0.2) + 0.02); g.quadraticCurveTo(X(0.6), Y(0.6) + 0.02, X(1.02), Y(1.02) + 0.02); g.stroke();
    }
    g.fillStyle = '#6a4f3c'; g.beginPath(); g.ellipse(0, 0.04, 0.12, 0.27, 0, 0, TAU); g.fill();
    g.fillStyle = '#c99a55'; g.beginPath(); g.ellipse(e.face * 0.07, -0.22, 0.1, 0.1, 0, 0, TAU); g.fill(); g.fillStyle = '#efb63a'; g.beginPath(); g.moveTo(e.face * 0.13, -0.28); g.lineTo(e.face * 0.28, -0.2); g.lineTo(e.face * 0.12, -0.17); g.fill();
    g.restore();
  }
}

// a billow of powder: many small lobes heaped together, and the same again only where the light falls on them, so a cloud
// of them has tops and hollows
function billow(seed) {
  let h = seed * 7919 + 17; const r = () => ((h = (h * 16807) % 2147483647) / 2147483647), S = 96, make = () => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d')]; };
  const [all, a] = make(), [top, b] = make(), dot = (g, x, y, q, k) => { const f = g.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, `rgba(255,255,255,${k})`); f.addColorStop(0.55, `rgba(255,255,255,${k * 0.6})`); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); };
  for (let i = 0; i < 34; i++) { const an = r() * TAU, d = Math.sqrt(r()) * S * 0.33, x = S / 2 + Math.cos(an) * d, y = S / 2 + Math.sin(an) * d * 0.8, q = S * (0.05 + r() * 0.1); dot(a, x, y, q, 0.6); dot(b, x + q * 0.22, y - q * 0.3, q * 0.72, 0.62); }
  return { all, top };
}

function tint(sprite, col) { const c = document.createElement('canvas'); c.width = sprite.width; c.height = sprite.height; const g = c.getContext('2d'); g.drawImage(sprite, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
