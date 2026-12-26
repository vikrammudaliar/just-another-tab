import test from 'node:test';
import assert from 'node:assert/strict';
import { Doze, paced, AFTER, DOWN, UP, MINUTE } from '../src/doze.js';

test('a gentle scene rests when left alone, and wakes at a touch', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let now = 0, moving = true, rare = false; const pass = ms => { for (let i = 0; i < ms; i += 50) { now += 50; t.mock.timers.tick(50); } };
  const d = new Doze({ halt: () => { moving = false; }, go: () => { moving = true; }, busy: () => rare }, () => now);
  pass(60000); assert.equal(moving, true, 'full motion never rests');
  d.set(true); pass(AFTER - 1000); d.stir(); pass(AFTER - 1000); assert.equal(d.speed, 1, 'a touch starts the wait again');
  pass(1000 + DOWN / 2); assert.ok(d.speed < 0.7 && d.speed > 0.3, 'easing out'); pass(DOWN); assert.equal(moving, false); assert.equal(d.speed, 0);
  d.stir(); assert.equal(moving, true); pass(UP); assert.equal(d.speed, 1);
  pass(AFTER + DOWN); assert.equal(moving, false); d.stir(MINUTE); assert.equal(moving, true); pass(MINUTE + DOWN + 100); assert.equal(moving, false, 'the minute only wakes it briefly');
  d.stir(); rare = true; pass(AFTER + DOWN + 5000); assert.equal(moving, true, 'a rare sighting is let finish'); rare = false; pass(3000 + DOWN + 100); assert.equal(moving, false);
  d.set(false); assert.equal(moving, true, 'full motion again'); assert.equal(d.speed, 1);
});

test('time slows for an engine only while it is animating', () => {
  let got; const e = { raf: 1, step(dt) { got = dt; } }; paced(e, { speed: 0.5 }); e.step(0.02); assert.equal(got, 0.01); e.raf = 0; e.step(0.02); assert.equal(got, 0.02);
});
