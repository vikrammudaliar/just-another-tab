// The floor and the powder on it (WebGL 2). Three flat pictures come in: the great rangoli (as it was, and as it is being
// laid), the village, and everyone who moves. Each is broken into grains: a grain takes its colour from a little way off
// where it should be, so every edge is loose the way powder falls; grains are lighter and darker, heaped edges throw a
// thread of shade on the floor, and lamplight pools on it all. The floor itself is polished stone.

import { hex } from './pen.js';
import { RINGS } from './mandala.js';

export const LAMPS = 20;
const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D was, now, land, folk, push;
uniform vec2 res; uniform float grain, t, spin, wind, wet, veil, dusty, glint, petals; uniform vec3 wheel, stone, amb, veilCol;
uniform float laid[${RINGS.length - 1}]; uniform vec4 lampAt[${LAMPS}]; uniform vec3 lampCol[${LAMPS}]; uniform int lamps;
out vec4 o;
uvec3 pcg(uvec3 v){ v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 rnd(vec2 p, uint s){ return vec3(pcg(uvec3(ivec3(p, s)))) / 4294967295.; }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rnd(i, 7u).x, rnd(i + vec2(1, 0), 7u).x, f.x), mix(rnd(i + vec2(0, 1), 7u).x, rnd(i + 1., 7u).x, f.x), f.y); }
float fbm(vec2 p){ return vn(p) * .5 + vn(p * 2.1 + 9.) * .3 + vn(p * 4.3 + 31.) * .2; }
vec4 pic(sampler2D s, vec2 p){ return texture(s, p / res); }
// the wheel: which ring this is, and whether its powder is down yet; white lines go first, then the colours
vec4 wheelAt(vec2 p, vec3 h){
  vec2 d = p - wheel.xy; float r = length(d) / wheel.z;
  if (r < ${(RINGS[0] - 0.02).toFixed(3)} || r > ${(RINGS[RINGS.length - 1] + 0.03).toFixed(3)}) return vec4(0);
  int k = 0; ${RINGS.slice(1, -1).map((r, i) => `if (r > ${r.toFixed(4)}) k = ${i + 1};`).join(' ')}
  vec4 b;
  // turning, neighbours in opposite ways: every ring repeats, so a turn is only ever a part of one repeat, taken from whichever side was laid
  if (p.y > res.y * .8) return vec4(0);
  if (spin != 0.) { float n = k == 4 ? petals : float[6](18., 24., 16., 14., 12., 12.)[k], per = 6.283185 / n, a = mod(k % 2 == 0 ? spin : -spin, per), c = cos(a), s = sin(a); vec2 q = wheel.xy + mat2(c, -s, s, c) * d; if (q.y < 2. || q.y > res.y * .79) { a -= per; c = cos(a); s = sin(a); q = wheel.xy + mat2(c, -s, s, c) * d; } p = q; }
  b = pic(now, p); vec3 c = b.rgb / max(b.a, .01); float sat = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)));
  float turn = abs(atan(d.x, d.y)) / 3.14159, need = turn * 1.5 + h.x * .25 + smoothstep(.2, .5, sat) * .55;
  return laid[k] > need ? b : laid[k] > -.5 ? pic(was, p) * step(h.y, clamp(1. - (laid[k] + .5) * 2. , 0., 1.)) : pic(was, p);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), cell = floor(px / grain), at = (cell + .5) * grain;
  vec3 h = rnd(cell, 1u), h2 = rnd(cell, 2u);
  vec2 off = (h.xy - .5) * grain * (1.15 + 7. * pow(h.z, 9.));
  vec4 pu = texture(push, at / res); vec2 drag = (pu.xy - .5) * 2. * res.y * .1;
  // stone: broad clouds in the polish, fine speckle
  float cl = fbm(px / res.y * 3.2), sp = rnd(px, 5u).x;
  vec3 col = stone * (.80 + .42 * cl) * (.955 + .09 * sp); col *= 1. - .3 * smoothstep(.35, 1.05, length((px / res - vec2(.5, .45)) * vec2(1.1, 1.)));
  // spilt grains, here and there
  if (h2.x > .9965) col = mix(col, mix(vec3(.95, .9, .82), vec3(.95, .6, .3), step(.6, h2.y)), .5 * h2.z);
  vec4 w = wheelAt(at + off * 1.15 - drag, h); w *= step(h2.y, 1. - pu.z * .9);
  vec4 l = pic(land, at + off), c = pic(folk, at + off * .55);
  vec2 sh = vec2(-1.6, -1.9) * grain;
  float shade = max(pic(land, at + sh).a, max(pic(folk, at + sh).a, wheelAt(at + sh - drag, vec3(.5)).a * .8));
  float lift = .87 + .26 * h2.z + (h.z > .93 ? .1 : 0.) + .12 * (fbm(px / res.y * 26.) - .5);
  col *= 1. - .42 * shade;
  float edge = h2.x * .9 + .05, on = 0.;
  if (w.a > edge) { col = w.rgb / w.a * lift; on = 1.; }
  if (l.a > edge) { col = l.rgb / l.a * lift; on = 1.; }
  if (c.a > edge) { float k = mix(lift, 1., .35); col = c.rgb / c.a * k; on = 1.; }
  // light: the hour's, and the lamps'
  vec3 lit = amb; vec3 halo = vec3(0);
  for (int i = 0; i < lamps; i++) { vec2 d = (px - lampAt[i].xy) * vec2(1., 1.25); float q = dot(d, d) / (lampAt[i].z * lampAt[i].z), f = lampAt[i].w / (1. + q * 9.) * smoothstep(1., .2, q); lit += lampCol[i] * f; halo += lampCol[i] * f * f; }
  col = col * min(lit, vec3(1.45)) + halo * .07;
  if (wet > 0. && on < .5) { float s = fbm(vec2(px.x / res.y * 9., px.y / res.y * 26. - t * .05)); col = col * .86 + amb * vec3(.32, .4, .5) * smoothstep(.55, .8, s) * .3 * min(wet, 1.) * smoothstep(.78, .86, px.y / res.y); }
  if (glint > 0. && on > .5 && h.z > .985) col += glint * vec3(1., .85, .5) * pow(max(0., sin(t * 2. + h.x * 40.)), 12.);
  if (veil > 0.) { float f = fbm(vec2(px.x / res.y * 1.6 - t * (.02 + dusty * .5), px.y / res.y * 3.2)); float v = veil * smoothstep(.25, .8, f + .1 * (h2.y - .5)) * mix(.35, 1., smoothstep(.2, .42, length((px - vec2(res.x * .5, res.y * .38)) / res.y))); if (dusty > 0. && h2.x > .82) v = min(1., v * 1.7); col = mix(col, veilCol * max(amb, vec3(.35)) * (.8 + .25 * h2.z), v); }
  o = vec4(col, 1.);
}`;

export class Powder {
  constructor(canvas) {
    this.canvas = canvas; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) throw new Error('no WebGL 2'); this.setup();
  }
  setup() {
    const gl = this.gl, p = this.prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.loc = {}; this.at = n => (n in this.loc ? this.loc[n] : (this.loc[n] = gl.getUniformLocation(p, n)));
    this.tex = {}; ['was', 'now', 'land', 'folk', 'push'].forEach((n, i) => { const t = this.tex[n] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.uniform1i(this.at(n), i); });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); this.unit = { was: 0, now: 1, land: 2, folk: 3, push: 4 };
  }
  /** Hand over a picture: a canvas, or bytes w by h. null empties it. */
  set(name, src, w, h) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + this.unit[name]);
    if (!src || w) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w || 1, h || 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, src || new Uint8Array(4)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }
  /** @param {object} s the light, the air, the wheel and the lamps, in canvas pixels */
  draw(s) {
    const gl = this.gl, u = this.at, rgb = c => (Array.isArray(c) ? c : hex(c).map(v => v / 255));
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.uniform2f(u('res'), this.canvas.width, this.canvas.height);
    for (const k of ['grain', 't', 'spin', 'wind', 'wet', 'veil', 'dusty', 'glint', 'petals']) gl.uniform1f(u(k), s[k] || 0);
    for (const k of ['stone', 'amb', 'veilCol']) gl.uniform3fv(u(k), rgb(s[k])); gl.uniform3fv(u('wheel'), s.wheel); gl.uniform1fv(u('laid[0]'), s.laid);
    const n = Math.min(LAMPS, s.lamps.length), a = new Float32Array(LAMPS * 4), c = new Float32Array(LAMPS * 3); for (let i = 0; i < n; i++) { const l = s.lamps[i]; a.set([l.x, l.y, l.r, l.a], i * 4); c.set(l.c || [1, 0.62, 0.24], i * 3); }
    gl.uniform4fv(u('lampAt[0]'), a); gl.uniform3fv(u('lampCol[0]'), c); gl.uniform1i(u('lamps'), n);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  destroy() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
