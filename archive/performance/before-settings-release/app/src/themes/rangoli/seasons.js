// What the year changes: the grass and the crops, the earth, the trees and what they bear, and what drifts down. The hour
// and the weather are in light.js.

import { AIR } from './light.js';

/** The colours by name, as a sign-painter's tins. */
export const P = {
  chalk: '#fdf6e8', pink: '#e0407e', rose: '#ec8fae', blush: '#f6c3cf', orange: '#ea7a24', marigold: '#f0a624', yellow: '#f2cd42', lime: '#a9c43f', green: '#3f9a48',
  leaf: '#1f7a43', pine: '#11583c', teal: '#148a86', aqua: '#6cc4c4', sky: '#5fa9d8', blue: '#2a5aa8', navy: '#1f2f66', violet: '#74459c', lilac: '#b294d0', red: '#c22d2a', rust: '#a8452a', maroon: '#7a1f2c',
  brown: '#6b3a1e', earth: '#9a6238', ochre: '#d1903c', straw: '#d9b25e', cream: '#f5e6c8', ink: '#231a20', brass: '#dba43a', steel: '#b9c0c6', stone: '#a0968e', cloud: '#d5dcec', snow: '#f3f7ff', cotton: '#eee8dc',
};

const Y = (grass, crops, dirt, floor, tree, more = {}) => ({ grass, crops, dirt, floor, tree, fall: null, crop: 'paddy', water: 0, ...more });
/** A season: two greens of the grass; three crops; the lane's earth; the yard's clay; the leaves (dark, mid, light) and what the tree bears; what falls; what the near field holds; how far the fields stand in water. */
export const YEAR = {
  cool: Y(['#2f6b35', '#6f9a3a'], ['#4e8f3c', '#d9bb34', '#7aa53a'], '#b0885a', '#c08a58', ['pine', 'leaf', 'green'], { crop: 'mustard' }),
  winter: Y(['#6f8f86', '#a9c0c0'], ['#a9bcc4', '#c5d3dc', '#8aa3a8'], '#8f8074', '#a98a72', ['#33544a', '#5a7a6c', 'cloud'], { bears: 'bare', crop: 'snow', white: true }),
  plum: Y(['#4a7a3e', '#8aa548'], ['#5b8f3c', '#c9b43e', '#8d9a4a'], '#a57f58', '#b98458', ['#a34a72', 'rose', 'blush'], { bears: 'blossom', fall: ['rose', 'blush'], crop: 'wheat' }),
  sakura: Y(['#3c8446', '#8fba4c'], ['#57a049', '#a3c04c', '#7db06a'], '#ad8759', '#c08c5e', ['#c76a92', 'rose', 'blush'], { bears: 'blossom', fall: ['rose', 'blush'], crop: 'wheat' }),
  spring: Y(['#4f8a35', '#a0ab3c'], ['#cda93c', '#e0c23a', '#79a23c'], '#b9895a', '#c48c57', ['#a8371c', 'orange', 'marigold'], { bears: 'flame', fall: ['orange', 'red'], crop: 'wheat' }),
  summer: Y(['#2f7f3a', '#79ab3c'], ['#4a9a3e', '#79b544', '#2f8a4c'], '#b28352', '#c08856', ['pine', 'leaf', 'green'], { bears: 'mango', water: 0.3 }),
  hot: Y(['#8d8440', '#c0a24e'], ['#cfae5c', '#b98f4a', '#d9bd6c'], '#cb9a62', '#cf955c', ['#2f5a2c', '#4d7f36', '#86a24a'], { bears: 'mango', crop: 'dry' }),
  monsoon: Y(['#1c7a3c', '#5fb03e'], ['#2f9a48', '#58b848', '#1f8a50'], '#8a5c3a', '#a86f46', ['pine', 'leaf', '#4fae48'], { water: 1 }),
  autumn: Y(['#7d7a34', '#b79a42'], ['#cf9c3c', '#b9822f', '#a39a48'], '#a97a4c', '#b98052', ['rust', 'orange', 'marigold'], { bears: 'leaves', fall: ['orange', 'rust', 'marigold'], crop: 'wheat' }),
  postmonsoon: Y(['#2a7d3e', '#7fae40'], ['#5fa644', '#a9b84a', '#3f9450'], '#a5784c', '#b88152', ['pine', 'leaf', 'green'], { crop: 'kans', water: 0.4 }),
};

/** Everything the look decides, in one place. */
export function dress({ season, time, wx }) {
  const y = YEAR[season] || YEAR.summer, a = AIR[wx] || AIR.clear, fine = !a.wet && !a.snow && !a.dust, night = time === 'night', white = !!y.white || wx === 'snow';
  return { ...y, air: a, season, time, wx, night, dark: night || time === 'dusk', fine, white, wet: !!a.wet, cold: white || season === 'cool' && time !== 'day', bears: wx === 'snow' && !y.white ? null : y.bears };
}
