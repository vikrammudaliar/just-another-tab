// Rare visitors: about one tab in twelve, then every few minutes, one of these comes by, announced by a ting. Each has how
// long it stays, when it can come (`when`), and what it draws behind the cat (`back`) or in front of it (`front`).
// `see` on the running sighting is what the cat turns to look at; `poke` answers a click on it.
import { SIZE, CELLS } from './things.js';
import { CAM, project } from './gl.js';

export const THINGS = { size: SIZE, cells: CELLS, seasons: { winter: 'winter', plum: 'plum', sakura: 'sakura', summer: 'summer', autumn: 'autumn', cool: 'cool', spring: 'spring', hot: 'hot', monsoon: 'monsoon', postmonsoon: 'postmonsoon' } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, inout = (t, len, a) => smooth(t / a) * smooth((len - t) / a);
const dry = l => l.wx !== 'rain' && l.wx !== 'storm' && l.wx !== 'dust', clear = l => l.wx === 'clear' || l.wx === 'haze', dark = l => l.time === 'night', light = l => l.time !== 'night';
const hit = (at, r, px, py, up = 0.06) => { const [x, y, s] = project([at[0], at[1], at[2] + up]); return Math.hypot(px - x, (py - y) / CAM.aspect) < r * s; };
const shadow = (E, at, w, a) => { const [x, y, s] = project(at); E.room.dot(x, y, w * s, w * s * 0.16, [0.02, 0.01, 0.01], a, 4, 0, 0, 1); };

// someone comes to the window ledge, looks in, and goes: an owl by night, a robin by day
const caller = (name, frames, size, len, cue) => ({
  len, make: (E, R) => { R.x = -0.12 + E.r() * 0.36; R.frame = frames[1]; R.next = 2; R.see = [R.x, 0.96, 0.3]; },
  step(E, R, q, dt) { R.up = inout(R.t, len, 1.1); if ((R.next -= dt) < 0) { R.frame = frames[Math.floor(E.r() * frames.length)]; R.next = 0.5 + E.r() * 2.2; } R.hop = Math.max(0, (R.hop || 0) - dt * 2.5); },
  back(E, R) { const s = R.up, z = 0.123 + 0.012 * Math.sin((R.hop || 0) * Math.PI), at = [R.x, 0.93, z - (1 - s) * 0.02]; E.room.flush(E.cut, E.t); shadow(E, [R.x, 0.90, 0.122], 0.075 * size, 0.55 * s); E.room.flush(E.cut, E.t); E.put(name, [R.x + (1 - s) * 0.5 * R.d, at[1], at[2] + (1 - s) * (0.55 + 0.05 * Math.sin(R.t * 18))], { frame: R.frame, size: size * (0.75 + 0.25 * s), alpha: smooth(s * 3), tilt: (1 - s) * 0.35 * R.d }); },
  poke(E, R, px, py, say) { if (!hit([R.x, 0.93, 0.12], 0.10 * size, px, py)) return false; R.hop = 1; say(cue); return true; },
});
// something crosses the desk in front of us
const crossing = (E, R, len, a, b) => { const u = R.t / len; return R.d > 0 ? a + (b - a) * u : b + (a - b) * u; };

export const SIGHTS = {
  owl: { name: 'Owl at the window', when: l => dark(l), ...caller('owl', [0, 1, 1, 2, 3], 1.1, 24, 'hoot') },
  robin: { name: 'Robin on the sill', when: l => light(l) && l.wx !== 'storm', ...caller('robin', [0, 1, 1, 2], 1.25, 20, 'flutter') },
  mouse: {
    name: 'Mouse after a biscuit', len: 19,
    step(E, R, q, dt) { // in from the side, to the biscuits, a nibble, and away again
      const t = R.t, go = t < 5 ? smooth(t / 5) : t < 13 ? 1 : 1 - smooth((t - 13) / 5); R.x = R.scared ? R.x - dt * 0.75 : -1.15 + go * (0.225 + 1.15); R.away = R.scared || t > 13; R.run = R.scared || t < 4.9 || t > 13.1; R.see = [R.x, 0.06, 0.04]; if (R.scared && R.x < -1.4) R.t = 99; },
    front(E, R) { const f = R.run ? (Math.sin(R.t * 26) > 0 ? 0 : 1) : 2, z = R.run ? 0.004 * Math.abs(Math.sin(R.t * 26)) : 0.002 * Math.sin(R.t * 20); shadow(E, [R.x, 0.045, 0], 0.06, 0.6); E.room.flush(E.cut, E.t); E.put('mouse', [R.x, 0.05, z], { frame: f, flip: R.away }); },
    poke(E, R, px, py, say) { if (!hit([R.x, 0.05, 0], 0.09, px, py, 0.04)) return false; R.scared = true; say('squeak'); return true; },
  },
  train: {
    name: 'Toy train', len: 20,
    step(E, R) { R.x = crossing(E, R, 20, -1.25, 1.25); R.see = [R.x, 0, 0.08]; R.puffs = (R.puffs || []).filter(p => R.t - p.t < 2.4); if (R.t - (R.last || 0) > 0.28) { R.last = R.t; R.puffs.push({ t: R.t, x: R.x + R.d * 0.156, k: E.r() }); } R.toot = Math.max(0, (R.toot || 0) - 0.05); },
    front(E, R, c) {
      const y = 0.0, z = 0.0012 * Math.sin(R.t * 31); for (const d of [-0.13, 0, 0.12]) shadow(E, [R.x + d, y - 0.02, 0], 0.10, 0.55); E.room.flush(E.cut, E.t); E.put('train', [R.x, y, z], { flip: R.d < 0 });
      const lit = [0, 1, 2].map(i => 0.12 + c.sky[i] * 0.5 + c.lamp[i] * 0.4 + c.fill[i] * 0.2); for (const p of R.puffs || []) { const u = (R.t - p.t) / 2.4, [px, py, s] = project([p.x - R.d * u * 0.03, y, 0.125 + u * 0.13]); E.room.dot(px + 0.006 * Math.sin(u * 5 + p.k * 6), py, (0.010 + u * 0.034) * s, (0.010 + u * 0.034) * s, lit, 0.55 * (1 - u) ** 1.4 * smooth(u * 8), 4, 0, 0, 0.6); }
      if (!light(E.look) || E.look.time === 'dusk') { const [hx, hy, s] = project([R.x + R.d * 0.186, y, 0.077]); E.room.dot(hx, hy, 0.05 * s, 0.05 * s, [1, 0.8, 0.45], 0.8, 0); E.room.dot(hx + R.d * 0.07 * s, hy + 0.05 * s, 0.10 * s, 0.028 * s, [1, 0.75, 0.4], 0.3, 0); const [wx, wy] = project([R.x + R.d * 0.056, y, 0.074]); E.room.dot(wx, wy, 0.034 * s, 0.034 * s, [1, 0.66, 0.3], 0.8, 0); } },
    poke(E, R, px, py, say) { if (!hit([R.x, 0, 0], 0.2, px, py, 0.05)) return false; for (let i = 0; i < 6; i++) R.puffs.push({ t: R.t - i * 0.05, x: R.x + R.d * 0.156, k: E.r() }); say('toot'); return true; },
  },
  plane: {
    name: 'Paper plane', len: 9,
    step(E, R) { const u = R.t / 9, a = u * 1.05; R.at = [R.d * (-1.7 + 3.4 * a), 0.25 - 0.25 * Math.sin(a * 3.1), 0.47 + 0.16 * Math.sin(a * 6.8 + 0.6) - 0.16 * a + (R.lift || 0)]; R.lift = (R.lift || 0) * 0.985; const v = 0.16 * 6.8 * Math.cos(a * 6.8 + 0.6) - 0.16; R.tilt = -v / 3.4 * R.d; R.see = R.at; },
    front(E, R) { if (!R.at) return; shadow(E, [R.at[0], R.at[1], 0], 0.07, 0.25); E.room.flush(E.cut, E.t); E.put('plane', R.at, { flip: R.d < 0, tilt: R.tilt, size: 1.15 }); },
    poke(E, R, px, py, say) { if (!R.at || !hit(R.at, 0.13, px, py, 0.04)) return false; R.lift = 0.22; say('gust'); return true; },
  },
  whale: { name: 'Whale of cloud', len: 70, when: l => light(l) && l.wx === 'clear', step(E, R, q) { R.sky = { whale: 0.02 + q * 0.98 }; R.see = [-1 + 2 * q, 1.6, 0.9]; } },
  aurora: { name: 'Northern lights', len: 55, when: l => dark(l) && clear(l), step(E, R) { R.sky = { aurora: inout(R.t, 55, 7) * (0.8 + 0.2 * Math.sin(R.t * 0.5)) }; R.see = R.t < 30 ? [0, 1.6, 0.8] : null; } },
  meteors: { name: 'Shooting stars', len: 22, when: l => dark(l) && clear(l) && dry(l), step(E, R, q, dt) { if ((R.next = (R.next ?? 0) - dt) < 0) { E.streak(0.25 + E.r() * 0.75, 0.62 + E.r() * 0.4); R.next = 0.18 + E.r() * 0.9; } R.see = [0, 1.6, 0.9]; } },
};
