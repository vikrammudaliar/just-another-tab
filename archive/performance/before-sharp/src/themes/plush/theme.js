// Knitted world (once Plush meadow, and still 'plush' in people's settings): a live theme. Hills, trees, seas and animals
// all worked in yarn, stitch by stitch, in a land that changes with the season: a green meadow, autumn peaks over a wood of
// knitted trees, a warm lagoon, the ice. engine.js runs it on a plain 2D canvas from yarn.js (the stitches), land.js (the
// lands, their colours and who lives there) and animals.js (the animals). The colours here show first.

const SKY = { dawn: '#f1c9b4', day: '#97cae5', dusk: '#e7a889', night: '#222d51' };
const WATER = new Set(['winter', 'hot', 'monsoon']);

export default {
  id: 'plush',
  name: 'Knitted world',
  line: 'Woolly animals in a land knitted stitch by stitch, new each season; click one and it answers',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  // a music box now and then, over the land's own air; the animals are heard when they are clicked (engine.js), not before
  sounds: { leaves: true, voices: ['musicbox'] },
  soundsFor: ({ season }) => (WATER.has(season) ? { water: true, voices: ['musicbox'] } : { leaves: true, voices: ['musicbox'] }),
  clock: { font: 'Clock Fredoka', weight: 500, track: '0em', size: 0.95 },
  paint: ({ time, wx, season }) => ({
    live: true,
    look: { time, wx, season },
    bg: SKY[time] || SKY.day,
    floor: false,   // the ground is quiet enough under the bottom row
  }),
  engine: () => import('./engine.js').then(m => m.KnittedWorld),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=autumn&u=0.5' },
};
