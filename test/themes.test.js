// Every installed theme keeps the contract the core relies on (see src/themes/README.md). A theme dropped into
// src/themes and listed in index.js is checked here without any change to this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, DEFAULT_THEME, themeOf, toneFor } from '../src/themes/index.js';
import { PHASES, WEATHERS } from '../src/phase.js';
import { SEASONS } from '../src/season.js';

// every hour, every weather, and both calendars' seasons
const TIMES = PHASES;
const MOON = { age: 14.8, lit: 1, waxing: true, name: 'Full moon', bucket: 15 };
// engines may cut their shapes as they load; Node has no canvas, so these stand in for the browser's
globalThis.Path2D ??= class { constructor() { return new Proxy(this, { get: () => () => {} }); } };
globalThis.DOMMatrix ??= class {};
const exists = url => fs.existsSync(fileURLToPath(url));

test('the registry: unique ids, a default, and an unknown id falls back to it', () => {
  const ids = THEMES.map(t => t.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(DEFAULT_THEME, ids[0]);
  assert.equal(themeOf('no-such-theme').id, DEFAULT_THEME, 'a removed theme in someone\'s settings shows the default');
});

for (const t of THEMES) {
  test(`theme ${t.id}: describes itself, ships its thumbnail, and paints every hour, weather and season`, async () => {
    assert.match(t.id, /^[a-z][a-z0-9-]*$/);
    assert.equal(path.basename(path.dirname(fileURLToPath(t.thumb))), t.id, 'it lives in a folder named after its id');
    assert.ok(t.name && t.line, 'a name and a line for the Scenes drawer');
    assert.ok(t.kind === 'painted' || t.kind === 'live');
    assert.ok(exists(t.thumb), 'its thumbnail is in its folder');
    assert.ok(t.preview?.query, 'how tools/scenes.mjs should photograph it');
    for (const time of TIMES) assert.ok(['light', 'dark'].includes(toneFor(t.id, time)));
    for (const time of TIMES) for (const wx of WEATHERS) for (const season of SEASONS) {
      const p = t.paint({ time, wx, season, SW: 1440, moon: MOON, south: false });
      assert.match(p.bg, /^#[0-9a-f]{6}$/, `a ground colour (${time}, ${wx}, ${season})`);
      if (t.kind === 'painted') assert.ok(p.layers?.base?.svg && p.palette && p.anchors, 'a base layer, a palette and anchors for the weather');
      else assert.equal(p.live, true);
    }
    if (t.kind === 'live') {
      assert.equal(typeof t.engine, 'function');
      const Engine = await t.engine();
      for (const m of ['setLook', 'resize', 'start', 'stop', 'renderStill', 'destroy']) assert.equal(typeof Engine.prototype[m], 'function', `the engine can ${m}`);
      assert.equal(typeof Engine.supported, 'function');
      if (t.still) assert.ok(exists(t.still), 'its still picture is in its folder');
      if (t.stillNight) assert.ok(exists(t.stillNight), 'and the one for the night');
    }
  });
}
