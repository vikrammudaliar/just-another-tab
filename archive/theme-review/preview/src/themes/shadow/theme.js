// Shadow wall: a live theme. Sunlight through a window lies on a plaster wall, crossed by the shadows of the window's
// bars and of a branch outside that sways in the wind; the patch follows the sun. Things stand on the sill and others go by. engine.js draws it on a plain 2D
// canvas; the colours here show first.

const BG = { dawn: '#cbbcb8', day: '#d1cabf', dusk: '#bfa89c', night: '#30333f' };

export default {
  id: 'shadow',
  name: 'Shadow wall',
  line: 'Sunlight through a window on a plaster wall, a branch, a cat and passers-by in shadow; click for a gust',
  kind: 'live',
  tone: time => (time === 'night' ? 'light' : 'dark'),
  sounds: { wild: true, muffled: true, voices: ['tick'] },   // a quiet room: birds through the window, a clock ticking
  clock: { font: 'Clock Cormorant', weight: 500, track: '0em', size: 1.05 },
  paint: ({ time, wx, season, moon }) => ({
    live: true,
    look: { time, wx, season, moon },
    bg: BG[time] || BG.day,
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.ShadowWall),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.35' },
};
