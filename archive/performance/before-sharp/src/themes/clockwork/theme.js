// Clockwork: a live theme. The tab opens inside the movement of a great watch, seen up close: brass wheels that keep the
// time, a beating balance, ruby jewels, an engraved dial round the page's clock, and wind-up animals living among them.
// engine.js runs it on WebGL 2, from metal.js (the workshop), forge.js (camera and light), works.js (the movement),
// creatures.js and sights.js. The colours here show before its first frame.

const BG = { dawn: '#3a2420', day: '#3a2a1c', dusk: '#34160f', night: '#170d0c' };

export default {
  id: 'clockwork',
  name: 'Clockwork',
  line: 'Inside a great watch, with wind-up animals; click a wheel to spin it, hold to wind the spring',
  kind: 'live',
  tone: () => 'light',
  sounds: { hum: true, indoor: true },   // the works humming; the ticking comes from the engine, on the beat
  clock: { font: 'Clock Cormorant', weight: 500, track: '0em', size: 1 },
  paint: ({ time, wx, season, moon, south, at }) => ({
    live: true,
    look: { time, wx, season, moon, south, at },
    bg: BG[time] || BG.day,
    room: 'dark',
    floor: false,   // the picture darkens towards the bottom row itself
  }),
  engine: () => import('./engine.js').then(m => m.Clockwork),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,
  preview: { query: 'time=dusk&wx=clear&season=summer&u=0.4&at=2026-07-10T10:09:36' },
  stillPreview: { query: 'time=dusk&wx=clear&season=summer&u=0.4&at=2026-07-10T10:09:36' },
};
