# Themes

Every scene in Just Another Tab is a theme, and every theme is a plug-in: one folder here holds everything it needs. The rest of the extension never names a theme; it reads what it needs from the folder's `theme.js`.

- **Add a theme:** `npm run new-theme -- my-theme "My theme"` starts one from a working example (add `--painted` for a painted one). By hand: put its folder here, then import and list it in [`index.js`](index.js). Its thumbnail appears in the Scenes drawer, it can be chosen in Settings, and `npm test` checks it against the contract below.
- **Remove a theme:** delete its folder and its line in `index.js`. Anyone who had it chosen gets the default (the first theme in the list).
- **Thumbnails and still pictures:** `npm run thumb -- <id>` photographs a theme as its `preview` asks and writes `thumb.jpg` (and `still.jpg`) into its folder.

- **See it in everything:** `npm run look -- <id>` pictures it in every hour, weather and season on one sheet, and clicks about in it to find errors.
- **Share it:** [CONTRIBUTING.md](../../CONTRIBUTING.md).

## A folder

```
koi/
  theme.js        what the theme is (required)
  engine.js       a live theme's engine, or paint.js for a painted one
  thumb.jpg       the Scenes drawer picture (480×300 or so, 16:10)
  still.jpg       optional: what a live theme shows if its engine cannot start
  still-night.jpg optional: the same for the night, where the lettering turns light (`stillNight`, photographed as `stillNightPreview` asks)
  theme.test.js   optional: tests of its own, run by npm test
```

## theme.js

```js
export default {
  id: 'koi',                          // the folder's name
  name: 'Koi pond',                   // shown in the drawer, settings and the corner label
  line: 'Koi under lily pads; click the water to feed them',
  kind: 'live',                       // 'painted' or 'live': which group of the drawer it sits in
  tone: time => 'light',              // optional: light or dark text over it; by default light only at night
  sounds: { water: true, wild: true, voices: ['bubbles', 'bamboo'] },   // optional: what the ambient sound adds (below)
  soundsFor: ({ season }) => ({}),    // optional: sounds that change with the season, hour or weather, in place of `sounds`
  clock: { font: 'Clock Mincho', weight: 500, track: '0em', size: 0.92 },   // optional: the clock's face (below)
  paint: state => painting,           // see below
  engine: () => import('./engine.js').then(m => m.KoiPond),   // live themes only, loaded when chosen
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,         // optional
  preview: { query: 'time=day&wx=clear&season=summer' },       // how tools/scenes.mjs photographs it
};
```

`paint(state)` is called whenever the light, weather, season or window size changes, with `{ time, wx, season, moon, south, SW, lat, lon, at }`: `time` is `dawn`, `day`, `dusk` or `night`; `wx` is `clear`, `cloudy`, `fog`, `haze`, `dust`, `rain`, `snow` or `storm`; `season` is one of the temperate year's (`winter`, `plum`, `sakura`, `summer`, `autumn`) or India's (`cool`, `spring`, `hot`, `monsoon`, `postmonsoon`), and a theme must draw all ten (`temperateOf` in `../lib.js` maps India's onto the nearest temperate one, for a start); `moon` is `{ lit, waxing, … }`; `south` is true below the equator; `SW` is the painting's width in units of a 900-unit height; `lat` and `lon` are where the light is worked out for (the location set, or a guess from the time zone), and `at` the moment it was painted, in milliseconds (a scene that follows the clock, such as Night sky's stars, keeps its own from there).

`sounds` says what the ambient sound adds for this scene: `water` (lapping at a shore), `sea` (surf), `falls` (a waterfall), `hiss` (falling sand), `hum` (a magnet's hum), `indoor` (no wind), `city` (traffic far off, a horn now and then), `wild` (the outdoors: birds, an owl, crickets, cicadas, and in India's seasons the koel, peacocks and frogs), `leaves` (leaves rustling), `grass` (dry grass), `vinyl` (a record's surface, crackling), `drone` (a slow hum of the night), `muffled` (the outdoors heard through a window), and `voices`, any of `bell`, `gulls`, `foghorn`, `bees`, `drips`, `bubbles`, `bamboo`, `hawk`, `creak` (a boat), `musicbox`, `doves`, `lion`, `chimes`, `keys` (soft piano chords), `rooster`, `sheep`, `woodpecker`, `cowbell`, `peacock`, `radio` (next door's), `train` (far off, at night) and `tick` (a clock). Every scene should sound a little different from every other (`npm test` checks). Rain, wind and thunder come with the weather in every scene.

`clock` gives the big clock a face that suits the scene: `font` is one of the clock faces declared at the top of `styles/newtab.css` (`Clock Mincho`, `Clock Cormorant`, `Clock Fraunces`, `Clock Fredoka`, `Clock Baloo`, `Clock Doto`, `Clock Chakra Petch`, `Clock Amatic` or `Clock Jost`, each in the one weight it is declared with; the files in `fonts/` hold only the digits, the colon, am and pm), `weight`, `track` (letter spacing) and `size` (a factor on the usual size). Without it the clock is in the system's sans serif.

Whatever kind, the painting has a ground colour `bg` (shown first and around the edges) and may set:

- `room: 'light' | 'dark'` for the colour of menus and cards (by default dark at night),
- `floor: false` to turn off the soft fade behind the bottom row,
- `paper: { alpha, vignette }` for the paper grain and edge shading laid over the scene,
- `ownClock: true` if the theme draws the time itself (its engine then gets `setTime` and `setClockVisible`),
- `floorTone: 'light'` when the scene under the bottom row is darker than the rest (the bottom row then letters itself light).

### A painted theme

Its painting is drawn once as SVG layers and cached; only the sun and its glow, clouds, mist and a few named layers move. It returns `layers` (`base` at least, each `{ svg, bbox }`; a layer can also `draw(ctx)` something itself over its svg, in the picture's units, with `over`, more svg, on top: see Misty peaks), `defs`, optionally `sun` (`{ at, path(u), glow }`) and `skyMask`, and for the weather canvas `anchors` (where water, petals, birds and fireflies are) and a `palette` (rain, snow, ripple, petal colours). Layers are drawn in this order: `base`, `glint`, `sun`, `clouds`, `mist`, `near`, `near2`, `boat`, `rod`, `mist2`, `reeds`, `branch`. A layer with `loop: seconds` travels: its picture must repeat every bbox width (draw it with `seamless` from `../lib.js`), and it slides across one width in that time and starts again, rightward or with `dir: -1` leftward, where the wall clock says, so a new tab finds the clouds where the last left them. Layers named in `puppets` are moved by the canvas instead of CSS (see `angler`).

It may also ask the canvas for `magic`: `drop` (colours: a click drops ink or paint that soaks into the paper; `strength` sets how strong), `ripples` (rings follow the pointer over the water), `cranes` (now and then a flock is a pair of cranes), `glitter` (the moon or low sun glitters on the water), `spindrift` (`[[x, y, scale]]`: snow streams off those summits), `falls` (`[[x, top, bottom, width]]`: water slides down a waterfall and spray rises where it lands) and `angler` (`{ pivot, hands, tip, water, drift, period, bite, col, float }`: the `boat` layer drifts and rocks, the `rod` layer sways in the hands, a fish bites every `bite` seconds and the canvas draws the line to the float; with `line: false` it is a boatman's pole stirring the water instead). [`mountains/paint.js`](mountains/paint.js) is a good example; `../lib.js` has shared drawing helpers.

### A live theme

Its painting sets `live: true`, a `look` handed to its engine (usually `{ time, wx, season }`), and optionally `place` (options for the engine). The page's light wash, weather particles, birds and fireflies are off unless it asks for them, since the engine draws its own; lightning flashes stay, for the thunder.

The engine is a class:

| | |
| --- | --- |
| `new Engine(canvas, options)` | `options` holds `place`, plus `clockRect()` (where the page's clock digits sit) and `baseTop()` (where the bottom row of controls begins) |
| `static supported()` | whether it can run here; if construction throws, the theme's `still` is shown |
| `setLook(look)` | new light, weather or season, and `u` (how far through the phase, 0 to 1); draw now if not running |
| `resize()` | the window changed |
| `start()`, `stop()` | animate or not (motion on or off); engines also stop themselves in background tabs |
| `renderStill()` | one still frame, for reduced motion |
| `render()` | draw the frame as it is now; the page copies it before a hidden tab's engine is destroyed |
| `destroy()` | let go of listeners and the GPU; also called after half a minute in a hidden tab, and a new engine is made on return |
| `budget` | pixels the engine may draw; lower it (and `resize()`) when frames come late. The page remembers the lower figure for the next tab, and sets a small one on a slow computer |
| `gentle` | set by the page: when true, never draw more than about 30 frames a second, and do not take that for a slow computer |
| `rare`, `astir` | optional: something is under way that should not be cut short; gentle motion waits for it before the scene comes to rest (src/doze.js), by slowing `step(dt)` or `tick(dt)` and then calling `pause()`, `halt()` or `stop()` |
| `thunder()` | optional: a lightning flash just happened |
| `cue` | set by the page after construction: call `this.cue?.(name, x)` to play a sound (`plop`, `drip`, `gust`, `mist`, `wash`, `pour`, `squeak`, `tinkle`, `blip`, `pop`, `baa`, `hoot`, `howl`, `yip`, `flutter`, `meow`, `roar`, `trumpet`, `drum`, `rooster`, `peacock`, `escape`, `ratchet`, `gear`, `whirr`, `steam`, `chime`, `cuckoo`, `beep`, `toot` or `paint`, or an animal in `BEASTS` in `../sound.js`), `x` from 0 at the left to 1 at the right |
| `ownsClock`, `setTime(text)`, `setClockVisible(on)` | optional, with `ownClock`: draw the time where the page's clock is |

Engines listen to the pointer themselves; clicks on buttons, links, fields and panels are not theirs (check `e.target.closest('button, a, input, form, .panel, .drawer, .details')`).
