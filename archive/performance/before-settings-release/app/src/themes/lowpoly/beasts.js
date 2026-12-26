// More of the forest's animals, in the same facets as the deer: elephants with a calf, a bear with her cub, swans and
// ducks on the water; and the rare sightings: a white stag, a balloon, a shower of meteors.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

export const COATS2 = {
  elephant: { coat: '#8f9099', back: '#a4a4ac', belly: '#7c7a84', ear: '#a08f94', leg: '#83848e', hoof: '#cfc6ba', tusk: '#f6efdc', eye: '#17110e' },
  bear: { coat: '#6b4429', back: '#7d5232', belly: '#573620', snout: '#b98a5c', ear: '#54341f', leg: '#5c3a22', hoof: '#2a1a12', nose: '#1a1210', eye: '#140d0a' },
  swan: { body: '#f7f9fc', wing: '#e2eaf4', beak: '#f08a30', eye: '#17110e' }, duck: { body: '#b9ab98', wing: '#8a755c', neck: '#2f8a5a', beak: '#f0b430', chest: '#7a4a30', eye: '#17110e' },
};

let SH = null;
const shapes = fan => SH || (SH = {
  elephant: {
    body: fan([[-0.66, -0.72], [-0.6, -0.95], [-0.36, -1.08], [-0.02, -1.12], [0.3, -1.04], [0.5, -0.98], [0.54, -0.7], [0.42, -0.48], [0.05, -0.4], [-0.35, -0.44], [-0.58, -0.54]], [[0.26, -0.76, 0.5], [-0.3, -0.78, 0.52]], (x, y) => (y > -0.56 ? 'belly' : y < -0.95 ? 'back' : 'coat')),
    head: fan([[-0.14, -0.2], [0.02, -0.34], [0.2, -0.32], [0.32, -0.16], [0.35, 0.04], [0.26, 0.2], [0.06, 0.2], [-0.12, 0.12]], [[0.08, -0.08, 0.26]], (x, y) => (y < -0.2 ? 'back' : 'coat')),
    ear: fan([[0.04, -0.24], [-0.16, -0.32], [-0.36, -0.2], [-0.38, 0.02], [-0.24, 0.24], [-0.1, 0.3], [0.02, 0.08]], [[-0.16, -0.04, 0.12]], (x, y) => (y > 0.04 ? 'ear' : 'back')),
    eye: [{ p: [[0.19, -0.11, 0.28], [0.24, -0.1, 0.28], [0.2, -0.07, 0.28]], key: 'eye' }],
    tusk: fan([[0.24, 0.12], [0.33, 0.12], [0.47, 0.27], [0.42, 0.3], [0.26, 0.2]], [[0.34, 0.19, 0.06]], 'tusk'),
  },
  bear: {
    body: fan([[-0.66, -0.66], [-0.6, -0.92], [-0.34, -1.04], [-0.02, -0.98], [0.26, -1.08], [0.5, -0.98], [0.56, -0.7], [0.42, -0.44], [0.04, -0.36], [-0.36, -0.4], [-0.58, -0.48]], [[0.28, -0.74, 0.46], [-0.3, -0.72, 0.48]], (x, y) => (y > -0.5 ? 'belly' : y < -0.92 ? 'back' : 'coat')),
    neck: fan([[-0.1, -0.24], [0.24, -0.2], [0.26, 0.18], [-0.1, 0.28]], [[0.06, 0, 0.26]], 'coat'),
    head: fan([[-0.18, -0.16], [-0.02, -0.24], [0.14, -0.18], [0.24, -0.04], [0.2, 0.12], [0.02, 0.18], [-0.16, 0.12]], [[0.0, -0.03, 0.2]], (x, y) => (y < -0.12 ? 'back' : 'coat')),
    snout: fan([[0.14, -0.08], [0.32, -0.04], [0.38, 0.03], [0.32, 0.1], [0.12, 0.13]], [[0.24, 0.02, 0.17]], 'snout'),
    nose: [{ p: [[0.32, -0.05, 0.2], [0.4, -0.01, 0.2], [0.33, 0.03, 0.2]], key: 'nose' }], eye: [{ p: [[0.09, -0.07, 0.22], [0.14, -0.05, 0.22], [0.1, -0.02, 0.22]], key: 'eye' }],
    ear: fan([[-0.14, -0.18], [-0.13, -0.33], [-0.02, -0.33], [0.02, -0.2]], [[-0.06, -0.26, 0.05]], 'ear'),
  },
  bird: {
    body: fan([[-0.58, -0.34], [-0.36, -0.36], [0.1, -0.36], [0.4, -0.3], [0.46, -0.12], [0.3, 0.0], [-0.24, 0.0], [-0.46, -0.12]], [[0.04, -0.18, 0.24]], x => (x > 0.26 ? 'chest' : 'body')),
    wing: fan([[-0.52, -0.42], [-0.1, -0.46], [0.22, -0.34], [0.12, -0.14], [-0.24, -0.12]], [[-0.1, -0.3, 0.28]], 'wing'),
  },
});

export function drawElephant(E, g, A, { fan, limb, leg }) {
  const S = shapes(fan).elephant, t = E.t, k = A.young ? 1.15 : 1, NP = [0.52, -0.92], up = A.st === 'alert' ? 1 : 0, down = A.st === 'graze' ? 1 : 0;
  A.trunk = A.trunk == null ? 0 : A.trunk + (up - A.trunk) * 0.06; A.sip = A.sip == null ? 0 : A.sip + (down - A.sip) * 0.05;
  const nod = 0.12 * A.sip - 0.3 * A.trunk + Math.sin(t * 0.8 + A.chew) * 0.03, head = [nod, 0, 0, NP[0], NP[1]], far = [], near = [];
  for (const [px, off, front, list] of [[0.2, 0.75, 1, far], [-0.3, 0.5, 0, far], [0.34, 0.25, 1, near], [-0.44, 0, 0, near]]) {
    const ph = A.gait * 0.6 + off * TAU, w = Math.max(A.walk, A.bound), a1 = 1.57 - 0.3 * Math.sin(ph) * w, a2 = a1 + (front ? 0.05 : -0.05) + 0.5 * Math.max(0, Math.cos(ph)) * w;
    list.push(...leg([px, -0.56], a1, 0.28 * k, a2, 0.28 * k, [0.25, 0.2, 0.19, 0.2], ['leg', 'leg', 'hoof']));
  }
  // the trunk: a chain of narrowing segments, hanging and swinging, down to the grass, or curled up to call
  const trunk = []; let p = [0.27, 0.02], a = lerp(1.35, -0.5, A.trunk);
  for (let i = 0; i < 6; i++) { const w = 0.2 - i * 0.023, l = 0.15 * (A.young ? 0.8 : 1), q = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; trunk.push(...limb(p, q, w, w - 0.02, i % 2 ? 'coat' : 'back')); p = q; a += lerp(0.05 + Math.sin(t * 1.1 + A.chew + i * 0.4) * 0.09 - A.sip * 0.16, -0.32, A.trunk); }
  const flap = Math.sin(t * 1.5 + A.chew) * 0.16 + (A.trunk > 0.3 ? Math.sin(t * 7) * 0.12 : 0), tail = limb([-0.64, -0.86], [-0.76 + Math.sin(t * 2 + A.chew) * 0.07, -0.42], 0.05, 0.03, 'belly');
  E.figure(g, A, [{ tris: far, tint: 0.72 }, { tris: tail }, { tris: S.body }, { tris: near }, { tris: trunk, tf: [head] }, ...(A.young ? [] : [{ tris: S.tusk, tf: [head] }]), { tris: S.head, tf: [head] }, { tris: S.eye, tf: [head], flat: true }, { tris: S.ear, tf: [[flap, 0, -0.1, 0, 0], head] }]);
}

export function drawBear(E, g, A, { fan, leg }) {
  const S = shapes(fan).bear, NP = [0.44, -0.8], na = A.st === 'graze' ? 0.75 : A.st === 'alert' ? -0.45 : -0.05; A.bn = A.bn == null ? na : A.bn + (na - A.bn) * 0.07;
  const hx = NP[0] + Math.cos(A.bn) * 0.28, hy = NP[1] + Math.sin(A.bn) * 0.28, head = [A.bn * 0.6 + Math.sin(E.t * 1.3 + A.chew) * 0.05, 0, 0, hx, hy], far = [], near = [];
  for (const [px, off, front, list] of [[0.2, 0.75, 1, far], [-0.32, 0.5, 0, far], [0.34, 0.25, 1, near], [-0.44, 0, 0, near]]) { const ph = A.gait + off * TAU, w = Math.max(A.walk, A.bound), a1 = 1.57 - 0.4 * Math.sin(ph) * w, a2 = a1 + (front ? 0 : -0.1) + 0.7 * Math.max(0, Math.cos(ph)) * w; list.push(...leg([px, -0.52], a1, 0.27, a2, 0.27, [0.26, 0.19, 0.17, 0.18], ['leg', 'leg', 'hoof'])); }
  E.figure(g, A, [{ tris: far, tint: 0.72 }, { tris: S.ear, tf: [[0, 0, 0, 0.12, 0.01], head], tint: 0.8 }, { tris: S.body }, { tris: near }, { tris: S.neck, tf: [[A.bn, 0, 0, NP[0] - 0.02, NP[1]]] }, { tris: S.head, tf: [head] }, { tris: S.snout, tf: [head] }, { tris: S.nose, tf: [head], flat: true }, { tris: S.eye, tf: [head], flat: true }, { tris: S.ear, tf: [head] }]);
}

export function stepSwimmer(E, A, dt) {
  const r = E.r, W = E.W, [a, b] = A.range; A.tm -= dt; A.flap = Math.max(0, (A.flap || 0) - dt * 0.8); A.dip = Math.max(0, (A.dip || 0) - dt * 0.7);
  if (A.tm < 0) { A.tm = 3 + r() * 5; const q = r(); if (q < 0.35) A.dip = 1; else A.to = lerp(a, b, r()); }
  if (!A.dip && Math.abs(A.to - A.x) > 0.004) { A.dir = A.to > A.x ? 1 : -1; A.v = Math.min(1, (A.v || 0) + dt); } else A.v = Math.max(0, (A.v || 0) - dt * 1.5);
  A.x += A.dir * A.v * A.s * (A.flap ? 1.6 : 0.42) / W * dt; A.lift = Math.sin(E.t * 1.7 + A.ph) * 0.02 - Math.sin(Math.PI * A.flap) * 0.35;
}
export function drawSwimmer(E, g, A, { fan, limb }) {
  const S = shapes(fan).bird, swan = A.kind === 'swan', t = E.t, d = Math.sin(Math.PI * Math.min(1, A.dip * 1.2)), f = Math.sin(t * 17) * A.flap, N = [0.32, -0.26], parts = [];
  // a wake: two pale facets spreading behind
  if (A.v > 0.1) { g.globalAlpha = 0.3 * A.v; g.fillStyle = '#ffffff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(A.px + A.dir * A.s * 0.4, A.py); g.lineTo(A.px - A.dir * A.s * 1.5, A.py + s * A.s * 0.17); g.lineTo(A.px - A.dir * A.s * 1.1, A.py + s * A.s * 0.06); g.fill(); } g.globalAlpha = 1; }
  const h = swan ? 0.62 : 0.28, bend = swan ? 0.1 : 0.03, H = [N[0] + (swan ? 0.12 : 0.12) + d * 0.4, N[1] - h * (1 - d * 1.35)], M = [N[0] + 0.14 + bend * (1 - d), N[1] - h * 0.35 * (1 - d)], key = swan ? 'body' : 'neck';
  parts.push({ tris: [...limb(N, M, 0.2, swan ? 0.11 : 0.15, key), ...limb(M, H, swan ? 0.11 : 0.15, swan ? 0.1 : 0.14, key)] });
  parts.push({ tris: fan([[-0.1, -0.02], [-0.02, -0.1], [0.1, -0.06], [0.12, 0.03], [0, 0.08]], [[0.01, -0.01, 0.09]], key), tf: [[d * 1.2, 0, 0, H[0], H[1]]] }, { tris: [{ p: [[0.1, -0.05, 0.08], [0.26, 0.02, 0.06], [0.1, 0.05, 0.06]], key: 'beak' }], tf: [[d * 1.2, 0, 0, H[0], H[1]]] }, { tris: [{ p: [[0.03, -0.05, 0.1], [0.07, -0.04, 0.1], [0.04, -0.015, 0.1]], key: 'eye' }], tf: [[d * 1.2, 0, 0, H[0], H[1]]], flat: true });
  E.figure(g, A, [{ tris: S.wing, tf: [[-f * 0.9 - A.flap * 0.6, 0.1, -0.35, 0, 0]], tint: 0.8 }, { tris: S.body }, ...parts, { tris: S.wing, tf: [[f * 0.9 + A.flap * 0.6, 0.1, -0.35, 0, 0]] }]);
}

/* ---------- the rare sightings ---------- */

export class Rare {
  constructor(E) { this.E = E; this.at = Math.random() < 1 / 12 ? 8 + Math.random() * 14 : 180 + Math.random() * 300; this.now = null; this.sparks = []; }
  sight(name, now) {
    const E = this.E, P = E.pal, X = P.X, open = !X.rain && X.fog < 0.4 && X.grey < 0.4, ok = ['stag', ...(open && !P.night ? ['balloon'] : []), ...(open && P.night ? ['meteors'] : [])], k = ok.includes(name) ? name : ok[Math.floor(Math.random() * ok.length)], R = Math.random;
    this.at = 180 + R() * 300; const s = (this.now = { k, t: 0, told: false });
    if (k === 'stag') s.A = { kind: 'deer', stag: true, rare: true, dir: 1, st: 'enter', tm: 1e9, home: -9, neck: -1.1, head: 0.35, ear: 0, earV: 0, tail: 0, gait: 0, walk: 1, bound: 0, lift: 0, pitch: 0, pivot: [0, -0.8], on: true, chew: 0, x: now ? 0.36 : -0.08, fy: 0.765, size: 0.15, pal: Object.fromEntries(Object.entries({ coat: '#f6f8ff', back: '#ffffff', belly: '#dfe8ff', throat: '#ffffff', nose: '#8a90b0', eye: '#2a3050', earIn: '#f2d8e4', white: '#ffffff', leg: '#e8eeff', hoof: '#c9b06a', antler: '#f4d88a' }).map(([a, b]) => [a, hex(b)])) };
    if (k === 'balloon') Object.assign(s, { x: now ? 0.2 : -0.08, y: 0.24 }); if (k === 'meteors') s.list = Array.from({ length: 12 }, (_, i) => ({ at: i * 0.6 + R() * 0.5, x: 0.1 + R() * 0.8, y: 0.04 + R() * 0.2, l: 0.1 + R() * 0.12 }));
  }
  step(dt) {
    const E = this.E, s = this.now; for (const q of this.sparks) { q.t += dt; q.y -= dt * E.H * 0.02; } this.sparks = this.sparks.filter(q => q.t < 1.6);
    if (!s) { if ((this.at -= dt) <= 0) this.sight(); return; }
    s.t += dt; const x = s.A ? s.A.x : s.x ?? 0.5;
    if (!s.told && x > 0.02 && s.t > 0.6) { s.told = true; E.cue?.('ting', x); }
    if (s.k === 'stag') { const A = s.A; A.s = E.H * A.size * clamp((A.fy - 0.6) / 0.26, 0.3, 1.4); const stop = s.t > 3 && !s.done && Math.abs(A.x - 0.6) < 0.02; if (stop && !s.pause) s.pause = 6; if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0) { s.done = true; s.pause = 0; } } A.st = s.pause > 0 ? 'look' : 'enter'; A.tm = 1e9; E.stepDeer(A, dt); A.px = A.x * E.W; A.py = A.fy * E.H; if (Math.random() < dt * 14) this.sparks.push({ x: A.px + (Math.random() - 0.5) * A.s * 1.6, y: A.py - Math.random() * A.s * 1.7, t: 0 }); if (A.x > 1.15) this.now = null; }
    if (s.k === 'balloon') { s.x += dt / 75; if (s.x > 1.1) this.now = null; }
    if (s.k === 'meteors' && s.t > 10) this.now = null;
  }
  sky(g) {
    const E = this.E, s = this.now, { W, H, t } = E; if (!s) return;
    if (s.k === 'meteors') for (const m of s.list) { const u = (s.t - m.at) / 0.9; if (u < 0 || u > 1) continue; const x = (m.x + u * 0.16) * W, y = (m.y + u * 0.13) * H, l = m.l * H * Math.sin(Math.PI * u); g.fillStyle = `rgba(255,250,225,${(0.9 * Math.sin(Math.PI * u)).toFixed(2)})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 1.3, y - l * 0.62); g.lineTo(x - H * 0.003, y + H * 0.004); g.fill(); }
    if (s.k === 'balloon') {
      const R = H * 0.062, x = s.x * W, y = (s.y + Math.sin(t * 0.4) * 0.008) * H, n = 8, lv = [[-1, 0.02], [-0.72, 0.68], [-0.1, 1], [0.55, 0.72], [1.02, 0.26]], cols = ['#f05a3c', '#ffc23c', '#fff4e0', '#3ca0c8'].map(c => E.base(c));
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const at = (q, k) => { const a = Math.PI * (k / n) + Math.PI; return { x: x - Math.cos(a) * lv[q][1] * R, y: y + lv[q][0] * R, z: -Math.sin(a) * lv[q][1] * R }; }, A = at(j, i), B = at(j, i + 1), C = at(j + 1, i), D = at(j + 1, i + 1), c = cols[(i + (j > 1 ? 1 : 0)) % 4]; E.fillTri(g, [A, B, D], E.shade([A, B, D], c, E.pal.amb, 1.1)); E.fillTri(g, [A, D, C], E.shade([A, D, C], c, E.pal.amb, 1.1)); }
      g.strokeStyle = '#5a4030'; g.lineWidth = 1; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(x + d * R * 0.25, y + R * 1.02); g.lineTo(x + d * R * 0.16, y + R * 1.4); } g.stroke(); g.lineWidth = 0.8; const b = E.base('#a8703c'); E.fillTri(g, [{ x: x - R * 0.19, y: y + R * 1.38 }, { x: x + R * 0.19, y: y + R * 1.38 }, { x: x + R * 0.14, y: y + R * 1.66 }], b); E.fillTri(g, [{ x: x - R * 0.19, y: y + R * 1.38 }, { x: x + R * 0.14, y: y + R * 1.66 }, { x: x - R * 0.14, y: y + R * 1.66 }], b.map(v => v * 0.8));
    }
  }
  sparkle(g) { g.fillStyle = '#fff6cf'; for (const q of this.sparks) { const s = this.E.H * 0.005 * Math.sin(Math.PI * q.t / 1.6); g.beginPath(); g.moveTo(q.x, q.y - s * 1.8); g.lineTo(q.x + s, q.y); g.lineTo(q.x, q.y + s * 1.8); g.lineTo(q.x - s, q.y); g.fill(); } }
}
