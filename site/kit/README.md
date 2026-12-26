# Just Another Tab: website kit

Everything needed to build **justanothertab.com**, with no other repository or account. Start with [`BRIEF.md`](BRIEF.md); this file explains what's in the folder and how to run it.

## Try it in one minute

The scenes are plain ES modules, so they need a web server (any static server will do), not `file://`:

```sh
cd justanothertab-site-kit
python3 -m http.server 8000        # or: npx serve .
```

- `http://localhost:8000/demo.html`: every live scene, full window, with controls for the hour, light, weather, season, thunder and sound. Click the scene: koi come to food, a bear squeaks, a village handpump gushes.
- `http://localhost:8000/app/newtab.html`: the extension's real new tab, running as a web page (settings go to `localStorage`). URL parameters choose what it shows: `?theme=koi&time=dusk&wx=rain&season=monsoon&u=0.4`; add `&clear=1` for the picture only, `&still=1` for no motion.

## What's here

| Path | What it is |
| --- | --- |
| `BRIEF.md` | The design brief for the website. Read it first. |
| `scenes.js` | A small API over the extension's scenes (below). Import it from your site. |
| `demo.html` | A working example of `scenes.js`. |
| `app/` | The extension's new tab and all its code, unchanged (`newtab.html`, `src/`, `styles/`, `fonts/`, `icons/`). Treat it as a read-only dependency. |
| `assets/brand/` | The icon (`icon.svg`, PNGs) and a 300×300 logo. |
| `assets/posters/<scene>-<hour>.jpg` | Every scene at dawn, day, dusk and night, 1600×1000, picture only: for first paint, reduced motion, phones, galleries and Open Graph crops. Falling sand and the Ferrofluid clock write the time into the scene themselves, so their posters show no digits. |
| `assets/day/paper-00…31.jpg` | A day on the Paper lighthouse coast in 32 frames (dawn, day, dusk, night, eight each), 1440×900: for the scroll-scrubbed day. |
| `assets/screenshots/` | The store screenshots, 1280×800, with the real interface. |
| `assets/promo/` | Store promo tiles (440×280, 1400×560). |
| `assets/reference/` | Reference pictures: one scene in every hour and weather, a day's light, the seasons, the details card, an ultrawide screen. |
| `assets/copy/` | Source copy: the extension's README (every feature, how it works, credits), the store listing (description, captions, release notes) and the privacy policy. |
| `LICENSES.md` | What may be used how, and the credits the site must carry. |

## scenes.js

```js
import { SCENES, HOURS, WEATHERS, SEASONS, SEASON_NAMES, skyAt, mountScene, Ambience } from './scenes.js';
```

- **`SCENES`**: all 18 scenes, in the extension's order: `{ id, name, line, kind ('painted' | 'live'), live, clock, sounds, thumb, tone(time) }`. `clock` is the scene's clock face (`{ font, weight, track, size }`, fonts in `app/fonts/clock-*.woff2`, declared at the top of `app/styles/newtab.css`). `tone(time)` says whether text over the scene should be `'light'` or `'dark'` at that hour.
- **`skyAt({ now, lat, lon })`**: the sky for a moment and place: `{ time, u, season, calendar, moon, south, lat, lon, at, sunrise, sunset }`. `time` is `dawn`, `day`, `dusk` or `night`, worked out from the real sunrise and sunset; `u` is how far through that hour it is (0 to 1). Without `lat` and `lon` it guesses them from the time zone, as the extension does: no permission prompt, no network.
- **`mountScene(target, id, look, options)`**: runs a live scene filling `target`, an element you've given a size and a position (it adds a fresh canvas inside and removes it on `destroy()`). You may pass a canvas instead, but then use a new one for each scene: a canvas keeps the kind of drawing it was first given, and the Koi pond and the Ferrofluid clock draw with WebGL where others use 2D. `look` takes any of `time`, `u`, `wx` (one of `WEATHERS`), `season` (one of `SEASONS.temperate` or `SEASONS.indian`), `moon`, `lat`, `lon`, `at`; the rest comes from `skyAt()`. Options: `interactive` (whether it answers the pointer; mount only one interactive scene at a time), `onCue(name, x)` (the scene asks for a sound), `clockRect()` (where your page shows a clock, for Falling sand and the Ferrofluid clock, which draw the time themselves). It resolves to a controller (`set(look)`, `start()`, `stop()`, `still()`, `resize()`, `thunder()`, `setTime(text)`, `destroy()`, `background`), or to `null` for the three painted scenes and for a scene that can't run here (the Ferrofluid clock needs WebGL): show the poster then.
- **`Ambience`**: the extension's sound, synthesised with Web Audio (no audio files). `const a = new Ambience(); a.set(true, 0.6)` after a click; `a.update({ time, wx, season, heavy: false, sounds: scene.sounds })` to match a scene; `a.cue(name, x)` for the scenes' own sounds (wire it to `onCue`); `a.thunder()`.

Scenes listen for clicks on the whole window and ignore clicks on `button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details`. Put `data-calm` on your own overlays so clicking them doesn't, say, feed the koi.

## Rebuilding the kit

If you have the extension's source repository, `node site/tools/kit.mjs` rebuilds this folder and the zip from it (posters included; add `--no-posters` to keep the ones already rendered).
