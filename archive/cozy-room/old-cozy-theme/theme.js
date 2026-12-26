// Cozy room: a live theme. A desk by a big window onto the real sky and weather, a lamp that comes on at dusk, a mug
// steaming and a cat asleep, in soft lo-fi colours. engine.js draws it on a plain 2D canvas; the colours here show
// first.

const BG = { dawn: '#e2cbbd', day: '#e6d3bf', dusk: '#cfa08c', night: '#3a3346' };

export default {
  id: 'cozy',
  name: 'Cozy room',
  line: 'A desk by a window onto the real weather, a lamp, a steaming mug and a sleeping cat; click them',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  sounds: { indoor: true, vinyl: true, voices: ['tick', 'keys'] },   // a record's crackle, a clock ticking, a few soft chords; the weather muffled through the glass
  clock: { font: 'Clock Fraunces', weight: 400, track: '-.01em', size: 0.95 },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,
    room: time === 'night' ? 'dark' : 'light',
  }),
  engine: () => import('./engine.js').then(m => m.CozyRoom),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=dusk&wx=rain&season=autumn&u=0.4' },
};
