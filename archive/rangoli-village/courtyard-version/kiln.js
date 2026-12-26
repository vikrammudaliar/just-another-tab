// Fires the picture: WebGL 2, no library. Four passes: the sun's shadow map; the village mirrored in the polished floor;
// the floor with its powders and then the village (four samples to a pixel); and the finish (glow, a little of a small
// lens's blur far and near, tone). The powders are a height as well as a colour: each grain is looked up a hair from where
// it lies, heaps catch the light on one side and shade the floor on the other, and a passing hand scatters them.

import { cutOut, EACH, SHAPES } from './shapes.js';

const LAMPS = 14, MAP = 2048, PUSH = 64;
const LIGHT = `
uniform vec3 uSun, uSunC, uSkyC, uGndC, uEye; uniform vec4 uLamp[${LAMPS}]; uniform vec3 uLampC[${LAMPS}]; uniform int uLamps; uniform float uT, uClouds, uWet, uSnow, uWind; uniform vec4 uVeil; uniform float uDusty; uniform mat4 uSM; uniform highp sampler2DShadow uMap;
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030) ); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .53 + noise(p * 2.03 + 7.1) * .27 + noise(p * 4.1 + 3.7) * .2; }
float shade(vec3 w, vec3 n){
  vec4 s = uSM * vec4(w + n * .035 + uSun * .02, 1.); vec3 c = s.xyz * .5 + .5; if (c.x < 0. || c.y < 0. || c.x > 1. || c.y > 1.) return 1.;
  float a = 0., q = 1.15 / float(${MAP}), r = h1(gl_FragCoord.xy) * 6.28; vec2 e = vec2(cos(r), sin(r)) * q; c.z -= .0009;
  a += texture(uMap, c); a += texture(uMap, vec3(c.xy + e, c.z)); a += texture(uMap, vec3(c.xy - e, c.z)); a += texture(uMap, vec3(c.xy + vec2(-e.y, e.x) * 1.6, c.z)); a += texture(uMap, vec3(c.xy - vec2(-e.y, e.x) * 1.6, c.z)); a /= 5.;
  float k = smoothstep(.42, .72, fbm(w.xz * .16 + vec2(uT * .035, uT * .012) - w.y * uSun.xz * .16)); return a * (1. - k * uClouds);
}
vec3 lit(vec3 alb, vec3 n, vec3 w, float gloss, float thin, float sh){
  vec3 v = normalize(uEye - w); float d = dot(n, uSun), l = max(d, 0.) * sh; if (thin > 0.) l = mix(l, (max(d, 0.) * .7 + max(-d, 0.) * .75) * sh, thin);
  vec3 o = alb * (uSunC * l + mix(uGndC, uSkyC, n.y * .5 + .5)), hv = normalize(v + uSun); float p = mix(14., 90., gloss);
  o += uSunC * pow(max(dot(n, hv), 0.), p) * gloss * .55 * sh * step(0., d); o += uSkyC * pow(1. - max(dot(n, v), 0.), 3.) * (.1 + gloss * .45);
  for (int i = 0; i < uLamps; i++) { vec3 q = uLamp[i].xyz - w; float dd = dot(q, q), r = uLamp[i].w, a = 1. / (1. + dd * 5. / (r * r)); a = max(0., a - .06); a *= a; if (a <= 0.) continue; vec3 ql = q / sqrt(dd + 1e-4); float nl = clamp(dot(n, ql) * .7 + .3, 0., 1.);
    o += uLampC[i] * a * (alb * nl + gloss * .5 * pow(max(dot(n, normalize(v + ql)), 0.), p)); }
  return o;
}
vec3 air(vec3 c, vec3 w){ if (uVeil.a <= 0.) return c; float f = uVeil.a * (.42 + .58 * smoothstep(4., -9., w.z)) * (.62 + .6 * fbm(w.xz * vec2(.22, .3) + vec2(uT * (.1 + uDusty * 1.2), uT * .03))) * mix(1., .55, smoothstep(0., 5., w.y)) * mix(.5, 1., smoothstep(2.2, 5.2, length(w.xz))); return mix(c, uVeil.rgb * (uSkyC * .95 + uSunC * .4), clamp(f, 0., .93)); }
`;
const PART_V = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 uv; layout(location=3) in vec4 r0; layout(location=4) in vec4 r1; layout(location=5) in vec4 r2; layout(location=6) in vec4 a; layout(location=7) in vec4 b; layout(location=8) in vec4 q;
uniform mat4 uVP; uniform float uFlip, uTime, uGust; out vec3 vN, vW, vL; out vec2 vU; flat out vec4 vA, vB, vQ; flat out vec3 vS;
void main(){
  vec3 l = p; int k = int(q.x); float s = fract(q.x) * 6.283 * 3.;
  if (k == 1) { float h = 1. - p.y; l.xz *= 1. + q.y * pow(max(h, 0.), 1.4); l.xz += q.zw * h * h; }
  else if (k == 10) { float h = 1. - p.y; l.z += (sin(p.y * 5. + uTime * 4.6 + s + p.x) * .5 + .3) * h * q.y; l.x += sin(uTime * 2.7 + s + p.y * 3.) * h * .12 * q.y; }
  vec4 h = vec4(l, 1.); vec3 w = vec3(dot(r0, h), dot(r1, h), dot(r2, h)); vec3 X = vec3(r0.x, r1.x, r2.x), Y = vec3(r0.y, r1.y, r2.y), Z = vec3(r0.z, r1.z, r2.z); vS = vec3(length(X), length(Y), length(Z));
  float sg = sign(dot(cross(X, Y), Z)); vN = sg * (cross(Y, Z) * n.x + cross(Z, X) * n.y + cross(X, Y) * n.z);
  if (k != 1 && k != 2 && k != 8 && k != 10 && k != 22 && q.z > 0.) { float f = uTime * 1.5 + r0.w * .5 + r2.w * .35; w.xz += vec2(sin(f) + .6 + .35 * sin(f * 2.7 + s) + uGust * sin(uTime * 19. + s), cos(f * .8 + s) * .5) * q.z; w.y += sin(uTime * 3.1 + s * 2.) * q.z * .35; }
  vL = l; vW = w; vU = uv; vA = a; vB = b; vQ = q; gl_Position = uVP * vec4(w.x, w.y * uFlip, w.z, 1.);
}`;
const PART_F = `#version 300 es
precision highp float; precision highp int; in vec3 vN, vW, vL; in vec2 vU; flat in vec4 vA, vB, vQ; flat in vec3 vS; uniform float uFlip, uSmear; layout(location=0) out vec4 o;
${LIGHT}
float px(float d){ return clamp(.5 - d / max(fwidth(d), 1e-5), 0., 1.); }
float oval(vec2 p, vec2 r){ return (length(p / r) - 1.) * min(r.x, r.y); }
const vec3 CH = vec3(.95, .88, .76), GOLD = vec3(.95, .5, .06), INK = vec3(.02, .009, .012);
void main(){
  if (uFlip < 0. && vW.y < 0.) discard; vec3 n = normalize(vN), c = vA.rgb, B = vB.rgb; int k = int(vQ.x); float s = fract(vQ.x), g = vB.a, thin = 0., u = vU.x, v = vU.y; if (!gl_FrontFacing) n = -n;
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
  else if (k == 4) { // limewashed mud, painted with rice flour: a dado, and a frieze of little people
    vec2 w = vec2((u - .5) * (abs(vL.x) > .499 ? vS.z : vS.x), vL.y * vS.y); float hi = vQ.y; c *= .92 + .14 * fbm(w * 3.); c *= .8 + .2 * smoothstep(0., .5, w.y); if (hi > 0. && abs(vL.y - .5) < .499) { float b = .42; c = mix(c, B, px(w.y - b)); float z = abs(fract(w.x * 3.2) - .5) * 2.; c = mix(c, CH, px(abs(w.y - .2 - z * .1) - .018)); vec2 d = vec2(fract(w.x * 3.2 + .5) - .5, (w.y - .15) * 3.2); c = mix(c, CH, px(length(d) - .085)); c = mix(c, CH, px(abs(w.y - b) - .017)); c = mix(c, CH, px(abs(w.y - .055) - .014));
      if (hi > 1.) { vec2 f = vec2(fract(w.x * 2.6) - .5, (w.y - 1.32) * 2.6), t = vec2(abs(f.x), f.y); float leg = (mod(floor(w.x * 2.6), 2.) - .5) * .1, d2 = length(f - vec2(0., .3)) - .055; d2 = min(d2, max(abs(f.x) - abs(f.y - .1) * .8, abs(f.y - .1) - .12)); d2 = min(d2, max(abs(abs(f.x + leg * -f.y) - .07 + f.y * .14) - .014, abs(f.y + .13) - .11)); d2 = min(d2, max(abs(t.y - .2 - abs(t.x - .28) * -.9 - .1) - .015, abs(t.x - .28) - .22)); c = mix(c, CH, px(d2) * .9 * step(abs(w.x), vS.x * .5 - .1)); } } }
  else if (k == 5) { vec2 w = vec2(vU.x * 5., vU.y * max(vS.y, .4)); c *= .74 + .4 * noise(w * vec2(3., 2.2) + s * 40.) ; if (vQ.y > 0.) { float t = fract(vU.y * vQ.y); c = mix(c, B, px(abs(t - .5) - .16)); c = mix(c, CH, px(abs(abs(t - .5) - .2) - .035)); } }
  else if (k == 6) { float t = fract(u * 3. + v * 2.4); c = mix(c, B, px(abs(t - .5) - .13)); c *= .72 + .4 * abs(sin((u * 3. + v * 2.4) * 9.42)); }
  else if (k == 7) { c *= .74 + .5 * s; c = mix(c, c * 1.5 + .02, px(abs(u - .5) - .05) * .5); c *= .82 + .3 * v; thin = .75; }
  else if (k == 8) { vec2 w = vec2(u * vQ.y, v * vQ.z); w.x += step(1., mod(w.y, 2.)) * .5; vec2 f = abs(fract(w) - .5), i = floor(w); c *= .72 + .5 * h1(i + s * 50.); c = mix(c, B, smoothstep(.4, .48, max(f.x, f.y))); }
  else if (k == 9) { c *= .9 + .1 * noise(vec2(u * 30., v * 6.)); float y = vL.y; c = mix(c, B, px(abs(y - .5) - .12)); c = mix(c, CH, px(abs(abs(y - .5) - .135) - .016)); c = mix(c, CH, px(abs(y - .5 - (abs(fract(u * 9.) - .5) - .25) * .22) - .017)); c = mix(c, CH, px(length(vec2(fract(u * 14.) - .5, (y - .74) * 6.)) - .2)); }
  else if (k == 10) { float d = min(u, 1. - u); c = mix(c, B, px(min(d - .12, v - .12))); c = mix(c, GOLD, px(abs(min(d, v) - .13) - .018)); vec2 f = fract(vec2(u * 5., v * 7.)) - .5; c = mix(c, CH, px(length(f) - .13) * step(.16, min(d, v)) * vQ.w); thin = .5; }
  else if (k == 11) { float a = v; c = mix(vec3(2.6, .75, .1), vec3(2.6, 1.7, .55), smoothstep(.0, .6, 1. - a)); o = vec4(c * vA.a, 1.); return; }
  else if (k == 12) { c *= .66 + .6 * noise(vec2(u * 90., v * 5.)); }
  else if (k == 13) { c *= .7 + .5 * s; c = mix(c, c * 1.4, v * .4); thin = .7; }
  else if (k == 14) { float m = smoothstep(.5, .56, fbm(vL.xy * 2.6 + vL.z * 1.7 + s * 30.)); c = mix(c, B, m); c *= .93 + .07 * vL.y; }
  else if (k == 15) { float a = (u - .5) * 11., r = v; c = mix(vec3(.02, .26, .12), vec3(.05, .42, .2), r) * (.7 + .5 * abs(cos(a * 3.14159))); for (int j = 0; j < 3; j++) { float rr = .93 - float(j) * .2, m = 11. - float(j) * 2.; vec2 q = vec2((fract(u * m + float(j) * .5) - .5) * 2.7 * rr / m, r - rr); float d = length(q * vec2(1., .82)); c = mix(c, vec3(.75, .5, .05), px(d - .088)); c = mix(c, vec3(.02, .5, .45), px(d - .064)); c = mix(c, vec3(.01, .03, .3), px(length(q - vec2(0., -.008)) - .036)); } if (vQ.y > .5) c = mix(vec3(.75, .3, .02), vec3(1., .78, .3), clamp(dot(c, vec3(.9, 1.1, .5)), 0., 1.)); g = .5; }
  else if (k == 16) { float r = length(vL.xz), a = atan(vL.x, vL.z); c = mix(c, B, .5 + .5 * sin(r * 16. + sin(a * 9.) * 1.6)); c *= .75 + .35 * vL.y; thin = .3; }
  else if (k == 17) { float r = max(0., 1. - length(vL.xz) * 2.); if (vQ.y > 0.) { vec2 d = smoothstep(vec2(.5), vec2(.5 - vQ.y), abs(vL.xz)); r = d.x * d.y; } r = r * r * (3. - 2. * r); o = vec4(vec3(1. - r * vA.a), 1.); return; }
  else if (k == 19) { vec2 w = vW.xz * 3.; n = normalize(vec3((noise(w + uT * .7) - .5) * .5, 1., (noise(w.yx - uT * .6) - .5) * .5)); c = mix(c, B, noise(w * .6 + uT * .3)); g = .9; }
  else if (k == 20) { vec2 f = vec2(u, v); vec2 q = abs(fract(f * vec2(2., 3.)) - .5); c = mix(c, c * .55, px(.42 - max(q.x, q.y)) * .6); c = mix(c, B, px(.036 - min(min(f.x, 1. - f.x) * .6, 1. - f.y))); c = mix(c, GOLD, px(length((fract(f * vec2(2., 3.)) - .5) * vec2(1., 1.)) - .1)); }
  else if (k == 21) { vec2 f = vec2(u, v), e = min(f, 1. - f); float d = min(e.x, e.y); c = mix(c, B, px(abs(d - .11) - .05)); c = mix(c, CH, px(abs(d - .19) - .014)); vec2 t = fract(f * 4.) - .5; c = mix(c, B, px(abs(t.x) + abs(t.y) - .3) * step(.21, d)); }
  else if (k == 22) c = mix(c, B, px(abs(fract(v * vQ.y + u * vQ.z) - .5) - .25));
  else if (k == 23) { c *= .8 + .7 * noise(vec2(u * 60., v * 3.)); if (vQ.y > 0. && v < .75) c = mix(c, vec3(.6, .01, .02), px(abs(vL.x) - .035) * step(0., vL.z)); }
  else if (k == 24) { c *= .82 + .36 * h1(floor(vW.xz * 90.) + floor(vW.y * 90.)); g = 0.; }
  if (uSnow > 0. && uSmear > 0. && k != 24 && k != 11) { float m = smoothstep(.38, .7, n.y + (noise(vW.xz * 3.) - .5) * .5) * uSnow; c = mix(c, vec3(.86, .92, 1.), m); g *= 1. - m; }
  g = clamp(g + uWet * .3 * max(n.y, 0.), 0., 1.); vec3 r = lit(c, n, vW, g, thin, uFlip < 0. ? 1. : shade(vW, n)) + c * vA.a; o = vec4(air(r, vW), 1.);
}`;
const GROUND_V = `#version 300 es
precision highp float; uniform mat4 uVP; out vec3 vW; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vW = vec3(p.x * 46., 0., p.y * 34. - 6.); gl_Position = uVP * vec4(vW, 1.); }`;
const GROUND_F = `#version 300 es
precision highp float; in vec3 vW; layout(location=0) out vec4 o; uniform sampler2D uNow, uWas, uFloor, uPush, uMirror; uniform float uLaid[6], uRings[7], uR, uSpin, uSpan, uFSpan, uHands, uYard, uRainy; uniform vec3 uStone, uDirt, uGrass, uEdge, uTrim; uniform vec2 uRes;
${LIGHT}
vec4 rang(vec2 w, float lod){ float r = length(w) / uR; if (r < uRings[0] - .03 || r > uRings[6] + .04) return vec4(0.); int i = 0; for (int k = 1; k < 6; k++) if (r > uRings[k]) i = k; float a = atan(w.x, w.y);
  if (uSpin != 0.) { float t = uSpin * (mod(float(i), 2.) < .5 ? 1. : -1.); float c = cos(t), s = sin(t); w = mat2(c, s, -s, c) * w; }
  float q = fract(a / 6.28318 * uHands + .5), l = uLaid[i]; vec2 uv = w / uSpan + .5; float on = 1.; if (l < 1.) on = l <= 0. ? 0. : 1. - smoothstep(l - .015, l + .004, q); if (on >= 1.) return textureLod(uNow, uv, lod); return mix(textureLod(uWas, uv, lod), textureLod(uNow, uv, lod), on); }
vec4 yard(vec2 w, float lod){ vec4 c = rang(w, lod), f = textureLod(uFloor, w / uFSpan + .5, lod); return f + c * (1. - f.a); }
float rise(vec4 c){ return c.a * (.55 + .6 * min(min(c.r, c.g), c.b)); }
void main(){
  vec2 w = vW.xz; float r = length(w), fw = max(length(dFdx(w)), length(dFdy(w)) * .75), near_ = 1. - smoothstep(uYard, uYard + .02, r); vec3 n = vec3(0., 1., 0.), c; float g = .3, pow_ = 0., ao = 1.;
  float big = fbm(w * .55), fine = noise(w * 24.);
  // the courtyard: red oxide, rubbed smooth by hand
  vec3 st = uStone * (.86 + .3 * big) * (.97 + .06 * fine); float ringj = abs(r - uYard + .62) ; st = mix(st, uStone * .72, smoothstep(.03, .0, abs(r - uYard + .1)) * .7);
  // beyond it: beaten earth and grass
  float gr = smoothstep(.42, .62, fbm(w * .42 + 11.) + smoothstep(uYard, uYard + 7., r) * .16); vec3 ea = uDirt * (.76 + .34 * fbm(w * 1.7)) * (.86 + .28 * noise(w * 17.)); vec3 gs = uGrass * (.66 + .5 * fbm(w * 2.6)) * (.76 + .48 * noise(w * vec2(30., 13.))); ea = mix(ea, gs, gr);
  // the brick kerb between
  float kb = smoothstep(.02, .0, abs(r - uYard - .13) - .13); vec2 bk = vec2(atan(w.x, w.y) * 27., 0.); vec3 br = uTrim * (.66 + .5 * h1(floor(bk))) * (1. - .5 * smoothstep(.42, .5, abs(fract(bk.x) - .5)));
  c = mix(ea, st, near_); c = mix(c, br, kb); g = mix(.02, .34, near_); if (uSnow > 0.) { float m = smoothstep(.3, .62, fbm(w * 1.1 + 3.) + (1. - near_) * .5 - near_ * .3 + smoothstep(6.6, 8.6, r) * .42) * uSnow * smoothstep(5., 7., r) * mix(1., 1. - smoothstep(1.5, 4., w.y), near_); c = mix(c, vec3(.8, .87, .98), m); g *= 1. - m; }
  float pud = uWet > 0. ? smoothstep(.5, .62, fbm(w * .5 + 21.)) * min(uWet, 1.) * smoothstep(3.4, 5.2, r) : 0.;
  vec4 sm = vec4(0.); if (r < uYard) {
    vec4 pu = textureLod(uPush, w / 13. + .5, 0.); vec2 d = pu.rg * 2. - 1.; float sc = pu.b; vec2 p = w - d * .5; float gs_ = max(.0085, fw * 1.55); vec2 cell = floor(w / gs_), j = h2(cell) - .5, j2 = h2(cell + 91.); float far = step(.93, j2.x) * .085 + sc * .3;
    float lod = clamp(log2(fw / (uSpan / 2048.)), 0., 5.); vec4 a = yard(p, lod), b = yard(p + j * (gs_ * 2.1 + far) , lod); sm = yard(p, 4.); vec4 m = mix(a, b, .62); m *= 1. - sc * .75 * step(.35, j2.y);
    pow_ = smoothstep(.22, .72, m.a + (j2.y - .5) * .35); vec3 pc = m.rgb / max(m.a, .004); pc *= pc * (pc * .305306011 + .682171111) + .012522878;
    float e = max(.018, fw * 1.6), hx = rise(yard(p + vec2(e, 0), lod + 1.2)) - rise(yard(p - vec2(e, 0), lod + 1.2)), hz = rise(yard(p + vec2(0, e), lod + 1.2)) - rise(yard(p - vec2(0, e), lod + 1.2));
    pc *= .8 + .4 * j2.y; pc += step(.985, j2.x) * .16; float under = max(0., yard(p + normalize(uSun.xz + 1e-4) * .05, 2.6).a - m.a); ao = 1. - .5 * under * (1. - pow_); ao *= 1. - .1 * sm.a;
    n = normalize(vec3(-hx * 1.7 + (j.x) * .5, 1., -hz * 1.7 + (j.y) * .5) * vec3(pow_, 1., pow_) + vec3(0., 1e-3, 0.)); c = mix(c, pc, pow_); g *= 1. - pow_; pud *= 1. - pow_ * .75; }
  vec3 v = normalize(uEye - vW), rn = vec3(0., 1., 0.);
  if (uRainy > 0.) for (int i = 0; i < 3; i++) { vec2 q = w * (1.3 + float(i) * .4) + float(i) * 7.3, id = floor(q); float ph = fract(uT * .9 + h1(id + 3.) ); vec2 o2 = (h2(id + floor(uT * .9 + h1(id + 3.))) - .5) * .5; vec2 f = fract(q) - .5 - o2; float d = length(f), wv = sin((d - ph * .5) * 70.) * smoothstep(.07, .0, abs(d - ph * .5)) * (1. - ph); rn.xz += f / max(d, .01) * wv * .22 * uRainy; }
  float sh = shade(vW, vec3(0., 1., 0.)); n = normalize(n + vec3(rn.x, 0., rn.z)); c *= 1. - .3 * min(uWet, 1.) * (1. - pow_ * .6); vec3 l = lit(c * ao, n, vW, g * .5 + pud * .4, 0., sh);
  float fr = .05 + .8 * pow(1. - max(dot(v, vec3(0, 1, 0)), 0.), 3.5), k = near_ * (1. - pow_) * (.13 + fr) + pud * .75; k = max(k, min(uWet, 1.) * .32 * near_ * (1. - pow_)); k *= 1. - uSnow * .6;
  if (k > 0.) { vec2 s = gl_FragCoord.xy / uRes + rn.xz * .06 + (h2(gl_FragCoord.xy) - .5) * .004 * (1. - pud); vec4 mi = textureLod(uMirror, s, pud > .5 ? 0. : 1.); l = mix(l, l * .55 + (mi.a > .5 ? mi.rgb : uSkyC * .5) , clamp(k * (mi.a > .5 ? .62 : .24), 0., .8)); }
  o = vec4(air(l, vW), 1.);
}`;
const FULL_V = `#version 300 es
out vec2 u; void main(){ u = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(u * 2. - 1., 0., 1.); }`;
const DOWN_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform float uCut;
void main(){ vec3 c = texture(uTex, u).rgb * 4.; c += texture(uTex, u + uPx).rgb + texture(uTex, u - uPx).rgb + texture(uTex, u + uPx * vec2(1, -1)).rgb + texture(uTex, u - uPx * vec2(1, -1)).rgb; c /= 8.; if (uCut > 0.) { float m = max(c.r, max(c.g, c.b)); c *= max(0., m - uCut) / max(m, 1e-3); } o = vec4(c, 1.); }`;
const UP_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { float s = i < 2 ? 1. : -1., q = (i & 1) == 0 ? 1. : -1.; c += texture(uTex, u + uPx * vec2(s, q)).rgb * 2. + texture(uTex, u + uPx * 2. * (i < 2 ? vec2(q, 0) : vec2(0, q))).rgb; } o = vec4(c / 12., 1.); }`;
const LAST_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uTex, uBloom, uSoft; uniform float uExp, uGlow, uLens, uTop; uniform vec2 uRes; uniform vec4 uFlash;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec3 c = texture(uTex, u).rgb; float y = 1. - u.y, far = smoothstep(.17, .0, y) + smoothstep(.93, 1.03, y) * .8; c = mix(c, texture(uSoft, u).rgb, clamp(far * uLens, 0., 1.)); c += texture(uBloom, u).rgb * uGlow; c *= uExp; c += uFlash.rgb * uFlash.a * .25;
  vec2 q = (u - .5) * vec2(1.05, 1.); c *= 1. - .42 * smoothstep(.28, .86, length(q)); c *= mix(1., uTop, smoothstep(.2, .03, y)); c = max(c, 0.);
  float l = dot(c, vec3(.25, .65, .1)); vec3 t = c * (1. + c * .16) / (1. + c * .78); c = mix(vec3(dot(t, vec3(.25, .65, .1))), t, 1.1); c = max(c, 0.); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); o = vec4(c + (h(gl_FragCoord.xy) - .5) / 200., 1.); }`;
const DARK_F = `#version 300 es
precision highp float; flat in vec4 vQ; void main(){ if (int(vQ.x) == 11 || int(vQ.x) == 17) discard; }`;

export class Kiln {
  constructor(canvas) { this.canvas = canvas; this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); if (!this.gl) throw new Error('no WebGL 2'); this.setup(); }

  setup() {
    const gl = this.gl; this.tex = {}; this.sets = new Map(); this.shapes = {}; this.w = 0; this.fbs = [];
    this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear');
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p['s' + t] = h; } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER])); const at = {}; return { p, at: n => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) }; };
    this.part = prog(PART_V, PART_F); this.dark = prog(PART_V, DARK_F); this.ground = prog(GROUND_V, GROUND_F); this.down = prog(FULL_V, DOWN_F); this.up = prog(FULL_V, UP_F); this.last = prog(FULL_V, LAST_F); this.none = gl.createVertexArray();
    this.map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.mapF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.mapF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.map, 0); gl.drawBuffers([gl.NONE]);
    for (const n of ['now', 'was', 'floor']) this.set(n, null); this.push(new Uint8Array(PUSH * PUSH * 4).fill(127).map((v, i) => (i % 4 === 2 ? 0 : v)));
  }

  /** Give the floor a sheet of powder (a canvas), or an empty one. */
  set(name, src) {
    const gl = this.gl, t = this.tex[name] || (this.tex[name] = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  /** What was laid becomes what is swept up. */
  swap() { [this.tex.now, this.tex.was] = [this.tex.was, this.tex.now]; }
  push(b) { const gl = this.gl, t = this.tex.push || (this.tex.push = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PUSH, PUSH, 0, gl.RGBA, gl.UNSIGNED_BYTE, b); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }

  shape(name) { const gl = this.gl; if (this.shapes[name]) return this.shapes[name]; const c = cutOut(name), v = gl.createBuffer(), i = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, c.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c.i, gl.STATIC_DRAW); return (this.shapes[name] = { v, i, n: c.i.length }); }
  /** Hand over a heap of parts under a name; `still` ones are kept from frame to frame. */
  load(name, heap, still = false) {
    const gl = this.gl; let set = this.sets.get(name); if (!set) this.sets.set(name, set = new Map()); for (const s of set.values()) s.n = 0;
    for (const [shape, { n, d }] of heap.of) { if (!n) continue; let s = set.get(shape); if (!s) { const m = this.shape(shape), vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.v); [3, 3, 2].forEach((k, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, [0, 12, 24][i]); }); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, EACH * 4, i * 16); gl.vertexAttribDivisor(3 + i, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bindVertexArray(null); set.set(shape, s = { vao, b, m, n: 0 }); }
      gl.bindBuffer(gl.ARRAY_BUFFER, s.b); gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, n * EACH), still ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); s.n = n; }
  }

  target(w, h, { samples = 0, depth = false, levels = 1 } = {}) {
    const gl = this.gl, F = this.half ? gl.RGBA16F : gl.RGBA8, f = gl.createFramebuffer(), o = { f, w, h }; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (samples) { o.c = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.c); }
    else { o.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texStorage2D(gl.TEXTURE_2D, levels, F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); }
    if (depth) { o.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.d); if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.d); }
    if (this.half && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { this.half = false; return this.target(w, h, { samples, depth, levels }); }
    this.fbs.push(o); return o;
  }
  fit(w, h) {
    if (this.w === w && this.h === h) return; const gl = this.gl; for (const o of this.fbs) { gl.deleteFramebuffer(o.f); if (o.t) gl.deleteTexture(o.t); if (o.c) gl.deleteRenderbuffer(o.c); if (o.d) gl.deleteRenderbuffer(o.d); } this.fbs = []; this.w = w; this.h = h;
    const s = min4(gl), q = k => [Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k))]; this.main = this.target(w, h, { samples: s, depth: true }); this.flat = this.target(w, h); this.mirror = this.target(...q(2), { depth: true, levels: 2 }); this.soft = [this.target(...q(2)), this.target(...q(4)), this.target(...q(2))]; this.bloom = [2, 4, 8, 16, 32].map(k => this.target(...q(k)));
  }

  use(p, u) {
    const gl = this.gl; gl.useProgram(p.p); let unit = 0;
    for (const [k, v] of Object.entries(u)) { const l = p.at(k); if (!l) continue; if (v?.tex !== undefined) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, unit++); } else if (typeof v === 'number') (k === 'uLamps' ? gl.uniform1i(l, v) : gl.uniform1f(l, v)); else if (k === 'uVP' || k === 'uSM') gl.uniformMatrix4fv(l, false, v); else if (k === 'uLamp') gl.uniform4fv(l, v); else if (k === 'uLampC') gl.uniform3fv(l, v); else if (k === 'uLaid' || k === 'uRings') gl.uniform1fv(l, v); else gl[`uniform${v.length}fv`](l, v); } gl.activeTexture(gl.TEXTURE0);
  }
  parts(names, only) { const gl = this.gl; for (const n of names) { const set = this.sets.get(n); if (set) for (const [k, s] of set) if (s.n && (only ? k === only : k !== 'quad')) { gl.bindVertexArray(s.vao); gl.drawElementsInstanced(gl.TRIANGLES, s.m.n, gl.UNSIGNED_SHORT, 0, s.n); } } gl.bindVertexArray(null); }
  full(p, to, u) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : this.w, to ? to.h : this.h); this.use(p, u); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  /** One picture. s: the camera (vp, eye), the light, the floor and the finish, by the shaders' names. */
  draw(s) {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height; this.fit(w, h); const lit = { ...s.light, uMap: { tex: this.map }, uTime: s.light.uT, uGust: s.gust || 0 };
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.clearDepth(1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mapF); gl.viewport(0, 0, MAP, MAP); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); this.use(this.dark, { uVP: s.light.uSM, uFlip: 1, uTime: s.light.uT, uGust: s.gust || 0 }); this.parts(['still', 'live']); gl.disable(gl.POLYGON_OFFSET_FILL);
    // the reflection
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mirror.f); gl.viewport(0, 0, this.mirror.w, this.mirror.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.use(this.part, { ...lit, uVP: s.vp, uFlip: -1, uSmear: 1 }); this.parts(['still']); this.use(this.part, { uSmear: 0 }); this.parts(['live']); gl.bindTexture(gl.TEXTURE_2D, this.mirror.t); gl.generateMipmap(gl.TEXTURE_2D);
    // the floor, the soft dark under things, and the village
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.main.f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.use(this.part, { ...lit, uVP: s.vp, uFlip: 1, uSmear: 1 }); this.parts(['still']); this.use(this.part, { uSmear: 0 }); this.parts(['live']);
    this.use(this.ground, { ...lit, ...s.floor, uVP: s.vp, uRes: [w, h], uNow: { tex: this.tex.now }, uWas: { tex: this.tex.was }, uFloor: { tex: this.tex.floor }, uPush: { tex: this.tex.push }, uMirror: { tex: this.mirror.t } }); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); this.use(this.part, { ...lit, uVP: s.vp, uFlip: 1, uSmear: 0 }); this.parts(['still', 'live'], 'quad'); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.main.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.flat.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    // the finish
    const F = this.flat, S = this.soft, B = this.bloom, px = o => [1 / o.w, 1 / o.h]; this.full(this.down, S[0], { uTex: { tex: F.t }, uPx: px(F), uCut: 0 }); this.full(this.down, S[1], { uTex: { tex: S[0].t }, uPx: px(S[0]), uCut: 0 }); this.full(this.up, S[2], { uTex: { tex: S[1].t }, uPx: px(S[1]) });
    this.full(this.down, B[0], { uTex: { tex: F.t }, uPx: px(F), uCut: s.cut ?? 1.1 }); for (let i = 1; i < B.length; i++) this.full(this.down, B[i], { uTex: { tex: B[i - 1].t }, uPx: px(B[i - 1]), uCut: 0 });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = B.length - 1; i > 0; i--) this.full(this.up, B[i - 1], { uTex: { tex: B[i].t }, uPx: px(B[i]) }); gl.disable(gl.BLEND);
    this.full(this.last, null, { uTex: { tex: F.t }, uBloom: { tex: B[0].t }, uSoft: { tex: S[2].t }, uExp: s.exposure, uGlow: s.glow, uLens: s.lens ?? 1, uTop: s.top ?? 0.8, uRes: [w, h], uFlash: s.flash || [1, 1, 1, 0] });
  }
  destroy() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
const min4 = gl => Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
export { LAMPS, PUSH };
export const known = name => name in SHAPES;
