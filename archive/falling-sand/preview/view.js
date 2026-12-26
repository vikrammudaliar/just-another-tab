// Lights the dunes. The field of heights is a texture; one pass works out which parts lie in shadow, another draws the
// land from it, every grain of sand lit by where it lies: the colour deepens in the shade rather than greying, wind ribs
// catch a low sun, silk shows a line of light along its edges.

import { FAR, NEAR, HORIZON, EYE, MARGIN } from './dunes.js';

const GRID = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D F; uniform ivec2 G; uniform float asp; uniform vec3 L;
float zAt(float j){ return ${NEAR.toFixed(3)} * pow(${(FAR / NEAR).toFixed(5)}, j / float(G.y - 1)); }
float xAt(float c){ return (c / float(G.x - 1) * ${(1 + 2 * MARGIN).toFixed(3)} - ${(MARGIN + 0.5).toFixed(3)}) * asp; }
vec4 at(ivec2 p){ return texelFetch(F, clamp(p, ivec2(0), G - 1), 0); }
vec3 pos(ivec2 p){ p = clamp(p, ivec2(0), G - 1); float z = zAt(float(p.y)); return vec3(xAt(float(p.x)) * z, at(p).x, z); }
`;
const SHADE_V = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const SHADE_F = GRID + `out vec4 o;
float hAt(vec3 q){
  vec2 p = vec2((q.x / q.z / asp + ${(0.5 + MARGIN).toFixed(3)}) / ${(1 + 2 * MARGIN).toFixed(3)} * float(G.x - 1), log(q.z / ${NEAR.toFixed(3)}) / ${Math.log(FAR / NEAR).toFixed(6)} * float(G.y - 1));
  if (p.x < 0. || p.y < 0. || p.x > float(G.x - 1) || p.y > float(G.y - 1)) return -9.;
  ivec2 i = ivec2(p); vec2 f = fract(p);
  return mix(mix(at(i).x, at(i + ivec2(1, 0)).x, f.x), mix(at(i + ivec2(0, 1)).x, at(i + ivec2(1, 1)).x, f.x), f.y);
}
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); vec3 q = pos(p); float s = .012 * q.z, lit = 1., low = 0.;
  for (int i = 0; i < 34; i++) { vec3 r = q + L * s; float d = r.y - hAt(r); lit = min(lit, .5 + d * 8. / s * .5); s *= 1.13; s += .004; if (lit <= 0.) break; }
  for (int i = 0; i < 8; i++) { float a = float(i) * .7854, w = .1 * q.z; vec3 r = q + vec3(cos(a), 0., sin(a) * .8) * w; low += clamp((max(hAt(r), -.1) - q.y) / w, 0., 1.); }
  o = vec4(smoothstep(0., 1., lit), 1. - low / 8., 0., 1.);
}`;
const LAND_V = GRID + `uniform sampler2D S; out vec3 P, N; out vec4 M; out vec2 T; flat out float K;
void main(){
  ivec2 p = ivec2(gl_VertexID >> 1, gl_InstanceID + (gl_VertexID & 1)); vec4 f = at(p); P = pos(p);
  N = normalize(cross(pos(p + ivec2(0, 1)) - pos(p - ivec2(0, 1)), pos(p + ivec2(1, 0)) - pos(p - ivec2(1, 0))));
  M = vec4(f.yz, fract(f.w), 0.); K = floor(f.w); T = (vec2(p) + .5) / vec2(G);
  float x = P.x / P.z / asp * 2., y = 1. - 2. * (${HORIZON.toFixed(3)} + (${EYE.toFixed(3)} - P.y) / P.z);
  gl_Position = vec4(x, y, (P.z - .5) / 8. * 2. - 1., 1.);
}`;
const LAND_F = GRID + `uniform sampler2D S; in vec3 P, N; in vec4 M; in vec2 T; flat in float K; out vec4 o;
uniform vec3 base[8], dark[8], sun, sky; uniform float t, ripple, rim, grain, haze, flat_, wet, snow, night, flash, dim; uniform vec2 px;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main(){
  float id = M.x, k = floor(id), e = smoothstep(.3, .7, id - k); int a = int(k), b = min(a + 1, 5);
  vec3 lit = mix(base[a], base[b], e), sh = mix(dark[a], dark[b], e); float ov = smoothstep(-.1, .1, M.y - .2 - .6 * hash(floor(gl_FragCoord.xy / px.y))); int m = int(K + .5);
  lit = mix(lit, base[m], ov); sh = mix(sh, dark[m], ov);
  vec3 n = normalize(N); vec2 tx = 1.3 / vec2(G); vec4 s = texture(S, T) * .28 + .18 * (texture(S, T + tx) + texture(S, T - tx) + texture(S, T + tx * vec2(1, -1)) + texture(S, T + tx * vec2(-1, 1)));
  // wind ribs: they run across the slope, wander and fork, and are gone where sand has just fallen
  float far = pow(P.z, 1.55), q = (P.z - P.y * 1.35) * 88. / far, w = P.x / P.z;
  float ph = q * 6.283 + 5. * noise(vec2(w * 5., q * .16)) + 2.6 * noise(vec2(w * 17., q * .45)), fade = 1. - smoothstep(.9, 2.4, fwidth(ph));
  float amp = ripple * fade * (1. - .85 * smoothstep(.05, .7, M.z)) * (.4 + .6 * noise(vec2(w * 2.3 + 7., q * .05))), c = cos(ph) + .35 * cos(2. * ph + .6);
  vec3 r = normalize(n + vec3(.5 * c * (noise(vec2(w * 9., q * .2)) - .2), 0., -c * .55) * amp * .42);
  // light: a bright flank and a shaded one, the edge between them crisp but not hard
  float d = dot(r, L), g = smoothstep(.04, .86, d) * mix(1., s.x, smoothstep(0., .25, dot(n, L)));
  float cloud = smoothstep(.45, .75, noise(vec2(P.x * .8, P.z * .9))) * (flat_ > .1 ? .5 : .28);
  g *= 1. - cloud; g = mix(g, .5 + .3 * g + .12 * n.y, flat_);
  vec3 col = mix(sh, lit, smoothstep(0., .72, g)); col = mix(col, min(lit * 1.12 + .055, vec3(1.)), smoothstep(.68, 1.05, g) * .8);
  col *= mix(.5, 1., smoothstep(.25, .95, s.y));
  float f = pow(1. - clamp(n.z * -1. * .92 + n.y * .3, 0., 1.), 4.);
  col = mix(col, mix(lit, vec3(1.), .62), f * rim * (.25 + .5 * g) * .8);
  col = mix(col, col * vec3(.66, .68, .74), wet); 
  float sn = snow * smoothstep(.5, .86, n.y + .22 * noise(P.xz * vec2(9., 14.)) - .1) * mix(.12, .9, smoothstep(1.15, 1.9, P.z)); col = mix(col, mix(vec3(.62, .69, .82), vec3(.97, .98, 1.), g), sn);
  // grains: a speckle finer than the ribs, and a few that glint
  vec2 gp = floor(gl_FragCoord.xy / px.y); float h = hash(gp), h2 = hash(gp + 91.7);
  col *= 1. + (h - .5) * grain * .13; col += step(.9965, h2) * grain * g * .3 * (.6 + .4 * sin(t * 2. + h * 40.));
  col *= sun; col = mix(col, col * vec3(.8, .92, 1.16), night * (1. - g) * .6);
  float hz = clamp(haze * smoothstep(.9, 6.2, P.z) * 1.15 + (haze > .4 ? .12 : 0.), 0., .94); col = mix(col, sky, hz);
  col = mix(col, col * col * .75, dim * smoothstep(.3, 0., gl_FragCoord.y / px.x));
  col += flash * vec3(.22, .25, .32); o = vec4(col, 1.);
}`;

export class View {
  static supported() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    this.canvas.addEventListener('webglcontextrestored', () => { this.setup(); this.onRestore?.(); });
    this.gl = this.canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    if (!this.gl) throw new Error('no WebGL 2');
    this.setup();
  }
  setup() {
    const g = this.gl, make = (vs, fs) => {
      const p = g.createProgram();
      for (const [k, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const s = g.createShader(k); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); }
      g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p) || g.getAttachedShaders(p).map(s => g.getShaderInfoLog(s)).join());
      const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < n; i++) { const nm = g.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = g.getUniformLocation(p, nm); }
      return { p, u };
    };
    this.shadeP = make(SHADE_V, SHADE_F); this.landP = make(LAND_V, LAND_F);
    this.field = g.createTexture(); this.shade = g.createTexture(); this.fbo = g.createFramebuffer(); this.vao = g.createVertexArray(); this.grid = null;
  }
  size(w, h) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  /** Sends the heights over: all of them, or the rows from j0 to j1. */
  upload(d, j0 = 0, j1 = d.R - 1) {
    const g = this.gl, fresh = this.grid !== d;
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.field);
    if (fresh) {
      const set = (f) => { for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, f); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); };
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, d.C, d.R, 0, g.RGBA, g.FLOAT, d.data); set(g.NEAREST);
      g.bindTexture(g.TEXTURE_2D, this.shade); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, d.C, d.R, 0, g.RGBA, g.UNSIGNED_BYTE, null); set(g.LINEAR);
      g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.shade, 0); g.bindFramebuffer(g.FRAMEBUFFER, null);
      this.grid = d;
    } else g.texSubImage2D(g.TEXTURE_2D, 0, 0, j0, d.C, j1 - j0 + 1, g.RGBA, g.FLOAT, d.data.subarray(j0 * d.C * 4, (j1 + 1) * d.C * 4));
  }
  common({ u }, L) { const g = this.gl, d = this.grid; g.uniform1i(u.F, 0); g.uniform2i(u.G, d.C, d.R); g.uniform1f(u.asp, d.W / d.H); if (u.L) g.uniform3fv(u.L, L); }
  shadows(L) {
    const g = this.gl, d = this.grid;
    g.bindFramebuffer(g.FRAMEBUFFER, this.fbo); g.viewport(0, 0, d.C, d.R); g.disable(g.DEPTH_TEST); g.useProgram(this.shadeP.p); g.bindVertexArray(this.vao);
    g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, null); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.field);
    this.common(this.shadeP, L); g.drawArrays(g.TRIANGLES, 0, 3); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  /** @param {object} v the uniforms: colours as flat arrays, numbers as they are */
  land(L, v) {
    const g = this.gl, d = this.grid, { p, u } = this.landP;
    g.viewport(0, 0, this.canvas.width, this.canvas.height); g.enable(g.DEPTH_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.useProgram(p); g.bindVertexArray(this.vao); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.field); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.shade);
    this.common(this.landP, L); g.uniform1i(u.S, 1);
    for (const [k, x] of Object.entries(v)) if (u[k]) { if (typeof x === 'number') g.uniform1f(u[k], x); else if (x.length === 2) g.uniform2fv(u[k], x); else g.uniform3fv(u[k], x); }
    g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, d.C * 2, d.R - 1);
  }
  destroy() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
