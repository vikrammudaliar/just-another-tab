// Rangoli village: a live theme. An old Indian village drawn in rangoli, coloured powders and white rice flour on a
// red-oxide floor: the village going about its day, a kolam drawn at dawn, lamps and a dance at dusk and at night.
// engine.js draws it on a plain 2D canvas; the colours here show first.

const BG = { dawn: '#74303f', day: '#8c3923', dusk: '#4f2140', night: '#1d1b35' };

export default {
  id: 'rangoli',
  name: 'Rangoli village',
  line: 'An old Indian village in rangoli powders: the well, the fields, bullock carts, a peacock; lamps and a dance by night',
  kind: 'live',
  tone: () => 'light',   // bright powders on a dark floor, at every hour
  sounds: { wild: true, voices: ['rooster', 'cowbell', 'peacock', 'drum', 'flute'] },   // a rooster at dawn, cowbells and a peacock by day, the dance's drum and flute at night
  clock: { font: 'Clock Amatic', weight: 700, track: '.02em', size: 1.22 },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.Rangoli),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=autumn&u=0.4' },
};
