import test from 'node:test';
import assert from 'node:assert/strict';
import { seasonFor, seasonalDate, moonPhase } from '../src/season.js';
import { lightFrom, lightAt } from '../src/light.js';
import { guessLocation } from '../src/sun.js';
import { phaseAt } from '../src/phase.js';
import { sunNear } from '../src/sun.js';

process.env.TZ = 'UTC';

test('the branch follows the year, and turns over in the south', () => {
  const on = (m, d) => seasonFor(new Date(2026, m - 1, d));
  assert.equal(on(1, 10), 'winter'); assert.equal(on(2, 14), 'plum'); assert.equal(on(4, 2), 'sakura');
  assert.equal(on(7, 20), 'summer'); assert.equal(on(10, 18), 'autumn'); assert.equal(on(12, 20), 'winter');
  assert.equal(on(3, 20), 'plum'); assert.equal(on(3, 21), 'sakura');
  const oct = new Date(2026, 9, 18);
  assert.equal(seasonFor(seasonalDate(oct, -33.9)), 'sakura');   // Sydney in October: spring
  assert.equal(seasonFor(seasonalDate(oct, 51.5)), 'autumn');
});

test('the moon phase matches known new and full moons', () => {
  const at = iso => moonPhase(new Date(iso));
  assert.ok(at('2026-08-12T17:37Z').lit < 0.02, 'new moon of the August 2026 eclipse');
  assert.ok(at('2026-02-17T12:01Z').lit < 0.02, 'new moon of the February 2026 eclipse');
  assert.ok(at('2026-03-03T11:38Z').lit > 0.98, 'full moon of the March 2026 eclipse');
  assert.ok(at('2026-08-28T04:18Z').lit > 0.98, 'full moon of the August 2026 eclipse');
  const tonight = at('2026-10-18T21:00Z');
  assert.equal(tonight.waxing, true);
  assert.ok(tonight.lit > 0.4 && tonight.lit < 0.75, 'about a first quarter on 18 October 2026: ' + tonight.lit);
  assert.match(tonight.name, /First quarter|Waxing/);
  assert.equal(at('2026-10-26T04:12Z').name, 'Full moon');
});

test('light: golden hour before sunset, blue hour around the night', () => {
  assert.equal(lightFrom('day', 0.5, 600).golden, 0);
  assert.equal(lightFrom('day', 1, 600).golden, 1);
  assert.ok(lightFrom('day', 0, 600).golden > 0.6, 'a softer gold just after sunrise');
  assert.equal(lightFrom('dusk', 0.5, 90).blue, 0);       // at sunset itself
  assert.equal(lightFrom('dusk', 1, 90).blue, 1);         // 45 minutes after
  assert.equal(lightFrom('night', 0, 600).blue, 1);
  assert.equal(lightFrom('night', 0.5, 600).blue, 0);
  assert.equal(lightFrom('dawn', 0, 90).blue, 1);
});

test('light: progress runs through each phase, including across midnight', () => {
  const lat = 35.01, lon = 135.77, day = new Date(Date.UTC(2026, 9, 18, 3, 0));   // noon in Kyoto
  const sun = sunNear(day, lat, lon);
  const noon = lightAt(day, phaseAt(day, sun), lat, lon);
  assert.ok(noon.u > 0.4 && noon.u < 0.6, 'noon is near the middle of the day: ' + noon.u);
  const atRise = new Date(sun.sunrise.getTime());
  const dawn = lightAt(atRise, phaseAt(atRise, sun), lat, lon);
  assert.ok(Math.abs(dawn.u - 0.5) < 0.02, 'sunrise is halfway through dawn');
  const late = new Date(sun.sunset.getTime() + 4 * 3600000), early = new Date(sun.sunrise.getTime() - 3 * 3600000);
  const a = lightAt(late, 'night', lat, lon).u, b = lightAt(early, 'night', lat, lon).u;
  assert.ok(a > 0.1 && a < 0.6 && b > 0.5 && b < 0.95, 'night progress: ' + a + ', ' + b);
});

test('a guessed location lands in the right hemisphere', () => {
  assert.ok(guessLocation(new Date(), 'Australia/Sydney').lat < 0);
  assert.ok(guessLocation(new Date(), 'America/Sao_Paulo').lat < 0);
  assert.ok(guessLocation(new Date(), 'Europe/London').lat > 0);
  assert.ok(guessLocation(new Date(), 'Asia/Kolkata').lat > 0);
});
