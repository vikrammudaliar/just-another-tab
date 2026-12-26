// Night sky: a live theme. The real sky over where you are, now, above a mountain lake that mirrors it: the stars and
// their constellations, the Milky Way, the moon and the planets where they are, meteors in the nights of the great
// showers; and by day the sun, clouds, and the stars that are there all the same, wherever the pointer goes. engine.js
// runs it on WebGL 2, from astro.js (where everything is), light.js, land.js, lens.js, camp.js, lore.js and sights.js.
// The colours here show first.

const BG = { dawn: '#2c3568', day: '#93c4f0', dusk: '#2b2a62', night: '#0a1230' };

export default {
  id: 'sky',
  name: 'Night sky',
  line: 'The real sky over you, now, mirrored in a mountain lake; click a star to turn the telescope to it, or hold the sky',
  kind: 'live',
  tone: time => (time === 'day' ? 'dark' : 'light'),
  sounds: { wild: true, drone: true },   // a lakeside: birds by day, crickets and an owl, and a slow hum of the night
  clock: { font: 'Clock Jost', weight: 200, track: '.01em', size: 1.02 },
  paint: ({ time, wx, season, moon, south, lat, lon, at }) => ({
    live: true,
    look: { time, wx, season, moon, south, lat, lon, at },
    bg: BG[time] || BG.night,
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.NightSky),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,
  preview: { query: 'time=night&wx=clear&season=summer&u=0.5&at=2026-07-15T23:00' },
  stillPreview: { query: 'time=night&wx=clear&season=summer&u=0.5&at=2026-07-15T23:00' },
};
