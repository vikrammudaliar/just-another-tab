// The camera over the model: a long lens looking down from the south, WebGL 2, no library.
//
// The town itself does not move, so it is photographed slowly: bake() adds up many exposures, each lit from one more
// point of the sky and one more point of the sun, until the light is as soft as in a studio. What is kept is the light
// (from the sky, from the sun, from the lamps) and the depth, and every frame after that only has to put moving
// things, water and weather over it. That is cheap, and it is why a whole town can live in a new tab.

import { MAT, STRIDE, Shape, clamp } from './shapes.js';

const { sin, cos, max, min, PI, hypot, sqrt } = Math;
const PHI = 46 * PI / 180, DIST = 112;   // how steeply we look down, and from how far
export const EXPOSURES = 64, DYN = 20;
// one broken pixel (not a number) must never reach the glow, which would spread it into a black blot; told by its bits, as a fast compiler drops isnan()
const CLEAN = `
float pw(float x, float p) { return pow(max(x, 1e-6), p); }
bool broken(vec3 c) { return any(equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))); }
vec3 whole(vec3 c) { return broken(c) ? vec3(0.0) : clamp(c, 0.0, 6e4); }
vec3 tap(sampler2D t, vec2 q) { return whole(texture(t, q).rgb); }
`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
${CLEAN}`;
const COMMON = `
uniform float uInk, uSnow, uGlow, uTime, uWet;
uniform vec4 uFog; uniform vec3 uFogCol; uniform vec4 uMap;   // fog: thickness, height, bank, warp; map: the town's corner and size
uniform sampler2D uBounce, uLamps;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
vec2 onMap(vec2 p) { return (p - uMap.xy) / uMap.zw; }
vec3 lampsAt(vec3 p, vec3 n) { vec3 g = texture(uLamps, onMap(p.xz + n.xz * .55)).rgb; return g * g * 3.2 * exp(-max(p.y - .1, 0.) * .85) * (.5 + .5 * max(n.y, length(n.xz) * .9)); }
// white is ink by night; anything with a colour of its own keeps most of it
vec3 paint(vec3 c) { float hi = max(c.r, max(c.g, c.b)), sat = (hi - min(c.r, min(c.g, c.b))) / max(hi, .001); return mix(c, mix(c * vec3(.042, .042, .047), c * .5, smoothstep(.28, .7, sat)), uInk); }
float haze(vec3 p) { float bank = noise(p.xz * .09 + vec2(uTime * .035, uTime * .012)) * .7 + noise(p.xz * .23 - vec2(uTime * .05, 0.)) * .3; float open = mix(.3, 1., smoothstep(.75, 1.25, length(p.xz / vec2(12.9, 9.3)))); return clamp(uFog.x * open * exp(-max(p.y, 0.) * uFog.y) * mix(1., bank * 1.9, uFog.z), 0., .94); }   // thinner over the square, so the time can be read
`;

const BAKE_V = HEAD + `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec3 k;
uniform mat4 uVP; uniform vec2 uJit; out vec3 vP, vN, vC; flat out vec2 vK; void main() { vP = p; vN = n; vC = c; vK = k.xy; gl_Position = uVP * vec4(p, 1.); gl_Position.xy += uJit * gl_Position.w; }`;
const BAKE_F = HEAD + COMMON + `in vec3 vP, vN, vC; flat in vec2 vK;
uniform mat4 uSkyM, uSunM; uniform sampler2DShadow uSky, uSun; uniform vec3 uSkyDir, uSunDir, uZen, uHor, uGround; uniform float uShare, uLit;
layout(location=0) out vec4 A; layout(location=1) out vec4 B; layout(location=2) out vec4 E;
float seen(sampler2DShadow m, mat4 M, vec3 p) { vec3 q = (M * vec4(p, 1.)).xyz * .5 + .5; return texture(m, vec3(q.xy, q.z - .0008)); }
void main() {
  int m = int(vK.x + .5); vec3 n = normalize(vN), c = vC;
  if (uSnow > 0. && m != ${MAT.water} && m != ${MAT.lamp}) { float s = uSnow * smoothstep(.45, .9, n.y) * (m == ${MAT.road} ? .5 : 1.) * (m == ${MAT.paving} && vK.y > .5 ? .35 : 1.); s *= smoothstep(.15, .6, noise(vP.xz * 1.7) + uSnow * .75); c = mix(c, vec3(.88, .91, .95), clamp(s, 0., 1.)); }
  c = paint(c); if (m == ${MAT.window}) c = mix(c, c * .5, uInk);
  vec3 o = vP + n * .035; float up = clamp(vP.y * .5, 0., 1.);
  vec3 sky = mix(uHor, uZen, uSkyDir.y) * 2. * max(dot(n, uSkyDir), 0.) * seen(uSky, uSkyM, o);
  vec3 near = texture(uBounce, onMap(vP.xz + n.xz * .8)).rgb; near *= near; vec3 back = uGround * near * (.62 - .42 * n.y) * mix(1., .55, up);
  A = vec4(whole(c * (sky + back) * uShare), uShare);
  B = vec4(whole(c * max(dot(n, uSunDir), 0.) * seen(uSun, uSunM, o) * uShare), 0.);
  vec3 e = c * lampsAt(vP, n) * uGlow;
  if (m == ${MAT.window}) { float s = vK.y; float on = step(1. - uLit, fract(s * 7.31)); vec3 w = mix(vec3(1., .62, .27), vec3(1., .82, .58), fract(s * 23.7)); if (fract(s * 41.3) > .9) w = vec3(.55, .85, 1.); if (s > .955) { on = 1.; w = vec3(1., .72, .38) * 1.25; } e += w * on * uGlow * (.55 + .7 * fract(s * 13.9)); }
  if (m == ${MAT.lamp}) e += vC * uGlow * 5.;
  if (m == ${MAT.paving} && vK.y > .5) e += vC * uGlow * .4 * vK.y;
  E = vec4(whole(e * uShare), 0.);
}`;
const GEO_F = HEAD + `in vec3 vP, vN, vC; flat in vec2 vK; out vec4 G; void main() { vec3 n = normalize(vN); G = vec4((vK.x + .5) / 16., vK.y, n.x * .5 + .5, n.y * .5 + .5); }`;
const DEPTH_V = HEAD + `layout(location=0) in vec3 p; uniform mat4 uVP; void main() { gl_Position = uVP * vec4(p, 1.); }`;
const DEPTH_F = HEAD + `void main() {}`;

// things that move: one shape, many places
const DYN_IN = `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec3 k; layout(location=4) in vec4 a0; layout(location=5) in vec4 a1; layout(location=6) in vec4 a2; layout(location=7) in vec4 iC; layout(location=8) in vec4 iP;
uniform float uWind, uTimeV;
// iP: the step or phase, how far limbs swing, glow, a shake
vec3 bend(vec3 q, out vec3 N) { N = n; int m = int(k.x + .5);
  if (m == ${MAT.limb}) { float s = k.y > .5 ? 1. : -1., piv = abs(k.z), a = sin(iP.x) * s * iP.y * .75 + (k.z < 0. ? iP.w * 2.6 : 0.); vec2 d = q.xy - vec2(0., piv); q.xy = vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)) + vec2(0., piv); }
  vec3 w = vec3(dot(a0, vec4(q, 1.)), dot(a1, vec4(q, 1.)), dot(a2, vec4(q, 1.))); N = normalize(vec3(dot(a0.xyz, N), dot(a1.xyz, N), dot(a2.xyz, N)));
  if (m == ${MAT.leaf}) { float h = max(q.y - .2, 0.); w.x += h * (uWind * (.6 + .4 * sin(uTimeV * 1.7 + w.x * .35 + w.z * .2)) + .022 * sin(uTimeV * 2.3 + iP.x + q.y * 3.) + iP.w * .3 * sin(uTimeV * 21.)); w.z += h * (.018 * cos(uTimeV * 1.9 + iP.x) + iP.w * .12 * cos(uTimeV * 17.)); }
  return w; }
`;
const DYN_V = HEAD + DYN_IN + `uniform mat4 uVP; out vec3 vP, vN, vC; flat out vec2 vK; flat out vec4 vI; void main() { vec3 N; vP = bend(p, N); vN = N; vK = k.xy; int m = int(k.x + .5); vC = m == ${MAT.tint} || m == ${MAT.leaf} ? c * iC.rgb : c; if (m == ${MAT.skin}) vC = mix(vec3(.72, .42, .27), vec3(.2, .09, .05), iC.a); vI = iP; gl_Position = uVP * vec4(vP, 1.); }`;
const DYN_D = HEAD + DYN_IN + `uniform mat4 uVP; void main() { vec3 N; gl_Position = uVP * vec4(bend(p, N), 1.); }`;
const LIGHT = `uniform mat4 uSunM, uMoveM; uniform sampler2DShadow uSun, uMove; uniform vec3 uSunDir, uSunCol, uSkyCol, uFlash;
float shade(sampler2DShadow s, mat4 M, vec3 p, float r) { vec3 q = (M * vec4(p, 1.)).xyz * .5 + .5; q.z -= .0012; float a = 0.; a += texture(s, vec3(q.xy + vec2(-.6, -.25) * r, q.z)); a += texture(s, vec3(q.xy + vec2(.25, -.6) * r, q.z)); a += texture(s, vec3(q.xy + vec2(.6, .25) * r, q.z)); a += texture(s, vec3(q.xy + vec2(-.25, .6) * r, q.z)); return a * .25; }
uniform float uClouds; float cloudShade(vec2 p) { return 1. - uClouds * smoothstep(.45, .75, noise(p * .055 + vec2(uTime * .05, uTime * .018)) * .75 + noise(p * .15 + uTime * .03) * .25); }
`;
const DYN_F = HEAD + COMMON + LIGHT + `in vec3 vP, vN, vC; flat in vec2 vK; flat in vec4 vI; out vec4 o;
void main() { int m = int(vK.x + .5); vec3 n = normalize(vN), c = vC; if (m == ${MAT.leaf}) c *= .78 + .3 * smoothstep(.1, .9, vP.y) ; if (uSnow > 0.) c = mix(c, vec3(.88, .91, .95), uSnow * smoothstep(.35, .85, n.y) * (m == ${MAT.leaf} ? .85 : m == ${MAT.skin} || m == ${MAT.limb} ? 0. : .5) * step(vP.y, 5.)); c = paint(c); if (m == ${MAT.leaf} || m == ${MAT.skin}) c = mix(c, vC * .3, uInk);
  float s = shade(uSun, uSunM, vP + n * .06, .0009) * shade(uMove, uMoveM, vP + n * .05, .0009); vec3 near = texture(uBounce, onMap(vP.xz + n.xz * .5)).rgb;
  vec3 L = uSkyCol * (.62 + .38 * n.y) * mix(.72, 1., smoothstep(0., .8, vP.y)) + uSkyCol * near * near * .25 + uSunCol * max(dot(n, uSunDir), 0.) * s * cloudShade(vP.xz) + uFlash * (.4 + .6 * n.y);
  vec3 r = c * (L + lampsAt(vP, n) * uGlow * 1.3); if (m == ${MAT.lamp}) r = vC * (.35 + 4. * max(uGlow, vI.z)); r += vC * vI.z * (m == ${MAT.lamp} ? 0. : .8);
  o = vec4(whole(mix(r, uFogCol, haze(vP))), 1.); }`;

// flat things on the ground: a soft shadow under each moving thing, and the two beams of its lamps
const MARK_V = HEAD + `layout(location=0) in vec2 q; layout(location=4) in vec4 a; layout(location=5) in vec4 b; uniform mat4 uVP; out vec2 vQ; flat out vec4 vB; void main() { vQ = q; vB = b; float c = cos(a.w), s = sin(a.w); vec2 d = q * b.xy; gl_Position = uVP * vec4(a.x + c * d.x + s * d.y, a.y, a.z - s * d.x + c * d.y, 1.); gl_Position.z -= .0004 * gl_Position.w; }`;
const MARK_F = HEAD + `in vec2 vQ; flat in vec4 vB; uniform float uBeam; uniform vec3 uBeamCol; out vec4 o; void main() { if (uBeam > 0.) { float x = vQ.x * .5 + .5, w = .1 + x * .26, k = smoothstep(w, w * .15, abs(abs(vQ.y) - .25 - x * .22)) * (1. - x) * smoothstep(0., .08, x); o = vec4(uBeamCol * k * k * uBeam * vB.z, 0.); } else { float k = clamp(1. - dot(vQ, vQ), 0., 1.); o = vec4(0., 0., 0., k * k * (3. - 2. * k) * vB.z); } }`;

// rain, snow, dust and petals: falling for ever in a box over the town
const FALL_V = HEAD + `layout(location=0) in vec2 q; uniform mat4 uVP; uniform vec4 uBox, uFall; uniform float uTime, uKind; uniform vec3 uCols[3]; uniform vec2 uPx; out vec2 vQ; out vec4 vC;
float h(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() { float i = float(gl_InstanceID), a = h(i + .1), b = h(i + 7.7), c = h(i + 3.3), z = h(i + 5.9), H = 13.; float y = H - mod(b * H + uTime * uFall.x * (.75 + .5 * c), H); vec3 p = vec3(uBox.x + mod(a * uBox.z + uTime * uFall.y * (.7 + .6 * z) + (uKind > .5 ? sin(uTime * (.6 + c) + i) * .5 : 0.), uBox.z), y, uBox.y + z * uBox.w); vC = vec4(uCols[int(c * 2.99)], uFall.w);
  vec4 g = uVP * vec4(p, 1.); vQ = q; if (uKind < .5) { vec4 e = uVP * vec4(p + vec3(-uFall.y, uFall.x, 0.) * .03, 1.); vec2 d = normalize((e.xy / e.w - g.xy / g.w) / uPx + 1e-5), t = vec2(-d.y, d.x); g.xy += ((e.xy / e.w - g.xy / g.w) * (q.y * .5 + .5) + t * q.x * uPx * uFall.z) * g.w; }
  else { float s = uFall.z * (.6 + .9 * c), r = uTime * (1. + 2. * a) + i; vec2 d = uKind > 1.5 ? vec2(q.x * cos(r) - q.y * sin(r) * .5, q.x * sin(r) + q.y * cos(r) * .5) : q; g.xy += d * s * uPx * g.w; } vC.a *= smoothstep(0., .5, y) * smoothstep(H, H - 2., y); gl_Position = g; }`;
const FALL_F = HEAD + `in vec2 vQ; in vec4 vC; uniform float uKind; out vec4 o; void main() { float k = uKind < .5 ? 1. - abs(vQ.x) : uKind > 1.5 ? step(dot(vQ, vQ), 1.) : smoothstep(1., .1, dot(vQ, vQ)); o = vec4(vC.rgb * vC.a * k, vC.a * k); }`;

const QUAD_V = HEAD + `out vec2 uv; void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;

/** The plate with this moment laid over it: water, the square's pools, wet streets, paint, passing clouds. */
const SHOW_F = HEAD + COMMON + LIGHT + `in vec2 uv; out vec4 o;
uniform sampler2D uA, uB, uE, uG, uZ, uTimeA, uTimeB; uniform mat4 uVP, uInv; uniform vec3 uEye, uWater, uWhite; uniform vec4 uSign; uniform vec2 uMorph;   // sign: the pools' middle z, half width, half depth, and the picture's margin
uniform vec4 uRings[16]; uniform vec4 uPaint[8]; uniform vec3 uPaintCol[8]; uniform float uRain, uIce, uSheen, uLevel; uniform vec2 uPointer;
vec3 at(vec2 q, float z) { vec4 w = uInv * vec4(vec3(q, z) * 2. - 1., 1.); return w.xyz / w.w; }
uniform sampler2D uPrev;
// what a wet street or still water shows of the town: a short walk along the mirrored ray
vec4 mirror(vec3 p, vec3 v, float rough) { vec3 d = reflect(v, vec3(0., 1., 0.)); d.xz += (vec2(noise(p.xz * 7.), noise(p.zx * 7. + 31.)) - .5) * vec2(rough, rough * 2.); d = normalize(d); float t = .12, k = hash(gl_FragCoord.xy); for (int i = 0; i < 12; i++) { vec3 q = p + d * t * (1. + .3 * k); vec4 g = uVP * vec4(q, 1.); vec3 s = g.xyz / g.w * .5 + .5; if (s.x < 0. || s.x > 1. || s.y > 1.) break; float z = texture(uZ, s.xy).r; vec3 h = at(s.xy, z); if (z < s.z && h.y > .1 && h.y < q.y + t * .9) return vec4(min(tap(uPrev, s.xy), vec3(2.5)), exp(-t * .28)); t *= 1.42; } return vec4(0.); }
float sd(vec2 p) { vec2 q = vec2(p.x / uSign.y, (p.y - uSign.x) / uSign.z) * uSign.w * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 1.; return (mix(texture(uTimeA, q).r, texture(uTimeB, q).r, uMorph.x) - .5) * 2.; }
vec3 lum(vec3 c) { return vec3(dot(c, vec3(.3, .5, .2))); }
float web(vec2 p) { float t = uTime * .55; p = mod(p, 6.28318) - 250.; vec2 i = p; float c = 1.; for (int n = 0; n < 3; n++) { float s = t * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + s) / .006), p.y / (cos(i.y + s) / .006))); } c = 1.17 - pow(c / 3., 1.4); return clamp(pow(abs(c), 8.), 0., 1.5); }
void main() {
  float z = texture(uZ, uv).r; vec4 g = texture(uG, uv); int m = int(g.r * 16.); vec3 p = at(uv, z), v = normalize(p - uEye); gl_FragDepth = z;
  float cs = cloudShade(p.xz), move = shade(uMove, uMoveM, p + vec3(0., .03, 0.), .0008); vec3 A = tap(uA, uv) * uLevel, B = tap(uB, uv) * uLevel, E = tap(uE, uv) * uLevel;
  if (m == ${MAT.window} && uGlow > 0.) { float s = g.g, w = step(.93, fract(s * 91.7)); E *= 1. - w * step(.5, noise(vec2(s * 400., uTime * .07))); E *= 1. + .25 * step(.97, fract(s * 57.1)) * sin(uTime * 9. + s * 60.); }
  vec3 c = A * (1. + uFlash * 2.5) + B * uSunCol * cs * move + E;
  // rings on any water: from your hand, a swimmer, a boat
  vec2 slope = vec2(0.); float foam = 0.; for (int i = 0; i < 16; i++) { vec4 r = uRings[i]; if (r.w <= 0.) continue; vec2 d = p.xz - r.xy; float l = length(d), a = r.z, e = l - a * 1.15, k = exp(-e * e * 26.) * r.w * exp(-a * 1.3); slope += d / max(l, .01) * k * sin(e * 16.); foam += k * k * .5; }
  if (uRain > 0.) { vec2 q = p.xz * 2.2, i = floor(q); for (int j = 0; j < 2; j++) { vec2 f = fract(q) - .5; float h = hash(i + float(j) * 17.); if (h > .22 * uRain) { q = q * 1.3 + 7.; i = floor(q); continue; } float t = fract(uTime * (.8 + h * .5) + h * 9.), l = length(f - (vec2(hash(i + 3.), hash(i + 5.)) - .5) * .4); foam += uRain * .5 * smoothstep(.05, .0, abs(l - t * .42)) * (1. - t); q = q * 1.3 + 7.; i = floor(q); } }
  if (m == ${MAT.water}) {
    float deep = step(.6, g.g); vec2 w = p.xz * 2.2; vec2 n2 = vec2(noise(w + uTime * .4) - noise(w + vec2(.35, 0.) + uTime * .4), noise(w - uTime * .3) - noise(w + vec2(0., .35) - uTime * .3)) * .5 + slope * .8; vec3 n = normalize(vec3(n2.x, 1., n2.y)); float net = web(p.xz * 2.6 + n2 * 2.);
    vec3 lit = (A + B * uSunCol * cs * move); vec3 w0 = lit * (1. + net * mix(.4, .75, deep) * (.3 + .7 * cs)) + uWater * uGlow * mix(.03 + net * .02, .27 * (.72 + net * .9), deep); vec4 r = mirror(p, v, .02 + length(n2) * .3); float fr = .05 + .5 * pw(1. - max(dot(-v, n), 0.), 4.);
    w0 = mix(w0, r.rgb, r.a * (fr + .16 + .3 * uInk * (1. - deep))); w0 += (uSkyCol * .35 + uSunCol * .3 * cs) * fr; vec3 hv = normalize(uSunDir - v); w0 += uSunCol * pow(max(dot(n, hv), 0.), 260.) * mix(2.2, .3, uInk) * cs * move; w0 += (uSkyCol + uSunCol * .5 + uGlow * vec3(.2, .7, .9)) * foam * .5;
    if (uIce > 0. && g.g > .35) { float cut = smoothstep(.02, 0., abs(noise(p.xz * 1.6 + 3.) - .5) * .22) + smoothstep(.02, 0., abs(noise(p.zx * 2.3 + 9.) - .5) * .25); vec3 ice = lum(lit) * vec3(1.9, 2.5, 2.8) * (1. + .25 * cut) + E * .4 + uGlow * vec3(.012, .035, .05); w0 = mix(w0, mix(ice, r.rgb, r.a * .2), uIce * (1. - deep)); }
    c = w0;
  } else if (m == ${MAT.plaza} && g.a > .97) {
    float d = sd(p.xz); vec3 light = (A * (1. + uFlash * 2.5) + B * uSunCol * cs * move) / max(uWhite, vec3(.01));   // what falls on the stone here
    float night = uGlow; vec2 tile = abs(fract(p.xz * .8) - .5); c *= 1. - .035 * smoothstep(.485, .5, max(tile.x, tile.y));
    c += uWater * night * max(exp(-max(d, 0.) * 3.2) * .13 - .0054, 0.);
    float rim = smoothstep(.18, .13, d); c = mix(c, light * mix(vec3(.93), vec3(.1, .13, .16), uInk) + uWater * night * .3, rim); c *= 1. - .22 * smoothstep(.05, .0, abs(d - .17)) * (1. - uInk);
    if (d < .06) {   // down into the water: walls, a tiled floor, light playing over it
      vec2 wob = vec2(noise(p.xz * 3. + uTime * .5), noise(p.zx * 3. - uTime * .4)) - .5 + slope * .9; vec3 rd = normalize(vec3(v.xz * .78 + wob * .06, v.y).xzy); rd = vec3(rd.x, rd.y, rd.z); float dep = .5, hit = dep, wall = 0.; vec2 q = p.xz;
      for (int i = 1; i <= 5; i++) { float y = dep * float(i) / 5.; vec2 t = p.xz + rd.xz / -rd.y * y; if (sd(t) > .02) { hit = y; wall = 1.; break; } q = t; }
      float sun = smoothstep(-.05, .12, -sd(q + uSunDir.xz / max(uSunDir.y, .25) * hit * .75)); vec2 tl = abs(fract(q * 3.2) - .5); float grout = smoothstep(.43, .5, max(tl.x, tl.y)); float net = web(q * 3. + wob * 1.4);
      vec3 body = uWater * mix(1.12, .74, clamp(-sd(q) * 1.1, 0., 1.)) * (1. - .2 * grout); body = mix(body, uWater * 1.5 + .06, wall * (1. - hit / dep * .6)); vec3 sk = light * mix(.62, 1., sun);
      vec3 w0 = body * sk * (.9 + net * .7 * mix(.35, 1., sun)) + body * night * (.36 + net * .5); vec3 n = normalize(vec3(wob.x * .5, 1., wob.y * .5)), hv = normalize(uSunDir - v); w0 += uSunCol * pow(max(dot(n, hv), 0.), 200.) * 1.4 * cs + (light * .5 + night * vec3(.2, .7, .9)) * foam * .45; w0 = mix(w0, light * .95 + night * uWater * .5, uMorph.y * .55 * smoothstep(-.16, .0, d) * step(d, 0.));
      float aa = max(fwidth(p.x), .012); c = mix(w0, c, smoothstep(-aa, aa, d));
    }
  } else if (g.a > .95 && (m == ${MAT.road} || m == ${MAT.paving} || m == ${MAT.plaza})) {
    float puddle = smoothstep(.56, .82, noise(p.xz * .7 + 11.) * .75 + noise(p.xz * 2.1) * .25) , w = uWet * (m == ${MAT.road} ? 1. : .55); c *= 1. - .34 * w; float k = max(w * mix(.3, .8, puddle), uSheen * (m == ${MAT.road} ? .5 : .2)); if (k > .01) { vec4 r = mirror(p, v, mix(.16, .02, puddle * uWet)); c = mix(c, c * .6 + uSkyCol * mix(.32, .05, uInk), w * puddle * .7) + r.rgb * r.a * k * .75 + foam * uWet * uSkyCol * mix(.35, .12, uInk) * (.35 + puddle); }
  }
  // a splash of colour poured over the white where you touched it
  for (int i = 0; i < 8; i++) { vec4 q = uPaint[i]; if (q.w <= 0.) continue; float R = 3.4 * (1. - exp(-q.w * 1.7)), l = length(p - q.xyz) + (noise(p.xz * 1.7 + p.y * 2.) - .5) * 1.1 + (noise(p.xz * 5. + p.y * 6.) - .5) * .3, k = smoothstep(R, R - .12, l) * (1. - smoothstep(6., 9.5, q.w + noise(p.xz * 2. + p.y) * 1.5)); if (m == ${MAT.water}) k *= .0; vec3 white = lum(c); vec3 w1 = mix(white * uPaintCol[i] * 1.5, uPaintCol[i] * (dot(white, vec3(.6)) + .22), uInk); if (m == ${MAT.window}) w1 += E; c = mix(c, w1 * (1. + .5 * smoothstep(.3, 0., abs(l - R)) * exp(-q.w)), k); }
  c = mix(c, uFogCol, haze(p)); o = vec4(whole(c), 1.); }`;

const DOWN_F = HEAD + `in vec2 uv; uniform sampler2D uT; uniform vec2 uPx; uniform float uCut; out vec4 o; void main() { vec3 a = tap(uT, uv + uPx * vec2(-1., -1.)) + tap(uT, uv + uPx * vec2(1., -1.)) + tap(uT, uv + uPx * vec2(-1., 1.)) + tap(uT, uv + uPx); a *= .25; if (uCut > 0.) { a = min(a, vec3(6.)); float l = max(a.r, max(a.g, a.b)); a *= smoothstep(uCut, uCut * 1.8, l); } o = vec4(a, 1.); }`;
const BLUR_F = HEAD + `in vec2 uv; uniform sampler2D uT; uniform vec2 uPx; out vec4 o; void main() { vec3 a = tap(uT, uv) * .2270; a += (tap(uT, uv + uPx * 1.3846) + tap(uT, uv - uPx * 1.3846)) * .3162; a += (tap(uT, uv + uPx * 3.2308) + tap(uT, uv - uPx * 3.2308)) * .0703; o = vec4(a, 1.); }`;
/** The lens: sharp across the square, soft before and behind it, a bloom round the lamps, and the print. */
const LENS_F = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uT, uHalf, uBloom; uniform vec2 uPx; uniform vec4 uTilt; uniform float uBloomK, uTime, uInk, uExp; uniform vec3 uGrade, uVeil;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() { float y = 1. - uv.y, r = y < uTilt.x ? (uTilt.x - y) / uTilt.x : y > uTilt.y ? (y - uTilt.y) / (1. - uTilt.y) : 0.; r = r * r * (3. - 2. * r) * uTilt.z; vec3 c = texture(uT, uv).rgb; c = broken(c) ? tap(uHalf, uv) : whole(c);
  if (r > .35) { vec3 a = vec3(0.); float w = 0., j = h(gl_FragCoord.xy) * 6.283; for (int i = 0; i < 18; i++) { float f = sqrt((float(i) + .5) / 18.), g = float(i) * 2.39996 + j; vec3 s = min(tap(uHalf, uv + vec2(cos(g), sin(g)) * f * r * uPx), vec3(5.)); float k = 1. + dot(s, vec3(.5)); a += s * k; w += k; } c = mix(c, a / w, smoothstep(.35, 1.6, r)); }
  c += tap(uBloom, uv) * uBloomK; c = mix(c, uVeil, .62 * smoothstep(.15, .0, y) ); c *= uGrade * uExp; c = mix(vec3(dot(c, vec3(.25, .6, .15))), c, 1.05); c = whole(c); c = mix(c, .7 + .3 * (1. - exp(-(c - .7) / .3)), step(.7, c)); c = pow(c, vec3(1. / 2.2)); vec2 q = uv - .5; c *= 1. - dot(q, q) * mix(.1, .5, uInk); c += (h(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .014; o = vec4(c, 1.); }`;

/* ---------- a little matrix work ---------- */

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
function invert(m) { const a = Array.from({ length: 4 }, (_, r) => [...[0, 1, 2, 3].map(c => m[c * 4 + r]), ...[0, 1, 2, 3].map(c => +(c === r))]); for (let i = 0; i < 4; i++) { let p = i; for (let r = i; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let c = 0; c < 8; c++) a[i][c] /= d; for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } } const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][c + 4]; return o; }
/** Points of the sky, evenly spread and in an order that is even from the start. */
export const skyDir = (i, n = EXPOSURES) => { let b = 0, k = i; for (let j = 1; j < n; j *= 2) { b = b * 2 + (k & 1); k >>= 1; } const y = (b + 0.5) / n, r = sqrt(1 - y * y), g = i * 2.39996; return [cos(g) * r, y, sin(g) * r]; };

export class Lens {
  static supported() { try { const g = document.createElement('canvas').getContext('webgl2'); const ok = !!g && !!g.getExtension('EXT_color_buffer_float'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return ok; } catch { return false; } }

  constructor(canvas) { this.canvas = canvas; this.kinds = {}; this.w = this.h = 0; this.town = null; this.setup(); }

  setup() {
    const gl = this.gl = this.canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'default' }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('no WebGL 2'); gl.getExtension('OES_texture_float_linear');
    const pair = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); p[t] = q; } gl.linkProgram(p); return p; };
    const src = { bake: [BAKE_V, BAKE_F], geo: [BAKE_V, GEO_F], depth: [DEPTH_V, DEPTH_F], dyn: [DYN_V, DYN_F], dynDepth: [DYN_D, DEPTH_F], mark: [MARK_V, MARK_F], fall: [FALL_V, FALL_F], show: [QUAD_V, SHOW_F], down: [QUAD_V, DOWN_F], blur: [QUAD_V, BLUR_F], lens: [QUAD_V, LENS_F] }, made = Object.entries(src).map(([k, [v, f]]) => [k, pair(v, f)]); this.P = {};
    for (const [k, p] of made) { if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + (gl.getShaderInfoLog(p[gl.VERTEX_SHADER]) || gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER]) || gl.getProgramInfoLog(p))); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = [gl.getUniformLocation(p, a.name), a.type]; } this.P[k] = { p, u }; }
    this.empty = gl.createVertexArray(); this.corner = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.corner); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.quadA = gl.createVertexArray(); gl.bindVertexArray(this.quadA); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.marks = gl.createBuffer(); this.markA = gl.createVertexArray(); gl.bindVertexArray(this.markA); gl.bindBuffer(gl.ARRAY_BUFFER, this.corner); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.marks); for (const i of [4, 5]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 4) * 16); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null); this.skyMap = this.shadow(1024); this.sunMap = this.shadow(2048); this.sunSoft = this.shadow(1536); this.moveMap = this.shadow(2048); this.signs = [this.tex(), this.tex()]; this.maps = [this.tex(), this.tex()]; this.stage = null; this.baked = null; this.fresh = null; this.w = this.h = 0;
    const redo = this.kinds; this.kinds = {}; for (const [k, v] of Object.entries(redo)) this.kind(k, v.data); if (this.town) this.setTown(this.town); if (this.sign) this.sign.forEach((q, i) => q && this.setSign(i, q));
  }
  tex(filter = 'LINEAR') { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [['MIN_FILTER', filter], ['MAG_FILTER', filter], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); return t; }
  target(w, h, fmt = 'RGBA16F', filter) { const gl = this.gl, t = this.tex(filter); gl.texStorage2D(gl.TEXTURE_2D, 1, gl[fmt], w, h); return t; }
  into(...tex) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); tex.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; }
  shadow(n) { const gl = this.gl, t = this.tex('LINEAR'); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); return { t, f, n }; }
  use(name, vals) {
    const gl = this.gl, { p, u } = this.P[name]; gl.useProgram(p); let unit = 0;
    for (const [k, [loc, type]] of Object.entries(u)) { const v = vals[k] ?? this.shared[k]; if (v === undefined) continue;
      if (type === gl.SAMPLER_2D || type === gl.SAMPLER_2D_SHADOW) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); } else if (type === gl.FLOAT) gl.uniform1f(loc, v); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(loc, v); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(loc, v); else if (type === gl.FLOAT_VEC4) gl.uniform4fv(loc, v); else gl.uniformMatrix4fv(loc, false, v); }
  }
  shared = {};

  /** The window's size in real pixels, and where in it the square's middle lies; true if anything changed. */
  view(w, h, unit, cx, cy) {
    const key = [w, h, unit.toFixed(3), cx.toFixed(1), cy.toFixed(1)].join(); if (key === this.viewKey && this.stage) return false; this.viewKey = key; const gl = this.gl;
    const half = h / unit / 2 / DIST, asp = w / h, n = 60, f = 190, eye = this.eye = [0, sin(PHI) * DIST, cos(PHI) * DIST], P = new Float32Array([1 / (half * asp), 0, 0, 0, 0, 1 / half, 0, 0, -(cx / w * 2 - 1), -(1 - cy / h * 2), (n + f) / (n - f), -1, 0, 0, 2 * n * f / (n - f), 0]), s = sin(PHI), c = cos(PHI), V = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, -DIST, 1]);
    this.VP = mul(P, V); this.inv = invert(this.VP); this.unit = unit;
    if (w !== this.w || h !== this.h || !this.stage) {
      if (this.stage) this.dropStage(); this.w = w; this.h = h; const n4 = min(4, gl.getParameter(gl.MAX_SAMPLES)), rb = (fmt) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n4, gl[fmt], w, h); return r; }, ms = gl.createFramebuffer(), col = rb('RGBA16F'), dep = rb('DEPTH_COMPONENT24'); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
      const lv = k => { const t = this.target(max(1, w >> k), max(1, h >> k)); return { t, f: this.into(t), w: max(1, w >> k), h: max(1, h >> k) }; }; this.stage = { ms, col, dep, flat: lv(0), half: lv(1), half2: lv(1), q: lv(2), q2: lv(2), o: lv(3), o2: lv(3), e: lv(4), e2: lv(4) }; this.dropBake(this.baked); if (this.fresh !== this.baked) this.dropBake(this.fresh); this.baked = this.fresh = null;
    }
    return true;
  }
  dropStage() { const gl = this.gl, s = this.stage; gl.deleteFramebuffer(s.ms); gl.deleteRenderbuffer(s.col); gl.deleteRenderbuffer(s.dep); for (const k of ['flat', 'half', 'half2', 'q', 'q2', 'o', 'o2', 'e', 'e2']) { gl.deleteTexture(s[k].t); gl.deleteFramebuffer(s[k].f); } this.stage = null; }
  dropBake(b) { if (!b) return; const gl = this.gl; for (const t of [b.A, b.B, b.E, b.G, b.Z]) gl.deleteTexture(t); gl.deleteFramebuffer(b.sum); gl.deleteFramebuffer(b.geo); gl.deleteRenderbuffer(b.d); }

  /** Where a place in the town shows, in real pixels; and the place on the level y under a pixel. */
  spot(x, y, z) { const m = this.VP, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * this.w, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * this.h]; }
  ray(px, py) { const at = z => { const m = this.inv, x = px / this.w * 2 - 1, y = 1 - py / this.h * 2, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [0, 1, 2].map(i => (m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]) / w); }, a = at(-1), b = at(1), d = b.map((v, i) => v - a[i]), l = hypot(...d); return { o: a, d: d.map(v => v / l) }; }
  ground(px, py, y = 0) { const { o, d } = this.ray(px, py), t = (y - o[1]) / d[1]; return [o[0] + d[0] * t, o[2] + d[2] * t]; }

  /** @param {{verts: Float32Array, box: number[], glows: object[], tints: object[]}} town */
  setTown(town) {
    const gl = this.gl; this.town = town; if (this.still) { gl.deleteBuffer(this.still.b); gl.deleteVertexArray(this.still.a); } const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, town.verts, gl.STATIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, STRIDE * 4, i * 12); } gl.bindVertexArray(null); this.still = { a, b, n: town.verts.length / STRIDE };
    // two soft maps from above: the colours light bounces off, and the light of the lamps and pools
    const [x0, z0, w, d] = town.box, n = 512, draw = (ground, fn, soft, i) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = ground; g.fillRect(0, 0, n, n); g.setTransform(n / w, 0, 0, n / d, -x0 * n / w, -z0 * n / d); g.filter = `blur(${soft}px)`; fn(g); gl.bindTexture(gl.TEXTURE_2D, this.maps[i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); };
    draw('#c8c8cc', g => { for (const t of town.tints) { g.fillStyle = t.c; g.save(); g.translate(t.x, t.z); g.rotate(-0.733); g.fillRect(-t.w / 2, -t.d / 2, t.w, t.d); g.restore(); } }, 7, 0);
    draw('#000', g => { g.filter = 'none'; g.globalCompositeOperation = 'lighter'; for (const q of town.glows) { const s = g.createRadialGradient(q.x, q.z, 0, q.x, q.z, q.r), c = [1, 3, 5].map(i => parseInt(q.c.slice(i, i + 2), 16)), f = k => `rgba(${c},${clamp(k * q.k * 0.62).toFixed(3)})`; s.addColorStop(0, f(1)); s.addColorStop(0.3, f(0.55)); s.addColorStop(0.65, f(0.16)); s.addColorStop(1, f(0)); g.fillStyle = s; g.fillRect(q.x - q.r, q.z - q.r, q.r * 2, q.r * 2); } }, 0, 1);
    this.shared.uMap = [x0, z0, w, d]; this.shared.uBounce = this.maps[0]; this.shared.uLamps = this.maps[1];
  }
  /** One of the two pictures of the time, as distances from the pools' edge. */
  setSign(i, { w, h, data }) { const gl = this.gl; (this.sign ||= [])[i] = { w, h, data }; gl.bindTexture(gl.TEXTURE_2D, this.signs[i]); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }

  /** Something that moves: draw it once, then place it as often as you like. @param {Shape|Float32Array} s */
  kind(name, s) {
    const gl = this.gl, data = s instanceof Shape ? new Float32Array(s.v) : s, a = gl.createVertexArray(), b = gl.createBuffer(), i = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, STRIDE * 4, k * 12); }
    gl.bindBuffer(gl.ARRAY_BUFFER, i); for (let k = 0; k < 5; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, DYN * 4, k * 16); gl.vertexAttribDivisor(4 + k, 1); } gl.bindVertexArray(null); this.kinds[name] = { data, a, b, i, n: data.length / STRIDE, list: [], count: 0 };
  }
  /** Place one. @param {number[]} c its colour and, last, its skin @param {number[]} q phase, swing, glow, shake */
  put(name, x, y, z, a = 0, s = 1, c = WHITE4, q = ZERO4, pitch = 0, roll = 0, sy = s) {
    const k = this.kinds[name], ca = cos(a), sa = sin(a), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);   // forward is +x; pitch lifts the nose, roll leans to the side
    const X = [cp, sp, 0], Yv = [-sp * cr, cp * cr, sr], Zv = [sp * sr, -cp * sr, cr], t = v => [ca * v[0] + sa * v[2], v[1], -sa * v[0] + ca * v[2]], A = t(X), B = t(Yv), D = t(Zv);
    k.list.push(A[0] * s, B[0] * sy, D[0] * s, x, A[1] * s, B[1] * sy, D[1] * s, y, A[2] * s, B[2] * sy, D[2] * s, z, c[0], c[1], c[2], c[3] || 0, q[0], q[1], q[2], q[3]);
  }

  /* ---------- the slow photograph ---------- */

  // a light far off in direction d, seeing all the town
  beam(d) {
    const [x0, z0, w, dp] = this.town.box, t = Math.abs(d[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = v => { const l = hypot(...v); return v.map(q => q / l); }, r = nm(cr(t, d)), u = cr(d, r), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const x of [x0, x0 + w]) for (const y of [-0.5, 8]) for (const z of [z0, z0 + dp]) [r, u, d].forEach((e, i) => { const q = e[0] * x + e[1] * y + e[2] * z; lo[i] = min(lo[i], q); hi[i] = max(hi[i], q); });
    const m = new Float32Array(16); [r, u, d.map(v => -v)].forEach((e, i) => { const a = i === 2 ? -hi[2] : lo[i], b = i === 2 ? -lo[2] : hi[i], k = 2 / (b - a); m[i] = e[0] * k; m[4 + i] = e[1] * k; m[8 + i] = e[2] * k; m[12 + i] = -(a + b) / (b - a); }); m[15] = 1; return m;
  }
  cast(map, M, moving) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, map.f); gl.viewport(0, 0, map.n, map.n); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    if (moving) { this.use('dynDepth', { uVP: M }); for (const k of Object.values(this.kinds)) if (k.count && !k.ghost) { gl.bindVertexArray(k.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, k.n, k.count); } } else { this.use('depth', { uVP: M }); gl.bindVertexArray(this.still.a); gl.drawArrays(gl.TRIANGLES, 0, this.still.n); } gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  /** Begin a new photograph under this light; the old one stays up until the new one is good. */
  begin(light) {
    const gl = this.gl, { w, h } = this; if (this.fresh !== this.baked) this.dropBake(this.fresh); const t = () => this.target(w, h), A = t(), B = t(), E = t(), G = this.target(w, h, 'RGBA8', 'NEAREST'), Z = this.target(w, h, 'DEPTH_COMPONENT24', 'NEAREST'), sum = this.into(A, B, E), d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    const geo = this.into(G); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, Z, 0); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.use('geo', { uVP: this.VP, uJit: [0, 0] }); gl.bindVertexArray(this.still.a); gl.drawArrays(gl.TRIANGLES, 0, this.still.n);
    this.fresh = { A, B, E, G, Z, sum, geo, d, light, i: 0, M: this.beam(light.sun) };
  }
  /** Add n more exposures; true once the photograph is finished. */
  expose(n) {
    const f = this.fresh, gl = this.gl; if (!f) return true; const l = f.light;
    for (; n > 0 && f.i < EXPOSURES; n--, f.i++) {
      const i = f.i, d = skyDir(i), M = this.beam(d), g = i * 2.39996, r = l.soft * sqrt((i % 16 + 0.5) / 16), s = l.sun, len = hypot(s[0], s[2]) || 1, sx = -s[2] / len, sz = s[0] / len, q = [s[0] + sx * cos(g) * r, s[1] + sin(g) * r, s[2] + sz * cos(g) * r], ql = hypot(...q), sd = q.map(v => v / ql), SM = this.beam(sd); this.cast(this.skyMap, M); this.cast(this.sunSoft, SM);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f.sum); gl.viewport(0, 0, this.w, this.h); if (!i) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.clear(gl.DEPTH_BUFFER_BIT);
      this.use('depth', { uVP: this.VP }); const h = (k, b) => { let v = 0, e = 1; while (k > 0) { e /= b; v += e * (k % b); k = Math.floor(k / b); } return v; }, jit = [(h(i + 1, 2) - 0.5) * 2.2 / this.w, (h(i + 1, 3) - 0.5) * 2.2 / this.h]; const J = new Float32Array(this.VP); for (let c = 0; c < 4; c++) { J[c * 4] += jit[0] * J[c * 4 + 3]; J[c * 4 + 1] += jit[1] * J[c * 4 + 3]; }
      this.use('depth', { uVP: J }); gl.colorMask(false, false, false, false); gl.bindVertexArray(this.still.a); gl.drawArrays(gl.TRIANGLES, 0, this.still.n); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthFunc(gl.LEQUAL); gl.depthMask(false);   // depth first, so that only what is seen is added
      this.use('bake', { uVP: J, uJit: [0, 0], uSkyM: M, uSunM: SM, uSky: this.skyMap.t, uSun: this.sunSoft.t, uSkyDir: d, uSunDir: s, uZen: l.zenith, uHor: l.horizon, uGround: l.bounce, uShare: 1 / EXPOSURES, uLit: l.lit, uInk: l.ink, uSnow: l.snow, uGlow: l.glow, uTime: 0 }); gl.drawArrays(gl.TRIANGLES, 0, this.still.n); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND);
    }
    const good = f.i >= (this.baked ? EXPOSURES : 8); if (good && this.fresh === f) { if (this.baked && this.baked !== f) this.dropBake(this.baked); this.baked = f; if (!f.cast) { f.cast = true; this.cast(this.sunMap, f.M); } } if (f.i >= EXPOSURES) { this.fresh = null; return true; } return false;
  }
  /** The photograph so far, brought to full brightness. */
  get level() { return this.baked ? EXPOSURES / this.baked.i : 1; }

  /* ---------- a moment ---------- */

  draw(m) {
    const gl = this.gl, b = this.baked, S = this.stage, l = b.light; for (const k of Object.values(this.kinds)) { k.count = k.list.length / DYN; if (k.count) { gl.bindBuffer(gl.ARRAY_BUFFER, k.i); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(k.list), gl.DYNAMIC_DRAW); } k.list.length = 0; }
    Object.assign(this.shared, { uTime: m.t, uTimeV: m.t, uInk: l.ink, uSnow: l.snow, uGlow: l.glow, uWet: m.wet, uFog: m.fog, uFogCol: m.fogCol, uSunM: b.M, uMoveM: b.M, uSun: this.sunMap.t, uMove: this.moveMap.t, uSunDir: l.sun, uSunCol: m.sunCol, uSkyCol: m.skyCol, uFlash: [m.flash, m.flash, m.flash * 1.15], uClouds: m.clouds, uWind: m.wind, uVP: this.VP });
    this.cast(this.moveMap, b.M, true); gl.bindFramebuffer(gl.FRAMEBUFFER, S.ms); gl.viewport(0, 0, this.w, this.h); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); gl.bindVertexArray(this.empty);
    this.use('show', { uA: b.A, uB: b.B, uE: b.E, uG: b.G, uZ: b.Z, uPrev: S.half.t, uTimeA: this.signs[0], uTimeB: this.signs[1], uInv: this.inv, uEye: this.eye, uWater: m.water, uWhite: m.white, uSign: m.sign, uMorph: m.morph, uRings: m.rings, uPaint: m.paint, uPaintCol: m.paintCol, uRain: m.rain, uIce: m.ice, uSheen: l.ink * 0.9, uLevel: this.level }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
    const mark = (data, beam) => { if (!data.length) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.marks); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.depthMask(false); if (beam) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); this.use('mark', { uBeam: beam, uBeamCol: [1, 0.86, 0.6] }); gl.bindVertexArray(this.markA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / 8); gl.depthMask(true); gl.disable(gl.BLEND); };
    mark(m.shadows, 0); if (m.beam > 0) mark(m.beams, m.beam); this.use('dyn', {}); for (const k of Object.values(this.kinds)) if (k.count) { gl.bindVertexArray(k.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, k.n, k.count); }
    if (m.fall) { const F = m.fall; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.use('fall', { uBox: this.town.box, uFall: F.v, uKind: F.kind, uCols: F.cols, uPx: [2 / this.w, 2 / this.h] }); gl.bindVertexArray(this.quadA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.n); gl.depthMask(true); gl.disable(gl.BLEND); }
    // develop it
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.flat.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.empty); const pass = (p, to, v) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : this.w, to ? to.h : this.h); this.use(p, v); gl.drawArrays(gl.TRIANGLES, 0, 3); }, px = (t, k = 1) => [k / t.w, k / t.h];
    pass('down', S.half, { uT: S.flat.t, uPx: px(S.flat, 0.5), uCut: 0 }); pass('blur', S.half2, { uT: S.half.t, uPx: [1 / S.half.w, 0] }); pass('blur', S.half, { uT: S.half2.t, uPx: [0, 1 / S.half.h] }); pass('down', S.q, { uT: S.half.t, uPx: px(S.half, 0.5), uCut: m.cut }); pass('down', S.o, { uT: S.q.t, uPx: px(S.q, 0.5), uCut: 0 }); pass('down', S.e, { uT: S.o.t, uPx: px(S.o, 0.5), uCut: 0 });
    const spread = (A, B, rs) => { for (const r of rs) { pass('blur', B, { uT: A.t, uPx: [r / A.w, 0] }); pass('blur', A, { uT: B.t, uPx: [0, r / A.h] }); } }, over = (A, B) => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); pass('down', A, { uT: B.t, uPx: px(B, 0.5), uCut: 0 }); gl.disable(gl.BLEND); }; spread(S.e, S.e2, [1, 1.6, 2]); spread(S.o, S.o2, [1, 1.4]); spread(S.q, S.q2, [1, 1.3]); over(S.o, S.e); over(S.q, S.o);
    pass('lens', null, { uT: S.flat.t, uHalf: S.half.t, uBloom: S.q.t, uPx: px(this, 1).map(v => v * this.unit * 0.62), uTilt: m.tilt, uBloomK: m.bloom, uExp: m.exp, uGrade: m.grade, uVeil: m.veil });
  }
  destroy() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
const WHITE4 = [0.8, 0.8, 0.8, 0], ZERO4 = [0, 0, 0, 0];
