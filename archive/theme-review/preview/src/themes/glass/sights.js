// The rare sightings of the glass garden, each announced with a soft ting: a hot-air balloon blown in ribs of colour, a
// rainbow thrown by the sun, a whole kaleidoscope of butterflies, a golden hummingbird, and at night falling stars.
// Each has when(c), how long it stays, make(e, R), step(e, R, q, dt) with q how far through it is, and draw(e, g, R, q).

import { TAU, rgba } from './glass.js';

const { sin, cos, PI } = Math;
const fade = q => Math.min(1, q * 8, (1 - q) * 8);

export const SIGHTS = {
  balloon: {
    len: 55, when: c => !c.rain,
    make(e, R) {
      const cs = ['#e8283c', '#ffc21e', '#1c8af0', '#12a89a', '#8a3af0'];
      R.pic = e.make(150, 210, 75, 90, 0.9, G => {
        for (const [x, w, i] of [[-50, 20, 0], [50, 20, 4], [-35, 26, 1], [35, 26, 3], [-16, 30, 2], [17, 30, 0], [0, 26, 1]]) G.piece([x - w, -84, x + w, 66], s => { s.fillStyle = cs[i]; s.beginPath(); s.moveTo(x * 0.18, 62); s.bezierCurveTo(x - w * 0.6, 26, x - w * 1.1, -20, x * 0.75 - w * 0.4, -58 + Math.abs(x) * 0.5); s.quadraticCurveTo(x * 0.4, -86 + Math.abs(x) * 0.55, x * 0.75 + w * 0.4, -58 + Math.abs(x) * 0.5); s.bezierCurveTo(x + w * 1.1, -20, x + w * 0.6, 26, x * 0.18 + 4, 62); s.fill(); }, { solid: 0.2, alpha: 0.8 });
        const { g } = G; g.strokeStyle = 'rgba(120,80,40,0.7)'; g.lineWidth = 1; for (const x of [-9, -3, 3, 9]) { g.beginPath(); g.moveTo(x * 1.1, 58); g.lineTo(x, 88); g.stroke(); } G.ball(0, 97, 13, 10, '#b8742c', { box: 0.3, alpha: 1 });
      });
    },
    step(e, R, q) { R.x = -90 + (e.W + 180) * q; R.y = e.H * (0.3 - 0.13 * sin(q * PI)) + sin(e.t * 0.7) * 7; },
    draw(e, g, R) { e.lay(g, R.pic, R.x, R.y, 0.9 * e.u, sin(e.t * 0.6) * 0.04); },
  },
  rainbow: {
    len: 26, when: c => !c.night,
    make(e, R) { R.cs = ['#ff3a4a', '#ff8a1c', '#ffd21e', '#3ac85a', '#1ca8ff', '#4a5af0', '#a03af0']; },
    draw(e, g, R, q) { g.save(); g.beginPath(); g.rect(0, 0, e.W, e.H * 0.7); g.clip(); g.globalAlpha = fade(q) * 0.42; const w = e.H * 0.016, cx = e.W * 0.42, cy = e.H * 0.98, len = PI * Math.min(1, q * 5); R.cs.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, e.H * 0.86 - i * w * 0.92, PI, PI + len); g.stroke(); }); g.globalAlpha *= 1.4; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = w * 0.22; g.beginPath(); g.arc(cx, cy, e.H * 0.86 - w * 0.9, PI, PI + len); g.stroke(); g.restore(); },
  },
  butterflies: {
    len: 24, when: c => !c.rain,
    make(e, R) { const r = e.r; R.list = Array.from({ length: 22 }, (_, i) => ({ kit: e.kits.butterfly[i % e.kits.butterfly.length], d: r() * 0.42, y: 0.18 + r() * 0.42, s: 0.24 + r() * 0.22, ph: r() * TAU, f: 11 + r() * 5 })); },
    draw(e, g, R, q) { for (const b of R.list) { const p = (q - b.d) / 0.58; if (p < 0 || p > 1) continue; const x = -40 + (e.W + 80) * p, y = e.H * (b.y + sin(p * 9 + b.ph) * 0.07); e.creature(g, 'butterfly', b.kit, x, y, b.s * e.u, { t: e.t, ph: b.ph, fly: 1, flap: e.t * b.f + b.ph, tilt: 0.7 + cos(p * 9 + b.ph) * 0.4, hide: 0 }); } },
  },
  golden: {
    len: 22, when: c => !c.night && !c.rain,
    make(e, R) { R.kit = e.kit('hummingbird', ['#ffb800', '#fff0a0']); R.x = -50; R.y = e.H * 0.4; R.go = 0; R.at = e.plants.filter(p => p.tall).sort(() => e.r() - 0.5).slice(0, 4); },
    step(e, R, q, dt) { const i = Math.floor(q * 5), p = R.at[i], T = p ? e.tip(p) : { x: e.W + 90, y: e.H * 0.2 }, tx = p ? T.x - 46 * e.u : T.x, ty = T.y - 34 * e.u; R.x += (tx - R.x) * Math.min(1, dt * 2.4); R.y += (ty - R.y) * Math.min(1, dt * 2.4); if (e.r() < dt * 14) e.spark(R.x + (e.r() - 0.5) * 30, R.y + (e.r() - 0.5) * 30, 0.5, '#ffe07a'); },
    draw(e, g, R) { e.glow(g, R.x, R.y, 70 * e.u, '#ffd24a', 0.45); e.creature(g, 'hummingbird', R.kit, R.x, R.y + sin(e.t * 3) * 4, 0.95 * e.u, { t: e.t, flap: e.t * 46, look: 0, ph: 0 }); },
  },
  meteors: {
    len: 14, when: c => c.night && !c.rain,
    make(e, R) { R.list = Array.from({ length: 7 }, (_, i) => ({ at: 0.02 + i * 0.12 + e.r() * 0.05, x: 0.15 + e.r() * 0.8, y: 0.04 + e.r() * 0.22, c: ['#a8d8ff', '#ffd0f0', '#fff0b0'][i % 3] })); },
    draw(e, g, R, q) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const m of R.list) { const p = (q - m.at) / 0.1; if (p < 0 || p > 1) continue; const L = e.H * 0.34, x = m.x * e.W - L * p * 1.3, y = m.y * e.H + L * p * 0.6, tl = L * 0.42 * sin(p * PI), gr = g.createLinearGradient(x, y, x + tl * 1.3, y - tl * 0.6); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.2, rgba(m.c, 0.8)); gr.addColorStop(1, rgba(m.c, 0)); g.strokeStyle = gr; g.lineWidth = 3 * e.u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + tl * 1.3, y - tl * 0.6); g.stroke(); e.glow(g, x, y, 16 * e.u, m.c, 0.9 * sin(p * PI)); } g.restore(); },
  },
};
