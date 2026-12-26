// The camera and the light: WebGL 2, and nothing else. Every metal is lit as metal: a lamp that throws shadows, a cool
// light from the side, the furnace below, the lantern you carry, and a room to reflect (a tall window, the glow of the
// fire). Brushed faces catch the light along their brushing, which is what makes a turned wheel shimmer. Far wheels sink
// into the haze. Then a macro lens: what is near the dial is sharp and the rest melts, bright metal blooms, and the
// weather sits on the glass in front (beads and trickles of rain, frost, mist you can wipe away with the pointer).

import { STRIDE, I, clamp, rngOf } from './metal.js';

export const MATS = 23;
// one broken pixel (not a number) must never reach the glow, which would spread it into a black blot; told by its bits, as a fast compiler drops isnan()
const CLEAN = `
float pw(float x, float p) { return pow(max(x, 1e-6), p); }
bool broken(vec3 c) { return any(equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))); }
vec3 whole(vec3 c) { return broken(c) ? vec3(0.0) : clamp(c, 0.0, 6e4); }
vec3 tap(sampler2D t, vec2 q) { return whole(texture(t, q).rgb); }
`;
const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n' + CLEAN;
const NOISE = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 41.7)); }
uniform sampler2D uGrain;   // chance numbers, looked up: far cheaper than working them out four at a time
float noise(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uGrain, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, 0.0).r; }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; } return s; }
`;
const HAZE = `
uniform vec3 uHaze[4]; uniform vec4 uSun; uniform vec2 uView; uniform float uT, uFlash;
vec3 haze(vec2 q) {   // q: -1..1 across, up; what is behind it all
  float y = q.y * 0.5 + 0.5; vec3 c = mix(uHaze[0], uHaze[1], smoothstep(0.0, 0.55, y)); c = mix(c, uHaze[2], smoothstep(0.45, 1.05, y));
  vec2 d = (q - uSun.xy) * vec2(uView.x / uView.y, 1.0); float r = length(d);
  c += uHaze[3] * (uSun.z * exp(-r * r * 2.2) + 0.55 * uSun.z * exp(-r * 1.6));
  float s = fbm(vec2(q.x * 1.5 * uView.x / uView.y - uT * 0.018, q.y * 1.7 - uT * 0.03)); c *= 0.62 + 0.8 * s;
  return c * (1.0 + uFlash * 1.6);
}`;
const VERT = HEAD + `invariant gl_Position;
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aU; layout(location = 3) in float aM;
uniform mat4 uVP, uMdl; uniform vec3 uTwist; out vec3 vP, vN, vU; flat out int vM;
void main() {
  vec3 p = aP, n = aN; if (uTwist.z > uTwist.y) { float a = uTwist.x * (1.0 - clamp((length(p.xy) - uTwist.y) / (uTwist.z - uTwist.y), 0.0, 1.0)); mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)); p.xy = r * p.xy; n.xy = r * n.xy; }
  vec4 w = uMdl * vec4(p, 1.0); vP = w.xyz; vN = mat3(uMdl) * n; vU = aU; vM = int(aM + 0.5); gl_Position = uVP * w;
}`;
const FRAG = HEAD + NOISE + HAZE + `
in vec3 vP, vN, vU; flat in int vM; out vec4 o;
uniform vec4 uA[${MATS}], uB[${MATS}]; uniform vec3 uEye, uKey, uKeyC, uRimC, uFireC, uWin, uAmb[3]; uniform vec4 uPt[4]; uniform vec3 uPc[4];
uniform mat4 uSh; uniform highp sampler2DShadow uShadow; uniform sampler2D uDial; uniform float uFogK, uWet, uSnow, uGlow, uHot; uniform vec3 uEnamel, uTint;
const float PI = 3.14159265;
float box(float v, float e, float s) { return smoothstep(e + s, e - s, abs(v)); }
vec3 env(vec3 d, float r) {
  vec3 c = mix(uAmb[0], uAmb[1], smoothstep(-0.95, 0.2, d.y)); c = mix(c, uAmb[2], smoothstep(-0.05, 1.0, d.y));
  const vec3 w = normalize(vec3(-0.52, 0.6, 0.62)), wx = normalize(vec3(0.62, 0.0, 0.52)); vec3 wy = cross(w, wx); float f = dot(d, w), s = 0.05 + r * 0.95; vec2 p = vec2(dot(d, wx), dot(d, wy)) / max(f, 0.06);
  float b = box(p.x, 0.62, s) * box(p.y, 0.78, s) * smoothstep(0.02, 0.3, f), bar = (1.0 - 0.75 * box(p.x, 0.035, 0.03 + r * 0.5) * (1.0 - r)) * (1.0 - 0.75 * box(abs(p.y) - 0.27, 0.03, 0.03 + r * 0.5) * (1.0 - r));
  c += uWin * b * bar / (1.0 + r * 1.2);
  c += uRimC * 0.6 * box(d.x - 0.78, 0.1, 0.06 + r * 0.6) * box(d.y - 0.1, 0.6, 0.2 + r) / (1.0 + r);
  float fy = (d.y + 0.72) / (0.22 + r * 0.6); c += uFireC * exp(-fy * fy) * (0.75 + 0.25 * d.x) / (1.0 + r * 0.6);
  return c;
}
vec3 bump(vec3 N, float h, float k) { vec3 a = dFdx(vP), b = dFdy(vP), r1 = cross(b, N), r2 = cross(N, a); float det = dot(a, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * N - k * g); }
vec3 grad(vec3 N, float h) { vec3 a = dFdx(vP), b = dFdy(vP), r1 = cross(b, N), r2 = cross(N, a); float det = dot(a, r1); return sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); }
float shade(vec3 N) {
  vec4 s = uSh * vec4(vP + N * 0.035, 1.0); vec3 p = s.xyz * 0.5 + 0.5; if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float k = 0.0, e = 1.6 / 2048.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) k += texture(uShadow, vec3(p.xy + vec2(i, j) * e, p.z - 0.0012)); return k / 9.0;
}
vec3 V, N0, TT, BB; float ax, ay; vec3 F0, dif;
vec3 light(vec3 N, vec3 L, vec3 c) {
  float nl = max(dot(N, L), 0.0); if (nl <= 0.0) return vec3(0); vec3 H = normalize(V + L); float nv = max(dot(N, V), 0.08), nh = max(dot(N, H), 0.0), t = dot(TT, H) / ax, b = dot(BB, H) / ay, q = t * t + b * b + nh * nh, D = 1.0 / (PI * ax * ay * q * q), G = 0.5 / mix(2.0 * nl * nv, nl + nv, 0.5 * (ax + ay)); vec3 F = F0 + (1.0 - F0) * pw(1.0 - max(dot(V, H), 0.0), 5.0);
  return c * nl * (dif / PI + min(D * G, 24.0) * F);
}
void main() {
  vec4 A = uA[vM], B = uB[vM]; vec3 base = A.rgb, N = normalize(vN); V = normalize(uEye - vP); if (dot(N, V) < 0.0 && B.y > 11.5 && B.y < 12.5) N = -N; N0 = N;
  float rough = A.a, met = B.x, an = 0.0, coat = 0.0, glow = B.w; int pat = int(B.y + 0.5); float sc = B.z; vec3 T = normalize(abs(N.x) < 0.9 ? cross(N, vec3(1, 0, 0)) : cross(N, vec3(0, 1, 0)));
  float far = max(0.0, -vP.z - 0.9), fog = 1.0 - exp(-far * uFogK), r = length(vU.xy), tar = fbm(vU.xy * 1.7 + float(vM) * 3.0 + vU.z), scr = noise(vec2(vU.x * 3.0 + vU.y * 2.0, (vU.y - vU.x) * 70.0)); vec3 extra = vec3(0);
  if (pat == 1) {   // turned on the lathe: brushed in circles
    vec3 g = grad(N, r); if (dot(g, g) > 1e-16) { T = normalize(cross(N, g)); an = 0.85; } float s = noise(vec2(r * 95.0, 3.0)) * 0.6 + noise(vec2(r * 31.0, 9.0)) * 0.4; base *= 0.86 + 0.26 * s; float a = atan(vU.y, vU.x); N = normalize(N + T * (noise(vec2(a * 40.0, r * 3.0)) - 0.5) * 0.05);
    float e = abs(fract(r * 1.0 + 0.12) - 0.5) - 0.012; base *= 1.0 - 0.45 * smoothstep(0.012, 0.0, abs(e)) * step(0.3, r);
  } else if (pat == 2) {   // Geneva stripes
    float x = (vU.x * 0.8 + vU.y * 0.6) * sc, s = fract(x) - 0.5; vec3 g = normalize(vec3(0.8, 0.6, 0.0)); N = normalize(N + g * s * 0.42); T = normalize(cross(N, g)); an = 0.7; base *= 0.88 + 0.24 * noise(vec2(x * 40.0, 1.0));
  } else if (pat == 3) {   // perlage: small overlapping circles, each brushed round
    vec2 p = vU.xy * sc, c = floor(p); vec2 best = vec2(0); float hi = -1.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 k = c + vec2(i, j), q = p - k - 0.5; if (length(q) < 0.78) { float pr = k.x + k.y * 7.0; if (hi < -0.5 || pr > hi) { hi = pr; best = q; } } } float l = length(best) + 1e-4; T = normalize(vec3(-best.y, best.x, 0.0) / l + N * 0.001); an = 0.8; base *= 0.82 + 0.25 * noise(vec2(l * 26.0, 2.0)) + 0.1 * smoothstep(0.6, 0.78, l);
  } else if (pat == 4) {   // the dial: enamel over a sunburst cut by the engine-turner, with gold let into it
    vec2 q = vU.xy / 3.6; vec4 d = texture(uDial, q * 0.5 + 0.5); float a = atan(vU.y, vU.x), w = sin(a * 72.0 + 0.9 * sin(r * 11.0)) * smoothstep(0.7, 2.6, r) * smoothstep(2.9, 2.84, r) * 0.55;
    N = bump(N, w * 0.006 + d.r * 0.03, 0.8); float g = smoothstep(0.35, 0.65, d.g); met = mix(0.75, 1.0, g); base = mix(uEnamel * (0.8 + 0.2 * w) * (0.62 + 0.38 * smoothstep(0.0, 2.9, r)), uA[2].rgb, g); base = mix(base, uEnamel * 0.25, d.b * (1.0 - g)); rough = mix(0.42, 0.3, g); coat = 0.5 * (1.0 - g); extra = uA[2].rgb * g * (uGlow * 0.5 + 0.045);
  } else if (pat == 5) {   // ruby: dark at the rim, a fire inside where the light comes through
    vec3 rf = refract(-V, N, 0.6); float th = pw(dot(N, V), 1.5); extra = base * (0.15 + 1.3 * th) * env(-rf * vec3(1, 1, -1), 0.25) * 1.4 + base * 0.12; met = 0.0; base *= 0.15; coat = 1.0; rough = 0.2;
  } else if (pat == 6) { coat = 1.0; base *= 0.5 + 0.35 * smoothstep(0.2, 0.9, dot(N, V)); met = 0.25; if (sc > 0.0) { float c = noise(vU.xy * sc) + 0.5 * noise(vU.yz * sc * 2.0); base *= 0.75 + 0.35 * c; } }
  else if (pat == 7) {   // beaten copper
    vec2 p = vU.xy * sc, c = floor(p); float d1 = 9.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 k = c + vec2(i, j), q = k + 0.2 + 0.6 * hash2(k) - p; d1 = min(d1, dot(q, q)); } N = bump(N, d1, 0.06 / sc * 3.0); base = mix(base, vec3(0.2, 0.42, 0.36), 0.35 * smoothstep(0.62, 0.8, tar));
  } else if (pat == 8) { float s = sin(vU.y * sc + 2.0 * abs(vU.x) * sc); base *= 0.8 + 0.25 * s; N = bump(N, s * 0.01, 1.0); }   // feathers and scales, engraved
  else if (pat == 9) { base *= 0.8 + 0.5 * tar; }
  else if (pat == 12) { float e = fract(vU.x * sc + abs(vU.y) * sc * 1.4); base = mix(base, base.gbr * 1.2, 0.35 * noise(vU.xy * 3.0)); base *= 0.75 + 0.35 * smoothstep(0.0, 0.2, e); coat = 1.0; base *= 0.7; }
  if (met > 0.5 && pat != 4) { base *= mix(vec3(1), vec3(0.62, 0.5, 0.42), 0.55 * smoothstep(0.48, 0.78, tar)); rough = clamp(rough + 0.16 * (tar - 0.4) + 0.05 * scr, 0.12, 0.95); }
  // the weather on the metal: beads of water, rime that settles on whatever faces up
  if (uWet > 0.01 && N0.z > 0.3 && vP.z > -3.0) { vec2 p = vP.xy * 5.5, c = floor(p), h = hash2(c + floor(vP.z * 3.0)), q = fract(p) - 0.5 - (h - 0.5) * 0.5; float rr = 0.1 + 0.2 * h.x, d = length(q) / rr; if (h.y < uWet * 0.7 && d < 1.0) { N = normalize(N + vec3(q / rr, 0.0) * 1.1 * d); rough = 0.1; coat = 1.0; an *= 0.2; base *= 0.8; } rough *= 1.0 - 0.3 * uWet; }
  if (uSnow > 0.01 && vP.z > -5.0) { float s = fbm(vP.xy * 2.3 + vP.z) + 0.55 * max(N0.y, 0.0) + 0.12 * N0.z, k = smoothstep(1.02 - 0.42 * uSnow, 1.2 - 0.36 * uSnow, s) * (pat == 4 ? 0.0 : 1.0); float sp = step(0.985, hash(floor(vP.xy * 90.0))); base = mix(base, vec3(0.8, 0.88, 0.96), k * 0.9); met = mix(met, 0.0, k * 0.9); rough = mix(rough, 0.75, k); an *= 1.0 - k; extra *= 1.0 - k; extra += sp * k * 0.25; coat *= 1.0 - k; }
  base *= uTint; T = normalize(T - N * dot(T, N)); TT = T; BB = cross(N, T); float al = max(rough * rough, 0.012); ax = al * (1.0 - 0.72 * an); ay = min(1.0, mix(al, rough * 0.95, an)); F0 = mix(vec3(0.045), base, met); dif = base * (1.0 - met);
  float sh = fog > 0.9 ? 1.0 : shade(N0); vec3 c = light(N, uKey, uKeyC * sh) + light(N, normalize(vec3(0.86, 0.16, 0.42)), uRimC) + light(N, normalize(vec3(0.12, -0.9, 0.34)), uFireC * 1.3);
  for (int i = 0; i < 4; i++) { if (uPt[i].w <= 0.0) continue; vec3 d = uPt[i].xyz - vP; float q = dot(d, d); c += light(N, d / sqrt(q), uPc[i] / (0.35 + q * uPt[i].w)); }
  vec3 R = reflect(-V, N), e = vec3(0); float er = rough;
  if (an > 0.05) { for (int i = -1; i <= 1; i++) e += env(reflect(-V, normalize(N + BB * float(i) * 0.3 * an)), min(1.0, rough + 0.12)); e /= 3.0; } else e = env(R, er);
  float nv = max(dot(N, V), 0.0), fr = pw(1.0 - nv, 5.0), deep = 0.42 + 0.58 * smoothstep(-2.4, 0.4, vP.z), occ = deep * (0.45 + 0.55 * sh);
  c += e * (F0 + (max(vec3(1.0 - rough), F0) - F0) * fr) * occ + dif * env(N, 1.0) * occ * 0.9;
  if (coat > 0.0) c += coat * env(reflect(-V, mix(N, N0, 0.6)), 0.06) * (0.04 + 0.9 * fr) * occ;
  c += extra * (0.4 + 0.6 * occ) + (glow > 0.0 ? A.rgb * glow * (0.35 + 0.65 * nv) * (0.25 + uGlow) : vec3(0)) + vec3(1.0, 0.3, 0.05) * uHot * (0.12 + 0.5 * fr + 0.5 * pw(1.0 - abs(N0.z), 0.7));
  vec2 q = gl_FragCoord.xy / uView * 2.0 - 1.0; if (fog > 0.003) c = mix(c, haze(q), fog);
  o = vec4(min(whole(c), 40.0), (vP.z + 14.0) / 18.0);
}`;
const FULL = HEAD + 'out vec2 u; void main() { u = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(u * 2.0 - 1.0, 0.0, 1.0); }';
const BACK = HEAD + NOISE + HAZE + `in vec2 u; out vec4 o; uniform float uStars; void main() { vec2 q = u * 2.0 - 1.0; vec3 c = haze(q); vec2 g = floor(u * uView / 5.0); float h = hash(g); if (uStars > 0.0 && h > 0.9965) c += uStars * smoothstep(-0.2, 0.9, q.y) * vec3(0.8, 0.9, 1.0) * (0.4 + 0.6 * sin(uT * 1.3 + h * 9000.0)) * smoothstep(1.7, 0.3, length(fract(u * uView / 5.0) * 5.0 - 2.5)); o = vec4(c, 0.0); }`;
const SHV = HEAD + `invariant gl_Position; layout(location = 0) in vec3 aP; uniform mat4 uVP, uMdl; uniform vec3 uTwist; void main() { vec3 p = aP; if (uTwist.z > uTwist.y) { float a = uTwist.x * (1.0 - clamp((length(p.xy) - uTwist.y) / (uTwist.z - uTwist.y), 0.0, 1.0)); mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)); p.xy = r * p.xy; } vec4 w = uMdl * vec4(p, 1.0); gl_Position = uVP * w; }`;
const SHF = HEAD + 'out vec4 o; void main() { o = vec4(0); }';
// loose things: motes, sparks, steam, flakes of snow, foil petals and leaves, drops, stars
const DUSTV = HEAD + `layout(location = 0) in vec4 aP; layout(location = 1) in vec4 aC; layout(location = 2) in vec2 aK; uniform mat4 uVP; uniform float uPx; out vec4 vC; flat out vec2 vK; flat out float vB;
void main() { vec4 p = uVP * vec4(aP.xyz, 1.0); gl_Position = p; float b = clamp((abs(aP.z - 0.4) - 0.8) * 0.05, 0.0, 0.3), s = aP.w; if (aK.x > 1.5 && aK.x < 2.5) b = 0.0; gl_PointSize = clamp((s + b) * uPx / p.w, 1.5, 900.0); vB = b / (s + b); vC = aC * (s * s) / ((s + b) * (s + b) * 0.8 + s * s * 0.2); vK = aK; }`;
const DUSTF = HEAD + NOISE + `in vec4 vC; flat in vec2 vK; flat in float vB; out vec4 o; uniform float uT;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y; float ca = cos(vK.y), sa = sin(vK.y); vec2 p = mat2(ca, sa, -sa, ca) * q; float r = length(q), a = 0.0, k = vK.x, e = 0.06 + vB; vec3 c = vC.rgb; if (r > 1.0) discard;
  if (k < 0.5) a = smoothstep(1.0, 0.15, r); else if (k < 1.5) a = exp(-r * r * 9.0) + 1.6 * exp(-r * r * 60.0);
  else if (k < 2.5) { float n = fbm(p * 1.6 + vK.y * 3.0); a = smoothstep(1.0, 0.1, r + (n - 0.5) * 0.9) * (0.5 + n); }
  else if (k < 3.5) { float g = atan(p.y, p.x), s = abs(sin(g * 3.0)); a = max(smoothstep(0.16 + vB, 0.0, s * r) * smoothstep(1.0, 0.85 - vB, r), smoothstep(0.3, 0.2, r)); a *= 0.75; a += 0.5 * smoothstep(0.12, 0.0, abs(r - 0.55)) * step(0.6, fract(g * 0.955 + 0.25)); a = min(a, 1.0) * smoothstep(1.0, 0.9, r); }
  else if (k < 4.5) { p.y /= 0.45 + 0.5 * abs(sin(vK.y * 1.7)); float w = 0.62 * sqrt(max(0.0, 1.0 - p.x * p.x)) * (1.0 - 0.45 * p.x); a = smoothstep(e, -e, abs(p.y) - w); c *= 0.7 + 0.7 * smoothstep(-0.6, 0.6, p.y) + 0.8 * smoothstep(0.07, 0.0, abs(p.y)); }
  else { p.x *= 2.6; a = smoothstep(1.0, 0.2, length(p)); }
  a *= vC.a; o = vec4(whole(c * a), a * step(1.5, k)); }`;
const DOWN = HEAD + `in vec2 u; out vec4 o; uniform sampler2D uTex; uniform vec2 uPix; uniform float uFirst; void main() { vec4 c = vec4(0); for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2.0 - 1.0; vec4 s = texture(uTex, u + d * uPix); s.rgb = whole(s.rgb); if (uFirst > 0.5) { float l = max(s.r, max(s.g, s.b)); s.rgb *= smoothstep(0.9, 2.6, l) / (1.0 + l * 0.12); } c += s; } o = c * 0.25; }`;
const UP = HEAD + `in vec2 u; out vec4 o; uniform sampler2D uTex, uAdd; uniform vec2 uPix; void main() { vec3 c = vec3(0); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) c += tap(uTex, u + vec2(i, j) * uPix) * float((2 - abs(i)) * (2 - abs(j))); o = vec4(c / 16.0 + tap(uAdd, u), 1.0); }`;
// half size: how hidden each place is from the room (r), from the heights around it
const CORNER = HEAD + NOISE + `in vec2 u; out vec4 o; uniform sampler2D uTex; uniform vec2 uR; void main() { float z = texture(uTex, u).a * 18.0 - 14.0, a = 0.0, t = hash(gl_FragCoord.xy) * 6.283; if (z < -9.0) { o = vec4(1); return; } for (int i = 0; i < 12; i++) { float f = (float(i) + 0.5) / 12.0, g = t + float(i) * 2.399; vec2 d = vec2(cos(g), sin(g)) * sqrt(f); float h = texture(uTex, u + d * uR).a * 18.0 - 14.0 - z; a += clamp((h - 0.05) * 1.5, 0.0, 1.0) * smoothstep(3.2, 0.8, h) * (1.15 - 0.6 * sqrt(f)); } o = vec4(1.0 - a / 12.0 * 0.95); }`;
const SOFT = HEAD + `in vec2 u; out vec4 o; uniform sampler2D uTex, uOcc; uniform vec2 uR, uPix; uniform float uFocus;
float coc(float a) { float z = a * 18.0 - 14.0; return clamp((abs(z - uFocus) - 0.95) * 0.2, 0.0, 1.0); }
void main() { vec4 m = texture(uTex, u); float cm = coc(m.a), w = 1.0; vec3 c = whole(m.rgb); for (int i = 1; i < 30; i++) { float f = sqrt(float(i) / 30.0), g = float(i) * 2.39996; vec2 d = vec2(cos(g), sin(g)) * f; vec4 s = texture(uTex, u + d * uR * max(cm, 0.12)); s.rgb = whole(s.rgb); float cs = coc(s.a), k = s.a > m.a + 0.02 ? smoothstep(f * cm - 0.12, f * cm + 0.12, cs) : 1.0; k *= 1.0 + 0.25 * min(6.0, dot(s.rgb, vec3(0.33))); c += s.rgb * k; w += k; }
  float a = 0.0; for (int i = 0; i < 16; i++) a += texture(uOcc, u + (vec2(i & 3, i >> 2) - 1.5) * uPix).r; o = vec4(c / w, a / 16.0); }`;
const LAST = HEAD + NOISE + `in vec2 u; out vec4 o; uniform sampler2D uTex, uSoft, uBloom, uWipe; uniform vec2 uView; uniform float uT, uFocus, uRain, uFrost, uMist, uFlash, uDim, uDust, uCss; uniform vec3 uMistC, uGrade;
// beads on the glass: a slope to look through, and how much of a bead it is
vec3 beads(vec2 p, float n, float t, float keep) { p *= n; vec2 c = floor(p), h = hash2(c + n), q = fract(p) - 0.5 - (h - 0.5) * 0.55; float l = fract(t * 0.05 * (0.5 + h.x) + h.y), r = (0.09 + 0.2 * h.x * h.x) * smoothstep(0.0, 0.12, l) * smoothstep(1.0, 0.8, l) * step(h.y, keep); float d = length(q * vec2(1.0, 0.88)); return r < 0.02 ? vec3(0) : vec3(q / r, 1.0) * smoothstep(r, r * 0.72, d); }
vec3 runs(vec2 p, float n, float t) { p.x *= n; float c = floor(p.x), h = hash(vec2(c, n)), s = t * (0.09 + 0.11 * h) + h * 11.0, k = floor(s), f = fract(s); float hk = hash(vec2(c, k)); if (hk > 0.55 * uRain) return vec3(0); f = f * f * (1.0 + 0.6 * sin(f * 19.0 + h * 9.0) * f * (1.0 - f)); float y = 1.12 - f * 1.3, wob = 0.16 * sin(p.y * 13.0 + h * 40.0) + 0.1 * sin(p.y * 29.0 + hk * 20.0); vec2 q = vec2(fract(p.x) - 0.5 - (hk - 0.5) * 0.3 - wob, (p.y - y) * n); float r = 0.17, d = length(q * vec2(1.0, q.y > 0.0 ? 0.55 : 1.0)); vec3 v = vec3(q / r * vec2(1.0, 0.6), 1.0) * smoothstep(r, r * 0.7, d); float tr = smoothstep(0.075, 0.03, abs(q.x)) * step(0.0, q.y) * smoothstep(0.55 * n, 0.0, q.y); return v + (1.0 - v.z) * vec3(q.x / 0.075 * 0.6, 0.0, 0.55) * tr; }
vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 asp = vec2(uView.x / uView.y, 1.0), p = u * asp, off = vec2(0); float wipe = texture(uWipe, vec2(u.x, 1.0 - u.y)).r, bead = 0.0;
  if (uRain > 0.0) { vec3 b = beads(p, 11.0, uT, uRain * 0.5) + beads(p + 0.37, 23.0, uT * 0.7, uRain * 0.6), r = runs(p, 13.0, uT); b = r.z > 0.1 ? r : b; off = b.xy * min(b.z, 1.0) * 0.032; bead = min(b.z, 1.0); }
  float frost = 0.0, fern = 0.0; if (uFrost > 0.0) { vec2 e = min(u, 1.0 - u) * asp; float d = min(e.x, e.y) - 0.1 * smoothstep(0.3, 0.0, length(e)), n = fbm(p * 4.0); vec2 q = p * 5.0 + 1.6 * vec2(fbm(p * 3.0 + 4.0), fbm(p * 3.0 + 9.0)); float r1 = 1.0 - abs(2.0 * noise(q * 2.3) - 1.0), r2 = 1.0 - abs(2.0 * noise(q * 6.1 + 3.0) - 1.0); fern = 0.55 * pw(r1, 5.0) + 0.45 * pw(r2, 4.0) + 0.8 * step(0.985, hash(floor(p * 260.0))); frost = smoothstep(0.06, -0.03, d - 0.08 * n - 0.03 * fern) * uFrost * (1.0 - wipe * 0.95); off += frost * (vec2(noise(p * 90.0), noise(p * 90.0 + 7.0)) - 0.5) * 0.008; }
  vec2 v = u + off; vec4 s = texture(uTex, v), b = texture(uSoft, v); b.rgb = whole(b.rgb); s.rgb = broken(s.rgb) ? b.rgb : s.rgb; float z = s.a * 18.0 - 14.0, k = smoothstep(0.02, 0.3, clamp((abs(z - uFocus) - 0.95) * 0.2, 0.0, 1.0)), mist = uMist * (1.0 - wipe) * (0.72 + 0.5 * fbm(p * 2.2 + uT * 0.02)); vec2 ce = (u - vec2(0.5, 0.57)) * asp; mist *= 0.55 + 0.45 * smoothstep(0.25, 0.7, length(ce));
  vec3 bl = tap(uBloom, v), c = mix(s.rgb, b.rgb, clamp(max(k, max(mist * 1.3, frost * 0.8)), 0.0, 1.0)) * mix(1.0, b.a, 0.92); c += bl * (0.16 + 0.3 * mist);
  c = mix(c, uMistC, clamp(mist * 0.5, 0.0, 0.7)); c = mix(c, vec3(0.5, 0.62, 0.8) * (0.2 + 0.8 * dot(uMistC, vec3(0.5))) * (0.4 + 0.9 * fern), frost * 0.6); c += bead * uMistC * 0.12 * smoothstep(-0.2, 1.0, off.y * 40.0); c *= 1.0 - 0.28 * bead * smoothstep(0.0, 1.0, -off.y * 40.0);
  c = mix(c, uMistC, uDust * (0.45 + 0.55 * fbm(p * 1.6 - vec2(uT * 0.12, 0.0)))); c *= uGrade;
  vec2 w = u - 0.5; c *= 1.0 - 0.75 * dot(w, w); c *= 1.0 - 0.62 * smoothstep(0.84, 0.95, u.y) * smoothstep(0.18, 0.3, abs(w.x)); c *= 1.0 - 0.5 * smoothstep(0.17, 0.0, u.y) * uDim; c *= 1.0 - 0.42 * smoothstep(0.86, 1.0, u.y) * uDim; c = film(whole(c) * 0.74); c = pow(c, vec3(1.0 / 2.2)); c += (hash(gl_FragCoord.xy + fract(uT) * 91.0) - 0.5) * 0.018; o = vec4(c, 1.0);
}`;

function persp(f, asp, n, r, dx, dy) { return [f / asp, 0, 0, 0, 0, f, 0, 0, -dx, -dy, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]; }
function view(eye, at) { let z = eye.map((v, i) => v - at[i]); const l = Math.hypot(...z); z = z.map(v => v / l); let x = [z[2], 0, -z[0]]; const m = Math.hypot(...x); x = x.map(v => v / m); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], d = a => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]; }
const prod = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };

/** Corners that are the same in every way are kept once, and the triangles say which they use. */
function share(v) {
  const N = v.length / STRIDE, bits = new Uint32Array(v.buffer), order = new Uint32Array(N), size = 2 ** Math.ceil(Math.log2(N * 2 + 2)), slot = new Int32Array(size).fill(-1); let k = 0;
  for (let i = 0; i < N; i++) {
    const a = i * STRIDE; let h = 0; for (let j = 0; j < STRIDE; j++) h = Math.imul(h ^ bits[a + j], 0x9e3779b1) ^ (h >>> 15); h = (h ^ (h >>> 13)) & (size - 1);
    for (;; h = (h + 1) & (size - 1)) { const q = slot[h]; if (q < 0) { slot[h] = k; if (k !== i) v.copyWithin(k * STRIDE, a, a + STRIDE); order[i] = k++; break; } let j = 0; while (j < STRIDE && bits[q * STRIDE + j] === bits[a + j]) j++; if (j === STRIDE) { order[i] = q; break; } }
  }
  return { data: v.slice(0, k * STRIDE), order, n: N };
}

export class Forge {
  static supported() { try { const g = document.createElement('canvas').getContext('webgl2'); const ok = !!g && !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); g?.getExtension('WEBGL_lose_context')?.loseContext(); return ok; } catch { return false; } }
  constructor(canvas) {
    const g = this.g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw new Error('no WebGL 2');
    this.canvas = canvas; this.shapes = []; this.list = []; this.pts = new Float32Array(900 * STRIDE); this.dial = null; this.setup();
  }
  setup() {
    const g = this.g; if (!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'))) throw new Error('no float targets'); g.getExtension('OES_texture_float_linear');
    const make = (v, f) => { const p = g.createProgram(), sh = [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); return h; }); g.linkProgram(p); return { p, sh, u: {} }; };
    this.prog = { metal: make(VERT, FRAG), shadow: make(SHV, SHF), back: make(FULL, BACK), dust: make(DUSTV, DUSTF), down: make(FULL, DOWN), up: make(FULL, UP), corner: make(FULL, CORNER), soft: make(FULL, SOFT), last: make(FULL, LAST) };
    for (const [k, q] of Object.entries(this.prog)) { if (!g.getProgramParameter(q.p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(k + ': ' + q.sh.map(h => g.getShaderInfoLog(h)).join('') + g.getProgramInfoLog(q.p)); for (let i = 0, n = g.getProgramParameter(q.p, g.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = g.getActiveUniform(q.p, i); q.u[a.name.replace('[0]', '')] = g.getUniformLocation(q.p, a.name); } }
    this.none = g.createVertexArray(); this.black = this.lastSh = null;
    const r = rngOf(77); this.grain = g.createTexture(); g.activeTexture(g.TEXTURE7); g.bindTexture(g.TEXTURE_2D, this.grain); g.texImage2D(g.TEXTURE_2D, 0, g.R8, 256, 256, 0, g.RED, g.UNSIGNED_BYTE, Uint8Array.from({ length: 65536 }, () => r() * 256)); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.activeTexture(g.TEXTURE0);   // unit 7 is kept for it
    for (const q of Object.values(this.prog)) if (q.u.uGrain) { g.useProgram(q.p); g.uniform1i(q.u.uGrain, 7); }
    this.shTex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.shTex); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, 2048, 2048); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]]) g.texParameteri(g.TEXTURE_2D, k, v);
    this.shFb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.shFb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.shTex, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE);
    this.dialTex = this.texture(g.RGBA8, 4, 4, true); this.wipeTex = this.texture(g.RGBA8, 4, 4);
    this.dustVao = g.createVertexArray(); g.bindVertexArray(this.dustVao); this.dustBuf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.dustBuf); g.bufferData(g.ARRAY_BUFFER, this.pts.byteLength, g.DYNAMIC_DRAW); [[4, 0], [4, 16], [2, 32]].forEach(([n, o], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 40, o); });
    for (const m of this.shapes) this.upload(m); if (this.dial) this.setDial(this.dial); this.W = 0;
  }
  texture(fmt, w, h, mips) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); if (!mips) g.texImage2D(g.TEXTURE_2D, 0, fmt, w, h, 0, g.RGBA, fmt === g.RGBA8 ? g.UNSIGNED_BYTE : g.HALF_FLOAT, null); else g.texImage2D(g.TEXTURE_2D, 0, fmt, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mips ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (mips) g.generateMipmap(g.TEXTURE_2D); return t; }
  target(w, h) { const g = this.g, tex = this.texture(g.RGBA16F, w, h), fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0); return { tex, fb, w, h }; }
  /** Hands a Shape over to the graphics card. */
  shape(s) { const m = { ...share(new Float32Array(s.v)), reach: s.reach }; this.shapes.push(m); this.upload(m); return m; }
  upload(m) { const g = this.g; m.vao = g.createVertexArray(); g.bindVertexArray(m.vao); m.buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, m.buf); g.bufferData(g.ARRAY_BUFFER, m.data, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.order, g.STATIC_DRAW); [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([n, o], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 40, o); }); g.bindVertexArray(null); }
  setDial(c) { const g = this.g; this.dial = c; g.bindTexture(g.TEXTURE_2D, this.dialTex); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, c); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.generateMipmap(g.TEXTURE_2D); const a = g.getExtension('EXT_texture_filter_anisotropic'); if (a) g.texParameterf(g.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
  setWipe(c) { const g = this.g; g.bindTexture(g.TEXTURE_2D, this.wipeTex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, c); }
  size(w, h) {
    if (w === this.W && h === this.H) return; const g = this.g; this.W = w; this.H = h; for (const t of [this.sharp, this.occ, this.soft, ...(this.mips || [])]) if (t) { g.deleteTexture(t.tex); g.deleteFramebuffer(t.fb); } if (this.msC) { g.deleteRenderbuffer(this.msC); g.deleteRenderbuffer(this.msD); g.deleteFramebuffer(this.ms); }
    const n = Math.min(4, g.getInternalformatParameter(g.RENDERBUFFER, g.RGBA16F, g.SAMPLES)?.[0] || 0); this.ms = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.ms); this.msC = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, this.msC); g.renderbufferStorageMultisample(g.RENDERBUFFER, n, g.RGBA16F, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, this.msC); this.msD = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, this.msD); g.renderbufferStorageMultisample(g.RENDERBUFFER, n, g.DEPTH_COMPONENT24, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, this.msD);
    const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1); this.sharp = this.target(w, h); this.occ = this.target(a, b); this.soft = this.target(a, b); this.mips = []; for (let i = 0, x = a, y = b; i < 5; i++, x = Math.max(2, x >> 1), y = Math.max(2, y >> 1)) this.mips.push(this.target(x, y));
  }
  /** Where the camera stands and what it looks at; px is how many canvas pixels a unit is at the dial; mid the dial's middle on the canvas. */
  aim(eye, at, px, mid) { const d = Math.hypot(...eye.map((v, i) => v - at[i])), f = 2 * px * d / this.H; this.eye = eye; this.vp = prod(persp(f, this.W / this.H, 3, 60, mid[0] / this.W * 2 - 1, 1 - mid[1] / this.H * 2), view(eye, at)); this.px = px * d; }
  /** Where a point of the world lands on the canvas, in canvas pixels. */
  spot([x, y, z = 0]) { const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * this.W, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * this.H, w]; }
  add(shape, m = I(), o = {}) { this.list.push({ shape, m, o }); }

  /** One picture. s: everything about the light and the glass; dust: how many loose things are in this.pts. */
  frame(s, dust) {
    const g = this.g, { W, H, list } = this; if (g.isContextLost()) { this.list = []; return; } const P = this.prog, use = q => { g.useProgram(q.p); return q.u; }, seen = list.filter(({ shape, m }) => { const [x, y, w] = this.spot([m[12], m[13], m[14]]), k = Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10])), r = shape.reach * k * this.px / w * 1.1; return x > -r && x < W + r && y > -r && y < H + r; });
    // shadows
    const L = s.key, hw = s.reach, lv = view([L[0] * 12, L[1] * 12, L[2] * 12], [0, 0, 0]), hh = 6.4, sh = prod([1 / hw, 0, 0, 0, 0, 1 / hh, 0, 0, 0, 0, -1 / 12, 0, 0, 0, -1, 1], lv);
    // (cast afresh every other frame while it runs: nothing here moves far in a sixtieth of a second)
    const again = !s.live || !this.lastSh || (this.odd = !this.odd); if (again) this.lastSh = sh; const cast = this.lastSh; let u;
    g.enable(g.DEPTH_TEST); g.depthMask(true); g.disable(g.BLEND); if (again) { g.bindFramebuffer(g.FRAMEBUFFER, this.shFb); g.viewport(0, 0, 2048, 2048); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 3); u = use(P.shadow); g.uniformMatrix4fv(u.uVP, false, sh);
    for (const { shape, m, o } of list) if (!o.far && m[14] > -4) { g.uniformMatrix4fv(u.uMdl, false, m); g.uniform3fv(u.uTwist, o.twist || [0, 0, 0]); g.bindVertexArray(shape.vao); g.drawElements(g.TRIANGLES, shape.n, g.UNSIGNED_INT, 0); } g.disable(g.POLYGON_OFFSET_FILL); }
    // the scene
    g.bindFramebuffer(g.FRAMEBUFFER, this.ms); g.viewport(0, 0, W, H); g.clear(g.DEPTH_BUFFER_BIT); g.depthMask(false); g.disable(g.DEPTH_TEST); const sky = u => { g.uniform3fv(u.uHaze, s.haze); g.uniform4fv(u.uSun, s.sun); g.uniform2f(u.uView, W, H); g.uniform1f(u.uT, s.t); g.uniform1f(u.uFlash, s.flash); };
    u = use(P.back); sky(u); g.uniform1f(u.uStars, s.stars); g.bindVertexArray(this.none); g.drawArrays(g.TRIANGLES, 0, 3); g.enable(g.DEPTH_TEST); g.depthMask(true);
    // where everything is comes first, nearest first, so that only the metal you can see has to be lit
    seen.sort((a, b) => b.m[14] - a.m[14]); g.colorMask(false, false, false, false); u = use(P.shadow); g.uniformMatrix4fv(u.uVP, false, this.vp); for (const { shape, m, o } of seen) { g.uniformMatrix4fv(u.uMdl, false, m); g.uniform3fv(u.uTwist, o.twist || [0, 0, 0]); g.bindVertexArray(shape.vao); g.drawElements(g.TRIANGLES, shape.n, g.UNSIGNED_INT, 0); }
    g.colorMask(true, true, true, true); u = use(P.metal); sky(u); g.uniformMatrix4fv(u.uVP, false, this.vp); g.uniformMatrix4fv(u.uSh, false, cast); g.uniform4fv(u.uA, s.A); g.uniform4fv(u.uB, s.B); g.uniform3fv(u.uEye, this.eye); g.uniform3fv(u.uKey, L); g.uniform3fv(u.uKeyC, s.keyC); g.uniform3fv(u.uRimC, s.rimC); g.uniform3fv(u.uFireC, s.fireC); g.uniform3fv(u.uWin, s.win); g.uniform3fv(u.uAmb, s.amb); g.uniform4fv(u.uPt, s.pt); g.uniform3fv(u.uPc, s.pc); g.uniform1f(u.uFogK, s.fog); g.uniform1f(u.uWet, s.wet); g.uniform1f(u.uSnow, s.snow); g.uniform3fv(u.uEnamel, s.enamel);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.shTex); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.dialTex); g.uniform1i(u.uShadow, 0); g.uniform1i(u.uDial, 1);
    g.depthMask(false); g.depthFunc(g.EQUAL);
    for (const { shape, m, o } of seen) { g.uniformMatrix4fv(u.uMdl, false, m); g.uniform3fv(u.uTwist, o.twist || [0, 0, 0]); g.uniform1f(u.uGlow, o.glow ?? s.glow); g.uniform1f(u.uHot, o.hot || 0); g.uniform3fv(u.uTint, o.tint || [1, 1, 1]); g.bindVertexArray(shape.vao); g.drawElements(g.TRIANGLES, shape.n, g.UNSIGNED_INT, 0); }
    g.depthFunc(g.LESS); g.depthMask(true);
    if (dust) { g.depthMask(false); g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE); u = use(P.dust); g.uniformMatrix4fv(u.uVP, false, this.vp); g.uniform1f(u.uPx, this.px * 2); g.uniform1f(u.uT, s.t); g.bindVertexArray(this.dustVao); g.bindBuffer(g.ARRAY_BUFFER, this.dustBuf); g.bufferSubData(g.ARRAY_BUFFER, 0, this.pts, 0, dust * STRIDE); g.drawArrays(g.POINTS, 0, dust); g.disable(g.BLEND); g.depthMask(true); }
    g.bindFramebuffer(g.READ_FRAMEBUFFER, this.ms); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.sharp.fb); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindFramebuffer(g.READ_FRAMEBUFFER, this.ms); g.invalidateFramebuffer?.(g.READ_FRAMEBUFFER, [g.COLOR_ATTACHMENT0, g.DEPTH_ATTACHMENT]);
    // the lens
    g.disable(g.DEPTH_TEST); g.bindVertexArray(this.none); const pass = (q, to, tex, set) => { const u = use(q); g.bindFramebuffer(g.FRAMEBUFFER, to ? to.fb : null); g.viewport(0, 0, to ? to.w : W, to ? to.h : H); tex.forEach(([n, t], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(u[n], i); }); set(u); g.drawArrays(g.TRIANGLES, 0, 3); };
    const R = this.px / 16, bokeh = H * 0.03; pass(P.corner, this.occ, [['uTex', this.sharp.tex]], u => g.uniform2f(u.uR, R * 0.42 / W, R * 0.42 / H));
    pass(P.soft, this.soft, [['uTex', this.sharp.tex], ['uOcc', this.occ.tex]], u => { g.uniform2f(u.uR, bokeh / W, bokeh / H); g.uniform2f(u.uPix, 1 / this.occ.w, 1 / this.occ.h); g.uniform1f(u.uFocus, s.focus); });
    this.mips.forEach((m, i) => { const a = i ? this.mips[i - 1] : this.sharp; pass(P.down, m, [['uTex', a.tex]], u => { g.uniform2f(u.uPix, 0.75 / a.w, 0.75 / a.h); g.uniform1f(u.uFirst, i ? 0 : 1); }); });
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); for (let i = this.mips.length - 1; i > 0; i--) { const a = this.mips[i], b = this.mips[i - 1]; pass(P.up, b, [['uTex', a.tex], ['uAdd', this.black || (this.black = this.texture(g.RGBA8, 1, 1))]], u => g.uniform2f(u.uPix, 1 / a.w, 1 / a.h)); } g.disable(g.BLEND);
    pass(P.last, null, [['uTex', this.sharp.tex], ['uSoft', this.soft.tex], ['uBloom', this.mips[0].tex], ['uWipe', this.wipeTex]], u => { g.uniform2f(u.uView, W, H); for (const [k, v] of Object.entries({ uT: s.t % 600, uFocus: s.focus, uRain: s.rain, uFrost: s.frost, uMist: s.mist, uDim: s.dim, uDust: s.dust })) g.uniform1f(u[k], v); g.uniform3fv(u.uMistC, s.mistC); g.uniform3fv(u.uGrade, s.grade); });
    this.list = [];
  }
  destroy() { this.g.getExtension('WEBGL_lose_context')?.loseContext(); }
}
export const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
export const lamp = (h, k) => rgb(h).map(v => v * k);
