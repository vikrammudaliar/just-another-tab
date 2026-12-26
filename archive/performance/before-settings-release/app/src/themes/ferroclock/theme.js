// Ferrofluid clock: a live theme. A glass chamber backlit in light, the time written in black magnetic fluid where the
// page's clock would be, the weather falling as drops of the same fluid into a deep pool that the page's shortcuts sit
// on. engine.js draws it; the colours here show before its first frame.

const ROOM = { dawn: '#e9d8de', day: '#dce8ec', dusk: '#ecd5c0', night: '#0d1120' };

export default {
  id: 'ferroclock',
  name: 'Ferrofluid clock',
  line: 'The time in magnetic liquid, black by day and glowing at night; rain falls as drops of it',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),   // at night the lamp behind the chamber is out and the fluid glows
  sounds: { hum: true, indoor: true, voices: ['drips'] },   // the magnet's hum, a drip now and then
  paint: ({ time, wx, season }) => ({
    live: true,
    ownClock: true,   // the fluid digits stand in for the page's clock
    room: time === 'night' ? 'dark' : 'light',    // no fade along the bottom: the shortcuts sit on the black pool, in light lettering
    floor: false,
    floorTone: 'light',
    look: { time, wx, season },
    bg: ROOM[time] || ROOM.day,
  }),
  engine: () => import('./engine.js').then(m => m.FerroClock),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,   // shown instead when WebGL is missing, with the ordinary clock
  stillNight: new URL('./still-night.jpg', import.meta.url).href,
  preview: { query: 'time=dusk&wx=rain&season=autumn&u=0.4&at=2026-10-19T19:42', keepClock: true },
  stillPreview: { query: 'time=day&wx=clear&season=autumn&u=0.5' },
  stillNightPreview: { query: 'time=night&wx=clear&season=winter&u=0.5' },
};
