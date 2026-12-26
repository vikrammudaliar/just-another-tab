// The 90s village: a live theme. An Indian village as it was in the nineties, modelled in three dimensions, inked and
// lamplit, and seen from a rooftop: charpais on the terrace, one television for the whole lane, a tea stall, a handpump,
// a bicycle, the fields and the highway beyond. It keeps the hour, the seasons and the weather. engine.js runs it on
// WebGL 2; the colours here show first. (Its id is the name of the scene it grew from, so that saved settings still work.)

const BG = { dawn: '#7d5a4c', day: '#6f7a3e', dusk: '#6a4030', night: '#143034' };

export default {
  id: 'rangoli',
  name: '90s village',
  line: 'An Indian village in the nineties: charpais on the terrace, one TV for the whole lane, chai, a handpump and a power cut now and then',
  kind: 'live',
  tone: () => 'light',   // the lane and the fields are kept deep enough for white letters at every hour
  sounds: { leaves: true, crickets: true, voices: ['radio', 'train'] },   // leaves, crickets on warm nights, a neighbour's radio and at night a far train. Animals and people are heard only when clicked
  clock: { font: 'Clock Amatic', weight: 700, track: '.02em', size: 1.22 },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.Village),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,
  preview: { query: 'time=night&wx=clear&season=postmonsoon&u=0.3&at=2026-10-10T20:40' },
  stillPreview: { query: 'time=night&wx=clear&season=postmonsoon&u=0.3&at=2026-10-10T20:40' },
};
