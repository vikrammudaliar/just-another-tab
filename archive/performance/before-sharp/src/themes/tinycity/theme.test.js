import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXPOSURES, skyDir } from './lens.js';
import { MODELS, Way, clearOf, drive, lanes, signal, walkRound } from './life.js';
import { AIRS, HOURS, lightOf } from './light.js';
import { MAT, Shape, STRIDE } from './shapes.js';
import { RING, YEAR, plan, ringOf } from './town.js';
import { SIGHTS } from './sights.js';
import { Ambience } from '../../sound.js';
import { PHASES, WEATHERS } from '../../phase.js';
import { SEASONS } from '../../season.js';

const whole = (v, what) => { assert.ok(v.length > 0 && v.length % (STRIDE * 3) === 0, what); assert.ok(v.every(Number.isFinite), `${what} has a broken corner`); for (let i = 9; i < v.length; i += STRIDE) assert.ok(v[i] >= 0 && v[i] <= MAT.skin, `${what} is made of nothing`); };

test('tiny city: every hour, weather and season is lit', () => {
  assert.deepEqual([...HOURS].sort(), [...PHASES].sort()); assert.deepEqual([...AIRS].sort(), [...WEATHERS].sort());
  const flat = o => Object.values(o).flatMap(v => (typeof v === 'object' ? flat(v) : typeof v === 'number' ? [v] : []));
  for (const s of SEASONS) { assert.ok(YEAR[s], s); for (const time of PHASES) for (const wx of WEATHERS) for (const u of [0, 0.5, 1]) { const l = lightOf({ time, wx, u, moon: { lit: 0.5 } }, YEAR[s]); assert.ok(flat(l).every(Number.isFinite), `${time} ${wx}`); assert.ok(l.bake.sun[1] > 0.2, 'the light comes from above'); assert.equal(l.bake.ink, time === 'night' ? 1 : 0); } }
});

test('tiny city: the town is whole, and nothing is built on the ring or the square', () => {
  const t = plan({ w: 28, z0: -19, z1: 31, season: 'summer' }); whole(t.verts, 'the town');
  for (const s of t.solids) if (s.w > 0.1) assert.ok(ringOf(s.x, s.z, RING) > 1, 'a building on the road');
  for (const k of ['trees', 'pools', 'ponds', 'games', 'walks', 'wheels', 'mills', 'cranes']) assert.ok(t[k].length, `no ${k}`);
  const again = plan({ w: 28, z0: -19, z1: 31, season: 'winter' }); assert.equal(again.solids.length, t.solids.length, 'the seasons do not move the buildings');
});

test('tiny city: every model is whole', () => { for (const [k, f] of [...Object.entries(MODELS), ...Object.values(SIGHTS).flatMap(s => Object.entries(s.models || {}))]) { const s = f(); assert.ok(s instanceof Shape); whole(s.v, k); } });

test('tiny city: traffic flows, stops at red and does not pile up, whichever side it drives on', () => {
  assert.ok([...Array(160)].every((_, i) => !(signal('p', i / 10) && signal('q', i / 10))), 'never green both ways');
  for (const side of [1, -1]) {
    const cars = []; let id = 0, r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (const way of lanes(34, side)) { for (let s = 0; s < way.len - 0.5; s += 0.25) { const [a, b] = [way.at(s), way.at(s + 0.25)]; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3, 'a lane jumps'); } for (let s = 2 + rnd() * 9; s < way.len - 3; s += 9 + rnd() * 14) if (clearOf(way, s)) cars.push({ way, s, v: 1.6, top: 2.2, len: 1, id: id++, wait: 0 }); }
    let speed = 0, on = 0, n = 0; for (let i = 0; i < 1800; i++) { drive(cars, i / 30, 1 / 30); if (i > 600 && i % 30 === 0) { n++; for (const a of cars) { speed += a.v / cars.length; for (const b of cars) if (a.id < b.id && Math.hypot(a.x - b.x, a.z - b.z) < 0.6 && a.fx * b.fx + a.fz * b.fz > -0.5) on++; } } }
    assert.ok(speed / n > 0.7, `it crawls at ${speed / n}`); assert.ok(on / n < 1, `${on / n} cars in one another`);
  }
});

test('tiny city: a walk round a block comes back to where it began', () => { const w = walkRound({ x: 3, z: 4, w: 7, d: 7, off: 0 }); assert.ok(w instanceof Way); const a = w.at(0), b = w.at(w.n * 0.25); assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3); });

test('tiny city: the sky lights it from every side', () => { const d = Array.from({ length: EXPOSURES }, (_, i) => skyDir(i)); assert.ok(d.every(v => v[1] > 0 && Math.abs(Math.hypot(...v) - 1) < 1e-9)); assert.ok(Math.abs(d.reduce((s, v) => s + v[1], 0) / EXPOSURES - 0.5) < 0.01); assert.equal(new Set(d.map(v => v[1].toFixed(4))).size, EXPOSURES); });

test('tiny city: something rare can come at any hour, and is whole while it stays', () => {
  for (const night of [true, false]) for (const fine of [true, false]) assert.ok(Object.values(SIGHTS).some(s => s.when({ night, fine, dark: night, cold: true })));
  for (const [id, S] of Object.entries(SIGHTS)) { let k = 5; const cues = new Set(), e = { town: { half: 28 }, t: 3, r: () => (k = (k * 16807) % 2147483647) / 2147483647, light: { wind: 0.02 }, cars: [{ x: 15, z: 3 }], walkers: [{ x: 1, z: 1 }], birds: [], boats: [], flash: 0, C: { gay: [[1, 0, 0], [0, 1, 0]] }, cue: n => cues.add(n), splash() {}, ring() {} }, R = { id, t: 0, d: 1 }; S.make?.(e, R); for (let q = 0; q < 1; q += 0.02) { R.t = q * S.len; e.t += S.len / 50; if (q > 0.3 && q < 0.33) R.poke = 1; S.step?.(e, R, q, 0.03); S.draw(e, R, q, (n, ...a) => assert.ok(a.flat().every(v => v === undefined || Number.isFinite(v)), `${id}: ${n}`), (...a) => assert.ok(a.every(Number.isFinite), id), 1); } assert.ok(S.len > 0 && [R.x, R.y, R.z, R.R].every(Number.isFinite), `${id} cannot be clicked`); }
});

test('tiny city: whatever is clicked has a sound', () => {
  const heard = [], a = Object.create(Ambience.prototype); Object.assign(a, { ctx: { currentTime: 0, state: 'running' }, on: true }); for (const m of ['tone', 'burst', 'chime', 'call', 'whoosh', 'plop', 'tinkle', 'pop', 'tap', 'flutter', 'ting', 'roar']) a[m] = () => heard.push(m);
  for (const n of ['beep', 'toot', 'paint', 'blip', 'tinkle', 'duck', 'shake', 'chime', 'gust', 'plop', 'wash', 'flutter', 'ting', 'pop', ...Object.values(SIGHTS).map(s => s.cue)]) { heard.length = 0; a.cue(n, 0.5); assert.ok(heard.length, `${n} is silent`); }
});

test('tiny city: a broken pixel cannot reach the glow', () => {
  const src = readFileSync(new URL('./lens.js', import.meta.url), 'utf8'), glow = src.slice(src.indexOf('const DOWN_F'), src.indexOf('const LENS_F'));
  assert.match(glow, /tap\(/); assert.doesNotMatch(glow, /texture\(/, 'the glow reads the picture only through tap()');
  assert.doesNotMatch(src, /[^a-z.]pow\(1\.0? -/, 'a power of what may be less than nothing: use pw()');
});
