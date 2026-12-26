import test from 'node:test';
import assert from 'node:assert/strict';
import theme from './theme.js';
import { KoiPond } from './engine.js';
import { SIGHTS } from './sights.js';
import { BEASTS } from '../../sound.js';
import { SEASONS as LANDS } from './palettes.js';
import { SEASONS } from '../../season.js';

// a pond without a canvas: the fish, the food and all that floats are plain JavaScript
function pond(seed = 3, look = {}) {
  const p = Object.create(KoiPond.prototype); p.fresh();
  Object.assign(p, { r: () => ((seed = (seed * 9301 + 49297) % 233280) / 233280), water: { poke(...a) { assert.ok(a.every(Number.isFinite), 'every ripple is a real number'); } }, canvas: { getBoundingClientRect: () => ({ left: 0, top: 0 }) }, nextRare: 1e9 });
  Object.assign(p.look, look); p.measure(1280, 800); p.stock(); p.dress(); return p;
}
const run = (p, s) => { for (let i = 0; i < 30 * s; i++) p.step(1 / 30); };

test('koi pond: the night moon comes from the sky', () => {
  assert.deepEqual(theme.paint({ time: 'night', wx: 'clear', season: 'summer', moon: { lit: 0.4, waxing: false } }).look.moon, { lit: 0.4, waxing: false });
});

test('koi pond: every season is planted', () => { for (const s of SEASONS) { assert.ok(LANDS[s], s); run(pond(5, { season: s, wx: 'rain' }), 2); } });

test('koi pond: the koi start somewhere new each time, clear of the clock and the logo', () => {
  const starts = new Set();
  for (let s = 1; s <= 40; s++) { const p = pond(s * 97); for (const f of p.fish) assert.ok(!p.worded(f.pts[0], f.pts[1]), `a koi starts under the words (${s})`); starts.add(p.fish.map(f => Math.round(f.pts[0])).join()); }
  assert.equal(starts.size, 40);
});

test('koi pond: the fish stay in the pond, and come for food', () => {
  const p = pond(); run(p, 60);
  for (const f of p.fish) {
    assert.ok(f.pts[0] > -20 && f.pts[0] < p.W + 20 && f.pts[1] > -20 && f.pts[1] < p.H + 20, 'still in the pond after a minute');
    assert.ok(Math.abs(Math.hypot(f.pts[2] - f.pts[0], f.pts[3] - f.pts[1]) - (f.L * f.body) / (f.n - 1)) < 0.01, 'the body keeps its length');
  }
  p.pellets.push({ x: 640, y: 560, vx: 0, vy: 0, up: 0, age: 0, s: 1 }, { x: 650, y: 570, vx: 0, vy: 0, up: 0, age: 0, s: 1 });
  let left = 20; while (p.pellets.length && left > 0) { run(p, 1); left--; }
  assert.ok(left > 0, 'the food is eaten within twenty seconds');
});

test('koi pond: a koi passing under the clock goes deep', () => {
  const p = pond(11); let under = 0, deep = 0; for (let i = 0; i < 30 * 240; i++) { p.step(1 / 30); for (const f of p.fish) if (p.worded(f.pts[0], f.pts[1], -60) && !f.leap) { under++; if (f.z > 0.6) deep++; } }
  assert.ok(under === 0 || deep / under > 0.75, `${deep} of ${under}`);
});

test('koi pond: a clicked koi leaps and lands', () => {
  const p = pond(7), f = p.fish[0]; f.z = 0.2; p.pads = []; p.lotus = []; p.flies = []; const heard = []; p.cue = n => heard.push(n); p.step(1 / 30);
  p.pulse(1, f.pts[4], f.pts[5]); assert.ok(p.fish.some(k => k.leap > 0)); run(p, 2); assert.ok(p.fish.every(k => !k.leap)); assert.ok(heard.includes('plop'));
});

test('koi pond: every rare sighting comes with a ting, can be clicked, and leaves', () => {
  for (const [id, S] of Object.entries(SIGHTS)) {
    const p = pond(9, { time: ['lanterns', 'stars'].includes(id) ? 'night' : 'day', season: 'summer' }), heard = []; p.cue = n => heard.push(n); p.sight(id); assert.deepEqual(heard, ['ting']);
    run(p, S.len / 2); assert.equal(p.rare?.id, id); assert.ok(p.rare.hits.length, `${id} can be clicked`); assert.ok(p.rare.hits.flat().every(Number.isFinite)); p.rare.poke = 1; run(p, S.len / 2 + 1); assert.equal(p.rare, null, `${id} leaves`);
    assert.ok(BEASTS[S.cue] || ['flutter', 'chime', 'tinkle'].includes(S.cue), `${id} has a sound`);
  }
  assert.equal(typeof BEASTS.frog, 'function');
});
