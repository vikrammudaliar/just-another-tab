import test from 'node:test';
import assert from 'node:assert/strict';
import theme from './theme.js';
import { FerroClock } from './engine.js';

test('ferrofluid clock: it writes the time itself, in seven segments', () => {
  const p = theme.paint({ time: 'night', wx: 'snow', season: 'winter' });
  assert.equal(p.ownClock, true);
  assert.equal(p.room, 'dark', 'a dark room at night');
  assert.equal(theme.paint({ time: 'day', wx: 'snow', season: 'winter' }).room, 'light');
  assert.equal(theme.tone('night'), 'light');
  // lay out the digits without a GPU: the layout and the segment springs are plain JavaScript
  const fake = Object.create(FerroClock.prototype);
  Object.assign(fake, { segs: Array.from({ length: 30 }, () => ({ a: [0, 0], b: [0, 0], ta: [0, 0], tb: [0, 0], n: [0, 0, 2], f: 0, fv: 0, tf: 0, wait: 0, placed: false })), shown: true, text: '', box: { H: 0.2, cx: 0, cy: 0.1, maxW: 1.2 } });
  const lit = () => fake.segs.map(s => s.tf).join('');
  fake.text = '08:00'; fake.layout(true);
  assert.equal(lit(), '1111110' + '1111111' + '1111110' + '1111110' + '11', '0 lights all but the middle bar, 8 all seven, the colon both dots');
  fake.text = '7:05'; fake.layout(true);
  assert.equal(lit().slice(0, 7), '0000000', 'a one-digit hour leaves the first cell empty');
  assert.equal(lit().slice(7, 14), '1110000', 'seven: the top and the right side');
  fake.shown = false; fake.layout(false);
  assert.ok(fake.segs.every(s => s.tf === 0), 'clear view drains every segment');
});
