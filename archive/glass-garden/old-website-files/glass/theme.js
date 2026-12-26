// Glass: a live theme. A bright world of colour, sun and leaves seen through frosted, fluted, reeded and clear glass
// panes that catch the light and shift as you move. engine.js draws it on a plain 2D canvas; the colours here show first.

const BG = { dawn: '#f3a6c0', day: '#62b8ff', dusk: '#c4407a', night: '#1b1660' };

export default {
  id: 'glass',
  name: 'Glass',
  line: 'A bright world through frosted, fluted and clear glass; the panes catch the light as you move',
  kind: 'live',
  tone: time => (time === 'night' || time === 'dusk' ? 'light' : 'dark'),
  sounds: { indoor: true, voices: ['chimes'] },   // behind glass: the weather, and wind chimes, more when it blows
  clock: { weight: 300, track: '-.02em' },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.GlassPanes),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=dusk&wx=clear&season=summer&u=0.4' },
};
