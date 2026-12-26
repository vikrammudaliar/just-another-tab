import test from 'node:test';
import assert from 'node:assert/strict';
import { Ambience, BEASTS } from '../src/sound.js';
import { TALL } from '../src/themes/silhouette/animals.js';
import { KINDS } from '../src/themes/plush/animals.js';
import { THEMES } from '../src/themes/index.js';

// an Ambience with a stand-in for Web Audio: each bed's level is a number update() sets
function ambience() {
  const a = Object.create(Ambience.prototype), levels = {};
  const bus = new Proxy({}, { get: (_, k) => ({ gain: { setTargetAtTime: v => { levels[k] = v; } } }) });
  Object.assign(a, { ctx: { currentTime: 0 }, bus, rates: {}, nextAt: {} });
  return { a, levels };
}
const hear = (theme, st) => {
  const { a, levels } = ambience();
  a.update({ wx: 'clear', heavy: false, time: 'day', season: 'summer', theme, sounds: THEMES.find(t => t.id === theme).sounds || {}, ...st });
  return { levels, rates: a.rates, ticking: !!a.ticking, crackling: !!a.crackling, muffled: !!a.muffled };
};
// what a scene sounds like, by day and by night: the beds playing, the voices that come, the clock and the record
const signature = theme => ['day', 'night'].map(time => {
  const h = hear(theme, { time });
  return [...Object.keys(h.levels).filter(k => h.levels[k] > 0).sort(), '|', ...Object.keys(h.rates).sort(), h.ticking ? 'tick' : '', h.crackling ? 'crackle' : '', h.muffled ? 'muffled' : ''].join(' ');
}).join(' / ');

test('sound: each scene has its own', () => {
  const coast = hear('paper', {});
  assert.ok(coast.levels.surf > 0 && coast.rates.gulls > 0, 'surf and gulls on the paper coast');
  assert.ok(hear('paper', { wx: 'fog' }).rates.foghorn > 0, 'the foghorn sounds in fog');
  const pond = hear('koi', {});
  assert.ok(pond.levels.water > 0 && pond.rates.bubbles > 0 && pond.rates.bamboo > 0, 'the brook and the bamboo knocker by the koi');
  const magnet = hear('ferroclock', {});
  assert.ok(magnet.levels.hum > 0, 'the magnet hums');
  assert.equal(magnet.levels.wind, 0, 'no wind inside the chamber');
  assert.ok(!magnet.rates.birds && !magnet.levels.crickets, 'no birds or crickets in the chamber');
  assert.ok(hear('sand', {}).levels.hiss > 0, 'the sand hisses');
  const model = hear('tinycity', {});
  assert.ok(model.levels.traffic > 0 && model.levels.water > 0, 'traffic and water in the tiny city');
  assert.ok(hear('ink', { time: 'dusk' }).rates.bell > 0, 'a temple bell over the ink lake at dusk');
  const city = hear('dotcity', {});
  assert.ok(city.levels.traffic > 0 && city.rates.horn > 0, 'traffic and a horn now and then in the dot city');
  assert.ok(!city.rates.birds, 'no songbirds over the city');
});

test('sound: no two scenes sound alike', () => {
  const seen = new Map();
  for (const t of THEMES) {
    const sig = signature(t.id);
    assert.ok(!seen.has(sig), `${t.id} sounds just like ${seen.get(sig)}`);
    seen.set(sig, t.id);
  }
});

test('sound: the new scenes\' own', () => {
  assert.ok(hear('wash', {}).levels.falls > 0, 'the waterfall by the watercolour lake');
  const forest = hear('lowpoly', {});
  assert.ok(forest.levels.leaves > 0 && forest.rates.woodpecker > 0, 'leaves and a woodpecker in the forest');
  assert.ok(hear('silhouette', {}).levels.grass > 0, 'dry grass on the savanna');
  for (const season of ['summer', 'monsoon', 'autumn', 'winter', 'spring']) for (const time of ['dawn', 'day', 'dusk', 'night']) {
    const sounds = THEMES.find(t => t.id === 'silhouette').soundsFor({ season }), h = hear('silhouette', { season, time, sounds });
    assert.deepEqual(Object.keys(h.rates).filter(k => k !== 'drips'), [], `no animal calls unless clicked (${season}, ${time})`);
    assert.ok(!h.levels.crickets && !h.levels.cicadas, 'nor crickets or cicadas');
  }
  const room = hear('cozy', { time: 'night' });
  assert.ok(room.levels.vinyl > 0 && room.ticking && room.crackling && room.rates.keys > 0 && room.levels.wind === 0, 'a record, a clock and soft keys in the cozy room, no wind');
  const village = hear('rangoli', { time: 'night', season: 'summer' });
  assert.ok(village.rates.radio > 0 && village.rates.train > 0 && village.levels.crickets > 0, 'a radio next door, a far train and crickets at night in the 90s village');
  assert.ok(hear('rangoli', {}).levels.leaves > 0 && !hear('rangoli', {}).rates.train && !hear('rangoli', { time: 'dawn' }).rates.rooster, 'leaves by day, and no animal calls unless clicked');
  assert.ok(hear('sky', { time: 'night' }).levels.drone > 0 && !hear('sky', {}).levels.drone, 'the night sky hums at night only');
  assert.ok(hear('shadow', {}).muffled && hear('shadow', {}).ticking, 'birds through the window and a clock by the shadow wall');
});

test('sound: the season and the hour are heard, India\'s too', () => {
  assert.ok(hear('mountains', { time: 'dawn' }).rates.birds > hear('mountains', { time: 'day' }).rates.birds, 'a dawn chorus');
  assert.ok(hear('mountains', { time: 'night' }).rates.owl > 0, 'an owl at night');
  assert.ok(hear('wash', { season: 'spring' }).rates.koel > 0, 'the koel in spring');
  const monsoon = hear('wash', { season: 'monsoon', time: 'night' });
  assert.ok(monsoon.rates.frogs > 0 && monsoon.levels.crickets > 0, 'frogs and crickets on a monsoon night');
  assert.ok(hear('wash', { season: 'monsoon' }).rates.peacock > 0, 'peacocks in the monsoon');
  assert.ok(hear('wash', { season: 'hot' }).levels.cicadas > 0, 'cicadas in the heat');
  assert.ok(!hear('wash', { season: 'summer', wx: 'rain' }).rates.birds, 'birds keep quiet in the rain');
  assert.ok(hear('wash', { wx: 'dust' }).levels.wind > hear('wash', {}).levels.wind, 'a dust storm blows harder');
});

test('sound: every animal in Silhouettes has a voice', () => {
  const alias = { craneFeed: 'crane', asianElephant: 'elephant' };   // as in engine.js
  for (const kind of Object.keys(TALL)) assert.equal(typeof BEASTS[alias[kind] || kind], 'function', `${kind} is silent`);
});

test('every knitted animal has a voice', () => {
  const cues = new Set(['baa', 'rooster', 'plop']);   // the ones that are not beasts of their own
  for (const [kind, { voice }] of Object.entries(KINDS)) assert.ok(cues.has(voice) || typeof BEASTS[voice] === 'function', `${kind} is silent`);
});
