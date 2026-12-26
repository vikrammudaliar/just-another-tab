// The villagers: little turned and painted figures, big-headed and bright-eyed, one unit tall and facing +z, put together
// from the parts in shapes.js each time they are drawn, and dressed as a village dressed in the nineties: cotton sarees,
// frocks and ribbons, school khaki, vests and checked lungis, white dhotis. A pose says where the hands reach, how the
// body leans and turns, whether the figure stands, walks, perches or sits; elbows and knees follow. What they do is in
// life.js.

import { lin, mix } from './light.js';
import { bend, bone, clamp, cos, ID, lerp, max, move, PI, sin, size, SKIN as K, spot, turnX, turnY, turnZ } from './shapes.js';
import { lantern } from './things.js';

const c = lin, SKINS = ['#b8713f', '#c98552', '#9c5a30', '#d3935f', '#ad6a3c'], HAIR = '#1b0f12', GOLD = { gloss: 0.9 };
/** Sarees: cloth, border, blouse. */
const SAREES = [['#2f8f86', 'marigold', 'red'], ['#c2415a', 'cream', '#2f5f88'], ['#d9a13a', 'maroon', '#1f7a43'], ['#7a4a86', 'yellow', 'orange'], ['#3f8f4f', 'red', 'maroon'], ['#3a68a8', 'orange', 'red'], ['#b8402f', 'yellow', '#1f7a43'], ['#e08a9c', 'maroon', '#74459c'], ['#d9733a', 'teal', 'teal'], ['#6f9fc0', 'red', 'navy']];
const SHIRTS = [['#6f9fc0', 'stone'], ['#d9c08a', '#4a3a34'], ['#b8574a', '#3f4a5a'], ['#7a9a6a', '#4a3a34'], ['#e6ddc8', '#3f4a5a'], ['#c98a4a', '#2f3a4a'], ['#8a7aa8', 'stone']];
/** Someone new. kind: woman, man, girl, boy, granny or grandpa; n picks the clothes. dress: farmer, shirt or vest for a man; school for a child. */
export function person(kind, r, n = Math.floor(r() * 99), dress) {
  const she = kind === 'woman' || kind === 'girl' || kind === 'granny', old = kind === 'granny' || kind === 'grandpa', kid = kind === 'girl' || kind === 'boy', S = SAREES[n % SAREES.length], T = SHIRTS[n % SHIRTS.length], frock = ['#d94f7a', '#3a86b8', '#e0a82f', '#4f9a56', '#b8402f', '#8a5aa8'][n % 6], man = !she && !kid;
  const d = { kind, she, old, kid, tall: { woman: 1.6, man: 1.72, granny: 1.44, grandpa: 1.58, girl: 1.12, boy: 1.15 }[kind], skin: c(SKINS[Math.floor(r() * SKINS.length)]), hair: c(old ? '#d8d2cc' : HAIR), print: (n % 5) / 5 + 0.05, look: r(), dress: dress || (kind === 'grandpa' ? 'farmer' : man ? ['shirt', 'vest', 'farmer'][n % 3] : null), veiled: kind === 'granny' || kind === 'woman' && n % 3 === 0, gajra: kind === 'woman' && n % 3 === 1, specs: kind === 'grandpa' || kind === 'granny' && n % 2 === 0 };
  if (kind === 'granny') Object.assign(d, { a: c('#e9e0d0'), b: c(n % 2 ? 'blue' : 'maroon'), top: c('#cfc4b4') }); else if (kind === 'woman') Object.assign(d, { a: c(S[0]), b: c(S[1]), top: c(S[2]) }); else if (kind === 'girl') Object.assign(d, { a: c(frock), b: c('cream'), top: c(frock) }); else if (kid) Object.assign(d, { top: c(T[0]), b: c(['#5a4a3a', '#2f4a6a', '#7a5a34'][n % 3]), a: c(T[0]) });
  else { const q = d.dress; Object.assign(d, { top: c(q === 'shirt' ? T[0] : '#efe9dc'), b: c(q === 'shirt' ? T[1] : q === 'vest' ? ['#3a68a8', '#8a3a3a', '#2f7a5a'][n % 3] : '#e6dcc6'), a: c('cream'), turban: [c(['#efe6d4', '#c2502f', '#e6d3a0', '#efe6d4'][n % 4]), c(['#cfc2a8', '#8a2f1f', '#b8933f', '#a8b4bc'][n % 4])] }); }
  if (dress === 'school') Object.assign(d, { top: c('#f1efe6'), a: c(she ? '#2f4a7a' : '#f1efe6'), b: c(she ? '#f1efe6' : '#9a7a4a') }); return d;
}
/** How to stand when nothing is asked. Hands are [right side is -x]: x out, y up, z forward. */
export const REST = { L: [0.17, 0.42, 0.06], R: [-0.17, 0.42, 0.06], lean: 0, side: 0, bob: 0, twist: 0, look: 0, nod: 0, tip: 0, sit: 0, stoop: 0, step: 0, stride: 0, flare: 0, lag: [0, 0], blink: 0, gaze: 0, mood: 0.2, kick: 0, perch: 0, pedal: 0 };

/** Draw one, in the frame m (feet on its floor). Returns where the hands and the head are, for what they hold. */
export function figure(h, m, d, pose) {
  const o = { ...REST, ...pose }, big = d.kid ? 1.08 : 0.93, sit = o.sit, stoop = o.stoop, drop = sit * 0.33 + stoop * 0.24, skin = d.skin, S = { gloss: 0.3 }, cl = { gloss: 0.12 };
  const M = move(m, 0, o.bob, 0), B = turnY(turnZ(turnX(move(M, 0, 0.44 - drop, -stoop * 0.05), o.lean + stoop * 0.62), o.side), o.twist), HR = 0.152 * big;   // B: the hips' frame
  // below the waist
  if (o.perch > 0.5) {
    const cloth = d.she ? d.a : d.kid ? d.b : d.b, long = !d.kid || d.she; if (d.she) h.put('ball', size(move(M, 0, 0.43, 0.06), 0.14, 0.09, 0.17), cloth, d.b, 0, cl);
    for (const s of [-1, 1]) { const q = o.pedal + (s > 0 ? PI : 0), hip = [s * 0.062, 0.43, 0.01], foot = o.pedal ? [s * 0.075, 0.06 + cos(q) * 0.085, 0.12 + sin(q) * 0.085] : [s * 0.07, 0.2 + sin(o.step + s) * 0.015, 0.225 + sin(o.step + s) * 0.03], [knee, end] = bend(hip, foot, 0.22, 0.225, [s * 0.12, 0.3, 1]); h.put('limb', bone(M, hip, knee, d.she ? 0.085 : 0.066), cloth, cloth, 0, cl); h.put('limb', bone(M, [knee[0], knee[1] + 0.012, knee[2]], end, long ? (d.she ? 0.075 : 0.054) : 0.042), long ? cloth : skin, cloth, 0, cl); h.put('ball', size(move(M, end[0], end[1] - 0.008, end[2] + 0.028), 0.036, 0.027, 0.062), skin, skin, 0, S); }
  } else if (d.she) {
    if (sit > 0.5) { h.put('skirt', size(move(M, 0, 0.0, 0.06), 0.31, 0.2, 0.29), d.a, d.b, d.kid || d.old ? K.plain : K.skirt, d.kid || d.old ? cl : { q: [d.print, 0, 0, 0], ...cl }); for (const s of [-1, 1]) h.put('ball', size(move(M, s * 0.09, 0.02, 0.33), 0.035, 0.025, 0.05), skin, skin); }
    else { const w = 0.185 + o.flare * 0.05, y = 0.035; h.put('skirt', size(move(M, 0, d.kid ? 0.17 - drop * 0.3 : y, -stoop * 0.05), w, d.kid ? 0.32 - drop * 0.7 : 0.46 - drop, w), d.a, d.b, K.skirt, { q: [d.print, o.flare, o.lag[0], o.lag[1]], ...cl }); for (const s of [-1, 1]) { const q = o.step + (s > 0 ? PI : 0), f = sin(q) * o.stride, up_ = max(0, cos(q)) * o.stride * 0.35 + (s > 0 ? o.kick * 0.1 : 0); if (d.kid) h.put('limb', bone(M, [s * 0.06, 0.3 - drop * 0.4, 0], [s * 0.065, 0.03 + up_, f], 0.036), skin, skin, 0, S); h.put('ball', size(move(M, s * 0.065, 0.02 + max(0, cos(q)) * o.stride * 0.35, f + 0.05), 0.036, 0.026, 0.062), skin, skin); } }
  } else {
    const cloth = d.b, lungi = d.dress === 'vest'; if (lungi && sit < 0.5) h.put('skirt', size(move(M, 0, 0.1, 0), 0.15, 0.4 - drop, 0.14), d.b, c('cream'), K.stripes, { q: [0, 5, 9, 0], ...cl });
    for (const s of [-1, 1]) {
      const q = o.step + (s > 0 ? PI : 0), hip = [s * 0.06, 0.43 - drop, 0], foot = sit > 0.5 ? [-s * 0.13, 0.035, 0.17] : [s * 0.07, 0.03 + max(0, cos(q)) * o.stride * 0.42 + (s > 0 ? o.kick : 0) * 0.1, sin(q) * o.stride + stoop * 0.04 + (s > 0 ? o.kick : 0) * 0.12];
      const [knee, end] = bend(hip, foot, 0.21, 0.21, sit > 0.5 ? [s * 1.6, 0.25, 0.8] : [s * 0.15, 0, 1]); h.put('limb', bone(M, hip, knee, 0.07, 0.075), cloth, cloth, K.stripes, { ...cl, q: [0, 0, 0, 0] }); h.put('limb', bone(M, [knee[0], knee[1] + 0.02, knee[2]], end, 0.052), d.kid || lungi ? skin : cloth, cloth, 0, cl); h.put('ball', size(move(M, end[0], end[1] - 0.008, end[2] + 0.028), 0.036, 0.027, 0.062), skin, skin, 0, S);
    }
  }
  // the body, and a cloth across it
  if (!d.she) {
    const low = max(sit, o.perch);
    if (d.dress === 'farmer') { h.put('kurta', size(move(B, 0, -0.15 + low * 0.09, 0), 0.15, 0.49 - low * 0.09, 0.125), d.top, d.b, 0, cl); if (!d.old) h.put('hoop', size(turnZ(move(B, 0.004, 0.19, 0.004), -0.86), 0.155, 0.2, 0.108), d.turban[0], d.turban[1], K.stripes, { q: [0, 0, 9, 0], ...cl }); }
    else { h.put('torso', size(move(B, 0, -0.03, 0), 0.13, 0.345, 0.105), d.top, d.top, 0, cl); if (d.dress === 'vest') for (const s of [-1, 1]) h.put('ball', size(move(B, s * 0.105, 0.265, 0), 0.046), skin, skin, 0, S); else { h.put('box', size(move(B, 0, 0.0, 0.093), 0.014, 0.26, 0.02), mix(d.top, [0, 0, 0], 0.35), d.top, 0, cl); h.put('band', size(turnX(move(B, 0, 0.292, 0.012), 0.3), 0.055, 0.13, 0.055), d.top, d.top, 0, cl); } if (d.dress === 'vest' && d.towel !== false) { h.put('cloth', size(move(B, 0.085, 0.31, 0.075), 0.075, -0.3, 0.1), c('#c8553a'), c('cream'), K.stripes, { q: [0, 9, 0, 0], ...cl }); h.put('cloth', size(move(B, 0.085, 0.31, -0.085), 0.075, -0.26, 0.1), c('#c8553a'), c('cream'), K.stripes, { q: [0, 9, 0, 0], ...cl }); } }
  }
  if (d.she) { h.put('torso', size(move(B, 0, 0.02, 0), 0.128, 0.3, 0.1), d.top, d.top, 0, cl); if (d.kid) h.put('band', size(move(B, 0, 0.04, 0), 0.098, 0.12, 0.08), d.b, d.b, 0, cl); }
  if (d.she && !d.kid) h.put('hoop', size(turnZ(move(B, 0.004, 0.175, 0.004), 0.86), 0.168, 0.2, 0.108), d.a, d.b, K.stripes, { q: [0, 0, 5, 0], ...cl }); if (d.she && !d.kid) h.put('cloth', size(turnX(move(B, 0.075, 0.29, -0.09), 0.12), 0.15, -0.42, 0.2), d.a, d.b, K.cloth, { q: [d.look, 0.35 + o.stride * 2 + o.flare * 0.4, 0, 1], ...cl });
  h.put('limb', bone(B, [0, 0.29, 0], [0, 0.38, 0.01], 0.042), skin, skin, 0, S); if (d.she && !d.kid && !d.old) h.put('band', size(turnX(move(B, 0, 0.3, 0.02), 0.4), 0.066, 0.05, 0.066), c('ink'), c('ink'));
  // the head
  const N = turnZ(turnX(turnY(move(B, 0, 0.365, 0.012), o.look - o.twist * 0.6), -0.2 - o.lean * 0.7 - stoop * 0.5 + o.nod), o.tip), H = move(N, 0, HR * 0.9, 0), hd = (x, y, z) => move(H, x * HR, y * HR, z * HR);
  h.put('head', size(H, HR, HR * 0.98, HR * 0.96), skin, skin, K.face, { q: [o.blink, clamp(o.gaze, -1, 1), o.mood, (d.kind === 'man' || d.kind === 'grandpa' ? 2 : 0) + (d.old ? 4 : 0) + (d.kid ? 8 : 0)], gloss: 0.34 });
  h.put('bead', size(hd(0, -0.22, 0.95), HR * 0.1, HR * 0.085, HR * 0.1), skin, skin, 0, S); if (d.she && !d.kid) h.put('bead', size(hd(0.11, -0.22, 0.99), HR * 0.03), c('brass'), c('brass'), 0, GOLD); for (const s of [-1, 1]) { h.put('ball', size(hd(s * 0.97, -0.1, -0.02), HR * 0.12, HR * 0.19, HR * 0.15), skin, skin, 0, S); if (d.she) { h.put('bead', size(hd(s * 1.03, -0.38, 0.02), HR * 0.06, HR * 0.08, HR * 0.06), c('brass'), c('brass'), 0, GOLD); } }
  h.put('hair', size(turnX(hd(0, 0.03, -0.05), d.she ? -0.72 : -0.52), HR * 1.05, HR * 1.05, HR * 1.05), d.hair, d.hair, K.hair, { v: 0, gloss: 0.16 });
  if (d.she) for (const s of [-1, 1]) h.put('ball', size(turnZ(turnX(hd(s * 0.42, 0.5, 0.36), -0.5), s * -0.62), HR * 0.66, HR * 0.43, HR * 0.6), d.hair, d.hair, K.hair, { gloss: 0.16 });
  if (d.kind === 'girl') { for (const s of [-1, 1]) { const w = sin(o.step + s) * o.stride * 1.4; h.put('limb', bone(H, [s * HR * 0.92, HR * 0.1, -HR * 0.2], [s * HR * (1.35 + o.flare * 0.8), -HR * (0.85 - o.flare * 0.7), -HR * 0.2 + w * 0.3], HR * 0.16), d.hair, d.hair, K.hair); h.put('ball', size(hd(s * 0.98, 0.14, -0.2), HR * 0.2), d.b, c('chalk'), K.bloom); } }
  else if (d.she) { if (!d.veiled) h.put('ball', size(hd(0, 0.02, -1.06), HR * 0.46, HR * 0.44, HR * 0.38), d.hair, d.hair, K.hair, { gloss: 0.4 }); if (d.gajra) h.put('hoop', size(turnX(hd(0, 0.02, -0.94), PI / 2 - 0.1), HR * 0.42, HR * 0.5, HR * 0.4), c('chalk'), c('cream'), K.stripes, { q: [0, 0, 11, 0], gloss: 0 }); if (d.veiled) { h.put('hair', size(turnX(hd(0, 0.05, -0.09), -0.8), HR * 1.17, HR * 1.17, HR * 1.2), d.a, d.b, 0, cl); h.put('cloth', size(turnX(hd(0, 0.0, -1.12), 0.12), HR * 1.9, -HR * 2.7, HR), d.a, d.b, K.cloth, { q: [d.look, 0.25 + o.stride * 1.6, 0, 0], ...cl }); } }
  else if (!d.kid && (d.dress === 'farmer')) { h.put('turban', size(turnX(hd(0, 0.3, -0.1), -0.2), HR * 1.1, HR * 1.0, HR * 1.1), d.turban[0], d.turban[1], K.wrap, cl); h.put('cloth', size(turnY(hd(0.3, 0.5, -0.86), 0.4), HR * 0.55, -HR * 1.3, HR), d.turban[0], d.turban[1], K.cloth, { q: [d.look, 0.3 + o.stride * 2, 0, 0], ...cl }); }
  else h.put('ball', size(hd(0.1, 0.82, 0.3), HR * 0.42, HR * 0.28, HR * 0.36), d.hair, d.hair, K.hair, { gloss: 0.4 });
  if (d.cap) { h.put('hair', size(turnX(hd(0, 0.2, 0), -0.12), HR * 1.12, HR * 0.95, HR * 1.12), d.cap, d.cap, 0, cl); h.put('ball', size(hd(0, 0.42, 0.95), HR * 0.55, HR * 0.07, HR * 0.4), c('ink'), c('ink')); }
  if (d.specs) for (const s of [-1, 1]) { h.put('hoop', size(turnX(turnY(hd(s * 0.35, -0.03, 0.93), s * 0.33), PI / 2), HR * 0.27, HR * 0.24, HR * 0.27), c('#3a2a24'), c('#3a2a24'), 0, GOLD); }
  // the arms
  const hands = {}, hold = {}; for (const [k, s] of [['L', 1], ['R', -1]]) {
    const at = [s * 0.112, 0.262, 0], t = o[k], goal = [t[0], t[1] - 0.44, t[2]], [el, hd_] = bend(at, goal, 0.155, 0.16, t[1] > 0.8 ? [s, -0.35, -0.1] : [s * 0.8, -0.5, -0.75]); h.put('limb', bone(B, at, el, 0.036), d.dress === 'vest' ? skin : d.top, d.b, 0, cl); h.put('limb', bone(B, el, hd_, 0.027), d.dress === 'farmer' ? d.top : skin, skin, 0, S);
    h.put('ball', size(move(B, ...hd_), 0.034, 0.034, 0.034), skin, skin, 0, S); if (d.she && !d.kid) for (const q of [0.74, 0.82]) { const p = el.map((v, i) => lerp(v, hd_[i], q)); h.put('band', mulScale(bone(B, p, hd_, 1), 0.031), q > 0.8 ? c('red') : c('green'), c('red'), 0, GOLD); } hands[k] = spot(B, hd_); hold[k] = move(B, ...hd_);
  }
  return { L: hands.L, R: hands.R, holdL: hold.L, holdR: hold.R, head: spot(H, [0, HR, 0]), crown: H, hips: B, HR };
}
const mulScale = (m, s) => { const l = Math.hypot(m[3], m[4], m[5]) || 1, o = m.slice(); for (let i = 0; i < 3; i++) { o[i] *= s; o[3 + i] *= s * 1.6 / l; o[6 + i] *= s; } return o; };


/** Someone far off in the fields, in a dozen parts. */
export function little(h, m, col, o = {}) { const w = c('#efe6d4'), s = c('#8a5230'), st = sin(o.step || 0) * 0.12, B = turnX(move(m, 0, 0.7, 0), o.lean || 0); for (const q of [-1, 1]) h.put('limb', bone(m, [q * 0.09, 0.75, 0], [q * 0.1, 0.02, q * st], 0.07), w, w); h.put('kurta', size(move(B, 0, -0.12, 0), 0.2, 0.68, 0.16), c(col), w); h.put('ball', size(move(B, 0, 0.72, 0.02), 0.17), s, s); h.put('turban', size(move(B, 0, 0.74, 0), 0.19), w, c('straw')); for (const q of [-1, 1]) h.put('limb', bone(B, [q * 0.17, 0.46, 0], o[q > 0 ? 'L' : 'R'] || [q * 0.24, 0.02, 0.08], 0.05), c(col), s); return B; }

/* ---------- what they carry ---------- */

const up = (m, p = [m[9], m[10], m[11]]) => [1, 0, 0, 0, 1, 0, 0, 0, 1, ...p], facing = (f, p) => { const m = f.hips, l = Math.hypot(m[6], m[8]) || 1, x = m[6] / l, z = m[8] / l; return [z, 0, -x, 0, 1, 0, x, 0, z, ...p]; }, mid = f => [0, 1, 2].map(i => (f.L[i] + f.R[i]) / 2);
export const CARRY = {
  pots: (h, f, d) => { const m = move(up(f.crown), 0, f.HR * d.tall * 0.88, 0); h.put('hoop', size(m, 0.12, 0.2, 0.12), c('straw'), c('ochre'), K.stripes, { q: [0, 0, 9, 0] }); h.put('pot', size(move(m, 0, 0.02, 0), 0.21, 0.34, 0.21), c('steel'), c('steel'), 0, GOLD); if (d.print > 0.4) h.put('pot', size(move(m, 0, 0.34, 0), 0.15, 0.25, 0.15), c('#a8512c'), c('#7c3a1e'), K.pot, { gloss: 0.3 }); },
  bundle: (h, f, d) => { const m = move(up(f.crown), 0, f.HR * d.tall * 0.95, 0); h.put('ball', size(turnY(move(m, 0, 0.17, 0), d.look * 3), 0.62, 0.22, 0.3), c('#5f9a3a'), c('green'), K.straw, { gloss: 0 }); h.put('band', size(turnZ(move(m, 0, 0.17, 0), PI / 2), 0.27, 0.3, 0.27), c('straw'), c('straw')); },
  bag: (h, f, d) => { h.put('box', size(turnY(move(f.hips, 0, 0.03, -0.17), 0), 0.21, 0.23, 0.09), c('#7a5a34'), c('#4a3a24'), 0, { gloss: 0.1 }); for (const s of [-1, 1]) h.put('limb', bone(f.hips, [s * 0.075, 0.24, -0.13], [s * 0.08, 0.25, 0.09], 0.013), c('#4a3a24'), c('#4a3a24')); },
  umbrella: (h, f, d, o) => { const p = f.R, t = [f.crown[9] - 0.05, f.crown[10] + 0.72, f.crown[11] + 0.06]; h.put('rod', bone(ID, [p[0], p[1] - 0.25, p[2]], t, 0.016), c('brown'), c('brown')); const m = turnZ(turnX(up(0, [t[0], t[1] - 0.38, t[2]]), sin((o || 0) * 2) * 0.06), 0.08), k = c(d.print > 0.6 ? '#7a2f3a' : d.print > 0.3 ? '#2a2c36' : '#2f4a6a'); h.put('dome', size(m, 0.7, 0.62, 0.7), k, mix(k, c('cloud'), 0.12), K.stripes, { q: [0, 0, 8, 0], gloss: 0.6 }); },
  broom: (h, f) => { const a = f.R, m = facing(f, a), e = move(m, 0.1, -a[1] + 0.03, 0.35), q = [e[9], e[10], e[11]]; h.put('limb', bone(ID, a, q, 0.022), c('straw'), c('ochre'), K.straw); h.put('cone', size(bone(ID, q, a, 1), 0.13, 0.5, 0.13), c('#b8934e'), c('ochre'), K.straw, { gloss: 0 }); },
  stick: (h, f) => { const p = f.R; h.put('rod', bone(ID, [p[0], 0, p[2]].map((v, i) => (i === 1 ? f.floor ?? 0 : v)), [p[0], p[1] + 0.3, p[2]], 0.02), c('#8a5630'), c('#4a2716'), K.wood); },
  hoe: (h, f) => { const m = facing(f, mid(f)); h.put('rod', bone(m, [0, -0.3, -0.35], [0, 0.35, 0.6], 0.02), c('#8a5630'), c('#4a2716'), K.wood); h.put('box', size(turnX(move(m, 0, 0.2, 0.62), 0.5), 0.2, 0.2, 0.03), c('steel'), c('steel'), 0, GOLD); },
  lantern: (h, f, d, o, e) => { const p = f.R, m = up(0, [p[0], p[1] - 0.42, p[2]]); lantern(h, m, true); e?.lamp(p[0], p[1] - 0.2, p[2], 4.2, 0.8); },
  paper: (h, f) => { const m = facing(f, mid(f)); for (const s of [-1, 1]) h.put('box', size(turnY(move(m, s * 0.13, -0.05, 0.02), s * -0.25), 0.27, 0.36, 0.008), c('#e6e0d0'), c('#8a8a86'), K.stripes, { q: [0, 12, 0, 0], gloss: 0 }); },
  bat: (h, f, d, o) => { const m = f.holdR; h.put('rod', bone(m, [0.03, -0.02, 0], [0.05, -0.12, 0.05], 0.016), c('ink'), c('ink')); h.put('box', size(bone(m, [0.05, -0.1, 0.05], [0.1, -0.46, 0.2], 1), 0.08, 1, 0.035), c('#d9b273'), c('ochre'), K.wood, { gloss: 0.3 }); },
  glass: (h, f) => { const p = f.R; h.put('cyl', size(up(0, [p[0], p[1], p[2]]), 0.04, 0.11, 0.04), c('#b9743a'), c('chalk'), 0, { gloss: 0.9 }); },
  kettle: (h, f, d, s) => { const a = f.R, b = f.L; h.put('ball', size(up(0, a), 0.09, 0.08, 0.09), c('steel'), c('steel'), 0, GOLD); h.put('cyl', size(up(0, [b[0], b[1] - 0.02, b[2]]), 0.042, 0.11, 0.042), c('#b9743a'), c('chalk'), 0, { gloss: 0.9 }); if (a[1] > b[1] + 0.25) h.put('rod', bone(ID, [a[0], a[1] - 0.05, a[2]], [b[0], b[1] + 0.08, b[2]], 0.011), c('#a8622c'), c('#a8622c'), 0, { gloss: 0.8 }); },
  fan: (h, f, d, s) => { const m = turnZ(facing(f, f.R), sin(s * 6) * 0.5); h.put('rod', bone(m, [0, -0.1, 0], [0, 0.12, 0], 0.012), c('brown'), c('brown')); h.put('cyl', size(turnX(move(m, 0, 0.26, 0), PI / 2), 0.17, 0.012, 0.15), c('straw'), c('red'), K.stripes, { q: [0, 0, 8, 0] }); },
  plate: (h, f) => { const m = facing(f, [f.L[0], f.L[1] + 0.02, f.L[2]]); h.put('cyl', size(m, 0.19, 0.022, 0.19), c('steel'), c('steel'), 0, GOLD); h.put('cyl', size(move(m, 0.05, 0.02, 0.02), 0.085, 0.012, 0.085), c('#e9cf9c'), c('ochre'), K.powder); h.put('ball', size(move(m, -0.08, 0.025, 0.02), 0.045, 0.03, 0.045), c('orange'), c('green')); },
  tray: (h, f, d) => { const m = facing(f, mid(f)); h.put('cyl', size(m, 0.27, 0.03, 0.27), c('straw'), c('ochre'), K.straw); h.put('heap', size(move(m, 0, 0.03, 0), 0.19, 0.05, 0.19), c('cream'), c('cream'), K.powder); },
  shawl: (h, f, d) => { h.put('cone', size(move(f.hips, 0, -0.04, 0), 0.2, 0.42, 0.165), mix(d.a, c('#7a4a3a'), 0.55), c('cream'), K.stripes, { q: [0, 6, 0, 0] }); },
  book: (h, f) => { const m = turnX(facing(f, mid(f)), 0.7); h.put('box', size(m, 0.3, 0.018, 0.2), c('chalk'), c('sky')); h.put('box', size(move(m, 0, -0.012, 0), 0.32, 0.014, 0.22), c('blue'), c('blue')); },
};
