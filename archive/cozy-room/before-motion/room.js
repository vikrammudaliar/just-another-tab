// The room itself. It was modelled and lit in Blender (models/room.py), one picture for each light: the sky at the window,
// the sun at dawn, day and dusk, the light from the rest of the room, the lamp, the fairy lights and the candle. Light
// adds up, so the room at any hour is those pictures, each in its light's colour and strength, added together, with the
// live view behind the glass, rain on the pane, and curtains and leaves that can stir.
import { program, FULL, CAM } from './gl.js';

export const PLATES = ['sky', 'dawn', 'day', 'dusk', 'fill', 'lamp', 'fairy', 'candle'];
const FS = `
in vec2 uv; out vec4 o;
uniform sampler2D ${PLATES.map((_, i) => 'uP' + i).join(', ')}, uGlass, uView; uniform vec3 uC[8]; uniform vec4 uCut, uWin, uCatAt; uniform vec3 uCatLamp; uniform vec2 uCatR;
uniform float uT, uGain, uSway, uRustle, uRainOn, uFrost, uNight, uSpin, uLampOn, uFoot, uTopShade, uLampOnly, uFlashIn, uViewGain, uFrame; uniform vec3 uBeam, uDisc, uWarm;
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
vec3 dec(vec3 c){ c *= c; return c / max(vec3(.012), 1. - c); }
vec3 tone(vec3 x){ x *= uGain; return pow(clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
// drops on the pane: how the view behind bends. Small ones sit still, now and then one runs and leaves a trail
vec3 drops(vec2 p, float t, float amt){   // returns how far to look aside (window heights), and how much of a drop there is
  vec2 n = vec2(0); float m = 0.;
  for (int k = 0; k < 2; k++){ float G = k == 0 ? 30. : 52.; vec2 g = p * G, i = floor(g), f = fract(g) - .5; float r = h1(i + float(k) * 7.), r2 = h1(i + 3.3), life = fract(r * 9. + t * .03); vec2 d = f - (vec2(r, r2) - .5) * .45; d.y *= .85; float s = (.12 + .16 * r2) * smoothstep(0., .08, life) * smoothstep(1., .7, life) * step(1. - .55 * amt, h1(i + 8.)), l = length(d); if (l < s){ float q = l / s; n = d / G * 5. * (.4 + q * q); m = smoothstep(1., .8, q); } }
  for (int k = 0; k < 2; k++){ float f0 = float(k); vec2 S = vec2(11. + f0 * 5., 2.2 + f0); float col = floor(p.x * S.x), r = h1(vec2(col, f0 + .5)); float gy = p.y * S.y + t * (.06 + .06 * r) + r * 17., row = floor(gy), q = h1(vec2(col, row) + f0 * 9.); if (q > .6 * amt) continue;
    float w = (fract(q * 37.) - .5) * .5 + sin(p.y * 38. + r * 20.) * .05, ti = fract(t * (.10 + .07 * r) + q * 8.), y = 1. - (.08 + .84 * (ti - .09 * sin(ti * 12.566))); vec2 d = vec2((fract(p.x * S.x) - .5 - w) / S.x, (fract(gy) - y) / S.y);
    float R = .0125 - f0 * .003, l = length(d * vec2(1., d.y > 0. ? .62 : 1.)) / R; if (l < 1.){ n = d * 5. * (.4 + l * l); m = smoothstep(1., .82, l); }
    else if (d.y > 0.){ float fade = smoothstep(1., y, fract(gy)), tr = smoothstep(.0055, .0025, abs(d.x)) * fade; n += vec2(d.x * 1.5, 0.) * tr; m = max(m, tr * .8); float by = (fract(d.y * 30.) - .5) / 30.; float bl = length(vec2(d.x + .001 * sin(floor(d.y * 30.) * 4.), by)) / .0045; if (bl < 1.){ n = vec2(d.x, by) * 5.; m = max(m, smoothstep(1., .75, bl) * fade); } } }
  return vec3(n, clamp(m, 0., 1.)); }
void main(){
  vec2 p = uCut.xy + vec2(uv.x, 1. - uv.y) * uCut.zw, q = p;   // the picture's own coordinates, from its top left
  // curtains swing from the rod, the plants' leaves shiver
  float cu = smoothstep(.135, .165, p.x) * smoothstep(.285, .245, p.x) + smoothstep(.715, .755, p.x) * smoothstep(.865, .835, p.x); cu *= smoothstep(.06, .20, p.y) * smoothstep(.655, .60, p.y) * (1. - smoothstep(.33, .36, p.y) * .75);
  q.x += cu * (.0011 * sin(uT * .7 + p.y * 9.) + uSway * .010 * sin(uT * 2.1 - p.y * 8. + p.x * 3.)); 
  float pl = smoothstep(.075, .03, length((p - vec2(.31, .44)) * vec2(1., .62))) + smoothstep(.09, .04, length((p - vec2(.985, .36)) * vec2(1.1, .56))); q.x += pl * (.0006 * sin(uT * 1.1 + p.y * 40.) + uRustle * .0035 * sin(uT * 9. + p.y * 60.)); q.y += pl * uRustle * .002 * sin(uT * 7. + p.x * 80.);
  vec3 c = vec3(0);
  ${PLATES.map((n, i) => `if (dot(uC[${i}], vec3(1)) > .0005) c += dec(texture(uP${i}, q).rgb) * uC[${i}];`).join('\n  ')}
  float wall = 1. - texture(uGlass, q).r;   // 1 where the window is open to the view
  // the record: its label turns, and the light on its grooves shivers
  float dep = (CZ - uDisc.z) * ASP * DIST / ((p.y - HOR) * WID); if (dep > 1. && p.y > HOR){ vec2 w = vec2((p.x - .5) * WID * dep / DIST, CY + dep) - uDisc.xy; float r = length(w); if (r < .136){ float a = atan(w.y, w.x) + uSpin; if (r < .046 && r > .017) c *= mix(1., .55, smoothstep(.25, .35, abs(fract(a / 6.2832 * 3.) - .5)) * smoothstep(.019, .021, r) * smoothstep(.044, .041, r)); else if (r > .05) c *= 1. + .16 * sin(r * 900.) * .5 + .16 * sin(a * 2.) * sin(a * 3. + 1.); } }
  // the cat's shadow on its bed and the desk
  { float d2 = (CZ - uCatAt.z) * ASP * DIST / max(.001, (p.y - HOR) * WID); vec2 w = vec2((p.x - .5) * WID * d2 / DIST, CY + d2) - uCatAt.xy; float a = exp(-dot(w / uCatR, w / uCatR) * uCatAt.w); vec2 k = w - uCatLamp.xy * .14; float b = exp(-dot(k / vec2(.17, .10), k / vec2(.17, .10)) * 1.2); if (p.y > .66 && p.x > .5) c *= 1. - .74 * a - uCatLamp.z * .35 * b * (1. - a); }
  if (wall > .002){
    vec2 v = vec2((p.x - uWin.x) / uWin.z, 1. - (p.y - uWin.y) / uWin.w); float lod = 0.; vec3 add = vec3(0); vec2 g = vec2(v.x * 1.56, v.y);
    if (uRainOn > 0.){ vec3 d = drops(g, uT, uRainOn); v -= d.xy * vec2(1. / 1.56, 1.) * 1.6; lod = mix(1.9 * uRainOn, .3, d.z); add += d.z * (.04 + .5 * smoothstep(.004, .02, d.y)); v = clamp(v, .002, .998); }
    float fr = uFrost * (smoothstep(.34, .0, v.y) * .9 + smoothstep(.16, 0., min(v.x, 1. - v.x)) * .7) * (.55 + .7 * vn(g * 7.)); fr = clamp(fr, 0., 1.); lod = max(lod, fr * 5.5);
    vec3 s = textureLod(uView, v, lod).rgb; s = s * s * 4.; s = mix(s, textureLod(uView, v, 6.).rgb * textureLod(uView, v, 6.).rgb * 4. * .8 + .02, fr * .55);
    s = s * uViewGain + add * s; s += uWarm * (exp(-dot((g - vec2(.10, .36)) * 3.4, (g - vec2(.10, .36)) * 3.4)) * .05 + .012 * smoothstep(.55, .0, v.y));   // the room, faintly, in the glass
    s *= 1. - .25 * smoothstep(.012, 0., min(min(v.x, 1. - v.x), min(v.y, 1. - v.y))); c += s * wall; }
  c += uBeam * smoothstep(.0, .35, p.y) * exp(-pow((p.x - .5 - (p.y - .3) * uBeam.b * 0.) * 2.6, 2.)) * .05;   // light hanging in the air below the window
  c *= 1. + uFlashIn * .5 * vec3(.8, .9, 1.2);
  vec2 e = uv - .5; c *= 1. - .34 * dot(e, e) * 1.3; c *= mix(1., uFoot, smoothstep(.27, .10, uv.y)); c *= mix(1., uTopShade, smoothstep(.82, .92, uv.y));
  c = tone(c); c += (h1(gl_FragCoord.xy + fract(uT)) - .5) / 200.; o = vec4(c, 1);
}`.replaceAll('CZ', CAM.z.toFixed(3)).replaceAll('CY', '(' + CAM.y.toFixed(3) + ')').replaceAll('ASP', CAM.aspect.toFixed(5)).replaceAll('DIST', CAM.dist.toFixed(3)).replaceAll('HOR', CAM.horizon.toFixed(4)).replaceAll('WID', CAM.width.toFixed(3));

// glowing and drifting things laid over the room: bulbs, the flame, motes in the light, steam, and pictures of things
const DOT_VS = `layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; layout(location=2) in vec4 aK; uniform vec4 uCut; uniform float uAspect; out vec4 vC, vK; out vec2 vQ;
void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vQ = q; vC = aC; vK = aK; float s = sin(aK.z), c = cos(aK.z); vec2 d = vec2(q.x * aP.z, q.y * aP.w); d = vec2(d.x * c - d.y * s, d.x * s + d.y * c); vec2 p = (aP.xy + vec2(d.x, d.y * uAspect) - uCut.xy) / uCut.zw; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0, 1); }`;
const DOT_FS = `in vec4 vC, vK; in vec2 vQ; out vec4 o; uniform float uT;
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
void main(){ float r = length(vQ), a; vec3 c = vC.rgb; int k = int(vK.x + .5);
  if (k == 0) a = exp(-r * r * 4.5) * smoothstep(1., .7, r);                      // a glow
  else if (k == 1){ a = smoothstep(1., .55, r); c += .5 * smoothstep(.5, 0., r); }   // a bulb
  else if (k == 2){ vec2 q = vQ; q.x += sin(q.y * 2. + uT * 5.) * .10 * (1. - q.y) ; float y = (q.y + 1.) * .5; /* top is 0 */ float w = .55 * pow(y, .75) * sqrt(max(0., 1. - pow(y, 7.))); a = smoothstep(w, w * .35, abs(q.x)); c = mix(vec3(1., .55, .15), vec3(1., .93, .68), smoothstep(.25, .75, y) * a); c = mix(c, vec3(.25, .35, .9), smoothstep(.86, 1., y) * .6); a *= smoothstep(0., .2, y); }   // a flame
  else if (k == 3){ vec2 q = vQ; float y = (1. - q.y) * .5; vec2 f = vec2(q.x * 1.6 + sin(y * 5. - uT * .8) * .35 * y, y * 2.3 - uT * .42); float n = vn(f * 2. + vn(f * 3.3) * .9 + vK.y); n = smoothstep(.42, .85, n); a = n * exp(-pow(q.x * (3.4 - 2.4 * y), 2.)) * smoothstep(0., .12, y) * smoothstep(1., .35, y); }   // steam
  else if (k == 4){ a = smoothstep(1., .2, r); }                                   // a mote or a puff
  else { vec2 q = vQ; q.y -= .25 * sqrt(abs(q.x)) - .15; float h = dot(q, q); a = smoothstep(.62, .5, h); a = 0.; vec2 z = vQ * 1.15; z.y = -z.y + .15; float g = pow(z.x * z.x + z.y * z.y - .55, 3.) - z.x * z.x * z.y * z.y * z.y; a = smoothstep(.03, -.03, g); }   // a heart
  a *= vC.a; if (a < .003) discard; o = vec4(c * a, a * vK.w); }`;
const PIC_VS = `uniform vec4 uCut, uBox, uCell; out vec2 vT, vQ; uniform float uAspect, uTilt; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vQ = q; vT = uCell.xy + q * uCell.zw; vec2 d = (q - vec2(.5, 1.)) * uBox.zw / vec2(1., uAspect); float s = sin(uTilt), c = cos(uTilt); d = vec2(d.x * c - d.y * s, d.x * s + d.y * c) * vec2(1., uAspect); vec2 p = (uBox.xy + d - uCut.xy) / uCut.zw; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0, 1); }`;
const PIC_FS = `in vec2 vT, vQ; out vec4 o; uniform sampler2D uTex; uniform vec3 uA, uB, uD; uniform vec2 uStep; uniform float uGain, uAlpha, uClipY;
vec3 dec(vec3 c){ c *= c; return c / max(vec3(.012), 1. - c); }
vec3 tone(vec3 x){ x *= uGain; return pow(clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
void main(){ vec4 a = texture(uTex, vT); if (a.a < .004 || vQ.y > uClipY) discard; vec3 b = texture(uTex, vT + vec2(uStep.x, 0)).rgb, d = texture(uTex, vT + vec2(uStep.x * 2., 0)).rgb; float k = a.a * uAlpha; o = vec4(tone(dec(a.rgb) * uA + dec(b) * uB + dec(d) * uD) * k, k); }`;

export class Room {
  constructor(gl) {
    this.gl = gl; this.P = program(gl, FULL, FS); this.D = program(gl, DOT_VS, DOT_FS); this.I = program(gl, PIC_VS, PIC_FS); this.none = gl.createVertexArray();
    this.dots = new Float32Array(12 * 400); this.n = 0; this.vao = gl.createVertexArray(); this.vb = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, this.dots.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  }
  draw(V, colours, tex, view) {
    const gl = this.gl, { p, u } = this.P; gl.useProgram(p); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    PLATES.forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex['room_' + n]); gl.uniform1i(u['uP' + i], i); });
    gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, tex.room_glass); gl.uniform1i(u.uGlass, 8); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, view.tex); gl.uniform1i(u.uView, 9);
    gl.uniform3fv(u.uC, colours);
    for (const [k, v] of Object.entries(V)) { const at = u['u' + k]; if (at === undefined) continue; if (typeof v === 'number') gl.uniform1f(at, v); else if (v.length === 2) gl.uniform2fv(at, v); else if (v.length === 3) gl.uniform3fv(at, v); else gl.uniform4fv(at, v); }
    gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  }
  /** Lay something soft over the picture. at: picture x, y; w, h: half sizes in picture widths; kind: see DOT_FS; solid: 0 adds light, 1 covers */
  dot(x, y, w, h, [r, g, b], a, kind = 0, seed = 0, turn = 0, solid = 0) { if (this.n >= 400) return; this.dots.set([x, y, w, h, r, g, b, a, kind, seed, turn, solid], this.n++ * 12); }
  flush(cut, t) {
    if (!this.n) return; const gl = this.gl, { p, u } = this.D; gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.uniform4fv(u.uCut, cut); gl.uniform1f(u.uAspect, CAM.aspect); gl.uniform1f(u.uT, t);
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.dots, 0, this.n * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); gl.bindVertexArray(null); gl.disable(gl.BLEND); this.n = 0;
  }
  /** A rendered thing (three pictures side by side: lit by the window, by the lamp, by the room). box: foot x, foot y, width, height in the picture; cell: x, y, w, h in the sheet */
  picture(tex, cell, step, box, lit, cut, gain, { alpha = 1, tilt = 0, clip = 2 } = {}) {
    const gl = this.gl, { p, u } = this.I; gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uTex, 0);
    gl.uniform4fv(u.uCell, cell); gl.uniform4fv(u.uBox, box); gl.uniform4fv(u.uCut, cut); gl.uniform2f(u.uStep, step, 0); gl.uniform3fv(u.uA, lit[0]); gl.uniform3fv(u.uB, lit[1]); gl.uniform3fv(u.uD, lit[2]); gl.uniform1f(u.uGain, gain); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uAspect, CAM.aspect); gl.uniform1f(u.uTilt, tilt); gl.uniform1f(u.uClipY, clip);
    gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
}
