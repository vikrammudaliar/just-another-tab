// Silhouettes: a live theme. A savanna in silhouette on layered hills under a big sun (or a cratered moon), in the
// hour's colours: an acacia, a giraffe browsing at it, a group resting on the crest and herds filing past, who come and
// go. engine.js draws it on a plain 2D canvas; the colours here show first.

const BG = { dawn: '#f2bba6', day: '#f6cb6e', dusk: '#d4565c', night: '#174b57' };

export default {
  id: 'silhouette',
  name: 'Silhouettes',
  line: 'A savanna in silhouette under a big sun: giraffes, elephants, lions and more come and go; click one and it answers',
  kind: 'live',
  tone: time => (time === 'night' || time === 'dusk' ? 'light' : 'dark'),
  sounds: { wild: true, grass: true, voices: ['doves', 'lion'] },   // the savanna: dry grass, doves by day, a lion far off at night
  clock: { font: 'Clock Jost', weight: 300, track: '0em' },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,
    floorTone: 'light',   // the bottom row stands on the dark ground
  }),
  engine: () => import('./engine.js').then(m => m.Silhouettes),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=dusk&wx=clear&season=autumn&u=0.4' },
};
