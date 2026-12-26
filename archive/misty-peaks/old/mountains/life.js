// What answers a click on the Misty peaks, and what lives there. An eagle rides the air over the valley; call it and it
// comes round to where you clicked. A click on the snow sets off an avalanche, on the pines sends birds up out of them,
// and at night a click on the sky brings a falling star and one in the valley lets a paper lantern go. Rarely, someone
// large and shaggy crosses the ridge of the great peak, a balloon drifts by, or the northern lights come out. Drawn on the
// weather's canvas (animate.js), in the painting's units: 900 tall.

const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Peaks {
  /** @param weather the Weather that draws us: its painting, state and sprite */
  constructor(weather, at) {
    this.w = weather; Object.assign(this, at);   // sky: the skyline as [x, y] every so often; ridge: the great peak's crest
    this.t = 0; this.eagle = null; this.nextEagle = 1.5 + Math.random() * 2; this.snow = []; this.slides = []; this.birds = []; this.lamps = []; this.stars = []; this.shake = 0;
    this.rare = null; this.nextRare = Math.random() < 1 / 12 ? 8 + Math.random() * 14 : 180 + Math.random() * 300;
  }
  get night() { return this.w.state.time === 'night'; }
  skyline(x) { const s = this.sky, i = clamp((x - s[0][0]) / (s[1][0] - s[0][0]), 0, s.length - 1.001), k = Math.floor(i); return lerp(s[k][1], s[k + 1][1], i - k); }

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
    if (y < 632) {   // the snow lets go
      if (this.slides.length < 4) { this.slides.push({ x, y, x0: x, t: 0, w: 14, lean: (R() - 0.5) * 34, end: 655 + R() * 26 }); this.w.hooks.cue?.('wash', pan); }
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
      s.t += dt; const v = 60 + s.t * 95; s.y += v * dt; s.x += s.lean * dt; s.w += 34 * dt;
      if (s.y < s.end) for (let i = 0; i < 5; i++) if (this.snow.length < 420) this.snow.push({ x: s.x + (R() - 0.5) * s.w * 2, y: s.y + (R() - 0.7) * 22, vx: s.lean * 0.5 + (R() - 0.5) * 34, vy: v * (0.25 + R() * 0.45), r: 7 + R() * 9 + s.t * 5, t: 0, life: 1.7 + R() * 1.7, a: 0.5 + R() * 0.5 });
    }
    this.slides = this.slides.filter(s => s.y < s.end);
    for (const p of this.snow) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 1 - 1.3 * dt; p.vx *= 1 - 0.5 * dt; p.vy -= 5 * dt; p.r += 13 * dt; }
    this.snow = this.snow.filter(p => p.t < p.life);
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
      g.save(); g.globalAlpha = clamp(a, 0, 1); g.translate(x, y + 2); g.scale(s, s); g.fillStyle = g.strokeStyle = night ? '#cdd8f4' : '#59648f'; g.lineWidth = 0.17;
      for (const o of [0, Math.PI]) { g.beginPath(); g.moveTo(0, -0.42); g.lineTo(Math.sin(ph + o) * 0.15 * walk + (walk ? 0 : o ? 0.09 : -0.09), 0); g.stroke(); }
      g.beginPath(); g.ellipse(0, -0.64, 0.21, 0.31, 0.12, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0.08, -0.98, 0.13, 0.15, 0, 0, TAU); g.fill();
      g.lineWidth = 0.11; for (const o of [0, Math.PI]) { const up = q.wave && !o; g.beginPath(); g.moveTo(0.02, -0.82); if (up) g.quadraticCurveTo(0.34, -0.95, 0.32 + Math.sin(t * 11) * 0.1, -1.24); else g.quadraticCurveTo((o ? -0.24 : 0.24), -0.62, 0.02 + (o ? -0.13 : 0.13) + Math.sin(ph + o) * -0.16 * walk, -0.36); g.stroke(); }
      g.fillStyle = night ? '#2a3560' : '#f4f6ff'; g.beginPath(); g.ellipse(0.13, -0.98, 0.065, 0.075, 0, 0, TAU); g.fill(); g.restore();
    }
    if (this.snow.length) {   // the avalanche: powder rolling down and hanging in the air
      const sp = this.w.sprite(), k = night ? 0.3 : 0.8, sh = this.shade || (this.shade = tint(sp, '#7f8fc8'));
      for (const p of this.snow) { const u = p.t / p.life; g.globalAlpha = k * 0.5 * p.a * Math.min(1, u * 7) * (1 - u); g.drawImage(sh, p.x - p.r * 1.75, p.y - p.r * 0.75, p.r * 3.3, p.r * 2.4); }
      for (const p of this.snow) { const u = p.t / p.life; g.globalAlpha = k * p.a * Math.min(1, u * 7) * (1 - u); g.drawImage(sp, p.x - p.r * 1.5, p.y - p.r, p.r * 3, p.r * 2.1); }
      g.globalAlpha = 1; g.fillStyle = night ? 'rgba(190,205,245,.6)' : 'rgba(120,136,190,.55)'; for (const s of this.slides) for (let i = 0; i < 9; i++) { const a = i * 2.4 + s.t * 5; g.beginPath(); g.arc(s.x + Math.sin(a) * s.w * 0.85, s.y - Math.abs(Math.cos(a * 1.7)) * 16, 1.2 + (i % 3) * 0.9, 0, TAU); g.fill(); }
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

function tint(sprite, col) { const c = document.createElement('canvas'); c.width = sprite.width; c.height = sprite.height; const g = c.getContext('2d'); g.drawImage(sprite, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; }
