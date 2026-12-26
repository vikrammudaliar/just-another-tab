// Paints the picture: WebGL 2, no library. The passes: the sun's or the moon's shadow map; the sky, the village and the
// land, four samples to a pixel, each surface leaving a number in the alpha that says what it is; then what the air carries
// (smoke, beams of light); and the finish, where an ink line is drawn wherever the depth or that number jumps, as in a
// picture-book, with the lamps' glow and the tone. Far land rolls gently over the horizon, so that the lane can be seen
// from above and the fields to their end.

import { cutOut, EACH, SHAPES } from './shapes.js';

const LAMPS = 26, MAP = 2048;
// A number that is no number (a graphics card may make one of a rounding error: the root of a hair less than nothing) must
// never reach the glow, which would spread it into a black patch. So powers take care of what they are given, and
// whatever is still broken is caught by its bits, since a shader's compiler may drop a plain test for it.
const CLEAN = `float pw(float x, float p){ return pow(max(x, 1e-6), p); }
bool broken(vec3 c){ return any(equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))); }
vec3 whole(vec3 c){ return broken(c) ? vec3(0.) : clamp(c, 0., 60.); }
`;
const LIGHT = `${CLEAN}
uniform vec3 uSun, uSunC, uSkyC, uGndC, uEye, uHaze; uniform vec4 uLamp[${LAMPS}], uLampD[${LAMPS}]; uniform vec3 uLampC[${LAMPS}]; uniform int uLamps; uniform float uT, uClouds, uWet, uSnow, uWind, uDusty, uFar; uniform vec4 uVeil; uniform mat4 uSM; uniform highp sampler2DShadow uMap; uniform sampler2D uArt;
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030) ); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .53 + noise(p * 2.03 + 7.1) * .27 + noise(p * 4.1 + 3.7) * .2; }
float shade(vec3 w, vec3 n){
  vec4 s = uSM * vec4(w + n * .05 + uSun * .03, 1.); vec3 c = s.xyz * .5 + .5; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1. || c.z > 1.) return 1.;
  float a = 0., q = .9 / float(${MAP}), r = h1(gl_FragCoord.xy) * 6.28; vec2 e = vec2(cos(r), sin(r)) * q; c.z -= .0009;
  a += texture(uMap, c); a += texture(uMap, vec3(c.xy + e, c.z)); a += texture(uMap, vec3(c.xy - e, c.z)); a += texture(uMap, vec3(c.xy + vec2(-e.y, e.x), c.z)); a += texture(uMap, vec3(c.xy - vec2(-e.y, e.x), c.z)); return a / 5.;
}
vec3 lit(vec3 alb, vec3 n, vec3 w, float gloss, float thin, float sh){
  vec3 v = normalize(uEye - w); float d = dot(n, uSun), l = (smoothstep(-.02, .3, d) * .62 + .38 * max(d, 0.)) * sh; if (thin > 0.) l = mix(l, (.35 + .65 * abs(d)) * sh, thin);
  l *= 1. - smoothstep(.42, .72, fbm(w.xz * .05 + uT * vec2(.02, .008))) * uClouds;
  vec3 o = alb * (uSunC * l + mix(uGndC, uSkyC, n.y * .5 + .5)), hv = normalize(v + uSun); float p = mix(14., 90., gloss);
  o += uSunC * pw(dot(n, hv), p) * gloss * .5 * sh * step(0., d); o += uSkyC * pw(1. - max(dot(n, v), 0.), 3.) * (.04 + gloss * .35);
  for (int i = 0; i < uLamps; i++) { vec3 q = uLamp[i].xyz - w; float r = uLamp[i].w, dd = dot(q, q); if (dd > r * r * 2.6) continue; vec4 D = uLampD[i]; float a = 1. / (1. + dd * 5. / (r * r)); a = max(0., a - .072); a = min(a * a * 1.75, .62); vec3 ql = q / sqrt(dd + 1e-4);
    a *= smoothstep(D.w - .3, D.w + .05, w.y); if (dot(D.xyz, D.xyz) > .5) a *= smoothstep(-.12, .5, dot(-ql, D.xyz)); if (a <= 0.) continue; float dl = dot(n, ql), nl = mix(clamp(dl * .5 + .5, 0., 1.) * .45, 1., smoothstep(-.1, .35, dl)); nl = mix(nl, .75, thin * .6);
    o += uLampC[i] * a * (alb * nl + gloss * .4 * pw(dot(n, normalize(v + ql)), p)); }
  return o;
}
vec3 air(vec3 c, vec3 w){ float d = max(0., length(w - uEye) - 24.); c = mix(c, uHaze, (1. - exp(-d * uFar)) * .92); if (uVeil.a <= 0.) return c; float f = uVeil.a * (.3 + .7 * smoothstep(2., -26., w.z)) * (.66 + .5 * fbm(w.xz * vec2(.1, .16) + vec2(uT * (.08 + uDusty * 1.1), uT * .02))) * mix(1., .6, smoothstep(0., 7., w.y)); return mix(c, uVeil.rgb * (uSkyC * 1.05 + uSunC * .35), clamp(f, 0., .94)); }
float px(float d){ return clamp(.5 - d / max(fwidth(d), 1e-5), 0., 1.); }
`;
const PART_V = `#version 300 es
precision highp float; uniform vec2 uRoll; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 uv; layout(location=3) in vec4 r0; layout(location=4) in vec4 r1; layout(location=5) in vec4 r2; layout(location=6) in vec4 a; layout(location=7) in vec4 b; layout(location=8) in vec4 q;
uniform mat4 uVP; uniform float uTime, uGust; out vec3 vN, vW, vL; out vec2 vU; flat out vec4 vA, vB, vQ; flat out vec3 vS;
void main(){
  vec3 l = p; int k = int(q.x); float s = fract(q.x) * 6.283 * 3.;
  if (k == 1) { float h = 1. - p.y; l.xz *= 1. + q.y * pow(max(h, 0.), 1.4); l.xz += q.zw * h * h; }
  else if (k == 10) { float h = 1. - p.y; l.z += (sin(p.y * 5. + uTime * 4.6 + s + p.x) * .5 + .3) * h * q.y; l.x += sin(uTime * 2.7 + s + p.y * 3.) * h * .12 * q.y; }
  vec4 h = vec4(l, 1.); vec3 w = vec3(dot(r0, h), dot(r1, h), dot(r2, h)); vec3 X = vec3(r0.x, r1.x, r2.x), Y = vec3(r0.y, r1.y, r2.y), Z = vec3(r0.z, r1.z, r2.z); vS = vec3(length(X), length(Y), length(Z));
  float sg = sign(dot(cross(X, Y), Z)); vN = sg * (cross(Y, Z) * n.x + cross(Z, X) * n.y + cross(X, Y) * n.z);
  if (k != 1 && k != 2 && k != 4 && k != 8 && k != 10 && k != 15 && k != 18 && k != 22 && k < 25 && q.z > 0.) { float f = uTime * 1.5 + r0.w * .5 + r2.w * .35; w.xz += vec2(sin(f) + .6 + .35 * sin(f * 2.7 + s) + uGust * sin(uTime * 19. + s), cos(f * .8 + s) * .5) * q.z; w.y += sin(uTime * 3.1 + s * 2.) * q.z * .35; }
  if (k == 26) { float h = p.y; w.x += (sin(h * 7. - uTime * 1.1 + s) * .16 + sin(h * 3.1 - uTime * .7 + s * 2.) * .3) * h * q.y + h * h * q.z; }
  vL = l; vW = w; float dz = max(0., uRoll.y - w.z); vU = uv; vA = a; vB = b; vQ = q; gl_Position = uVP * vec4(w.x, w.y - uRoll.x * dz * dz, w.z, 1.);
}`;
const PART_F = `#version 300 es
precision highp float; precision highp int; in vec3 vN, vW, vL; in vec2 vU; flat in vec4 vA, vB, vQ; flat in vec3 vS; uniform float uSmear, uStatic, uPower; layout(location=0) out vec4 o;
${LIGHT}
float oval(vec2 p, vec2 r){ return (length(p / r) - 1.) * min(r.x, r.y); }
const vec3 CH = vec3(.95, .88, .76), GOLD = vec3(.95, .5, .06), INK = vec3(.02, .009, .012);
void main(){
  float A = vA.a; if (uSmear > 0. && int(vQ.x) != 17) A *= uPower;
  vec3 n = vN / max(length(vN), 1e-9), c = vA.rgb, B = vB.rgb; int k = int(vQ.x); float s = fract(vQ.x), g = vB.a, thin = 0., u = vU.x, v = vU.y; if (!gl_FrontFacing) n = -n;
  float id = .12 + .86 * fract(dot(c, vec3(3.71, 7.13, 13.37)) + float(k) * .137);
  if (k == 1) { // a skirt: pleats, a block print, a border
    float m = u * 22., y = vL.y; int f = int(s * 5.);
    if (f == 0) c = mix(c, B, px(abs(fract(m * .5) - .5) - .22) * .85); else if (f == 1) { vec2 d = vec2(fract(m + step(1., mod(y * 9., 2.)) * .5) - .5, fract(y * 9.) - .5); c = mix(c, CH, px(length(d * vec2(.9, 1.)) - .2)); }
    else if (f == 2) { vec2 d = vec2(fract(m) - .5, fract(y * 8.) - .5); c = mix(c, B, px(abs(d.x) + abs(d.y) - .3)); c = mix(c, CH, px(length(d) - .1)); } else if (f == 3) c = mix(c, B, px(abs(fract(y * 6. + abs(fract(m * .5) - .5) * .9) - .5) - .16)); else { c = mix(c, B, px(abs(fract(m) - .5) - .1) * .8); c = mix(c, B, px(abs(fract(y * 11.) - .5) - .09) * .8); }
    c = mix(c, B, px(y - .2)); c = mix(c, GOLD, px(abs(y - .205) - .018)); c = mix(c, GOLD, px(y - .022)); c = mix(c, CH, px(abs(y - .1 - (abs(fract(m) - .5) - .25) * .13) - .017)); c *= .8 + .2 * cos(u * 6.2832 * 11.) ; }
  else if (k == 2) { // a face
    vec2 a = vec2(atan(vL.x, vL.z), asin(clamp(vL.y, -1., 1.))), e = vec2(abs(a.x), a.y); float ft = vQ.w, bl = s, gz = vQ.y, md = vQ.z; bool man = mod(floor(ft / 2.), 2.) > .5, old = mod(floor(ft / 4.), 2.) > .5, kid = mod(floor(ft / 8.), 2.) > .5;
    if (vL.z > -.1) {
      c = mix(c, vec3(.75, .12, .1), .5 * smoothstep(.24, .05, length((e - vec2(.62, -.3)) * vec2(1., 1.25)))); c *= 1. - .2 * smoothstep(.13, .0, length((a - vec2(0., -.23)) * vec2(1., 1.7)));
      vec2 ep = e - vec2(kid ? .37 : .355, -.02); float op = max(.06, (1. - bl) * (man ? .84 : .94)); vec2 er = vec2(kid ? .205 : .19, (kid ? .245 : .2) * op); float lid = oval(ep, er + vec2(.028, .024)); c = mix(c, INK, px(lid)); c = mix(c, INK, px(max(abs(ep.y - .07 * op - (ep.x - .1) * .55) - .021, abs(ep.x - .19) - .09)) * (man ? 0. : 1.));
      if (op > .3) { c = mix(c, vec3(.93, .9, .86), px(oval(ep, er))); vec2 ip = a - vec2(sign(a.x) * (kid ? .37 : .355) + gz * .07, -.025); c = mix(c, vec3(.11, .036, .014), px(max(oval(ip, er * vec2(.86, .98)), oval(ep, er)))); c = mix(c, INK, px(oval(ip, er * vec2(.45, .52)))); c = mix(c, vec3(1.25), px(oval(ip - vec2(.045, .07 * op), vec2(.05, .058 * op)))); c = mix(c, vec3(.8), px(oval(ip + vec2(.05, .075 * op), vec2(.024)))); }
      c = mix(c, old ? vec3(.8) : INK, px(max(abs(ep.y - .335 + ep.x * ep.x * 2.2) - (man ? .036 : .022), abs(ep.x) - .19)));
      vec2 mp = a - vec2(0., man ? -.55 : -.47); float cu = mp.y - mp.x * mp.x * 1.7 + .02; if (md > .4) { float w = .2; float d = max(oval(mp + vec2(0, .0), vec2(w, .17 * md)), mp.y - .015 - mp.x * mp.x * .5); c = mix(c, vec3(.3, .015, .03), px(d)); c = mix(c, vec3(.95), px(max(d + .02, -(mp.y + .04)))); } else { c = mix(c, man ? vec3(.3, .05, .04) : vec3(.55, .03, .05), px(max(abs(cu) - .034 - .02 * (1. - abs(mp.x) * 5.), abs(mp.x) - .21))); }
      if (man) { float mx = e.x; float d = max(abs(a.y + .365 + mx * mx * .8 - smoothstep(.2, .42, mx) * .17) - .068 * (1. - mx * 2.1), mx - .43); c = mix(c, old ? vec3(.85) : INK, px(d)); }
      if (mod(ft, 2.) > .5) c = mix(c, man ? vec3(.8, .1, .03) : vec3(.75, .01, .04), px(man ? max(abs(a.x) - .028, abs(a.y - .33) - .12) : length(a - vec2(0., .27)) - .05));
    } }
  else if (k == 3) { c *= .78 + .4 * s; c = mix(c, c * .55, smoothstep(.14, 0., 1. - v)); c = mix(c, c * 1.25, smoothstep(.12, 0., v)); c *= .9 + .2 * noise(vW.xz * 9.); }
  else if (k == 4) { // limewash over mud or brick, its foot a darker coat, worn and stained by thirty monsoons
    bool side = abs(vL.x) > .499; vec2 w = vec2((u - .5) * (side ? vS.z : vS.x), vL.y * vS.y) + s * 37.; float y = vL.y * vS.y; c *= .84 + .3 * fbm(w * 1.3) ; c *= .95 + .1 * noise(w * vec2(14., 22.));
    if (abs(vL.y - .5) < .4999) { if (vQ.y > 0.) { float e = y - vQ.y - .03 * noise(w * 3.); c = mix(c, B * (.84 + .3 * fbm(w * 1.7)), px(e)); }
      float st = noise(vec2(w.x * 2.6, y * .35)) * noise(vec2(w.x * 7., y * .2)); c *= 1. - .5 * smoothstep(.3, .75, st) * smoothstep(.25, 1., vL.y); c *= .72 + .28 * smoothstep(0., .55, y + .25 * noise(w * 2.));
      if (vQ.z > 0.) { float p = noise(w * .9 + 5.3) * .62 + fbm(w * 1.5 + 9.) * .42 + .05 * noise(w * 6.), m = px((.79 - vQ.z * .16) - p); vec2 b = vec2(w.x * 4.2, w.y * 9.); b.x += step(1., mod(b.y, 2.)) * .5; vec2 f = abs(fract(b) - .5); vec3 br = mix(vec3(.36, .12, .06), vec3(.22, .065, .035), h1(floor(b))); br = mix(br, vec3(.3, .24, .18), smoothstep(.4, .46, max(f.x, f.y))); c = mix(c, br, m); c *= 1. - .35 * px(abs((.79 - vQ.z * .16) - p) - .006);
        float q = abs(noise(w * 1.9 + 11.) - .5) + .02 * noise(w * 20.); c *= 1. - .4 * px(q - .008) * smoothstep(.45, .62, noise(w * .7)); } }
    else c = mix(c, vec3(dot(c, vec3(.3, .6, .1))) * vec3(.95, .96, 1.), .45) * (.8 + .25 * fbm(vW.xz * 1.1)); }
  else if (k == 5) { vec2 w = vec2(vU.x * 5., vU.y * max(vS.y, .4)); c *= .74 + .4 * noise(w * vec2(3., 2.2) + s * 40.) ; if (vQ.y > 0.) { float t = fract(vU.y * vQ.y); c = mix(c, B, px(abs(t - .5) - .16)); c = mix(c, CH, px(abs(abs(t - .5) - .2) - .035)); } }
  else if (k == 6) { float t = fract(u * 3. + v * 2.4); c = mix(c, B, px(abs(t - .5) - .13)); c *= .72 + .4 * abs(sin((u * 3. + v * 2.4) * 9.42)); }
  else if (k == 7) { c *= .74 + .5 * s; c = mix(c, c * 1.5 + .02, px(abs(u - .5) - .05) * .5); c *= .82 + .3 * v; thin = .75; }
  else if (k == 8) { vec2 w = vec2(u * vQ.y, v * vQ.z); w.x += step(1., mod(w.y, 2.)) * .5; vec2 f = abs(fract(w) - .5), i = floor(w); c *= .72 + .5 * h1(i + s * 50.); c = mix(c, B, smoothstep(.4, .48, max(f.x, f.y))); }
  else if (k == 9) { c *= .9 + .1 * noise(vec2(u * 30., v * 6.)); float y = vL.y; c = mix(c, B, px(abs(y - .5) - .12)); c = mix(c, CH, px(abs(abs(y - .5) - .135) - .016)); c = mix(c, CH, px(abs(y - .5 - (abs(fract(u * 9.) - .5) - .25) * .22) - .017)); c = mix(c, CH, px(length(vec2(fract(u * 14.) - .5, (y - .74) * 6.)) - .2)); }
  else if (k == 10) { float d = min(u, 1. - u); c = mix(c, B, px(min(d - .12, v - .12))); c = mix(c, GOLD, px(abs(min(d, v) - .13) - .018)); vec2 f = fract(vec2(u * 5., v * 7.)) - .5; c = mix(c, CH, px(length(f) - .13) * step(.16, min(d, v)) * vQ.w); thin = .5; }
  else if (k == 11) { float a = v; c = mix(vec3(2.6, .75, .1), vec3(2.6, 1.7, .55), smoothstep(.0, .6, 1. - a)); o = vec4(c * A, .02); return; }
  else if (k == 12) { c *= .66 + .6 * noise(vec2(u * 90., v * 5.)); }
  else if (k == 13) { c *= .7 + .5 * s; c = mix(c, c * 1.4, v * .4); thin = .7; }
  else if (k == 14) { float m = smoothstep(.5, .56, fbm(vL.xy * 2.6 + vL.z * 1.7 + s * 30.)); c = mix(c, B, m); c *= .93 + .07 * vL.y; }
  else if (k == 15) { vec4 t = texture(uArt, vec2(B.x + u * B.z, B.y + (1. - v) * vQ.y)); if (t.a < .35) discard; vec2 w = vL.xy * vS.xy; c = pow(t.rgb / max(t.a, .01), vec3(2.2)) * (.78 + .3 * fbm(w * 3. + s * 20.)); id = vQ.z > 0. ? 0. : .5; g = .1; }
  else if (k == 16) { float r = length(vL.xz), a = atan(vL.x, vL.z); c = mix(c, B, .5 + .5 * sin(r * 16. + sin(a * 9.) * 1.6)); c *= .75 + .35 * vL.y; thin = .3; }
  else if (k == 17) { float r = max(0., 1. - length(vL.xz) * 2.); if (vQ.y > 0.) { vec2 d = smoothstep(vec2(.5), vec2(.5 - vQ.y), abs(vL.xz)); r = d.x * d.y; } r = r * r * (3. - 2. * r); o = vec4(vec3(1. - r * A), 1.); return; }
  else if (k == 18) { // a room seen through its door or window, lit at night
    vec2 q = vec2((u - .5) * vS.x, v * vS.y); float on = A, fl = smoothstep(.30, .29, v) * step(1.2, vS.y); vec3 r = mix(B, B * .62, fl); r *= .66 + .75 * exp(-3. * length(vec2(u - .5, v - .86) * vec2(1., .9))); float sh = px(abs(q.y - vS.y * .62) - .022) * step(abs(u - .62), .27); r = mix(r, vec3(.16, .06, .03), sh); for (int i = 0; i < 3; i++) { vec2 b = vec2(u - .45 - float(i) * .15, v - .62 - .055) * vS.xy; r = mix(r, i == 1 ? vec3(.42, .4, .36) : vec3(.42, .11, .04), px(length(b * vec2(1., .9)) - .055) * step(1.2, vS.y)); }
    c = r * (.2 + .0 * on); o = vec4(air(lit(c, n, vW, 0., 0., .15) + r * on, vW), .3); return; }
  else if (k == 25) { // the television: whatever is on tonight, or the snow when the aerial has moved
    vec2 q = vec2(u, v); float ch = mod(floor(uT / 9.), 3.); vec3 p; float bob = abs(sin(uT * 5.));
    if (ch < .5) { p = mix(vec3(.1, .42, .16), vec3(.35, .62, .85), step(.72, v)); p = mix(p, vec3(.62, .5, .3), step(abs(u - .5), .06 + (.7 - v) * .12) * step(v, .7)); for (int i = 0; i < 3; i++) { vec2 b = q - vec2(.5 + (float(i) - 1.) * .26, .3 + .04 * float(i) + (i == 1 ? .06 * bob : 0.)); p = mix(p, vec3(.95), px(max(abs(b.x) - .035, abs(b.y) - .11))); p = mix(p, vec3(.3, .14, .08), px(length(b - vec2(0., .15)) - .04)); } vec2 ball = q - vec2(.5 + .4 * sin(uT * 2.3), .5 + .2 * abs(cos(uT * 2.3))); p = mix(p, vec3(.8, .05, .03), px(length(ball * vec2(1.3, 1.)) - .025)); }
    else if (ch < 1.5) { p = mix(vec3(.12, .2, .5), vec3(.2, .4, .75), v); vec2 b = q - vec2(.42, .0); p = mix(p, vec3(.6, .1, .2), px(length((b - vec2(0., .1)) * vec2(.8, 1.)) - .24)); p = mix(p, vec3(.5, .26, .14), px(length((b - vec2(0., .47)) * vec2(1.25, 1.)) - .14)); p = mix(p, vec3(.05), px(max(length((b - vec2(0., .5)) * vec2(1.15, 1.)) - .16, .52 - v))); p = mix(p, vec3(.9, .85, .6), px(abs(u - .78) - .12) * px(abs(v - .66) - .13)); p = mix(p, vec3(.8, .1, .1), step(v, .13)); }
    else { p = mix(vec3(.75, .3, .5), vec3(.95, .7, .3), v + .2 * sin(uT + u * 5.)); for (int i = 0; i < 2; i++) { float sx = i == 0 ? -1. : 1.; vec2 b = q - vec2(.5 + sx * (.16 + .05 * sin(uT * 3.)), .1 + .06 * abs(sin(uT * 6. + sx))); p = mix(p, i == 0 ? vec3(.1, .2, .6) : vec3(.85, .1, .15), px(max(abs(b.x) - .1 + b.y * .1, abs(b.y - .2) - .2))); p = mix(p, vec3(.55, .3, .18), px(length(b - vec2(0., .5)) - .08)); } }
    float lum = dot(p, vec3(.3, .6, .1)); p = mix(vec3(lum) * vec3(.85, .97, 1.2), p, .35); float st = max(uStatic, .06); p = mix(p, vec3(h1(floor(q * vec2(90., 60.)) + floor(uT * 24.) * 7.)), st); p *= .85 + .15 * sin(v * 200. + uT * 9.); vec2 e = abs(q - .5) * 2.; p *= 1. - .5 * pow(max(e.x, e.y), 6.); o = vec4(p * A + .02, .4); return; }
  else if (k == 28) { float t = sin(u * vS.x * 44.) ; c *= .72 + .34 * t; c = mix(c, vec3(.3, .1, .04), smoothstep(.5, .72, fbm(vL.xz * vS.xz * 2.3 + s * 40.)) * .75); c *= .85 + .3 * noise(vec2(u * 9., v * 2.)); }
  else if (k == 29) { vec2 w = vW.xz; c *= .82 + .32 * fbm(w * .8 + s * 40.); c = mix(c, c * .6, smoothstep(.55, .75, fbm(w * 1.7 + 9.)) * .6); c *= 1. - .35 * px(abs(noise(w * 1.3 + s * 9.) - .5) - .006) * smoothstep(.4, .6, noise(w * .6 + 3.)); }
  else if (k == 19) { vec2 w = vW.xz * 3.; n = normalize(vec3((noise(w + uT * .7) - .5) * .5, 1., (noise(w.yx - uT * .6) - .5) * .5)); c = mix(c, B, noise(w * .6 + uT * .3)); g = .9; }
  else if (k == 20) { vec2 f = vL.xz * vS.xz * 15.; float a = f.x + f.y, b = f.x - f.y; vec2 q = abs(fract(vec2(a, b) * .5) - .5); float t = px(min(q.x, q.y) - .16); if (vQ.y > 0. && t < .3 && abs(vL.x) < .46 && abs(vL.z) < .46) c *= .28; else c *= .8 + .35 * mod(floor(a * .5) + floor(b * .5), 2.); }   // the string of a charpai
  else if (k == 21) { vec2 f = vec2(u, v), e = min(f, 1. - f); float d = min(e.x, e.y); c = mix(c, B, px(abs(d - .11) - .05)); c = mix(c, CH, px(abs(d - .19) - .014)); vec2 t = fract(f * 4.) - .5; c = mix(c, B, px(abs(t.x) + abs(t.y) - .3) * step(.21, d)); }
  else if (k == 22) c = mix(c, B, px(abs(fract(v * vQ.y + u * vQ.z) - .5) - .25));
  else if (k == 23) { c *= .8 + .7 * noise(vec2(u * 60., v * 3.)); if (vQ.y > 0. && v < .75) c = mix(c, vec3(.6, .01, .02), px(abs(vL.x) - .035) * step(0., vL.z)); }
  else if (k == 24) { c *= .82 + .36 * h1(floor(vW.xz * 90.) + floor(vW.y * 90.)); g = 0.; }
  if (uSnow > 0. && uSmear > 0. && k != 24) { float m = smoothstep(.38, .7, n.y + (noise(vW.xz * 3.) - .5) * .5) * uSnow; c = mix(c, vec3(.62, .7, .84), m); g *= 1. - m; }
  g = clamp(g + uWet * .3 * max(n.y, 0.), 0., 1.); if (k == 7 || k == 13) id = .06; if (A > 1. || k == 30) id = .02; vec3 r = lit(c, n, vW, g, thin, shade(vW, n)) + c * A; o = vec4(whole(air(r, vW)), id);
}`;
const GROUND_V = `#version 300 es
precision highp float; uniform mat4 uVP; uniform vec2 uRoll; out vec3 vW; void main(){ int r = gl_VertexID / 6, k = gl_VertexID % 6; float j = float(r + (k == 1 || k == 2 || k == 5 ? 1 : 0)) / 70., i = k == 0 || k == 1 || k == 4 ? -1. : 1.; float z = 16. - 30. * j - 96. * j * j; vW = vec3(i * (34. + 120. * j), 0., z); float d = max(0., uRoll.y - z); gl_Position = uVP * vec4(vW.x, -uRoll.x * d * d, z, 1.); }`;
const GROUND_F = `#version 300 es
precision highp float; in vec3 vW; layout(location=0) out vec4 o; uniform vec4 uYardA, uYardB; uniform float uRainy, uWater, uChalk, uCrop; uniform vec3 uFloor, uDirt, uGrass, uGrass2, uCrop1, uCrop2, uCrop3, uPool; uniform vec4 uMoon;
${LIGHT}
float way(float z){ float q = max(0., -z - 8.); return .45 * sin(z * .3) + .0085 * q * q; }
float inn(vec2 w, vec4 r){ vec2 c = (r.xy + r.zw) * .5, h = (r.zw - r.xy) * .5, d = abs(w - c) - h; return max(d.x, d.y); }
void main(){
  vec2 w = vW.xz; float fw = max(length(dFdx(w)), length(dFdy(w))), dist = length(uEye - vW); vec3 n = vec3(0., 1., 0.), c; float g = .02, id = 0., water = 0.;
  float nz = fbm(w * .55), fine = noise(w * 21.) * (1. - smoothstep(.02, .08, fw)) + .5 * smoothstep(.02, .08, fw), rag = (fbm(w * 1.9 + 3.) - .5) * 1.1 + (noise(w * 9.) - .5) * .22;
  // grass, in dabs of two greens
  float dab = noise(w * vec2(5., 2.1) + 3.) * .6 + noise(w * vec2(13., 5.) + 9.) * .4, dab2 = noise(w * vec2(23., 7.)) * .5 + noise(w * vec2(47., 13.) + 4.) * .5; dab2 = smoothstep(.2, .8, dab2); vec3 gr = mix(uGrass, uGrass2, smoothstep(.35, .7, nz * .6 + dab * .4)) * (.62 + .5 * dab2 + .1 * fine); { vec2 q = w * vec2(5.5, 3.6); q.x += step(1., mod(q.y, 2.)) * .5; vec2 i = floor(q), f = fract(q) - .5 - (h2(i) - .5) * .5; float t = abs(abs(f.x) - (.5 - f.y) * .16) - .028 * (.5 - f.y); gr *= 1. - .38 * px(max(t, abs(f.y) - .2)) * step(.45, h1(i + 9.)) * (1. - smoothstep(.02, .06, fw)); }
  c = gr;
  // the fields: plots with banks of grass between them, each its own crop, its rows seen from far off
  float fz = smoothstep(-8.6, -9.4, w.y + rag * .3); if (fz > 0.) { float A = .16; vec2 f = mat2(cos(A), sin(A), -sin(A), cos(A)) * w; vec2 sz = vec2(15., 8.5), q = f / sz; q.x += h1(vec2(floor(q.y), 7.)) * .9; vec2 i = floor(q), e = abs(fract(q) - .5); float b = min((.5 - e.x) * sz.x, (.5 - e.y) * sz.y), h = h1(i + 4.7), hh = h1(i + 31.), dir = step(.5, hh);
    vec3 k = h < .3 ? uCrop1 : h < .58 ? uCrop2 : h < .82 ? uCrop3 : uDirt * .82; float r = (dir > .5 ? f.x + f.y * .35 : f.y) * (h < .82 ? 2.1 : 1.5), rf = fwidth(r); float row = mix(abs(fract(r + .06 * noise(f * 3.)) - .5) * 2., .5, smoothstep(.25, .8, rf)); float tuft = noise(f * vec2(7., 3.)) * .6 + noise(f * vec2(16., 6.)) * .4;
    k *= .66 + .42 * row + .34 * (tuft - .4) + .22 * (nz - .5); k = mix(k, k * vec3(1.18, 1.1, .75), smoothstep(.45, .75, fbm(f * .16)) * .5); float bank = px(b - .28 - .18 * noise(w * 3.)); float wetp = uWater * step(h, .5) * step(.3, hh); if (wetp > 0.) { float gap = smoothstep(.4, .15, row) * (1. - bank); water = gap * wetp * .75; }
    k *= 1. - .3 * smoothstep(.9, .3, b); k = mix(k, gr * mix(1.15, .9, nz), bank); c = mix(c, k, fz); }
  // the lane, and the path it becomes
  float lane = abs(w.x - way(w.y)) - mix(.75, 2.35, smoothstep(-13., -6.5, w.y)) + rag * .62; float sq = min(lane, inn(w, vec4(-4.2, .8, 5.2, 4.)) + rag * .5); vec3 ea = uDirt * (.76 + .36 * fbm(w * 1.4 + 5.)) * (.92 + .16 * fine); float rut = min(abs(w.x - way(w.y) - .72), abs(w.x - way(w.y) + .78)) + .09 * noise(w * 2.); ea *= 1. - .2 * smoothstep(.22, .08, rut) * smoothstep(5., 0., abs(w.y) - 7.); ea *= 1. - .22 * smoothstep(.45, .8, fbm(w * 1.7 + 2.));
  float ln = px(sq); c *= 1. - .3 * smoothstep(.35, .0, abs(sq)); c = mix(c, ea, ln);
  // the yards, smoothed by hand with clay, the strokes of the palm still in it
  for (int k = 0; k < 2; k++) { float d = inn(w, k == 0 ? uYardA : uYardB) + rag * .16; float m = px(d); if (m > 0.) { vec2 q = w * 1.25; q.x += step(1., mod(q.y, 2.)) * .5; vec2 f = fract(q) - vec2(.5, .1); float arc = sin(length(f) * 46.); vec3 y = uFloor * (.82 + .3 * fbm(w * .9 + 2.)) * (1. + .06 * arc * (1. - smoothstep(.02, .05, fw))) * (.95 + .08 * fine); c = mix(c, y, m); } }
  // chalk on the ground, for hopscotch
  if (uChalk > 0.) { vec2 q = (w - vec2(-1.1, 6.9)) * mat2(.96, .28, -.28, .96); q = vec2(q.x / 1.15 + .5, q.y / 2.9 + .5); if (min(q.x, q.y) > 0. && max(q.x, q.y) < 1.) c = mix(c, vec3(.85, .8, .7), textureLod(uArt, vec2(.625 + q.x * .125, .375 + q.y * .3125), 1.).a * uChalk); }
  // the canal, on its slant across the fields, and the drain down the lane when it pours
  vec2 cn = vec2(.2151, .9766); float cd = abs(dot(w - vec2(0., -21.), cn)) + (noise(w * .7) - .5) * .5, br = step(abs(w.x - way(w.y)), 1.5); c = mix(c, uDirt * .6 * (.8 + .4 * dab), px(cd - 1.95) * (1. - br)); float cw = px(cd - 1.45) * (1. - br); if (cw > 0.) { water = max(water, cw); id = .3 * step(.5, cw); }
  if (br > 0. && cd < 2.3) c = mix(c, vec3(.3, .27, .24) * (.8 + .4 * fine), px(abs(abs(w.x - way(w.y)) - 1.32) - .16));
  // the railway's bank, and the highway beyond
  float rl = abs(w.y + 55. + w.x * .05); c = mix(c, vec3(.2, .17, .15) * (.7 + .6 * noise(w * 5.)), px(rl - 1.3)); c = mix(c, vec3(.09), px(abs(rl - .55) - .09)); float rd = abs(w.y + 66. - w.x * .06); c = mix(c, vec3(.11, .11, .12), px(rd - 1.9)); c = mix(c, vec3(.6), px(rd - .12) * step(.5, fract(w.x * .22)));
  if (uSnow > 0.) { float m = smoothstep(.34, .52, fbm(w * .8 + 3.) + .16 - ln * .28 * smoothstep(1.2, .2, abs(rut)) - (inn(w, uYardA) < 0. || inn(w, uYardB) < 0. ? .3 : 0.)) * uSnow * (1. - water); c = mix(c, vec3(.37, .46, .62) * (.88 + .2 * nz), m); }
  float pud = 0.; if (uWet > 0.) { pud = smoothstep(.56, .6, fbm(w * vec2(.62, .4) + 21.) + ln * .1 - .04) * min(uWet, 1.) * step(-9., w.y); c *= 1. - .3 * min(uWet, 1.); g = .5; }
  if (uRainy > 0. && dist < 34.) for (int i = 0; i < 2; i++) { vec2 q = w * (1.5 + float(i) * .5) + float(i) * 7.3, id2 = floor(q); float ph = fract(uT * .95 + h1(id2 + 3.)); vec2 o2 = (h2(id2 + floor(uT * .95 + h1(id2 + 3.))) - .5) * .5, f = fract(q) - .5 - o2; float d = length(f), wv = smoothstep(.05, .0, abs(d - ph * .42)) * (1. - ph) * step(d, .5); n.xz += f / max(d, .01) * wv * .7 * uRainy * max(pud, .35); }
  water = max(water, pud); float rr = noise(vec2(w.x * .9 + uT * .35, w.y * 3.4 - uT * .2)) - .5, r2 = noise(vec2(w.x * 2.3 - uT * .5, w.y * 8. + uT * .3)) - .5; vec3 wn = normalize(n + vec3((rr + r2) * .05, 0., (rr + r2) * .26 * (1. - pud * .85)));
  vec3 l = lit(c, n, vW, g * .4, 0., shade(vW, n));
  if (water > 0.) { vec3 v = normalize(uEye - vW), r = reflect(-v, wn); float fr = .16 + .84 * pw(1. - max(dot(v, wn), 0.), 3.); vec3 sk = mix(uHaze * 1.05, uPool, clamp(r.y * 1.5, 0., 1.)); vec3 wa = mix(uPool * .32, sk, clamp(fr + .25, 0., 1.)); float gl = pow(max(dot(r, normalize(uSun * vec3(1., .55, 1.))), 0.), 60.); wa += uSunC * gl * 1.6; float str = step(.8, noise(vec2(w.x * 1.3 + uT * .3, w.y * 11.))); wa += (uSkyC + uSunC * .2) * str * .22 * (1. - pud);
    for (int i = 0; i < uLamps; i++) { vec3 q = uLamp[i].xyz - vW; vec2 to = normalize(uEye.xz - uLamp[i].xz), dv = -q.xz; float al = dot(dv, to), sd = abs(dot(dv, vec2(-to.y, to.x)) + (rr + r2) * .5); if (al > -.5 && al < 9.) wa += uLampC[i] * .11 * smoothstep(.35, 0., sd) * exp(-al * .42); }
    l = mix(l, wa, water * .92); }
  o = vec4(whole(air(l, vW)), id);
}`;
const SKY_V = `#version 300 es
out vec2 u; void main(){ u = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(u * 2. - 1., 1., 1.); }`;
const SKY_F = `#version 300 es
precision highp float; in vec2 u; layout(location=0) out vec4 o; uniform float uHor, uAsp, uStars, uCover, uRainb, uShade; uniform vec3 uTop, uMid, uLow, uCloudA, uCloudB, uHill1, uHill2, uDisc; uniform vec4 uMoon, uSunP, uMeteor;
${LIGHT}
float ridge(float x, float s, float a){ return (fbm(vec2(x * s, a)) - .3) + .16 * noise(vec2(x * s * 6., a + 4.)); }
void main(){
  vec2 p = vec2((u.x - .5) * uAsp, u.y); float y = max(0., (u.y - uHor) / (1. - uHor)); vec3 c = mix(uLow, uMid, smoothstep(0., .42, y)); c = mix(c, uTop, smoothstep(.32, 1., y));
  // stars, each twinkling in its own time, and the river of them
  if (uStars > 0.) { float bd = (p.x * .55 + (u.y - uHor) * 1.25 - .12) * 4.2, band = exp(-bd * bd); c += vec3(.05, .07, .13) * band * (.35 + fbm(p * vec2(9., 7.))) * uStars * y; for (int k = 0; k < 3; k++) { float s = k == 0 ? 17. : k == 1 ? 38. : 78.; vec2 q = p * s, i = floor(q), h = h2(i + float(k) * 19.); if (h1(i + 5. + float(k)) > (k == 2 ? .62 - band * .3 : .72)) { vec2 f = fract(q) - .2 - h * .6; float d = length(f), tw = .6 + .4 * sin(uT * (1.2 + h.x * 2.6) + h.y * 40.), r = k == 0 ? .055 : .09; float st = smoothstep(r, r * .25, d) * (k == 0 ? 1.5 : k == 1 ? .85 : .5); if (k == 0) st += max(0., .035 / (abs(f.x) * 22. + .5) / (abs(f.y) * 22. + .5) - .012) * 6. * h.x; c += mix(vec3(.75, .86, 1.2), vec3(1.2, 1., .78), h.y) * st * tw * uStars * smoothstep(.0, .3, y); } } }
  if (uMeteor.w > 0.) { vec2 a = uMeteor.xy, d = normalize(vec2(-.9, -.34)), q = p - a; float t = dot(q, -d), s = abs(dot(q, vec2(-d.y, d.x))); if (t > 0. && t < .24) c += vec3(1.3, 1.35, 1.5) * smoothstep(.0028 * (1. - t / .24) + .0006, 0., s) * (1. - t / .24) * uMeteor.w * 1.6; }
  // the moon with its seas, or the sun
  if (uMoon.z > 0.) { vec2 q = (p - uMoon.xy) / uMoon.z; float d = length(q); c += uDisc * (.3 * exp(-d * 1.15) + .1 * exp(-d * .4)) * (.3 + .7 * abs(uMoon.w)); if (d < 1.) { float zc = sqrt(1. - d * d), a = acos(clamp(1. - 2. * abs(uMoon.w), -1., 1.)); vec3 sd = vec3(sin(a) * sign(uMoon.w), 0., -cos(a)); float li = smoothstep(-.06, .1, dot(vec3(q, zc), sd)); float sea = smoothstep(.45, .62, fbm(q * 1.7 + 4.)) * .3 + .1 * noise(q * 7.); vec3 m = uDisc * (1.12 - sea); c = mix(c, mix(c * 1.1 + .015, m * 1.25, li), smoothstep(1., .97, d)); } }
  if (uSunP.z > 0.) { float d = length(p - uSunP.xy) / uSunP.z; c += uDisc * (.55 * exp(-d * .8) + .22 * exp(-d * .24)) * uSunP.w; c = mix(c, uDisc * 1.7, smoothstep(1.03, .97, d) * uSunP.w); }
  // clouds, painted in three tones with a crisp edge toward the light
  if (uCover > 0.) { float th = mix(.64, .3, uCover), hy = u.y - uHor; for (int k = 0; k < 2; k++) { vec2 q = k == 0 ? vec2(p.x * 1.5 + uT * .005, hy * 5.) : vec2(p.x * 3. - 4. + uT * .003, hy * 12. + 3.); if (k == 1 && uCover > .9) break; q += (vec2(noise(q * 2.3), noise(q * 2.3 + 8.)) - .5) * .35; float f = noise(q) * .5 + noise(q * 2.2 + 7.) * .27 + noise(q * 4.7 + 3.) * .15 + noise(q * 10. + 1.) * .08, up = noise(q + vec2(0., .32)) * .5 + noise(q * 2.2 + 7. + vec2(0., .7)) * .27 + noise(q * 4.7 + 3. + vec2(0., 1.5)) * .15; float m = smoothstep(th, th + .1, f) * (k == 0 ? 1. : .7) * smoothstep(0., .06, hy), li = clamp((f - up) * 4.2 + .25, 0., 1.); vec2 to = p - (uSunP.z > 0. ? uSunP.xy : uMoon.xy); li = clamp(li + .45 * exp(-dot(to, to) * 7.) * step(.001, uSunP.z + uMoon.z), 0., 1.); c = mix(c, mix(uCloudB, uCloudA, smoothstep(.1, .85, li)), m * .92); } }
  if (uRainb > 0.) { float r = length((p - vec2(.28, uHor - .34)) ) ; float b = (r - .62) / .05; if (b > 0. && b < 1.) c += clamp(vec3(1.5 - abs(b * 4. - 3.6), 1.5 - abs(b * 4. - 2.2), 1.5 - abs(b * 4. - .8)), 0., 1.) * .2 * uRainb * smoothstep(0., .1, u.y - uHor); }
  // hills, and the far trees on the rim of the land
  float h2_ = uHor + .045 + ridge(p.x, 1.3, 3.) * .16, h1_ = uHor + .014 + ridge(p.x, 2.4, 8.) * .075, tr = uHor + .002 + .014 * noise(vec2(p.x * 42., 1.)) + .012 * noise(vec2(p.x * 11., 5.)) + .006 * noise(vec2(p.x * 130., 9.));
  c = mix(c, mix(uHill2, uHaze, .55), smoothstep(.0015, -.0015, u.y - h2_) * uShade); c = mix(c, mix(uHill1, uHaze, .3), smoothstep(.0015, -.0015, u.y - h1_) * uShade); c = mix(c, uHill1 * .8, smoothstep(.0012, -.0012, u.y - tr) * uShade);
  if (uVeil.a > 0.) c = mix(c, uVeil.rgb * (uSkyC * 1.05 + uSunC * .35), uVeil.a * (1.05 - .55 * y)); o = vec4(whole(c), 0.);
}`;
const AIR_F = `#version 300 es
precision highp float; precision highp int; in vec3 vN, vW, vL; in vec2 vU; flat in vec4 vA, vB, vQ; flat in vec3 vS; layout(location=0) out vec4 o;
${LIGHT}
void main(){ int k = int(vQ.x); float s = fract(vQ.x) * 40., u = vU.x, v = vU.y, a;
  if (k == 26) { float x = (u - .5) * 2., t = uT * .55; vec2 q = vec2(x * 1.1 + s, v * 3.4 * vS.y * .5 - t); float w = noise(q * vec2(1., 1.3) + noise(q * 2.1) * .9); float core = smoothstep(mix(.35, 1., v), 0., abs(x + (noise(vec2(v * 4. - t, s)) - .5) * .9)); a = core * smoothstep(.3, .62, w + core * .22) * smoothstep(0., .07, v) * pw(1. - v, 1.1) * vA.a; vec3 c = lit(vA.rgb, vec3(0., .7, .7), vW, 0., 1., 1.); o = vec4(whole(c * a), clamp(a, 0., 1.)); return; }
  if (k == 31) { vec2 q = (vec2(u, v) - .5) * 2.; float w = noise(vec2(q.x * 2.2 + s, q.y * 1.3 + s * 3.)) * .6 + noise(vec2(q.x * 6. - s, q.y * 3.)) * .4; a = smoothstep(.34, .72, w + .2) * smoothstep(1., .25, abs(q.x)) * smoothstep(1., .1, abs(q.y)) * vA.a; o = vec4(whole(lit(vA.rgb, vec3(0., .8, .6), vW, 0., 1., 1.) * a), a); return; }   // dust: thin torn wisps
  if (k == 32) { a = smoothstep(1., .2, abs(u - .5) * 2.) * smoothstep(0., .25, v) * smoothstep(1., .7, v) * vA.a; o = vec4(vA.rgb * (uSkyC * 1.6 + uSunC * .25 + .12) * a, a); return; }   // a streak of rain or grit
  float x = abs(u - .5) * 2.; a = smoothstep(1., .1, x) * pw(1. - v, 1.5) * vA.a * smoothstep(0., .03, v); o = vec4(whole(vA.rgb * a), 0.); }`;
const FULL_V = `#version 300 es
out vec2 u; void main(){ u = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(u * 2. - 1., 0., 1.); }`;
const DOWN_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform float uCut;
${CLEAN}vec3 S(vec2 p){ return whole(texture(uTex, p).rgb); }
void main(){ vec3 c = S(u) * 4.; c += S(u + uPx) + S(u - uPx) + S(u + uPx * vec2(1, -1)) + S(u - uPx * vec2(1, -1)); c /= 8.; if (uCut > 0.) { float m = max(c.r, max(c.g, c.b)); c *= max(0., m - uCut) / max(m, 1e-3); } o = vec4(c, 1.); }`;
const UP_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { float s = i < 2 ? 1. : -1., q = (i & 1) == 0 ? 1. : -1.; c += texture(uTex, u + uPx * vec2(s, q)).rgb * 2. + texture(uTex, u + uPx * 2. * (i < 2 ? vec2(q, 0) : vec2(0, q))).rgb; } o = vec4(c / 12., 1.); }`;
const LAST_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uTex, uBloom; uniform highp sampler2D uDeep; uniform float uExp, uGlow, uLine, uSat; uniform vec2 uPx, uTopD; uniform vec4 uFlash; uniform vec3 uInk; uniform vec4 uCalm;
${CLEAN}float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float Z(vec2 p){ float d = textureLod(uDeep, p, 0.).r; return 1. / (1. - d * .99); }
void main(){ vec4 T = texture(uTex, u); vec3 c = T.rgb; vec2 p = uPx * uLine; if (broken(c)) c = whole(texture(uTex, u + p * 1.5).rgb); c = whole(c);
  // the ink: where the depth bends, or one thing meets another
  float z = Z(u), a = 0., e = 0.; vec2 D[4] = vec2[4](vec2(1., 0.), vec2(0., 1.), vec2(.7, .7), vec2(.7, -.7)); for (int i = 0; i < 4; i++) { vec2 q = p * D[i]; float A = Z(u + q), B = Z(u - q), A2 = Z(u + q * 2.), B2 = Z(u - q * 2.); a = max(a, min(abs(A + B - 2. * z) / min(z, min(A, B)), abs(A2 + B2 - 2. * z) / min(z, min(A2, B2))));
    // one stray pixel is no edge: what lies a step further must differ as well
    vec2 k = vec2(texture(uTex, u + q).a, texture(uTex, u - q).a); bool R = abs(k.x - T.a) > abs(k.y - T.a); float far2 = texture(uTex, u + q * (R ? 2. : -2.)).a, m = min(abs(k.x - k.y), abs(far2 - (R ? k.y : k.x))); e = max(e, min(k.x, k.y) < .09 && max(k.x, k.y) < .09 ? 0. : m); }
  float far = smoothstep(.5, .06, z * .01), leafy = step(.045, T.a) * step(T.a, .09); float ink = max(smoothstep(.012, .05, a) * mix(1., .55, leafy), smoothstep(.02, .09, e) * .8) * mix(.28, 1., clamp(far, 0., 1.)); if (T.a < .03 && T.a > .01) ink *= .2; c = mix(c, c * .16 + uInk, ink * .8);
  c += whole(texture(uBloom, u).rgb) * uGlow; c *= uExp; c += uFlash.rgb * uFlash.a * .22;
  float y = 1. - u.y; vec2 q = (u - .5) * vec2(1.05, 1.); c *= 1. - .4 * smoothstep(.34, .86, length(q)); c *= mix(1., uTopD.x, smoothstep(.17, .02, y)); c *= mix(1., uTopD.y, smoothstep(.8, .95, y));
  c *= 1. - uCalm.w * smoothstep(1., .35, length((vec2(u.x, y) - uCalm.xy) / vec2(uCalm.z, .34))); c = max(c, 0.);
  vec3 t = c * (1. + c * .16) / (1. + c * .78); c = max(mix(vec3(dot(t, vec3(.25, .65, .1))), t, uSat), 0.); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); o = vec4(c + (h(gl_FragCoord.xy) - .5) / 160., 1.); }`;
const DARK_F = `#version 300 es
precision highp float; flat in vec4 vQ; void main(){ int k = int(vQ.x); if (k == 11 || k == 17 || k == 15) discard; }`;
export class Kiln {
  constructor(canvas) { this.canvas = canvas; this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); if (!this.gl) throw new Error('no WebGL 2'); this.setup(); }

  setup() {
    const gl = this.gl; this.tex = {}; this.sets = new Map(); this.shapes = {}; this.w = 0; this.fbs = [];
    this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear');
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p['s' + t] = h; } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER])); const at = {}; return { p, at: n => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) }; };
    this.part = prog(PART_V, PART_F); this.dark = prog(PART_V, DARK_F); this.ground = prog(GROUND_V, GROUND_F); this.sky = prog(SKY_V, SKY_F); this.haze = prog(PART_V, AIR_F); this.down = prog(FULL_V, DOWN_F); this.up = prog(FULL_V, UP_F); this.last = prog(FULL_V, LAST_F); this.none = gl.createVertexArray();
    this.map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.mapF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.mapF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.map, 0); gl.drawBuffers([gl.NONE]);
    this.art(this.sheet);
  }

  /** The sign-painter's sheet (signs.webp): every painted sign, poster and chalk drawing. */
  art(img) {
    const gl = this.gl, t = this.tex.art || (this.tex.art = gl.createTexture()); this.sheet = img; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }

  shape(name) { const gl = this.gl; if (this.shapes[name]) return this.shapes[name]; const c = cutOut(name), v = gl.createBuffer(), i = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, c.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c.i, gl.STATIC_DRAW); return (this.shapes[name] = { v, i, n: c.i.length }); }
  /** Hand over a heap of parts under a name; `still` ones are kept from frame to frame. */
  load(name, heap, still = false) {
    const gl = this.gl; let set = this.sets.get(name); if (!set) this.sets.set(name, set = new Map()); for (const s of set.values()) s.n = 0;
    for (const [shape, { n, d }] of heap.of) { if (!n) continue; let s = set.get(shape); if (!s) { const m = this.shape(shape), vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.v); [3, 3, 2].forEach((k, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, [0, 12, 24][i]); }); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, EACH * 4, i * 16); gl.vertexAttribDivisor(3 + i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bindVertexArray(null); set.set(shape, s = { vao, b, m, n: 0 }); }
      gl.bindBuffer(gl.ARRAY_BUFFER, s.b); gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, n * EACH), still ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); s.n = n; }
  }

  target(w, h, { samples = 0, depth = false, deep = false } = {}) {
    const gl = this.gl, F = this.half ? gl.RGBA16F : gl.RGBA8, f = gl.createFramebuffer(), o = { f, w, h }; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (samples) { o.c = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.c); }
    else { o.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texStorage2D(gl.TEXTURE_2D, 1, F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); }
    if (depth) { o.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.d); if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.d); }
    if (deep) { o.z = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.z); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, o.z, 0); }
    if (this.half && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { this.half = false; return this.target(w, h, { samples, depth, deep }); }
    this.fbs.push(o); return o;
  }
  fit(w, h) {
    if (this.w === w && this.h === h) return; const gl = this.gl; for (const o of this.fbs) { gl.deleteFramebuffer(o.f); if (o.t) gl.deleteTexture(o.t); if (o.z) gl.deleteTexture(o.z); if (o.c) gl.deleteRenderbuffer(o.c); if (o.d) gl.deleteRenderbuffer(o.d); } this.fbs = []; this.w = w; this.h = h;
    const s = min4(gl), q = k => [Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k))]; this.main = this.target(w, h, { samples: s, depth: true }); this.flat = this.target(w, h, { deep: true }); this.bloom = [2, 4, 8, 16, 32].map(k => this.target(...q(k)));
  }

  use(p, u) {
    const gl = this.gl; gl.useProgram(p.p); let unit = 0;
    for (const [k, v] of Object.entries(u)) { const l = p.at(k); if (!l) continue; if (v?.tex !== undefined) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, unit++); } else if (typeof v === 'number') (k === 'uLamps' ? gl.uniform1i(l, v) : gl.uniform1f(l, v)); else if (k === 'uVP' || k === 'uSM') gl.uniformMatrix4fv(l, false, v); else if (k === 'uLamp' || k === 'uLampD') gl.uniform4fv(l, v); else if (k === 'uLampC') gl.uniform3fv(l, v); else gl[`uniform${v.length}fv`](l, v); } gl.activeTexture(gl.TEXTURE0);
  }
  parts(names, only) { const gl = this.gl; for (const n of names) { const set = this.sets.get(n); if (set) for (const [k, s] of set) if (s.n && (only ? k === only : k !== 'quad' && k !== 'veil' && k !== 'wisp')) { gl.bindVertexArray(s.vao); gl.drawElementsInstanced(gl.TRIANGLES, s.m.n, gl.UNSIGNED_SHORT, 0, s.n); } } gl.bindVertexArray(null); }
  full(p, to, u) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : this.w, to ? to.h : this.h); this.use(p, u); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  /** One picture. s: the camera (vp, roll), the light, the land, the sky and the finish, by the shaders' names. */
  draw(s) {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height; this.fit(w, h); const move = { uTime: s.light.uT, uGust: s.gust || 0 }, lit = { ...s.light, ...move, uRoll: s.roll, uMap: { tex: this.map }, uArt: { tex: this.tex.art }, uVP: s.vp };
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.clearDepth(1); gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mapF); gl.viewport(0, 0, MAP, MAP); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); this.use(this.dark, { uVP: s.light.uSM, uRoll: [0, 0], ...move }); this.parts(['still', 'live']); gl.disable(gl.POLYGON_OFFSET_FILL);
    // what stands and moves, the land, the sky behind, and the soft dark under things
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.use(this.part, { ...lit, uSmear: 1, uStatic: s.static || 0, uPower: s.power ?? 1 }); this.parts(['still']); this.use(this.part, { uSmear: 0 }); this.parts(['live']);
    this.use(this.ground, { ...lit, ...s.land }); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 420); this.use(this.sky, { ...lit, ...s.sky }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.depthMask(false); gl.colorMask(true, true, true, false); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); this.use(this.part, { ...lit, uSmear: 0 }); this.parts(['still', 'live'], 'quad');
    // the ink wants the depth of what is solid; then what the air carries
    gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.main.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.flat.f); gl.depthMask(true); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f); gl.enable(gl.BLEND); gl.depthMask(false); gl.colorMask(true, true, true, false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.use(this.haze, lit); this.parts(['still', 'live'], 'veil'); this.parts(['live'], 'wisp'); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.main.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.flat.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    // the finish
    const F = this.flat, B = this.bloom, px = o => [1 / o.w, 1 / o.h]; this.full(this.down, B[0], { uTex: { tex: F.t }, uPx: px(F), uCut: s.cut ?? 1.1 }); for (let i = 1; i < B.length; i++) this.full(this.down, B[i], { uTex: { tex: B[i - 1].t }, uPx: px(B[i - 1]), uCut: 0 });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = B.length - 1; i > 0; i--) this.full(this.up, B[i - 1], { uTex: { tex: B[i].t }, uPx: px(B[i]) }); gl.disable(gl.BLEND);
    this.full(this.last, null, { uTex: { tex: F.t }, uDeep: { tex: F.z }, uBloom: { tex: B[0].t }, uPx: px(F), ...s.last });
  }
  destroy() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
const min4 = gl => Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
export { LAMPS };
export const known = name => name in SHAPES;
