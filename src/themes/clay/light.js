// The camera of the light-painted ocean: a long exposure on WebGL 2. A Pen collects the frame's strokes of light (soft
// ribbons, veils and points, in CSS pixels); Camera adds them up in high dynamic range, lets what moves leave a trail
// that fades, makes bright light bloom, mirrors the sky in the water, and develops it so the brightest cores burn white.

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, q) => a + (b - a) * q;
export const ease = q => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));
export const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** A colour as the light that develops to exactly that colour (see the final shader's 1 - exp(-x)). */
export const lightOf = hex => [1, 3, 5].map(i => -Math.log(1 - Math.min(0.985, parseInt(hex.slice(i, i + 2), 16) / 255)));

/** A torch of this colour, k bright: what it adds up to where strokes cross. */
export const torch = (hex, k = 1) => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 1.7 * k);

const V = 6, P = 6;   // floats to a ribbon vertex (x, y, across, r, g, b) and to a point (x, y, size, r, g, b)

export class Pen {
  constructor() { this.v = new Float32Array(1 << 17); this.p = new Float32Array(1 << 13); this.nv = 0; this.np = 0; this.min = 1; this.tip = 1; this.X = new Float32Array(512); this.Y = new Float32Array(512); this.C = new Float32Array(1536); }
  clear() { this.nv = 0; this.np = 0; }
  room(n) { if ((this.nv + n) * V > this.v.length) { const b = new Float32Array(Math.max(this.v.length * 2, (this.nv + n) * V)); b.set(this.v); this.v = b; } }
  vert(x, y, s, r, g, b) { const v = this.v; let i = this.nv++ * V; v[i++] = x; v[i++] = y; v[i++] = s; v[i++] = r; v[i++] = g; v[i] = b; }

  /**
   * One stroke through the first n points of X, Y with the colours in C, about w px wide. drawn (0..1) is how much of
   * it the hand has painted so far: its end burns brighter while it is on the way.
   */
  stroke(n, w, drawn = 1) {
    if (n < 2 || drawn <= 0) return;
    const { X, Y, C } = this, h = Math.max(this.min, w) * 1.7;
    let m = n;
    if (drawn < 1) {
      const e = drawn * (n - 1); m = Math.min(n, Math.floor(e) + 2);
      if (m < 2) return;
      const f = e - (m - 2), j = m - 1; X[j] = mix(X[j - 1], X[j], f); Y[j] = mix(Y[j - 1], Y[j], f);
      for (let i = Math.max(0, m - 7); i < m; i++) { const k = 1 + 3 * this.tip * (1 - (m - 1 - i) / 7) ** 2; C[i * 3] *= k; C[i * 3 + 1] *= k; C[i * 3 + 2] *= k; }
      if (this.tip > 0.5) this.dot(X[j], Y[j], 9 + w * 3, C[j * 3] + 0.5, C[j * 3 + 1] + 0.5, C[j * 3 + 2] + 0.5);
    }
    this.room(m * 2 + 2);
    let px = 0, py = 0;
    for (let i = 0; i < m; i++) {
      const a = i ? i - 1 : 0, b = i < m - 1 ? i + 1 : i; let tx = X[b] - X[a], ty = Y[b] - Y[a]; const l = Math.hypot(tx, ty);
      if (l > 1e-4) { tx /= l; ty /= l; } else { tx = py; ty = -px; }
      const nx = -ty, ny = tx, r = C[i * 3], g = C[i * 3 + 1], bl = C[i * 3 + 2], x = X[i], y = Y[i]; px = nx; py = ny;
      if (!i) this.vert(x + nx * h, y + ny * h, 1, r, g, bl);
      this.vert(x + nx * h, y + ny * h, 1, r, g, bl); this.vert(x - nx * h, y - ny * h, -1, r, g, bl);
      if (i === m - 1) this.vert(x - nx * h, y - ny * h, -1, r, g, bl);
    }
  }
  /** A flat veil: a triangle strip of [x, y, [r, g, b], gain] corners, two at a time. */
  veil(list) {
    this.room(list.length + 2); const a = list[0], z = list[list.length - 1], put = q => { const k = q[3] ?? 1; this.vert(q[0], q[1], 0, q[2][0] * k, q[2][1] * k, q[2][2] * k); };
    put(a); for (const q of list) put(q); put(z);
  }
  /** A straight stroke, bright at its second end. */
  dash(x0, y0, x1, y1, w, c, k0, k1 = k0) { const { X, Y, C } = this; X[0] = x0; Y[0] = y0; X[1] = x1; Y[1] = y1; for (let i = 0; i < 3; i++) { C[i] = c[i] * k0; C[3 + i] = c[i] * k1; } this.stroke(2, w); }
  dot(x, y, size, r, g, b) {
    if ((this.np + 1) * P > this.p.length) { const q = new Float32Array(this.p.length * 2); q.set(this.p); this.p = q; }
    const p = this.p; let i = this.np++ * P; p[i++] = x; p[i++] = y; p[i++] = size; p[i++] = r; p[i++] = g; p[i] = b;
  }
  glow(x, y, size, c, k) { this.dot(x, y, size, c[0] * k, c[1] * k, c[2] * k); }
}

// one broken pixel (not a number) must never reach the glow, which would spread it into a black blot; told by its bits, as a fast compiler drops isnan()
const CLEAN = `
float pw(float x, float p) { return pow(max(x, 1e-6), p); }
bool broken(vec3 c) { return any(equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))); }
vec3 whole(vec3 c) { return broken(c) ? vec3(0.0) : clamp(c, 0.0, 6e4); }
vec3 tap(sampler2D t, vec2 q) { return whole(texture(t, q).rgb); }
`;
const HEAD = '#version 300 es\nprecision highp float;\n' + CLEAN;
const QUAD = HEAD + 'out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }';
const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
`;
const SHADERS = {
  ribbon: [HEAD + 'layout(location=0) in vec3 a; layout(location=1) in vec3 c; uniform vec2 size; out float s; out vec3 col; void main(){ s = a.z; col = c; gl_Position = vec4(a.x / size.x * 2. - 1., 1. - a.y / size.y * 2., 0., 1.); }',
    HEAD + 'in float s; in vec3 col; out vec4 o; void main(){ float q = s * s; o = vec4(clamp(col * (.82 * exp(-q * 9.) + .18 * max(0., 1. - q)), 0., 24.), 1.); }'],
  point: [HEAD + 'layout(location=0) in vec3 a; layout(location=1) in vec3 c; uniform vec2 size; uniform float k; out vec3 col; void main(){ col = c; gl_Position = vec4(a.x / size.x * 2. - 1., 1. - a.y / size.y * 2., 0., 1.); gl_PointSize = clamp(a.z * k, 2., 500.); }',
    HEAD + 'in vec3 col; out vec4 o; void main(){ float d = length(gl_PointCoord * 2. - 1.); float f = max(0., 1. - d); o = vec4(clamp(col * (f * f * .35 + exp(-d * d * 26.) * .9), 0., 24.), 1.); }'],
  // the still part: the sky with its horizon light, milky way and cloud, and the water's own colour
  back: [QUAD, HEAD + NOISE + `
in vec2 uv; out vec4 o; uniform vec2 size; uniform float yH, milky, cloud, night; uniform vec3 top, mid, low, sea, deep, glow, dust; uniform vec4 sun;
void main(){
  vec2 p = vec2(uv.x, 1. - uv.y) * size; float H = size.y;
  if (p.y < yH) {
    float q = p.y / yH; vec3 c = q < .6 ? mix(top, mid, smoothstep(0., .6, q)) : mix(mid, low, smoothstep(.6, 1., q));
    vec2 d = (p - vec2(sun.x, yH)) / H; c += glow * (exp(-(d.x * d.x * 2.2 + d.y * d.y * 14.)) * .8 + exp(-abs(d.y) * 9.) * .28) * sun.w;
    vec2 m = p / H; float band = (m.x - size.x / H * .72) * .8 + (m.y - .2) * .62; float cl = fbm(m * 3.1 + 3.);
    float w = exp(-band * band * 16.) * smoothstep(.28, .78, cl) * smoothstep(1., .35, q);
    c += (vec3(.09, .2, .42) * w + dust * w * w * smoothstep(.42, .7, fbm(m * 5. + 9.))) * milky * (.5 + .9 * fbm(m * 13.));
    float k = smoothstep(.42, .8, fbm(vec2(m.x * 1.4, m.y * 4.2) + 20.)) * cloud; c = mix(c, (mid * .7 + low * .5), k * .7);
    o = vec4(c, 1.);
  } else { float q = (p.y - yH) / (H - yH); vec3 c = mix(sea, deep, smoothstep(0., 1., pw(q, .75))); c += glow * sun.w * .12 * exp(-q * 6.) ; o = vec4(c, 1.); }
}`],
  copy: [QUAD, HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D a; void main(){ o = texture(a, uv); }'],
  // the exposure: what was there fades, what is there now burns in
  hold: [QUAD, HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D a, b; uniform float keep; void main(){ vec3 was = tap(a, uv), now = min(tap(b, uv), vec3(6.)); o = vec4(max(was * keep - .0004, vec3(0.)) + now * (1. - keep), 1.); }'],
  down: [QUAD, HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D a; uniform vec2 px; void main(){ vec3 c = tap(a, uv) * .2; for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; c += tap(a, uv + d * px) * .2; } o = vec4(c, 1.); }'],
  up: [QUAD, HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D a; uniform vec2 px; uniform float gain; void main(){ vec3 c = tap(a, uv) * 4.; for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; c += tap(a, uv + d * px); c += 2. * tap(a, uv + (i < 2 ? vec2(d.x, 0.) : vec2(0., i == 2 ? 1. : -1.)) * px); } o = vec4(c / 16. * gain, 1.); }'],
  final: [QUAD, HEAD + NOISE + `
in vec2 uv; out vec4 o; uniform sampler2D back, light, trail, bloom; uniform vec2 size; uniform float yH, t, rough, shafts, flash, fog, k, tide; uniform vec3 fogCol, shaftCol, tideCol; uniform vec4 sun; uniform vec3 ptr;
vec3 lit(vec2 q){ return tap(light, q) + tap(trail, q) * .9 + tap(bloom, q); }
void main(){
  vec2 p = vec2(uv.x, 1. - uv.y) * size; float H = size.y; vec3 c;
  float swell = sin(p.x / H * 9. + t * .7) * sin(p.x / H * 3.7 - t * .4) * H * .0035 * (1. + rough * 2.5), line = yH + swell;
  vec2 bv = vec2(uv.x, 1. - (p.y < line ? min(p.y, yH - 1.5) : max(p.y, yH + 1.5)) / H); if (p.y < line) c = tap(back, bv) + lit(uv);
  else {
    float d = (p.y - line) / (H - yH), far = 1. / (d * 9. + .16);
    vec2 r = vec2(p.x / H * 5., far * 3.2); float n = noise(r * vec2(1., 2.4) + vec2(t * .22, -t * .5)) + .5 * noise(r * vec2(2.6, 6.) - vec2(t * .3, t * .8)) - .75;
    vec2 off = vec2(n * (.006 + d * .075), n * (.012 + d * .1)) * (1. + rough * 1.6);
    vec2 m = vec2(p.x, line - (p.y - line) * .92) / size + off; m.y = min(m.y, yH / H - .003); vec2 mu = vec2(m.x, 1. - m.y);
    float fres = mix(.72, .035, smoothstep(0., .5, d));
    vec3 mir = tap(back, mu) * .55 + (tap(light, mu) * .55 + tap(trail, mu) * .7 + tap(bloom, mu) * 1.1);
    vec2 wob = vec2(sin(p.y / H * 34. + t * 1.1), cos(p.x / H * 26. + t * .9)) * .0011 * (1. + rough); 
    c = tap(back, bv) + mir * fres + lit(uv + wob) * mix(.92, 1., smoothstep(0., .1, d));
    float gl = smoothstep(.62, 1., noise(vec2(p.x / H * 16., far * 26.) + vec2(t * .5, t * 1.1))) * exp(-d * 11.); c += (tap(bloom, mu) * 1.6 + tap(back, mu) * .5) * gl;
    vec2 s = (p - vec2(sun.x, yH - H * .5)) / H; float a = s.x / max(.1, s.y); float ray = smoothstep(.45, .95, noise(vec2(a * 9. + t * .06, t * .13)) * .65 + noise(vec2(a * 23. - t * .09, 3.)) * .45);
    c += shaftCol * ray * shafts * exp(-d * 2.3) * smoothstep(0., .06, d);
    float cr = smoothstep(.5, .95, noise(vec2(p.x / H * 11. - t * .9, d * 26. + t * .4))) * exp(-d * 5.); c += tideCol * tide * (cr * 1.4 + exp(-d * 14.) * .8);
  }
  float e = (p.y - yH) / H; float mist = (exp(-e * e * 90.) * (.45 + .55 * fbm(vec2(p.x / H * 2.2 - t * .035, p.y / H * 7. + t * .02))) + exp(-e * e * 9.) * .35 * fbm(vec2(p.x / H * 1.3 + t * .02, p.y / H * 3.))) * fog; c = c * (1. - mist * .55) + fogCol * mist;
  if (ptr.z > 0.) { float q = length(p - ptr.xy) / H; c += shaftCol * .22 * ptr.z * exp(-q * q * 120.); }
  c += fogCol * flash * (.5 + .5 * smoothstep(1., 0., abs(e) * 2.));
  vec2 v = uv - .5; c *= 1. - dot(v, v) * .42;
  c = 1. - exp(-whole(c)); c += (hash(gl_FragCoord.xy + fract(t) * 61.) - .5) / 160.; o = vec4(c, 1.);
}`],
};

export class Camera {
  static supported() { try { const g = document.createElement('canvas').getContext('webgl2'); return !!(g && (g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'))); } catch { return false; } }

  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('no WebGL 2');
    this.canvas = canvas; this.setup();
  }
  setup() {
    const gl = this.gl; this.prog = {};
    for (const [name, src] of Object.entries(SHADERS)) {
      const p = gl.createProgram();
      src.forEach((s, i) => { const sh = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(name + ': ' + gl.getShaderInfoLog(sh)); });
      gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
      this.prog[name] = { p, u };
    }
    this.vao = {}; this.buf = {};
    for (const n of ['v', 'p']) { this.vao[n] = gl.createVertexArray(); this.buf[n] = gl.createBuffer(); gl.bindVertexArray(this.vao[n]); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[n]); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } }
    this.empty = gl.createVertexArray(); this.tex = {}; this.w = 0;
  }
  target(w, h) {
    const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(); w = Math.max(1, w | 0); h = Math.max(1, h | 0);
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  }
  /** W×H CSS px, k device pixels to each. */
  size(W, H, k) {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height; this.W = W; this.H = H; this.k = k;
    if (this.w === w && this.h === h) return; this.w = w; this.h = h;
    for (const o of Object.values(this.tex).flat()) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); }
    const hw = w / 2, hh = h / 2;
    this.tex = { back: this.target(w, h), light: this.target(w, h), trail: [this.target(hw, hh), this.target(hw, hh)], mips: [0, 1, 2, 3, 4, 5].map(i => this.target(hw / 2 ** i, hh / 2 ** i)) };
  }
  use(name, to, uniforms = {}) {
    const gl = this.gl, { p, u } = this.prog[name]; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : this.w, to ? to.h : this.h); let unit = 0;
    for (const [k, v] of Object.entries(uniforms)) {
      const q = u[k]; if (!q) continue;
      if (q[1] === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(q[0], unit++); }
      else if (typeof v === 'number') gl.uniform1f(q[0], v); else gl['uniform' + v.length + 'fv'](q[0], v);
    }
  }
  quad(name, to, uniforms) { const gl = this.gl; this.use(name, to, uniforms); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  ink(pen, to) {
    const gl = this.gl, size = [this.W, this.H]; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (const [name, n, data, mode] of [['ribbon', pen.nv, 'v', gl.TRIANGLE_STRIP], ['point', pen.np, 'p', gl.POINTS]]) {
      if (!n) continue; this.use(name, to, { size, k: this.k }); gl.bindVertexArray(this.vao[data]); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[data]); gl.bufferData(gl.ARRAY_BUFFER, pen[data].subarray(0, n * 6), gl.STREAM_DRAW); gl.drawArrays(mode, 0, n);
    }
    gl.disable(gl.BLEND);
  }
  /** Paint the still part once: u the back shader's colours, stars a Pen with the fixed stars. */
  backdrop(u, stars) { this.quad('back', this.tex.back, { size: [this.W, this.H], ...u }); this.ink(stars, this.tex.back); }
  /** Expose one frame. keep: how much of the trail lasts; u the final shader's settings. */
  expose(pen, keep, u) {
    const gl = this.gl, T = this.tex; if (gl.isContextLost()) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.light.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.ink(pen, T.light);
    const m = T.mips; this.quad('down', m[0], { a: T.light, px: [0.5 / this.w, 0.5 / this.h] });
    for (let i = 1; i < m.length; i++) this.quad('down', m[i], { a: m[i - 1], px: [1 / m[i - 1].w, 1 / m[i - 1].h] });
    this.quad('hold', T.trail[1], { a: T.trail[0], b: m[1], keep }); T.trail.reverse();   // from a softer print, so a fast stroke smears like silk
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, 0.62);
    for (let i = m.length - 1; i > 0; i--) this.quad('up', m[i - 1], { a: m[i], px: [1 / m[i].w, 1 / m[i].h], gain: 0.8 });
    gl.disable(gl.BLEND);
    this.quad('final', null, { back: T.back, light: T.light, trail: T.trail[0], bloom: m[0], size: [this.W, this.H], k: this.k, ...u });
  }
  free() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
