import test from 'node:test';
import assert from 'node:assert/strict';
import { AIR, DAYS, dress, FESTIVALS, festivalOn, HOUR, P, YEAR } from './palettes.js';
import { FLOWERS, layWheel, wheel } from './mandala.js';
import { cast } from './life.js';
import { crown, lampsOf, place, village } from './village.js';
import { SIGHTS } from './sights.js';
import { rngOf } from './pen.js';
import theme from './theme.js';
import { Ambience } from '../../sound.js';
import { PHASES, WEATHERS } from '../../phase.js';
import { SEASONS } from '../../season.js';

// a stand-in for a 2D canvas that minds what it is given: every number finite, every colour a colour
function paper() {
  const n = { calls: 0 }; return new Proxy(n, { get: (o, k) => (k === 'calls' ? o.calls : (...a) => { o.calls++; for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${String(k)}(${a})`); }), set: (o, k, v) => { if (k === 'fillStyle' || k === 'strokeStyle') assert.match(v, /^#[0-9a-f]{6}$/, `${k} ${v}`); if (typeof v === 'number') assert.ok(Number.isFinite(v)); return true; } });
}
const scene = look => { const S = place(178), r = rngOf(7); return { S, look, r, t: 3, dt: 0.05, hurry: 1, quick: 0, bits: [], pointer: { x: 80, y: 60, age: 0 }, cue() {}, puff() {}, stain() {}, kolam() {}, scare() {}, relay() {}, clear: () => 1 }; };

test('rangoli village: every season, hour, weather and festival has its powders', () => {
  assert.deepEqual(Object.keys(YEAR).sort(), [...SEASONS].sort()); assert.deepEqual(Object.keys(HOUR).sort(), [...PHASES].sort()); assert.deepEqual(Object.keys(AIR).sort(), [...WEATHERS].sort());
  for (const y of [...Object.values(YEAR), ...Object.values(FESTIVALS)]) { assert.equal(y.rings.length, 6); for (const c of y.rings) assert.ok(P[c], c); for (const f of [y.flower, y.inner]) assert.ok(FLOWERS.includes(f), f); }
});

test('rangoli village: the festivals fall on their days', () => {
  const on = (y, m, d) => festivalOn(new Date(y, m - 1, d, 12));
  assert.equal(on(2027, 1, 14), 'pongal'); assert.equal(on(2027, 3, 22), 'holi'); assert.equal(on(2026, 8, 26), 'onam'); assert.equal(on(2027, 10, 5), 'navaratri'); assert.equal(on(2026, 11, 8), 'diwali'); assert.equal(on(2028, 10, 17), 'diwali'); assert.equal(on(2027, 6, 1), null); assert.equal(on(2099, 11, 1), null);
  for (const [y, d] of Object.entries(DAYS)) for (const [k, [a, b]] of Object.entries(d)) assert.ok(FESTIVALS[k] && a <= b, `${y} ${k}`);
  assert.equal(theme.paint({ time: 'day', wx: 'clear', season: 'cool', at: new Date(2027, 0, 14, 12).getTime() }).look.festival, 'pongal');
});

test('rangoli village: the company comes, moves, draws and answers, whatever the day', () => {
  for (const season of SEASONS) for (const time of PHASES) for (const wx of ['clear', 'rain', 'snow', 'dust']) for (const festival of [null, ...(season === 'cool' ? Object.keys(FESTIVALS) : [])]) {
    const look = dress({ season, time, wx, festival }), e = scene(look), who = cast(e.S, look, e.r), g = paper(); assert.ok(who.length >= 4, `nobody about (${season} ${time} ${wx} ${festival})`);
    for (const p of who) { for (let i = 0; i < 3; i++) { e.t += 0.4; p.move(e, 0.4); p.draw(g, e); } p.poke(e); p.move(e, 0.1); p.draw(g, e); assert.ok(Number.isFinite(p.x + p.y + p.h), 'lost its way'); }
  }
});

test('rangoli village: the ground and the great rangoli are laid whole', () => {
  for (const season of SEASONS) for (const w of [120, 178, 240]) { const look = dress({ season, time: 'night', wx: 'clear', festival: w === 240 ? 'diwali' : null }), S = place(w), g = paper(); village(g, S, look); crown(g, look); layWheel(g, wheel(w * 9, 900), look); assert.ok(g.calls > 500); assert.ok(lampsOf(S, look).flat().every(Number.isFinite)); }
  for (const f of Object.keys(FESTIVALS)) layWheel(paper(), wheel(1600, 900), dress({ season: 'cool', time: 'day', wx: 'clear', festival: f }));
});

test('rangoli village: something rare can come at any hour, and can be clicked', () => {
  for (const time of PHASES) for (const wx of WEATHERS) { const look = dress({ season: 'summer', time, wx }); assert.ok(Object.values(SIGHTS).some(s => s.when({ look }))); }
  for (const [id, D] of Object.entries(SIGHTS)) { const e = scene(dress({ season: 'summer', time: 'day', wx: 'clear' })), R = { id, t: 0, len: D.len, d: -1, seed: 4 }, g = paper(); D.make?.(e, R); for (let q = 0; q < 1; q += 0.02) { R.t = q * D.len; e.t += 0.4; if (q > 0.3 && q < 0.33) R.poke = 1; D.step(e, R, q, 0.05); D.draw(g, e, R, q); } assert.ok([R.x, R.y, R.R].every(Number.isFinite), id); }
});

test('rangoli village: whatever is clicked has a sound', () => {
  const heard = [], a = Object.create(Ambience.prototype); Object.assign(a, { ctx: { currentTime: 0, state: 'running' }, on: true }); for (const m of ['tone', 'burst', 'chime', 'call', 'whoosh', 'plop', 'tinkle', 'pop', 'tap', 'flutter', 'ting', 'dhol', 'baa', 'rooster', 'voice', 'bell']) a[m] = () => heard.push(m);
  for (const n of ['moo', 'cluck', 'giggle', 'anklet', 'cowbells', 'bansuri', 'baa', 'rooster', 'peacock', 'drum', 'shake', 'flutter', 'plop', 'pour', 'wash', 'gust', 'mist', 'pop', 'ting', ...Object.values(SIGHTS).map(s => s.cue)]) { heard.length = 0; a.cue(n, 0.5); assert.ok(heard.length, `${n} is silent`); }
});
