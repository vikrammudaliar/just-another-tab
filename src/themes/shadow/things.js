// What throws the shadows, besides the branch: the leaves and flowers of each season, the things standing on the
// window's sill, a sheer curtain, and whoever goes by outside. All of it is flat black, drawn in the window's own space
// (0 to 1 each way); the wall softens it. Things that must keep their proportions are drawn in units of the window's
// height, with `q` the window's height over its width.

const TAU = Math.PI * 2;
const P = d => new Path2D(d);

/* ---------- leaves and flowers: a unit long, from the stalk at 0 to the tip at 1 ---------- */

const star = (n, r0, r1, turn = 0) => { const p = new Path2D(); for (let i = 0; i <= n * 2; i++) { const a = turn + i / (n * 2) * TAU, r = i % 2 ? r0 : r1; p.lineTo(0.5 + Math.cos(a) * r, Math.sin(a) * r); } return p; };
const petals = (n, r, w, notch) => {
  const p = new Path2D();
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [0.5 + c * u - s * v, s * u + c * v]; p.moveTo(...at(0.05, 0)); p.bezierCurveTo(...at(r * 0.25, w), ...at(r * 0.8, w * 1.2), ...at(r, w * 0.35)); p.lineTo(...at(r * notch, 0)); p.lineTo(...at(r, -w * 0.35)); p.bezierCurveTo(...at(r * 0.8, -w * 1.2), ...at(r * 0.25, -w), ...at(0.05, 0)); }
  return p;
};
const MAPLE = P('M0,0 L.24,.0 C.16,-.1 .1,-.2 .06,-.27 L.2,-.25 L.18,-.42 L.32,-.34 L.36,-.54 L.47,-.42 L.5,-.26 L.62,-.34 L.64,-.22 L.78,-.24 L.76,-.13 L1,0 L.76,.13 L.78,.24 L.64,.22 L.62,.34 L.5,.26 L.47,.42 L.36,.54 L.32,.34 L.18,.42 L.2,.25 L.06,.27 C.1,.2 .16,.1 .24,.0 Z');
const OAK = P('M0,0 C.1,-.03 .14,-.12 .2,-.17 C.27,-.2 .32,-.15 .32,-.1 C.36,-.2 .44,-.27 .52,-.25 C.58,-.22 .57,-.15 .54,-.1 C.62,-.18 .72,-.21 .78,-.17 C.83,-.13 .8,-.08 .78,-.05 C.88,-.09 .99,-.07 1,0 C.99,.07 .88,.09 .78,.05 C.8,.08 .83,.13 .78,.17 C.72,.21 .62,.18 .54,.1 C.57,.15 .58,.22 .52,.25 C.44,.27 .36,.2 .32,.1 C.32,.15 .27,.2 .2,.17 C.14,.12 .1,.03 0,0Z');
const BLADE = P('M0,0 C.2,-.2 .6,-.24 1,0 C.6,.24 .2,.2 0,0Z');
const HEART = P('M0,0 C.02,-.16 .1,-.36 .28,-.36 C.5,-.35 .6,-.12 .78,-.05 C.86,-.02 .94,-.01 1.06,.02 C.94,.03 .86,.03 .78,.06 C.6,.13 .5,.35 .28,.36 C.1,.36 .02,.16 0,0Z');   // a peepal's, with its long tip
const FEATHER = (() => { const p = new Path2D(); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = 0.12 + i * 0.145, l = 0.27 * (1 - Math.abs(i - 2.2) * 0.12); p.moveTo(x, 0); p.quadraticCurveTo(x + l * 0.3, s * l * 0.3, x + l * 0.62, s * l); p.quadraticCurveTo(x + l * 0.75, s * l * 0.4, x + 0.02, 0); } p.rect(0, -0.008, 1, 0.016); return p; })();   // neem
const MONSTERA = P('M0,0 C.0,-.2 .1,-.42 .3,-.44 L.36,-.2 L.42,-.45 C.52,-.44 .58,-.4 .62,-.36 L.55,-.15 L.7,-.3 C.8,-.24 .86,-.18 .89,-.13 L.74,-.05 L.95,-.07 C1,-.03 1.02,-.01 1.04,0 C1.02,.01 1,.03 .95,.07 L.74,.05 L.89,.13 C.86,.18 .8,.24 .7,.3 L.55,.15 L.62,.36 C.58,.4 .52,.44 .42,.45 L.36,.2 L.3,.44 C.1,.42 .0,.2 0,0Z');
const TRIPLE = (() => { const p = new Path2D(); for (const [a, k] of [[-0.95, 0.62], [0.95, 0.62], [0, 0.78]]) p.addPath(BLADE, new DOMMatrix([Math.cos(a) * k, Math.sin(a) * k, -Math.sin(a) * k * 1.5, Math.cos(a) * k * 1.5, 0.18, 0])); return p; })();
const PLUM = petals(5, 0.42, 0.24, 0.97), CHERRY = petals(5, 0.52, 0.2, 0.78), FLAME = P('M.1,0 C.1,-.3 .5,-.5 .9,-.42 C.7,-.32 .66,-.2 .7,-.1 C.8,-.16 .95,-.12 1,.02 C.84,.02 .72,.1 .62,.2 C.4,.3 .12,.26 .1,0Z');

// per season: the leaf or leaves, how many to a twig, their size (share of the window), whether the midrib shows lit
export const FOLIAGE = {
  winter: null, cool: { of: [BLADE], n: 0.7, size: 0.07, rib: 1 },
  plum: { of: [PLUM, PLUM, star(8, 0.05, 0.13)], n: 2.6, size: 0.066 }, sakura: { of: [CHERRY], n: 3.6, size: 0.072 },
  spring: { of: [FLAME, FLAME, FLAME, TRIPLE], n: 2.6, size: 0.085 }, summer: { of: [OAK], n: 3, size: 0.115, rib: 1 },
  hot: { of: [FEATHER], n: 2.2, size: 0.15 }, monsoon: { of: [MONSTERA], n: 1, size: 0.17, rib: 1, most: 24 },
  autumn: { of: [MAPLE], n: 2, size: 0.105, rib: 1 }, postmonsoon: { of: [HEART], n: 2.6, size: 0.098, rib: 1 },
};
export const PETAL = P('M0,0 C.1,-.4 .7,-.5 1,-.14 L.88,0 L1,.14 C.7,.5 .1,.4 0,0Z');

/* ---------- the sill ---------- */

const flower = (g, x, y, r, n) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU; g.moveTo(x, y); g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.45, r * 0.3, a, 0, TAU); } g.fill(); };
const stem = (g, x0, y0, x1, y1, bend, w = 0.006) => { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); g.stroke(); };
const leafAt = (g, path, x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fill(path); g.restore(); };
// each stands on y = 0 with x = 0 its middle, in units of the window's height; t moves what moves
const SILL = {
  vase(g, t, wind, kind) {
    g.fill(P('M-.035,-.19 C-.03,-.15 -.075,-.12 -.075,-.07 C-.075,-.03 -.05,-.01 -.04,0 L.04,0 C.05,-.01 .075,-.03 .075,-.07 C.075,-.12 .03,-.15 .035,-.19Z'));
    for (let i = 0; i < 5; i++) {
      const sw = Math.sin(t * 1.1 + i * 1.7) * 0.007 * (1 + wind * 2), x = (i - 2) * 0.055 + sw * 2, y = -0.36 - [0.02, 0.1, 0.05, 0.13, 0][i];
      stem(g, (i - 2) * 0.01, -0.18, x, y, (i - 2) * 0.012);
      if (kind === 'tulip') g.fill(P(`M${x - 0.024},${y - 0.05} Q${x - 0.034},${y + 0.012} ${x},${y + 0.012} Q${x + 0.034},${y + 0.012} ${x + 0.024},${y - 0.05} L${x + 0.011},${y - 0.03} L${x},${y - 0.056} L${x - 0.011},${y - 0.03}Z`));
      else flower(g, x, y, kind === 'daisy' ? 0.042 : 0.03, kind === 'daisy' ? 10 : 5);
      if (i % 2) leafAt(g, BLADE, x * 0.5, y * 0.68, -1.2 + (i - 2) * 0.35, 0.1);
    }
  },
  teapot(g, t) { g.fill(P('M-.09,-.1 C-.1,-.03 -.07,0 -.05,0 L.05,0 C.07,0 .1,-.03 .09,-.1 C.08,-.15 .04,-.16 0,-.16 C-.04,-.16 -.08,-.15 -.09,-.1Z M-.015,-.185 a.015,.015 0 1,0 .03,0 a.015,.015 0 1,0 -.03,0 M.08,-.06 C.13,-.07 .12,-.13 .16,-.145 L.145,-.155 C.1,-.14 .11,-.1 .08,-.1Z')); g.lineWidth = 0.012; g.beginPath(); g.arc(-0.1, -0.085, 0.036, 1.1, 5.2); g.stroke(); steam(g, t, 0.155, -0.17); },
  mug(g, t) { g.fill(P('M-.045,-.1 L-.04,0 L.04,0 L.045,-.1Z')); g.lineWidth = 0.011; g.beginPath(); g.arc(0.05, -0.052, 0.026, -1.4, 1.5); g.stroke(); steam(g, t, -0.012, -0.12); steam(g, t + 2, 0.016, -0.12); },
  candle(g, t) { g.fill(P('M-.06,-.012 L.06,-.012 L.045,0 L-.045,0Z M-.014,-.17 L.014,-.17 L.014,-.01 L-.014,-.01Z')); const f = Math.sin(t * 9) * 0.004; g.fill(P(`M0,-.18 C.018,-.2 ${0.008 + f},-.225 ${f * 2},-.24 C-.01,-.22 -.016,-.2 0,-.18Z`)); },
  pumpkin(g) { g.beginPath(); for (const [x, r] of [[-0.05, 0.05], [0.05, 0.05], [0, 0.06]]) g.ellipse(x, -0.06, r, 0.062, 0, 0, TAU); g.fill(); g.lineWidth = 0.015; g.beginPath(); g.moveTo(0, -0.11); g.quadraticCurveTo(0.005, -0.145, 0.03, -0.15); g.stroke(); },
  fern(g, t, wind) { g.fill(P('M-.07,-.13 L.07,-.13 L.065,-.105 L.05,0 L-.05,0 L-.065,-.105Z')); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.3 + Math.sin(t * 1.2 + i) * 0.03 * (1 + wind); leafAt(g, FEATHER, (i - 4) * 0.008, -0.13, a, 0.24 - Math.abs(i - 4) * 0.012); } },
  cactus(g) { g.fill(P('M-.055,-.1 L.055,-.1 L.042,0 L-.042,0Z')); g.lineWidth = 0.044; g.beginPath(); g.moveTo(0, -0.1); g.lineTo(0, -0.27); g.stroke(); g.lineWidth = 0.03; g.beginPath(); g.moveTo(0, -0.17); g.quadraticCurveTo(0.055, -0.17, 0.055, -0.225); g.moveTo(0, -0.2); g.quadraticCurveTo(-0.05, -0.2, -0.05, -0.25); g.stroke(); flower(g, 0, -0.3, 0.026, 6); },
  books(g) { g.fillRect(-0.1, -0.03, 0.2, 0.03); g.fillRect(-0.085, -0.057, 0.18, 0.025); g.fillRect(-0.09, -0.09, 0.16, 0.03); },
  lamps(g, t) { for (const x of [-0.09, 0.02, 0.12]) { g.save(); g.translate(x, 0); g.fill(P('M-.045,-.03 C-.03,-.034 .03,-.034 .055,-.042 C.045,-.012 .022,0 0,0 C-.022,0 -.045,-.01 -.045,-.03Z')); const f = Math.sin(t * 8 + x * 40) * 0.004; g.fill(P(`M.03,-.045 C.045,-.062 ${0.038 + f},-.08 ${0.03 + f},-.095 C.02,-.078 .016,-.06 .03,-.045Z`)); g.restore(); } },
};
const steam = (g, t, x, y) => { g.save(); g.globalAlpha *= 0.45; g.lineWidth = 0.009; g.beginPath(); for (let i = 0; i <= 10; i++) { const v = i / 10; g.lineTo(x + Math.sin(v * 7 - t * 1.8) * 0.014 * (0.3 + v), y - v * 0.13); } g.stroke(); g.restore(); };
// what stands there in each season: [thing, across the window, size, kind of flower]
const ONSILL = {
  winter: [['candle', 0.72, 1], ['mug', 0.86, 1.05]], cool: [['books', 0.76, 1], ['mug', 0.9, 0.9]], plum: [['teapot', 0.78, 1.05]], sakura: [['vase', 0.8, 0.95, 'tulip']], spring: [['vase', 0.8, 1, 'daisy']],
  summer: [['vase', 0.8, 1.05, 'daisy']], hot: [['cactus', 0.84, 1.05]], monsoon: [['fern', 0.8, 1]], autumn: [['pumpkin', 0.72, 1.05], ['candle', 0.88, 0.95]], postmonsoon: [['lamps', 0.76, 1.1]],
};
export function drawSill(g, q, season, t, wind) {
  for (const [k, x, s, kind] of ONSILL[season] || []) { g.save(); g.translate(x, 1.004); g.scale(q * s, s); SILL[k](g, t, wind, kind); g.restore(); }
}

/** a sheer curtain drawn half back at the window's right edge, breathing with the wind: its cloth lets some light by */
export function drawCurtain(g, t, wind) {
  const edge = y => 0.93 - 0.05 * y + (0.012 + 0.03 * wind) * y * Math.sin(t * 0.9 - y * 2.6) - 0.05 * wind * y * y * (0.5 + 0.5 * Math.sin(t * 0.55));
  g.save();
  for (let i = 0; i < 4; i++) {   // folds laid over one another, so the cloth is darker where it gathers
    g.globalAlpha = 0.26; g.beginPath(); g.moveTo(1.2, -0.1);
    for (let j = 0; j <= 14; j++) { const y = -0.1 + j / 14 * 1.2, e = edge(Math.max(0, y)); g.lineTo(e + (1.02 - e) * i * 0.24 + 0.006 * Math.sin(y * 9 + i * 2 + t * 0.7), y); }
    g.lineTo(1.2, 1.1); g.fill();
  }
  g.restore();
}

/* ---------- whoever goes by ---------- */

const limb = (g, w, ...pts) => { g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke(); };
const bend = (x0, y0, x1, y1, l, way) => { const dx = x1 - x0, dy = y1 - y0, d = Math.min(l * 1.99, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, l * l - d * d / 4)) * way; return [(x0 + x1) / 2 - dy / d * h, (y0 + y1) / 2 + dx / d * h]; };

export const VISITORS = {
  // along the sill, a stop to sit and look about, and off again
  cat: { size: 0.31, speed: 0.12, sill: true, voice: 'meow', draw(g, v, t) {
    const sit = v.sit, wag = Math.sin(t * 1.9) * 0.14;
    if (sit > 0.5) {
      g.fill(P('M-.3,0 C-.34,-.2 -.22,-.42 -.06,-.56 C-.02,-.62 .16,-.62 .19,-.54 C.24,-.36 .24,-.15 .25,0Z'));
      g.save(); g.translate(0.09, -0.68); g.rotate((v.look || 0) * 0.16); g.translate((v.look || 0) * 0.05, 0); g.fill(P('M-.16,.0 C-.17,-.07 -.16,-.12 -.15,-.24 L-.05,-.14 L.05,-.14 L.15,-.24 C.16,-.12 .17,-.07 .16,.0 C.14,.09 .07,.13 0,.13 C-.07,.13 -.14,.09 -.16,.0Z')); g.lineWidth = 0.007; g.beginPath(); for (const s of [-1, 1]) for (const a of [-0.02, 0.02, 0.06]) { g.moveTo(s * 0.1, 0.03); g.lineTo(s * 0.27, 0.02 + a); } g.stroke(); g.restore();
      g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.24, -0.04); g.bezierCurveTo(-0.45, -0.02, -0.56 - wag * 0.3, -0.12, -0.5 - wag, -0.3 + wag * 0.5); g.stroke(); return;
    }
    const ph = v.x * 48;
    g.fill(P('M-.46,-.46 C-.36,-.54 -.1,-.5 .08,-.52 C.22,-.54 .36,-.6 .44,-.62 L.5,-.42 C.42,-.3 .3,-.26 .12,-.25 C-.1,-.22 -.3,-.22 -.42,-.28 C-.5,-.34 -.5,-.42 -.46,-.46Z'));
    g.save(); g.translate(0.53, -0.62 + Math.sin(ph * 2) * 0.008); g.fill(P('M-.13,.0 C-.14,-.06 -.12,-.1 -.12,-.2 L-.03,-.12 L.03,-.13 L.1,-.2 C.11,-.1 .14,-.05 .17,.02 C.14,.09 .06,.11 0,.11 C-.07,.11 -.12,.07 -.13,.0Z')); g.restore();
    for (const [x, o] of [[-0.36, 0], [-0.31, Math.PI], [0.24, Math.PI * 0.6], [0.31, Math.PI * 1.6]]) { const a = Math.sin(ph + o) * 0.13, up = Math.max(0, Math.cos(ph + o)) * 0.05, f = [x + a, -0.02 - up]; limb(g, 0.075, [x, -0.32], bend(x, -0.32, ...f, 0.165, x < 0 ? 1 : -1), f, [f[0] + 0.035, f[1]]); }
    g.lineWidth = 0.055; g.beginPath(); g.moveTo(-0.45, -0.42); g.bezierCurveTo(-0.62, -0.42, -0.62 + wag * 0.4, -0.66, -0.66 + wag, -0.86); g.stroke();
  } },
  // past the window outside
  bicycle: { size: 0.95, speed: 0.3, voice: 'chime', draw(g, v, t) {
    const R = 0.17, spin = v.x / (R * v.q * 0.95), pd = spin * 0.55, hub = [-0.02, -0.18], seat = [-0.12, -0.44], bar = [0.17, -0.5];
    g.lineWidth = 0.013; for (const x of [-0.27, 0.27]) { g.beginPath(); g.arc(x, -R, R, 0, TAU); g.stroke(); g.lineWidth = 0.004; g.beginPath(); for (let i = 0; i < 9; i++) { const a = spin + i / 9 * TAU; g.moveTo(x, -R); g.lineTo(x + Math.cos(a) * R, -R + Math.sin(a) * R); } g.stroke(); g.lineWidth = 0.013; }
    limb(g, 0.013, [-0.27, -R], hub, bar, [-0.1, -0.4], [-0.27, -R]); limb(g, 0.013, hub, seat); limb(g, 0.013, [0.27, -R], [0.17, -0.5], [0.13, -0.53]); limb(g, 0.02, [-0.17, -0.45], [-0.07, -0.45]);
    g.fill(P('M.17,-.47 L.31,-.47 L.29,-.36 L.19,-.36Z')); for (let i = 0; i < 4; i++) flower(g, 0.19 + i * 0.035, -0.5 - (i % 2) * 0.025, 0.026, 5);   // a basket of flowers
    for (const o of [0, Math.PI]) { const f = [hub[0] + Math.cos(pd + o) * 0.07, hub[1] + Math.sin(pd + o) * 0.07]; limb(g, 0.038, [-0.11, -0.48], bend(-0.11, -0.48, ...f, 0.185, -1), f); limb(g, 0.024, f, [f[0] + 0.045, f[1]]); }
    g.fill(P('M-.17,-.46 C-.17,-.6 -.1,-.7 -.03,-.74 L.03,-.7 C.02,-.62 -.03,-.54 -.05,-.46Z')); limb(g, 0.028, [-0.01, -0.69], [0.07, -0.57], bar);
    g.beginPath(); g.arc(0.03, -0.81, 0.055, 0, TAU); g.fill(); g.fill(P('M-.06,-.83 C-.03,-.93 .08,-.93 .1,-.84 L.15,-.825 L-.08,-.815Z'));
    g.lineWidth = 0.024; g.beginPath(); g.moveTo(-0.02, -0.74); for (let i = 1; i <= 8; i++) g.lineTo(-0.02 - i * 0.03, -0.74 + Math.sin(t * 7 - i * 0.8) * 0.006 * i); g.stroke();   // a scarf flying
  } },
  umbrella: { size: 1.02, speed: 0.11, draw(g, v, t) { person(g, v, t); g.fill(P('M-.3,-.84 C-.28,-1.05 -.12,-1.13 .04,-1.13 C.2,-1.13 .36,-1.05 .38,-.84 C.32,-.88 .26,-.88 .21,-.84 C.16,-.88 .1,-.88 .04,-.84 C-.02,-.88 -.08,-.88 -.13,-.84 C-.18,-.88 -.24,-.88 -.3,-.84Z')); limb(g, 0.012, [0.04, -1.16], [0.04, -0.5]); limb(g, 0.035, [-0.02, -0.65], [0.06, -0.55], [0.04, -0.62]); } },
  dogwalk: { size: 0.95, speed: 0.13, voice: 'yip', draw(g, v, t) {
    person(g, v, t); limb(g, 0.035, [-0.01, -0.66], [0.07, -0.54], [0.15, -0.5]);
    const ph = v.x * 60; g.save(); g.translate(0.5, 0); g.lineWidth = 0.007; g.beginPath(); g.moveTo(-0.35, -0.5); g.quadraticCurveTo(-0.15, -0.22, 0.1, -0.24); g.stroke();
    g.fill(P('M-.17,-.21 C-.1,-.25 .06,-.23 .12,-.26 L.13,-.33 L.16,-.3 C.2,-.33 .23,-.31 .24,-.28 L.3,-.26 C.29,-.23 .25,-.22 .21,-.215 C.19,-.17 .15,-.12 .12,-.11 L-.15,-.11 C-.19,-.14 -.19,-.18 -.17,-.21Z')); g.lineWidth = 0.024; for (const [x, o] of [[-0.14, 0], [-0.1, 3], [0.08, 2], [0.11, 5]]) { g.beginPath(); g.moveTo(x, -0.13); g.lineTo(x + Math.sin(ph + o) * 0.04, 0); g.stroke(); } g.lineWidth = 0.02; g.beginPath(); g.moveTo(-0.17, -0.2); g.quadraticCurveTo(-0.24, -0.24, -0.23 + Math.sin(t * 12) * 0.03, -0.33); g.stroke(); g.restore();
  } },
  kite: { size: 0.3, speed: 0.1, air: true, draw(g, v, t) { g.save(); g.rotate(0.5 + Math.sin(t * 1.7) * 0.25); g.fill(P('M0,-.42 L.26,-.05 L0,.42 L-.26,-.05Z')); g.lineWidth = 0.02; g.beginPath(); for (let i = 0; i <= 22; i++) g.lineTo(Math.sin(t * 4 - i * 0.45) * 0.05 * Math.min(1, i / 6), 0.42 + i * 0.05); g.stroke(); for (const i of [6, 12, 18]) { const x = Math.sin(t * 4 - i * 0.45) * 0.05, y = 0.42 + i * 0.05; g.fill(P(`M${x},${y} l-.09,-.05 l0,.1Z M${x},${y} l.09,-.05 l0,.1Z`)); } g.restore(); g.lineWidth = 0.008; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-0.6, 1.4, -1.8, 3); g.stroke(); } },
  butterfly: { size: 0.085, speed: 0.07, air: true, flit: true, draw(g, v, t) { const f = Math.abs(Math.cos(t * 9)); g.rotate(-0.4); g.save(); g.scale(0.25 + 0.75 * f, 1); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.fill(P('M.02,0 C.1,-.5 .6,-.75 .82,-.55 C.95,-.35 .6,.0 .3,.06 C.62,.1 .7,.4 .5,.6 C.3,.72 .06,.3 .02,.05Z')); g.restore(); } g.restore(); limb(g, 0.07, [0, -0.3], [0, 0.35]); limb(g, 0.025, [0, -0.3], [-0.14, -0.6]); limb(g, 0.025, [0, -0.3], [0.14, -0.6]); } },
  // the ones that seldom come by
  dragon: { size: 0.75, speed: 0.13, air: true, rare: true, draw(g, v, t) {
    const at = i => [-i * 0.036, Math.sin(t * 2 - i * 0.34) * 0.085 * Math.min(1, 0.35 + i / 14)];
    g.beginPath(); for (let i = 0; i <= 34; i++) { const [x, y] = at(i); g.lineTo(x, y - 0.052 * (1 - i / 36)); } for (let i = 34; i >= 0; i--) { const [x, y] = at(i); g.lineTo(x, y + 0.052 * (1 - i / 36)); } g.fill();
    g.beginPath(); for (let i = 1; i < 33; i += 1.6) { const [x, y] = at(i), s = 0.045 * (1 - i / 40), h = 0.052 * (1 - i / 36); g.moveTo(x + s * 0.7, y - h * 0.8); g.lineTo(x - s, y - h - s); g.lineTo(x - s * 0.8, y - h * 0.7); } g.fill();
    for (const i of [6, 20]) for (const o of [0, 1.5]) { const [x, y] = at(i + o); limb(g, 0.02, [x, y], [x - 0.04, y + 0.1 + Math.sin(t * 3 + o) * 0.01], [x + 0.02, y + 0.14]); limb(g, 0.009, [x + 0.02, y + 0.14], [x + 0.06, y + 0.13]); limb(g, 0.009, [x + 0.02, y + 0.14], [x + 0.05, y + 0.165]); }
    const [hx, hy] = at(0); g.save(); g.translate(hx, hy); g.rotate(Math.sin(t * 2) * 0.12);
    g.fill(P('M-.06,-.06 L.03,-.085 L.09,-.05 L.17,-.045 C.2,-.03 .2,-.01 .17,.0 L.08,.01 L.16,.03 C.15,.055 .1,.06 .04,.05 L-.06,.06 C-.13,.09 -.17,.07 -.21,.1 C-.18,.03 -.24,.02 -.26,-.02 C-.18,-.02 -.2,-.07 -.24,-.1 C-.16,-.1 -.12,-.07 -.06,-.06Z')); limb(g, 0.013, [0.01, -0.07], [-0.06, -0.15], [-0.14, -0.17]); limb(g, 0.01, [-0.06, -0.15], [-0.07, -0.2]);
    g.lineWidth = 0.007; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0.17, -0.02); g.bezierCurveTo(0.24, -0.02 + s * 0.05, 0.16 + Math.sin(t * 2.4) * 0.03, s * 0.12, 0.06, s * 0.15 + Math.sin(t * 2) * 0.02); g.stroke(); } g.restore();
  } },
  balloon: { size: 0.44, speed: 0.045, air: true, rare: true, draw(g, v, t) { g.rotate(Math.sin(t * 0.7) * 0.04); g.fill(P('M0,-.5 C.3,-.5 .4,-.28 .36,-.1 C.32,.08 .14,.2 .09,.32 L-.09,.32 C-.14,.2 -.32,.08 -.36,-.1 C-.4,-.28 -.3,-.5 0,-.5Z M-.08,.42 L.08,.42 L.065,.54 L-.065,.54Z')); g.lineWidth = 0.009; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * 0.085, 0.32); g.lineTo(s * 0.075, 0.42); } g.stroke(); g.beginPath(); g.arc(0.0, 0.385, 0.024, 0, TAU); g.arc(-0.04, 0.4, 0.02, 0, TAU); g.fill(); } },
  broom: { size: 0.46, speed: 0.16, air: true, rare: true, draw(g, v, t) { g.rotate(-0.12 + Math.sin(t * 1.3) * 0.06); limb(g, 0.022, [-0.35, 0.05], [0.5, 0]); g.fill(P('M-.3,.045 C-.42,-.02 -.52,-.02 -.64,-.04 L-.6,.03 L-.66,.06 L-.58,.09 L-.6,.15 C-.5,.13 -.4,.11 -.3,.06Z')); g.fill(P('M-.1,.04 C-.14,-.12 -.02,-.26 .06,-.27 L.13,-.24 C.13,-.14 .1,-.05 .12,.04 L.18,.2 L.12,.21 L.05,.08Z')); g.fill(P(`M.04,-.25 C-.1,-.2 -.24,-.16 -.36,${-0.1 + Math.sin(t * 5) * 0.03} C-.26,-.04 -.16,0 -.08,.02Z`)); limb(g, 0.035, [0.08, -0.2], [0.17, -0.09], [0.27, 0]); g.beginPath(); g.arc(0.12, -0.31, 0.055, 0, TAU); g.fill(); g.fill(P('M.0,-.34 L.24,-.36 L.25,-.34 L.16,-.35 L.0,-.56 L.02,-.54 L.055,-.35Z')); g.fill(P('M.16,-.31 L.21,-.3 L.16,-.28Z')); g.fill(P('M-.24,.04 C-.24,-.04 -.19,-.09 -.17,-.09 L-.18,-.14 L-.14,-.11 L-.1,-.14 L-.1,-.08 C-.1,-.04 -.14,-.02 -.14,.03Z')); } },
};
function person(g, v, t) {
  const ph = v.x * 34;
  for (const o of [0, Math.PI]) { const a = Math.sin(ph + o) * 0.13, f = [a, -0.02 - Math.max(0, Math.cos(ph + o)) * 0.04]; limb(g, 0.052, [0, -0.42], bend(0, -0.42, ...f, 0.21, -1), f, [f[0] + 0.05, f[1]]); }
  const b = Math.abs(Math.sin(ph)) * 0.008; g.save(); g.translate(0, b); g.fill(P('M-.09,-.7 C-.06,-.75 .05,-.75 .07,-.7 L.1,-.36 L.12,-.24 L-.13,-.24 L-.1,-.36Z')); g.beginPath(); g.arc(0.005, -0.82, 0.062, 0, TAU); g.fill(); g.fillRect(-0.03, -0.78, 0.055, 0.07); g.restore();
}

/** draws a visitor where it is: `v` has kind, x (across the window), y, dir, q and what its kind keeps */
export function drawVisitor(g, v, t) {
  const K = VISITORS[v.kind], y = K.air ? v.y + Math.sin(t * (K.flit ? 2.3 : 0.8) + 1) * (K.flit ? 0.07 : 0.025) : 1.0 + (v.dy || 0);
  g.save(); g.translate(v.x, y); g.scale(v.q * K.size * v.dir, K.size); K.draw(g, v, t); g.restore();
}
