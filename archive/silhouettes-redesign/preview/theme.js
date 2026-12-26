// Silhouettes: a live theme. Animals in silhouette under a big sun (or a cratered moon), in a land and a family of colours
// that change with the season: a savanna in summer, a jungle in the monsoon, a forest in autumn, snowy peaks in winter, a
// valley in blossom in spring. Groups rest on the crest, herds file past, who come and go. engine.js draws it on a plain
// 2D canvas from palettes.js (the colours), land.js (the lands) and animals.js (the animals).

import { LAND_OF, paletteOf } from './palettes.js';

// the land only: wind, water, leaves and grass. The animals are heard when they are clicked (engine.js), not before.
const SOUNDS = {
  savanna: { grass: true },
  jungle: { leaves: true, water: true, voices: ['drips'] },
  forest: { leaves: true, water: true },
  alpine: { water: true },
  blossom: { leaves: true, water: true },
};

export default {
  id: 'silhouette',
  name: 'Silhouettes',
  line: 'Animals in silhouette under a big sun, in a land that changes with the season; click one and it answers',
  kind: 'live',
  tone: time => (time === 'night' || time === 'dusk' ? 'light' : 'dark'),
  sounds: SOUNDS.savanna,
  soundsFor: ({ season }) => SOUNDS[LAND_OF[season]] || SOUNDS.savanna,
  clock: { font: 'Clock Jost', weight: 300, track: '0em' },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: paletteOf(season, time).sky[1],
    floor: false,
    floorTone: 'light',   // the bottom row stands on the dark ground
  }),
  engine: () => import('./engine.js').then(m => m.Silhouettes),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=dusk&wx=clear&season=autumn&u=0.4' },
};
