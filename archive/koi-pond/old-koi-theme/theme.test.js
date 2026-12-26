import test from 'node:test';
import assert from 'node:assert/strict';
import theme from './theme.js';
import { KoiPond } from './engine.js';

// a pond without a canvas: the fish and their food are plain JavaScript
function pond() {
  const p = Object.create(KoiPond.prototype);
  let seed = 3;
  Object.assign(p, { W: 1280, H: 800, M: 800, t: 0, flashV: 0, rainAcc: 0, look: { time: 'day', wx: 'clear', season: 'summer' },
    pointer: { x: -1, y: -1, on: false, lastMove: -99 }, r: () => ((seed = (seed * 9301 + 49297) % 233280) / 233280),
    ripples: [], pellets: [], drifters: [], pads: [], flakes: [], flies: [], fish: [], frogs: [], diyas: [], motes: [], gustAcc: 0, splashes: [], streaks: [] });
  p.stock();
  return p;
}

test('koi pond: the night moon comes from the sky, and the pond takes a little paper grain', () => {
  const p = theme.paint({ time: 'night', wx: 'clear', season: 'summer', moon: { lit: 0.4 } });
  assert.equal(p.look.moon, 0.4);
  assert.ok(p.paper.alpha > 0);
});

test('koi pond: the fish stay in the pond, and come for food', () => {
  const p = pond();
  for (let i = 0; i < 30 * 60; i++) p.step(1 / 30);
  for (const f of p.fish) {
    assert.ok(f.pts[0] > -20 && f.pts[0] < p.W + 20 && f.pts[1] > -20 && f.pts[1] < p.H + 20, 'still in the pond after a minute');
    const seg = Math.hypot(f.pts[2] - f.pts[0], f.pts[3] - f.pts[1]);
    assert.ok(Math.abs(seg - (f.L * 0.74) / 11) < 0.01, 'the body keeps its length');
  }
  p.pellets.push({ x: 640, y: 400, age: 0 }, { x: 650, y: 410, age: 0 });
  for (let i = 0; i < 30 * 20 && p.pellets.length; i++) p.step(1 / 30);
  assert.equal(p.pellets.length, 0, 'the food is eaten within twenty seconds');
});
