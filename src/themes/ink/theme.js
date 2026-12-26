// Ink lake: sumi-e, paper, black ink and one red; a fisherman on a misty lake under a branch that follows the season.
import { paint } from './paint.js';

export default {
  id: 'ink',
  name: 'Ink lake',
  line: 'A fisherman on a misty lake, a branch that follows the season',
  kind: 'painted',
  sounds: { water: true, wild: true, voices: ['bell', 'creak'] },   // the lake, birds and the season, a temple bell across the water, the boat creaking
  clock: { font: 'Clock Mincho', weight: 500, track: '0em', size: 0.92 },
  paint,
  thumb: new URL('./thumb.jpg', import.meta.url).href,
  preview: { query: 'time=day&wx=clear&season=sakura&u=0.3' },
};
