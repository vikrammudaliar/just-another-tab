// Cozy room's own: its pictures are all there, the cat's poses are whole and stand on the bed, and its rare visitors can come.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { POSES } from './cat.js';
import { Cloth } from './cloth.js';
import { Habits } from './habits.js';
import { SOFTS } from './softs.js';
import { BONES, MESH } from './bones.js';
import { SIGHTS, THINGS } from './sights.js';
import { PLATES } from './room.js';
import { CAM, project, camera, mul, apply } from './gl.js';
import { SEASONS } from '../../season.js';
import { WEATHERS } from '../../phase.js';

const art = f => new URL('./art/' + f, import.meta.url);

test('cozy: every picture is there, and the cat is whole', () => {
  for (const n of [...PLATES.map(p => 'room_' + p), 'room_glass', 'room_front', 'soft', 'town_sky', 'town_sun', 'town_mask', 'leaf', 'bark', 'things']) assert.ok(fs.existsSync(art(n + '.webp')), n);
  const n = MESH.verts, pos = n * 6 + (n * 6 % 4 ? 2 : 0); assert.equal(fs.statSync(art('cat.bin')).size, pos + n * 16 + MESH.index * 2);
});

test('cozy: poses name real bones, with turns that are numbers', () => {
  const names = new Set(BONES.map(b => b[0]));
  for (const [pose, turns] of Object.entries(POSES)) for (const [bone, t] of Object.entries(turns)) { assert.ok(names.has(bone), `${pose}: ${bone}`); assert.ok(t.length === 3 && t.every(Number.isFinite), `${pose}: ${bone}`); }
});

test('cozy: something for the sill in every season, and rare visitors by day and by night', () => {
  for (const s of SEASONS) assert.ok(THINGS.cells['sill_' + THINGS.seasons[s]], s);
  for (const time of ['dawn', 'day', 'dusk', 'night']) for (const wx of WEATHERS) assert.ok(Object.values(SIGHTS).filter(S => !S.when || S.when({ time, wx })).length >= 3, `${time}, ${wx}`);
});

test('cozy: the cat is drawn through the same camera as the room', () => {
  const cut = { x: 0.05, y: 0, w: 0.9, h: 1 }, m = camera(cut), p = [0.6, 0.3, 0.1, 1], c = [0, 1, 2, 3].map(r => p.reduce((s, v, i) => s + v * m[i * 4 + r], 0)), [u, v] = project(p);
  assert.ok(Math.abs((c[0] / c[3] + 1) / 2 - (u - cut.x) / cut.w) < 1e-5 && Math.abs((1 - c[1] / c[3]) / 2 - (v - cut.y) / cut.h) < 1e-5); assert.ok(CAM && mul);
});

const dice = () => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

test('cozy: whatever the cat does next, it moves without jumps, and its paws stay on the bed', () => {
  const cat = { happy: 0, pose(M) { this.M = M; } }, H = new Habits(cat, dice(), { x: 0, y: 0, z: 0, size: 1 }), head = BONES.findIndex(b => b[0] === 'head'); let old = null;
  for (const what of ['sleep', 'sit', 'watch', 'lie', 'stretch', 'wash', 'doze', 'sleep', 'play', 'lie']) {
    H.go(what); assert.equal(H.what, what); H.left = 99;
    for (let i = 0; i < 600; i++) {
      H.update(1 / 60, i % 200 < 80 ? [0.4, -0.6, 0.3] : null); const p = H.body.out(apply(cat.M[head], BONES[head][3])); assert.ok(cat.M.every(m => m.every(Number.isFinite)), what);
      if (old) assert.ok(Math.hypot(...p.map((v, k) => v - old[k])) < 0.02, `${what}: the head jumps at ${i}`); old = p;
      for (const f of H.body.paws) assert.ok(f.p[2] > 0.01 && f.p[2] < 0.09, `${what}: a paw at ${f.p[2]}`);
    }
    assert.ok(!H.busy, `${what}: still on its way after ten seconds`); H.body.paws.forEach((f, i) => { const a = H.body.out(H.body.goal.paws[i]); assert.ok(Math.hypot(f.p[0] - a[0], f.p[1] - a[1]) < 0.02, `${what}: paw ${i} not in its place`); });
  }
});

test('cozy: an hour of the cat left to itself', () => {
  const cat = { happy: 0, pose(M) { this.M = M; } }, H = new Habits(cat, dice(), { x: 0, y: 0, z: 0, size: 1 }), seen = new Set();
  for (let i = 0; i < 3600 * 60; i++) { H.tick(1 / 60, null); if (i % 60 === 0) { H.wear(); seen.add(H.what); assert.ok(cat.M.every(m => m.every(Number.isFinite))); } }
  for (const what of ['sleep', 'lie', 'doze', 'sit', 'watch', 'wash', 'stretch']) assert.ok(seen.has(what), what);
});

test('cozy: curtains and leaves swing when pushed, stay in bounds in a storm, and settle', () => {
  const last = SOFTS.at(-1); assert.equal(fs.statSync(art('soft.bin')).size, (last.at + last.rows * last.cols) * 20);
  const gl = new Proxy({}, { get: (_, k) => (k === 'getProgramParameter' ? () => 1 : k === 'getActiveUniform' ? () => ({ name: 'x' }) : /^[A-Z_0-9]+$/.test(k) ? 1 : () => ({})) }), c = new Cloth(gl, new ArrayBuffer(8), dice());
  const far = () => Math.max(...c.D.flatMap(d => [...d.x, ...d.y].map(Math.abs))), run = (s, wind) => { let m = 0; for (let i = 0; i < s * 60; i++) { c.step(1 / 60, wind); m = Math.max(m, far()); } return m; };
  assert.ok(run(20, 0) < 0.08); const before = c.D[0].x.slice(); c.shove(0.18, 0.3, -1.3, -0.9); run(0.4, 0); assert.ok(Math.max(...before.map((v, i) => Math.abs(v - c.D[0].x[i]))) > 0.01, 'a push moves it');
  assert.ok(run(30, 1.6) < 0.16); run(12, 0); assert.ok(run(5, 0) < 0.08, 'it settles'); assert.ok(c.parts.every(Number.isFinite) && c.cloth.every(Number.isFinite));
});
