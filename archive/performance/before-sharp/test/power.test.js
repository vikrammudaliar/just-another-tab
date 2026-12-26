import test from 'node:test';
import assert from 'node:assert/strict';
import { isSoftware, fresh, judge, Power, SMALL_PICTURE, GENTLE_PICTURE, motionChoice, choiceToSettings } from '../src/power.js';

test('a processor drawing WebGL is told from a graphics card', () => {
  for (const n of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'Apple Software Renderer']) assert.equal(isSoftware(n), true, n);
  for (const n of ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Mali-G57', 'Mozilla', '', undefined]) assert.equal(isSoftware(n), false, String(n));
});

test('one poor moment is forgiven, two in a row are not, and a good one clears the first', () => {
  const now = 1e12, a = judge(fresh(null, now), 5, now);
  assert.equal(a.slow, false); assert.equal(judge(a, 6, now).slow, true);
  const ok = judge(a, 58, now); assert.equal(ok.late, 0); assert.equal(judge(ok, 5, now).slow, false);
});

test('what was found out is forgotten in time', () => {
  const now = 1e12, day = 864e5, p = { slow: true, at: now - 2 * day, late: 2, okAt: 0, sizes: { koi: { px: 6e5, at: now - 2 * day }, sand: { px: 7e5, at: now - 1000 } } };
  assert.equal(fresh(p, now).slow, true); assert.deepEqual(Object.keys(fresh(p, now).sizes), ['sand']);
  assert.equal(fresh(p, now + 6 * day).slow, false);
});

test('a slow computer gets a small picture, others the size they came down to', () => {
  const w = new Power(); w.p = fresh({ sizes: { koi: { px: 6e5, at: Date.now() } } });
  assert.equal(w.size('koi'), 6e5); assert.equal(w.size('clay'), undefined);
  w.p.slow = true; assert.equal(w.size('koi'), 6e5); assert.equal(w.size('clay'), SMALL_PICTURE);
});

test('one choice of motion: full, gentle or still, and moving on a slow computer has to be asked for', () => {
  assert.equal(motionChoice({ motion: true }), 'full'); assert.equal(motionChoice({ motion: true, pace: 'gentle' }), 'gentle');
  assert.equal(motionChoice({ motion: false, pace: 'gentle' }), 'still'); assert.equal(motionChoice({ motion: true }, true), 'still');
  assert.deepEqual(choiceToSettings({ move: 'gentle' }), { motion: true, pace: 'gentle', fullMotion: false });
  assert.deepEqual(choiceToSettings({ move: 'still' }, true), { motion: false, fullMotion: false });
  assert.equal(choiceToSettings({ move: 'full' }, true).fullMotion, true);
  const w = new Power(); w.p = fresh(null); assert.equal(w.size('koi', true), GENTLE_PICTURE); assert.equal(w.size('koi'), undefined);
});
