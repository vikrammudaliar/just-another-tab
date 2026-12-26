// The glass garden's creatures: butterflies with leaded wings, small round birds, a hummingbird and a crab. Each is blown
// once in parts, every part with the joint it turns on at its origin, and put together each frame, posed by what it is
// doing. Units are their own: a songbird about 60 long, facing right.

import { TAU, mixHex, rgba } from './glass.js';
import { petal } from './garden.js';

const { sin, cos, PI, abs, max } = Math;
const at = (g, p, x, y, a = 0, sx = 1, sy = 1) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(p.c, -p.ox, -p.oy, p.w, p.h); g.restore(); };
const eye = (G, x, y, r) => { const { g } = G; g.fillStyle = '#17131f'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.32, y - r * 0.38, r * 0.36, 0, TAU); g.fill(); g.globalAlpha = 0.6; g.beginPath(); g.arc(x + r * 0.34, y + r * 0.36, r * 0.17, 0, TAU); g.fill(); g.globalAlpha = 1; };

export const MAKE = {
  butterfly: (mk, [a, b]) => {
    const lead = '#2a1838', o = { line: lead, belly: 0.62, flat: 0.5, alpha: 0.76, solid: 0.2, veins: 4, vein: rgba(lead, 0.5) };
    return {
      wing: mk(62, 82, 6, 44, G => { petal(G, 0, 3, 2.25, 34, 30, [mixHex(b, '#ffffff', 0.3), b, mixHex(b, lead, 0.25)], o); petal(G, 0, 0, 0.92, 50, 36, [mixHex(a, '#fff2c0', 0.5), a, mixHex(a, lead, 0.2)], o); for (const [x, y, r] of [[32, -22, 3.2], [39, -14, 2.2], [20, 18, 3]]) G.ball(x, y, r, r, '#fff4d0', { alpha: 0.9 }); }),
      body: mk(20, 50, 10, 26, G => { G.piece([-4, -14, 4, 20], s => { s.fillStyle = '#3a2550'; s.beginPath(); s.ellipse(0, 3, 2.8, 16, 0, 0, TAU); s.fill(); }, { solid: 0.7, alpha: 1 }); G.ball(0, -13, 3.8, 3.8, '#3a2550', { alpha: 1 }); const { g } = G; g.strokeStyle = lead; g.lineWidth = 0.8; g.lineCap = 'round'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d, -16); g.quadraticCurveTo(d * 2, -22, d * 7, -24); g.stroke(); G.ball(d * 7, -24, 1.4, 1.4, a, { alpha: 1 }); } }),
    };
  },
  bird: (mk, [a, b, c]) => ({
    tail: mk(44, 26, 40, 13, G => { for (const q of [-0.2, 0.2, 0]) petal(G, 0, 0, -PI / 2 + q, 36, 11, [a, mixHex(a, '#101850', 0.2), mixHex(a, '#ffffff', 0.3)], { belly: 0.75, flat: 0.8 }); }),
    body: mk(64, 48, 32, 26, G => { G.piece([-28, -20, 26, 20], s => { const gr = s.createLinearGradient(0, -16, 0, 18); gr.addColorStop(0, a); gr.addColorStop(0.5, a); gr.addColorStop(0.72, b); gr.addColorStop(1, b); s.fillStyle = gr; s.beginPath(); s.moveTo(-26, -4); s.bezierCurveTo(-14, -20, 22, -24, 24, 0); s.bezierCurveTo(24, 20, -8, 22, -26, -4); s.fill(); }, { solid: 0.45, alpha: 0.92 }); }),
    head: mk(54, 54, 22, 34, G => { G.piece([12, -6, 28, 6], s => { s.fillStyle = '#ff9a2a'; s.beginPath(); s.moveTo(13, -4); s.lineTo(24, 1); s.lineTo(13, 4); s.fill(); }, { solid: 0.8, alpha: 1 }); G.piece([-17, -18, 17, 17], s => { const gr = s.createLinearGradient(0, -16, 0, 16); gr.addColorStop(0, a); gr.addColorStop(0.55, a); gr.addColorStop(0.8, b); gr.addColorStop(1, b); s.fillStyle = gr; s.beginPath(); s.arc(0, 0, 15.6, 0, TAU); s.fill(); }, { solid: 0.4, alpha: 0.95 }); if (c) petal(G, -3, -13, -0.7, 15, 8, [a, c], { tip: 0.8 }); eye(G, 6.5, -1.5, 3.9); const { g } = G; g.fillStyle = 'rgba(255,90,110,0.4)'; g.beginPath(); g.arc(3, 6, 3, 0, TAU); g.fill(); }),
    wing: mk(52, 40, 45, 14, G => { for (const [q, l] of [[-1.95, 28], [-1.75, 34], [-1.55, 38]]) petal(G, 0, 2, q, l, 13, [mixHex(a, '#ffffff', 0.25), a, mixHex(a, '#101850', 0.3)], { belly: 0.66, flat: 0.8 }); }),
    leg: mk(10, 14, 5, 1, G => { const { g } = G; g.strokeStyle = '#d9762a'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 9); g.moveTo(-3, 11); g.lineTo(0, 9); g.lineTo(4, 11); g.stroke(); }),
  }),
  hummingbird: (mk, [a, b]) => ({
    tail: mk(30, 22, 26, 6, G => { for (const q of [-0.35, 0.1]) petal(G, 0, 0, -PI / 2 - 0.5 + q, 23, 8, [a, mixHex(a, '#101850', 0.3)], { tip: 0.6 }); }),
    body: mk(44, 34, 22, 17, G => G.piece([-19, -12, 18, 13], s => { const gr = s.createLinearGradient(0, -10, 0, 12); gr.addColorStop(0, a); gr.addColorStop(0.6, mixHex(a, b, 0.5)); gr.addColorStop(1, '#fff4e8'); s.fillStyle = gr; s.beginPath(); s.moveTo(-18, 4); s.bezierCurveTo(-8, -14, 16, -16, 17, -3); s.bezierCurveTo(16, 11, -6, 14, -18, 4); s.fill(); }, { solid: 0.5, alpha: 0.95 })),
    head: mk(56, 28, 12, 14, G => { G.piece([7, -2, 40, 3], s => { s.strokeStyle = '#3a2c44'; s.lineWidth = 1.8; s.beginPath(); s.moveTo(8, 0); s.quadraticCurveTo(24, -1, 37, 2); s.stroke(); }, { alpha: 1 }); G.piece([-11, -11, 11, 11], s => { const gr = s.createLinearGradient(0, -9, 0, 10); gr.addColorStop(0, a); gr.addColorStop(0.5, a); gr.addColorStop(0.65, b); gr.addColorStop(1, b); s.fillStyle = gr; s.beginPath(); s.arc(0, 0, 10, 0, TAU); s.fill(); }, { solid: 0.4, alpha: 0.95 }); eye(G, 3.6, -1.6, 2.8); }),
    wing: mk(20, 48, 10, 44, G => petal(G, 0, 0, -0.1, 42, 14, ['#ffffff', mixHex(a, '#ffffff', 0.5), a], { belly: 0.6, alpha: 0.55, veins: 4, flat: 0.6 })),
  }),
  crab: (mk, [a]) => {
    const clear = '#fff0e6', lite = mixHex(a, '#ffb070', 0.4);
    return {
      shell: mk(96, 70, 48, 38, G => {
        G.piece([-34, 4, 34, 26], s => { s.fillStyle = clear; s.beginPath(); s.ellipse(0, 12, 32, 12, 0, 0, TAU); s.fill(); }, { alpha: 0.7, solid: 0.2 });
        G.piece([-46, -30, 46, 20], s => { const gr = s.createLinearGradient(0, -28, 0, 18); gr.addColorStop(0, a); gr.addColorStop(0.55, lite); gr.addColorStop(1, mixHex(clear, a, 0.3)); s.fillStyle = gr; s.beginPath(); s.moveTo(-43, -8); for (let i = 0; i <= 18; i++) { const q = i / 18, x = -43 + q * 86, y = -8 - 21 * Math.pow(sin(q * PI), 0.75); s.lineTo(x, y + (i % 2 ? -2.6 : 0)); } s.bezierCurveTo(38, 10, 18, 18, 0, 18); s.bezierCurveTo(-18, 18, -38, 10, -43, -8); s.fill(); }, { solid: 0.5, alpha: 0.95 });
        const { g } = G; g.fillStyle = 'rgba(255,240,210,0.55)'; for (const [x, y, r] of [[-22, -6, 1.6], [14, -14, 1.3], [24, -4, 1.8], [-8, -16, 1.2], [4, -4, 1], [-30, 0, 1]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
        g.strokeStyle = 'rgba(120,20,10,0.7)'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.arc(0, -2, 6, 0.35, PI - 0.35); g.stroke(); g.fillStyle = 'rgba(255,90,110,0.4)'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 15, 0, 5, 3, 0, 0, TAU); g.fill(); }
      }),
      eye: mk(14, 26, 7, 22, G => { const { g } = G; g.strokeStyle = lite; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -10); g.stroke(); eye(G, 0, -14, 5); }),
      thigh: mk(34, 14, 4, 7, G => G.piece([-3, -6, 28, 6], s => { const gr = s.createLinearGradient(0, 0, 26, 0); gr.addColorStop(0, clear); gr.addColorStop(1, lite); s.strokeStyle = gr; s.lineWidth = 8; s.beginPath(); s.moveTo(1, 0); s.lineTo(22, 0); s.stroke(); }, { alpha: 0.7, solid: 0.4 })),
      shin: mk(38, 14, 5, 7, G => G.piece([-4, -6, 32, 6], s => { const gr = s.createLinearGradient(0, 0, 30, 0); gr.addColorStop(0, a); gr.addColorStop(0.5, lite); gr.addColorStop(1, clear); s.fillStyle = gr; s.beginPath(); s.moveTo(-2, -4); s.quadraticCurveTo(12, -6, 30, 1); s.quadraticCurveTo(10, 6, -2, 4); s.closePath(); s.fill(); }, { alpha: 0.75, solid: 0.4 })),
      arm: mk(34, 18, 5, 9, G => G.piece([-4, -8, 28, 8], s => { s.strokeStyle = a; s.lineWidth = 11; s.beginPath(); s.moveTo(2, 0); s.lineTo(20, 0); s.stroke(); }, { solid: 0.5 })),
      claw: mk(48, 36, 8, 20, G => { petal(G, 10, -2, 1.25, 30, 14, [a, lite, clear], { tip: 1, curl: 7, flat: 1 }); G.piece([-6, -15, 22, 13], s => { s.fillStyle = a; s.beginPath(); s.ellipse(8, -1, 13, 12, 0, 0, TAU); s.fill(); }, { solid: 0.5 }); }),
      pinch: mk(40, 22, 4, 10, G => petal(G, 0, 0, 1.75, 28, 12, [a, lite, clear], { tip: 1, curl: -7, flat: 1 })),
    };
  },
};

/** Draws one: g is already at its place, scaled to its units. b: { t, ph, fly 0..1, flap, face, look, call, down, go, step, wave, hide } */
export function draw(g, kind, p, b) { DRAW[kind](g, p, b); }
const DRAW = {
  butterfly(g, p, b) {   // wings folded up when it rests, beating when it flies
    const beat = b.fly > 0.5 ? abs(sin(b.flap)) * 0.88 + 0.12 : 0.34 + 0.3 * sin(b.t * 1.7 + b.ph) + 0.3 * (1 - b.fly) * (1 - b.hide) - 0.2 * b.hide;
    g.rotate(b.tilt || 0);
    for (const d of [-1, 1]) at(g, p.wing, d * 1.5, 0, 0, d * max(0.1, beat), 1);
    at(g, p.body, 0, 0);
  },
  bird(g, p, b) {
    const f = b.fly, w = sin(b.flap), dip = b.down * 0.5;
    g.rotate(-f * 0.12 + dip * 0.5 - (b.call || 0) * 0.12);
    if (f > 0.3) at(g, p.wing, -2, -8, 0.6, 0.9, w > 0 ? -w * 1.5 : -w * 1.1);
    else { at(g, p.leg, -5, 15); at(g, p.leg, 4, 15); }
    at(g, p.tail, -20, -1, 0.12 + sin(b.t * 2.6 + b.ph) * 0.08 * (1 - f) - (b.call || 0) * 0.2);
    at(g, p.body, 0, 0, -f * 0.05);
    at(g, p.head, 16, -13 + dip * 14, b.look * 0.35 + dip - (b.call || 0) * 0.35);
    if (f > 0.3) at(g, p.wing, 2, -6, 0.75, 1, w > 0 ? -w * 1.7 : -w * 1.2); else at(g, p.wing, 6, -4, 0.1 - b.shake * sin(b.t * 40) * 0.5 - b.stretch * 0.5, 0.95, 1 + b.stretch * 0.4);
  },
  hummingbird(g, p, b) {
    const w = sin(b.flap); g.rotate(-0.4 + (b.look || 0) * 0.3);
    g.globalAlpha *= 0.7; at(g, p.wing, -1, -7, -0.5 + w * 0.9, 1, 1); g.globalAlpha /= 0.7;
    at(g, p.tail, -15, 4, sin(b.t * 3) * 0.12); at(g, p.body, 0, 0); at(g, p.head, 14, -9, 0.35);
    at(g, p.wing, 1, -6, -0.2 - w * 1.1, 1, 1);
  },
  crab(g, p, b) {
    const go = b.go, s = b.step, w = b.wave, bob = abs(sin(s * 2)) * 2 * go + (1 - go) * sin(b.t * 1.8 + b.ph) * 0.8, low = b.hide * 9;
    g.translate(0, -20 - bob + low);
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
      const lift = max(0, sin(s * 2 + i * 2.1 + (d > 0 ? PI : 0))) * go, sw = cos(s * 2 + i * 2.1 + (d > 0 ? PI : 0)) * 0.22 * go, x = d * (30 - i * 4), y = -2 + i * 6;
      g.save(); g.translate(x, y); g.scale(d, 1); const a = -0.75 + i * 0.4 - lift * 0.35 + sw + b.hide * 0.35; g.rotate(a); g.drawImage(p.thigh.c, -p.thigh.ox, -p.thigh.oy, p.thigh.w, p.thigh.h); g.translate(24, 0); g.rotate(-a + 1.15 + i * 0.12 + lift * 0.2 - b.hide * 0.5); g.drawImage(p.shin.c, -p.shin.ox, -p.shin.oy, p.shin.w, p.shin.h); g.restore();
    }
    for (const d of [-1, 1]) { const v = d > 0 ? w : w * 0.7, sn = 0.5 + 0.5 * sin(b.t * (w > 0.2 ? 9 : 1.6) + d); g.save(); g.translate(d * 32, -12); g.scale(d, 1); g.rotate(-0.8 - v * 0.55 - sin(b.t * 7) * 0.12 * v + b.hide * 0.6); g.drawImage(p.arm.c, -p.arm.ox, -p.arm.oy, p.arm.w, p.arm.h); g.translate(23, 0); g.rotate(-1 + v * 0.2); at(g, p.pinch, 14, 6, 0.1 + sn * 0.38); g.drawImage(p.claw.c, -p.claw.ox, -p.claw.oy, p.claw.w, p.claw.h); g.restore(); }
    for (const d of [-1, 1]) at(g, p.eye, d * 11 + b.look * 1.5, -24 + low * 0.8, d * 0.1 + sin(b.t * 1.3 + d) * 0.06);
    at(g, p.shell, 0, 0);
  },
};
