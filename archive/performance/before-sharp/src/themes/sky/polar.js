// Who comes over the snow once in a while: a polar bear that fishes off the point, and a party of penguins that come for
// a swim. Each follows a small plan of its own, stands on the bank, and is drawn with the camp, so the lake mirrors it.

import { TAU, clamp, ease, mix } from './astro.js';
import { trace } from './beasts.js';

const { sin, cos, PI, max, min, abs } = Math;
const css = (c, a = 1) => `rgba(${c.map(v => clamp(v) * 255 | 0)},${a})`;
const toward = (v, to, k) => v + (to - v) * min(1, k);
const at = (e, q) => e.W / 2 * (1 + q);   // a place along the bank, 1 at the edge of the window
/** Whoever was drinking there goes home first. @returns how long that takes */
function clear(e) { const { camp } = e, g = camp.guest; camp.nextGuest = 1e9; if (g) g.act = 'run'; return g ? 2.5 : 0; }
const gone = (e, R, len) => { R.t = len; e.camp.nextGuest = 20 + e.r() * 30; };

/* ---------- the polar bear ---------- */

export const BEAR = 160;
const HEIGHT = 1, PACE = 0.5;   // against a person, and in body heights a second
const FISHING = [['go', 0.9], ['sniff', 3.5], ['go', 0.5], ['stare', 3], ['strike', 1.3], ['stare', 2.2], ['strike', 1.3, 1], ['eat', 6.5], ['shake', 1.8], ['go', 0.72], ['rise', 4], ['sniff', 2.5], ['go', 1.45]];

export function bearComes(e, R) { Object.assign(R, { wait: clear(e), x: at(e, 1.16), y: e.camp.bank(at(e, 1.16))[0], d: -1, plan: FISHING.map(p => [...p]), s: 0, walk: 0, ph: 0, neck: 0, head: 0, up: 0, sink: 0, jig: 0, fish: 0, tracks: [], foot: 0 }); R.R = 1; }
export function bearLives(e, R, q, dt) {
  const { S, spot } = e.camp, h = S * HEIGHT; if ((R.wait -= dt) > 0) return;
  if (R.poke) { R.poke = 0; const now = R.plan[0]; if (now && now[0] !== 'rise' && now[0] !== 'strike' && R.x < e.W) { if (now[0] !== 'go') now[1] -= R.s; R.plan.unshift(['rise', 3.4], ['shake', 1.4]); R.s = 0; } }
  const P = R.plan[0]; if (!P) return gone(e, R, BEAR); const [act, much, got] = P; R.s += dt; let neck = 0.05 * sin(e.t * 0.8), head = 0, up = 0, sink = 0, jig = 0, going = 0, done = act !== 'go' && R.s >= much;
  if (act === 'go') { const to = at(e, much), d = to < R.x ? -1 : 1; R.d = d; going = 1; R.x += d * PACE * h * dt; R.ph += dt * 4.4; neck = -0.12 + 0.07 * sin(R.ph * 2); done = (to - R.x) * d <= 0; if ((R.foot -= dt) < 0) { R.foot = 0.36; R.tracks.push([R.x + (e.r() - 0.5) * h * 0.5, e.t]); if (R.tracks.length > 90) R.tracks.shift(); } }
  if (act === 'sniff') neck = 0.34 + 0.1 * sin(R.s * 5);
  if (act === 'stare') { neck = -0.62 + 0.05 * sin(R.s * 2.4); sink = 40; }
  if (act === 'strike') { const u = R.s / much, k = sin(ease(u * 1.15) * PI); neck = -0.62 - 0.5 * k; sink = 40 + 170 * k; if (u > 0.36 && !R.hit) { R.hit = 1; const [x, y] = snap(e, R); e.splash?.(x, y); e.splash?.(x + S * 0.1, y); e.ring(x, y, 1.1); if (got) R.fish = 1; } if (done) R.hit = 0; }
  if (act === 'eat') { neck = 0.16 + 0.1 * sin(R.s * 9) * (R.s > 2.6 ? 1 : 0); R.fish = 1 - ease((R.s - 2.8) / (much - 3.4)); }
  if (act === 'shake') { const k = sin(clamp(R.s / much) * PI); jig = k * sin(R.s * 42); neck = -0.2 + 0.16 * jig; if (e.r() < dt * 16 * k) e.splash?.(R.x + (e.r() - 0.5) * h, R.y - h * (0.4 + e.r() * 0.5), 2); }
  if (act === 'rise') { up = ease(R.s / 0.9) * ease((much - R.s) / 0.9); neck = -0.5 * up + 0.12 * sin(R.s * 4); }
  R.walk = toward(R.walk, going, dt * 5); R.neck = toward(R.neck, neck, dt * (act === 'strike' ? 14 : 4)); R.head = head; R.up = act === 'rise' ? up : toward(R.up, 0, dt * 5); R.sink = toward(R.sink, sink, dt * (act === 'strike' ? 14 : 4)); R.jig = jig; R.y = e.camp.bank(R.x)[0] + S * 0.05; R.R = h; R.breath = act === 'rise' || act === 'sniff' ? 1 : toward(R.breath || 0, 0, dt);
  if (done) { R.plan.shift(); R.s = 0; }
}
const snap = (e, R) => { const x = R.x + R.d * e.camp.S * 1.0; return [x, max(R.y + e.camp.S * 0.16, e.hy + 4)]; };
export function drawBear(e, R, g, lit) {
  if (R.wait > 0) return; const { S } = e.camp, h = S * HEIGHT, L = e.light, white = [0.97, 0.92, 0.8], T = trace('polarbear', { walk: R.walk * 0.9, ph: R.ph, neck: R.neck, front: R.sink, rise: R.up * 0.95, tail: 0 }, true);
  for (const [x, t] of R.tracks) { const a = 1 - (e.t - t) / 70; if (a <= 0) continue; const y = e.camp.bank(x)[0] + S * 0.075; g.fillStyle = css(lit([0.56, 0.6, 0.68]), 0.5 * a); g.beginPath(); g.ellipse(x, y, S * 0.04, S * 0.013, 0, 0, TAU); g.fill(); }
  g.fillStyle = css(lit([0.36, 0.42, 0.52]), 0.3); g.beginPath(); g.ellipse(R.x + R.up * S * 0.4 * -R.d, R.y, h * mix(0.82, 0.4, R.up), h * 0.05, 0, 0, TAU); g.fill();
  g.save(); g.translate(R.x, R.y); g.scale((R.d < 0 ? 1 : -1) * h / 1000, h / 1000); g.transform(1, 0, R.jig * 0.05, 1, 0, 0);
  const tone = (k, blue = 0) => css(lit(white.map((v, i) => mix(v, [0.62, 0.7, 0.86][i], blue)), k));
  if (T.behind) { g.fillStyle = tone(0.6, 0.35); g.fill(T.behind, 'evenodd'); }
  const q = g.createLinearGradient(0, -900, 0, 0), k = L.night ? 1.7 : 1; for (const [u, a, b] of [[0, 1.02, 0], [0.3, 0.95, 0], [0.62, 0.8, 0.12], [0.74, 0.74, 0.2], [1, 0.86, 0.06]]) q.addColorStop(u, tone(a * k, b)); g.fillStyle = q; g.fill(T.body, 'evenodd');
  // fur: short strokes that lie along the body, darker below and lighter on the back, kept inside it
  g.save(); g.clip(T.body, 'evenodd'); g.lineCap = 'round'; for (const [col, a, y0, y1, o] of [[tone(0.62 * k, 0.3), 0.3, -640, -40, 0], [tone(1.2 * k), 0.4, -900, -560, 5]]) { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 90; i++) { const x = -560 + ((i * 0.7549 + o * 0.13) % 1) * 1420, y = mix(y0, y1, (i * 0.5698 + 0.07 * o) % 1), l = 34 + (i * 7) % 30; g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.6, y + 4, x + l, y + 20); } g.stroke(); } g.restore();
  g.fillStyle = css(lit([0.5, 0.48, 0.5]), 0.75); g.fill(T.cuts); g.fillStyle = css(lit([0.07, 0.07, 0.09])); for (const [p, a, b] of [[T.nose, 27, 21], [T.eyeAt, 12, 12]]) { g.beginPath(); g.ellipse(...p, a, b, 0, 0, TAU); g.fill(); }
  if (R.fish > 0.02) { const [x, y] = T.mouth, f = R.fish, w = sin(e.t * 17) * 0.35; g.save(); g.translate(x - 5, y + 30); g.rotate(1.35 + w * 0.5); g.scale(1.15, 1.15); g.beginPath(); g.rect(0, -80, 240 * f, 160); g.clip(); g.fillStyle = css(lit([0.95, 0.5, 0.4], k)); g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(80, -58, 165, 0); g.lineTo(225, -40 + w * 40); g.lineTo(208, 0); g.lineTo(225, 40 + w * 40); g.lineTo(165, 0); g.quadraticCurveTo(80, 58, -20, 0); g.fill(); g.restore(); }
  g.restore();
}
export const onBear = (e, R, x, y) => R.wait <= 0 && abs(x - R.x) < e.camp.S * 0.85 && y < R.y + e.camp.S * 0.12 && y > R.y - e.camp.S * (1.1 + 0.8 * R.up);

/* ---------- the penguins ---------- */

export const PENGUINS = 170;
const TALLEST = 0.6;

export function penguinsCome(e, R) {
  const wait = clear(e), { S } = e.camp; R.phase = 'in'; R.s = 0; R.x = at(e, 1.2); R.y = e.hy; R.R = 1;
  R.list = Array.from({ length: 7 }, (_, i) => ({ i, chick: i === 4, x: at(e, 1.06) + S * (0.55 * i + 0.1 * e.r()) + wait * S * 0.4, home: at(e, 0.5) + S * (0.1 + 0.12 * e.r()) + i * min(S * 0.46, e.W * 0.031), lane: [0.1, 0.55, 0.25, 0.7, 0.6, 0.15, 0.4][i], h: TALLEST * (i === 4 ? 0.56 : 0.92 + 0.14 * e.r()), d: -1, act: 'walk', s: 0, ph: e.r() * 6, lie: 0, flap: 0, nod: 0, hop: 0, call: 0, z: 0, v: 0 }));
  for (const p of R.list) p.home = min(p.home, e.W * 0.985);
}
const feet = (e, p) => { const [top, brink] = e.camp.bank(p.x); return mix(top, brink, p.lane * 0.55) + e.camp.S * 0.03; };
const swimY = (e, p) => { const b = e.camp.bank(p.x)[1]; return max(b, e.hy + e.camp.S * 0.72) + e.camp.S * (0.16 + p.lane * 0.95); };
const start = (p, act, more) => Object.assign(p, { act, s: 0 }, more);
export function penguinsLive(e, R, q, dt) {
  const { S } = e.camp, { r } = e, all = R.list, ashore = p => ['stand', 'walk', 'slide'].includes(p.act), swimmers = all.filter(p => !p.chick && p.i !== 5); R.s += dt; const next = phase => { R.phase = phase; R.s = 0; };
  if (R.poke) { R.poke = 0; const px = R.px ?? R.x, near = all.reduce((a, p) => (abs(p.x - px) < abs(a.x - px) ? p : a)); near.call = 1; near.flap = 1; for (const p of all) p.hop = max(p.hop, 1 + abs(p.x - near.x) / S * 0.12); R.pokes = (R.pokes || 0) + 1; if (R.pokes > 1 && R.phase === 'rest') R.s = 99; }
  if (R.phase === 'in' && all.every(p => p.act === 'stand')) next('rest'); if (R.phase === 'rest' && R.s > 7) next(R.swum ? 'home' : 'dive');
  if (R.phase === 'dive') { swimmers.forEach((p, i) => { if (p.act === 'stand' && R.s > i * 0.75 && !p.wet) { p.wet = 1; start(p, 'dive', { d: -1, x0: p.x, y0: feet(e, p) }); } }); if (swimmers.every(p => p.act === 'swim')) next('swim'); }
  if (R.phase === 'swim' && R.s > 13) next('land'); if (R.phase === 'land') { swimmers.forEach((p, i) => { if (p.act === 'swim' && !p.z && R.s > i * 0.8 && abs(p.x - p.home) < S * 0.3) { p.d = 1; start(p, 'leap', { x0: p.x, y0: swimY(e, p) }); e.splash?.(p.x, swimY(e, p)); } }); if (all.every(ashore)) { R.swum = 1; next('rest'); } }
  if (R.phase === 'home') { all.forEach((p, i) => { if (p.act === 'stand' && R.s > (6 - i) * 0.5) start(p, 'walk', { d: 1, home: e.W + S * 3 }); }); if (all.every(p => p.x > e.W + S * 0.5)) return gone(e, R, PENGUINS); }
  let sx = 0, sy = 0; for (const p of all) {
    const h = p.h * S; p.s += dt; p.flap = max(0, p.flap - dt * 0.45); p.call = max(0, p.call - dt * 0.6); p.nod = max(0, p.nod - dt * 0.5); p.hop = max(0, p.hop - dt * 2); let lie = 0;
    if (p.act === 'walk') { const v = S * 0.4 * (p.chick ? 1.1 : 1); p.x += p.d * v * dt; p.ph += dt * (p.chick ? 13 : 9); if ((p.home - p.x) * p.d <= 0) start(p, 'stand', { idle: 0.5 + r() * 2 }); else if (!p.chick && p.x < e.W * 1.02 && abs(p.home - p.x) > S * 1.7 && r() < dt * 0.16) start(p, 'slide', { v: S * 1.5 }); }
    else if (p.act === 'slide') { lie = p.v > S * 0.36 ? 1 : 0; p.v = max(S * 0.2, p.v - dt * S * 0.62); if (p.lie > 0.5) p.x += p.d * p.v * dt; if (p.lie < 0.06 && p.s > 1) start(p, 'walk'); else if ((p.home - p.x) * p.d < 0) p.v = 0; }
    else if (p.act === 'stand') { if ((p.idle -= dt) < 0) { p.idle = 1 + r() * 2.6; const k = r(); if (k < 0.3) p.flap = 1; else if (k < 0.55) p.nod = 1; else if (k < 0.8) p.d *= -1; else if (k < 0.9) p.hop = 1; } if (p.chick && R.phase === 'dive' && r() < dt * 2) { p.flap = 1; p.hop ||= 1; } }
    else if (p.act === 'dive') { lie = 1; const u = min(1, p.s / 1.25), to = p.x0 - S * 1.05; p.x = mix(p.x0, to, u * u * 0.6 + u * 0.4); const y1 = swimY(e, p); p.y = mix(p.y0, y1, u * u) - sin(clamp((u - 0.45) / 0.55) * PI) * S * 0.12; p.pitch = mix(0.1, 0.75, ease(u * 1.1 - 0.1)); if (u >= 1) { start(p, 'swim', { z: 0, v: S * 1.1, leapt: 1.5 + r() * 3, trail: 0 }); e.splash?.(p.x, y1); e.ring(p.x, y1, 0.9); } }
    else if (p.act === 'swim') { lie = 1; const back = R.phase === 'land', lo = e.W * 0.36, hi = e.W * 0.93; if (back) { if (abs(p.home - p.x) > S * 0.25) p.d = p.home > p.x ? 1 : -1; } else if (p.x < lo + S * ((p.i * 5) % 7) * 0.75) p.d = 1; else if (p.x > hi - S * ((p.i * 3) % 7) * 0.5) p.d = -1; p.v = toward(p.v, S * (back ? 1.7 : 0.95 + 0.25 * sin(p.ph + e.t * 0.6)), dt); p.x += p.d * p.v * dt; p.leapt -= dt; const j = p.leapt < 0 ? min(1, -p.leapt / 0.85) : 0; p.z = sin(j * PI) * S * 0.36; p.pitch = j ? -cos(j * PI) * 0.75 : 0; if (j >= 1) { p.leapt = 1.6 + r() * 3.4; e.ring(p.x, swimY(e, p), 0.6); e.splash?.(p.x, swimY(e, p), 5); } if ((p.trail -= dt) < 0 && !j) { p.trail = 0.9 + r(); e.ring(p.x, swimY(e, p), 0.22); } }
    else if (p.act === 'leap') { const u = min(1, p.s / 0.8), y1 = feet(e, { ...p, x: p.home }); lie = u < 0.55 ? 1 : 0; p.x = mix(p.x0, p.home, u); p.y = mix(p.y0, y1, u) - sin(u * PI) * S * 0.75; p.pitch = mix(-1.1, 0, u); if (u >= 1) start(p, 'stand', { idle: 1.5 + r() * 2, flap: 1 }); }
    p.lie = toward(p.lie, lie, dt * (p.act === 'slide' ? 5 : 9)); if (!['dive', 'leap'].includes(p.act)) { p.y = p.act === 'swim' ? swimY(e, p) : feet(e, p); if (p.act !== 'swim') p.pitch = 0; } sx += p.x; sy += p.y; p.tall = h;
  }
  R.x = sx / all.length; R.y = sy / all.length; R.R = S * 2;
}
export const onPenguins = (e, R, x, y) => R.list.some(p => p.y !== undefined && abs(p.x - x) < p.h * e.camp.S * mix(0.42, 0.7, p.lie) && y < p.y + e.camp.S * 0.1 && y > p.y - p.z - p.h * e.camp.S * 1.15);

/** One penguin, a unit tall, its feet at the origin, facing right. */
function penguin(g, p, t, lit, night) {
  const k = night ? 1.55 : 1, dark = p.chick ? [0.6, 0.62, 0.68] : [0.13, 0.15, 0.22], pale = [0.99, 0.97, 0.92], gold = [1, 0.7, 0.16], f = ease(p.flap * 2) * ease((1 - p.flap) * 6), arm = p.lie > 0.5 ? (p.act === 'swim' && !p.z ? 0.35 + 0.4 * sin(t * 9 + p.ph) : 0.35) : 0.12 + f * (1 + 0.8 * sin(t * 24)) + 0.12 * p.lie, blob = (...c) => { g.beginPath(); g.moveTo(c[0], c[1]); for (let i = 2; i < c.length; i += 6) g.bezierCurveTo(...c.slice(i, i + 6)); g.closePath(); g.fill(); };
  const shade = g.createLinearGradient(-0.25, 0, 0.25, 0); shade.addColorStop(0, css(lit(dark, 1.5 * k))); shade.addColorStop(0.5, css(lit(dark, k))); const D = css(lit(dark, k));
  const step = p.act === 'walk' ? sin(p.ph) : 0; g.fillStyle = css(lit([0.3, 0.26, 0.28], k)); if (p.lie < 0.7) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(0.05 + s * 0.05 + s * step * 0.05, -0.015 - max(0, s * step) * 0.06, 0.085, 0.025, 0, 0, TAU); g.fill(); } else { g.beginPath(); g.ellipse(-0.1, 0.01, 0.03, 0.08, 0.3, 0, TAU); g.fill(); }
  if (f > 0.05 || p.lie > 0.5) { g.save(); g.translate(0.07, -0.66); g.rotate(-arm * 0.9); g.fillStyle = D; blob(-0.03, 0, -0.05, 0.14, -0.03, 0.28, 0.02, 0.36, 0.07, 0.26, 0.06, 0.1, 0.04, 0); g.restore(); }
  const w = p.chick ? 1.28 : 1; g.fillStyle = shade; blob(-0.075 * w, -0.86, -0.15 * w, -0.7, -0.23 * w, -0.5, -0.2 * w, -0.24, -0.2 * w, -0.12, -0.22, -0.06, -0.27, 0, -0.14, 0.0, -0.02, -0.02, 0.07, -0.03, 0.2 * w, -0.1, 0.23 * w, -0.34, 0.185 * w, -0.52, 0.16 * w, -0.66, 0.1 * w, -0.74, 0.085 * w, -0.84);
  if (!p.chick) { const q = g.createLinearGradient(0, -0.8, 0, -0.04); q.addColorStop(0, css(lit(gold, k))); q.addColorStop(0.2, css(lit([1, 0.93, 0.74], k))); q.addColorStop(0.42, css(lit(pale, k))); q.addColorStop(1, css(lit([0.74, 0.78, 0.86], k))); g.fillStyle = q; blob(0.075, -0.79, 0.02, -0.68, -0.05, -0.42, 0.0, -0.12, 0.02, -0.05, 0.05, -0.04, 0.08, -0.045, 0.19, -0.12, 0.215, -0.34, 0.172, -0.52, 0.15, -0.66, 0.1, -0.72, 0.075, -0.79); } else { g.fillStyle = css(lit([0.78, 0.8, 0.84], k)); blob(0.09, -0.7, 0.03, -0.5, 0.0, -0.3, 0.05, -0.08, 0.24, -0.12, 0.27, -0.4, 0.09, -0.7); }
  g.save(); g.translate(-0.005, -0.84); g.rotate(-0.75 * ease(p.call * 2.2) + 0.75 * sin(p.nod * PI) - 1.15 * p.lie + 0.06 * sin(t * 1.4 + p.i * 2)); const cap = css(lit([0.09, 0.1, 0.15], k)); g.fillStyle = cap; g.beginPath(); g.ellipse(0.015, -0.055, 0.105 * w, 0.096 * w, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, 0.01, 0.084, 0.09, 0, 0, TAU); if (!p.chick) g.fill();
  const open = ease(p.call * 3) * (0.5 + 0.5 * sin(t * 30)) * 0.05; g.beginPath(); g.moveTo(0.09, -0.1); g.quadraticCurveTo(0.17, -0.1 - open, 0.235, -0.045 - open); g.lineTo(0.1, -0.04); g.fill(); g.fillStyle = css(lit(p.chick ? [0.2, 0.2, 0.24] : [1, 0.55, 0.22], k)); g.beginPath(); g.moveTo(0.1, -0.045); g.lineTo(0.215, -0.04 + open); g.lineTo(0.1, -0.022 + open * 0.5); g.fill();
  if (p.chick) { g.fillStyle = css(lit([0.95, 0.95, 0.96], k)); g.beginPath(); g.ellipse(0.05, -0.05, 0.07, 0.066, 0, 0, TAU); g.fill(); } else { g.fillStyle = css(lit(gold, k * 1.05)); g.beginPath(); g.ellipse(-0.012, 0.0, 0.03, 0.062, 0.45, 0, TAU); g.fill(); }
  g.fillStyle = css(p.chick ? [0.05, 0.05, 0.07] : lit([0.75, 0.75, 0.8], k)); g.beginPath(); g.arc(0.062, -0.075, p.chick ? 0.017 : 0.011, 0, TAU); g.fill(); g.restore();
  g.save(); g.translate(-0.055 * w, -0.67); g.rotate(arm); g.fillStyle = css(lit(dark, 1.35 * k)); blob(-0.045, -0.01, -0.085, 0.13, -0.07, 0.29, -0.02, 0.38, 0.045, 0.28, 0.065, 0.1, 0.04, -0.01); g.restore();
}
export function drawPenguins(e, R, g, lit, level) {
  const { S } = e.camp, t = e.t, night = e.light.night; for (const p of [...R.list].sort((a, b) => a.y - b.y)) {
    if (p.y === undefined || p.x < -S || p.x > e.W + S) continue; const h = p.h * S, swim = p.act === 'swim'; if (swim && level !== undefined) continue; const wet = swim || p.act === 'dive' || p.act === 'leap', hop = p.hop > 0 && p.hop <= 1 ? sin(p.hop * PI) * h * 0.24 : 0, base = p.y;
    if (!wet) { g.fillStyle = css(lit([0.36, 0.42, 0.52]), 0.3); g.beginPath(); g.ellipse(p.x, p.y, h * mix(0.26, 0.5, p.lie), h * 0.045, 0, 0, TAU); g.fill(); }
    const put = () => { g.translate(p.x, base - hop - p.z); g.scale(p.d, 1); g.rotate(p.pitch || 0); const down = p.lie * 1.5, low = swim && !p.z ? 0.02 + 0.02 * sin(t * 3 + p.ph) : 0.17;
    g.translate(0, -h * low * p.lie); g.rotate(down); g.scale(h, h); g.translate(0, 0.48 * p.lie); if (p.act === 'walk') g.rotate(0.11 * sin(p.ph)); penguin(g, p, t, lit, night); }, half = (dir, a) => { g.save(); g.beginPath(); g.rect(p.x - h * 2, dir > 0 ? base - h * 4 : base, h * 4, h * 4); g.clip(); g.globalAlpha = a; if (dir < 0) { g.translate(0, base * 2); g.scale(1, -1); } put(); g.restore(); };
    if (swim) { half(-1, 0.3); half(1, 1); } else { g.save(); put(); g.restore(); }
  }
}
