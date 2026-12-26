// Cozy room: a live theme. A desk by a big window onto the real sky and weather, in lamplight, with a record turning, a
// steaming mug and a ginger cat. engine.js runs it on WebGL 2: room.js the room, view.js the world outside, cat.js and
// habits.js the cat, sights.js the rare visitors; the pictures in art/ were modelled and lit in Blender. The colours
// here show first.

const BG = { dawn: '#cbb9ae', day: '#cdbca6', dusk: '#4d2f33', night: '#1d120f' };

export default {
  id: 'cozy',
  name: 'Cozy room',
  line: 'A lamplit desk by a window onto the real weather, and a ginger cat; stroke it, switch the lamp, stop the record',
  kind: 'live',
  tone: time => (time === 'night' || time === 'dusk' ? 'light' : 'dark'),
  sounds: { indoor: true, vinyl: true, voices: ['tick', 'keys'] },   // a record's crackle, a clock ticking, a few soft chords; the weather muffled through the glass
  clock: { font: 'Clock Fraunces', weight: 400, track: '-.01em', size: 0.95 },
  paint: ({ time, wx, season, moon, south }) => ({
    live: true,
    look: { time, wx, season, moon, south },
    bg: BG[time] || BG.day,
    floor: false,
    floorTone: 'light',   // the desk is dark wood at every hour
    room: time === 'night' || time === 'dusk' ? 'dark' : 'light',
  }),
  engine: () => import('./engine.js').then(m => m.CozyRoom),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,
  preview: { query: 'time=dusk&wx=clear&season=autumn&u=0.4' },
  stillPreview: { query: 'time=dusk&wx=clear&season=autumn&u=0.4' },
};
