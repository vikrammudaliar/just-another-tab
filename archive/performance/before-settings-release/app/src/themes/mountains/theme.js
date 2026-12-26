// Misty peaks: snowy alpine ranges above a valley of mist and pines. The default theme.
import { paint } from './paint.js';

export default {
  id: 'mountains',
  name: 'Misty peaks',
  line: 'Snowy peaks above a valley of mist; click the sky for the eagle, the snow for an avalanche',
  kind: 'painted',
  sounds: { wild: true, voices: ['bell', 'hawk'] },   // wind in the pines, birds, a hawk calling, a bell from a temple down the valley
  paint,
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&u=0.42' },
};
