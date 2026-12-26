import test from 'node:test';
import assert from 'node:assert/strict';
import { DAYS, dress, FESTIVALS, festivalOn, P, YEAR } from './palettes.js';
import { AIR, HOUR, lightOf } from './light.js';
import { FLOWERS, layWheel, posy } from './mandala.js';
import { cast, KEEP, rehearse } from './life.js';
import { cutOut, EACH, Heap, hypot, rngOf, SHAPES } from './shapes.js';
import { village } from './village.js';
import { SIGHTS } from './sights.js';
import theme from './theme.js';
import { Ambience } from '../../sound.js';
import { PHASES, WEATHERS } from '../../phase.js';
import { SEASONS } from '../../season.js';

const flat = o => (typeof o === 'number' ? [o] : typeof o === 'object' && o ? Object.values(o).flatMap(flat) : []);
// a stand-in for a 2D canvas that minds what it is given: every number finite, every colour a colour
const paper = () => { const n = { calls: 0 }; return new Proxy(n, { get: (o, k) => (k === 'calls' ? o.calls : k === 'canvas' ? { width: 512 } : (...a) => { o.calls++; for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${String(k)}(${a})`); }), set: (o, k, v) => { if (k === 'fillStyle' || k === 'strokeStyle') assert.match(v, /^#[0-9a-f]{6}$/, `${k} ${v}`); if (typeof v === 'number') assert.ok(Number.isFinite(v)); return true; } }); };
const whole = (h, what) => { let n = 0; for (const [shape, { n: k, d }] of h.of) { assert.ok(SHAPES[shape], `${what}: no shape ${shape}`); n += k; for (let i = 0; i < k * EACH; i++) if (!Number.isFinite(d[i])) assert.fail(`${what}: a broken ${shape}`); } assert.ok(n > 0, `${what} is empty`); return n; };
const yard = look => { const e = { look, r: rngOf(7), t: 3, tempo: 1.9, hurry: 1, half: 8, lamps: [], work: null, spin: 0, people: [], pan: () => 0.5, scare() {}, lamp(...a) { assert.ok(flat(a).every(Number.isFinite)); } }; for (const k of ['puff', 'stain', 'sprinkle', 'splash', 'ember', 'petal', 'flock', 'cue']) e[k] = () => {}; return e; };
const live = (e, dt, n) => { for (let i = 0; i < n; i++) { e.t += dt; for (const p of e.people) p.tick(e, dt); } };

test('rangoli village: every season, hour, weather and festival has its light and powders', () => {
  assert.deepEqual(Object.keys(YEAR).sort(), [...SEASONS].sort()); assert.deepEqual(Object.keys(HOUR).sort(), [...PHASES].sort()); assert.deepEqual(Object.keys(AIR).sort(), [...WEATHERS].sort());
  for (const y of [...Object.values(YEAR), ...Object.values(FESTIVALS)]) { assert.equal(y.rings.length, 6); for (const c of y.rings) assert.ok(P[c], c); for (const f of [y.flower, y.inner]) assert.ok(FLOWERS.includes(f), f); }
  for (const time of PHASES) for (const wx of WEATHERS) for (const u of [0, 0.5, 1]) { const l = lightOf({ time, wx, u, moon: { lit: 0.5 } }); assert.ok(flat(l).every(Number.isFinite)); assert.ok(l.dir[1] > 0.2, 'the light comes from above'); }
});

test('rangoli village: the festivals fall on their days', () => {
  const on = (y, m, d) => festivalOn(new Date(y, m - 1, d, 12));
  assert.equal(on(2027, 1, 14), 'pongal'); assert.equal(on(2027, 3, 22), 'holi'); assert.equal(on(2026, 8, 26), 'onam'); assert.equal(on(2027, 10, 5), 'navaratri'); assert.equal(on(2026, 11, 8), 'diwali'); assert.equal(on(2028, 10, 17), 'diwali'); assert.equal(on(2027, 6, 1), null); assert.equal(on(2099, 11, 1), null);
  for (const [y, d] of Object.entries(DAYS)) for (const [k, [a, b]] of Object.entries(d)) assert.ok(FESTIVALS[k] && a <= b, `${y} ${k}`);
  assert.equal(theme.paint({ time: 'day', wx: 'clear', season: 'cool', at: new Date(2027, 0, 14, 12).getTime() }).look.festival, 'pongal');
});

test('rangoli village: every shape is whole, and faces outward', () => {
  for (const k of Object.keys(SHAPES)) { const { v, i } = cutOut(k); assert.ok(i.length && v.every(Number.isFinite), k); assert.ok(Math.max(...i) < v.length / 8 && v.length / 8 < 65536, k); for (let j = 3; j < v.length; j += 8) assert.ok(Math.abs(hypot(v[j], v[j + 1], v[j + 2]) - 1) < 1e-3, `${k} has a corner that faces nowhere`); }
  for (const k of ['ball', 'head', 'skirt', 'pot', 'limb']) { const { v } = cutOut(k); let s = 0; for (let j = 0; j < v.length; j += 8) s += v[j] * v[j + 3] + v[j + 2] * v[j + 5]; assert.ok(s > 0, `${k} is inside out`); }
});

test('rangoli village: the village and the great rangoli are laid whole', () => {
  for (const season of SEASONS) for (const [time, festival] of [['day', null], ['night', 'diwali'], ['dawn', 'pongal']]) { const look = dress({ season, time, wx: 'clear', festival }), h = new Heap(), p = village(h, look), g = paper(); whole(h, `${season} ${time}`); assert.ok(p.tips.length && flat(p).every(Number.isFinite)); layWheel(g, look, [0, 1, 2, 3, 4, 5]); posy(g, 1, 1, 0.5, look.rings, 7, 0.6); assert.ok(g.calls > 500); }
});

test('rangoli village: the company comes, lives, is drawn and answers, whatever the day', () => {
  for (const season of SEASONS) for (const time of PHASES) for (const wx of ['clear', 'rain', 'snow', 'dust']) for (const festival of [null, ...(season === 'cool' ? Object.keys(FESTIVALS) : [])]) {
    const look = dress({ season, time, wx, festival }), e = yard(look), name = `${season} ${time} ${wx} ${festival}`; e.people = cast(look, e.r); rehearse(e); assert.ok(e.people.length >= 8, `nobody about (${name})`); live(e, 0.05, 20); const h = new Heap(); for (const p of e.people) p.draw(h, e); for (const p of e.people) p.poke(e); live(e, 0.05, 4); for (const p of e.people) p.draw(h, e); whole(h, name);
  }
});

test('rangoli village: nobody walks over the rangoli, and nobody gets lost', () => {
  for (const [wx, time] of [['clear', 'day'], ['rain', 'day'], ['clear', 'night']]) { const e = yard(dress({ season: 'monsoon', time, wx })); e.people = cast(e.look, e.r); rehearse(e); for (let i = 0; i < 120; i++) { live(e, 0.05, 20); for (const p of e.people) { const q = hypot(p.x, p.z); assert.ok(q > KEEP - 0.1 && q < 12, `${p.job || p.kind} at ${q}`); } } }
  const e = yard(dress({ season: 'monsoon', time: 'day', wx: 'clear' })); e.people = cast(e.look, e.r); live(e, 0.05, 40); e.work = { r: 4.99, q: 0, on: false }; live(e, 0.05, 200); const hands = e.people.filter(p => p.job === 'layer'); assert.equal(hands.length, 4); assert.ok(hands.every(p => p.ready), 'the powder layers come when a ring is to be laid'); e.work.on = true; const x = hands[0].x; for (let i = 0; i < 100; i++) { e.work.q += 0.01; live(e, 0.05, 1); } assert.ok(Math.abs(hands[0].x - x) > 1, 'and go round with it');
});

test('rangoli village: something rare can come at any hour, and can be clicked', () => {
  for (const time of PHASES) for (const wx of WEATHERS) { const look = dress({ season: 'summer', time, wx }); assert.ok(Object.values(SIGHTS).some(s => s.when({ look }))); }
  for (const [id, D] of Object.entries(SIGHTS)) { const e = yard(dress({ season: 'summer', time: 'day', wx: 'clear' })), R = { id, t: 0, len: D.len, d: -1, seed: 4, x: 0, z: 0 }; e.rare = R; D.make?.(e, R); for (let q = 0; q < 1; q += 0.02) { const h = new Heap(); R.t = q * D.len; e.t += 0.4; if (q > 0.3 && q < 0.33) R.poke = 1; D.step(e, R, q, 0.05); D.draw(h, e, R, q); if (!['wheel', 'petals'].includes(id) && q > 0.1) whole(h, id); } assert.ok([R.x, R.z].every(Number.isFinite), id); D.leave?.(e); }
});

test('rangoli village: whatever is clicked has a sound', () => {
  const heard = [], a = Object.create(Ambience.prototype); Object.assign(a, { ctx: { currentTime: 0, state: 'running' }, on: true }); for (const m of ['tone', 'burst', 'chime', 'call', 'whoosh', 'plop', 'tinkle', 'pop', 'tap', 'flutter', 'ting', 'dhol', 'baa', 'rooster', 'voice', 'bell']) a[m] = () => heard.push(m);
  for (const n of ['moo', 'cluck', 'giggle', 'anklet', 'cowbells', 'bansuri', 'baa', 'yip', 'rooster', 'peacock', 'drum', 'shake', 'flutter', 'plop', 'pour', 'gust', 'chime', 'pop', 'ting', ...Object.values(SIGHTS).map(s => s.cue)]) { heard.length = 0; a.cue(n, 0.5); assert.ok(heard.length, `${n} is silent`); }
});
