// Rangoli village: a live theme. The courtyard of an Indian village, modelled in three dimensions and seen from a rooftop:
// a great powder rangoli on its floor, laid ring by ring round the clock, and the village going about its day. It keeps
// the seasons, the weather and India's festivals on their days. engine.js runs it on WebGL 2; the colours here show first.

import { festivalOn } from './palettes.js';

const BG = { dawn: '#74303f', day: '#7a2f20', dusk: '#4a1c36', night: '#1b1838' };

export default {
  id: 'rangoli',
  name: 'Rangoli village',
  line: 'A village courtyard round a great powder rangoli that is always being laid; click anyone, or the floor to lay a flower',
  kind: 'live',
  tone: () => 'light',   // bright powders on a deep-coloured floor, at every hour
  sounds: { leaves: true, voices: ['drum', 'flute'] },   // leaves; the dance's drum and flute from dusk. Animals and people are heard only when clicked
  clock: { font: 'Clock Amatic', weight: 700, track: '.02em', size: 1.22 },
  paint: ({ time, wx, season, moon, south, at }) => ({
    live: true,
    look: { time, wx, season, moon, south, festival: festivalOn(new Date(at ?? Date.now())) },
    bg: BG[time] || BG.day,
    floor: false,
  }),
  engine: () => import('./engine.js').then(m => m.Rangoli),
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  still: new URL('./still.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=monsoon&u=0.3&at=2026-07-10T10:08' },
  stillPreview: { query: 'time=day&wx=clear&season=monsoon&u=0.3&at=2026-07-10T10:08' },
};
