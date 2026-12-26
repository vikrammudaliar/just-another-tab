// The pond's light by the hour, what the weather does to it, and what each season brings. Colours are 0..1.

export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

// deep and shallow water, the sun (or moon) and the light all round, the sky it mirrors (overhead, and low down),
// how strongly it mirrors, and how bright the net of light on the pond floor is
export const HOURS = {
  dawn: { deep: rgb('#123646'), shallow: rgb('#4d6f78'), sun: [1.0, 0.76, 0.62], all: [0.70, 0.66, 0.74], high: rgb('#5c6390'), low: rgb('#f2a996'), mirror: 0.42, net: 0.55, glow: 0 },
  day: { deep: rgb('#08383f'), shallow: rgb('#2f7f74'), sun: [1.0, 0.95, 0.82], all: [0.74, 0.82, 0.82], high: rgb('#5f9fb4'), low: rgb('#cfe6de'), mirror: 0.2, net: 1, glow: 0 },
  dusk: { deep: rgb('#0a2a40'), shallow: rgb('#2f6674'), sun: [1.0, 0.64, 0.34], all: [0.60, 0.60, 0.74], high: rgb('#4a3f74'), low: rgb('#d8705a'), mirror: 0.42, net: 0.5, glow: 0.25 },
  night: { deep: rgb('#040d1a'), shallow: rgb('#0f2a3a'), sun: [0.42, 0.55, 0.85], all: [0.26, 0.33, 0.50], high: rgb('#070d1e'), low: rgb('#1b2b4c'), mirror: 0.4, net: 0.4, glow: 1 },
};
// net: the light on the floor; grey: how far the sky goes to grey; dim: everything; wind; veil: a colour over it all
export const SKIES = {
  clear: { net: 1, grey: 0, dim: 1, wind: 0 }, cloudy: { net: 0.35, grey: 0.55, dim: 0.9, wind: 0.15 },
  rain: { net: 0.12, grey: 0.8, dim: 0.8, wind: 0.3 }, storm: { net: 0, grey: 0.9, dim: 0.66, wind: 1 },
  snow: { net: 0.25, grey: 0.6, dim: 0.95, wind: 0.05 }, fog: { net: 0.15, grey: 0.7, dim: 0.95, wind: 0, veil: [0.56, 0.65, 0.69, 0.42] },
  haze: { net: 0.5, grey: 0.35, dim: 0.96, wind: 0, veil: [0.86, 0.76, 0.56, 0.2] }, dust: { net: 0.18, grey: 0.5, dim: 0.86, wind: 0.9, veil: [0.74, 0.55, 0.32, 0.36] },
};
// water: a tint on the pond itself. pads: how many, their greens; big: pads with a turned-up rim (the giant lily)
// lotus: how many of them flower, and the petals' colours. drift: what floats, how many, its colours
// bough: what hangs over the bank, seen upside down in the water: [leaf shape, colours, how thick]
export const SEASONS = {
  winter: { water: [0.86, 0.98, 1.12], pads: 0, bough: ['none', [], 0], ice: 1, slow: 0.55 },
  plum: { water: [0.95, 0.97, 1.05], pads: 4, tones: ['#6f8d5c', '#7d9660'], drift: ['plum', 24, ['#fbeef0', '#f3aebf', '#e98aa2']], bough: ['blossom', ['#f6b9c8', '#fbe3e8', '#ec8ea6'], 0.55], slow: 0.75 },
  sakura: { water: [0.94, 1.02, 1.0], pads: 7, tones: ['#6f9a55', '#7fa75f', '#62904f'], drift: ['sakura', 60, ['#fbd3dc', '#fde6ea', '#f7b9c8']], bough: ['blossom', ['#f9c6d2', '#fde4ea', '#f3a9bd'], 1] },
  summer: { water: [0.95, 1.06, 0.98], pads: 13, tones: ['#4e8a46', '#5c9850', '#3f7a42'], lotus: [0.5, ['#f3a3ba', '#fbe9ee', '#e87fa0']], bough: ['leaf', ['#4f8a45', '#6aa352', '#37703a'], 0.8] },
  autumn: { water: [1.04, 1.0, 0.92], pads: 9, tones: ['#9a8f42', '#b0803a', '#7f8a48'], drift: ['maple', 22, ['#d9492a', '#ea8a2c', '#c22f2a', '#e9b43c']], bough: ['maple', ['#d9492a', '#ea7a2c', '#b92b28'], 0.95] },
  cool: { water: [0.95, 1.0, 1.02], pads: 6, tones: ['#76925a', '#87985a'], lotus: [0.2, ['#c9b3ee', '#e4d8fa']], drift: ['peepal', 12, ['#c9a64a', '#b88a3a', '#9a8a4a']], bough: ['peepal', ['#7f9a4a', '#a89a4c', '#5f8240'], 0.6], slow: 0.8 },
  spring: { water: [1.0, 1.04, 0.92], pads: 7, tones: ['#6d9a4e', '#7ea956'], drift: ['palash', 20, ['#e8502a', '#f27a2e', '#dd4a26']], bough: ['palash', ['#ea5228', '#f5822f', '#c93c20'], 0.85] },
  hot: { water: [0.88, 1.08, 1.06], pads: 9, tones: ['#7d9a4c', '#6c9150', '#8d9c50'], big: 0.35, lotus: [0.4, ['#fbf4ea', '#fde9c8']], drift: ['gulmohar', 28, ['#e2402c', '#d93a26', '#f06a3a', '#f4c430', '#f4c430']], bough: ['gulmohar', ['#e2402c', '#f0603a', '#4f8a3f'], 0.5] },
  monsoon: { water: [0.98, 1.1, 0.86], pads: 12, tones: ['#3f8a45', '#52994c', '#347a40'], big: 0.3, lotus: [0.4, ['#ec7fa2', '#f7b5c8']], drift: ['neem', 10, ['#5d8f45', '#7fa84e']], bough: ['leaf', ['#3f8a45', '#5aa04c', '#2d6c38'], 1], frogs: 2 },
  postmonsoon: { water: [0.94, 1.06, 0.96], pads: 12, tones: ['#4c8e4a', '#5f9c52', '#417f45'], big: 0.2, lotus: [0.55, ['#ee86a8', '#fbf4ee']], drift: ['parijat', 26, ['#ffffff']], bough: ['leaf', ['#4c8e4a', '#6aa552', '#37753c'], 0.75], diyas: 7, frogs: 1 },
};

// the koi a keeper would know. base, patch, ink: the body's three colours; fin: the fins'; scale: how much the scales
// show; shine: metal; glow: the colour it gives off at night; often: how likely to be stocked
export const KOI = {
  kohaku: { base: '#fbf4ea', patch: '#e2401f', fin: '#fdf3ea', scale: 0.25, glow: '#ff7a4a', often: 3 },
  sanke: { base: '#fbf4ea', patch: '#df3f20', ink: '#17181c', fin: '#fdf3ea', scale: 0.25, glow: '#ff8456', often: 2 },
  showa: { base: '#1b1b20', patch: '#e23c1c', ink: '#f6eee4', fin: '#4a4346', scale: 0.3, glow: '#ff5a2a', often: 2 },
  tancho: { base: '#fdf8f0', patch: '#e0341a', fin: '#fffaf2', scale: 0.2, glow: '#ffd6c0', often: 1.5 },
  ogon: { base: '#eeb03a', patch: '#f8d27a', fin: '#f9cf74', scale: 0.7, shine: 1, glow: '#ffc443', often: 1.6 },
  platinum: { base: '#e6ecec', patch: '#ffffff', fin: '#f6fafa', scale: 0.5, shine: 1, glow: '#cdeeff', often: 0.9 },
  asagi: { base: '#7fa0b8', patch: '#e8642e', ink: '#36566e', fin: '#f08a52', scale: 1.5, glow: '#68c6ff', often: 1.3 },
  chagoi: { base: '#a8703c', patch: '#c08a50', fin: '#c89460', scale: 1.1, glow: '#ffa95e', often: 0.8 },
  beni: { base: '#e4502a', patch: '#f27a4a', fin: '#f79a6e', scale: 0.6, glow: '#ff6a3a', often: 1 },
  utsuri: { base: '#1c1c20', patch: '#f0b429', fin: '#5a4a32', scale: 0.35, glow: '#ffc02e', often: 0.9 },
  ochiba: { base: '#93a5ac', patch: '#c07a3a', fin: '#d8c0a0', scale: 1, glow: '#ffbf86', often: 0.8 },
};
