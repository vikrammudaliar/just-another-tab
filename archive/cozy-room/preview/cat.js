// The cat: a mesh with bones (models/cat.py) wearing real fur, drawn as two dozen thin shells, each a little further out
// and a little sparser. Its poses are turns of its bones; motion.js moves it from one to the next, habits.js decides when.
import { program, mul, place, apply } from './gl.js';
import { MESH, BONES } from './bones.js';

const N = BONES.length, IX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const both = o => { const r = {}; for (const [k, v] of Object.entries(o)) if (/^(arm|fore|paw|thigh|shin|foot|ear)$/.test(k)) { r[k + 'L'] = v; r[k + 'R'] = [-v[0], v[1], -v[2]]; } else r[k] = v; return r; };
const tail = f => Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => ['t' + i, f(i)]));

// each pose: turns [about x, y, z] of the bones, from standing; `at` is where the cat stands (turn, and a shift on the bed)
export const POSES = {
  stand: { ...both({ neck: [0, -0.10, 0], head: [0, 0.10, 0] }), ...tail(i => [0, [0.42, 0.16, 0.10, 0.02, -0.08, -0.16, -0.20][i], 0]) },
  sit: { ...both({neck: [0,0.02,0], head: [0,0.62,0], hips: [0,-0.62,0], sp1: [0,0.15,0], sp2: [0,0.28,0], chest: [0,-0.4,0], arm: [-0.03,0.65,0], fore: [0,-0.22,-0.11], paw: [-0.26,2.08,0.06], thigh: [0.05,-0.76,-0.04], shin: [0.04,0.25,-0.08], foot: [0.36,0.47,-0.03], t0: [0,-0.42,0.3], t1: [0,0.46,0.44], t2: [0,-0.06,0.44], t3: [0,-0.55,0.44], t4: [0,-0.71,0.44], t5: [0,-0.18,0.44], t6: [0,1.91,0.44]}) },
  lie: { ...both({hips: [0,0,0], sp1: [0,0,0], sp2: [0,-0.05,0], chest: [0,-0.1,0], neck: [0,-0.25,0], head: [0,0.34,0], arm: [0.29,-1,-0.3], fore: [-0.27,-0.16,-0.05], paw: [-0.04,0.75,-0.02], thigh: [0.29,-1.79,0], shin: [0.02,1.16,-0.02], foot: [0.03,0.03,0.02], t0: [0,-1.03,0.25], t1: [0,-0.04,0.36], t2: [0,0.02,0.36], t3: [0,0.39,0.36], t4: [0,-0.54,0.36], t5: [0,-0.78,0.36], t6: [0,-0.71,0.36]}) },
  curl: { ...both({hips: [0,0.05,-0.35], sp1: [0,0,0.42], sp2: [0,0,0.5], chest: [0,0.05,0.55], neck: [0,0.42,0.6], head: [0.12,0.12,0.45], armL: [0.74,-1.36,0.24], foreL: [-0.7,-1.01,-0.68], pawL: [-0.06,0.5,-0.06], armR: [0.26,-1.54,0.42], foreR: [0.3,0.27,0.07], pawR: [0.02,0.75,0.02], thighL: [0.21,-1.4,0.01], shinL: [0,-0.41,0.02], footL: [0,1.18,0], thighR: [-0.2,-1.53,0.01], shinR: [0,-0.15,-0.02], footR: [0,1.03,0], t0: [0,-1.21,-0.35], t1: [0,-0.02,-0.35], t2: [0,0.25,-0.42], t3: [0,0.13,-0.42], t4: [0,-0.68,-0.42], t5: [0,-0.9,-0.42], t6: [0,-0.86,-0.42]}) },
  // the second half of a stretch: weight forward, hind legs left behind
  lean: { ...both({ hips: [0, 0.10, 0], sp1: [0, 0.02, 0], sp2: [0, -0.06, 0], chest: [0, -0.16, 0], neck: [0, -0.22, 0], head: [0, 0.08, 0] }), ...tail(i => [0, i < 1 ? 0.5 : i < 4 ? 0.12 : -0.1, 0]) },
  knead: { ...both({ hips: [0, 0.03, 0], sp2: [0, 0.05, 0], chest: [0, 0.06, 0], neck: [0, 0.42, 0], head: [0, 0.34, 0] }), ...tail(i => [0, i < 1 ? -0.5 : i < 4 ? -0.08 : 0.16, 0]) },
  stretch: { ...both({hips: [0,0.42,0], sp1: [0,0.08,0], sp2: [0,-0.15,0], chest: [0,-0.2,0], neck: [0,-0.4,0], head: [0,0.05,0], arm: [0,-1.2,0], fore: [0,-0.07,0], paw: [0,0.58,0], thigh: [0.05,-0.31,0.02], shin: [0,-0.01,0], foot: [0,-0.15,0]}), ...tail(i => [0, i < 1 ? 0.35 : 0.26, 0]) },
};

const SKIN = `
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in uvec4 aI; layout(location=4) in vec4 aW;
uniform vec4 uB[${N * 3}]; uniform mat4 uView, uModel;
vec3 bend(vec3 p, float w){ vec3 o = vec3(0); for (int k = 0; k < 4; k++){ int i = int(aI[k]) * 3; vec4 q = vec4(p, w); o += aW[k] * vec3(dot(uB[i], q), dot(uB[i + 1], q), dot(uB[i + 2], q)); } return o; }`;
export const LIGHTS = `
uniform vec3 uLampAt, uLamp, uCandleAt, uCandle, uSky, uFill, uFairy, uSunTo, uSun; uniform float uGain;
vec3 tone(vec3 x){ x *= uGain; return pow(clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
float wrap(vec3 n, vec3 l, float w){ return max(0., (dot(n, l) + w) / (1. + w)); }
vec3 lit(vec3 p, vec3 n, float w){
  vec3 a = uLampAt - p, b = uCandleAt - p; float da = dot(a, a), db = dot(b, b);
  return uLamp * wrap(n, a / sqrt(da), w) / (.12 + da) + uCandle * wrap(n, b / sqrt(db), w) / (.05 + db)
    + uSky * (wrap(n, normalize(vec3(-.35, .8, .5)), .35) + wrap(n, normalize(vec3(.3, .7, .75)), .35)) * .5 + uSun * wrap(n, uSunTo, .25)
    + uFill * (.55 * wrap(n, normalize(vec3(-.1, -.85, .6)), .8) + .45 * (.5 + .5 * n.z)) + uFairy * wrap(n, vec3(-.1, .3, .95), .5);
}`;
const FUR_VS = SKIN + `
uniform float uShell; uniform vec2 uGust; out vec3 vR, vN, vP; out float vL;
void main(){
  float L = aC.w * .025, s = uShell; vec3 n = normalize(aN.xyz), c = aC.xyz;
  vec3 P = aP * .4; vec3 N0 = bend(n, 0.), C0 = bend(c, 0.);
  vec3 q = bend(P, 1.) + normalize(N0) * L * s * (1. - .28 * s) + C0 * L * s * s * .85;
  vec4 w = uModel * vec4(q, 1); w.z -= L * s * s * .16; vR = P; vL = L; vN = normalize(mat3(uModel) * (N0 - C0 * .25 * s)); vP = w.xyz; gl_Position = uView * w;
}`;
const FUR_FS = LIGHTS + `
in vec3 vR, vN, vP; in float vL; uniform float uShell; uniform vec3 uEye; out vec4 o;
float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 coat(vec3 p){
  float ay = abs(p.y), n = vn(p * 60.), n2 = vn(p * 190.); vec3 gold = vec3(.80, .40, .125), dark = vec3(.50, .19, .045), pale = vec3(.95, .82, .64); float st, w;
  if (p.x > .118 && p.z > .172){   // the head: an M on the brow, stripes on the cheeks, pale muzzle and chin
    float brow = smoothstep(.236, .252, p.z) * smoothstep(.135, .165, p.x); st = brow * smoothstep(.25, .8, sin(ay * 420. + .6 + n * 1.5)); st = max(st, smoothstep(.1, .7, sin((p.z - .2 + (p.x - .15) * .35) * 330. + n * 2.)) * smoothstep(.040, .050, ay) * smoothstep(.25, .235, p.z) * .8);
    st = max(st, smoothstep(.150, .125, p.x) * smoothstep(.2, .8, sin(p.x * 520. + n * 2.)) * .6);
    w = smoothstep(.030, .020, length((p - vec3(.214, 0, .199)) * vec3(.8, .92, 1.15))); w = max(w, smoothstep(.196, .186, p.z) * smoothstep(.165, .185, p.x));
    float ear = smoothstep(.262, .272, p.z) * smoothstep(.1495, .1535, p.x + (p.z - .26) * .10); vec3 c = mix(mix(gold, dark, st * .8), pale, w); float m = abs(p.z - (.2000 + (ay - .0065) * (ay - .0065) * 95.)); m = min(m, max(ay, max(.2035 - p.z, p.z - .211))); c *= 1. - .72 * smoothstep(.0016, .0007, m) * step(ay, .0135) * step(.205, p.x); return mix(c, vec3(.86, .50, .42), ear * .8 * smoothstep(.026, .018, abs(ay - .046)));
  }
  if (p.x < -.165){ st = smoothstep(-.1, .5, sin(p.x * 190. + n * 1.2)); w = smoothstep(-.350, -.362, p.x); return mix(mix(gold, dark, st * .75), pale, w); }
  float back = smoothstep(.095, .16, p.z); st = smoothstep(.05, .65, sin(p.x * 175. + n * 3.4 + ay * 22. + sin(p.z * 60.) * .6)) * back; st = max(st, smoothstep(.013, .006, ay) * smoothstep(.17, .19, p.z) * .9);
  st = max(st, smoothstep(.2, .7, sin(p.z * 330. + n * 2.)) * smoothstep(.115, .1, p.z) * smoothstep(.040, .046, ay) * .7);
  w = smoothstep(.040, .028, p.z); w = max(w, smoothstep(.112, .098, p.z + n * .012) * smoothstep(.044, .034, ay) * step(-.09, p.x)); w = max(w, smoothstep(.092, .108, p.x + n * .01) * smoothstep(.036, .024, ay) * step(p.z, .205));
  return mix(mix(gold, dark, st * .8), pale, w) * (.92 + .16 * n2);
}
void main(){
  float s = uShell, a = 1.; vec3 q = vR * 560.; float cl = vn(vR * 230.);
  if (s > 0.){ q += (vn(vR * 330.) - .5) * 1.2; vec3 i = floor(q), f = fract(q) - .5; float len = .45 + .55 * h3(i); len *= .72 + .42 * cl; if (s > len) discard; float r = length(f.xy * f.xy + f.yz * f.yz + f.zx * f.zx); a = smoothstep(.40, .10, r) * smoothstep(1., .35, s / len); a = max(a, (1. - s * 1.7) * .9); if (a < .02) discard; if (vL < .0016) a *= .6; }
  vec3 n = normalize(vN), v = normalize(vec3(0, ${'-2.2'}, .75) - vP), c = coat(vR); float ao = mix(.50, 1.08, s) * (.80 + .3 * cl);
  vec3 L = lit(vP, n, .42); float rim = pow(1. - max(0., dot(n, v)), 2.4); L += (uSky * .9 + uSun * .8) * rim * smoothstep(-.35, .45, n.y * .6 + n.z * .8) * (.4 + s);
  c = pow(c, vec3(mix(1.18, .94, s))); o = vec4(tone(c * L * ao), a);
}`;
// eyes, nose and whiskers ride on the head
const FACE_VS = `
layout(location=0) in vec3 aP; uniform mat4 uView, uHead; uniform vec3 uAt, uSize; uniform float uTurn; out vec3 vL, vN, vP;
void main(){ vL = aP; float s = sin(uTurn), c = cos(uTurn); vec3 q = aP * uSize; q.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c); vec4 w = uHead * vec4(uAt + q, 1); vP = w.xyz; vec3 n = aP; n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); vN = normalize(mat3(uHead) * n); gl_Position = uView * w; }`;
const FACE_FS = LIGHTS + `
in vec3 vL, vN, vP; uniform float uKind, uOpen, uPupil, uHappy; uniform vec2 uLook; uniform vec3 uIris; out vec4 o;
void main(){
  vec3 n = normalize(vN), L = lit(vP, n, .5);
  if (uKind > 1.5){ o = vec4(tone(vec3(.95, .9, .82) * (L * .7 + .05)), .75); return; }   // whiskers
  if (uKind > .5){ float g = pow(max(0., dot(reflect(-normalize(vec3(0, -2.2, .75) - vP), n), normalize(vec3(-.4, -.2, .9)))), 20.); vec3 c = mix(vec3(.80, .33, .29), vec3(.35, .10, .10), smoothstep(-.1, -.7, vL.z)); o = vec4(tone(c * L + g * .25 * L), 1); return; }   // the nose
  vec2 e = vec2(vL.y, vL.z) / max(.35, vL.x); if (vL.x < .05) discard;
  float top = mix(-.28, .78, uOpen) - e.x * e.x * mix(-.55, .55, uOpen), low = mix(-.40, -.70, uOpen) + e.x * e.x * mix(.55, .5, uOpen); if (uHappy > 0.){ float hap = .15 - e.x * e.x * .5; top = mix(top, hap, uHappy); low = mix(low, hap - .12, uHappy); }
  float inside = smoothstep(0., .07, top - e.y) * smoothstep(0., .07, e.y - low);
  float edge = smoothstep(.17, .05, min(abs(e.y - top), abs(e.y - low) + .05)) * smoothstep(1.0, .8, abs(e.x)); vec3 skin = mix(vec3(.80, .40, .125), vec3(.93, .72, .50), .35);
  vec3 lid = mix(skin * L * .72, vec3(.05, .02, .012) * L, edge);
  vec2 g = e - uLook; float r = length(g); vec3 iris = mix(uIris, uIris * vec3(.35, .45, .25), smoothstep(.34, .74, r)); iris *= .75 + .5 * smoothstep(.5, -.5, g.y);
  float pr = length(g / vec2(mix(.12, .50, uPupil), .56)); vec3 ball = mix(vec3(.012), iris, smoothstep(.86, 1.02, pr)); ball = mix(ball, vec3(.03, .015, .01), smoothstep(.70, .80, r));
  ball *= L * .85 + .10 * (L.r + L.g + L.b) + .02; ball *= 1. - .6 * smoothstep(.35, 0., top - e.y);
  float sh = smoothstep(.17, .10, length(e - uLook * .6 - vec2(-.20, .28))) + .5 * smoothstep(.10, .05, length(e - uLook * .6 - vec2(.20, -.18))); ball += sh * (.25 + .8 * (L.r + L.g + L.b) / 3.);
  float a = smoothstep(1.12, .98, length(e)); if (a * max(inside, max(edge, step(uOpen, .5))) < .02) discard;
  o = vec4(tone(mix(lid, ball, inside)), a * max(max(inside, edge), .0 + smoothstep(.6, .3, uOpen)));
}`;

export class Cat {
  constructor(gl, bin) {
    this.gl = gl; this.fur = program(gl, FUR_VS, FUR_FS); this.face = program(gl, FACE_VS, FACE_FS); this.shells = 24;
    const n = MESH.verts, vb = gl.createBuffer(), ib = gl.createBuffer(); let o = 0;
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    const pos = n * 6 + (n * 6 % 4 ? 2 : 0), verts = pos + n * 16; gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, 0, verts), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 0, 0); o = pos;
    for (const [i, t, ints] of [[1, gl.BYTE], [2, gl.BYTE], [3, gl.UNSIGNED_BYTE, 1], [4, gl.UNSIGNED_BYTE]]) { gl.enableVertexAttribArray(i); if (ints) gl.vertexAttribIPointer(i, 4, t, 0, o); else gl.vertexAttribPointer(i, 4, t, true, 0, o); o += n * 4; }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, verts, MESH.index * 2), gl.STATIC_DRAW);
    // a ball for the eyes and nose; the whiskers as thin blades
    const P = [], I = [], K = 18; for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) { const a = Math.PI * j / K, b = Math.PI * (i / K * 1.2 - 0.6); P.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)); } for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const a = j * (K + 1) + i; I.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); }
    this.ball = this.simple(P, I); this.whisk = { P: new Float32Array(8 * 7 * 6), n: 0 }; const wi = []; for (let w = 0; w < 8; w++) for (let k = 0; k < 6; k++) { const a = w * 14 + k * 2; wi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } this.whisk.mesh = this.simple(this.whisk.P, wi, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null);
    this.pal = new Float32Array(N * 12); this.at = [0, 0, 0];
    this.lick = 0; this.whisk0 = 0; this.open = 1; this.happy = 0; this.look = [0, 0]; this.iris = [0.62, 0.62, 0.12]; this.pupil = 0.4;
  }
  simple(P, I, use) { const gl = this.gl, v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), use || gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); return { v, b, n: I.length }; }

  /** Wear these bones (motion.js), standing at x, y on the bed. breath: how full its chest is, 0 to 1; ribs and belly in turn */
  pose(M, { x, y, z, turn = 0, size = 1, breath = [0, 0] }) {
    this.mats = M;
    M.forEach((m, i) => { const n = BONES[i][0], k = n === 'chest' || n === 'sp2' ? breath[0] : n === 'sp1' || n === 'hips' ? breath[1] : 0; let q = m; if (k) { const h = BONES[i][2], s = 1 + k * 0.045, b = new Float32Array([1, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, h[1] * (1 - s), h[2] * (1 - s), 1]); q = mul(m, b); } for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) this.pal[i * 12 + r * 4 + c] = q[c * 4 + r]; });
    this.model = place(x, y, z, 0, 0, turn, size);
    // where it touches the bed: a patch round its paws and rump, for its shadow
    const f = [['pawL', 1], ['pawR', 1], ['footL', 1], ['footR', 1], ['hips', 1], ['hips', 0]].map(([n, e]) => apply(this.model, apply(M[IX[n]], BONES[IX[n]][2 + e]))), xs = f.map(p => p[0]), ys = f.map(p => p[1]), mid = a => (Math.min(...a) + Math.max(...a)) / 2, half = a => (Math.max(...a) - Math.min(...a)) / 2;
    this.ground = [mid(xs), mid(ys) - 0.01, half(xs) * 0.8 + 0.045, half(ys) * 0.7 + 0.035]; this.head = mul(this.model, M[IX.head]); this.size = size;
  }

  lights(P, L) { const gl = this.gl; for (const k of ['LampAt', 'Lamp', 'CandleAt', 'Candle', 'Sky', 'Fill', 'Fairy', 'SunTo', 'Sun']) gl.uniform3fv(P.u['u' + k], L[k]); gl.uniform1f(P.u.uGain, L.gain); }

  draw(view, L) {
    const gl = this.gl, F = this.fur, E = this.face;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.useProgram(F.p); this.lights(F, L); gl.uniform4fv(F.u.uB, this.pal); gl.uniformMatrix4fv(F.u.uView, false, view); gl.uniformMatrix4fv(F.u.uModel, false, this.model); gl.bindVertexArray(this.vao);
    gl.uniform1f(F.u.uShell, 0); gl.drawElements(gl.TRIANGLES, MESH.index, gl.UNSIGNED_SHORT, 0);
    // eyes go under the fur, so the lids sit in it
    gl.useProgram(E.p); this.lights(E, L); gl.uniformMatrix4fv(E.u.uView, false, view); gl.uniformMatrix4fv(E.u.uHead, false, this.head); gl.bindVertexArray(this.ball.v);
    gl.uniform1f(E.u.uKind, 0); gl.uniform1f(E.u.uOpen, this.open); gl.uniform1f(E.u.uHappy, this.happy); gl.uniform1f(E.u.uPupil, this.pupil); gl.uniform2fv(E.u.uLook, this.look); gl.uniform3fv(E.u.uIris, this.iris); gl.uniform3f(E.u.uSize, 0.0205, 0.0205, 0.0205);
    for (const s of [1, -1]) { gl.uniform3f(E.u.uAt, 0.1942, s * 0.0285, 0.2240); gl.uniform1f(E.u.uTurn, s * 0.30); gl.drawElements(gl.TRIANGLES, this.ball.n, gl.UNSIGNED_SHORT, 0); }
    gl.uniform1f(E.u.uKind, 1); gl.uniform1f(E.u.uTurn, 0); gl.uniform3f(E.u.uAt, 0.2205, 0, 0.2135); gl.uniform3f(E.u.uSize, 0.0062, 0.0068, 0.0046); gl.drawElements(gl.TRIANGLES, this.ball.n, gl.UNSIGNED_SHORT, 0);
    if (this.lick > 0.02) { gl.uniform3f(E.u.uAt, 0.2165 + 0.006 * this.lick, 0, 0.1975 - 0.004 * this.lick); gl.uniform3f(E.u.uSize, 0.0095 * this.lick, 0.0052, 0.0022); gl.drawElements(gl.TRIANGLES, this.ball.n, gl.UNSIGNED_SHORT, 0); }   // its tongue
    gl.useProgram(F.p); gl.bindVertexArray(this.vao); gl.depthMask(false);
    for (let i = 1; i <= this.shells; i++) { gl.uniform1f(F.u.uShell, i / this.shells); gl.drawElements(gl.TRIANGLES, MESH.index, gl.UNSIGNED_SHORT, 0); }
    // whiskers
    const W = this.whisk.P; let k = 0; for (const s of [1, -1]) for (let w = 0; w < 4; w++) { const a = (w - 1.4) * 0.22, len = 0.058 - Math.abs(w - 1.5) * 0.006; for (let i = 0; i < 7; i++) { const u = i / 6, x = 0.214 - u * u * 0.030 - w * 0.0015, y = s * (0.013 + u * len), z = 0.2045 - (w - 1.5) * 0.0032 - Math.sin(a) * u * len - u * u * 0.012 + (this.happy * 0.006 + this.whisk0) * u, t = 0.00055 * (1 - u * 0.85); W[k++] = x; W[k++] = y; W[k++] = z + t; W[k++] = x; W[k++] = y; W[k++] = z - t; } }
    gl.useProgram(E.p); gl.uniform1f(E.u.uKind, 2); gl.uniform3f(E.u.uAt, 0, 0, 0); gl.uniform3f(E.u.uSize, 1, 1, 1); gl.bindVertexArray(this.whisk.mesh.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.whisk.mesh.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, W); gl.drawElements(gl.TRIANGLES, this.whisk.mesh.n, gl.UNSIGNED_SHORT, 0);
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
}
