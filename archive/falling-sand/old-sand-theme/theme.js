// Falling sand: a live theme. A sand picture: coloured sand falling through liquid into layered dunes, and the time
// written in sand where the page's clock would be; each minute the figure that changes crumbles to dust and the next
// gathers in its place.
// engine.js draws it; the colours here show before its first frame.

const BACK = { dawn: '#f8e8de', day: '#f5f1e9', dusk: '#f6d9be', night: '#121834' };

export default {
  id: 'sand',
  name: 'Falling sand',
  line: 'Sand falls into dunes; each minute crumbles to dust and the next one gathers',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  sounds: { hiss: true },   // sand hissing as it falls; the wind's gust each minute comes from the engine
  paint: ({ time, wx, season }) => ({
    live: true,
    ownClock: true,   // the sand figures stand in for the page's clock
    room: time === 'night' ? 'dark' : 'light',
    look: { time, wx, season },
    bg: BACK[time] || BACK.day,
  }),
  engine: () => import('./engine.js').then(m => m.FallingSand),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.5', keepClock: true },
};
