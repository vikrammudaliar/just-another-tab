// The little of WebGL 2 the pond needs: programs, textures to draw into, a full-window triangle, and a batch of
// pictures cut from one painted sheet.

export const COMMON = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 W; uniform float t, S, wind;
float ss(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }   // smoothstep, either way round
#define smoothstep ss
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, v = 0.; for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return v; }
// the breeze's own small waves, never quite repeating: their slope (xy) at a place on the water, in window pixels
vec2 breeze(vec2 p){
  p /= S; vec2 g = vec2(0); p += 26. * vec2(sin(p.y * .0131 + t * .21) + .6 * sin(p.y * .031 - p.x * .012 + t * .33), cos(p.x * .0113 - t * .17) + .6 * cos(p.x * .027 + p.y * .017 - t * .29));
  float w = .75 + wind;
  g += vec2(.94, .34) * cos(dot(p, vec2(.0395, .0143)) + t * .9);
  g += vec2(-.36, .93) * cos(dot(p, vec2(-.0191, .0493)) + t * 1.13) * .85;
  g += vec2(.72, -.69) * cos(dot(p, vec2(.0497, -.0476)) + t * 1.27) * .8;
  g += vec2(-.98, -.17) * cos(dot(p, vec2(-.0862, -.0150)) + t * 1.51) * .55;
  g += vec2(.55, .83) * cos(dot(p, vec2(.0583, .0880)) + t * 1.7) * .5 * w;
  g += vec2(.42, -.91) * cos(dot(p, vec2(.0550, -.1192)) + t * 2.1) * .32 * w;
  return g * .046 * (.8 + wind * .5);
}
`;
export const FULL = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv = a * .5 + .5; gl_Position = vec4(a, 0, 1); }`;

export class GL {
  static ok() { try { const g = document.createElement('canvas').getContext('webgl2'); return !!g && !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); } catch { return false; } }
  constructor(canvas) {
    const g = this.g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!g || !(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'))) throw new Error('Koi pond needs WebGL 2');
    this.u = {}; this.programs = [];
    this.tri = this.shape([['a', 2]]); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  }
  /** a buffer of vertices, laid out as [name, size] in the order every program here is told to expect */
  shape(layout) {
    const g = this.g, vao = g.createVertexArray(), buf = g.createBuffer(), stride = layout.reduce((n, [, k]) => n + k, 0) * 4; g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, buf);
    let at = 0; layout.forEach(([, k], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, k, g.FLOAT, false, stride, at); at += k * 4; });
    return { vao, buf, names: layout.map(l => l[0]), stride };
  }
  program(vs, fs, layout) {
    const g = this.g, p = g.createProgram();
    for (const [type, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); p.log = () => g.getShaderInfoLog(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(`pond shader: ${g.getShaderInfoLog(s)}`); }
    layout.forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(`pond shader: ${g.getProgramInfoLog(p)}`);
    const at = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; i < n; i++) { const u = g.getActiveUniform(p, i), name = u.name.replace('[0]', ''); at[name] = [g.getUniformLocation(p, u.name), u.type, u.size]; }
    return { p, at };
  }
  /** use a program and set its uniforms: numbers, arrays, or { tex } */
  use(prog, values) {
    const g = this.g; g.useProgram(prog.p); let unit = 0; this.now = prog;
    for (const k in values) this.set(k, values[k], () => unit++);
  }
  set(k, v, unit) {
    const g = this.g, a = this.now.at[k]; if (!a || v == null) return; const [l, type, size] = a;
    if (type === g.SAMPLER_2D) { const n = unit(); g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, v.tex || v); g.uniform1i(l, n); }
    else if (type === g.FLOAT) size > 1 ? g.uniform1fv(l, v) : g.uniform1f(l, v); else if (type === g.FLOAT_VEC2) g.uniform2fv(l, v); else if (type === g.FLOAT_VEC3) g.uniform3fv(l, v); else if (type === g.FLOAT_VEC4) g.uniform4fv(l, v);
  }
  full() { this.g.bindVertexArray(this.tri.vao); this.g.drawArrays(this.g.TRIANGLES, 0, 3); }
  /** a texture to draw into; kind: 'rgba8', or 'rg16f' for heights and light */
  target(w, h, kind = 'rgba8', old) {
    const g = this.g; if (old) this.drop(old);
    const tex = g.createTexture(), fb = g.createFramebuffer(), [int, fmt, type] = kind === 'rg16f' ? [g.RG16F, g.RG, g.HALF_FLOAT] : [g.RGBA8, g.RGBA, g.UNSIGNED_BYTE];
    g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, int, w, h, 0, fmt, type, null); this.smooth();
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    return { tex, fb, w, h };
  }
  smooth(mip) { const g = this.g; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); }
  picture(canvas, old, mip = true) {
    const g = this.g, tex = old || g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, canvas); if (mip) g.generateMipmap(g.TEXTURE_2D); this.smooth(mip); return tex;
  }
  into(target, w, h, clear) {
    const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, target ? target.fb : null); g.viewport(0, 0, target ? target.w : w, target ? target.h : h);
    if (clear) { g.clearColor(...clear); g.clear(g.COLOR_BUFFER_BIT); }
  }
  blend(on, add) { const g = this.g; if (on) { g.enable(g.BLEND); g.blendFunc(g.ONE, add ? g.ONE : g.ONE_MINUS_SRC_ALPHA); } else g.disable(g.BLEND); }
  drop(t) { this.g.deleteTexture(t.tex); this.g.deleteFramebuffer(t.fb); }
}

/** Pictures from one sheet, drawn together: put() lays one down, flush() draws them all. */
export class Batch {
  constructor(gl, max = 3000) { this.gl = gl; this.a = new Float32Array(max * 6 * 10); this.n = 0; this.max = max; this.shape = gl.shape([['pos', 2], ['uv', 2], ['tint', 4], ['how', 2]]); gl.g.bufferData(gl.g.ARRAY_BUFFER, this.a.byteLength, gl.g.DYNAMIC_DRAW); }
  /** s: the cell [u0, v0, u1, v1]; w, h its size; ox, oy: which point of it lies at x, y (0..1); c: colour; a: alpha;
   * lit: 0 takes the hour's light, 1 shines by itself, 2 adds its light to what is under it; float: 1 rides the water */
  put(s, x, y, w, h, rot = 0, c = null, a = 1, lit = 0, float = 0, ox = 0.5, oy = 0.5) {
    if (this.n >= this.max || a <= 0.003) return;
    const co = Math.cos(rot), si = Math.sin(rot), A = this.a, r = c ? c[0] : 1, g = c ? c[1] : 1, b = c ? c[2] : 1; let i = this.n++ * 60;
    for (const [p, q] of CORNERS) { const lx = (p - ox) * w, ly = (q - oy) * h; A[i++] = x + lx * co - ly * si; A[i++] = y + lx * si + ly * co; A[i++] = s[0] + (s[2] - s[0]) * p; A[i++] = s[1] + (s[3] - s[1]) * q; A[i++] = r * a; A[i++] = g * a; A[i++] = b * a; A[i++] = a; A[i++] = lit; A[i++] = float; }
  }
  flush() { if (!this.n) return; const g = this.gl.g; g.bindVertexArray(this.shape.vao); g.bindBuffer(g.ARRAY_BUFFER, this.shape.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, this.a, 0, this.n * 60); g.drawArrays(g.TRIANGLES, 0, this.n * 6); this.n = 0; }
}
const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]];
