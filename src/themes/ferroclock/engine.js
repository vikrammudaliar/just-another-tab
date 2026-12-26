// A ferrofluid clock: a glass chamber of clear liquid lit from behind, with black magnetic fluid inside, like the
// dancing ferrofluid speakers. Magnets under each segment of the digits hold the fluid in the shape of the time; when
// a minute turns, the segments that switch off let go and fall into the pool below, the ones that switch on are drawn
// up out of the pool into their places, and the fluid slides when a digit moves. A deep pool fills the bottom of the
// chamber over a magnet that pulses every few seconds, its spikes rising and falling; the page's shortcuts sit on it, in
// light lettering. The weather is the same fluid: rain falls as drops that the digits catch and drip back into the
// pool, snow as small beads that settle on the digits, clouds as fluid dispersing near the top like ink, fog as a milky
// liquid. And it is on the glass: in rain, beads of water gather on the front pane and run down it, each a little lens;
// in snow, frost creeps in from the edges; in fog, the pane mists over. The pointer is a magnet: drops gather to it and
// the pool climbs toward it; press and hold and the magnet grows strong, pulling a column of fluid up out of the pool
// and a blob of it onto the pointer, which falls back when you let go. A click jolts every magnet at once.
//
// By day the chamber is backlit, in the colour of the hour and a wash of the season's, and the fluid is black. At night
// the lamp is out: the room is dark and the fluid itself glows in the season's colour, brightest along its edges, with
// a soft light round it. Petals, leaves or motes of the season drift in the liquid. Rarely a fish made of the fluid
// swims by, with a ting.
//
// Drawn in 2D on the GPU, as the chamber is seen straight on: the fluid is one signed-distance field (capsules for the
// segments and drops, a pool whose surface carries a row of spikes), given depth by a round cross-section and a
// honeycomb of small spikes facing the viewer, and shaded as glossy black reflecting a bright room.

const NS = 30, ND = 32, NG = 12;   // segments (4 digits of 7, and the colon's 2 dots), drops of fluid, drops of water on the glass
const SEG = { a: [-1, 1, 1, 1], b: [1, 1, 1, 0], c: [1, 0, 1, -1], d: [-1, -1, 1, -1], e: [-1, 0, -1, -1], f: [-1, 1, -1, 0], g: [-1, 0, 1, 0] };
const NAMES = 'abcdefg';
const LIT = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const DW = 0.56, CW = 0.28, GAP = 0.16, SR = 0.078;   // digit width, colon width, gap, stroke radius: shares of the digit height

// the backlight: pale, tinted by the hour; at night all but out
const LIGHT = {
  dawn:  { top: '#efdfe4', low: '#c7b0bd', glow: '#fff4ef', key: '#ffffff' },
  day:   { top: '#e1ecef', low: '#b2c4cc', glow: '#ffffff', key: '#ffffff' },
  dusk:  { top: '#f1dcc7', low: '#cdab91', glow: '#fff2e2', key: '#fff9f0' },
  night: { top: '#0a0d18', low: '#11172a', glow: '#2a3558', key: '#dfe8ff' },
};
const SEASON_RIM = { plum: '#d08ac0', sakura: '#f0a3c0', summer: '#5ccfc0', autumn: '#e0703c', winter: '#a6c8ff',
  cool: '#c9b46a', spring: '#f07a2e', hot: '#e84a2a', monsoon: '#3fb88a', postmonsoon: '#f2a02a' };
// the fluid's own light at night, by season
const INK = { plum: '#ff7ad0', sakura: '#ff9ac0', summer: '#3fe8d0', autumn: '#ff9a4a', winter: '#8ec8ff', cool: '#ffd070', spring: '#ff8a4a', hot: '#ff6a50', monsoon: '#4af0a8', postmonsoon: '#ffbe4a' };
// what drifts in the liquid: how much, how long and narrow, how it turns
const DRIFT = { plum: [0.8, 1.7], sakura: [1, 1.7], autumn: [0.9, 2.3], spring: [0.8, 2], hot: [0.5, 2.6], postmonsoon: [0.7, 1.5], cool: [0.4, 2.4], summer: [0.45, 1], monsoon: [0.35, 1], winter: [0.35, 1] };
// the air's colour in the backlight: warm in haze, ochre in a dust storm
const AIR = { haze: ['#ece0c8', 0.25], dust: ['#d6ae76', 0.45] };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mix3 = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);

const VERT = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
const FRAG = `
precision highp float;
#define NS ${NS}
#define ND ${ND}
#define NG ${NG}
uniform vec2 uRes; uniform float uT, uAsp;
uniform vec4 uSeg[NS]; uniform float uSegR[NS]; uniform vec3 uSegN[NS]; uniform vec4 uBox; uniform float uK, uR, uLat;
uniform vec4 uDrop[ND];
uniform vec4 uPool, uSplash[4], uPtr, uReach; uniform vec2 uReachBase; uniform float uField, uSpk;
uniform vec2 uLight; uniform vec3 uTop, uLow, uGlow, uKey, uRim;
uniform float uGlowAmt, uCloud, uCloudDark, uFog, uGlints, uFlash, uBase, uFrost, uCond, uNight;
uniform vec3 uInk, uFish; uniform vec2 uDrift;
uniform vec4 uGlass[NG];

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float capsule(vec2 p, vec4 s, float r) { vec2 pa = p - s.xy, ba = s.zw - s.xy; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0); return length(pa - ba * h) - r; }
// a segment of a digit, its outer side bristling with spikes as strong as the field, pointing out against the light.
// n.xy points into the digit; n.z is 1 to spike only on the outer side, 0 for both sides, 2 for neither
float stroke(vec2 p, vec4 s, float r, vec3 n, float amp, float seed) {
  vec2 pa = p - s.xy, ba = s.zw - s.xy; float l = length(ba), h = clamp(dot(pa, ba) / max(l * l, 1e-8), 0.0, 1.0);
  vec2 off = pa - ba * h;
  float d = length(off) - r;
  if (n.z > 0.5) amp *= n.z > 1.5 ? 0.0 : smoothstep(0.2 * r, -0.4 * r, dot(off, n.xy));
  if (amp > 0.01 && l > r) {
    float S = r * 1.25, u = h * l, i = floor(u / S + 0.5), x = abs(u - i * S) / (0.5 * S), k = hash(vec2(i, seed));
    float ends = smoothstep(0.0, r * 0.6, u) * smoothstep(0.0, r * 0.6, l - u);
    d -= amp * r * (0.75 + 0.5 * k) * (1.0 + 0.2 * sin(uT * 4.0 + k * 30.0)) * pow(max(0.0, 1.0 - x), 2.0) * ends;
  }
  return d;
}
// a capsule that narrows from r1 at a to r2 at b
float taper(vec2 p, vec2 a, vec2 b, float r1, float r2) {
  vec2 ba = b - a; float l2 = max(dot(ba, ba), 1e-8), h = clamp(dot(p - a, ba) / l2, 0.0, 1.0);
  return length(p - a - ba * h) - mix(r1, r2, h);
}

// the pool's surface: a mound over the magnet, slow waves, ripples where drops fell, and a row of spikes
float poolTop(float x) {
  float m = uPool.y * exp(-x * x / (uPool.z * uPool.z));
  float y = uPool.x + m + 0.0025 * sin(x * 21.0 + uT * 1.1) + 0.0018 * sin(x * 37.0 - uT * 1.7);
  float burst = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 s = uSplash[i]; if (s.z <= 0.0) continue;
    float e = (x - s.x) / 0.05, k = s.z * exp(-s.y * 2.6) * exp(-e * e);
    y += 0.012 * k * cos(s.y * 13.0); burst += k;
  }
  float S = 0.034, i = floor(x / S + 0.5), u = abs(x - i * S) / (0.5 * S), hs = hash(vec2(i, 3.7));
  float env = exp(-i * i * S * S / (uPool.z * uPool.z * 1.8));
  float h = (uSpk * env + 0.05 * burst) * (0.65 + 0.35 * hs) * (1.0 + 0.15 * sin(uT * 3.1 + hs * 20.0));
  return y + h * pow(max(0.0, 1.0 - u), 1.6);
}
float pool(vec2 p) {
  float e = 0.0015, t = poolTop(p.x), s = (poolTop(p.x + e) - poolTop(p.x - e)) / (2.0 * e);
  float d = (p.y - t) / sqrt(1.0 + s * s);
  if (uReach.w > 0.01) d = smin(d, taper(p, uReachBase, uReach.xy, uReach.z, 0.005), 0.02);
  return max(d, uBase - p.y);   // nothing below the chamber's glass floor
}
// a fish of the fluid: uFish is where it is and which way it faces (z: 0 none, else its length, signed)
float fish(vec2 p) {
  float L = abs(uFish.z); vec2 q = (p - uFish.xy) / L; q.x *= sign(uFish.z);
  if (abs(q.x) > 1.0 || abs(q.y) > 0.6) return max(abs(q.x) - 0.9, abs(q.y) - 0.5) * L + 0.02;
  q.y += 0.075 * sin(uT * 4.6 + q.x * 4.5) * smoothstep(0.35, -0.8, q.x);
  float u = clamp((q.x + 0.55) / 1.05, 0.0, 1.0), v = clamp((-0.44 - q.x) / 0.46, 0.0, 1.0);
  float r = max(0.44 * pow(u, 0.9) * pow(1.0 - u, 0.55), (0.028 + 0.25 * v * v) * step(q.x, -0.3));   // the body, then the tail opening out
  if (q.y > 0.0) r += 0.1 * smoothstep(-0.3, 0.1, q.x) * smoothstep(0.24, 0.08, q.x); else r += 0.055 * smoothstep(-0.02, 0.12, q.x) * smoothstep(0.26, 0.14, q.x);   // fins, above and below
  float d = max(abs(q.y) - r, v > 0.35 ? 0.15 * v - 0.055 - abs(q.y) : -1.0);   // the fork
  return max(d * 0.72, max(q.x - 0.5, -q.x - 0.9)) * L;
}
float strength(vec2 p);
float fluid(vec2 p) {
  float d = pool(p);
  if (p.x > uBox.x && p.x < uBox.z && p.y > uBox.y && p.y < uBox.w) {
    float a = strength(p);
    for (int i = 0; i < NS; i++) { float r = uSegR[i]; if (r > 0.0005) d = smin(d, stroke(p, uSeg[i], r, uSegN[i], a, float(i)), uK); }
  }
  for (int i = 0; i < ND; i++) {
    vec4 q = uDrop[i]; if (q.z <= 0.0) continue;
    vec2 e = p - q.xy; float m = q.z + 0.03;
    if (abs(e.x) > m || e.y < -m || e.y > q.w + m) continue;
    d = smin(d, capsule(p, vec4(q.xy, q.x, q.y + q.w), q.z), 0.012);
  }
  if (uFish.z != 0.0) d = smin(d, fish(p), 0.012);
  vec2 g = p - uPtr.xy;
  return d - 0.006 * uPtr.z * exp(-dot(g, g) / 0.004);   // fluid swells toward the magnet
}
// the honeycomb of small spikes the field raises on the fluid's face: 0 between them, 1 at a tip
float spikes(vec2 p) {
  vec2 s = vec2(uLat, uLat * 1.7320508), a = mod(p, s) - 0.5 * s, b = mod(p - 0.5 * s, s) - 0.5 * s;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  float c = max(0.0, 1.0 - length(g) / (0.5 * uLat)), h = hash(floor((p - g) * 211.0));
  return c * c * (0.75 + 0.25 * sin(uT * 2.7 + h * 30.0));
}
// spikes stand up only where the field is strong: on the beat, and near the magnet in your hand
float strength(vec2 p) {
  vec2 g = p - uPtr.xy;
  return min(1.3, max(0.0, uField - 0.26) * 1.4 + 0.9 * uPtr.z * exp(-dot(g, g) / 0.008));
}
// the light the fluid sheds round it at night: how near each part of it is, spikes aside
float shed(vec2 p) {
  float m = max(0.0, p.y - uPool.x - uPool.y * exp(-p.x * p.x / (uPool.z * uPool.z)) - uSpk * 0.4 * exp(-p.x * p.x / (uPool.z * uPool.z)));
  float g = 0.5 * exp(-m / 0.02) + 0.3 * exp(-m / 0.085), d = 1.0;
  if (p.x > uBox.x - 0.25 && p.x < uBox.z + 0.25 && p.y > uBox.y - 0.25 && p.y < uBox.w + 0.25)
    for (int i = 0; i < NS; i++) if (uSegR[i] > 0.0005) d = min(d, capsule(p, uSeg[i], uSegR[i]));
  if (uFish.z != 0.0) d = min(d, max(0.0, length((p - uFish.xy) * vec2(0.55, 1.6)) - 0.06));
  for (int i = 0; i < ND; i++) { vec4 q = uDrop[i]; if (q.z > 0.0) { vec2 e = p - q.xy; g += 0.35 * exp(-dot(e, e) / (q.z * q.z * 7.0)); } }
  d = max(d, 0.0);
  return g + 0.42 * exp(-d / 0.014) + 0.2 * exp(-d / 0.06) * smoothstep(0.25, 0.1, d);
}
float heightAt(vec2 p, out float d) {
  float t = spikes(p), a = strength(p);
  d = fluid(p);
  float x = clamp(-d / uR, 0.0, 1.0);   // a soft round cross-section, so light and shine spread across the stroke
  return uR * 0.9 * (1.0 - pow(1.0 - x, 1.7)) + t * a * uR * 0.3 * smoothstep(0.0, uR * 0.6, -d);
}

vec3 backlight(vec2 p) {
  vec3 c = mix(uLow, uTop, smoothstep(-0.5, 0.45, p.y));
  vec2 q = (p - uLight) * vec2(0.72, 1.0);
  c = mix(c, uGlow, clamp(uGlowAmt * (0.7 * exp(-dot(q, q) * 3.0) + 0.35 * exp(-length(q) * 1.3)), 0.0, 1.0));
  float by = (p.y - uBase) / 0.16, bx = p.x / 0.6;   // the lamp in the base, behind the pool
  c = mix(c, uGlow, 0.45 * uGlowAmt * exp(-by * by - bx * bx));
  float ax = abs(p.x) / (0.5 * uAsp);   // the glass: faint upright reflections near the sides
  c += 0.035 * smoothstep(0.7, 0.79, ax) * smoothstep(0.9, 0.81, ax);
  return c * (1.0 - 0.16 * ax * ax * ax * ax) * mix(0.84, 1.0, uGlowAmt);
}
vec3 chamber(vec2 p) {
  vec3 c = backlight(p);
  if (uCloud > 0.0) {   // fluid dispersing near the top, like ink in water
    vec2 w = p * vec2(2.2, 3.0) + vec2(uT * 0.015, 0.0);
    float n = fbm(w + 1.6 * vec2(fbm(w + uT * 0.02), fbm(w + 4.3 - uT * 0.017)));
    float m = smoothstep(0.62 - 0.32 * uCloud, 0.95, n) * smoothstep(-0.05, 0.38, p.y);
    c = mix(c, uLow * (0.55 - 0.35 * uCloudDark), m * (0.45 + 0.35 * uCloudDark));
  }
  if (uDrift.x > 0.0) {   // the season's petals, leaves or motes, turning as they drift
    for (int L = 0; L < 2; L++) {
      float fl = float(L), S = 0.13 + 0.06 * fl; vec2 g = (p + vec2(sin(uT * 0.13 + fl) * 0.05 + uT * 0.006 * (1.0 + fl), uT * (0.011 + 0.006 * fl))) / S + fl * 7.3, id = floor(g);
      float h = hash(id + fl * 31.0); if (h > uDrift.x * 0.42) continue;
      vec2 q = fract(g) - 0.5 - (vec2(hash(id + 5.1), hash(id + 9.4)) - 0.5) * 0.55; float a = uT * (0.25 + h) + h * 60.0, c2 = cos(a), s2 = sin(a); q = vec2(c2 * q.x + s2 * q.y, c2 * q.y - s2 * q.x);
      float flat_ = 0.35 + 0.65 * abs(cos(uT * 0.7 + h * 90.0)), m = 1.0 - smoothstep(0.75, 1.0, length(q * vec2(1.0, uDrift.y / flat_)) / (0.065 + 0.03 * hash(id + 2.2)));
      c = mix(c, uNight > 0.5 ? uInk * 0.42 : mix(uRim, uLow, 0.25), m * (uNight > 0.5 ? 0.5 : 0.62));
    }
  }
  if (uGlints > 0.0) {   // a few fine specks of the fluid drifting up through the liquid
    vec2 g = p * vec2(60.0, 60.0) + vec2(0.0, -uT * 0.6);
    vec2 id = floor(g); float h = hash(id);
    if (h > 0.985) c *= 1.0 - uGlints * 0.35 * smoothstep(0.3, 0.0, length(fract(g) - 0.5)) * (0.6 + 0.4 * sin(uT * 2.0 + h * 50.0));
  }
  return c;
}
vec3 shade(vec2 p, vec3 n) {
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float fres = 0.05 + 0.95 * pow(1.0 - clamp(n.z, 0.0, 1.0), 4.0);
  vec3 l = normalize(vec3(-0.45, 0.6, 0.66));
  float k = max(dot(r, l), 0.0);
  // a bright room in front: dim below, paler above, a soft window up and to the left
  vec3 front = mix(uLow * 0.12, uTop * 0.42, smoothstep(-0.5, 0.8, r.y)) + uKey * (pow(k, 22.0) * 1.3 + pow(k, 5.0) * 0.16);
  vec3 back = backlight(p + r.xy * 0.1) * 0.55 + uRim * 0.08;   // the edges look back into the lit chamber
  vec3 env = mix(front, back, smoothstep(0.3, -0.55, r.z));
  return vec3(0.01, 0.01, 0.013) + env * mix(0.25, 1.0, fres);
}
// water on the front pane: each bead a small lens showing the lit chamber behind it upside down, with a dark rim and
// a spark of the room; above a bead that has run, the wet trail it left
vec3 glass(vec2 p, vec3 col, float behind) {
  for (int i = 0; i < NG; i++) {
    vec4 g = uGlass[i]; if (g.z <= 0.0) continue;
    vec2 e = p - g.xy;
    if (g.w > 0.0 && e.y > 0.0 && e.y < g.w && abs(e.x) < g.z * 0.45) col = mix(col, col * 1.05 + 0.025, 0.55 * (1.0 - e.y / g.w) * smoothstep(g.z * 0.45, g.z * 0.15, abs(e.x)));
    float d = length(e * vec2(1.0, 0.82)) / g.z;
    if (d > 1.0) continue;
    vec3 seen = mix(backlight(g.xy - e * 2.4), col * 0.8, behind);
    seen *= 1.0 - 0.6 * smoothstep(0.62, 1.0, d);
    col = mix(col, seen, smoothstep(1.0, 0.82, d));
    col += vec3(0.85) * smoothstep(0.32, 0.05, length(e / g.z - vec2(-0.32, 0.36)));
  }
  return col;
}
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float px = 1.0 / uRes.y;
  vec3 col = chamber(p);
  float d0 = fluid(p);
  if (d0 < uR * 0.35 + 2.0 * px) {
    float d, dx, dy;
    float h = heightAt(p, d), hx = heightAt(p + vec2(px, 0.0), dx), hy = heightAt(p + vec2(0.0, px), dy);
    vec3 n = normalize(vec3(-(hx - h) / px, -(hy - h) / px, 1.0));
    vec3 f = shade(p, n);
    if (uNight > 0.5) {   // the fluid's own light: strongest at its edges, sinking away in the deep of the pool
      float in_ = max(0.0, -d), rim = exp(-in_ / (uR * 0.33)), body = exp(-max(0.0, in_ - uR) * 13.0);
      f = f * 0.5 + uInk * (0.3 + 0.78 * rim) * body + vec3(1.0) * rim * 0.16 * body;
    }
    col = mix(col, f, clamp(0.5 - d / (1.2 * px), 0.0, 1.0));
  }
  if (uNight > 0.5 && d0 > 0.0) col += uInk * 0.75 * shed(p);   // and what it sheds on the liquid round it
  // the deep pool: a sheen just under its surface, and the glass in front catching the lamp faintly
  if (d0 < -uR && p.y < uPool.x) {
    float below = uPool.x - p.y;
    col += uGlow * (0.05 * exp(-below * below / 0.0006) + 0.025 * exp(-p.x * p.x * 3.0) * smoothstep(0.25, 0.0, below));
    float ax = abs(p.x) / (0.5 * uAsp);
    col += 0.03 * smoothstep(0.72, 0.8, ax) * smoothstep(0.9, 0.82, ax);
  }
  col = glass(p, col, d0 < 0.0 ? 1.0 : 0.0);
  if (uCond > 0.0) {   // fog: the pane misted with fine droplets
    vec2 gq = p * 150.0, id = floor(gq); float hh = hash(id);
    vec2 fq = fract(gq) - 0.5 - (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.5;
    float rr = 0.16 + 0.18 * hh, dd = length(fq);
    if (hh > 0.45) col = mix(col, col * 1.07 + 0.035, uCond * smoothstep(rr, rr * 0.4, dd));
  }
  if (uFrost > 0.0) {   // snow: frost feathering in from the edges of the glass
    vec2 q = abs(p) / vec2(0.5 * uAsp, 0.5);
    float edge = max(q.x, p.y > 0.0 ? q.y * 0.9 : 0.0), n = fbm(p * 14.0) * 0.55 + fbm(p * 52.0 + 3.0) * 0.45;
    float fr = smoothstep(0.66, 1.0, edge + (n - 0.5) * 0.42) * uFrost * smoothstep(uPool.x - 0.02, uPool.x + 0.1, p.y);   // not over the pool, where the shortcuts are
    col = mix(col, vec3(0.92, 0.95, 1.0) * mix(1.0, 0.36, uNight), fr * 0.85);
  }
  col = mix(col, mix(uGlow, vec3(0.94), 0.5 - 0.4 * uNight), uFog * 0.45 * smoothstep(-0.6, 0.4, p.y));
  col += vec3(1.0) * uFlash * 0.4;
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(0.95)), 1.0);
}`;

const capDist = (px, py, s, r) => {
  const bx = s[2] - s[0], by = s[3] - s[1], l2 = bx * bx + by * by || 1e-8;
  const h = Math.max(0, Math.min(1, ((px - s[0]) * bx + (py - s[1]) * by) / l2));
  return Math.hypot(px - s[0] - bx * h, py - s[1] - by * h) - r;
};
const spring = (s, goal, k, c, dt) => { s.v += (k * (goal - s.x) - c * s.v) * dt; s.x += s.v * dt; return s.x; };
const rnd = (a, b) => a + Math.random() * (b - a);

export class FerroClock {
  static supported() { try { return !!document.createElement('canvas').getContext('webgl'); } catch { return false; } }

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{interactive?: boolean, clockRect?: () => DOMRect|null, baseTop?: () => number|null, at?: number, height?: number}} opts
   *   clockRect: the box the page's own clock digits fill, from baseline to cap height (CSS pixels), so the fluid digits
   *   take their place. Without it the digits sit at `at` (0 top, 1 bottom) and are `height` tall (a share of the
   *   page's height).
   *   baseTop: where the page's bottom row of controls begins (CSS pixels): the pool's surface sits just above it, so
   *   the controls sit on the black fluid. Without it the pool's surface is a little above the bottom edge.
   */
  constructor(canvas, { interactive = true, clockRect = null, baseTop = null, at = 0.38, height = 0.2 } = {}) {
    this.canvas = canvas; this.interactive = interactive; this.clockRect = clockRect; this.baseTop = baseTop; this.fallback = { at, height };
    this.ownsClock = true;
    this.t = 0; this.agit = 0; this.flashV = 0; this.text = ''; this.shown = true;
    this.field = { x: 0.3, v: 0 }; this.reach = { x: 0, v: 0 };
    this.segs = Array.from({ length: NS }, () => ({ a: [0, 0], b: [0, 0], ta: [0, 0], tb: [0, 0], n: [0, 0, 2], f: 0, fv: 0, tf: 0, wait: 0, placed: false }));
    this.drops = []; this.splashes = []; this.absorbed = 0; this.nextDrip = 6; this.spawnAcc = 0; this.leapAcc = 0; this.beads = []; this.beadAcc = 0;
    this.pointer = { x: 0, y: 0, on: false, lastMove: -99 };
    this.look = { time: 'day', wx: 'clear', season: 'autumn', u: 0.5 };
    this.now = () => Date.now();
    this.raf = 0; this.last = 0; this.budget = 1.1e6; this.slow = 0;
    this.segBuf = new Float32Array(NS * 4); this.segR = new Float32Array(NS); this.segN = new Float32Array(NS * 3); this.dropBuf = new Float32Array(ND * 4); this.splashBuf = new Float32Array(16); this.glassBuf = new Float32Array(NG * 4);
    const gl = this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('WebGL unavailable');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['uRes', 'uT', 'uAsp', 'uSeg', 'uSegR', 'uSegN', 'uBox', 'uK', 'uR', 'uLat', 'uDrop', 'uPool', 'uSplash', 'uPtr', 'uReach', 'uReachBase', 'uField', 'uSpk',
      'uLight', 'uTop', 'uLow', 'uGlow', 'uKey', 'uRim', 'uGlowAmt', 'uCloud', 'uCloudDark', 'uFog', 'uGlints', 'uFlash', 'uBase', 'uFrost', 'uCond', 'uGlass', 'uNight', 'uInk', 'uFish', 'uDrift'].map(n => [n, gl.getUniformLocation(prog, n)]));
    this.onMove = e => this.move(e.clientX, e.clientY);
    // a short press is a click (a jolt); held, the magnet grows strong and pulls the fluid up to the pointer
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { this.press = { at: this.t, x: e.clientX, y: e.clientY }; this.move(e.clientX, e.clientY); } };
    this.onUp = () => {
      const pr = this.press; this.press = null; document.documentElement.style.cursor = '';
      if (!pr) return;
      if (this.t - pr.at < 0.22) this.pulse(1, pr.x, pr.y);
      else { for (const d of this.drops) d.held = false; this.letGo = this.t; }   // let go: the blob falls back, and the magnet rests a moment
    };
    this.onLeave = () => { this.pointer.on = false; };
    this.onKey = e => { if (e.key.length === 1 && /^(input|textarea)$/i.test(e.target.tagName)) this.pulse(0.22); };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) {
      addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); addEventListener('pointerup', this.onUp, { passive: true }); addEventListener('pointercancel', this.onUp, { passive: true });
      document.documentElement.addEventListener('pointerleave', this.onLeave); addEventListener('keydown', this.onKey);
    }
    document.addEventListener('visibilitychange', this.onVis);
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const dpr = Math.min(2, devicePixelRatio || 1), scale = Math.min(1, Math.sqrt(this.budget / (w * h * dpr * dpr)));
    const cw = Math.round(w * dpr * scale), ch = Math.round(h * dpr * scale);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; this.gl.viewport(0, 0, cw, ch); }
    this.cssW = w; this.cssH = h; this.asp = w / h;
    this.place();
    this.idleRedraw();
  }

  // page units: height 1, y up, 0 at the middle
  toPage(x, y) { const r = this.canvas.getBoundingClientRect(); return [(x - r.left - r.width / 2) / r.height, (r.height / 2 - (y - r.top)) / r.height]; }

  /** Where the digits go: over the page's own clock text if there is one, otherwise the fallback spot. */
  place() {
    const rect = this.clockRect?.();
    let H, cx, cy, maxW;
    if (rect && rect.width > 4 && rect.height > 4) {
      const [l, t] = this.toPage(rect.left, rect.top), [rr, b] = this.toPage(rect.right, rect.bottom);
      H = (t - b) * 1.12; cx = (l + rr) / 2; cy = (t + b) / 2; maxW = (rr - l) * 1.12;
    } else { H = this.fallback.height; cx = 0; cy = 0.5 - this.fallback.at; maxW = this.asp * 0.8; }
    this.box = { H, cx, cy, maxW };
    const top = this.baseTop?.();
    this.surface = top > 0 ? Math.max(-0.46, Math.min(-0.22, this.toPage(0, top - 22)[1])) : -0.445;
    this.base = -0.6;   // the pool runs down past the bottom edge
    this.layout(true);
  }

  /** @param {string} text the time as the page shows it, like "07:42" or "7:42" */
  setTime(text) {
    if (text === this.text) return;
    const first = !this.text;
    this.changing = !first && this.running;   // a real change of minute: the old segments fall, the new rise
    this.text = text; this.place(); this.changing = false;
    if (!first) { this.field.v += 1.2; this.agit = Math.min(1, this.agit + 0.3); }
    this.idleRedraw();
  }
  /** Clear view lets the digits fall into the pool; showing them again draws them up out of it. */
  setClockVisible(on) { if (on === this.shown) return; this.shown = on; this.changing = this.running; this.layout(false); this.changing = false; this.idleRedraw(); }
  // with motion off, the digits take their new shape at once; with motion on they flow into it on the next frames
  // (in a background tab, when it comes back)
  settle() { for (const s of this.segs) { s.f = s.tf; s.fv = 0; s.wait = 0; s.a = [...s.ta]; s.b = [...s.tb]; } this.render(); }
  idleRedraw() { if (!this.running) this.settle(); else if (!this.raf && !document.hidden) this.render(); }

  layout(snapNew) {
    const { H, cx, cy, maxW } = this.box, chars = [...this.text].filter(c => /[0-9:]/.test(c));
    const nd = chars.filter(c => c !== ':').length, nc = chars.length - nd;
    const widthPerH = nd * DW + nc * CW + Math.max(0, chars.length - 1) * GAP;
    const h = Math.min(H, maxW / Math.max(widthPerH, 0.01)), R = h * SR;
    this.R = R; this.H = h;
    let x = cx - (widthPerH * h) / 2, slot = 4 - nd;   // digits fill slots from the right, so the minutes stay put
    const used = new Set();
    for (const ch of chars) {
      if (ch === ':') {
        for (const [k, sy] of [[28, 0.24], [29, -0.24]]) { this.target(k, [x + CW * h / 2, cy + sy * h], [x + CW * h / 2, cy + sy * h], this.shown, snapNew); this.segs[k].n = [0, 0, 2]; used.add(k); }
        x += CW * h + GAP * h; continue;
      }
      const hw = DW * h / 2 - R, hh = h / 2 - R, mid = x + DW * h / 2, on = LIT[ch], inset = R * 0.35;
      for (let j = 0; j < 7; j++) {
        const n = NAMES[j], s = SEG[n], k = slot * 7 + j;
        let [ax, ay, bx, by] = [mid + s[0] * hw, cy + s[1] * hh, mid + s[2] * hw, cy + s[3] * hh];
        if (ch === '1') { ax = bx = mid; }   // a one stands in the middle of its cell
        const L = Math.hypot(bx - ax, by - ay) || 1, ix = (bx - ax) / L * inset, iy = (by - ay) / L * inset;
        this.target(k, [ax + ix, ay + iy], [bx - ix, by - iy], this.shown && on.includes(n), snapNew);
        // which side faces into the digit: spikes grow on the other side only (a one bristles on both, the middle bar on neither)
        this.segs[k].n = ch === '1' ? [0, 0, 0] : n === 'g' ? [0, 0, 2] : n === 'a' ? [0, -1, 1] : n === 'd' ? [0, 1, 1] : [Math.sign(mid - ax) || 1, 0, 1];
        used.add(k);
      }
      x += DW * h + GAP * h; slot++;
    }
    this.segs.forEach((s, k) => { if (!used.has(k)) this.target(k, s.ta, s.tb, false, false); });
  }
  target(k, a, b, on, snapNew) {
    const s = this.segs[k], was = s.tf;
    s.ta = a; s.tb = b; s.tf = on ? 1 : 0;
    if (!s.placed || (snapNew && s.f < 0.02)) { s.a = [...a]; s.b = [...b]; s.placed = true; }
    if (was === s.tf) return;
    if (this.changing) {
      // a segment switching off lets go and falls into the pool; one switching on is drawn up out of the pool below
      // its place, a moment later, so the old ones are on their way down first
      if (!on && s.f > 0.4) { s.fall = { v: rnd(0, 0.05), delay: rnd(0, 0.18) }; s.wait = 0; return; }
      if (on) { const mx = (a[0] + b[0]) / 2, y = this.poolY() + 0.01; s.fall = null; s.a = [mx, y]; s.b = [mx, y]; s.f = Math.max(s.f, 0.35); s.rise = true; s.wait = rnd(0.28, 0.6); return; }
    }
    s.wait = on ? rnd(0.12, 0.38) : rnd(0, 0.12);   // drain first, then fill, never all at once
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number}} look */
  setLook(look) { Object.assign(this.look, look); if (!this.raf) this.render(); }

  move(x, y) {
    const [px, py] = this.toPage(x, y), p = this.pointer;
    if (p.on) this.agit = Math.min(1.2, this.agit + Math.hypot(px - p.x, py - p.y) * 1.2);
    Object.assign(p, { x: px, y: py, on: true, lastMove: this.t });
  }
  /** a jolt: 1 for a click, more for thunder, a little for a key press; drops near (x, y) are thrown clear */
  pulse(strength = 1, x, y) {
    this.field.v += strength * 3; this.agit = Math.min(1.2, this.agit + strength * 0.4);
    if (x != null) {
      const [px, py] = this.toPage(x, y);
      for (const d of this.drops) { const dx = d.x - px, dy = d.y - py, l = Math.hypot(dx, dy) || 1; if (l < 0.4) { const k = 0.6 * (1 - l / 0.4); d.vx += dx / l * k; d.vy += dy / l * k; d.held = false; } }
      this.splash(px, 0.6 * strength); this.cue?.('drip', x / innerWidth);
    } else if (strength > 0.5) this.splash(0, strength);
  }
  thunder() { this.pulse(1.3); this.flashV = 1; }
  splash(x, amp) { this.splashes.push({ x, age: 0, amp: Math.min(1.5, amp) }); if (this.splashes.length > 4) this.splashes.shift(); }

  poolY() { return (this.surface ?? -0.445) + (this.shown ? 0 : 0.012); }
  mound() { const f = Math.max(0, this.field.x); return [0.045 + 0.05 * f, 0.24]; }
  moundAt(x) { const [mh, mw] = this.mound(); return this.poolY() + mh * Math.exp(-x * x / (mw * mw)); }
  bottomSegments() { return this.segs.filter(s => s.tf && s.f > 0.6 && Math.abs(s.ta[1] - s.tb[1]) < 1e-6 && s.ta[1] < this.box.cy - this.H * 0.2); }

  drop(kind, x, y, vx = 0, vy = 0) {
    if (this.drops.length >= ND) return;
    const r = kind === 'snow' ? rnd(0.0035, 0.006) : kind === 'storm' ? rnd(0.007, 0.011) : rnd(0.005, 0.0085);
    this.drops.push({ kind, x, y, vx, vy, r, ph: rnd(0, 6.28), stick: 0, held: false });
  }

  /** a rare sighting: a fish made of the fluid */
  sight(name, now) { this.nextRare = 180 + Math.random() * 300; const dir = Math.random() < 0.5 ? 1 : -1; this.fish = { dir, len: 0.17, x: now ? -dir * 0.3 : -dir * (this.asp / 2 + 0.2), y: this.poolY() + 0.17, told: false }; }

  swim(dt) {
    const q = this.fish;
    if (!q) { if ((this.nextRare = (this.nextRare ?? (Math.random() < 1 / 12 ? 8 + Math.random() * 14 : 180 + Math.random() * 300)) - dt) <= 0) this.sight(); return; }
    q.x += q.dir * dt * (0.075 + 0.02 * Math.sin(this.t * 2.5));
    if (!q.told && Math.abs(q.x) < this.asp / 2 - 0.04) { q.told = true; this.cue?.('ting', 0.5 + q.x / this.asp); }
    if (q.told && Math.abs(q.x) > this.asp / 2 + 0.22) this.fish = null;
  }

  step(dt) {
    const L = this.look, p = this.pointer, t = (this.t += dt), now = this.now();
    this.agit *= Math.exp(-dt * 1.5); this.flashV *= Math.exp(-dt * 5);
    // the magnet under the pool: a slow beat every few seconds, like the speaker
    const beat = Math.max(0, Math.sin((t * 2 * Math.PI) / 5.5)) ** 3, calm = L.wx === 'fog' || L.wx === 'snow' ? 0.7 : 1;
    spring(this.field, (0.2 + 0.55 * beat + 0.4 * this.agit) * calm, 50, 6, dt);
    this.swim(dt);
    // the digits: segments drain and fill, and slide when a digit moves
    const pos = 1 - Math.exp(-dt * 7), up = 1 - Math.exp(-dt * 3.2);
    for (const s of this.segs) {
      if (s.fall) {   // falling: it gathers itself into a drop as it goes, and splashes into the pool
        const F = s.fall;
        if ((F.delay -= dt) > 0) continue;
        F.v += 1.6 * dt;
        const mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2, k = Math.exp(-dt * 2.2);
        for (const c of [s.a, s.b]) { c[0] = mx + (c[0] - mx) * k; c[1] = my + (c[1] - my) * k - F.v * dt; }
        if (Math.min(s.a[1], s.b[1]) - this.R < this.moundAt(mx)) {
          this.splash(mx, 0.9); this.field.v += 0.4; this.cue?.('drip', 0.5 + mx / this.asp);
          s.fall = null; s.f = 0; s.fv = 0; s.a = [...s.ta]; s.b = [...s.tb];
        }
        continue;
      }
      if (s.wait > 0) { s.wait -= dt; if (s.rise) continue; }
      else { s.fv += (70 * (s.tf - s.f) - 11 * s.fv) * dt; s.f = Math.max(0, s.f + s.fv * dt); }
      const e = s.rise ? up : pos;
      for (const [c, tc] of [[s.a, s.ta], [s.b, s.tb]]) { c[0] += (tc[0] - c[0]) * e; c[1] += (tc[1] - c[1]) * e; }
      if (s.rise && Math.hypot(s.a[0] - s.ta[0], s.a[1] - s.ta[1]) < 0.002) s.rise = false;
    }
    // the weather, in drops of the same fluid
    const rate = { rain: 5, storm: 10, snow: 2.6 }[L.wx] || 0, half = this.asp / 2;
    this.spawnAcc += rate * dt;
    while (this.spawnAcc >= 1) { this.spawnAcc -= 1; this.drop(L.wx === 'snow' ? 'snow' : L.wx, rnd(-half, half), 0.55, 0, L.wx === 'snow' ? -0.03 : -0.15); }
    // the digits drip now and then, more after catching rain
    this.nextDrip -= dt * (1 + this.absorbed * 0.5);
    if (this.nextDrip <= 0) {
      const bs = this.bottomSegments();
      if (bs.length) { const s = bs[Math.floor(Math.random() * bs.length)], u = Math.random(); this.drop('drip', s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] - this.R * 0.9, 0, -0.02); }
      this.absorbed = Math.max(0, this.absorbed - 2); this.nextDrip = rnd(10, 22);
    }
    // the pointer is a magnet: near the pool, the fluid climbs toward it and drops leap up to it
    const top = this.moundAt(p.x), gap = p.y - top, grab = this.grab = !!this.press && t - this.press.at > 0.22;
    if (grab) document.documentElement.style.cursor = 'grabbing';
    const pull = p.on && !(t - (this.letGo ?? -9) < 1.6) && gap > 0 && gap < (grab ? 0.9 : 0.3) ? (grab ? Math.max(0.55, 1 - gap / 0.9) : (1 - gap / 0.3) ** 1.5) : 0;
    spring(this.reach, pull, 30, 8, dt);
    this.leapAcc += pull > 0.35 ? dt * (grab ? 8 : 2.2) : 0;
    const held = this.drops.filter(d => d.held).length;
    while (this.leapAcc >= 1) { this.leapAcc -= 1; if (held < (grab ? 16 : 7)) this.drop('leap', p.x + rnd(-0.01, 0.01), top + Math.min(gap, 0.3) * this.reach.x * 0.8, rnd(-0.05, 0.05), grab ? 0.9 : 0.5); }
    const segsOn = this.segs.filter(s => s.f > 0.5);
    let resting = this.drops.filter(d => d.stick > 0).length;   // at most ten beads rest at once, so snow keeps falling
    this.drops = this.drops.filter(d => {
      const snow = d.kind === 'snow';
      if (d.stick > 0) {   // snow resting on a digit
        d.stick -= dt;
        const s = d.on; if (!s || s.tf === 0) d.stick = 0;
        if (d.stick <= 0) d.ignore = s;   // then it slides off, past the digit it sat on
        return true;
      }
      const term = snow ? -0.055 : d.kind === 'storm' ? -0.4 : -0.28 - d.r * 12;
      let ax = 0, ay = (term - d.vy) * (snow ? 1.5 : 2.2);
      if (snow) ax = (0.025 * Math.sin(t * 1.2 + d.ph) - d.vx) * 1.5;
      d.held = false;
      if (p.on && !(t - (this.letGo ?? -9) < 1.6)) {
        const dx = p.x - d.x, dy = p.y - d.y, l = Math.hypot(dx, dy);
        const reach = this.grab ? 0.6 : 0.3;
        if (l < reach) {
          const k = (this.grab ? 6 : 3) * (1 - l / reach) ** 2;
          ax += dx / (l || 1) * k; ay += dy / (l || 1) * k - (term - d.vy) * 2.2 * (1 - l / reach);
          if (l < (this.grab ? 0.04 : 0.05)) { d.vx *= Math.exp(-dt * (this.grab ? 9 : 6)); d.vy *= Math.exp(-dt * (this.grab ? 9 : 6)); d.held = true; }
        }
      }
      d.vx += ax * dt; d.vy += ay * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.kind !== 'leap' && d.kind !== 'drip' || d.vy < 0) {
        for (const s of segsOn) {
          if (s === d.ignore) continue;
          const r = this.R * Math.sqrt(Math.min(1, s.f));
          if (capDist(d.x, d.y, [s.a[0], s.a[1], s.b[0], s.b[1]], r) < d.r * 0.6) {
            if (snow && resting < 10 && d.y > Math.min(s.a[1], s.b[1])) { d.stick = rnd(4, 10); d.on = s; d.vx = d.vy = 0; resting++; return true; }
            if (!snow && d.kind !== 'drip') { this.absorbed++; return false; }   // the digit drinks it
          }
        }
      }
      if (d.y - d.r < this.moundAt(d.x) && d.vy < 0) { this.splash(d.x, d.r * 60); return false; }
      return d.y < 0.7 && Math.abs(d.x) < half + 0.1;
    });
    for (const s of this.splashes) s.age += dt;
    this.splashes = this.splashes.filter(s => s.age < 2.5);
    // water on the glass: beads land, cling, gather weight, then run down in fits and starts, leaving a wet trail
    this.beadAcc += ({ rain: 0.9, storm: 2 }[L.wx] || 0) * dt;
    while (this.beadAcc >= 1) { this.beadAcc -= 1; if (this.beads.length < NG) this.beads.push({ x: rnd(-half * 0.95, half * 0.95), y: rnd(-0.1, 0.48), r: rnd(0.006, 0.016), v: 0, hold: rnd(1, 6), trail: 0 }); }
    for (const g of this.beads) {
      if ((g.hold -= dt) > 0) continue;
      g.v = g.v > 0 && Math.random() < dt * 0.8 ? 0 : g.v + (0.12 * g.r / 0.01 - g.v) * dt * 3 * (Math.random() < 0.5 ? 1 : 0.2);   // it runs, catches, runs again
      g.y -= g.v * dt; g.trail = Math.min(0.35, g.trail + g.v * dt); g.x += Math.sin(t * 3 + g.r * 900) * 0.002 * dt;
    }
    this.beads = this.beads.filter(g => g.y > -0.55);
    this.colonBeat = Math.exp(-((now % 1000) / 1000) * 5);   // the colon pulses with the seconds
  }

  render() {
    const gl = this.gl, L = this.look, P = LIGHT[L.time] || LIGHT.day, u = this.u, night = L.time === 'night';
    const f = Math.max(0, this.field.x), R = this.R || 0.017;
    // segments, shrunk as they drain: length goes first, then the bead shrinks
    let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
    this.segs.forEach((s, k) => {
      const fill = Math.max(0, Math.min(1.15, s.f)), lf = Math.min(1, fill) ** 1.6, cxm = (s.a[0] + s.b[0]) / 2, cym = (s.a[1] + s.b[1]) / 2;
      const ax = cxm + (s.a[0] - cxm) * lf, ay = cym + (s.a[1] - cym) * lf, bx = cxm + (s.b[0] - cxm) * lf, by = cym + (s.b[1] - cym) * lf;
      let r = R * Math.sqrt(fill) * (k >= 28 ? 0.85 * (1 + 0.12 * (this.colonBeat || 0)) : 1);
      if (r < 0.0006) r = 0;
      this.segBuf.set([ax, ay, bx, by], k * 4); this.segR[k] = r; this.segN.set(s.n, k * 3);
      if (r) { x0 = Math.min(x0, ax, bx); x1 = Math.max(x1, ax, bx); y0 = Math.min(y0, ay, by); y1 = Math.max(y1, ay, by); }
    });
    const m = R * 2.5 + 0.02;
    gl.uniform4fv(u.uSeg, this.segBuf); gl.uniform1fv(u.uSegR, this.segR); gl.uniform3fv(u.uSegN, this.segN);
    gl.uniform4f(u.uBox, x0 - m, y0 - m, x1 + m, y1 + m);
    gl.uniform1f(u.uK, R * 1.1); gl.uniform1f(u.uR, R); gl.uniform1f(u.uLat, R * 1.5);
    this.dropBuf.fill(0);
    this.drops.forEach((d, i) => { if (i < ND) this.dropBuf.set([d.x, d.y, d.r, d.stick > 0 ? 0 : Math.min(0.03, d.r * Math.abs(d.vy) * 5)], i * 4); });
    gl.uniform4fv(u.uDrop, this.dropBuf);
    const [mh, mw] = this.mound();
    gl.uniform4f(u.uPool, this.poolY(), mh, mw, 0);
    this.splashBuf.fill(0); this.splashes.forEach((s, i) => this.splashBuf.set([s.x, s.age, s.amp, 0], i * 4));
    gl.uniform4fv(u.uSplash, this.splashBuf);
    gl.uniform1f(u.uField, f); gl.uniform1f(u.uSpk, 0.012 + 0.065 * f);
    const p = this.pointer, near = p.on ? 1 : 0, rc = Math.max(0, this.reach.x), top = this.moundAt(p.x);
    gl.uniform4f(u.uPtr, p.x, p.y, near * (this.grab ? 1.3 : 0.8), 0);
    gl.uniform4f(u.uReach, p.x, top + Math.min(p.y - top, this.grab ? 0.34 : 0.3) * rc * 0.85, (this.grab ? 0.016 : 0.008) + 0.02 * rc, rc);
    gl.uniform2f(u.uReachBase, p.x, top - 0.01);
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height); gl.uniform1f(u.uT, this.t); gl.uniform1f(u.uAsp, this.asp);
    // the backlight sits behind the clock and drifts across with the sun or moon
    const uu = L.u ?? 0.5, b = this.box || { cx: 0, cy: 0.1 };
    gl.uniform2f(u.uLight, b.cx + (uu - 0.5) * 0.5 * this.asp * (L.time === 'day' || night ? 1 : 0.6), b.cy + 0.02);
    const dim = { clear: 1, cloudy: 0.75, fog: 0.8, rain: 0.65, storm: 0.45, snow: 0.9, haze: 0.85, dust: 0.6 }[L.wx] ?? 1;
    // the season tints the light a little, and the air more
    const rim = rgb(SEASON_RIM[L.season] || P.glow), [airC, airK] = AIR[L.wx] || [P.top, 0], ink = rgb(INK[L.season] || '#8ec8ff'), tint = c => mix3(mix3(rgb(c), night ? ink : rim, night ? 0.05 : 0.17), rgb(airC), airK * (night ? 0.4 : 1));
    gl.uniform3fv(u.uTop, tint(P.top)); gl.uniform3fv(u.uLow, tint(P.low)); gl.uniform3fv(u.uGlow, rgb(P.glow)); gl.uniform3fv(u.uKey, rgb(P.key));
    gl.uniform3fv(u.uRim, mix3(rgb(P.glow), rim, 0.45));
    gl.uniform1f(u.uGlowAmt, dim * (night ? 0.8 : 1));
    gl.uniform1f(u.uCloud, { cloudy: 0.55, rain: 0.7, storm: 0.9, snow: 0.4, fog: 0.2, haze: 0.15, dust: 0.75 }[L.wx] || 0);
    gl.uniform1f(u.uCloudDark, L.wx === 'storm' ? 1 : L.wx === 'rain' ? 0.5 : L.wx === 'dust' ? 0.3 : 0);
    gl.uniform1f(u.uFog, L.wx === 'fog' ? 1 : L.wx === 'haze' ? 0.4 : 0);
    gl.uniform1f(u.uGlints, (L.wx === 'clear' || L.wx === 'cloudy') ? (night ? 1 : 0.4) : 0);
    const [dn, dl] = DRIFT[L.season] || [0, 1], q = this.fish;
    gl.uniform1f(u.uNight, night ? 1 : 0); gl.uniform3fv(u.uInk, ink); gl.uniform2f(u.uDrift, dn, dl); gl.uniform3f(u.uFish, q ? q.x : 0, q ? q.y + Math.sin(this.t * 0.9) * 0.012 : 0, q ? q.dir * q.len : 0);
    gl.uniform1f(u.uFlash, this.flashV); gl.uniform1f(u.uBase, this.base ?? -0.6);
    this.glassBuf.fill(0); this.beads.forEach((g, i) => { if (i < NG) this.glassBuf.set([g.x, g.y, g.r, g.trail], i * 4); });
    gl.uniform4fv(u.uGlass, this.glassBuf);
    gl.uniform1f(u.uFrost, L.wx === 'snow' ? 1 : (L.season === 'winter' || L.season === 'cool') && L.time === 'dawn' ? 0.45 : 0);
    gl.uniform1f(u.uCond, L.wx === 'fog' ? 0.8 : L.wx === 'rain' || L.wx === 'storm' ? 0.3 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const idle = this.gentle || this.t - this.pointer.lastMove > 8 && !this.drops.length && this.segs.every(s => !s.fall && !s.rise && Math.abs(s.f - s.tf) < 0.01) && !this.press;
      const dt = (now - this.last) / 1000;
      if (dt < (idle ? 1 / 31 : 1 / 61)) return;   // 60 fps while something is moving, 30 when it only breathes
      this.last = now;
      this.slow = dt > (idle ? 1 / 22 : 1 / 40) ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 20 && this.budget > 3e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): the digits formed, the spikes half risen, the weather caught mid-fall. */
  renderStill() {
    for (const s of this.segs) { s.f = s.tf; s.fv = 0; s.wait = 0; s.a = [...s.ta]; s.b = [...s.tb]; }
    this.field = { x: 0.5, v: 0 }; this.drops = []; this.t = 1.2;
    const L = this.look, n = { rain: 14, storm: 24, snow: 18 }[L.wx] || 0;
    this.beads = L.wx === 'rain' || L.wx === 'storm' ? Array.from({ length: 8 }, (_, i) => ({ x: (((i * 0.618) % 1) - 0.5) * this.asp * 0.9, y: -0.3 + ((i * 0.381) % 1) * 0.75, r: 0.006 + (i % 3) * 0.003, v: 0, hold: 9, trail: i % 2 ? 0.1 + (i % 4) * 0.04 : 0 })) : [];
    for (let i = 0; i < n; i++) {
      const u = (i * 0.7548777 + 0.3) % 1, v = (i * 0.5698403 + 0.6) % 1;   // spread evenly, not in a line
      this.drop(L.wx === 'snow' ? 'snow' : L.wx, (u - 0.5) * this.asp * 0.95, -0.35 + v * 0.85, 0, L.wx === 'snow' ? -0.05 : -0.3);
    }
    this.render();
  }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp); removeEventListener('keydown', this.onKey);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onVis);
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
