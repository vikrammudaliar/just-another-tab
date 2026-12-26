// The colours of each season at each hour. A silhouette scene is printed in one family of colour, so a palette is a
// ramp: the sky from the top down, the hills from the farthest to the nearest, and the ink everything near is cut from.
// `leaf` is the season's own colour on the trees between, `sun` the disc of the sun or moon.

/** Which land each season shows. */
export const LAND_OF = { summer: 'savanna', hot: 'savanna', monsoon: 'jungle', postmonsoon: 'forest', autumn: 'forest', winter: 'alpine', cool: 'alpine', plum: 'blossom', sakura: 'blossom', spring: 'blossom' };

const p = (sky, hills, ink, sun, leaf) => ({ sky: sky.split(' '), hills: hills.split(' '), ink, sun, leaf });

export const PALETTES = {
  // summer: dry gold grass and red earth
  summer: {
    dawn: p('#e58f86 #f6b48c #ffe2b0', '#eda588 #d9807a #a9586b', '#341b33', '#fff1d0', '#b9606a'),
    day: p('#f0a63f #f7c766 #fdeab0', '#eeb35f #dc8644 #a9552f', '#3d1c17', '#fffae2', '#b9622f'),
    dusk: p('#5b2a63 #c8415a #ff9a4d', '#d9604f #a13553 #5f2149', '#1f0c22', '#ffdf9a', '#7d2549'),
    night: p('#0c1a3a #1d3c66 #4a7d92', '#3c6a86 #274c6d #172f4e', '#070f20', '#f6e6bd', '#1c3a5a'),
  },
  // the hot months: scorched, the sky white with heat above a red land
  hot: {
    dawn: p('#dd7469 #f3a07a #ffdba8', '#e8947a #cc6a62 #934350', '#311526', '#fff0cf', '#a04d52'),
    day: p('#e9793f #f4a658 #fde0a2', '#ea9a58 #cf6538 #953a2a', '#381413', '#fff8df', '#a6452b'),
    dusk: p('#4f1f4d #b92e45 #ff8440', '#ce4a40 #922844 #54183a', '#1c081a', '#ffd588', '#701c3b'),
    night: p('#141737 #34315f #7a6284', '#635579 #423c65 #272649', '#0a0a1c', '#f7dfb4', '#33305a'),
  },
  // the monsoon: washed greens, wet and layered
  monsoon: {
    dawn: p('#86b7a8 #b9d5b4 #f3ebc6', '#9cc4ad #68a08e #38736c', '#0f3034', '#fff7dc', '#4b8a74'),
    day: p('#79bfa6 #a9d9b0 #eef5cb', '#8fcaa6 #55a285 #2a7362', '#0c3230', '#fffde6', '#3c8a68'),
    dusk: p('#1d4a5e #3f8581 #e9c98c', '#5f988a #336f70 #1c4a53', '#081f28', '#fff0bd', '#2a6262'),
    night: p('#061d29 #104048 #2f7a70', '#276a66 #17484d #0d3039', '#041218', '#e9efc9', '#143f43'),
  },
  // after the rains: ripe gold-green
  postmonsoon: {
    dawn: p('#d99b80 #efc38f #fdebc0', '#d9b083 #ae8766 #75594f', '#2c211f', '#fff5d8', '#a36a45'),
    day: p('#c9b54e #e5cf73 #faf2be', '#cfc067 #98994a #5e6b36', '#1f2a1a', '#fffce0', '#b98b34'),
    dusk: p('#48355f #b4536a #f9b05e', '#c26f5e #854a5b #4c2f48', '#1a1022', '#ffe5a4', '#8f4a41'),
    night: p('#0b1d30 #1b4252 #4b8078', '#3c6d6c #264c55 #15303d', '#07131b', '#f3eac2', '#234a4c'),
  },
  // autumn: rust and ember
  autumn: {
    dawn: p('#c9788c #ec9f8b #ffd9ac', '#da8f86 #b2606f #773a58', '#2a142c', '#fff0d2', '#c4584f'),
    day: p('#e08a45 #f2b264 #fde6b4', '#e3a161 #c06c41 #7f3f30', '#2f1719', '#fff8de', '#c94f2c'),
    dusk: p('#4a1f4f #c4324f #ff8f5a', '#d54a55 #962b4d #561c40', '#1d0a1e', '#ffd9a0', '#b02d3f'),
    night: p('#141a35 #2f3b63 #6b6f91', '#565d84 #3a4168 #232949', '#0a0d1d', '#f4e3bd', '#4c3a5f'),
  },
  // winter: ice blue, snow on the peaks and the trees
  winter: {
    dawn: p('#a08fc4 #e0a9c2 #ffe0cf', '#c9a3c6 #9a83b4 #60598f', '#201d3f', '#fff5ea', '#7d6fa4'),
    day: p('#5fa8dc #9dd0ee #eaf7fb', '#a2cde6 #669fcb #366b9f', '#0f2547', '#ffffff', '#4a82b4'),
    dusk: p('#33306b #875a9b #f8a998', '#a271a3 #6a4c8c #3c3167', '#13112e', '#ffe4c4', '#524079'),
    night: p('#081531 #17345f #4a7ba6', '#3f6c98 #264a77 #152e54', '#060d20', '#f1f3f5', '#1f3f6a'),
  },
  // India's cool months: violet hills in the morning haze, the snows behind them
  cool: {
    dawn: p('#b48ab0 #eaa9a6 #ffe3c2', '#d2a1ae #a37c9c #68557d', '#251b38', '#fff4dc', '#856489'),
    day: p('#7da7c9 #b6cfd8 #f7eed8', '#a9c3cf #7696ad #456681', '#172a40', '#fffdf0', '#567d92'),
    dusk: p('#3a2f66 #a2517f #ffa877', '#b9637f #794272 #432b57', '#160f2a', '#ffe0ad', '#613363'),
    night: p('#0b1533 #22365f #5d7a9c', '#4c698f #31496f #1c2d4d', '#080d1e', '#f4ebd2', '#293f65'),
  },
  // plum blossom: the last of the cold, mauve
  plum: {
    dawn: p('#b77ea6 #e9a3b4 #ffe1d3', '#d295b2 #a56a98 #6b4275', '#271433', '#fff3e6', '#d5608f'),
    day: p('#c58bc0 #e9b5cd #fdebe6', '#d5a0c6 #a870aa #6c4384', '#29163c', '#fffaf2', '#cf5b93'),
    dusk: p('#432461 #a83d81 #ff9a8b', '#bd5086 #7e3275 #47205a', '#190b29', '#ffddb8', '#b23a78'),
    night: p('#120f36 #302860 #786198', '#5d4c84 #40336b #261f4b', '#0b081e', '#f7e6df', '#6c3f7c'),
  },
  // cherry blossom: pink over pink
  sakura: {
    dawn: p('#e58aa5 #f9b3b4 #ffe8d2', '#ee9eb0 #cb6f97 #8b4279', '#331639', '#fff6e4', '#f0769f'),
    day: p('#f08bb0 #f9b7c8 #fff0ea', '#f2a4be #cd6b9f #873f84', '#30143d', '#fffaf2', '#ee6c9c'),
    dusk: p('#54256b #c43c80 #ff9d85', '#d65384 #933177 #51205d', '#1c0b2b', '#ffe0b4', '#d43f7d'),
    night: p('#160f3c #3d2769 #93639f', '#74488b #4d3272 #2d2050', '#0d0820', '#fbe7df', '#8b4286'),
  },
  // spring: new leaf, lime against the light
  spring: {
    dawn: p('#e3a07f #f3cc8e #fdf3c4', '#cfc487 #8fa968 #4d7750', '#13302b', '#fffadb', '#e09a5a'),
    day: p('#93c83f #c0dd62 #f5f8c0', '#a9d05c #66a848 #2f7241', '#0f3029', '#feffe2', '#e3a63a'),
    dusk: p('#3b3a63 #b65b62 #fbb967', '#a77b58 #5f6550 #2f4643', '#0e1f23', '#ffeaab', '#b5653f'),
    night: p('#07202b #13474a #46866d', '#357163 #1e4f4e #113439', '#05141a', '#f0f2c8', '#2c5c50'),
  },
};

/** The palette for a season and an hour. */
export const paletteOf = (season, time) => (PALETTES[season] || PALETTES.summer)[time] || PALETTES.summer.day;
