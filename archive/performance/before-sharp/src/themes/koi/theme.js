// Koi pond: a live theme. A pond looked straight down into, with rippling water that bends the light and answers the
// pointer; engine.js runs it with WebGL 2. The colours here show before its first frame.

const POND = { dawn: '#34505f', day: '#1a5650', dusk: '#1c3a4c', night: '#081422' };

export default {
  id: 'koi',
  name: 'Koi pond',
  line: 'Koi in rippling water; click to feed them, or click a koi to make it leap',
  kind: 'live',
  tone: () => 'light',
  sounds: { water: true, voices: ['bubbles', 'bamboo'] },   // a brook bubbling in, a bamboo knocker; animals only when clicked
  clock: { font: 'Clock Mincho', weight: 500, track: '0em', size: 0.92 },
  paint: ({ time, wx, season, moon }) => ({
    live: true,
    look: { time, wx, season, moon: { lit: moon?.lit ?? 1, waxing: moon?.waxing ?? true } },
    bg: POND[time] || POND.day,
  }),
  engine: () => import('./engine.js').then(m => m.KoiPond),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.5', scale: 1, clip: { x: 120, y: 75, width: 720, height: 450 } },
  stillPreview: { query: 'time=day&wx=clear&season=summer&u=0.5' },
};
