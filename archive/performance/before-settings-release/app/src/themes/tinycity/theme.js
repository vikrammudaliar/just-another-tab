// Tiny city: a live theme. A model town seen from above, all white by day and all black by night, with colour kept for
// water, grass, courts and awnings; the time is four swimming pools in its square. engine.js runs it on WebGL 2, from
// town.js (the plan), lens.js (camera and light), life.js (traffic and people) and sights.js. The colours here show first.

const BG = { dawn: '#e9dfe6', day: '#eceef2', dusk: '#e2ccd2', night: '#0b0c10' };

export default {
  id: 'tinycity',
  name: 'Tiny city',
  line: 'A model town with the time in its swimming pools; click a building to pour colour over it',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  sounds: { city: true, water: true },   // traffic far off and the pools lapping; whatever you click answers
  clock: { font: 'Clock Fredoka', weight: 500, track: '.02em', size: 0.9 },
  paint: ({ time, wx, season, moon }) => ({
    live: true,
    ownClock: true,
    look: { time, wx, season, moon },
    bg: BG[time] || BG.day,
  }),
  engine: () => import('./engine.js').then(m => m.TinyCity),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.7&at=2026-07-10T10:08', keepClock: true },
  stillPreview: { query: 'time=day&wx=clear&season=summer&u=0.7' },
};
