// Falling sand: a live theme. Great dunes of coloured sand, one behind another, with sand falling out of the sky onto
// them and the time written in sand where the page's clock would be; each minute the figure that changes crumbles to
// dust and the next gathers in its place.
// engine.js runs it; the colours here show before its first frame.

const BACK = { dawn: '#f8dfd4', day: '#f4f4f0', dusk: '#f0c3ad', night: '#0a1a38' };

export default {
  id: 'sand',
  name: 'Falling sand',
  line: 'Sand falls onto great coloured dunes; each minute crumbles to dust and the next one gathers',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  sounds: { hiss: true },   // sand hissing as it falls; the pouring comes from the engine
  paint: ({ time, wx, season }) => ({
    live: true,
    ownClock: true,   // the sand figures stand in for the page's clock
    room: time === 'night' ? 'dark' : 'light',
    floor: false,     // the bottom row sits on the nearest dune, which is deep enough for light lettering
    floorTone: 'light',
    look: { time, wx, season },
    bg: BACK[time] || BACK.day,
  }),
  engine: () => import('./engine.js').then(m => m.FallingSand),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,   // shown instead when WebGL is missing, with the ordinary clock
  preview: { query: 'time=day&wx=clear&season=hot&u=0.4', keepClock: true },
  stillPreview: { query: 'time=day&wx=clear&season=hot&u=0.4' },
};
