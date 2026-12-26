// Poly forest: a live theme. A forest cut into polygons, every facet lit by where the sun is, with low-poly animals
// going about their lives in a clearing. Each season is a land of its own (lands.js): a snowed-in cabin, a lake with a
// camp, elephants by a river; and rabbits, a fox now and then, an owl at night. Click one and it
// answers; click the trees for birds, anywhere else for a wave of light. engine.js draws it on a plain 2D canvas; the
// colours here show first.

const BG = { dawn: '#e2a2b6', day: '#7cbcec', dusk: '#c0567c', night: '#152150' };

export default {
  id: 'lowpoly',
  name: 'Poly forest',
  line: 'A forest cut into polygons, a different land each season; click its animals, water and fires',
  kind: 'live',
  tone: time => (time === 'night' || time === 'dusk' ? 'light' : 'dark'),
  sounds: { wild: true, leaves: true, voices: ['woodpecker'] },   // the forest: leaves rustling, a woodpecker, birds by day, an owl at night
  clock: { font: 'Clock Chakra Petch', weight: 500, track: '0em', size: 0.95 },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,
    floorTone: season === 'winter' ? undefined : 'light',   // the near ground lies in shade, except in the snow
  }),
  engine: () => import('./engine.js').then(m => m.LowPoly),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=dusk&wx=clear&season=autumn&u=0.4' },
};
