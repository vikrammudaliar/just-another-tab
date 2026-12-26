// The villagers: little turned and painted figures, big-headed and bright-eyed, one unit tall and facing +z, put together
// from the parts in shapes.js each time they are drawn. A pose says where the hands reach, how the body leans and turns,
// whether the figure stands, walks or sits; elbows and knees follow. What they do is in life.js.

import { lin, mix } from './light.js';
import { bend, bone, clamp, cos, ID, lerp, max, move, PI, sin, size, SKIN as K, spot, turnX, turnY, turnZ } from './shapes.js';

const c = lin, SKINS = ['#b8713f', '#cf8a55', '#9c5a30', '#d99a66', '#bf7a48'], HAIR = '#1b0f12', GOLD = { gloss: 0.9 };
const SAREES = [['pink', 'marigold'], ['teal', 'pink'], ['yellow', 'red'], ['violet', 'yellow'], ['green', 'orange'], ['blue', 'rose'], ['red', 'yellow'], ['orange', 'violet'], ['lime', 'pink'], ['sky', 'orange']];
const TURBANS = [['red', 'yellow'], ['orange', 'pink'], ['yellow', 'red'], ['pink', 'marigold'], ['violet', 'marigold'], ['chalk', 'red'], ['green', 'yellow']];
/** Someone new. kind: woman, man, girl, boy, granny or grandpa; n picks the clothes. */
export function person(kind, r, n = Math.floor(r() * 99)) {
  const she = kind === 'woman' || kind === 'girl' || kind === 'granny', old = kind === 'granny' || kind === 'grandpa', kid = kind === 'girl' || kind === 'boy', S = SAREES[n % SAREES.length], S2 = SAREES[(n * 3 + 4) % SAREES.length], T = TURBANS[n % TURBANS.length];
  return { kind, she, old, kid, tall: { woman: 1.62, man: 1.72, granny: 1.42, grandpa: 1.55, girl: 1.18, boy: 1.2 }[kind], skin: c(SKINS[Math.floor(r() * SKINS.length)]), hair: c(old ? '#d8d2cc' : HAIR), a: c(kind === 'granny' ? 'cream' : S[0]), b: c(kind === 'granny' ? 'red' : S[1]), top: c(she ? (kind === 'granny' ? 'rust' : S2[0]) : [...TURBANS, ...TURBANS][(n * 5 + 2) % 9][0]), veil: c(she ? S[1] : T[1]), turban: T.map(c), print: (n % 5) / 5 + 0.05, look: r() };
}
/** How to stand when nothing is asked. Hands are [right side is -x]: x out, y up, z forward. */
export const REST = { L: [0.17, 0.42, 0.06], R: [-0.17, 0.42, 0.06], lean: 0, side: 0, bob: 0, twist: 0, look: 0, nod: 0, tip: 0, sit: 0, stoop: 0, step: 0, stride: 0, flare: 0, lag: [0, 0], blink: 0, gaze: 0, mood: 0.2, kick: 0 };

/** Draw one, in the frame m (feet on its floor). Returns where the hands and the head are, for what they hold. */
export function figure(h, m, d, pose) {
  const o = { ...REST, ...pose }, big = d.kid ? 1.24 : 1.08, sit = o.sit, stoop = o.stoop, drop = sit * 0.33 + stoop * 0.24, skin = d.skin, S = { gloss: 0.3 }, cl = { gloss: 0.12 };
  const M = move(m, 0, o.bob, 0), B = turnY(turnZ(turnX(move(M, 0, 0.44 - drop, -stoop * 0.05), o.lean + stoop * 0.62), o.side), o.twist), HR = 0.152 * big;   // B: the hips' frame
  // below the waist
  if (d.she) {
    if (sit > 0.5) { h.put('skirt', size(move(M, 0, 0.0, 0.06), 0.31, 0.2, 0.29), d.a, d.b, K.skirt, { q: [d.print, 0, 0, 0], ...cl }); for (const s of [-1, 1]) h.put('ball', size(move(M, s * 0.09, 0.02, 0.33), 0.035, 0.025, 0.05), skin, skin); }
    else { const w = 0.185 + o.flare * 0.05, y = 0.035; h.put('skirt', size(move(M, 0, y, -stoop * 0.05), w, 0.46 - drop, w), d.a, d.b, K.skirt, { q: [d.print, o.flare, o.lag[0], o.lag[1]], ...cl }); for (const s of [-1, 1]) { const q = o.step + (s > 0 ? PI : 0), f = sin(q) * o.stride; h.put('ball', size(move(M, s * 0.065, 0.02 + max(0, cos(q)) * o.stride * 0.35, f + 0.05), 0.036, 0.026, 0.062), skin, skin); h.put('band', size(move(M, s * 0.065, 0.05 + max(0, cos(q)) * o.stride * 0.35, f + 0.02), 0.032), c('brass'), c('brass'), 0, GOLD); } }
  } else {
    const cloth = d.kid ? d.b : c('cream');
    for (const s of [-1, 1]) {
      const q = o.step + (s > 0 ? PI : 0), hip = [s * 0.06, 0.43 - drop, 0], foot = sit > 0.5 ? [-s * 0.13, 0.035, 0.17] : [s * 0.07, 0.03 + max(0, cos(q)) * o.stride * 0.42 + (s > 0 ? o.kick : 0) * 0.1, sin(q) * o.stride + stoop * 0.04 + (s > 0 ? o.kick : 0) * 0.12];
      const [knee, end] = bend(hip, foot, 0.21, 0.21, sit > 0.5 ? [s * 1.6, 0.25, 0.8] : [s * 0.15, 0, 1]); h.put('limb', bone(M, hip, knee, 0.07, 0.075), cloth, cloth, K.stripes, { ...cl, q: [0, 0, 0, 0] }); h.put('limb', bone(M, [knee[0], knee[1] + 0.02, knee[2]], end, 0.052), d.kid ? skin : cloth, cloth, 0, cl); h.put('ball', size(move(M, end[0], end[1] - 0.008, end[2] + 0.028), 0.036, 0.027, 0.062), skin, skin, 0, S);
    }
    h.put('kurta', size(move(B, 0, -0.13 + sit * 0.08, 0), 0.155, 0.47 - sit * 0.08, 0.125), d.top, d.b, 0, cl); h.put('band', size(move(B, 0, 0.055, 0), 0.128, 0.16, 0.104), d.b, d.veil, K.stripes, { q: [0, 0, 14, 0], ...cl }); for (let i = 0; i < 3; i++) h.put('bead', size(move(B, 0, 0.25 - i * 0.05, 0.105 - i * 0.004), 0.009), c('brass'), c('brass'), 0, GOLD);
  }
  // the body, and a cloth across it
  if (d.she) { h.put('torso', size(move(B, 0, 0.02, 0), 0.128, 0.3, 0.1), d.top, d.top, 0, cl); h.put('band', size(move(B, 0, 0.045, 0), 0.093, 0.09, 0.075), c('brass'), c('brass'), 0, GOLD); }
  h.put('hoop', size(turnZ(move(B, 0.004, 0.175, 0.004), d.she ? 0.86 : -0.86), 0.168, 0.2, 0.108), d.she ? d.a : d.veil, d.b, K.stripes, { q: [0, 0, 9, 0], ...cl }); if (d.she && !d.kid) h.put('cloth', size(turnX(move(B, 0.075, 0.29, -0.09), 0.12), 0.15, -0.42, 0.2), d.a, d.b, K.cloth, { q: [d.look, 0.35 + o.stride * 2 + o.flare * 0.4, 0, 1], ...cl });
  h.put('limb', bone(B, [0, 0.29, 0], [0, 0.38, 0.01], 0.042), skin, skin, 0, S); if (d.she) h.put('band', size(turnX(move(B, 0, 0.305, 0.018), 0.35), 0.07, 0.12, 0.07), c('brass'), c('red'), K.stripes, { q: [0, 0, 26, 0], ...GOLD });
  // the head
  const N = turnZ(turnX(turnY(move(B, 0, 0.365, 0.012), o.look - o.twist * 0.6), -0.2 - o.lean * 0.7 - stoop * 0.5 + o.nod), o.tip), H = move(N, 0, HR * 0.9, 0), hd = (x, y, z) => move(H, x * HR, y * HR, z * HR);
  h.put('head', size(H, HR, HR * 0.98, HR * 0.96), skin, skin, K.face, { q: [o.blink, clamp(o.gaze, -1, 1), o.mood, (d.kid && !d.she ? 0 : 1) + (d.kind === 'man' || d.kind === 'grandpa' ? 2 : 0) + (d.old ? 4 : 0) + (d.kid ? 8 : 0)], gloss: 0.34 });
  h.put('bead', size(hd(0, -0.22, 0.95), HR * 0.1, HR * 0.085, HR * 0.1), skin, skin, 0, S); if (d.she) h.put('bead', size(hd(0.11, -0.22, 0.99), HR * 0.035), c('brass'), c('brass'), 0, GOLD); for (const s of [-1, 1]) { h.put('ball', size(hd(s * 0.97, -0.1, -0.02), HR * 0.12, HR * 0.19, HR * 0.15), skin, skin, 0, S); if (d.she) { h.put('bead', size(hd(s * 1.03, -0.38, 0.02), HR * 0.11, HR * 0.14, HR * 0.11), c('brass'), c('brass'), 0, GOLD); } }
  h.put('hair', size(turnX(hd(0, 0.03, -0.05), d.she ? -0.72 : -0.52), HR * 1.05, HR * 1.05, HR * 1.05), d.hair, d.hair, K.hair, { v: d.she && !d.kid && !d.old ? 1 : 0, gloss: 0.16 });
  if (d.she) for (const s of [-1, 1]) h.put('ball', size(turnZ(turnX(hd(s * 0.42, 0.5, 0.36), -0.5), s * -0.62), HR * 0.66, HR * 0.43, HR * 0.6), d.hair, d.hair, K.hair, { gloss: 0.16 });
  if (d.kind === 'girl') { for (const s of [-1, 1]) { const w = sin(o.step + s) * o.stride * 1.4; h.put('limb', bone(H, [s * HR * 0.92, HR * 0.1, -HR * 0.2], [s * HR * (1.35 + o.flare * 0.8), -HR * (0.85 - o.flare * 0.7), -HR * 0.2 + w * 0.3], HR * 0.16), d.hair, d.hair, K.hair); h.put('ball', size(hd(s * 0.98, 0.14, -0.2), HR * 0.2), d.b, c('chalk'), K.bloom); } }
  else if (d.she) { h.put('ball', size(hd(0, 0.02, -1.06), HR * 0.46, HR * 0.44, HR * 0.38), d.hair, d.hair, K.hair, { gloss: 0.4 }); if (!d.old) { h.put('hoop', size(turnX(hd(0, 0.02, -0.94), PI / 2 - 0.1), HR * 0.44, HR * 0.62, HR * 0.42), c('chalk'), c(d.print > 0.5 ? 'orange' : 'rose'), K.stripes, { q: [0, 0, 11, 0], gloss: 0 }); h.put('ball', size(hd(-0.72, 0.5, -0.5), HR * 0.24), d.b, c('yellow'), K.bloom); } }
  else if (!d.kid) { h.put('turban', size(turnX(hd(0, 0.3, -0.1), -0.2), HR * 1.12, HR * 1.12, HR * 1.12), d.turban[0], d.turban[1], K.wrap, cl); h.put('ball', size(hd(0, 0.72, 0.82), HR * 0.13), c('brass'), c('brass'), 0, GOLD); h.put('cloth', size(turnY(hd(0.3, 0.55, -0.86), 0.4), HR * 0.6, -HR * 1.7, HR), d.turban[0], d.turban[1], K.cloth, { q: [d.look, 0.4 + o.stride * 2, 0, 0], ...cl }); if (d.old) { h.put('ball', size(hd(0, -0.86, 0.5), HR * 0.5, HR * 0.52, HR * 0.36), d.hair, d.hair, K.hair); } }
  else h.put('ball', size(hd(0.1, 0.82, 0.3), HR * 0.42, HR * 0.28, HR * 0.36), d.hair, d.hair, K.hair, { gloss: 0.4 });
  // the arms
  const hands = {}, hold = {}; for (const [k, s] of [['L', 1], ['R', -1]]) {
    const at = [s * 0.112, 0.262, 0], t = o[k], goal = [t[0], t[1] - 0.44, t[2]], [el, hd_] = bend(at, goal, 0.155, 0.16, t[1] > 0.8 ? [s, -0.35, -0.1] : [s * 0.8, -0.5, -0.75]); h.put('limb', bone(B, at, el, 0.036), d.top, d.b, 0, cl); h.put('limb', bone(B, el, hd_, 0.027), d.she || d.kid ? skin : d.top, skin, 0, S);
    h.put('ball', size(move(B, ...hd_), 0.034, 0.034, 0.034), skin, skin, 0, S); if (d.she) for (const q of [0.74, 0.82]) { const p = el.map((v, i) => lerp(v, hd_[i], q)); h.put('band', mulScale(bone(B, p, hd_, 1), 0.031), q > 0.8 ? c('brass') : d.b, c('red'), 0, GOLD); } hands[k] = spot(B, hd_); hold[k] = move(B, ...hd_);
  }
  return { L: hands.L, R: hands.R, holdL: hold.L, holdR: hold.R, head: spot(H, [0, HR, 0]), crown: H, hips: B, HR };
}
const mulScale = (m, s) => { const l = Math.hypot(m[3], m[4], m[5]) || 1, o = m.slice(); for (let i = 0; i < 3; i++) { o[i] *= s; o[3 + i] *= s * 1.6 / l; o[6 + i] *= s; } return o; };

/* ---------- what they carry ---------- */

const up = m => [1, 0, 0, 0, 1, 0, 0, 0, 1, m[9], m[10], m[11]];
export const CARRY = {
  pots: (h, f, d) => { const m = move(up(f.crown), 0, f.HR * d.tall * 0.88, 0); h.put('hoop', size(m, 0.12, 0.2, 0.12), d.b, c('chalk'), K.stripes, { q: [0, 0, 9, 0] }); h.put('pot', size(move(m, 0, 0.02, 0), 0.22, 0.36, 0.22), c('brass'), c('rust'), 0, GOLD); h.put('pot', size(move(m, 0, 0.36, 0), 0.15, 0.25, 0.15), c('rust'), c('#7c2410'), K.pot, { gloss: 0.4 }); },
  basket: (h, f, d) => { const m = move(up(f.crown), 0, f.HR * d.tall * 0.9, 0); h.put('bowl', size(m, 0.33, 0.2, 0.33), c('straw'), c('ochre'), K.straw); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.24 * Math.sqrt(i / 16); h.put('ball', size(move(m, cos(a) * q, 0.14 + (1 - i / 16) * 0.12, sin(a) * q), 0.075), c(['orange', 'yellow', 'pink', 'marigold'][i % 4]), c('yellow'), K.bloom); } },
  umbrella: (h, f, d, o) => { const p = f.R, t = [f.crown[9] - 0.05, f.crown[10] + 0.72, f.crown[11] + 0.06]; h.put('rod', bone(ID, [p[0], p[1] - 0.25, p[2]], t, 0.018), c('brown'), c('brown')); const m = turnZ(turnX([1, 0, 0, 0, 1, 0, 0, 0, 1, t[0], t[1] - 0.38, t[2]], sin((o || 0) * 2) * 0.06), 0.08); h.put('dome', size(m, 0.74, 0.66, 0.74), d.a, d.b, K.stripes, { q: [0, 0, 8, 0], gloss: 0.5 }); h.put('bead', size(move(m, 0, 0.42, 0), 0.03), c('brass'), c('brass'), 0, GOLD); },
  sticks: (h, f, d) => { for (const k of ['holdL', 'holdR']) h.put('limb', bone(f[k], [0, -0.05, -0.01], [k === 'holdL' ? -0.05 : 0.05, 0.24, 0.05], 0.013), c('marigold'), d.b, K.wood, { v: 5, gloss: 0.6 }); },
  plate: (h, f, d, o, lit) => { const p = [(f.L[0] + f.R[0]) / 2, (f.L[1] + f.R[1]) / 2 + 0.03, (f.L[2] + f.R[2]) / 2], m = [1, 0, 0, 0, 1, 0, 0, 0, 1, ...p]; h.put('bowl', size(m, 0.2, 0.05, 0.2), c('brass'), c('brass'), 0, GOLD); h.put('ball', size(move(m, 0.08, 0.06, 0), 0.05), c('orange'), c('yellow'), K.bloom); if (lit) h.put('flame', size(move(m, -0.03, 0.05, 0.03), 0.035, 0.17, 0.035), c('chalk'), c('chalk'), K.flame, { glow: 1.6 }); return p; },
  drum: (h, f, d) => { const m = turnZ(move(f.hips, 0, 0.09, 0.19), PI / 2 + 0.12); h.put('cyl', size(move(m, 0, -0.2, 0), 0.12, 0.4, 0.12), c('red'), c('yellow'), K.wood, { v: 5, gloss: 0.5 }); for (const y of [-0.205, 0.195]) h.put('cyl', size(move(m, 0, y, 0), 0.112, 0.015, 0.112), c('cream'), c('cream')); h.put('hoop', size(turnZ(move(f.hips, 0, 0.17, 0.04), -0.86), 0.18, 0.07, 0.15), c('brown'), c('brown')); },
  flute: (h, f) => { h.put('rod', bone(ID, f.L, f.R.map((v, i) => v + (v - f.L[i]) * 0.9), 0.018), c('straw'), c('red'), K.wood, { v: 6, gloss: 0.5 }); },
  bowl: (h, f, d, o) => { const m = [1, 0, 0, 0, 1, 0, 0, 0, 1, f.L[0], f.L[1] - 0.02, f.L[2]]; h.put('bowl', size(m, 0.1, 0.1, 0.1), c('brass'), c('brass'), 0, GOLD); h.put('heap', size(move(m, 0, 0.045, 0), 0.085), o, o, K.powder); },
  staff: (h, f) => { h.put('rod', bone(ID, [f.R[0], 0, f.R[2]], [f.R[0], f.R[1] + 0.35, f.R[2]], 0.02), c('#7a4526'), c('#4a2716'), K.wood); },
  shawl: (h, f, d) => { h.put('cone', size(move(f.hips, 0, -0.03, 0), 0.2, 0.42, 0.165), mix(d.a, c('red'), 0.4), d.b, K.stripes, { q: [0, 7, 0, 0] }); },
};

