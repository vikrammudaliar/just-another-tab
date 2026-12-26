// What the window looks onto, drawn into a picture of its own: the sky with its sun, moon, stars and clouds, the old
// town (art/town_*.webp, rendered by models/outside.py), the tree by the house, and whatever is falling.
import { program, FULL } from './gl.js';

const FS = `
in vec2 uv; out vec4 o;
uniform sampler2D uTownSky, uTownSun, uTownMask, uLeaf, uBark;
uniform float uT, uAspect, uNight, uCover, uMist, uSnow, uLeaves, uWind, uRain, uFlakes, uDust, uPetals, uLampsOn, uFlash, uStars, uAurora, uWhale, uShed, uPx;
uniform vec3 uTop, uLow, uGlow, uSunCol, uCloudLit, uCloudDim, uMistCol, uTownLight, uTownSunCol, uL1, uL2, uL3, uPetal; uniform vec4 uSunAt, uMoon; uniform vec4 uStreaks[5]; uniform vec4 uBirds[7]; uniform vec3 uBirdCol;
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
vec2 h2(vec2 p){ float n = h1(p); return vec2(n, h1(p + n + 7.7)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
float whale(vec2 p){   // a whale of cloud: how deep inside it a point is
  p.y -= .012 * sin(p.x * 9. - uT * .5); float b = 1. - length(p / vec2(.20, .070)); vec2 q = p - vec2(-.13, .012); float t = .052 * (1. - smoothstep(0., .15, -q.x)) + .008 - abs(q.y - .8 * q.x * q.x * 1.4) ; t = q.x < 0. && q.x > -.14 ? t * 12. : -1.;
  vec2 f = p - vec2(-.285, .052 + .012 * sin(uT * .5)); float k = 1. - length(f / vec2(.058, .017 + .2 * abs(f.x + .02))); vec2 n = p - vec2(.03, -.075); n = mat2(.8, .6, -.6, .8) * n; float fin = 1. - length(n / vec2(.02, .062)); return max(max(b, t), max(k, fin)); }
void main(){
  vec2 p = vec2(uv.x * uAspect, uv.y); float y = clamp((uv.y - .16) / .84, 0., 1.);
  vec3 c = mix(uLow, uTop, pow(y, .72)); vec2 s = vec2(uSunAt.x * uAspect, uSunAt.y); float ds = length(p - s);
  c += uGlow * (exp(-ds * 2.6) * .55 + exp(-ds * 9.) * .6) * uSunAt.w; c += uSunCol * smoothstep(uSunAt.z, uSunAt.z * .93, ds) * uSunAt.w;
  if (uStars > 0.){ for (int k = 0; k < 2; k++){ float g = k == 0 ? 26. : 52.; vec2 i = floor(p * g), f = fract(p * g) - .5, r = h2(i + float(k) * 91.); float m = pow(h1(i + 5.5), 5.); float d = length(f - (r - .5) * .7) / g; c += vec3(.85, .9, 1.) * uStars * (.25 + 1.6 * m) * (.75 + .25 * sin(uT * (1. + 3. * r.x) + r.y * 40.)) * smoothstep(.0011 + .0022 * m, 0., d) * step(.66, r.y); }
    c += vec3(.10, .11, .20) * uStars * smoothstep(.45, .8, fbm(p * vec2(2.2, 2.2) + vec2(p.y * 2., 4.))) * exp(-pow((p.x * .55 + p.y - 1.05) * 3., 2.)) * .8; }
  if (uAurora > 0.){ vec3 a = vec3(0); for (int k = 0; k < 3; k++){ float f = float(k), x = p.x * 1.3 + f * .37, w = .60 + f * .07 + .09 * sin(x * 2.6 + uT * .16 + f * 2.) + .05 * sin(x * 6. - uT * .23 + f); float d = uv.y - w; float ray = .55 + .45 * vn(vec2(x * 24. + sin(uT * .3 + f) * 2., uT * .25 + f)); a += mix(vec3(.10, .95, .50), vec3(.55, .20, .85), smoothstep(.0, .30, d)) * ray * smoothstep(-.07, .05, d + .03 * vn(vec2(x * 30., f))) * exp(-max(d, 0.) * (5. + 2. * f)) * .5; } c += a * uAurora; }
  if (uMoon.w > 0.){ vec2 m = vec2(uMoon.x * uAspect, uMoon.y), d = (p - m) / .043; float r = length(d); c += vec3(.55, .62, .85) * uMoon.w * (.05 + .10 * abs(uMoon.z)) * exp(-r * .42); if (r < 1.06){ vec3 n = vec3(d, sqrt(max(0., 1. - r * r))); float a = 3.14159 * (1. - abs(uMoon.z)); vec3 l = vec3(sin(a) * sign(uMoon.z), 0, cos(a)); float li = smoothstep(-.04, .10, dot(n, l)); float sea = .72 + .38 * smoothstep(.35, .62, fbm(d * 1.7 + 3.)); c = mix(c, c * .6 + vec3(1.05, 1., .88) * li * sea * 1.15 + vec3(.02, .025, .04), smoothstep(1.03, .97, r) * uMoon.w); } }
  for (int k = 0; k < 5; k++) if (uStreaks[k].w > 0.){ vec2 a = vec2(uStreaks[k].x * uAspect, uStreaks[k].y), b = a + vec2(-.13, .05) * uStreaks[k].z; float d = seg(p, a, b), u = clamp(dot(p - b, a - b) / dot(a - b, a - b), 0., 1.); c += vec3(1., .97, .9) * uStreaks[k].w * u * u * smoothstep(.0035, 0., d) * 1.6; }
  // clouds, two depths drifting apart, lit from the sun's side
  if (uCover > 0.) for (int k = 0; k < 2; k++){ float f = float(k); vec2 q = vec2(p.x * (1.25 + f * .7) - uT * (.006 + .005 * f) + f * 7., uv.y * (3.4 + f * 1.2) + f * 2.); float n = fbm(q + .35 * vec2(fbm(q * 1.7 + 2.), 0.)); float th = mix(.66, .30, uCover); float d = smoothstep(th, th + .20, n); vec2 l = normalize(s - p + 1e-4) * .09; float lit = clamp(.55 + (n - fbm(q + l * vec2(1.25, 3.4) + .35 * vec2(fbm(q * 1.7 + 2.), 0.))) * 4.2, 0., 1.); c = mix(c, mix(uCloudDim, uCloudLit, lit) + uGlow * uSunAt.w * exp(-ds * 3.) * .35 * lit, d * (.94 - .25 * f) * smoothstep(.12, .3, uv.y)); }
  if (uWhale > 0.){ vec2 q = (p - vec2(uWhale * (uAspect + 1.1) - .55, .70 + .025 * sin(uT * .35))) / 1.45; float n = fbm(p * 9. - vec2(uT * .03, 0.)), w = whale(q) + (n - .5) * .55; float e = smoothstep(.0, .20, w); c = mix(c, mix(uCloudDim, uCloudLit * 1.08, clamp(.50 + q.y * 7.5 + (n - .5) * .8, 0., 1.)) * vec3(.97, .98, 1.), e * .97); c = mix(c, uCloudDim * .45, smoothstep(.006, .003, length(q - vec2(.135, -.004))) * .85); }
  c = mix(c, uMistCol, uMist * .75 * smoothstep(1.2, .1, uv.y));
  c += vec3(.8, .85, 1.) * uFlash * (.4 + .6 * fbm(p * 3.));
  for (int k = 0; k < 7; k++) if (uBirds[k].z > 0.){ vec2 d = (p - vec2(uBirds[k].x * uAspect, uBirds[k].y)) / uBirds[k].z; if (abs(d.x) < 1.3 && abs(d.y) < 1.){ float f = uBirds[k].w, a = abs(d.x), w = d.y - (f * .42 * a * (1.7 - a) * 1.2 - .02 * a); float b = smoothstep(.10, .04, abs(w) - .055 * (1. - a)) * step(a, 1.); b = max(b, smoothstep(.02, -.02, length(d * vec2(.55, 1.5)) - .14)); c = mix(c, uBirdCol, b * .9); } }
  // far hills, then the town
  float hill = .235 + .045 * fbm(vec2(p.x * 2.2, 3.)) + .03 * sin(p.x * 2.1 + .7), e2 = uPx * 1.5; vec3 far = mix(mix(uTownLight * vec3(.17, .24, .27), uMistCol, .45 + .4 * uMist), uLow, .35); c = mix(c, far + uSnow * uTownLight * .3, smoothstep(hill + e2, hill - e2, uv.y - .02));
  vec2 t = vec2((uv.x - .5) / 1.04 + .5, (uv.y + .175) / .655);
  if (t.y < 1. && t.y > 0.){ vec3 m = texture(uTownMask, t).rgb; if (m.b > .01){ vec3 a = texture(uTownSky, t).rgb, b = texture(uTownSun, t).rgb; float deep = smoothstep(.25, .75, t.y); vec3 w = a * a * uTownLight * 1.25 + b * b * uTownSunCol * 1.6;
    w = mix(w, (uTownLight * .85 + uTownSunCol * .55), uSnow * smoothstep(.35, .62, m.g) * .93); float id = m.r, on = smoothstep(-.03, .03, id - (.80 - .80 * uLampsOn)) * step(.01, uLampsOn); w = mix(w, vec3(1.9, 1.02, .38) * (.45 + .7 * id), on);
    w = mix(w, uMistCol, clamp(deep * (.22 + .3 * uNight) + uMist * (.35 + .6 * deep), 0., 1.)); w += vec3(1., .6, .25) * uLampsOn * .035 * (1. - deep); c = mix(c, w, smoothstep(.35, .65, m.b)); } }
  // the tree, stirring in the wind
  vec2 q = vec2((p.x - .175) / .80 + .5, (uv.y + .20) / 1.0); float sw = q.y * q.y; q.x += (sin(uT * .9 + q.y * 3.) * .006 + sin(uT * 2.3 + q.y * 9. + q.x * 7.) * .0035) * (.6 + uWind * 3.2) * sw + uWind * .012 * sw; q.y += sin(uT * 2.9 + q.x * 21.) * .0018 * (.5 + 2. * uWind);
  if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.){ vec4 b = texture(uBark, q); vec3 bc = vec3(.46, .35, .28) * (b.r * b.r * uTownLight * 1.1 + b.g * b.g * uTownSunCol * 1.4); bc = mix(bc, uTownLight * .9 + uTownSunCol * .3, uSnow * smoothstep(.35, .7, b.g) * .9); c = mix(c, mix(bc, uMistCol, uMist * .3), b.a);
    if (uLeaves > 0.){ vec4 l = texture(uLeaf, q); float keep = smoothstep(1.02 - uLeaves, 1.08 - uLeaves, 1. - l.b * .98); vec3 k = mix(uL1, uL2, smoothstep(.2, .55, l.b)); k = mix(k, uL3, smoothstep(.62, .85, l.b)); vec3 lc = k * (l.r * l.r * uTownLight * 1.35 + l.g * l.g * uTownSunCol * 2.6 + uGlow * uSunAt.w * .10); lc = mix(lc, uTownLight * .95, uSnow * .5 * smoothstep(.45, .8, l.r)); c = mix(c, mix(lc, uMistCol, uMist * .3), l.a * keep); } }
  // petals or leaves on the air, then rain, snow or dust
  if (uPetals > 0.) for (int k = 0; k < 3; k++){ float f = float(k), g = 5. + f * 3.; vec2 v = p * g + vec2(-uT * (.35 + .9 * uWind) * (1. + f * .2) + sin(uT * .7 + p.y * 6. + f) * .25, uT * (.45 + .1 * f)); vec2 i = floor(v), r = h2(i + f * 17.), d = fract(v) - .5 - (r - .5) * .6; float a = uT * (1. + r.x * 2.) + r.y * 6.; d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d; float near = smoothstep(1.5, .1, p.x) * .75 + .25; float m = smoothstep(1., .7, length(d / vec2(.075, .042 * abs(cos(a * 1.3)) + .012))) * step(1. - .42 * uPetals * near - uShed, r.x); c = mix(c, uPetal * (uTownLight * 1.1 + uTownSunCol * .7), m * .95); }
  if (uRain > 0.) for (int k = 0; k < 3; k++){ float f = float(k), g = 24. + f * 16.; vec2 v = vec2((p.x + p.y * (.05 + .12 * uWind)) * g, p.y * (2.2 + f * .8) + uT * (5.5 + f)); float r = h1(vec2(floor(v.x), f)); v.y += r * 9.; vec2 i = floor(v), d = fract(v); float m = step(1. - .5 * uRain, h1(i + f * 3.)) * smoothstep(.5, .0, abs(d.x - .5) * 2.4) * smoothstep(0., .5, d.y) * smoothstep(1., .75, d.y); c += (uMistCol * .5 + .06) * m * (.22 - .05 * f) * min(uRain, 1.4); }
  if (uFlakes > 0.) for (int k = 0; k < 4; k++){ float f = float(k), g = 7. + f * 6.; vec2 v = p * g + vec2(sin(uT * .5 + p.y * (3. + f) + f * 2.) * .35 - uT * uWind * .8, uT * (.75 + f * .12)); vec2 i = floor(v), r = h2(i + f * 31.), d = fract(v) - .5 - (r - .5) * .7; float R = (.10 - f * .008) * (.5 + .6 * r.y); c = mix(c, uTownLight * 1.15 + .10, smoothstep(R, R * .3, length(d)) * step(.45, r.x) * .9); }
  if (uDust > 0.) c = mix(c, uMistCol, uDust * .35 * smoothstep(.35, .75, fbm(vec2(p.x * 2. - uT * .5, p.y * 3. + uT * .04))));
  o = vec4(sqrt(clamp(c, 0., 4.) / 4.), 1);
}`;

export class View {
  constructor(gl) { this.gl = gl; this.P = program(gl, FULL, FS); this.vao = gl.createVertexArray(); }
  /** @param into a target from gl.js @param V every uniform, by name without its u */
  draw(into, V, tex) {
    const gl = this.gl, { p, u } = this.P; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, into.fb); gl.viewport(0, 0, into.w, into.h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    ['town_sky', 'town_sun', 'town_mask', 'leaf', 'bark'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform1i(u[['uTownSky', 'uTownSun', 'uTownMask', 'uLeaf', 'uBark'][i]], i); });
    gl.uniform1f(u.uPx, 1 / into.h);
    for (const [k, v] of Object.entries(V)) { const at = u['u' + k]; if (at === undefined) continue; if (typeof v === 'number') gl.uniform1f(at, v); else if (v.length === 3) gl.uniform3fv(at, v); else gl.uniform4fv(at, v); }
    gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, into.tex); gl.generateMipmap(gl.TEXTURE_2D);
  }
}
