// Glass garden (once Glass, and still 'glass' in people's settings): a live theme. A garden of blown glass: flowers, fruit
// and vegetables that are blown, glowing, into shape, with glass butterflies, birds and a crab, and coloured light on a
// pale floor. engine.js runs it on a plain 2D canvas from glass.js (the glass itself), garden.js (what grows),
// creatures.js, beds.js (the seasons, the hours and the studio) and sights.js. The colours here show first.

const BG = { dawn: '#f6d3cb', day: '#d6e6f1', dusk: '#b9688f', night: '#18204f' };

export default {
  id: 'glass',
  name: 'Glass garden',
  line: 'Flowers, fruit and birds blown from molten glass, new each season; click a fruit and see what it does',
  kind: 'live',
  tone: time => (time === 'night' || time === 'dusk' ? 'light' : 'dark'),
  sounds: { indoor: true, voices: ['chimes'] },   // the weather, and glass chimes, more when it blows; its creatures are heard when clicked
  clock: { font: 'Clock Jost', weight: 300, track: '-.01em' },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.GlassGarden),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.4' },
};
