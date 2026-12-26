// Plush meadow: a live theme. A felt picture: stitched hills under a felt sky, the sun (or the moon and stars) and the
// clouds hanging on threads, and four stuffed toys sitting on the grass who watch the pointer, blink, breathe, squeak
// when squeezed and fall asleep at night. engine.js draws it on a plain 2D canvas; the colours here show first.

const SKY = { dawn: '#f4c9b4', day: '#a6d0e8', dusk: '#e6a588', night: '#1f2a4c' };

export default {
  id: 'plush',
  name: 'Plush meadow',
  line: 'Stuffed toys on a felt hill; they watch you, and squeak when squeezed',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  sounds: { wild: true, voices: ['musicbox'] },   // the outdoors, and a music box playing a few notes now and then
  clock: { font: 'Clock Fredoka', weight: 500, track: '0em', size: 0.95 },
  paint: ({ time, wx, season }) => ({
    live: true,
    look: { time, wx, season },
    bg: SKY[time] || SKY.day,
    floor: false,   // the felt grass is quiet enough under the bottom row
  }),
  engine: () => import('./engine.js').then(m => m.PlushMeadow),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.5' },
};
