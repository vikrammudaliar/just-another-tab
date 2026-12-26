// The water. A sheet of heights carries every ripple (rain, food, a tail near the surface) and lets them cross, bounce
// off the banks and die; light bent by those ripples and the breeze's own waves falls on the pond floor as a moving net;
// and the surface bends what is under it, and mirrors the sky, the boughs over the bank and the moon.

import { COMMON, FULL } from './gl.js';

const HEAD = `${COMMON}
in vec2 uv; out vec4 o;
`;
const RIPPLE = `uniform sampler2D sheet; uniform vec2 cell;
vec2 slope(vec2 u){ return vec2(textureLod(sheet, u + vec2(cell.x, 0), 0.).r - textureLod(sheet, u - vec2(cell.x, 0), 0.).r, textureLod(sheet, u - vec2(0, cell.y), 0.).r - textureLod(sheet, u + vec2(0, cell.y), 0.).r) * .5; }
`;

const STEP = `${HEAD}uniform sampler2D sheet; uniform vec2 cell;
void main(){
  vec2 s = texture(sheet, uv).rg; vec2 x = vec2(cell.x, 0), y = vec2(0, cell.y);
  float near = (texture(sheet, uv + x).r + texture(sheet, uv - x).r + texture(sheet, uv + y).r + texture(sheet, uv - y).r) * .2 + (texture(sheet, uv + x + y).r + texture(sheet, uv - x - y).r + texture(sheet, uv + x - y).r + texture(sheet, uv - x + y).r) * .05;
  float v = (s.g + (near - s.r) * .9) * .9885; o = vec4((s.r + v) * .9985, v, 0, 1);
}`;
// a drop pushes the water down in the middle and up around it
const DROP_VS = `${COMMON}
in vec2 at, corner, what; out vec2 q; out float push;
void main(){ q = corner * 2.4; push = what.y; vec2 p = at + q * what.x; gl_Position = vec4(p.x / W.x * 2. - 1., 1. - p.y / W.y * 2., 0, 1); }`;
const DROP_FS = `${COMMON}
in vec2 q; in float push; out vec4 o; void main(){ float d = dot(q, q); o = vec4(push * (1. - d) * exp(-d), 0, 0, 0); }`;

// the net of light: a fine mesh of the surface, each point moved to where its light lands. Where the mesh bunches up it is bright.
const NET_VS = `${COMMON}${RIPPLE}
in vec2 a; out vec2 from; uniform float throwing;
void main(){ vec2 p = a * (W + 160. * S) - 80. * S; from = p; vec2 g = breeze(p) + slope(vec2(p.x / W.x, 1. - p.y / W.y)) * 1.1; p -= g * throwing * S; gl_Position = vec4(p.x / W.x * 2. - 1., 1. - p.y / W.y * 2., 0, 1); }`;
const NET_FS = `${COMMON}
in vec2 from; out vec4 o; uniform float shrink; void main(){ vec2 x = dFdx(from), y = dFdy(from); o = vec4(min(4., abs(x.x * y.y - x.y * y.x) * shrink), 0, 0, 0); }`;

// the pond floor, laid once: pebbles of three sizes, a few big stones by the banks, silt over the deep middle. alpha: the depth
const FLOOR = `${HEAD}uniform float seed;
vec4 stones(vec2 p, float grow){   // the nearest stone: its height, its edge, and who it is
  vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 id = vec2(0), to = vec2(0);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), h = hash2(i + g + seed), d = g + .5 + (h - .5) * .78 - f; float k = hash(i + g + 7.) * 3.14; d = mat2(cos(k), sin(k), -sin(k), cos(k)) * d; d.x *= .72 + .3 * h.x; float l = length(d) * (1. + .4 * h.y); if (l < a) { b = a; a = l; id = i + g; } else b = min(b, l); }
  return vec4(smoothstep(.02, .3, b - a), smoothstep(.72, .2, a), hash(id + 3.), hash(id + 11.));
}
vec3 stone(float h){ return h < .25 ? vec3(.46, .47, .42) : h < .45 ? vec3(.30, .34, .33) : h < .62 ? vec3(.60, .55, .44) : h < .75 ? vec3(.48, .38, .30) : h < .9 ? vec3(.19, .23, .25) : vec3(.74, .73, .68); }
void main(){
  vec2 p = vec2(uv.x, 1. - uv.y) * W / S, c = vec2(uv.x, 1. - uv.y) - vec2(.5, .47); c.x *= .92;
  float bank = length(max(abs(c) - vec2(.16, .10), 0.)) * 2.25 + (fbm(p * .006 + seed) - .5) * .5, depth = clamp(1.08 - bank, 0., 1.);
  vec3 col = vec3(.36, .36, .29) * (.7 + .6 * fbm(p * .05)) * (.85 + .3 * noise(p * .8));
  for (int l = 0; l < 3; l++) {
    float size = l == 0 ? 11. : l == 1 ? 22. : 46., few = l == 0 ? .0 : l == 1 ? .5 : .76; vec2 r = p / size + float(l) * 17.3 + vec2(noise(p * .02 + float(l)), noise(p * .02 + 9.)) * .8;
    vec4 s = stones(r, 1.); float on = step(few, s.w) * smoothstep(.08, .3, s.x * s.y); if (on <= 0.) continue;
    vec2 e = vec2(.06, 0); float hx = stones(r + e.xy, 1.).y - s.y, hy = stones(r + e.yx, 1.).y - s.y;
    vec3 k = stone(s.z) * (.82 + .3 * fbm(p * .25 + s.z * 30.)); k *= clamp(.72 + (hx * .6 + hy) * 2.6, .35, 1.35);
    col = mix(col * (1. - .5 * smoothstep(.0, .08, s.x * s.y)), k, on);
  }
  col = mix(col, vec3(.21, .27, .19), smoothstep(.5, .78, fbm(p * .012 + 40.)) * .55);   // algae
  col = mix(col, vec3(.25, .30, .26), smoothstep(.35, 1., depth) * .6);
  o = vec4(col, depth);
}`;
// winter's ice, laid once: a frosted shelf along the banks, cracked, over clear water
const ICE = `${HEAD}uniform float seed;
void main(){
  vec2 p = vec2(uv.x, 1. - uv.y) * W / S, e = min(uv, 1. - uv) * W / S; float d = min(e.x, e.y * 1.1);
  float n = fbm(p * .0052 + seed), rim = d + 46. - max(0., n - .22) * 330. - 26. * noise(p * .03), a = smoothstep(3., -3., rim); if (a <= 0. && rim > 14.) { o = vec4(0, 0, 0, smoothstep(26., 4., rim) * .12); return; }
  vec2 q = p / 95. + vec2(noise(p * .02), noise(p * .02 + 5.)) * .7, i = floor(q), f = fract(q); float f1 = 9., f2 = 9.;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); float l = length(g + hash2(i + g + seed) - f); if (l < f1) { f2 = f1; f1 = l; } else f2 = min(f2, l); }
  float crack = smoothstep(.028, .0, f2 - f1), frost = fbm(p * .03) * .5 + fbm(p * .16) * .5, bub = smoothstep(.12, .02, length(fract(p / 21.) - .2 - hash2(floor(p / 21.)) * .6)) * step(.6, hash(floor(p / 21.) + 2.));
  float cover = mix(.5, .92, smoothstep(.3, .7, frost)) * a; vec3 c = mix(vec3(.20, .37, .45), vec3(.46, .62, .69), smoothstep(.25, .75, frost));
  c += crack * .22 + bub * .10; c = mix(c, vec3(.92, .97, 1.), smoothstep(-8., -1., rim) * .7); cover = max(cover, max(crack * .8, smoothstep(-10., -2., rim) * .95) * a);
  o = vec4(c * cover, max(cover, .12 * (1. - a) * smoothstep(26., 4., rim)));
}`;
const BLUR = `${HEAD}uniform sampler2D pic; uniform vec2 way;
void main(){ o = texture(pic, uv) * .2 + (texture(pic, uv + way) + texture(pic, uv - way)) * .16 + (texture(pic, uv + way * 2.1) + texture(pic, uv - way * 2.1)) * .12 + (texture(pic, uv + way * 3.3) + texture(pic, uv - way * 3.3)) * .08 + (texture(pic, uv + way * 4.6) + texture(pic, uv - way * 4.6)) * .04; }`;
// under the surface: the floor in the light that reaches it, and the water between
const UNDER = `${HEAD}uniform sampler2D floor_, net, shade; uniform vec3 deep, shallow, sun, all; uniform float netK;
void main(){
  vec4 f = texture(floor_, uv); float d = f.a, n = texture(net, uv).r, s = texture(shade, uv).a;
  vec3 light = all * .66 + sun * (.30 + 1.05 * netK * max(0., n - .45)) * (1. - s * .85); light *= 1. - s * .3;
  vec3 water = mix(shallow, deep, smoothstep(.0, .95, d)), c = f.rgb * light * mix(vec3(1), shallow * 2.1, .55);
  c = mix(c, water, .34 + .52 * smoothstep(.1, 1., d)); c += sun * shallow * max(0., n - .7) * netK * .28 * (1. - s) * (1. - .55 * d); c *= 1. - s * .22;
  o = vec4(c, 1);
}`;
const SURFACE = `${HEAD}${RIPPLE}uniform sampler2D under, sky, ice, halo; uniform vec3 deep, sun, high, low; uniform vec4 moon; uniform vec3 phase; uniform float mirror, frozen, night, glint, haloK, flash, grey;
void main(){
  vec2 p = vec2(uv.x, 1. - uv.y) * W; vec4 cap = frozen > .5 ? texture(ice, uv) : vec4(0); float open_ = 1. - smoothstep(.3, .6, cap.a);
  vec2 r = slope(uv), g = (breeze(p) + r * 1.15) * open_;
  vec2 off = clamp(g * 26. * S, vec2(-34.), vec2(34.)) / W; vec3 c = texture(under, uv + off * vec2(1, -1)).rgb;
  c += texture(halo, uv + off * vec2(1, -1)).rgb * haloK;
  // the mirror: stronger toward the top, as if you were leaning over the bank
  vec2 m = p + g * vec2(120., 190.) * S; vec4 s = texture(sky, clamp(m / W, .002, .998), 1.1);
  float cloud = fbm(m / S * vec2(.0032, .0052) + vec2(t * .010, t * .003)), k = mirror * mix(1.15, .32, smoothstep(.0, .95, uv.y < .5 ? 1. - uv.y : 1. - uv.y)) * (1. + clamp(g.y * 1.6, -.6, 1.2));
  vec3 air = mix(low, high, clamp(uv.y * 1.05 + g.y * .9, 0., 1.)); air = mix(air, mix(vec3(dot(air, vec3(.33))), low, .3) * 1.05, grey); air += (cloud - .46) * (.34 - .22 * night) * mix(low, vec3(1), .4);
  c = mix(c, air, clamp(k, 0., .85)); float b = s.a * clamp(k * .7 + .15, 0., .48) * (1. - .45 * night); c = c * (1. - b * mix(.62, 1., night)) + s.rgb / max(s.a, .01) * b * mix(1.1, 1., night);
  // the sun's glitter, and the moon lying on the water, broken by every ripple
  vec3 n = normalize(vec3(-g * 1.5, 1.)), h = normalize(vec3(-.30, -.42, 1.)); float sp = pow(max(0., dot(n, h)), 420.); c += sun * sp * glint * (1. - night * .5);
  c += (max(0., dot(r, vec2(-.5, -.8))) * 1.5 - max(0., dot(r, vec2(.5, .8))) * .7) * mix(low, vec3(1), .3) * (.7 - .35 * night) * open_;
  if (moon.w > 0.) {
    vec2 q = (p + g * vec2(30., 44.) * S - moon.xy) / moon.z; float l = length(q), disc = smoothstep(1.03, .95, l); vec2 e = q * vec2(phase.y, 1.);
    float edge = sqrt(max(0., 1. - e.y * e.y)) * (1. - 2. * phase.x), lit = smoothstep(edge - .12, edge + .12, e.x), sea = .62 + .62 * fbm(q * 1.9 + 3.);
    c = mix(c, vec3(.93, .95, 1.) * sea, disc * (.13 + .87 * lit) * moon.w); c += vec3(.35, .45, .7) * exp(-l * .85) * .55 * moon.w * (.25 + .75 * phase.x);
    float path = exp(-pow(q.x * .55, 2.)) * smoothstep(0., 2., q.y) * smoothstep(11., 2., q.y) * smoothstep(.35, .9, noise(vec2(p.x * .035, p.y * .11) / S + vec2(t * .4, t * .8)) + g.y * 1.6); c += vec3(.6, .7, .95) * path * .26 * moon.w * phase.x;
  }
  c = mix(c, cap.rgb / max(cap.a, .01) * mix(vec3(1), sun, .35) * mix(1., .34, night), cap.a * step(.13, cap.a)); if (frozen > .5) c *= 1. - (cap.a < .13 ? cap.a * 2. : 0.);
  o = vec4(c + flash * vec3(.30, .34, .42), 1);
}`;
// what lies between you and the pond: mist, haze, the corners' shade
const VEIL = `${HEAD}uniform vec4 veil; uniform float night, gust, mist;
void main(){
  vec2 p = vec2(uv.x, 1. - uv.y) * W / S; float v = length((uv - .5) * vec2(1.05, 1.)); vec4 c = vec4(0, 0, 0, smoothstep(.42, .86, v) * .42);
  float high = p.y, low = W.y / S - p.y; float words = max(.40 * smoothstep(150., 20., high), .36 * smoothstep(170., 30., low)) * (1. - .7 * night);   // the page's small words lie along the top and the bottom
  words = max(words, .30 * (1. - .7 * night) * exp(-pow(length((uv - vec2(.5, .6)) * vec2(3.4, 6.5)), 4.))); c.a = max(c.a, .20 * exp(-pow(length((uv - vec2(.5, .62)) * vec2(2.6, 4.2)), 4.)));
  if (veil.a > 0.) { float f = fbm(p * vec2(.0028, .005) + vec2(t * (.02 + gust * .5), t * .01)), a = veil.a * (mist > .5 ? smoothstep(.12, .75, f) * 1.3 : .75 + .5 * f); a = clamp(a, 0., .8); vec3 col = veil.rgb * mix(1., .28, night); c = vec4(col * a, a) + c * (1. - a); }
  o = vec4(c.rgb * (1. - words), words + c.a * (1. - words));
}`;
const COPY = `${HEAD}uniform sampler2D pic; void main(){ o = texture(pic, uv); }`;

export class Water {
  constructor(gl) {
    this.gl = gl; const f = (s, l = ['a']) => gl.program(FULL, s, l);
    this.p = { step: f(STEP), floor: f(FLOOR), ice: f(ICE), blur: f(BLUR), under: f(UNDER), surface: f(SURFACE), veil: f(VEIL), copy: f(COPY), drop: gl.program(DROP_VS, DROP_FS, ['at', 'corner', 'what']), net: gl.program(NET_VS, NET_FS, ['a']) };
    this.drops = []; this.owed = 0; this.dropShape = gl.shape([['at', 2], ['corner', 2], ['what', 2]]);
  }
  size(W, H, cw, ch, S, pad = 1) {
    const gl = this.gl, g = gl.g, d = Math.max(3.4, Math.max(W, H) / 330); this.W = W; this.H = H; this.S = S; this.cw = cw; this.ch = ch;
    const sw = Math.round(W / d), sh = Math.round(H / d), T = this.T || (this.T = {}); this.cell = [1 / sw, 1 / sh]; this.unit = d;
    for (const k of ['a', 'b']) T[k] = gl.target(sw, sh, 'rg16f', T[k]);
    T.net = gl.target(cw >> 1, ch >> 1, 'rg16f', T.net); T.net2 = gl.target(cw >> 1, ch >> 1, 'rg16f', T.net2); T.under = gl.target(cw, ch, 'rgba8', T.under); T.floor = gl.target(cw, ch, 'rgba8', T.floor); T.ice = gl.target(cw >> 1, ch >> 1, 'rgba8', T.ice);
    for (const k of ['shade', 'shade2', 'halo', 'halo2']) T[k] = gl.target(cw >> 2, ch >> 2, 'rgba8', T[k]);
    // the mesh of the surface, as strips of triangles
    const nx = Math.min(300, Math.round(W / S / 5.5)), ny = Math.round(nx * H / W), v = new Float32Array(nx * ny * 12); let i = 0;
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) { v[i++] = (x + a) / nx; v[i++] = (y + b) / ny; }
    this.mesh = this.mesh || gl.shape([['a', 2]]); g.bindVertexArray(this.mesh.vao); g.bindBuffer(g.ARRAY_BUFFER, this.mesh.buf); g.bufferData(g.ARRAY_BUFFER, v, g.STATIC_DRAW); this.meshN = v.length / 2;
  }
  common(t, wind) { return { W: [this.W, this.H], S: this.S, t, wind }; }
  lay(seed, ice) {
    const gl = this.gl, T = this.T, c = this.common(0, 0); gl.blend(false); gl.into(T.floor); gl.use(this.p.floor, { ...c, seed }); gl.full();
    gl.into(T.ice, 0, 0, [0, 0, 0, 0]); if (ice) { gl.use(this.p.ice, { ...c, seed }); gl.full(); }
  }
  /** disturb the water at a place: r in pixels, push up to about 1 */
  poke(x, y, r, push) { if (this.drops.length < 240) this.drops.push(x, y, Math.max(r, this.unit * 0.9), push); }
  flow(dt) {
    const gl = this.gl, g = gl.g, T = this.T; this.owed = Math.min(3.2, this.owed + dt * 60);
    if (this.drops.length) {
      const n = this.drops.length / 4, v = new Float32Array(n * 36); let i = 0; for (let d = 0; d < n; d++) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]) { v[i++] = this.drops[d * 4]; v[i++] = this.drops[d * 4 + 1]; v[i++] = a; v[i++] = b; v[i++] = this.drops[d * 4 + 2]; v[i++] = this.drops[d * 4 + 3]; }
      gl.into(T.a); gl.blend(true, true); gl.use(this.p.drop, this.common(0, 0)); g.bindVertexArray(this.dropShape.vao); g.bindBuffer(g.ARRAY_BUFFER, this.dropShape.buf); g.bufferData(g.ARRAY_BUFFER, v, g.STREAM_DRAW); g.drawArrays(g.TRIANGLES, 0, n * 6); this.drops.length = 0;
    }
    gl.blend(false); gl.g.bindTexture(g.TEXTURE_2D, null);
    while (this.owed >= 1) { this.owed--; gl.into(T.b); gl.use(this.p.step, { ...this.common(0, 0), sheet: T.a, cell: this.cell }); gl.full(); [T.a, T.b] = [T.b, T.a]; }
  }
  light(t, wind) {
    const gl = this.gl, g = gl.g, T = this.T, shrink = (T.net.w / this.W) * (T.net.h / this.H); gl.into(T.net, 0, 0, [0, 0, 0, 0]); gl.blend(true, true);
    gl.use(this.p.net, { ...this.common(t, wind), sheet: T.a, cell: this.cell, throwing: 150, shrink }); g.bindVertexArray(this.mesh.vao); g.drawArrays(g.TRIANGLES, 0, this.meshN); gl.blend(false); this.soften('net', 'net2', 0.75);
  }
  soften(a, b, r = 1) { const gl = this.gl, T = this.T; gl.blend(false); for (const way of [[r / T[a].w, 0], [0, r / T[a].h]]) { gl.into(T[b]); gl.use(this.p.blur, { ...this.common(0, 0), pic: T[a], way }); gl.full(); [T[a], T[b]] = [T[b], T[a]]; } }
}
