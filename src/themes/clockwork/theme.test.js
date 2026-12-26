import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Shape, area, circle, fill } from './metal.js';
import { AIR, EMBLEM, HOUR, SEASON, lightOf, metals, place, trains, turned } from './works.js';
import { POSE, SIZE, breed } from './creatures.js';
import { SIGHTS } from './sights.js';
import { PACE, VOICE } from './engine.js';
import { MATS } from './forge.js';
import { BEASTS } from '../../sound.js';
import { PHASES, WEATHERS } from '../../phase.js';
import { SEASONS } from '../../season.js';

const TAU = Math.PI * 2, sizeOf = t => { let a = 0; for (let i = 0; i < t.length; i += 3) a += Math.abs(area([t[i], t[i + 1], t[i + 2]])); return a; };

test('clockwork: every hour, weather and season is lit, and has its creatures and emblem', () => {
  for (const time of PHASES) for (const wx of WEATHERS) { assert.ok(HOUR[time] && AIR[wx]); for (const v of Object.values(lightOf(time, wx, 0.5)).flat()) assert.ok(v === null || Number.isFinite(v), `${time} ${wx}`); }
  for (const s of SEASONS) { assert.ok(SEASON[s], s); assert.equal(typeof EMBLEM[SEASON[s].emblem], 'function'); assert.equal(metals(s).A.length, MATS * 4); for (const k of SEASON[s].who) assert.ok(POSE[k] && SIZE[k], `${s}: ${k}`); }
});

test('clockwork: every creature has a voice', () => { for (const k of Object.keys(POSE)) assert.equal(typeof BEASTS[VOICE[k]], 'function', `${k} is silent`); });

test('clockwork: the teeth of every pair of wheels mesh, and keep meshing as they turn', () => {
  for (const tr of trains()) for (const w of tr.wheels) {
    if (!w.on) continue; const p = tr.wheels.find(q => q.id === w.on), a = Math.atan2(w.y - p.y, w.x - p.x);
    assert.ok(Math.abs(Math.hypot(w.x - p.x, w.y - p.y) - (w.r + p.r) * w.big) < 1e-9, `${w.id} touches ${p.id}`);
    // on the line between the centres, a tooth of one must stand in a gap of the other, whenever you look
    for (const run of [0, 0.37, 5.1, 123.4]) { const u = (a - turned(p, run)) * p.n / TAU, v = (a + Math.PI - turned(w, run)) * w.n / TAU, off = (((u + v - 0.5) % 1) + 1) % 1; assert.ok(Math.min(off, 1 - off) < 1e-6, `${w.id} on ${p.id} at ${run}`); }
  }
});

test('clockwork: the great wheel turns once a minute, and the escape wheel lets by a tooth a second', () => {
  const w = place().wheels, turn = (q, s) => Math.abs(turned(q, s * PACE) - turned(q, 0)) / TAU;
  assert.ok(Math.abs(turn(w.great, 60) - 1) < 1e-9); assert.ok(Math.abs(turn(w.escape, 1) - 1 / 15) < 1e-9);
});

test('clockwork: wheels on the same layer do not run into each other', () => {
  for (const tr of trains()) tr.wheels.forEach((a, i) => tr.wheels.slice(i + 1).forEach(b => { if (a.on === b.id || b.on === a.id) return; assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > (a.r + b.r + 0.1) * a.big, `${a.id} and ${b.id}`); }));
});

test('clockwork: plates are filled, their holes left open', () => {
  const t = fill(circle(2, 40), [circle(0.4, 20, 1), circle(0.4, 20, -1), circle(0.4, 20, 0, 1)]); assert.ok(Math.abs(sizeOf(t) - (area(circle(2, 40)) - 3 * area(circle(0.4, 20)))) < 1e-6);
});

test('clockwork: every part of every creature and sighting is whole', () => {
  const make = fn => { const s = new Shape(); fn(s); assert.ok(s.v.length > 0 && s.v.every(Number.isFinite), 'a broken part'); for (let i = 9; i < s.v.length; i += 10) assert.ok(s.v[i] >= 0 && s.v[i] < MATS, 'made of nothing'); return s; };
  const parts = breed(make), c = { id: 1, x: 0, y: 0, z: 0, a: 1, s: 1, go: 2, open: 0.6, wind: 1, face: 1, look: [0.2, 0.1], blink: 0.5, head: 1, spin: 1, glow: 1 }; const add = (s, m) => { assert.ok(s instanceof Shape); assert.ok(m.length === 16 && m.every(Number.isFinite)); };
  for (const k of Object.keys(POSE)) POSE[k](add, parts, c, 3.3);
  const e = { hw: 7, t: 4, r: () => 0.1, puff() {}, kin: parts }; for (const [id, s] of Object.entries(SIGHTS)) { const R = { d: 1, a: 0.5, parts: s.build(make) }; for (const q of [0.01, 0.3, 0.5, 0.99]) s.draw(e, R, q, add, 0.016); assert.ok(s.len > 0, id); }
});

test('clockwork: something rare can come at any hour', () => { for (const dark of [true, false]) assert.ok(Object.values(SIGHTS).some(s => s.when({ dark }))); });

test('clockwork: a broken pixel cannot reach the glow', () => {
  const src = readFileSync(new URL('./forge.js', import.meta.url), 'utf8'), glow = src.slice(src.indexOf('const DOWN ='), src.indexOf('const CORNER ='));
  assert.match(glow, /s\.rgb = whole\(s\.rgb\)/); assert.equal(glow.split('texture(').length, 2, 'the glow reads the picture only through whole()');
  assert.doesNotMatch(src, /[^a-z.]pow\(1\.0? -/, 'a power of what may be less than nothing: use pw()');
});
