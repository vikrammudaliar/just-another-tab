// Dot city: a live theme. A city printed in dots rolls past while a little red car drives through; the sun, moon,
// clouds and weather are dots too. engine.js draws it on a plain 2D canvas; the colours here show first.

const BG = { dawn: '#f3ede7', day: '#f4f3ef', dusk: '#f1e5de', night: '#0b0d13' };

export default {
  id: 'dotcity',
  name: 'Dot city',
  line: 'A city of dots rolls by as a little car drives through; click the road to hop, the sky for fireworks',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  sounds: { city: true },   // traffic far off, a horn now and then
  clock: { font: 'Clock Doto', weight: 800, track: '.02em', size: 0.92 },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,   // the road's loose dots are quiet enough under the bottom row
  }),
  engine: () => import('./engine.js').then(m => m.DotCity),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=night&wx=clear&season=autumn&u=0.55' },
};
