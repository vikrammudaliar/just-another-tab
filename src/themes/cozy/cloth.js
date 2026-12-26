// What hangs and grows in the room: the curtains, and the leaves of the two plants. Their shapes and the way each light
// falls on them come from Blender (models/soft.py: art/soft.bin, art/soft.webp, softs.js); here they move. A curtain is
// solved as cloth hanging from its rod and held by its tie, so a push runs down it as a wave and the loose end swings on;
// each leaf nods on a stem of its own, with its own weight and spring, and settles by itself. One draught stirs them all.
import { program, CAM, project } from './gl.js';
import { SOFTS } from './softs.js';
import { FINISH, DEC } from './room.js';

const NU = 12, NQ = 21, DROP = 1.143, TIE = 0.66, G = 9.8, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), COLS = 5;

const VS = `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aT; layout(location=3) in vec2 aS;
uniform highp sampler2D uCloth, uPart; uniform mat4 uCam; uniform vec3 uLampAt, uCandleAt; out vec2 vT; out vec4 vA, vB; out float vZ;
vec3 turn(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 cub(float t){ float a = 1. - t; return vec4(a * a * a, 3. * t * t * t - 6. * t * t + 4., 3. * a * a * a - 6. * a * a + 4., t * t * t) / 6.; }
vec4 cubd(float t){ float a = 1. - t; return vec4(-a * a, 3. * t * t - 4. * t, -3. * a * a + 4. * a, t * t) * .5; }
void hang(vec2 s, int row0, out vec3 d, out vec3 du, out vec3 dq){   // how far the cloth has moved there, and how that changes across and down it
  vec2 g = s * vec2(${NU - 1}, ${NQ - 1}), i = floor(g), f = g - i; vec4 x = cub(f.x), y = cub(f.y), X = cubd(f.x), Y = cubd(f.y); d = du = dq = vec3(0);
  for (int b = 0; b < 4; b++) for (int a = 0; a < 4; a++){ ivec2 k = clamp(ivec2(i) + ivec2(a - 1, b - 1), ivec2(0), ivec2(${NU - 1}, ${NQ - 1})); vec3 v = texelFetch(uCloth, k + ivec2(0, row0), 0).xyz; d += v * x[a] * y[b]; du += v * X[a] * y[b]; dq += v * x[a] * Y[b]; } du *= ${NU - 1}.; dq *= ${NQ - 1}.; }
float soft(vec3 n, vec3 l){ return .30 + max(0., (dot(n, l) + .25) / 1.25); }
void main(){
  int id = int(aP.w + .5); vec3 p = aP.xyz * 2., n0 = normalize(aN.xyz), n = n0; vec4 A = texelFetch(uPart, ivec2(0, id), 0); int k = int(A.w + .5);
  if (k < 2){ vec4 B = texelFetch(uPart, ivec2(1, id), 0); vec3 d, du, dq; vec2 s = k == 0 ? aS : vec2(clamp((1.045 - B.x * p.x) / .1875, 0., 1.), ${TIE} - (p.z - .39) * .87); hang(s, int(B.y + .5), d, du, dq);
    vec3 tu = vec3(-B.x * .27, 0, 0) + du, tq = vec3(0, 0, -${DROP}) + dq, N = normalize(cross(tu, tq)) * B.x; p += d; if (k == 0) n = normalize(n0 + (N - vec3(0, -1, 0)) * 1.3); }
  else if (k == 2 || k == 4){ vec4 B = texelFetch(uPart, ivec2(1, id), 0); float s = aS.x, w = pow(s, 1.7); p += A.xyz * w; p.z -= B.w * w; }
  else { vec4 B = texelFetch(uPart, ivec2(1, id), 0), Q = texelFetch(uPart, ivec2(2, id), 0), C = texelFetch(uPart, ivec2(3, id), 0); vec3 r = p - B.xyz; float a = C.w * aS.x; vec4 q = vec4(C.xyz * sin(a * .5), cos(a * .5)); r = turn(Q, turn(q, r)); n = turn(Q, turn(q, n0)); p = B.xyz + A.xyz + r; }
  vec3 l = normalize(uLampAt - p), c = normalize(uCandleAt - p); float s = k == 0 ? 1. : k == 3 || k == 5 ? .75 : 0.;   // the light on it as it was painted, changed as it turns
  #define R(L) mix(1., clamp(soft(n, L) / soft(n0, L), .45, 1.9), s)
  vA = vec4(R(normalize(vec3(-p.x, 1. - p.y + .1, .5 - p.z))), R(normalize(vec3(.5, .79, .35))), R(normalize(vec3(.34, .65, .68))), R(normalize(vec3(-.5, .79, .35))));
  vB = vec4(R(normalize(vec3(-.1, -.85, .6))), R(l), R(vec3(0, -.6, .8)), R(c)); vT = aT; vZ = k == 2 ? p.z : 1.; gl_Position = uCam * vec4(p, 1);
}`;
const FS = `
in vec2 vT; in vec4 vA, vB; in float vZ; out vec4 o; uniform sampler2D uSheet, uFront; uniform vec3 uC[8]; uniform vec4 uCut; uniform vec2 uSize; uniform float uGain, uFoot, uTopShade, uFlashIn; uniform vec3 uBeam;
${DEC}${FINISH}
void main(){
  vec2 uv = gl_FragCoord.xy / uSize, p = uCut.xy + vec2(uv.x, 1. - uv.y) * uCut.zw; float a = 1. - texture(uFront, p).r; if (a < .02) discard;
  vec3 c = vec3(0); for (int i = 0; i < 8; i++) if (dot(uC[i], vec3(1)) > .0005) c += dec(textureGrad(uSheet, (vT + vec2(i % 4, i / 4)) / vec2(4, 2), dFdx(vT) / vec2(4, 2), dFdy(vT) / vec2(4, 2)).rgb) * uC[i] * (i < 4 ? vA[i] : vB[i - 4]);
  o = vec4(finish(c, uv, p), a);
}`;
const BLOCK_VS = 'layout(location=0) in vec3 aP; uniform mat4 uCam; void main(){ gl_Position = uCam * vec4(aP, 1); }', BLOCK_FS = 'out vec4 o; void main(){ o = vec4(0); }';
// solid things of the room that a leaf or a curtain can go behind: x, y, z from and to
const BLOCKS = [[-0.88, 0.88, 0.80, 1.03, 0.09, 0.12], [1.13, 1.72, 0.80, 1, 0.66, 0.682], [1.17, 1.38, 0.84, 0.97, 0.682, 0.87]], POTS = [[-0.6, 0.9, 0.12, 0.241, 0.066], [1.5, 0.88, 0.682, 0.769, 0.048]];

/** How a curtain hangs at rest: how much it is gathered at a height, and where a point of it is. */
const gather = q => Math.exp(-(((q - 0.66) / 0.24) ** 2)) * 0.5, wide = q => 0.30 * (1 - gather(q) * 0.75);

export class Cloth {
  constructor(gl, bin, rand) {
    this.gl = gl; this.P = program(gl, VS, FS); this.B = program(gl, BLOCK_VS, BLOCK_FS); this.t = rand() * 90; this.r = rand; this.left = 0; this.shoves = [];
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, bin, gl.STATIC_DRAW);
    [[4, gl.SHORT, true, 0], [4, gl.BYTE, true, 8], [2, gl.UNSIGNED_SHORT, true, 12], [2, gl.UNSIGNED_SHORT, true, 16]].forEach(([n, t, norm, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, norm, 20, o); });
    const I = []; for (const { rows, cols, at } of SOFTS) for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = at + r * cols + c; I.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
    this.count = I.length; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    const T = [], quad = (a, b, c, d) => T.push(...a, ...b, ...c, ...b, ...d, ...c); for (const [x0, x1, y0, y1, z0, z1] of BLOCKS) { quad([x0, y0, z0], [x1, y0, z0], [x0, y0, z1], [x1, y0, z1]); quad([x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1]); quad([x0, y0, z0], [x0, y1, z0], [x0, y0, z1], [x0, y1, z1]); quad([x1, y0, z0], [x1, y1, z0], [x1, y0, z1], [x1, y1, z1]); quad([x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0]); }
    for (const [x, y, z0, z1, r] of POTS) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28318, b = (i + 1) / 24 * 6.28318, p = q => [x + r * Math.cos(q), y + r * Math.sin(q)]; quad([...p(a), z0], [...p(b), z0], [...p(a), z1], [...p(b), z1]); }
    this.blocks = T.length / 3; this.bvao = gl.createVertexArray(); gl.bindVertexArray(this.bvao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(T), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return t; };
    this.dt = tex(NU, NQ * 2); this.pt = tex(COLS, SOFTS.length); this.cloth = new Float32Array(NU * NQ * 2 * 4); this.parts = new Float32Array(COLS * SOFTS.length * 4);
    // cloth: how far each point has moved (x, y) and how fast
    this.D = [0, 1].map(() => ({ x: new Float32Array(NU * NQ), y: new Float32Array(NU * NQ), vx: new Float32Array(NU * NQ), vy: new Float32Array(NU * NQ), fx: new Float32Array(NU * NQ), fy: new Float32Array(NU * NQ) }));
    // plants: a spring for each stem (two ways), and for each leaf its nod, its roll and its tip
    this.stems = new Map(); this.leaves = [];
    SOFTS.forEach((s, id) => {
      if (s.k === 2 || s.k === 4) { const L = Math.hypot(...s.tip.map((v, i) => v - s.base[i])), vine = s.k === 4; this.stems.set(s.plant, { id, s, L, vine, f: vine ? 0.5 * Math.sqrt(G / Math.max(0.08, L)) / 3.14159 : 1.75 * (0.20 / L) ** 0.6 * (0.88 + rand() * 0.24), x: 0, y: 0, vx: 0, vy: 0, ax: 0 }); }
      if (s.k === 3 || s.k === 5) { const big = s.k === 3; this.leaves.push({ id, s, big, f: (big ? 2.5 * (0.12 / s.len) : 3.6) * (0.85 + rand() * 0.3), a: 0, va: 0, b: 0, vb: 0, c: 0, vc: 0, up: [0, 1, 2].map(i => { const d = s.dir, e = s.across; return e[(i + 1) % 3] * d[(i + 2) % 3] - e[(i + 2) % 3] * d[(i + 1) % 3]; }) }); }
    });
    for (let i = 0; i < 240; i++) this.solve(1 / 60, 0.05);
    this.share();
  }

  /** The draught at a place now: mostly still, with a soft puff now and then that crosses the room. */
  air(x, wind) {
    const t = this.t - Math.abs(x) * 0.35, n = Math.sin(t * 0.43) + Math.sin(t * 0.71 + 2) * 0.8 + Math.sin(t * 0.27 + 5) * 0.7, puff = Math.max(0, n * 0.55 - 0.15), flutter = Math.sin(t * 2.9 + x * 4) * 0.5 + Math.sin(t * 4.7 + 1.3) * 0.3;
    return (0.16 + puff * 1.6 + wind * 1.4) * (1 + flutter * (0.25 + wind * 0.5));
  }
  /** wind: how hard it blows outside, 0 to 1 or a little more */
  step(dt, wind) { this.left = Math.min(this.left + dt, 0.06); while (this.left > 1 / 121) { this.solve(1 / 120, wind); this.left -= 1 / 120; for (const v of this.shoves) { v.t += 1 / 120; const k = Math.sin(Math.min(1, v.t / 0.4) * Math.PI) / 20; this.push(v.x, v.y, v.vx * k, v.vy * k); } this.shoves = this.shoves.filter(v => v.t < 0.4); } this.share(); }
  solve(h, wind) {
    this.t += h; const t = this.t, dz = DROP / (NQ - 1), T = q => G * (1 - q) * DROP + (q < TIE ? 2.2 : 0.25);
    this.D.forEach((d, k) => {   // cloth: each point is pulled straight by the weight hanging below it
      const side = k ? 1 : -1, at = q => (q - 1) * NU;
      for (let q = 1; q < NQ; q++) {
        const u0 = q / (NQ - 1), up = T(u0 - 0.5 / (NQ - 1)), dn = q < NQ - 1 ? T(u0 + 0.5 / (NQ - 1)) : 0, held = Math.exp(-(((u0 - TIE) / 0.035) ** 2)) * 3000, w = this.air(side * (1.2 - u0 * 0.5), wind), row = q * NU;
        for (let i = 0; i < NU; i++) {
          const j = row + i, u = i / (NU - 1), a = at(q) + i, b = q < NQ - 1 ? j + NU : j, l = i ? j - 1 : j, r = i < NU - 1 ? j + 1 : j, loose = 0.25 + 0.75 * u, ripple = Math.sin(t * 1.7 - u0 * 5 + i * 1.9 + k * 2) * 0.35 + Math.sin(t * 2.6 - u0 * 8 + i * 0.8) * 0.25;
          const tug = 12, x = d.x[j], y = d.y[j], soft = u0 > TIE ? 1 : 0.8;
          d.fx[j] = (up * (d.x[a] - x) + dn * (d.x[b] - x)) / (dz * dz) + tug * (d.x[l] + d.x[r] - 2 * x) * 4 - (held + 4500 * x * x) * x - 1.5 * d.vx[j] + side * w * loose * (0.50 + 0.9 * ripple) * soft;
          d.fy[j] = (up * (d.y[a] - y) + dn * (d.y[b] - y)) / (dz * dz) + tug * (d.y[l] + d.y[r] - 2 * y) * 3 - (held + 4500 * y * y) * y - 1.7 * d.vy[j] - w * loose * (0.95 + 1.7 * ripple) * soft;
          if (y > 0.03) d.fy[j] -= (y - 0.03) * 400;   // the wall is behind it
        }
      }
      for (let j = NU; j < NU * NQ; j++) { d.vx[j] += d.fx[j] * h; d.vy[j] += d.fy[j] * h; d.x[j] += d.vx[j] * h; d.y[j] += d.vy[j] * h; }
    });
    for (const s of this.stems.values()) {
      const w = this.air(s.s.tip[0], wind) * (s.vine ? 0.55 : 1), k = (s.f * 6.2832) ** 2, c = 2 * (s.vine ? 0.07 : 0.10) * s.f * 6.2832, own = Math.sin(t * 1.3 + s.id * 2.4) * 0.5, side = s.s.tip[0] < 0 ? -1 : 1, lever = s.vine ? 1 : s.L / 0.2;
      s.ax = -k * s.x - c * s.vx + side * w * (1.3 + own) * lever; const ay = -k * s.y - c * s.vy - w * (0.55 - own * 0.6) * lever; s.vx += s.ax * h; s.vy += ay * h; s.x += s.vx * h; s.y += s.vy * h;
    }
    for (const l of this.leaves) {
      const s = this.stems.get(l.s.plant), w = this.air(l.s.base[0], wind), k = (l.f * 6.2832) ** 2, c = 2 * 0.09 * l.f * 6.2832, gust = Math.sin(t * 2.3 + l.id * 1.7) * 0.6 + Math.sin(t * 3.7 + l.id * 2.9) * 0.4, m = 1 / l.s.len;
      l.va += (-k * l.a - c * l.va + (w * (0.55 + 0.8 * gust) * l.s.dir[0] * -0.6 + w * gust * 0.7) * m * 2.4 - s.ax * l.s.dir[0] * m * 0.55) * h; l.a += l.va * h;
      l.vb += (-k * 0.7 * l.b - c * l.vb + w * (0.3 + gust) * m * 1.3 * (l.id % 2 ? 1 : -1)) * h; l.b += l.vb * h;
      l.vc += (-k * 2.6 * l.c - c * 1.5 * l.vc - (l.va * 5 - w * gust * 16)) * h; l.c += l.vc * h;
    }
  }
  /** A push that lasts a moment, as a hand would give it. */
  shove(x, y, vx, vy) { this.shoves.push({ x, y, vx, vy, t: 0 }); }
  /** Something brushes past, or pushes: at a place in the picture, with a speed across (picture widths a second) and into the room. */
  push(px, py, vx, vy = 0) {
    const s = px < 0.5 ? 0 : 1, sg = s ? 1 : -1, x = (px - 0.5) * CAM.width * 3.1 / CAM.dist, z = CAM.z - (py - CAM.horizon) * CAM.width * 3.1 / CAM.dist / CAM.aspect, q = (1.143 - z) / DROP, d = this.D[s]; let hit = false;
    if (q > 0.02 && q < 1.02) { const u = (1.045 - sg * x) / wide(q); if (u > -0.1 && u < 1.12) { hit = true; for (let j = 1; j < NQ; j++) for (let i = 0; i < NU; i++) { const g = Math.exp(-(((i / (NU - 1) - u) / 0.75) ** 2) - (((j / (NQ - 1) - q) / 0.14) ** 2)); d.vx[j * NU + i] = clamp(d.vx[j * NU + i] + vx * g, -1.4, 1.4); d.vy[j * NU + i] = clamp(d.vy[j * NU + i] + vy * g, -1.2, 1.2); } } }
    for (const l of this.leaves) { const m = l.s.base.map((v, i) => v + l.s.dir[i] * l.s.len * 0.5), [a, b] = project(m), r = Math.hypot(a - px, (b - py) / CAM.aspect); if (r > 0.045) continue; hit = true; const g = Math.exp(-((r / 0.030) ** 2)), st = this.stems.get(l.s.plant); st.vx = clamp(st.vx + vx * g * 0.7, -0.5, 0.5); st.vy = clamp(st.vy + vy * g * 0.5, -0.4, 0.4); l.va = clamp(l.va + (vx * l.s.dir[0] * -1.5 + vy * 3 + vx * 0.8) * g * 2.2, -5, 5); l.vb = clamp(l.vb + vx * g * 6, -5, 5); }
    return hit;
  }

  /** The state, written where the shader reads it. */
  share() {
    const C = this.cloth, P = this.parts; this.fast = 0; this.D.forEach((d, k) => {
      for (let i = 0; i < NU; i++) { let drop = 0; for (let q = 0; q < NQ; q++) { const j = q * NU + i, o = ((k * NQ + q) * NU + i) * 4; if (q) { const a = d.x[j] - d.x[j - NU], b = d.y[j] - d.y[j - NU]; drop += (a * a + b * b) / (2 * DROP / (NQ - 1)); } this.fast = Math.max(this.fast, Math.abs(d.vx[j]), Math.abs(d.vy[j])); C[o] = d.x[j]; C[o + 1] = d.y[j]; C[o + 2] = drop; } } });
    SOFTS.forEach((s, id) => { if (s.k < 2) { const o = id * COLS * 4; P[o + 3] = s.k; P[o + 4] = s.side; P[o + 5] = s.side < 0 ? 0 : NQ; } });
    for (const s of this.stems.values()) { const o = s.id * COLS * 4; P[o] = s.x; P[o + 1] = s.y; P[o + 3] = s.s.k; P.set(s.s.base, o + 4); P[o + 7] = (s.x * s.x + s.y * s.y) / (2 * s.L) * (s.vine ? -1 : 1.2); }
    for (const l of this.leaves) {
      const o = l.id * COLS * 4, s = this.stems.get(l.s.plant), w = l.big ? 1 : l.s.along ** 1.7, tilt = l.big ? 1.7 / s.L : 0.8 / s.L; P[o] = s.x * w; P[o + 1] = s.y * w; P[o + 2] = -(s.x * s.x + s.y * s.y) / (2 * s.L) * w * (s.vine ? -1 : 1.2); P[o + 3] = l.s.k; P.set(l.s.base, o + 4);
      // it leans with its stem, nods about its width, rolls about its rib; small turns, so they add
      const S = l.s, sg = s.vine ? -1 : 1, x = -s.y * tilt * sg * 0.7 + S.across[0] * l.a + S.dir[0] * l.b, y = s.x * tilt * sg * 0.7 + S.across[1] * l.a + S.dir[1] * l.b, z = S.across[2] * l.a + S.dir[2] * l.b, m = 1 / Math.sqrt(1 + (x * x + y * y + z * z) / 4);
      P[o + 8] = x / 2 * m; P[o + 9] = y / 2 * m; P[o + 10] = z / 2 * m; P[o + 11] = m; P.set(S.across, o + 12); P[o + 15] = clamp(l.c, -0.6, 0.6);
    }
  }

  draw(cam, V, colours, tex, lampAt, candleAt) {
    const gl = this.gl, { p, u } = this.P; gl.enable(gl.DEPTH_TEST); gl.colorMask(false, false, false, false); gl.useProgram(this.B.p); gl.uniformMatrix4fv(this.B.u.uCam, false, cam); gl.bindVertexArray(this.bvao); gl.drawArrays(gl.TRIANGLES, 0, this.blocks); gl.colorMask(true, true, true, true);
    gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); const on = (i, t, name) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], i); };
    on(0, tex.soft, 'uSheet'); on(1, tex.room_front, 'uFront'); on(2, this.dt, 'uCloth'); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NU, NQ * 2, gl.RGBA, gl.FLOAT, this.cloth); on(3, this.pt, 'uPart'); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, SOFTS.length, gl.RGBA, gl.FLOAT, this.parts); gl.activeTexture(gl.TEXTURE0);
    gl.uniformMatrix4fv(u.uCam, false, cam); gl.uniform3fv(u.uC, colours); gl.uniform4fv(u.uCut, V.Cut); gl.uniform2f(u.uSize, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.uniform3fv(u.uLampAt, lampAt); gl.uniform3fv(u.uCandleAt, candleAt); gl.uniform3fv(u.uBeam, V.Beam); for (const k of ['Gain', 'Foot', 'TopShade', 'FlashIn']) gl.uniform1f(u['u' + k], V[k]);
    gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  }
}
