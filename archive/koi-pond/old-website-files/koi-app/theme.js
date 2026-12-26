// Koi pond: a live theme. A pond seen from above, cut like a woodblock print; engine.js draws the koi, the water and
// whatever the season floats on it, every frame, on a plain 2D canvas. The colours here show before its first frame.

const POND = { dawn: '#24485a', day: '#1b5361', dusk: '#1c3e4c', night: '#11222f' };

export default {
  id: 'koi',
  name: 'Koi pond',
  line: 'Koi under lily pads; click the water to feed them',
  kind: 'live',
  tone: () => 'light',
  sounds: { water: true, wild: true, voices: ['bubbles', 'bamboo'] },   // a brook bubbling in, a bamboo knocker
  clock: { font: 'Clock Mincho', weight: 500, track: '0em', size: 0.92 },
  paint: ({ time, wx, season, moon }) => ({
    live: true,
    look: { time, wx, season, moon: moon?.lit ?? 1 },
    bg: POND[time] || POND.day,
    paper: { alpha: 0.32, vignette: 'transparent' },   // a little paper grain, as on a print
  }),
  engine: () => import('./engine.js').then(m => m.KoiPond),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.5', scale: 1, clip: { x: 120, y: 75, width: 720, height: 450 } },
};
