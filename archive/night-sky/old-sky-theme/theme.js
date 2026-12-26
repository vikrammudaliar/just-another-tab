// Night sky: a live theme. The real sky over where you are, now: the stars and their constellations, the Milky Way,
// the moon and the planets where they are, meteors in the nights of the great showers; a blue sky by day. engine.js
// draws it on a plain 2D canvas; the colours here show first.

const BG = { dawn: '#2a2f5e', day: '#79b2e8', dusk: '#262a5a', night: '#060a1a' };

export default {
  id: 'sky',
  name: 'Night sky',
  line: 'The real sky over you, now: stars, planets, the moon, meteors in shower nights; click a star to name it',
  kind: 'live',
  tone: time => (time === 'day' ? 'dark' : 'light'),
  sounds: { wild: true, drone: true },   // a hillside: crickets and an owl, and a slow hum of the night
  clock: { font: 'Clock Jost', weight: 200, track: '.01em', size: 1.02 },
  paint: ({ time, wx, season, moon, south, lat, lon, at }) => ({
    live: true,
    look: { time, wx, season, moon, south, lat, lon, at },
    bg: BG[time] || BG.night,
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.NightSky),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=night&wx=clear&season=autumn&u=0.4' },
};
