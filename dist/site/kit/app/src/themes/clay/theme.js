// Ocean of light (once Clay village, and still 'clay' in people's settings): a live theme. A sea at the blue hour painted
// in the air with light, as in a long exposure: whales and their company made of glowing strokes, silk mountains, a ring
// of white light round the clock and a paper boat with a lamp in it. engine.js runs it on WebGL 2 from light.js (the
// camera), creatures.js, sea.js (the place, its hours and seasons) and sights.js. The colours here show first.

const BG = { dawn: '#4a4078', day: '#1f6098', dusk: '#3a2a62', night: '#071026' };

export default {
  id: 'clay',
  name: 'Ocean of light',
  line: 'Whales, jellyfish and a paper boat painted in light; click a whale and it leaps',
  kind: 'live',
  tone: () => 'light',
  sounds: { sea: true, drone: true },   // the surf, and a slow hum at night; its animals are heard when clicked
  clock: { font: 'Clock Jost', weight: 200, track: '.01em', size: 0.92 },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.night,
    room: 'dark',
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.LightOcean),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,
  preview: { query: 'time=night&wx=clear&season=summer&u=0.4' },
  stillPreview: { query: 'time=night&wx=clear&season=summer&u=0.4' },
};
