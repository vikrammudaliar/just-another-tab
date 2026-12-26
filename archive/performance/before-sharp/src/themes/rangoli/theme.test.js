import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dress, P, YEAR } from './seasons.js';
import { AIR, HOUR, lightOf } from './light.js';
import { apart, cast, reaches } from './life.js';
import { cutOut, EACH, Heap, hypot, rngOf, SHAPES } from './shapes.js';
import { village } from './village.js';
import { SIGHTS } from './sights.js';
import theme from './theme.js';
import { Ambience } from '../../sound.js';
import { PHASES, WEATHERS } from '../../phase.js';
import { SEASONS } from '../../season.js';

const flat = o => (typeof o === 'number' ? [o] : typeof o === 'object' && o ? Object.values(o).flatMap(flat) : []);
const whole = (h, what) => { let n = 0; for (const [shape, { n: k, d }] of h.of) { assert.ok(SHAPES[shape], `${what}: no shape ${shape}`); n += k; for (let i = 0; i < k * EACH; i++) if (!Number.isFinite(d[i])) assert.fail(`${what}: a broken ${shape}`); } assert.ok(n > 0, `${what} is empty`); return n; };
/** The engine as the company sees it, with every sound asked for written down. */
const lane = look => { const heard = [], e = { look, heard, r: rngOf(7), t: 3, w: 1440, h: 900, hurry: 1, power: 1, static: 0, fuse: 1, meteor: null, people: [], pan: () => 0.5, scare() {}, cue: n => heard.push(n), cut(off) { e.fuse = off ? 0 : 1; }, lamp(...a) { assert.ok(flat(a).every(Number.isFinite), `a lamp at ${a}`); } }; for (const k of ['puff', 'drops', 'splash', 'dust', 'ember', 'petal', 'flock']) e[k] = (...a) => assert.ok(a.slice(0, 3).every(v => typeof v !== 'number' || Number.isFinite(v)), `${k} at ${a}`); e.people = cast(e, rngOf(5)); return e; };
const live = (e, dt, n) => { for (let i = 0; i < n; i++) { e.t += dt; for (const p of e.people) p.tick(e, dt); apart(e, dt); e.begun = true; } };
const cues = new Set(['ting', ...Object.values(SIGHTS).map(s => s.cue).filter(Boolean)]);

test('90s village: every season, hour and weather has its light and colours', () => {
  assert.deepEqual(Object.keys(YEAR).sort(), [...SEASONS].sort()); assert.deepEqual(Object.keys(HOUR).sort(), [...PHASES].sort()); assert.deepEqual(Object.keys(AIR).sort(), [...WEATHERS].sort());
  for (const time of PHASES) for (const wx of WEATHERS) for (const u of [0, 0.5, 1]) { const l = lightOf({ time, wx, u, moon: { lit: 0.5 } }); assert.ok(flat(l).every(Number.isFinite)); assert.ok(l.dir[1] > 0.15, 'the light comes from above'); }
  for (const c of Object.values(P)) assert.match(c, /^#[0-9a-f]{6}$/);
});

test('90s village: every shape is whole, and faces outward', () => {
  for (const k of Object.keys(SHAPES)) { const { v, i } = cutOut(k); assert.ok(i.length && v.every(Number.isFinite), k); assert.ok(Math.max(...i) < v.length / 8 && v.length / 8 < 65536, k); for (let j = 3; j < v.length; j += 8) assert.ok(Math.abs(hypot(v[j], v[j + 1], v[j + 2]) - 1) < 1e-3, `${k} has a corner that faces nowhere`); }
  for (const k of ['ball', 'head', 'skirt', 'pot', 'limb', 'tub', 'quilt']) { const { v } = cutOut(k); let s = 0; for (let j = 0; j < v.length; j += 8) s += v[j] * v[j + 3] + v[j + 2] * v[j + 5]; assert.ok(s > 0, `${k} is inside out`); }
});

test('90s village: the houses, trees and fields stand whole in every season', () => {
  for (const season of SEASONS) for (const time of ['day', 'night']) { const h = new Heap(), p = village(h, dress({ season, time, wx: 'clear' })); whole(h, `${season} ${time}`); assert.ok(p.tips.length && p.mango.length && (time === 'day' || p.lamps.length > 6) && flat(p).every(Number.isFinite)); }
});

test('90s village: the company comes, lives, is drawn and answers, whatever the day', () => {
  for (const season of SEASONS) for (const time of PHASES) for (const wx of ['clear', 'rain', 'snow', 'dust']) {
    const name = `${season} ${time} ${wx}`, e = lane(dress({ season, time, wx })), draw = () => { const h = new Heap(); for (const p of e.people) p.draw(h, e); whole(h, name); };
    assert.ok(e.people.length >= 8, `nobody about (${name})`); live(e, 0.05, 160); assert.ok(!e.heard.length, `${name}: ${e.heard} with nobody clicking`); draw();
    for (const p of e.people) if (p.poke) { e.heard.length = 0; p.poke(e); live(e, 0.05, 1); assert.ok(e.heard.length, `${name}: ${p.kind || p.d?.kind || 'a thing'} says nothing`); e.heard.forEach(c => cues.add(c)); } live(e, 0.05, 30); draw();
  }
});

test('90s village: nobody walks through a wall or gets lost', () => {
  for (const [wx, time] of [['clear', 'dawn'], ['clear', 'day'], ['clear', 'dusk'], ['clear', 'night'], ['rain', 'day'], ['dust', 'day']]) {
    const e = lane(dress({ season: 'monsoon', time, wx })); for (let i = 0; i < 200; i++) { live(e, 0.05, 20); for (const p of e.people) if ((p.d || p.kind) && !p.y && !p.still) { const at = `${time} ${wx}: ${p.job || p.kind || 'cart'} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`; assert.ok(Math.abs(p.x) < 24 && p.z > -44 && p.z < 20, at); assert.ok(!(p.x > -12 && p.x < -5.4 && p.z > -4.2 && p.z < -0.7), `${at}, in the house`); assert.ok(!(p.x > 5.4 && p.x < 12.5 && p.z > -5.5 && p.z < -1.6), `${at}, in the house`); } }
  }
});

test('90s village: nobody walks through anybody, nor through a bicycle, a cow or a cart', () => {
  for (const [season, time, wx] of [['summer', 'dawn', 'clear'], ['summer', 'day', 'clear'], ['summer', 'dusk', 'clear'], ['summer', 'night', 'clear'], ['cool', 'dusk', 'clear'], ['monsoon', 'day', 'rain'], ['winter', 'day', 'snow']]) {
    const e = lane(dress({ season, time, wx })); live(e, 0.05, 40); let met = 0, n = 0; for (let i = 0; i < 400; i++) { live(e, 0.05, 4); const M = e.people.map(p => [p, reaches(p)]).filter(([p, q]) => q.length && p.z > -13 && p.z < 11); for (let a = 0; a < M.length; a++) for (let b = a + 1; b < M.length; b++) { n++; if (M[a][1].some(([x, z, r]) => M[b][1].some(([X, Z, R]) => hypot(x - X, z - Z) < (r + R) * 0.6))) met++; } }
    assert.ok(met < n * 0.002, `${season} ${time} ${wx}: in each other ${met} of ${n} times`);
  }
});

test('90s village: something rare can come at any hour, and is drawn whole', () => {
  for (const time of PHASES) for (const wx of WEATHERS) { const e = { look: dress({ season: 'summer', time, wx }) }; if (!['fog', 'dust'].includes(wx)) assert.ok(Object.values(SIGHTS).some(s => s.when(e)), `${time} ${wx}`); }
  for (const [id, D] of Object.entries(SIGHTS)) { const e = lane(dress({ season: 'summer', time: ['plane', 'kites'].includes(id) ? 'day' : 'night', wx: 'clear' })), R = { id, t: 0, len: D.len, d: -1, seed: 4, x: 0, y: 0, z: 0 }; assert.ok(D.when(e), id); D.make?.(e, R); for (let q = 0; q < 1; q += 0.02) { const h = new Heap(); R.t = q * D.len; e.t += 0.4; if (q > 0.3 && q < 0.33) R.poke = 1; D.step(e, R, q, 0.05); D.draw(h, e, R, q); if (h.of.size && [...h.of.values()].some(o => o.n)) whole(h, id); } assert.ok([R.x, R.y, R.z].every(Number.isFinite), id); D.leave?.(e); assert.equal(e.fuse, 1, 'the power comes back'); }
});

test('90s village: whatever is clicked has a sound', () => {
  const src = readFileSync(new URL('./engine.js', import.meta.url), 'utf8'); for (const m of src.matchAll(/cue\?\.\(([^;]*?), (?:pan|this|0)/g)) for (const n of m[1].matchAll(/'([a-z]+)'/g)) cues.add(n[1]);
  const heard = [], a = Object.create(Ambience.prototype); Object.assign(a, { ctx: { currentTime: 0, state: 'running' }, on: true }); for (const m of ['tone', 'burst', 'chime', 'call', 'whoosh', 'plop', 'tinkle', 'pop', 'tap', 'flutter', 'ting', 'dhol', 'baa', 'rooster', 'yip', 'squeak', 'voice', 'bell']) a[m] = () => heard.push(m);
  assert.ok(cues.size > 25, [...cues].join()); for (const n of cues) { heard.length = 0; a.cue(n, 0.5); assert.ok(heard.length, `${n} is silent`); }
});

test('90s village: nothing of any religion in it, as asked', () => {
  for (const f of readdirSync(new URL('.', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'theme.test.js')) assert.doesNotMatch(readFileSync(new URL(f, import.meta.url), 'utf8'), /temple|tulsi|diya\b|puja|pooja|bindi|tilak|festival|diwali|holi\b|shrine|idol|mandir|mosque|church/i, f);
  assert.equal(theme.name, '90s village');
});

test('90s village: a broken pixel cannot reach the glow', () => {
  const src = readFileSync(new URL('./kiln.js', import.meta.url), 'utf8'), glow = src.slice(src.indexOf('const DOWN_F'), src.indexOf('const UP_F'));
  assert.match(glow, /vec3 S\(vec2 p\)\{ return whole\(/); assert.equal(glow.split('texture(uTex').length, 2, 'the glow reads the picture only through whole()');
  assert.doesNotMatch(src, /[^a-z]pow\((?:1\. -|\()/, 'a power of what may be less than nothing: use pw()');
});
