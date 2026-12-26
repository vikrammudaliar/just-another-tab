import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPECIES, dressOf, paint } from './creatures.js';
import { Pen } from './light.js';
import { HOUR, AIR, SEASON, KIN, haloAt } from './sea.js';
import { SIGHTS } from './sights.js';
import { VOICE } from './engine.js';
import { BEASTS } from '../../sound.js';
import { PHASES, WEATHERS } from '../../phase.js';
import { SEASONS } from '../../season.js';

test('ocean of light: every hour, weather and season is painted', () => {
  for (const time of PHASES) assert.ok(HOUR[time], time);
  for (const wx of WEATHERS) assert.ok(AIR[wx], wx);
  for (const s of SEASONS) { assert.ok(SEASON[s], s); for (const k of Object.keys(SEASON[s].who)) assert.ok(k === 'boats' || KIN[k], `${s}: ${k}`); }
});

test('ocean of light: every animal has a shape and a voice', () => {
  for (const kin of Object.keys(KIN)) { assert.ok(SPECIES[kin === 'calf' ? 'humpback' : kin], `${kin} has no shape`); assert.ok(VOICE[kin] === 'plop' || typeof BEASTS[VOICE[kin]] === 'function', `${kin} is silent`); }
});

test('ocean of light: something rare can come at any hour', () => {
  for (const night of [true, false]) for (const clear of [true, false]) assert.ok(Object.values(SIGHTS).some(s => s.len > 0 && s.when({ night, dark: night, clear })));
});

test('ocean of light: no stroke is ever blank or endless, from any side (one would blot the exposure white)', () => {
  const pen = new Pen(), dress = dressOf([[0.1, 0.6, 1], [0.3, 0.3, 1], [1, 0.5, 0.2], [0.9, 1, 1]]);
  for (const kind of Object.keys(SPECIES)) for (let i = 0; i < 400; i++) {
    pen.clear(); paint(pen, { kind, x: 300, y: 300, L: 200, hue: 0.3, yaw: -i * 0.0337, pitch: Math.sin(i) * 1.1, roll: i * 0.071, arch: Math.sin(i * 0.7), turn: Math.cos(i) * 0.7, phase: i * 0.31, power: 1.4, spread: 0.8, drawn: i % 3 ? 1 : (i % 50) / 50 }, dress, i * 0.1);
    assert.ok(pen.v.subarray(0, pen.nv * 6).every(Number.isFinite) && pen.p.subarray(0, pen.np * 6).every(Number.isFinite), `${kind}, pose ${i}`);
  }
});

test('ocean of light: the sun and moon rise and sink, but keep clear of the clock', () => {
  for (const time of PHASES) for (let u = 0; u <= 1; u += 0.05) { const [, y, R] = haloAt(time, u, 1440, 900); assert.ok(y - R < 0.14 * 900 && y - R > 0, `${time} ${u}`); }
  assert.ok(haloAt('dawn', 0, 1440, 900)[1] > haloAt('dawn', 1, 1440, 900)[1] && haloAt('dusk', 1, 1440, 900)[1] > haloAt('dusk', 0, 1440, 900)[1]);
});

test('ocean of light: a broken pixel cannot reach the glow', () => {
  const src = readFileSync(new URL('./light.js', import.meta.url), 'utf8'), glow = src.slice(src.indexOf('  hold: ['), src.indexOf('  final: ['));
  assert.match(glow, /tap\(/); assert.doesNotMatch(glow, /texture\(/, 'the glow reads the picture only through tap()');
  assert.doesNotMatch(src, /[^a-z.]pow\(1\.0? -/, 'a power of what may be less than nothing: use pw()');
});
