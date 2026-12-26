// The rare things: a ting, and for half a minute something passes that a pond this size has no right to. Each says when
// it can come, how long it stays, what sound a click on it makes, and how it moves and is drawn: `under` the surface
// (bent by the ripples; reflections go here too) or `over` it. R.hits is where it can be clicked: [x, y, radius].

import { hatch, place, follow, bend, at } from './koi.js';

const { sin, cos, PI, max, min, hypot, atan2, abs } = Math, TAU = PI * 2;
const ease = u => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); };
const swim = (f, dt, M, a) => { f.pts[0] += cos(a) * f.v * dt; f.pts[1] += sin(a) * f.v * dt; f.h = a; follow(f); f.phase += dt * f.beat; bend(f, M); };
const spots = (f, list) => list.map(u => { const p = at(f, u); return [p[0], p[1], max(p[4] * 1.5, 26)]; });
const wake = (e, R, dt, x, y, r, push) => { if ((R.wake = (R.wake || 0) - dt) < 0) { R.wake = 0.09; e.water.poke(x, y, r, push); } };

export const SIGHTS = {
  elder: {   // the old one, who lives at the bottom and is as long as the pond is deep
    len: 38, cue: 'whaleshark', when: () => true,
    make: (e, R) => { const L = e.M * 1.15, f = R.fish = hatch(e.r() < 0.5 ? 'kohaku' : 'ochiba', L, e.r, { n: 24, butterfly: true, z: 0.8, wide: 0.1, sway: 0.04 }); f.v = (e.W + L * 2.6) / 38; f.beat = 1.5; R.a = R.d > 0 ? 0 : PI; R.y0 = e.H * (0.55 + e.r() * 0.2); place(f, R.d > 0 ? -L * 0.35 : e.W + L * 0.35, R.y0, R.a); },
    step: (e, R, q, dt) => { const f = R.fish; if (R.poke) { R.poke = 0; f.beat = 5; const [x, y] = at(f, 1); for (let i = 0; i < 5; i++) e.water.poke(x + (e.r() - 0.5) * 90, y + (e.r() - 0.5) * 90, 34 * e.S, 0.5); } f.beat += (1.5 - f.beat) * dt * 0.6; swim(f, dt, e.M, R.a + sin(e.t * 0.24) * 0.3 * R.d); R.hits = spots(f, [0.1, 0.3, 0.5, 0.7, 0.95]); },
    deep: (e, R) => [R.fish],
  },
  dragon: {   // the koi that climbed the waterfall
    len: 30, cue: 'jelly', when: () => true,
    make: (e, R) => { const L = e.M * 1.75, f = R.fish = hatch('ogon', L, e.r, { n: 64, body: 0.9, wide: 0.023, legs: true, z: 0.12, sway: 0.022, waves: 15, gold: 1, scale: 1.3, shine: 1, prof: u => min(1, 0.7 + u * 3) * (1 - max(0, (u - 0.5) / 0.5) ** 1.5 * 0.86) }); f.fin = [1, 0.4, 0.15]; f.base = [0.90, 0.52, 0.10]; f.patch = [0.96, 0.62, 0.16]; f.v = (e.W + L * 2) / 28; f.beat = 4.4; R.a = R.d > 0 ? 0 : PI; place(f, R.d > 0 ? -40 : e.W + 40, e.H * 0.72, R.a); R.sparks = []; },
    step: (e, R, q, dt) => {
      const f = R.fish; if (R.poke) { R.poke = 0; for (let u = 0; u < 1; u += 0.04) { const p = at(f, u); for (let i = 0; i < 3; i++) R.sparks.push({ x: p[0], y: p[1], vx: (e.r() - 0.5) * 190, vy: (e.r() - 0.5) * 190, t: 0 }); e.water.poke(p[0], p[1], 16 * e.S, 0.4); } }
      const aim = (e.H * 0.6 - f.pts[1]) / e.H; swim(f, dt, e.M, R.a + R.d * (sin(R.t * 0.95) * 0.95 + aim * 0.5)); wake(e, R, dt, f.pts[0], f.pts[1], 13 * e.S, 0.16);
      if (e.r() < dt * 26) { const p = at(f, e.r()); R.sparks.push({ x: p[0], y: p[1], vx: (e.r() - 0.5) * 24, vy: (e.r() - 0.5) * 24, t: 0 }); }
      for (const s of R.sparks) { s.t += dt / 1.6; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.97; s.vy *= 0.97; } R.sparks = R.sparks.filter(s => s.t < 1); R.hits = spots(f, [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85]);
    },
    near: (e, R) => [R.fish],
    under: (e, R, put) => { const f = R.fish, p = at(f, 0), s = e.M * 0.27; put('glow', p[0], p[1], s * 2.4, s * 2.4, 0, [1, 0.6, 0.2], 0.16 + 0.2 * e.C.glow, 2); put('dragon', p[0] + p[2] * s * 0.06, p[1] + p[3] * s * 0.06, s, s, atan2(p[3], p[2]) + PI / 2, null, 1, 0, 0, 0.5, 0.66); },
    lights: (e, R, put) => { for (const s of R.sparks) { const k = e.M * 0.03 * (1 - s.t); put('glow', s.x, s.y, k, k, 0, [1, 0.78, 0.36], (1 - s.t) * 0.9, 2); } },
  },
  turtle: {   // so old that a garden has grown on its back
    len: 44, cue: 'turtle', when: c => !c.ice,
    make: (e, R) => { R.x = R.d > 0 ? -e.M * 0.14 : e.W + e.M * 0.14; R.y = e.H * 0.76; R.sp = (e.W + e.M * 0.34) / 43; R.hide = 0; R.spin = 0; },
    step: (e, R, q, dt) => { if (R.poke) { R.poke = 0; R.hide = 1; R.spin = 1; e.water.poke(R.x, R.y, e.M * 0.06, 0.5); } R.hide = max(0, R.hide - dt * 0.4); R.spin = max(0, R.spin - dt * 0.55); const a = (R.d > 0 ? 0 : PI) + sin(R.t * 0.22) * 0.32 * R.d; R.a = a; const v = R.sp * (0.8 + 0.4 * max(0, sin(R.t * 1.7))); R.x += R.d * v * dt; R.y += sin(a) * v * dt * 0.7; R.hits = [[R.x, R.y, e.M * 0.09]]; e.shoulder(R.x, R.y, e.M * 0.08, dt); wake(e, R, dt, R.x + cos(a) * e.M * 0.06, R.y + sin(a) * e.M * 0.06, e.M * 0.022, 0.07); },
    shade: (e, R, put) => put('soft', R.x + e.M * 0.025, R.y + e.M * 0.04, e.M * 0.17, e.M * 0.19),
    over: (e, R, put) => { const s = e.M * 0.17, a = R.a + PI / 2 + ease(R.spin) * TAU, c = cos(a), n = sin(a), out = 1 - ease(R.hide * 3), k = sin(R.t * 1.7), part = (name, x, y, w, h, r, p = 0.9) => put(name, R.x + (x * c - y * n) * s, R.y + (x * n + y * c) * s, w * s, h * s, a + r, null, 1, 0, 1, 0.5, p);
      for (const d of [-1, 1]) { part('flipper', d * 0.27 * out, -0.23 * out, 0.25, 0.36, d * (0.95 + k * 0.45)); part('flipper', d * 0.23 * out, 0.27 * out, 0.18, 0.24, d * (2.2 - k * 0.35)); } part('thead', 0, -0.30 + 0.16 * (1 - out), 0.24, 0.30, sin(R.t * 0.8) * 0.16); part('shell', 0, 0, 1, 1, 0, 0.5); },
  },
  ducks: {
    len: 40, cue: 'duck', when: c => !c.ice,
    make: (e, R) => { R.path = []; R.x = R.d > 0 ? -40 : e.W + 40; R.y = e.H * 0.8; R.sp = (e.W + e.M * 0.9) / 38; R.fuss = 0; R.flock = [{ s: 'drake', k: 0.105, gap: 0 }, { s: 'hen', k: 0.098, gap: 0.11 }, ...[0, 1, 2, 3, 4].map(i => ({ s: 'duckling', k: 0.05, gap: 0.2 + i * 0.058 + (i === 4 ? 0.05 : 0) }))]; },
    step: (e, R, q, dt) => { if (R.poke) { R.poke = 0; R.fuss = 1; e.cue?.('chick', R.x / e.W); for (const b of R.flock) if (b.x) e.splash(b.x, b.y, 5); } R.fuss = max(0, R.fuss - dt * 0.45); const a = (R.d > 0 ? 0 : PI) + sin(R.t * 0.3 + 1) * 0.42 * R.d; R.x += cos(a) * R.sp * dt; R.y += sin(a) * R.sp * dt; R.path.unshift([R.x, R.y, a]); if (R.path.length > 900) R.path.pop();
      let far = 0, i = 0; R.hits = []; for (const b of R.flock) { while (i + 1 < R.path.length && far < b.gap * e.M) { far += hypot(R.path[i + 1][0] - R.path[i][0], R.path[i + 1][1] - R.path[i][1]); i++; } if (far < b.gap * e.M) { b.x = 0; continue; } const [x, y, h] = R.path[i], w = sin(R.t * 3 + b.gap * 40) * 0.09 + R.fuss * sin(R.t * 21 + b.gap * 50) * 0.5; b.x = x - sin(h) * sin(b.gap * 60) * e.M * 0.008; b.y = y + cos(h) * sin(b.gap * 60) * e.M * 0.008; b.a = h + w; R.hits.push([b.x, b.y, e.M * b.k * 0.6]); e.shoulder(b.x, b.y, e.M * b.k * 0.4, dt); if ((b.w = (b.w || 0) - dt) < 0) { b.w = 0.1; e.water.poke(b.x + cos(h) * e.M * b.k * 0.36, b.y + sin(h) * e.M * b.k * 0.36, e.M * b.k * 0.16, 0.11); } } },
    shade: (e, R, put) => { for (const b of R.flock) if (b.x) put('soft', b.x + e.M * 0.02, b.y + e.M * 0.03, e.M * b.k * 0.75, e.M * b.k * 0.75); },
    over: (e, R, put) => { for (const b of [...R.flock].reverse()) if (b.x) put(b.s, b.x, b.y, e.M * b.k, e.M * b.k, b.a + PI / 2, null, 1, 0, 0.6); },
  },
  cranes: {   // overhead, so only the water shows them
    len: 17, cue: 'crane', when: c => !c.night && c.fine,
    make: (e, R) => { R.birds = [[0, 0, 1], [-0.24, 0.17, 0.86], [-0.3, -0.16, 0.8]]; R.a = (R.d > 0 ? 0 : PI) - R.d * 0.16; },
    step: (e, R, q, dt) => { if (R.poke) { R.poke = 0; R.fast = 1; } R.fast = max(0, (R.fast || 0) - dt * 0.4); const u = q * 1.5 - 0.22, x = R.d > 0 ? u * e.W : e.W - u * e.W, y = e.H * (0.74 - q * 0.36); R.beat = (R.beat || 0) + dt * (3 + R.fast * 7); R.at = R.birds.map(([a, b, s], i) => [x + (cos(R.a) * a - sin(R.a) * b) * e.M, y + (sin(R.a) * a + cos(R.a) * b) * e.M, s, sin(R.beat + i * 1.3)]); R.hits = R.at.map(([x, y]) => [x, y, e.M * 0.1]); },
    under: (e, R, put) => { for (const [x, y, s, f] of R.at || []) { const k = e.M * 0.2 * s, r = R.a + PI / 2, w = 0.62 + 0.38 * abs(f), a = 0.8; for (const d of [-1, 1]) put('cwing', x + cos(R.a) * k * 0.1, y + sin(R.a) * k * 0.1, k * 1.05 * w * d, k * 0.95, r - d * f * 0.16, null, a, 0, 0, 0.04, 0.5); put('crane', x, y, k, k, r, null, a, 0); } },
  },
  boats: {   // paper boats, from somewhere upstream
    len: 44, cue: 'flutter', when: c => c.wet || !c.night && !c.ice,
    make: (e, R) => { const c = [[1, 1, 1], [1, 0.62, 0.5], [1, 0.86, 0.42], [0.6, 0.82, 1], [0.72, 0.95, 0.68], [0.95, 0.7, 0.9]]; R.list = c.map((c, i) => ({ c, x: (R.d > 0 ? -0.05 - i * 0.085 : 1.05 + i * 0.085) * e.W, y: e.H * (0.66 + 0.26 * ((i * 0.41) % 1)), ph: i * 1.7, v: (e.W * 1.6) / 43 * (0.94 + 0.1 * ((i * 0.37) % 1)), spin: 0 })); },
    step: (e, R, q, dt) => { R.hits = []; for (const b of R.list) { b.x += R.d * b.v * dt; b.y += sin(R.t * 0.5 + b.ph) * 7 * dt; e.around(b, e.M * 0.04, dt); b.spin = max(0, b.spin - dt * 0.5); b.a = (R.d > 0 ? 0 : PI) + sin(R.t * 0.9 + b.ph) * 0.24 + ease(b.spin) * TAU; if ((b.w = (b.w || 0) - dt) < 0) { b.w = 0.14; e.water.poke(b.x, b.y, e.M * 0.012, 0.07); } R.hits.push([b.x, b.y, e.M * 0.05]); } if (R.poke) { R.poke = 0; const b = R.list[R.which || 0]; b.spin = 1; e.splash(b.x, b.y, 10); } },
    shade: (e, R, put) => { for (const b of R.list) put('soft', b.x + e.M * 0.018, b.y + e.M * 0.028, e.M * 0.065, e.M * 0.065); },
    over: (e, R, put) => { for (const b of R.list) put('boat', b.x, b.y, e.M * 0.095, e.M * 0.095, b.a + PI / 2, b.c, 1, 0, 1.4); },
  },
  lanterns: {
    len: 50, cue: 'chime', when: c => c.night && !c.ice,
    make: (e, R) => { R.list = Array.from({ length: 16 }, (_, i) => ({ x: (R.d > 0 ? -0.04 - i * 0.042 : 1.04 + i * 0.042) * e.W, y: e.H * (0.6 + 0.34 * ((i * 0.618) % 1)), ph: i * 2.1, v: e.W * 1.75 / 49 * (0.93 + 0.12 * ((i * 0.37) % 1)), hot: 0 })); },
    step: (e, R, q, dt) => { R.hits = []; for (const b of R.list) { b.x += R.d * b.v * dt; b.y += sin(R.t * 0.35 + b.ph) * 6 * dt; b.a = sin(R.t * 0.4 + b.ph) * 0.5; e.around(b, e.M * 0.03, dt); b.hot = max(0, b.hot - dt * 0.4); R.hits.push([b.x, b.y, e.M * 0.04]); if ((b.w = (b.w || e.r()) - dt) < 0) { b.w = 0.3; e.water.poke(b.x, b.y, e.M * 0.014, 0.05); } } if (R.poke) { R.poke = 0; const o = R.list[R.which || 0]; for (const b of R.list) b.hot = max(0, 1 - hypot(b.x - o.x, b.y - o.y) / (e.M * 0.7)); } },
    over: (e, R, put) => { for (const b of R.list) { const s = e.M * 0.05, f = 0.86 + 0.14 * sin(R.t * 7 + b.ph) * sin(R.t * 4.3 + b.ph); put('glow', b.x, b.y, s * (6 + b.hot * 4), s * (6 + b.hot * 4), 0, [1, 0.55, 0.2], 0.36 * f * (1 + b.hot), 2); put('lantern', b.x, b.y, s, s, b.a, [1, 0.94, 0.86], 1, 1, 1); } },
  },
  stars: {   // a shower of falling stars, lying in the water
    len: 24, cue: 'tinkle', when: c => c.night && c.fine,
    make: (e, R) => { R.list = []; R.next = 0; },
    step: (e, R, q, dt) => { const add = () => R.list.push({ x: e.W * (0.1 + e.r() * 1.05), y: -20 + e.r() * e.H * 0.5, v: e.M * (0.8 + e.r() * 0.7), l: 0.16 + e.r() * 0.2, t: 0, w: 0.7 + e.r() * 0.8 }); if (R.poke) { R.poke = 0; for (let i = 0; i < 9; i++) add(); } if ((R.next -= dt) < 0 && q < 0.93) { R.next = 0.15 + e.r() * 0.75; add(); } for (const s of R.list) { s.t += dt / 0.95; s.x -= s.v * 0.86 * dt; s.y += s.v * 0.5 * dt; } R.list = R.list.filter(s => s.t < 1); R.hits = [[e.W / 2, e.H * 0.3, e.M * 0.7]]; },
    under: (e, R, put) => { for (const s of R.list) { const a = sin(s.t * PI); put('line', s.x, s.y, e.M * 0.006 * s.w, e.M * s.l, atan2(0.5, -0.86) - PI / 2, [0.8, 0.88, 1], a, 2, 0, 0.5, 1); put('glow', s.x, s.y, e.M * 0.05 * s.w, e.M * 0.05 * s.w, 0, [0.85, 0.92, 1], a, 2); } },
  },
};
