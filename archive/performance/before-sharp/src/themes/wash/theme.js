// Watercolour lake: a shan shui landscape in watercolour, jade peaks in mist, a waterfall, a pavilion and a boatman.
import { paint } from './paint.js';

export default {
  id: 'wash',
  name: 'Watercolour lake',
  line: 'Jade peaks in mist, a waterfall, a pavilion and a boatman',
  kind: 'painted',
  sounds: { water: true, falls: true, wild: true, voices: ['bell'] },   // the waterfall, the lake, birds, a bell from the pavilion
  clock: { font: 'Clock Cormorant', weight: 500, track: '0em', size: 1.05 },
  paint,
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=summer&u=0.4' },
};
