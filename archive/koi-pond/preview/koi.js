// The koi: how one is stocked, how it swims, the shape of its body and fins, and how it is lit. A koi is a spine of
// points that follows its head, so the body bends the way it has been swimming; the fins trail behind.

import { COMMON } from './gl.js';
import { KOI, rgb } from './palettes.js';

const { sin, cos, PI, max, min, hypot, atan2, sqrt, exp, abs } = Math, TAU = PI * 2;
export const wrap = a => atan2(sin(a), cos(a));
export const N = 16;   // points along a koi's spine
export const LAYOUT = [['pos', 2], ['uv', 2], ['part', 2], ['along', 2]];

const koiProf = u => (u < 0.28 ? (1 - (1 - u / 0.28) ** 2.3) ** 0.62 : (x => 0.16 + 0.84 * (1 - x) ** 1.2 * (1 + 0.62 * x))((u - 0.28) / 0.72));
const dragonProf = u => min(1, 0.72 + u * 3) * (1 - max(0, (u - 0.55) / 0.45) ** 1.5 * 0.86);

// patches in the fish's own coordinates: along it from head (0) to tail (1), across it (-1..1), and their two radii
function patches(kind, r) {
  const red = [], ink = [], b = (u, v, ru, rv) => [u, v, ru, rv], side = () => (r() < 0.5 ? -1 : 1);
  if (kind === 'kohaku' || kind === 'sanke') {
    if (r() < 0.85) red.push(b(0.14 + r() * 0.03, (r() - 0.5) * 0.3, 0.07 + r() * 0.025, 0.62 + r() * 0.3));
    for (let u = 0.36 + r() * 0.06; u < 0.9; u += 0.2 + r() * 0.1) red.push(b(u, (r() - 0.5) * 0.7, 0.06 + r() * 0.055, 0.7 + r() * 0.5));
    if (kind === 'sanke') for (let i = 0; i < 6; i++) ink.push(b(0.27 + i * 0.1 + r() * 0.05, side() * r() * 0.75, 0.015 + r() * 0.025, 0.16 + r() * 0.26));
  } else if (kind === 'showa') {
    red.push(b(0.13, side() * 0.2, 0.07, 0.6)); for (let u = 0.34 + r() * 0.06; u < 0.9; u += 0.2 + r() * 0.08) red.push(b(u, (r() - 0.5) * 0.8, 0.07 + r() * 0.05, 0.6 + r() * 0.4));
    for (let i = 0; i < 4; i++) ink.push(b(0.24 + i * 0.18 + r() * 0.06, side() * (0.5 + r() * 0.5), 0.04 + r() * 0.045, 0.4 + r() * 0.35));
  } else if (kind === 'tancho') red.push(b(0.155, 0, 0.055, 0.5));
  else if (kind === 'asagi') for (const s of [-1, 1]) red.push(b(0.55, s * 1.02, 0.42, 0.34), b(0.12, s * 0.95, 0.07, 0.3));
  else if (kind === 'utsuri') for (let u = 0.12 + r() * 0.06; u < 0.95; u += 0.17 + r() * 0.08) red.push(b(u, side() * 0.45, 0.05 + r() * 0.04, 0.5 + r() * 0.5));
  else if (kind === 'ochiba') for (let u = 0.18 + r() * 0.1; u < 0.92; u += 0.2 + r() * 0.1) red.push(b(u, (r() - 0.5) * 0.5, 0.07 + r() * 0.05, 0.6 + r() * 0.4));
  const flat = list => { const a = new Float32Array(24); list.slice(0, 6).forEach((p, i) => a.set(p, i * 4)); return a; };
  return { red: flat(red), dark: flat(ink) };
}

/** A new fish, not yet in the water. L: its length from nose to tail tip, in pixels. */
export function hatch(kind, L, r, more = {}) {
  const K = KOI[kind], n = more.n || N, two = () => new Float32Array(n * 2);
  return { kind, L, n, butterfly: false, wide: 0.112, body: 0.76, prof: koiProf, scale: K.scale, shine: K.shine || 0, seed: r() * 40, base: rgb(K.base), patch: rgb(K.patch), ink: rgb(K.ink || '#17181c'), fin: rgb(K.fin), glow: rgb(K.glow),
    ...patches(kind, r), pts: two(), q: two(), tan: two(), h: r() * TAU, v: 0, vt: 0, phase: r() * TAU, z: 0.3 + r() * 0.4, zt: 0.4, bored: r() * 6, wander: 0, startle: 0, gulp: 0, nibble: r() * 2, turn: 0, leap: 0, trail: [], trailT: 0, wake: 0, ...more };
}
/** The kinds in the pond this time: always a red and white one, a gold one and a black one, the rest as they come. */
export function choose(count, r) {
  const list = ['kohaku', 'ogon', r() < 0.6 ? 'showa' : 'utsuri'], all = Object.entries(KOI), sum = all.reduce((s, [, k]) => s + k.often, 0);
  while (list.length < count) { let x = r() * sum, pick = 'kohaku'; for (const [k, v] of all) if ((x -= v.often) < 0) { pick = k; break; } if (list.filter(k => k === pick).length < (pick === 'kohaku' ? 3 : 2)) list.push(pick); }
  return list;
}
export function place(f, x, y, h) {
  f.h = h; const seg = (f.L * f.body) / (f.n - 1);
  for (let i = 0; i < f.n; i++) { f.pts[i * 2] = x - cos(h) * seg * i; f.pts[i * 2 + 1] = y - sin(h) * seg * i; }
}
/** the body follows the head */
export function follow(f) {
  const seg = (f.L * f.body) / (f.n - 1), P = f.pts;
  for (let i = 1; i < f.n; i++) { const ax = P[i * 2 - 2], ay = P[i * 2 - 1], bx = P[i * 2] - ax, by = P[i * 2 + 1] - ay, l = hypot(bx, by) || 1; P[i * 2] = ax + (bx / l) * seg; P[i * 2 + 1] = ay + (by / l) * seg; }
}
/** the spine as it is seen, waving with the swimming stroke, and its direction (toward the head) at each point */
export function bend(f, M) {
  const { n, L, pts: P, q: Q, tan: T } = f, A = (f.sway ?? 0.052) * L * (0.45 + min(1.8, f.v / (0.05 * M)) * 0.5), dir = (src, i) => { const a = max(0, i - 1), b = min(n - 1, i + 1), x = src[a * 2] - src[b * 2], y = src[a * 2 + 1] - src[b * 2 + 1], l = hypot(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < n; i++) { const [tx, ty] = dir(P, i), u = i / (n - 1), off = A * sin(f.phase - u * (f.waves ?? 5.6)) * (0.1 + 0.9 * u ** 1.6); Q[i * 2] = P[i * 2] - ty * off; Q[i * 2 + 1] = P[i * 2 + 1] + tx * off; }
  for (let i = 0; i < n; i++) { const [tx, ty] = dir(Q, i); T[i * 2] = tx; T[i * 2 + 1] = ty; }
}
/** a place on the fish: u along it, v across; [x, y, tx, ty, half width] */
export function at(f, u, v = 0) {
  const { n, q: Q, tan: T } = f, k = max(0, min(n - 1.0001, u * (n - 1))), i = Math.floor(k), s = k - i, s2 = s * s, s3 = s2 * s, h1 = 2 * s3 - 3 * s2 + 1, h2 = s3 - 2 * s2 + s, h3 = 1 - h1, h4 = s3 - s2, seg = (f.L * f.body) / (n - 1), a = i * 2;
  let tx = T[a] + (T[a + 2] - T[a]) * s, ty = T[a + 1] + (T[a + 3] - T[a + 1]) * s; const l = hypot(tx, ty) || 1; tx /= l; ty /= l;
  const w = f.wide * f.L * f.prof(u);
  return [Q[a] * h1 - T[a] * seg * h2 + Q[a + 2] * h3 - T[a + 2] * seg * h4 - ty * v * w, Q[a + 1] * h1 - T[a + 1] * seg * h2 + Q[a + 3] * h3 - T[a + 3] * seg * h4 + tx * v * w, tx, ty, w];
}

// ---- its shape, as triangles ----
export class Mesh {
  constructor(size = 420000) { this.a = new Float32Array(size); this.n = 0; }
  // a sheet of points: f(i, j) gives [x, y, u, v, part, half width, tx, ty]
  sheet(I, J, f) {
    const g = []; for (let i = 0; i <= I; i++) for (let j = 0; j <= J; j++) g.push(f(i / I, j / J));
    for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const a = i * (J + 1) + j, b = a + J + 1; for (const k of [a, b, a + 1, b, b + 1, a + 1]) { this.a.set(g[k], this.n * 8); this.n++; } }
  }
}
const FIN = 1, RIDGE = 2, HAIR = 3;
export function shape(m, f) {
  const from = m.n, L = f.L, ph = f.phase, end = at(f, 1), slow = f.v < 0.03 * L ? 1 : 0.6;
  // the paired fins: a fan of rays from the shoulder, sculling, and folding back at speed
  const pair = (u, len, a0, a1, beat, off) => { for (const side of [-1, 1]) {
    const [x, y, tx, ty] = at(f, u, side * 0.82), back = atan2(-ty, -tx), fold = min(0.5, f.v / (0.5 * L)) + (f.turn || 0) * side * -0.25, scull = sin(ph * 0.42 + off + (side > 0 ? 0.7 : 0)) * beat * slow;
    m.sheet(5, 9, (s, a) => { const ray = (a0 + (a1 - a0) * a) * (1 - fold * 0.75) + scull * (0.35 + s) - s * s * 0.28 - (f.butterfly ? 0.16 * s * sin(ph * 0.8 - s * 3 + a) : 0), l = len * s * (0.55 + 0.45 * sin((0.2 + a * 0.72) * PI)) , th = back - side * ray, rx = 0.02 * L * (a - 0.5); return [x + tx * rx + cos(th) * l, y + ty * rx + sin(th) * l, s, a, FIN, len, tx, ty]; });
  } };
  const long = f.butterfly ? 1.65 : 1;
  if (f.legs) for (const [u, o] of [[0.2, 0], [0.24, 2.4], [0.58, 1], [0.62, 3.4]]) pair(u, L * 0.06, 0.4, 1.4, 0.5, o);
  else { pair(0.3, L * 0.2 * long, 0.2, 1.5, 0.3, 0); pair(0.62, L * 0.1 * long, 0.2, 1.15, 0.14, 1.4); }
  // the tail: rays trailing on from the end of the spine, the wave running out along them
  const Lt = L * (f.legs ? 0.14 : f.butterfly ? 0.4 : 0.25), dx = -end[2], dy = -end[3], spread = f.butterfly ? 0.62 : 0.52;
  m.sheet(8, 12, (s, j) => { const a = j * 2 - 1, fork = 0.6 + 0.4 * abs(a) ** 1.3, d = Lt * s * fork, side = a * (end[4] * 0.9 + Lt * spread * s ** 0.85) + Lt * s * (f.butterfly ? 0.34 : 0.26) * sin(ph - (f.waves ?? 5.6) - 0.5 - s * (f.butterfly ? 2.4 : 1.3) + a * 0.25) * (0.5 + min(1, f.v / (0.05 * L)) * 0.6); return [end[0] + dx * d - dy * side - dx * 0.01 * L, end[1] + dy * d + dx * side - dy * 0.01 * L, s, j, FIN + 0.5, Lt, end[2], end[3]]; });
  // whiskers
  if (!f.legs) for (const side of [-1, 1]) { const [x, y, tx, ty] = at(f, 0.025, side * 0.9), th = atan2(ty, tx) - -side * 1.25 + 0.12 * sin(ph * 0.5 + side); m.sheet(2, 1, (s, j) => { const w = (j - 0.5) * L * 0.011 * (1.2 - s), l = L * 0.032 * s; return [x + cos(th + side * s * 0.7) * l - sin(th) * w, y + sin(th + side * s * 0.7) * l + cos(th) * w, s, j, HAIR, L, tx, ty]; }); }
  // the body, closely cut at the nose
  m.sheet(f.n > 20 ? 90 : 34, 2, (s, j) => { const u = s < 0.3 ? (s / 0.3) ** 2 * 0.2 : 0.2 + (s - 0.3) / 0.7 * 0.8, v = (j * 2 - 1) * 1.02, p = at(f, u, v); return [p[0], p[1], u, v, 0, p[4], p[2], p[3]]; });
  // the fin along its back, leaning over as it turns
  const [d0, d1] = f.legs ? [0.02, 0.99] : [0.36, 0.72], lean = (f.turn || 0) * 0.5;
  m.sheet(f.legs ? 80 : 12, 2, (s, j) => { const u = d0 + (d1 - d0) * s, p = at(f, u), tall = f.legs ? p[4] * 0.55 * (0.7 + 0.3 * sin(s * 190)) : L * 0.036 * (1 - s * 0.55) * min(1, s * 9), o = (j - 0.12) * tall * (0.75 * sin(ph - u * 5.6 - 0.8) + lean + 0.35), b = -j * tall * 0.9; return [p[0] - p[3] * o + p[2] * b, p[1] + p[2] * o + p[3] * b, s, j, RIDGE, tall, p[2], p[3]]; });
  return [from, m.n - from];
}

export const VS = `${COMMON}
in vec2 pos, uv, part, along; uniform vec2 off; uniform float grow; uniform vec2 about;
out vec2 q, k, tg, wp;
void main(){ vec2 p = (pos - about) * grow + about + off; q = uv; k = part; tg = along; wp = p; gl_Position = vec4(p.x / W.x * 2. - 1., 1. - p.y / W.y * 2., 0, 1); }`;
// mode 0: the fish in its colours; 1: its shadow; 2: its light, for the halo at night
export const FS = `${COMMON}
in vec2 q, k, tg, wp; out vec4 o;
uniform vec3 base, patchC, ink, fin, glow, deep, sun, all; uniform vec4 red[6], dark[6];
uniform float scale, shine, seed, len, z, mode, alpha, night, lift, gold; uniform sampler2D net;
float blot(vec4 b, vec2 p){ if (b.z <= 0.) return 0.; vec2 d = (p - b.xy) / b.zw; return 1. - length(d); }
void main(){
  float part = k.x, a = 1.; vec3 c = base; vec2 L = normalize(vec2(-.5, -.8));
  if (part < .5) {
    float v = clamp(q.y, -1., 1.), u = q.x, fw = max(fwidth(q.y), .001), round_ = asin(v * .985) / 1.5708;
    a = smoothstep(1.02, 1.02 - fw * 1.6, abs(q.y));
    vec2 w = vec2(u, v) + (vec2(noise(vec2(u * 34., v * 3.) + seed), noise(vec2(u * 30., v * 3.4) + seed + 9.)) - .5) * vec2(.045, .36);
    float r = -1., d = -1.; for (int i = 0; i < 6; i++) { r = max(r, blot(red[i], w)); d = max(d, blot(dark[i], w)); }
    float e = max(fwidth(r), .02);
    vec3 pc = patchC * (.9 + .2 * noise(vec2(u * 9., v * 2.) + seed)); pc = mix(pc * vec3(1.05, 1.25, 1.1), pc, smoothstep(0., .35, r));
    c = mix(c, pc, smoothstep(-e, e * 1.5, r)); c = mix(c, ink, smoothstep(-.03, .06, d));
    // scales: rows of small arcs behind the head, each with a lit edge
    float rows = gold > .5 ? 110. : 40.; vec2 s = vec2(u * rows, round_ * (gold > .5 ? 6. : 7.5)); float row = floor(s.x); s.y += mod(row, 2.) * .5; vec2 sc = vec2(fract(s.x), fract(s.y) - .5);
    float arc = sc.x - (1. - 4. * sc.y * sc.y) * .55, on = mix(smoothstep(.17, .26, u), 1., gold) * smoothstep(1., .82, abs(v)) * smoothstep(2.6, 5.5, len * .76 / rows * 1.9);
    float net_ = smoothstep(.0, .22, arc) * smoothstep(.62, .3, arc);
    c *= 1. - net_ * (.3 + .25 * gold) * scale * on; c *= 1. - gold * .45 * smoothstep(.45, 1., abs(v)); c += (1. - net_) * smoothstep(.0, -.4, arc) * .13 * min(scale, 1.2) * on * (c + .1);
    // gill covers, nostrils and eyes
    float hw = k.y, px = len * .76, g = abs(u - (.205 - .035 * v * v)) * px; c *= 1. - .3 * smoothstep(2.2 * S, .3 * S, g) * smoothstep(.12, .5, abs(v)) * smoothstep(1.05, .8, abs(v)) * (1. - gold);
    vec2 eye = vec2((u - .085) * px, (abs(v) - .8) * hw); float er = len * .0135, ed = length(eye * vec2(1., 1.25));
    // light on a round, wet back
    vec2 side = vec2(-tg.y, tg.x); float nz = sqrt(max(0., 1. - v * v * .97)); vec3 n = normalize(vec3(side * v * (1. - .25 * nz), nz + .12));
    float lit = max(0., dot(n, normalize(vec3(L, 1.25)))), rim = pow(1. - nz, 2.2);
    float back = exp(-pow((v + dot(side, L) * -.34) / .17, 2.)) * smoothstep(.02, .14, u) * smoothstep(1., .75, u);
    c = c * (.50 + .74 * lit); c = mix(c, c * .55 + deep * .25, rim * .75);
    c += back * (.10 + shine * (.32 - gold * .2)) * mix(vec3(1), c, .4) * (.75 + .5 * noise(vec2(u * 60., v * 5.) + seed));
    c += shine * .16 * pow(lit, 6.) * (1. - net_ * on);
    c = mix(c, vec3(.03, .035, .045), smoothstep(er, er - 1.1, ed) * (1. - gold)); c += .8 * smoothstep(er * .36, er * .36 - .8, length(eye - vec2(.25, dot(side, L) * -.2) * er)) * (1. - gold);
    c *= mix(1., .82, smoothstep(.055, .0, u) * smoothstep(.45, .0, abs(v)) );
  } else if (part < 1.8) {   // a paired fin (1) or the tail (1.5): clear skin between fine rays
    float s = q.x, b = q.y, tail = step(1.25, part), rays = (tail > .5 ? 30. : 20.) * (gold > .5 ? .6 : clamp(len / (260. * S), 1., 2.4));
    float ray = .5 + .5 * cos(b * rays * 6.2832 + sin(s * 5. + seed) * .4), soft = smoothstep(1.4, .5, fwidth(b) * rays * 2.);
    a = smoothstep(0., .06, b) * smoothstep(1., .94, b) * smoothstep(1., .95 - .06 * noise(vec2(b * 16., seed)), s);
    a *= mix(.86, .42, smoothstep(.05, 1., s)) * mix(1., .72 + .42 * ray, soft * (gold > .5 ? 1. : clamp(330. * S / len, .35, 1.)));
    vec3 root = base; float rt = -1.; if (tail > .5) { root = mix(base, patchC, step(.0, blot(red[4], vec2(.93, 0.)))); }
    c = mix(root, fin, smoothstep(.0, .32, s)) * (.80 + .2 * ray * soft) * mix(.92, 1.05, s);
    if (gold > .5) { c = mix(vec3(.95, .55, .12), vec3(1., .3, .12), s); a *= 1.3; }
  } else if (part < 2.5) {   // the fin on its back
    float s = q.x, h = q.y; a = smoothstep(0., .08, s) * smoothstep(1., .85, s) * mix(.85, .5, h) * smoothstep(1., .7, h); c = mix(base, fin, .4) * (.62 + .22 * cos(s * 90.)); float r = -1.; for (int i = 0; i < 6; i++) r = max(r, blot(red[i], vec2(.36 + s * .36, 0.))); c = mix(c, patchC * .72, smoothstep(-.02, .1, r) * .8);
    if (gold > .5) { c = mix(vec3(.8, .16, .06), vec3(1., .45, .12), h); a = smoothstep(1., .6, h); }
  } else { c = base * .8; a = .85 * (1. - q.x * .5); }
  a = clamp(a, 0., 1.);
  if (mode > .5 && mode < 1.5) { o = vec4(a * alpha); return; }
  if (mode > 1.5) { o = vec4(glow * a * alpha * (part > .5 ? .5 : 1.), a * alpha); return; }
  float caustic = texture(net, vec2(wp.x / W.x, 1. - wp.y / W.y)).r;
  vec3 own = c;
  c *= all * .88 + sun * (.44 + .42 * min(caustic, 2.6) * (1. - lift));
  c += (own * glow * .9 + own * .55) * night * (1. - gold * .72);
  c = mix(c, deep * 1.25, clamp(pow(z, 1.4) * .86, 0., .88) * (1. - lift));   // the deeper it swims, the more water over it
  a *= alpha; o = vec4(c * a, a);
}`;
