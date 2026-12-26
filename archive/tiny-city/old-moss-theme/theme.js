// Moss art: a live theme. A moss wall: a river of preserved moss winding across a dark board cut with contour lines,
// ball moss heaped on its banks and bare twigs across it, the season's flowers on top, and butterflies, bees,
// dragonflies and other visitors; engine.js paints the board once per season and size and keeps the living parts
// moving (visitors, mist, dew, rain, snow, light, spore stalks). The colours here show first.

const WALL = { dawn: '#171915', day: '#151714', dusk: '#161613', night: '#0c0d0b' };

export default {
  id: 'moss',
  name: 'Moss art',
  line: 'A river of moss across a dark relief map; click to mist it',
  kind: 'live',
  tone: () => 'light',
  sounds: { wild: true, voices: ['bees', 'drips'] },   // a wood: birds, bees going by, drips after rain
  clock: { font: 'Clock Fraunces', weight: 400, track: '-.01em', size: 0.95 },
  paint: ({ time, wx, season }) => ({
    live: true,
    look: { time, wx, season },
    bg: WALL[time] || WALL.day,
  }),
  engine: () => import('./engine.js').then(m => m.MossArt),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.5' },
};
