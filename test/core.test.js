import test from 'node:test';
import assert from 'node:assert/strict';
import { sunTimes, guessLocation } from '../src/sun.js';
import { phaseAt, nextChange, interpretWeather } from '../src/phase.js';
import { KOU, kouFor } from '../src/kou.js';

process.env.TZ = 'UTC';
const hm = d => d.getUTCHours() * 60 + d.getUTCMinutes();
const near = (actual, expected, tol, what) => assert.ok(Math.abs(actual - expected) <= tol, `${what}: ${actual} vs ${expected}`);

test('sunrise and sunset match published times within a few minutes', () => {
  // London, 21 June 2026: 04:43 / 21:21 BST = 03:43 / 20:21 UTC
  let s = sunTimes(new Date(Date.UTC(2026, 5, 21, 12)), 51.5074, -0.1278);
  near(hm(s.sunrise), 3 * 60 + 43, 4, 'London sunrise'); near(hm(s.sunset), 20 * 60 + 21, 4, 'London sunset');
  // New York, 1 January 2026: 07:20 / 16:39 EST = 12:20 / 21:39 UTC
  s = sunTimes(new Date(Date.UTC(2026, 0, 1, 17)), 40.7128, -74.006);
  near(hm(s.sunrise), 12 * 60 + 20, 4, 'NYC sunrise'); near(hm(s.sunset), 21 * 60 + 39, 4, 'NYC sunset');
  // Sydney, 21 December 2026: about 05:41 / 20:05 AEDT = 18:41 (previous day) / 09:05 UTC
  s = sunTimes(new Date(Date.UTC(2026, 11, 21, 2)), -33.8688, 151.2093);
  near(hm(s.sunrise), 18 * 60 + 41, 6, 'Sydney sunrise'); near(hm(s.sunset), 9 * 60 + 5, 6, 'Sydney sunset');
});

test('polar day and night are reported, not invented', () => {
  assert.equal(sunTimes(new Date(Date.UTC(2026, 5, 21, 12)), 78.2, 15.6).polar, 'day');     // Svalbard, midsummer
  assert.equal(sunTimes(new Date(Date.UTC(2026, 11, 21, 12)), 78.2, 15.6).polar, 'night');  // Svalbard, midwinter
});

test('phases follow the sun', () => {
  const sun = { sunrise: new Date(Date.UTC(2026, 9, 18, 6, 0)), sunset: new Date(Date.UTC(2026, 9, 18, 17, 30)), polar: null };
  const at = (h, m) => phaseAt(new Date(Date.UTC(2026, 9, 18, h, m)), sun);
  assert.equal(at(4, 0), 'night'); assert.equal(at(5, 20), 'dawn'); assert.equal(at(6, 40), 'dawn');
  assert.equal(at(12, 0), 'day'); assert.equal(at(17, 0), 'dusk'); assert.equal(at(18, 10), 'dusk'); assert.equal(at(22, 0), 'night');
  assert.equal(nextChange(new Date(Date.UTC(2026, 9, 18, 12, 0)), sun).getTime(), Date.UTC(2026, 9, 18, 16, 45));
  assert.equal(phaseAt(new Date(), { polar: 'night' }), 'night');
});

test('WMO codes map onto the six paintings', () => {
  assert.deepEqual([0, 2, 45, 61, 73, 95].map(c => interpretWeather(c).wx), ['clear', 'cloudy', 'fog', 'rain', 'snow', 'storm']);
  assert.equal(interpretWeather(0, true).label, 'Clear night');
  assert.equal(interpretWeather(65).heavy, true);
  assert.equal(interpretWeather(1234).wx, 'cloudy');
});

test('72 micro-seasons, in order, covering the whole year', () => {
  assert.equal(KOU.length, 72);
  assert.equal(new Set(KOU.map(k => k.kanji)).size, 72);
  const on = (m, d) => kouFor(new Date(2026, m - 1, d));
  assert.equal(on(10, 18).kanji, '蟋蟀在戸');
  assert.equal(on(10, 17).kanji, '菊花開');
  assert.equal(on(1, 2).kanji, '雪下出麦');   // the year turns inside a kō
  assert.equal(on(2, 3).kanji, '鶏始乳');
  assert.equal(on(2, 4).kanji, '東風解凍');
  assert.equal(on(12, 31).kanji, '雪下出麦');
});

test('the guessed location stays put when the clocks go forward', () => {
  const was = process.env.TZ;
  try {
    for (const [zone, lon] of [['America/New_York', -75], ['Europe/London', 0], ['Australia/Sydney', 150], ['Asia/Kolkata', 82.5]]) {
      process.env.TZ = zone;
      for (const month of [0, 3, 6, 9]) assert.equal(guessLocation(new Date(2027, month, 15), zone).lon + 0, lon, `${zone}, month ${month + 1}`);
    }
  } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
});

test('a guessed location comes from the time zone', () => {
  const g = guessLocation(new Date());
  assert.equal(g.guessed, true); assert.ok(g.lon >= -180 && g.lon <= 180);
});

test('a city is found by name in the list inside the extension', async () => {
  const { findPlaces } = await import('../src/nearby.js');
  assert.deepEqual((await findPlaces('mumbai')).map(p => [p.name, p.detail])[0], ['Mumbai', 'India']);
  assert.equal((await findPlaces('sao pau'))[0].name, 'São Paulo');
  assert.equal((await findPlaces("xi'an"))[0].detail, 'China');
  assert.equal((await findPlaces('london, can'))[0].detail, 'Canada');
  assert.deepEqual(await findPlaces('x'), []);
  assert.ok((await findPlaces('san')).length <= 6);
});

test('nothing typed in the city search leaves the browser before it may', async () => {
  // consent.js reads the browser's permissions once, so each answer needs its own copy of the modules
  const url = new URL('../src/weather.js', import.meta.url).href;
  const run = allowed => new Promise((resolve, reject) => {
    const code = `let sent = 0; globalThis.fetch = async () => { sent++; return { ok: true, json: async () => ({ results: [] }) }; };
      globalThis.browser = { permissions: { getAll: async () => ({ data_collection: ${JSON.stringify(allowed)} }) } };
      const { searchPlaces } = await import(${JSON.stringify(url)}); const r = await searchPlaces('Mumbai'); console.log(JSON.stringify([sent, r.length > 0]));`;
    import('node:child_process').then(({ execFile }) => execFile(process.execPath, ['--input-type=module', '-e', code], (e, out) => (e ? reject(e) : resolve(JSON.parse(out)))));
  });
  assert.deepEqual(await run([]), [0, true]);
  assert.deepEqual(await run(['locationInfo']), [1, false]);
});
