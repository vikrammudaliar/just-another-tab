import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANETS, RAD, daysJ2000, facing, galactic, lstAt, moonAt, planetAt, project, raDec, shiftFor, showerOn, sky, sunAt, turn, unproject, vec } from './astro.js';
import { AIRS, HOURS, YEAR, lightOf } from './light.js';
import { grain, lie, mesh, noise, woods } from './land.js';
import { TALL } from './beasts.js';
import { MEANS, VIEWS } from './lore.js';
import { SIGHTS } from './sights.js';
import { BEASTS, Ambience } from '../../sound.js';
import { PHASES, WEATHERS } from '../../phase.js';
import { SEASONS } from '../../season.js';

const close = (a, b, e, what) => assert.ok(Math.abs(a - b) < e, `${what}: ${a}, not ${b}`), alt = v => Math.asin(v[1]) / RAD, J = s => daysJ2000(Date.parse(s));

test('night sky: everything is where the almanac has it', () => {
  const pole = turn(facing(123, 48), vec(0, 90)); close(alt(pole), 48, 1e-6, 'the pole stands as high as the latitude'); assert.ok(pole[2] < 0, 'and behind you, facing the equator');
  const [, dec] = raDec(sunAt(J('2026-06-21T09:00Z'))); close(dec, 23.44, 0.05, 'the sun at the solstice'); const [ra] = raDec(sunAt(J('2026-09-23T00:05Z'))); close(ra, 180, 0.1, 'the sun at the equinox');
  const noon = turn(facing(lstAt(J('2026-12-21T12:00Z'), 0), 51.5), sunAt(J('2026-12-21T12:00Z'))); close(alt(noon), 15.1, 0.4, 'the winter sun over London at noon'); assert.ok(noon[2] > 0.9);
  const full = J('2026-08-28T04:18Z'), apart = Math.acos(moonAt(full).reduce((s, v, i) => s + v * sunAt(full)[i], 0)) / RAD; assert.ok(apart > 177, `the eclipsed moon of August 2026 is opposite the sun, ${apart}`);
  const g = galactic(vec(266.405, -28.936)); close(Math.hypot(g[0], g[1]) / RAD, 0, 0.1, 'the middle of the galaxy');
  for (const p of PLANETS) { const { v, mag } = planetAt(p, J('2026-12-23T00:00Z')); close(Math.hypot(...v), 1, 1e-9, p); assert.ok(mag > -5 && mag < 3, `${p} is of magnitude ${mag}`); }
  assert.equal(showerOn(Date.parse('2026-12-14T22:00Z')).name, 'Geminids'); assert.equal(showerOn(Date.parse('2026-02-20T22:00Z')), null);
});

test('night sky: the view keeps the horizon straight and turns with the sky', () => {
  const cam = { x: 700, y: 650, f: 430 }; for (const a of [-1.3, -0.4, 0.2, 1.2]) close(project(cam, [Math.sin(a), 0, Math.cos(a)])[1], 650, 1e-9, 'the horizon');
  for (const [x, y] of [[20, 30], [700, 640], [1300, 200]]) { const [X, Y] = project(cam, unproject(cam, x, y)); close(X, x, 1e-6, 'x'); close(Y, y, 1e-6, 'y'); }
  const orion = vec(83.8, -1.2), T = facing(83.8, 17.4); assert.ok(project(cam, turn(T, orion))[1] > 0, 'Orion at its highest over Hyderabad is in the picture');
  const later = turn(facing(98.8, 40), orion), now = turn(facing(83.8, 40), orion); assert.ok(later[0] > now[0], 'in the north the stars cross from left to right');
  assert.ok(turn(facing(98.8, -34), orion)[0] < turn(facing(83.8, -34), orion)[0], 'and in the south from right to left');
});

test('night sky: another hour is shown with the sky of that hour', () => {
  const height = (ms, lat, lon) => alt(turn(facing(lstAt(daysJ2000(ms), lon), lat), sunAt(daysJ2000(ms)))), at = Date.parse('2026-07-15T17:00Z');
  for (const [lat, lon] of [[17.4, 78.5], [51.5, 0], [-34, 151]]) for (const time of PHASES) for (const u of [0.1, 0.5, 0.9]) { const h = height(at + shiftFor(at, lat, lon, time, u), lat, lon); assert.ok(time === 'day' ? h > 5 : time === 'night' ? h < -5 : Math.abs(h) < 13, `${time} ${u} at ${lat}: the sun is at ${h}`); }
  const t = Date.parse('2026-07-15T12:00Z'); assert.equal(shiftFor(t, 51.5, 0, 'day', 0.5), 0, 'the real hour is left alone'); for (const time of PHASES) assert.ok(Number.isFinite(shiftFor(t, 78, 15, time, 0.5)), 'where the sun does not set');
});

test('night sky: the catalogue is whole', () => {
  const S = sky(); assert.ok(S.stars.length > 2000); assert.equal(S.figures.length, 88); for (const f of S.figures) { assert.ok(f.lines.length && MEANS[f.id], f.name); for (const l of f.lines) for (const p of l) assert.ok(p.every(Number.isFinite)); }
  assert.equal(S.stars.find(s => s.name === 'Betelgeuse').con.name, 'Orion'); for (const V of VIEWS) assert.ok(V.name && V.say && V.draw && V.at);
});

test('night sky: every hour, weather and season is lit, and the land is whole', () => {
  assert.deepEqual([...HOURS].sort(), [...PHASES].sort()); assert.deepEqual([...AIRS].sort(), [...WEATHERS].sort()); assert.deepEqual(Object.keys(YEAR).sort(), [...SEASONS].sort());
  const flat = o => Object.values(o).flatMap(v => (v && typeof v === 'object' ? flat(v) : typeof v === 'number' ? [v] : [])); for (const time of PHASES) for (const wx of WEATHERS) for (const season of SEASONS) for (const u of [0, 0.5, 1]) assert.ok(flat(lightOf({ time, wx, season, u, moon: { lit: 0.6 } }, 0.5)).every(v => Number.isFinite(v) && v >= 0), `${time} ${wx} ${season}`);
  for (const half of [0.46, 1.68]) { const L = lie(half), m = mesh(L, 80); assert.ok(m.at.every(Number.isFinite)); assert.ok(m.idx.length > 9000 && m.idx.every(i => i < m.at.length / 6)); assert.ok(L.height(0, 1.3) < 0 && L.height(0, 3.5) < 0, 'water ahead'); assert.ok(L.height(L.ang(-half * 0.7), 1.27) > 0.02 && L.height(L.ang(half * 0.8), 1.27) > 0.02, 'a spit on each side'); const T = woods(L, YEAR.summer); assert.ok(T.length > 500 && T.flat().every(Number.isFinite)); }
  assert.ok(Math.abs(noise(3.3, 7.1)) <= 1.2); assert.equal(grain().data.length, 256 * 256 * 4); for (const s of SEASONS) assert.ok(TALL[YEAR[s].guest], s);
});

test('night sky: something rare can come at any hour, and moves without breaking', () => {
  for (const night of [true, false]) for (const wet of [true, false]) assert.ok(Object.values(SIGHTS).some(s => s.when({ night, day: !night, wet, fine: !wet, dark: night, sun: false })));
  for (const [id, S] of Object.entries(SIGHTS)) { let k = 5; const e = { W: 1440, H: 900, hy: 657, t: 3, fx: {}, sunPx: [700, 300], r: () => (k = (k * 16807) % 2147483647) / 2147483647, meteor: (...a) => assert.ok(a.slice(0, 2).every(Number.isFinite)), ring: (...a) => assert.ok(a.every(Number.isFinite)) }, R = { id, t: 0, d: 1 }; S.make?.(e, R); for (let q = 0; q < 1; q += 0.004) { e.t += 0.05; if (Math.round(q * 1000) % 200 === 0) R.poke = 1; S.step(e, R, q, 0.05); assert.ok([R.x, R.y, R.R].every(v => v === undefined || Number.isFinite(v)), id); assert.ok(Object.values(e.fx).every(Number.isFinite), id); } assert.ok(S.name && S.len > 20); }
});

test('night sky: whatever is clicked has a sound', () => {
  const heard = [], a = Object.create(Ambience.prototype); Object.assign(a, { ctx: { currentTime: 0, state: 'running' }, on: true }); for (const m of ['tone', 'burst', 'chime', 'call', 'whoosh', 'plop', 'tinkle', 'pop', 'tap', 'flutter', 'ting', 'roar', 'yip', 'trumpet', 'voice', 'dhol']) a[m] = () => heard.push(m);
  for (const n of ['tinkle', 'mist', 'plop', 'ting', 'pop', 'ratchet', 'blip', 'yip', 'gust', 'drip', 'duck', 'trumpet', ...Object.values(YEAR).map(y => (y.guest === 'asianElephant' ? 'trumpet' : ['roe', 'doe', 'moose'].includes(y.guest) ? 'stag' : y.guest)), ...Object.values(SIGHTS).map(s => s.cue)]) { heard.length = 0; a.cue(n, 0.5); assert.ok(heard.length || BEASTS[n], `${n} is silent`); }
});
