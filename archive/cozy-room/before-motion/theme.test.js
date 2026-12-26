// Cozy room's own: its pictures are all there, the cat's poses are whole and stand on the bed, and its rare visitors can come.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { POSES } from './cat.js';
import { BONES, MESH } from './bones.js';
import { SIGHTS, THINGS } from './sights.js';
import { PLATES } from './room.js';
import { CAM, project, camera, mul } from './gl.js';
import { SEASONS } from '../../season.js';
import { WEATHERS } from '../../phase.js';

const art = f => new URL('./art/' + f, import.meta.url);

test('cozy: every picture is there, and the cat is whole', () => {
  for (const n of [...PLATES.map(p => 'room_' + p), 'room_glass', 'town_sky', 'town_sun', 'town_mask', 'leaf', 'bark', 'things']) assert.ok(fs.existsSync(art(n + '.webp')), n);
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
