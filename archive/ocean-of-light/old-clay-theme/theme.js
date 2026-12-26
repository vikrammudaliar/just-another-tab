// Clay village: a live theme. A village modelled in plasticine: cottages, a windmill, trees and sheep on clay hills
// under a clay sun or moon. engine.js sculpts and lights it on a plain 2D canvas; the colours here show first.

const BG = { dawn: '#f3b9b6', day: '#86c8f0', dusk: '#dc8478', night: '#1a2246' };

export default {
  id: 'clay',
  name: 'Clay village',
  line: 'A village modelled in clay; click a sheep, a cottage or the windmill',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  sounds: { wild: true, voices: ['rooster', 'sheep'] },   // the village: a rooster at dawn, sheep, birds, crickets at night
  clock: { font: 'Clock Baloo', weight: 700, track: '0em', size: 0.95 },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.ClayVillage),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.4' },
};
