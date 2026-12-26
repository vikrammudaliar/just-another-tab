// Moss art: a framed panel of preserved moss, laid out the way moss artists do it: a slow swirl of raised ribbons of
// chartreuse and green reindeer moss and rows of ball moss over a ground of deep green reindeer moss, turning in to a
// pool of flat sheet moss under the clock. Each season puts its own things on top: blossoms and forget-me-nots in
// spring, daisies, buttercups and clover in summer, heather, mushrooms and fallen leaves in autumn, red berries and
// frost in winter. India's seasons bring mustard and marigolds in the cool months, palash in spring, gulmohar and
// amaltas in the heat, balsam, mushrooms and snails in the monsoon, and parijat after the rains, with the butterflies
// of each. Butterflies, honeybees, hoverflies, a dragonfly and ladybirds visit by day in fine weather; moths come to
// the clock on mild nights and fireflies on warm ones. Click to mist the moss: where the water lands it turns a deeper,
// richer green and dew beads on it, then slowly dries, and anything nearby takes off. Rain soaks the whole panel, fog
// dampens it, dawn leaves dew and a drift of mist, snow settles on it, haze and dust dull it. By day dappled light and
// shafts of sun with motes turning in them drift across; at night the moss glows faintly, brighter under the pointer,
// and moving over it shakes loose a trail of spores.
//
// Drawn on a plain 2D canvas. The panel is painted once per size and season: each kind of moss is a tile of tufts
// lit from the upper left, filled into its shapes, which are then shaded so they stand up from the panel; a wet
// version is made from it by a filter. Each frame lays the wet version over the dry one through a soft map of where
// the moss is wet, then the visitors, the light, the dew and the weather.

const MAPLE = 'M0,-8 L1.6,-3.2 L5.4,-6 L4.4,-1.6 L8.4,-1 L4.2,1.6 L5.4,4.6 L1.2,3.2 L0.4,8 L-0.4,8 L-1.2,3.2 L-5.4,4.6 L-4.2,1.6 L-8.4,-1 L-4.4,-1.6 L-5.4,-6 L-1.6,-3.2 Z';
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const TAU = Math.PI * 2;
const BOARD = '#141613';   // the panel the moss is laid on
const gauss = r => (r() + r() + r() - 1.5) / 0.5;   // roughly normal, mean 0, sd about 1
// a smooth line through the points (Catmull-Rom), as points every `step` px along it
function smoothPath(ctrl, step) {
  const raw = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let t = 0; t < 1; t += 0.01) {
      const t2 = t * t, t3 = t2 * t;
      raw.push([0, 1].map(q => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t3)));
    }
  }
  raw.push(ctrl[ctrl.length - 1]);
  const out = [raw[0]];
  for (let j = 1, acc = 0; j < raw.length; j++) { acc += Math.hypot(raw[j][0] - raw[j - 1][0], raw[j][1] - raw[j - 1][1]); if (acc >= step) { out.push(raw[j]); acc = 0; } }
  return out;
}
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// the mosses, each [shadow, body, light]
const MOSS = {
  field: ['#0d2e10', '#1d5520', '#3b7d2c'],   // deep green reindeer moss, the ground of the panel
  lime: ['#6c8a12', '#a5c22c', '#d8ea6c'],    // chartreuse reindeer moss
  green: ['#2c6a18', '#57a02c', '#97d158'],   // fresh green reindeer moss
  deep: ['#163f17', '#2f6c27', '#58993f'],    // darker reindeer moss
  ball: ['#2b6618', '#5cab30', '#ade463'],    // ball moss
  flat: ['#2f561a', '#4a7a24', '#6f9a38'],    // flat sheet moss
  sage: ['#4f6450', '#8fa98a', '#cddcc2'],    // pale grey-green reindeer moss
  olive: ['#45531a', '#77892c', '#b0bf58'],   // olive cushion moss
  straw: ['#6a6a2a', '#857c3c'],
};
const SEASON = { plum: ['#b8d860', 0.1], sakura: ['#b4dc5a', 0.08], summer: ['#2f7a2a', 0.04], autumn: ['#a8863a', 0.14], winter: ['#66766c', 0.3],
  cool: ['#7a8a6a', 0.16], spring: ['#b8d860', 0.1], hot: ['#b09a48', 0.26], monsoon: ['#1f8a3a', 0.1], postmonsoon: ['#5a9a3a', 0.05] };
function palette(season) {
  const [c, k] = SEASON[season] || SEASON.summer, out = {};
  for (const [name, cols] of Object.entries(MOSS)) out[name] = cols.map(col => mixHex(col, c, k));
  return out;
}
// the light of the hour and the weather, laid over everything
const HOUR = { dawn: { tint: '#f7c4a6', a: 0.22, dew: 0.3 }, day: { tint: null, a: 0, dew: 0 }, dusk: { tint: '#f3a55a', a: 0.28, dew: 0.08 }, night: { tint: null, a: 0, dew: 0.15 } };
const SKY = {
  clear: { shade: null, wet: 0.04, dapple: 1 }, cloudy: { shade: '#d9ddd5', wet: 0.12, dapple: 0.3 }, fog: { shade: '#e2e6e1', wet: 0.45, dapple: 0 },
  rain: { shade: '#bfc8bd', wet: 0.85, dapple: 0 }, storm: { shade: '#9ea89f', wet: 1, dapple: 0 }, snow: { shade: '#e5e9ee', wet: 0.3, dapple: 0.15 },
  haze: { shade: '#ece4d2', wet: 0.02, dapple: 0.5, veil: 'rgba(236,226,204,0.16)', shafts: 1.4 }, dust: { shade: '#dcc49c', wet: 0, dapple: 0.12, veil: 'rgba(200,158,100,0.22)' },
};
SKY.clear.shafts = 1; SKY.cloudy.shafts = 0.3;
// what grows on top, by season: each cluster is one kind
const BLOOMS = {
  plum: [['plum', 0.6], ['celandine', 0.4]],
  sakura: [['forget', 0.4], ['violet', 0.25], ['sakura', 0.35]],
  summer: [['daisy', 0.35], ['buttercup', 0.3], ['clover', 0.2], ['thyme', 0.15]],
  autumn: [['heather', 0.45], ['mushroom', 0.35], ['berry', 0.2]],
  winter: [['berry', 1]],
  cool: [['mustard', 0.45], ['marigold', 0.35], ['berry', 0.2]],
  spring: [['palash', 0.45], ['mustard', 0.3], ['violet', 0.25]],
  hot: [['gulmohar', 0.4], ['amaltas', 0.4], ['thyme', 0.2]],
  monsoon: [['balsam', 0.4], ['mushroom', 0.35], ['clover', 0.25]],
  postmonsoon: [['parijat', 0.45], ['marigold', 0.3], ['daisy', 0.25]],
};
// who visits, by season (fewer at dawn and dusk, none in rain, snow or fog)
const VISITORS = {
  plum: { butterfly: 1, bee: 2, hover: 1, lady: 1 },
  sakura: { butterfly: 2, bee: 3, hover: 2, lady: 1 },
  summer: { butterfly: 3, bee: 4, hover: 2, lady: 2, dragon: 1 },
  autumn: { butterfly: 1, bee: 1, hover: 2, lady: 1 },
  winter: {},
  cool: { butterfly: 1, bee: 2, lady: 1 },
  spring: { butterfly: 2, bee: 4, hover: 2, lady: 1 },
  hot: { butterfly: 1, bee: 2, dragon: 1 },
  monsoon: { butterfly: 2, hover: 1, lady: 2, dragon: 2 },
  postmonsoon: { butterfly: 4, bee: 3, hover: 2, lady: 1, dragon: 1 },
};
const BUTTERFLIES = { plum: ['brimstone'], sakura: ['orangetip', 'white', 'brimstone'], summer: ['blue', 'white', 'tortoiseshell', 'admiral'], autumn: ['admiral', 'tortoiseshell'], winter: [],
  cool: ['brimstone', 'white'], spring: ['lime', 'tiger', 'brimstone'], hot: ['tiger', 'lime'], monsoon: ['mormon', 'bluetiger', 'brimstone'], postmonsoon: ['tiger', 'bluetiger', 'mormon', 'lime', 'blue'] };
const crawls = c => c.kind === 'lady' || c.kind === 'snail';

// a soft round light, drawn once and stamped wherever something glows
function glowSprite(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.25, `rgba(${rgb},0.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return c;
}
// a shaft of sun: bright down its middle, soft at the sides, fading in from the top and out toward the bottom
function shaftSprite() {
  const w = 48, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w - 0.5, v = y / h, a = Math.exp(-(u * u) / 0.045) * Math.min(1, v * 5) * (1 - v) ** 1.4, i = (y * w + x) * 4;
    img.data[i] = 255; img.data[i + 1] = 244; img.data[i + 2] = 212; img.data[i + 3] = Math.round(255 * a);
  }
  g.putImageData(img, 0, 0);
  return c;
}

// one tuft of moss: a lumpy puff lit from the upper left
function tuft([dark, body, light], v, P = 48) {
  const c = document.createElement('canvas'); c.width = c.height = P;
  const g = c.getContext('2d'), tone = col => (v > 0 ? mixHex(col, '#ffffff', v) : mixHex(col, '#000000', -v));
  const gr = g.createRadialGradient(P * 0.36, P * 0.32, P * 0.03, P * 0.5, P * 0.52, P * 0.52);
  gr.addColorStop(0, tone(light)); gr.addColorStop(0.42, tone(body)); gr.addColorStop(0.8, tone(dark)); gr.addColorStop(1, tone(mixHex(dark, '#000000', 0.3)));
  g.fillStyle = gr; g.beginPath(); g.arc(P / 2, P / 2, P * 0.34, 0, TAU);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + v * 7, x = P / 2 + Math.cos(a) * P * 0.24, y = P / 2 + Math.sin(a) * P * 0.24; g.moveTo(x + P * 0.17, y); g.arc(x, y, P * 0.17, 0, TAU); }
  g.fill();
  return c;
}
// a tile of tufts packed tight and overlapping, the texture of one kind of moss
function tuftTile(cols, size, rmin, rmax, k, seed) {
  const S = Math.max(16, Math.round(size * k)), c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rngOf(seed), tufts = [-0.22, -0.1, 0, 0.08, 0.16].map(v => tuft(cols, v));
  g.fillStyle = mixHex(cols[0], '#000000', 0.35); g.fillRect(0, 0, S, S);
  const n = Math.round(((size * size) / (Math.PI * ((rmin + rmax) / 2) ** 2)) * 2.6);
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, rad = (rmin + r() * (rmax - rmin)) * k, img = tufts[Math.floor(r() * tufts.length)];
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S], [S, S], [-S, -S], [S, -S], [-S, S]]) {
      const px = x + ox, py = y + oy;
      if (px + rad < 0 || px - rad > S || py + rad < 0 || py - rad > S) continue;
      g.drawImage(img, px - rad, py - rad, rad * 2, rad * 2);
    }
  }
  return c;
}

// a butterfly's wings, one side, drawn once per species at the size they fly: units are a hundredth of the creature's
// size, the body along x = 0, the head toward -y. Each species has its ground colours (root, body, edge), its veins
// and its markings, laid inside the wing
const WING = {
  white: { root: '#d8d4c2', base: '#f8f6ee', edge: '#f1eee2', vein: 'rgba(90,90,80,0.22)', rim: 'rgba(90,90,84,0.45)' },
  orangetip: { root: '#d8d4c2', base: '#f8f6ee', edge: '#f3f0e4', vein: 'rgba(90,90,80,0.2)', rim: 'rgba(90,90,84,0.45)' },
  brimstone: { root: '#d6c446', base: '#f2df58', edge: '#f7eb8a', vein: 'rgba(150,135,40,0.32)', rim: 'rgba(170,150,40,0.6)', shape: 'leaf' },
  blue: { root: '#5b5fcf', base: '#79a6f0', edge: '#93bdf6', vein: 'rgba(40,50,110,0.25)', rim: '#2c3766', fringe: true },
  tortoiseshell: { root: '#4a2418', base: '#e66f28', edge: '#ef8a34', vein: 'rgba(60,20,10,0.25)', rim: '#231a16' },
  admiral: { root: '#140f10', base: '#2a2224', edge: '#322a2c', vein: 'rgba(0,0,0,0.3)', rim: '#141012', fringe: true },
  tiger: { root: '#c4601a', base: '#e8892c', edge: '#efa044', vein: 'rgba(90,40,10,0.32)', rim: '#231c18' },
  bluetiger: { root: '#17171c', base: '#25262d', edge: '#2c2d35', vein: 'rgba(0,0,0,0.3)', rim: '#121216' },
  mormon: { root: '#121114', base: '#1f1d21', edge: '#29262b', vein: 'rgba(0,0,0,0.3)', rim: '#0f0e10', shape: 'tailed' },
  lime: { root: '#1c1915', base: '#2b2620', edge: '#35302a', vein: 'rgba(0,0,0,0.25)', rim: '#15130f' },
  moth: { root: '#a69777', base: '#cbbd9f', edge: '#d8ccb2', vein: 'rgba(90,76,50,0.18)', rim: 'rgba(110,94,66,0.5)', shape: 'moth' },
};
function wingPaths(shape) {
  const fore = new Path2D(), hind = new Path2D();
  if (shape === 'moth') {
    fore.moveTo(2, -10); fore.bezierCurveTo(30, -42, 78, -60, 98, -52); fore.bezierCurveTo(102, -22, 92, 8, 70, 30); fore.bezierCurveTo(44, 34, 16, 24, 2, 14); fore.closePath();
    hind.moveTo(2, 4); hind.bezierCurveTo(30, 4, 56, 22, 52, 44); hind.bezierCurveTo(36, 54, 12, 44, 2, 26); hind.closePath();
    return { fore, hind, veins: [[[0, -2], [96, -50]], [[0, 0], [100, -28]], [[0, 2], [92, 4]], [[0, 4], [72, 28]], [[0, 6], [40, 30]]] };
  }
  if (shape === 'leaf') {   // brimstone: hooked tips, like a leaf
    fore.moveTo(2, -8); fore.bezierCurveTo(20, -56, 64, -90, 98, -88); fore.bezierCurveTo(98, -66, 96, -42, 80, -10); fore.bezierCurveTo(54, -2, 24, 4, 2, 6); fore.closePath();
    hind.moveTo(2, 0); hind.bezierCurveTo(32, -8, 72, 0, 82, 26); hind.lineTo(88, 40); hind.bezierCurveTo(78, 64, 58, 80, 38, 82); hind.bezierCurveTo(22, 82, 8, 62, 2, 30); hind.closePath();
  } else {
    fore.moveTo(2, -8); fore.bezierCurveTo(18, -54, 62, -90, 100, -82); fore.bezierCurveTo(105, -60, 98, -30, 78, -6); fore.bezierCurveTo(52, 0, 22, 4, 2, 6); fore.closePath();
    hind.moveTo(2, 0); hind.bezierCurveTo(30, -10, 72, 2, 82, 30);
    if (shape === 'tailed') { hind.bezierCurveTo(84, 52, 70, 70, 56, 78); hind.bezierCurveTo(56, 92, 52, 104, 46, 112); hind.bezierCurveTo(40, 110, 40, 96, 42, 84); hind.bezierCurveTo(26, 86, 10, 66, 2, 30); }
    else {   // a gently scalloped edge
      hind.bezierCurveTo(86, 44, 80, 54, 74, 62); hind.bezierCurveTo(70, 70, 62, 76, 54, 78); hind.bezierCurveTo(46, 84, 36, 84, 28, 80); hind.bezierCurveTo(16, 74, 6, 56, 2, 30);
    }
    hind.closePath();
  }
  const veins = [[[0, -4], [70, -78]], [[0, -3], [96, -72]], [[0, -2], [100, -52]], [[0, -1], [94, -30]], [[0, 0], [80, -10]], [[0, 0], [52, -2]],
    [[0, 2], [80, 26]], [[0, 3], [82, 46]], [[0, 4], [70, 66]], [[0, 5], [52, 78]], [[0, 6], [30, 78]]];
  return { fore, hind, veins };
}
function wingSprite(sp, px) {
  const st = WING[sp] || WING.white, { fore, hind, veins } = wingPaths(st.shape), c = document.createElement('canvas');
  c.width = Math.ceil(112 * px); c.height = Math.ceil(230 * px);
  const g = c.getContext('2d'), dot = (x, y, rad, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); };
  const blob = (x, y, rx, ry, rot, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
  const band = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  g.setTransform(px, 0, 0, px, 0, 105 * px);
  for (const [wing, isFore] of [[hind, false], [fore, true]]) {
    if (sp === 'moth' && !isFore) continue;
    const gr = g.createRadialGradient(0, 0, 2, 0, 0, 100); gr.addColorStop(0, st.root); gr.addColorStop(0.32, st.base); gr.addColorStop(1, st.edge);
    g.fillStyle = gr; g.fill(wing);
    g.save(); g.clip(wing);
    // the markings
    if (sp === 'white') { if (isFore) { blob(96, -76, 24, 15, -0.5, '#4d4c48'); dot(56, -40, 5, '#4d4c48'); } else blob(30, 30, 30, 24, 0, 'rgba(240,226,150,0.35)'); }
    if (sp === 'orangetip' && isFore) { blob(80, -64, 30, 26, -0.6, '#f07a20'); blob(100, -82, 12, 9, -0.6, '#56554f'); dot(46, -38, 3.2, '#3a3a36'); }
    if (sp === 'orangetip' && !isFore) for (let i = 0; i < 14; i++) blob(18 + (i * 37) % 54, 12 + (i * 23) % 60, 7, 4, i, 'rgba(120,150,80,0.25)');
    if (sp === 'brimstone') dot(isFore ? 52 : 44, isFore ? -42 : 34, 3.6, '#e88a2a');
    if (sp === 'blue') { const sh = g.createLinearGradient(0, -80, 90, 40); sh.addColorStop(0, 'rgba(160,120,255,0.25)'); sh.addColorStop(1, 'rgba(160,220,255,0.15)'); g.fillStyle = sh; g.fill(wing); }
    if (sp === 'tortoiseshell') {
      if (isFore) { for (const [x, y, w] of [[26, -52, 10], [48, -68, 12], [72, -80, 10]]) blob(x, y, w, 9, -0.5, '#231a16'); for (const [x, y] of [[37, -60], [60, -75]]) blob(x, y, 5, 7, -0.5, '#f2d24a'); dot(90, -76, 4, '#f4f0e6'); blob(40, -30, 8, 7, 0, '#231a16'); blob(56, -26, 6, 6, 0, '#231a16'); }
      else { blob(12, 20, 32, 34, 0, 'rgba(40,20,14,0.85)'); }
      band(isFore ? [[100, -80], [100, -60], [92, -34], [78, -8]] : [[84, 30], [80, 54], [62, 74], [36, 82]], 9, '#231a16');
      for (let i = 0; i < 5; i++) { const u = i / 4, x = isFore ? 98 - u * 18 : 82 - u * 46, y = isFore ? -66 + u * 54 : 40 + u * 40; dot(x, y, 2.2, '#4f84dc'); }
    }
    if (sp === 'admiral') {
      if (isFore) { band([[26, -28], [48, -44], [70, -58], [82, -70]], 13, '#e0442a'); for (const [x, y] of [[88, -74], [94, -62], [80, -80], [86, -54]]) dot(x, y, 3.4, '#f4f2ee'); blob(60, -86, 8, 3, -0.3, 'rgba(120,170,220,0.55)'); }
      else { band([[84, 34], [80, 54], [62, 72], [38, 80]], 10, '#e0442a'); for (const [x, y] of [[76, 52], [62, 66], [48, 74]]) dot(x, y, 2.2, '#141012'); }
    }
    if (sp === 'tiger') {
      if (isFore) { blob(90, -70, 34, 28, -0.4, '#231c18'); for (const [x, y] of [[72, -66], [80, -56], [88, -74], [94, -60], [64, -76]]) dot(x, y, 3.8, '#f6f2ea'); }
      else { for (const [x, y] of [[28, 16], [40, 26], [34, 38]]) dot(x, y, 3.4, '#231c18'); }
      band(isFore ? [[78, -8], [94, -30], [101, -60]] : [[84, 32], [78, 56], [60, 74], [34, 82]], 7, '#231c18');
      for (let i = 0; i < 6; i++) { const u = i / 5; dot(isFore ? 80 + u * 18 : 82 - u * 46, isFore ? -12 - u * 44 : 38 + u * 42, 1.6, '#f6f2ea'); }
    }
    if (sp === 'bluetiger') {
      const pale = '#b9def4';
      if (isFore) { for (const [x, y, rx, ry, rot] of [[24, -26, 18, 5, -0.9], [36, -20, 16, 4.5, -0.5], [56, -40, 9, 5, -0.6], [66, -54, 7, 4.5, -0.6], [78, -64, 5, 4, 0], [86, -48, 5, 3.5, 0], [90, -72, 3.5, 3, 0], [72, -34, 5, 4, 0]]) blob(x, y, rx, ry, rot, pale); }
      else { for (const [x, y, rx, ry, rot] of [[22, 14, 20, 5, 0.3], [26, 32, 18, 5, 0.8], [22, 50, 16, 4.5, 1.2], [56, 30, 6, 4, 0], [56, 50, 6, 4, 0], [44, 66, 5, 3.5, 0]]) blob(x, y, rx, ry, rot, pale); }
    }
    if (sp === 'mormon') {
      if (isFore) for (let i = 0; i < 7; i++) { const u = i / 6; dot(94 - u * 18, -70 + u * 60, 2.2, 'rgba(240,236,220,0.75)'); }
      else { for (let i = 0; i < 6; i++) { const u = i / 5; blob(30 + u * 46, 22 + u * 20, 7, 9, 0.5, '#f2eee2'); } dot(40, 78, 4, '#d8402a'); }
    }
    if (sp === 'lime') {
      const y0 = '#f2d65a';
      if (isFore) { for (const [x, y, rad] of [[24, -22, 6], [34, -38, 7], [50, -52, 7], [66, -64, 6], [80, -74, 5], [92, -66, 4], [58, -26, 6], [74, -40, 5], [86, -28, 4], [96, -48, 3]]) dot(x, y, rad, y0); }
      else { blob(36, 30, 26, 14, 0.6, y0); dot(70, 48, 4, y0); dot(58, 64, 4, y0); dot(16, 62, 6, '#e0602a'); blob(18, 56, 6, 3, 0.4, '#5a8ad8'); }
    }
    if (sp === 'moth') { const mr = rngOf(7); for (let i = 0; i < 26; i++) blob(10 + mr() * 85, -40 + mr() * 66, 3 + mr() * 6, 2 + mr() * 3, mr() * 3, `rgba(110,92,64,${(0.15 + mr() * 0.2).toFixed(2)})`); band([[20, -26], [36, -18], [52, -30], [68, -20], [86, -30]], 1.6, 'rgba(90,72,48,0.6)'); dot(60, -26, 3.5, 'rgba(70,56,38,0.6)'); }
    // the veins, then a sheen of scales catching the light from the upper left
    g.strokeStyle = st.vein; g.lineWidth = 0.9; g.lineCap = 'round';
    for (const [[x0, y0], [x1, y1]] of veins) if (isFore ? y1 < 0 : y1 > 0) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + (isFore ? 4 : -4), x1, y1); g.stroke(); }
    const sh = g.createLinearGradient(0, -90, 60, 40); sh.addColorStop(0, 'rgba(255,255,255,0.22)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = sh; g.fill(wing);
    g.restore();
    if (st.fringe) { g.strokeStyle = 'rgba(248,248,244,0.85)'; g.lineWidth = 3.4; g.stroke(wing); }
    g.strokeStyle = st.rim; g.lineWidth = st.fringe ? 1.8 : 1.3; g.stroke(wing);
  }
  return c;
}
// one dragonfly wing, root at the left, the leading edge along the top: a clear membrane with its net of veins and
// the dark cell near the tip; units are a hundredth of the wing's length
function dragonWing(px, hind, amber) {
  const c = document.createElement('canvas'); c.width = Math.ceil(104 * px); c.height = Math.ceil(32 * px);
  const g = c.getContext('2d'); g.setTransform(px, 0, 0, px, 1 * px, 8 * px);
  const wide = hind ? 21 : 14, path = new Path2D();
  path.moveTo(0, 0); path.bezierCurveTo(30, -4, 70, -4, 98, -1); path.bezierCurveTo(103, 1, 102, 6, 96, 8);
  path.bezierCurveTo(70, wide * 0.55, 34, wide, hind ? 10 : 6, wide); path.bezierCurveTo(4, wide * 0.7, 1, 4, 0, 0); path.closePath();
  const gr = g.createLinearGradient(0, -4, 0, wide); gr.addColorStop(0, 'rgba(240,247,253,0.3)'); gr.addColorStop(1, 'rgba(220,236,250,0.1)');
  g.fillStyle = gr; g.fill(path);
  g.save(); g.clip(path);
  if (amber) { const ag = g.createRadialGradient(0, 4, 0, 0, 4, 28); ag.addColorStop(0, 'rgba(226,150,50,0.7)'); ag.addColorStop(1, 'rgba(226,150,50,0)'); g.fillStyle = ag; g.fillRect(0, -6, 40, 40); }
  const ir = g.createLinearGradient(0, 0, 100, wide); ir.addColorStop(0, 'rgba(170,220,255,0.12)'); ir.addColorStop(0.6, 'rgba(255,190,230,0.1)'); ir.addColorStop(1, 'rgba(200,255,220,0.12)');
  g.fillStyle = ir; g.fill(path);
  // long veins, and the cross veins between them
  const rows = [-1.2, wide * 0.2, wide * 0.42, wide * 0.66], at = (row, x) => row * (1 - (x / 100) ** 1.6 * 0.82);
  g.strokeStyle = 'rgba(40,52,64,0.36)'; g.lineWidth = 0.5;
  for (const row of rows.slice(1)) { g.beginPath(); for (let x = 2; x <= 98; x += 4) { const y = at(row, x); x > 2 ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(40,52,64,0.15)'; g.lineWidth = 0.35; g.beginPath();
  for (let i = 0; i < rows.length - 1; i++) for (let x = 4; x < 96; x += 2.6 + (i % 2)) { g.moveTo(x, at(rows[i], x)); g.lineTo(x + 0.8, at(rows[i + 1], x + 0.8)); }
  for (let x = 8; x < 92; x += 3.2) { g.moveTo(x, at(rows[3], x)); g.lineTo(x - 1.2, at(wide, x) + 0.5 * wide * (1 - x / 100)); }
  g.stroke();
  g.restore();
  g.strokeStyle = 'rgba(30,40,50,0.85)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(30, -4, 70, -4, 98, -1); g.stroke();   // the leading edge
  g.strokeStyle = 'rgba(60,74,88,0.4)'; g.lineWidth = 0.5; g.stroke(path);
  const hl = g.createLinearGradient(0, -4, 0, 10); hl.addColorStop(0, 'rgba(255,255,255,0.28)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.fill(path);   // light along the leading edge
  g.fillStyle = '#2a2018'; g.fillRect(83, -2.6, 8, 3.2);   // the pterostigma
  return c;
}
const DRAGONS = {   // thorax, abdomen, eyes, amber wing roots
  emperor: ['#4f9a3c', '#3fa2e2', '#3a92b8', false], scarlet: ['#b23a24', '#e2382a', '#9a3a2a', true], marsh: ['#4e9a40', '#62b24c', '#4a9a5a', false],
};
const DRAGON_FOR = { summer: ['emperor'], autumn: ['emperor'], hot: ['scarlet'], monsoon: ['scarlet', 'marsh'], postmonsoon: ['marsh', 'scarlet'] };

export class MossArt {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean, clockRect?: () => DOMRect | null}} opts */
  constructor(canvas, { interactive = true, clockRect } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.clockRect = clockRect;
    this.dry = document.createElement('canvas'); this.wetC = document.createElement('canvas'); this.tmp = document.createElement('canvas');
    this.mask = document.createElement('canvas'); this.mx = this.mask.getContext('2d', { willReadFrequently: true });
    this.dap = document.createElement('canvas');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5 };
    this.t = 0; this.flashV = 0; this.wet = 0.05; this.mist = []; this.splashes = []; this.settled = []; this.flies = []; this.stalks = []; this.dew = [];
    this.critters = []; this.blooms = []; this.perches = []; this.census = 0; this.scare = null;
    this.spores = []; this.shafts = []; this.motes = []; this.lum = []; this.wisps = []; this.grit = [];
    this.sprites = { green: glowSprite('150,255,120'), gold: glowSprite('236,255,140'), sun: glowSprite('255,246,210'), mist: glowSprite('236,240,236') };
    this.shaft = shaftSprite();
    this.pointer = { x: -1, y: -1, on: false, lastMove: -99 };
    this.r = rngOf((Date.now() & 0xffff) + 5);
    this.raf = 0; this.last = 0; this.budget = 2.4e6; this.slow = 0; this.rainAcc = 0; this.snowAcc = 0; this.sampleIn = 0; this.wetAt = null;
    this.onMove = e => {
      const r = canvas.getBoundingClientRect(), p = this.pointer, x = e.clientX - r.left, y = e.clientY - r.top, d = p.on ? Math.hypot(x - p.x, y - p.y) : 0;
      // brushing the moss shakes spores loose behind the pointer
      if (d > 3 && this.raf && !this.inCalm(x, y, 1)) for (let i = 0; i < Math.min(4, d / 10) && this.spores.length < 220; i++) {
        const u = this.r(); this.spores.push({ x: p.x + (x - p.x) * u + (this.r() - 0.5) * 8, y: p.y + (y - p.y) * u + (this.r() - 0.5) * 8, vx: (this.r() - 0.5) * 14, vy: -4 - this.r() * 12, age: 0, life: 1.4 + this.r() * 1.6, s: 0.6 + this.r() * 1.1, ph: this.r() * TAU });
      }
      Object.assign(p, { x, y, on: true, lastMove: this.t });
    };
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) this.pulse(1, e.clientX, e.clientY); };
    this.onLeave = () => { this.pointer.on = false; };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) {
      addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true });
      document.documentElement.addEventListener('pointerleave', this.onLeave);
    }
    document.addEventListener('visibilitychange', this.onVis);
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(dpr, Math.sqrt(this.budget / (w * h)));
    const cw = Math.round(w * k), ch = Math.round(h * k), sized = this.canvas.width !== cw || this.canvas.height !== ch || this.W !== w;
    if (sized) { this.canvas.width = cw; this.canvas.height = ch; }
    for (const c of [this.dry, this.wetC, this.tmp]) { c.width = cw; c.height = ch; }
    this.mask.width = Math.ceil(w / 10); this.mask.height = Math.ceil(h / 10);
    this.dap.width = Math.ceil(w / 8); this.dap.height = Math.ceil(h / 8);
    this.W = w; this.H = h; this.M = Math.min(w, h); this.k = k; this.wingCache = {};
    this.compose(); this.paintWall();
    if (!this.raf) this.render();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number}} look */
  setLook(look) {
    const season = this.look.season, time = this.look.time;
    Object.assign(this.look, look);
    if (this.look.season !== season) { this.compose(); this.paintWall(); }
    else if (this.look.time !== time) this.extras(false);
    this.census = 0;
    if (!this.raf) this.render();
  }

  // the layout: a river of moss winding round the hill the clock stands on, a stream joining it, cascades of ball
  // moss heaped on the outer banks, patches of the other mosses along it, bare twigs lying across it, and what grows
  // on top
  compose() {
    const W = this.W, H = this.H, M = this.M, season = this.look.season, r = rngOf(Math.round(W * 3 + H * 7) + 41);
    const C = [W * 0.5, H * 0.43];
    this.C = C;
    this.top = Math.max(100, H * 0.12);   // the band the page's top bar sits in: nothing grows or perches there
    this.calm = { x: C[0], y: C[1], rx: Math.max(W * 0.22, Math.min(W * 0.36, 330)), ry: H * 0.27 };
    const inCalm = (x, y, m = 1) => ((x - C[0]) / (this.calm.rx * m)) ** 2 + ((y - C[1]) / (this.calm.ry * m)) ** 2 < 1;
    this.inCalm = inCalm;
    const J = ([x, y]) => [(x + (r() - 0.5) * 0.035) * W, (y + (r() - 0.5) * 0.035) * H];
    // the river comes in at the upper right, swings round below the clock and leaves at the lower left; a stream
    // comes down from the upper left to join it
    const flip = r() < 0.5, F = ([x, y]) => [flip ? 1 - x : x, y];
    const courses = [
      { ctrl: [[1.08, 0.1], [0.9, 0.2], [0.84, 0.4], [0.75, 0.6], [0.58, 0.72], [0.4, 0.71], [0.24, 0.65], [0.11, 0.73], [-0.08, 0.86]], wide: 0.13, thin: 0.07 },
      { ctrl: [[-0.06, 0.17], [0.07, 0.25], [0.14, 0.4], [0.19, 0.55], [0.235, 0.655]], wide: 0.06, thin: 0.025, joins: true },
    ];
    const rivers = [];
    for (const co of courses) {
      const pts = smoothPath(co.ctrl.map(F).map(J), 4), n = pts.length, ph = r() * TAU, ph2 = r() * TAU, len = n * 4;
      const N = pts.map((p, j) => {
        const a = pts[Math.max(0, j - 3)], b = pts[Math.min(n - 1, j + 3)];
        let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        if (nx * (p[0] - C[0]) + ny * (p[1] - C[1]) < 0) { nx = -nx; ny = -ny; }   // pointing away from the clock
        return [nx, ny, 1];
      });
      const widths = pts.map((_, j) => {
        const sj = j * 4, u = j / (n - 1), swell = 0.5 + 0.5 * Math.sin(sj / (M * 0.34) + ph);
        const base = co.joins ? co.thin + (co.wide - co.thin) * u : co.thin + (co.wide - co.thin) * swell;
        return M * base * (1 + 0.12 * Math.sin(sj / 71 + ph2));
      });
      const wmax = Math.max(...widths);
      widths.forEach((w, j) => { N[j][2] = w / wmax; });
      const edge = side => pts.map((p, j) => {
        const [nx, ny] = N[j], sj = j * 4, w = widths[j] / 2;
        const lump = Math.min(w, M * 0.007) * Math.sqrt(Math.abs(Math.sin((sj / (M * 0.012)) * Math.PI + side * 1.7)));   // tufts along the bank
        return [p[0] + nx * side * (w + lump), p[1] + ny * side * (w + lump)];
      });
      rivers.push({ kind: 'deep', pts, N, widths, L: edge(-1), R: edge(1), len, joins: !!co.joins });
    }
    // a coarse map of where the moss is: the river, then each ball as it is laid
    const G = 8, gw = Math.ceil(W / G) + 1, gh = Math.ceil(H / G) + 1, moss = new Uint8Array(gw * gh);
    const stamp = (x, y, rad) => {
      for (let gy = Math.max(0, Math.floor((y - rad) / G)); gy <= Math.min(gh - 1, Math.floor((y + rad) / G)); gy++)
        for (let gx = Math.max(0, Math.floor((x - rad) / G)); gx <= Math.min(gw - 1, Math.floor((x + rad) / G)); gx++)
          if ((gx * G - x) ** 2 + (gy * G - y) ** 2 < rad * rad) moss[gy * gw + gx] = 1;
    };
    for (const rv of rivers) for (let j = 0; j < rv.pts.length; j += 2) stamp(rv.pts[j][0], rv.pts[j][1], rv.widths[j] / 2 + 2);
    this.onMoss = (x, y) => { const gx = Math.round(x / G), gy = Math.round(y / G); return gx >= 0 && gy >= 0 && gx < gw && gy < gh && !!moss[gy * gw + gx]; };
    // patches of the other mosses along the river, each a clump of one kind
    const KINDS = [['lime', 0.24], ['green', 0.24], ['sage', 0.2], ['olive', 0.14], ['flat', 0.18]];
    const patches = [];
    for (const rv of rivers) {
      let last = '';
      for (let j = Math.floor(r() * 10); j < rv.pts.length;) {
        const w = rv.widths[j], [nx, ny] = rv.N[j];
        let roll = r(), kind = KINDS[0][0];
        for (const [k, p] of KINDS) { roll -= p; if (roll <= 0) { kind = k; break; } }
        if (kind === last) kind = KINDS[(KINDS.findIndex(k => k[0] === kind) + 1 + Math.floor(r() * 3)) % KINDS.length][0];
        last = kind;
        const o = (r() - 0.5) * w * 0.7, rad = w * (0.32 + r() * 0.3);
        patches.push({ kind, x: rv.pts[j][0] + nx * o, y: rv.pts[j][1] + ny * o, rx: rad * (1.1 + r() * 0.7), ry: rad, rot: Math.atan2(ny, nx) + Math.PI / 2 + (r() - 0.5) * 0.5, seed: r() * 100, river: rv });
        j += Math.max(4, Math.round((rad * (1 + r() * 0.9)) / 4));
      }
    }
    // ball moss: heaped in cascades on the outer banks, as a moss wall is planted, and dotted along the river
    const balls = [];
    const free = (x, y, rad, k = 0.86) => !inCalm(x, y, 1.04) && balls.every(b => Math.hypot(b.x - x, b.y - y) > (b.rad + rad) * k);
    const cascade = (rv, j, n, spread) => {
      const [ax, ay] = rv.pts[j], [nx, ny] = rv.N[j], tx = -ny, ty = nx, w = rv.widths[j];
      for (let tries = 0; tries < n * 14 && n > 0; tries++) {
        const along = gauss(r) * spread, out = -w * 0.35 + Math.abs(gauss(r)) * (w * 0.6 + M * 0.06) * (1 - Math.min(0.6, Math.abs(along) / (spread * 3)));
        const x = ax + tx * along + nx * out, y = ay + ty * along + ny * out, near = Math.exp(-(along * along) / (2 * spread * spread) - Math.max(0, out - w * 0.5) / (M * 0.05));
        const rad = M * (0.008 + 0.032 * near * (0.6 + r() * 0.4));
        if (x < -rad || x > W + rad || y < this.top * 0.6 || y > H - 40 || !free(x, y, rad)) continue;
        balls.push({ x, y, rad, seed: r() * 100 }); stamp(x, y, rad); n--;
      }
    };
    const main = rivers[0], nm = main.pts.length;
    const onPanel = j => { const [x, y] = main.pts[j]; return x > 30 && x < W - 30 && y > this.top && y < H - 60; };
    let first = 0; while (first < nm - 1 && !onPanel(first)) first++;
    let lastJ = nm - 1; while (lastJ > 0 && !onPanel(lastJ)) lastJ--;
    cascade(main, Math.min(nm - 1, first + Math.round(M * 0.06 / 4)), 70, M * 0.11);   // where it comes in
    cascade(main, Math.round(first + (lastJ - first) * 0.24), 30, M * 0.07);           // the first bend
    cascade(main, Math.round(first + (lastJ - first) * 0.84), 60, M * 0.1);            // round the stream's mouth
    for (const rv of rivers) for (let j = 0; j < rv.pts.length; j += 6) {
      if (r() > 0.32) continue;
      const w = rv.widths[j], [nx, ny] = rv.N[j], o = (r() - 0.5) * w * 0.8, rad = M * (0.009 + r() * 0.016) * (0.6 + 0.4 * rv.N[j][2]);
      const x = rv.pts[j][0] + nx * o, y = rv.pts[j][1] + ny * o;
      if (free(x, y, rad, 0.95) && y > this.top * 0.6) { balls.push({ x, y, rad, seed: r() * 100 }); }
    }
    balls.sort((a, b) => a.y - b.y);
    // bare twigs lying across the river, a few reaching out over the panel; their tips are where dragonflies land
    const twigs = [], tips = [];
    const branch = (x, y, a, len, w, depth, segs) => {
      const n = 4 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        a += (r() - 0.5) * 0.45;
        const l = (len / n) * (0.8 + r() * 0.4), ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, w1 = w * (1 - ((i + 1) / n) * 0.65);
        segs.push([x, y, ex, ey, Math.max(0.6, w), Math.max(0.5, w1)]);
        if (depth < 2 && i > 0 && r() < 0.42) branch(x, y, a + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.45), len * (0.32 + r() * 0.22), w * 0.62, depth + 1, segs);
        x = ex; y = ey; w = w1;
      }
      if (depth === 0 || r() < 0.5) tips.push({ x, y, ang: a });
    };
    for (let tries = 0, made = 0; tries < 40 && made < 4; tries++) {
      const rv = rivers[r() < 0.8 ? 0 : 1], j = Math.floor(r() * rv.pts.length), [px, py] = rv.pts[j], [nx, ny] = rv.N[j];
      if (px < M * 0.05 || px > W - M * 0.05 || py < this.top || py > H - 120 || inCalm(px, py, 1.15) || twigs.some(t => Math.hypot(t.x - px, t.y - py) < M * 0.3)) continue;
      const a = Math.atan2(ny, nx) + Math.PI + (r() - 0.5) * 1.1, len = M * (0.16 + r() * 0.12), back = rv.widths[j] * (0.5 + r() * 0.4);
      const x0 = px - Math.cos(a) * back, y0 = py - Math.sin(a) * back, segs = [];
      branch(x0, y0, a, len, M * (0.0052 + r() * 0.002), 0, segs);
      twigs.push({ x: px, y: py, segs, lichen: r() < 0.6, seed: r() * 100 }); made++;
    }
    this.rivers = rivers; this.ribbons = rivers; this.patches = patches; this.balls = balls; this.twigs = twigs;
    // what grows on top: clusters, clear of the clock
    const kinds = BLOOMS[season] || [], blooms = [];
    const mids = rb => rb.pts.filter((_, j) => j % 9 === 0 && rb.N[j][2] > 0.3);
    const spots = [...balls.map(b => [b.x, b.y - b.rad * 0.2]), ...rivers.flatMap(mids)].filter(([x, y]) => x > 20 && x < W - 20 && y > 20 && y < H - 20 && !inCalm(x, y, 1.1));
    const clusters = { plum: 9, sakura: 12, summer: 14, autumn: 10, winter: 7, cool: 9, spring: 12, hot: 10, monsoon: 14, postmonsoon: 13 }[season] || 0;
    for (let c = 0; c < clusters && spots.length; c++) {
      let pick = 0, roll = r();
      for (let i = 0; i < kinds.length; i++) { roll -= kinds[i][1]; if (roll <= 0) { pick = i; break; } }
      const kind = kinds[pick][0], [cx, cy] = spots[Math.floor(r() * spots.length)];
      if (blooms.some(b => Math.hypot(b.x - cx, b.y - cy) < M * 0.07)) continue;
      const n = { forget: 11, thyme: 6, clover: 4, heather: 4, mushroom: 3, berry: 3, mustard: 8, marigold: 5, palash: 4, amaltas: 4, parijat: 9 }[kind] || 7;
      for (let i = 0; i < n; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * M * 0.03, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        if (inCalm(x, y, 1.05) || y > H - 110 || y < this.top || !this.onMoss(x, y)) continue;   // on the moss, clear of the clock, the top bar and the row of controls
        const size = M * ({ forget: 0.0072, thyme: 0.008, sakura: 0.012, plum: 0.013, celandine: 0.012, violet: 0.012, daisy: 0.016, buttercup: 0.013, clover: 0.012, heather: 0.026, mushroom: 0.022, berry: 0.016, mustard: 0.011, marigold: 0.017, palash: 0.018, gulmohar: 0.014, amaltas: 0.019, balsam: 0.012, parijat: 0.011 }[kind] || 0.013) * (0.8 + r() * 0.4);
        blooms.push({ kind, x, y, size, rot: r() * TAU, seed: r() * 100 });
      }
    }
    blooms.sort((a, b) => a.y - b.y);
    this.blooms = blooms;
    // where visitors settle: the flowers, the tops of the balls, and (for dragonflies) the twig tips
    this.perches = [...blooms.filter(b => b.kind !== 'mushroom').map(b => ({ x: b.x, y: b.y, flower: true })), ...balls.filter(b => b.rad > M * 0.022 && !inCalm(b.x, b.y, 1.1) && b.x > 30 && b.x < W - 30 && b.y > this.top && b.y < H - 110).map(b => ({ x: b.x - b.rad * 0.2, y: b.y - b.rad * 0.3, flower: false }))];
    this.tips = tips.filter(t => t.x > 30 && t.x < W - 30 && t.y > this.top && t.y < H - 110 && !inCalm(t.x, t.y, 1.05)).map(t => ({ x: t.x, y: t.y, ang: t.ang, twig: true }));
    // fallen leaves and petals, on the moss
    this.fallen = [];
    const falls = { autumn: 18, sakura: 26, cool: 14, spring: 16, hot: 24, postmonsoon: 22 }[season] || 0;
    for (let i = 0, tries = 0; i < falls && tries < falls * 30; tries++) {
      const x = r() * W, y = r() * H; if (inCalm(x, y, 1.05) || y < this.top * 0.8 || !this.onMoss(x, y)) continue;
      i++;
      const kind = season === 'autumn' ? (r() < 0.35 ? 'ginkgo' : 'maple') : { sakura: 'petal', cool: 'peepal', spring: 'palash', hot: r() < 0.6 ? 'gulmohar' : 'amaltas', postmonsoon: 'parijat' }[season];
      this.fallen.push({ x, y, rot: r() * TAU, s: { maple: 1.3, ginkgo: 1.3, peepal: 1.4, palash: 1.5 }[kind] ? (1.2 + r() * 0.9) : 0.9 + r() * 0.5, kind, c: Math.floor(r() * 4) });
    }
    // the relief the river runs through: a hill under the clock, rises in the corners, the valley the river cut
    const cell = 6, cw = Math.ceil(W / cell) + 2, ch = Math.ceil(H / cell) + 2, h = new Float32Array(cw * ch), near = new Float32Array(cw * ch).fill(1e9);
    const R = M * 0.3, sig = M * 0.1;
    for (const rv of rivers) for (let j = 0; j < rv.pts.length; j += 3) {
      const [px, py] = rv.pts[j];
      for (let gy = Math.max(0, Math.floor((py - R) / cell)); gy <= Math.min(ch - 1, Math.ceil((py + R) / cell)); gy++)
        for (let gx = Math.max(0, Math.floor((px - R) / cell)); gx <= Math.min(cw - 1, Math.ceil((px + R) / cell)); gx++) {
          const d = (gx * cell - px) ** 2 + (gy * cell - py) ** 2, i = gy * cw + gx; if (d < near[i]) near[i] = d;
        }
    }
    const hills = [{ x: C[0], y: C[1] + H * 0.02, rx: W * 0.26, ry: H * 0.3, k: 1 }];
    for (let i = 0; i < 4; i++) hills.push({ x: r() * W, y: r() < 0.5 ? r() * H * 0.3 : H * (0.75 + r() * 0.3), rx: M * (0.12 + r() * 0.16), ry: M * (0.1 + r() * 0.14), k: 0.35 + r() * 0.4 });
    const wv = [r() * TAU, r() * TAU, r() * TAU];
    for (let gy = 0; gy < ch; gy++) for (let gx = 0; gx < cw; gx++) {
      const x = gx * cell, y = gy * cell; let v = 0;
      for (const hl of hills) v += hl.k * Math.exp(-(((x - hl.x) / hl.rx) ** 2 + ((y - hl.y) / hl.ry) ** 2) / 2);
      v += 0.09 * Math.sin(x / (M * 0.21) + wv[0]) * Math.cos(y / (M * 0.17) + wv[1]) + 0.05 * Math.sin((x + y) / (M * 0.09) + wv[2]);
      v -= 0.32 * Math.exp(-near[gy * cw + gx] / (2 * sig * sig));
      h[gy * cw + gx] = v;
    }
    this.relief = { h, cw, ch, cell };
  }

  // the panel, painted once: the dark board and its contour lines, the river and its patches, the balls, the twigs,
  // then what grows on top
  paintWall() {
    const W = this.W, H = this.H, M = this.M, k = this.k, P = palette(this.look.season), season = this.look.season, r = rngOf(Math.round(W + H * 3) + 11);
    const g = this.dry.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const sz = M * 0.0062, tiles = {
      deep: tuftTile(P.deep, 190, sz * 0.8, sz * 1.45, k, 9), lime: tuftTile(P.lime, 190, sz * 0.7, sz * 1.3, k, 5), green: tuftTile(P.green, 190, sz * 0.75, sz * 1.4, k, 7),
      sage: tuftTile(P.sage, 170, sz * 0.5, sz * 0.95, k, 17), olive: tuftTile(P.olive, 190, sz * 0.7, sz * 1.3, k, 19), flat: tuftTile(P.flat, 150, sz * 0.32, sz * 0.55, k, 23),
      ball: tuftTile(P.ball, 150, sz * 0.32, sz * 0.62, k, 13),
    };
    const pattern = (tile, rot = 0, ox = 0, oy = 0) => { const p = g.createPattern(tile, 'repeat'); try { p.setTransform(new DOMMatrix().translateSelf(ox, oy).rotateSelf(rot).scaleSelf(1 / k)); } catch { /* old browsers: tiles at device size */ } return p; };
    // the board: near black, with a faint grain and the light falling across it from the upper left
    g.fillStyle = BOARD; g.fillRect(0, 0, W, H);
    const bl = g.createRadialGradient(W * 0.3, H * 0.2, 0, W * 0.3, H * 0.2, Math.hypot(W, H) * 0.8); bl.addColorStop(0, 'rgba(255,250,235,0.06)'); bl.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = bl; g.fillRect(0, 0, W, H);
    for (const [col, n] of [['rgba(255,255,255,0.035)', (W * H) / 260], ['rgba(0,0,0,0.25)', (W * H) / 260]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H; g.rect(x, y, 1, 1); } g.fill(); }
    // its contour lines, every fifth one stronger
    const { h, cw, ch, cell } = this.relief;
    let lo = Infinity, hi = -Infinity; for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const step = (hi - lo) / 28;
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (let li = 1; li < 28; li++) {
      const lv = lo + li * step, path = new Path2D();
      for (let gy = 0; gy < ch - 1; gy++) for (let gx = 0; gx < cw - 1; gx++) {
        const i = gy * cw + gx, a = h[i], b = h[i + 1], c = h[i + cw + 1], d = h[i + cw];
        const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const x = gx * cell, y = gy * cell, f = (p, q) => (lv - p) / (q - p);
        const T = [x + f(a, b) * cell, y], Rr = [x + cell, y + f(b, c) * cell], B = [x + f(d, c) * cell, y + cell], Lf = [x, y + f(a, d) * cell];
        const seg = (p, q) => { path.moveTo(p[0], p[1]); path.lineTo(q[0], q[1]); };
        switch (idx) {
          case 1: case 14: seg(Lf, B); break; case 2: case 13: seg(B, Rr); break; case 3: case 12: seg(Lf, Rr); break; case 4: case 11: seg(T, Rr); break;
          case 6: case 9: seg(T, B); break; case 7: case 8: seg(Lf, T); break; case 5: seg(Lf, T); seg(B, Rr); break; case 10: seg(T, Rr); seg(Lf, B); break;
        }
      }
      const bold = li % 5 === 0;
      g.strokeStyle = bold ? 'rgba(232,228,214,0.26)' : 'rgba(232,228,214,0.14)'; g.lineWidth = bold ? 1.1 : 0.7; g.stroke(path);
    }
    // soft shading without blur filters: a shape drawn into a small canvas and stretched back up has soft edges.
    // `soft(paths, f)` leaves the shapes, 1/f the size, in a small canvas; `shade` lays colour inside a shape except
    // where the softened shape, shifted by (dx, dy), covers it: a rim of light or shade along one side of the inside
    const tmp = this.tmp, tx = tmp.getContext('2d'), lows = {};
    const soft = (paths, f) => {
      const c = lows[f] || (lows[f] = document.createElement('canvas')); c.width = Math.ceil(W / f) + 2; c.height = Math.ceil(H / f) + 2;
      const x = c.getContext('2d'); x.setTransform(1 / f, 0, 0, 1 / f, 1, 1); x.fillStyle = '#000'; for (const p of paths) x.fill(p);
      return c;
    };
    const stretch = (ctx, c, f, dx, dy) => ctx.drawImage(c, dx - f, dy - f, c.width * f, c.height * f);
    const shade = (path, low, f, dx, dy, colour, clip) => {
      tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, tmp.width, tmp.height);
      tx.setTransform(k, 0, 0, k, 0, 0); tx.fillStyle = colour; tx.fill(path);
      tx.globalCompositeOperation = 'destination-out'; tx.imageSmoothingQuality = 'high'; stretch(tx, low, f, dx, dy);
      if (clip) { tx.globalCompositeOperation = 'destination-in'; tx.fillStyle = '#000'; tx.fill(clip); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tmp, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
    };
    // a shape standing up from the board: its shadow falls to the lower right; inside, light catches its upper-left
    // edge and its lower-right edge falls into shade
    const raised = (path, fill, depth = 1, clip) => {
      if (!clip) { g.globalAlpha = 0.75 * depth; g.imageSmoothingQuality = 'high'; stretch(g, soft([path], 7), 7, 5 * depth, 8 * depth); g.globalAlpha = 1; }
      g.fillStyle = fill;
      if (clip) { g.save(); g.clip(clip); g.fill(path); g.restore(); } else g.fill(path);
      const low = soft([path], 4);
      shade(path, low, 4, -5 * depth, -7 * depth, `rgba(0,16,0,${0.62 * depth})`, clip);
      shade(path, low, 4, 4 * depth, 5 * depth, `rgba(248,255,196,${0.26 * depth})`, clip);
    };
    // the river: deep reindeer moss, then the patches of the others, each a clump standing up from it
    const riverPaths = this.rivers.map(rv => { const path = new Path2D(); [...rv.L, ...rv.R.slice().reverse()].forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath(); return path; });
    const both = new Path2D(); riverPaths.forEach(p => both.addPath(p));
    g.globalAlpha = 0.8; stretch(g, soft(riverPaths, 8), 8, 6, 10); g.globalAlpha = 1;
    riverPaths.forEach(p => raised(p, pattern(tiles.deep, r() * 360, r() * 200, r() * 200), 0.9));
    const byKind = {};   // one shape per kind of moss, so each is shaded in one pass
    for (const pc of this.patches) {
      const path = byKind[pc.kind] || (byKind[pc.kind] = new Path2D());
      for (let j = 0; j <= 40; j++) {
        const a = (j / 40) * TAU, w = 1 + 0.12 * Math.sin(a * 3 + pc.seed) + 0.07 * Math.sin(a * 5 + pc.seed * 2) - 0.03 * Math.sqrt(Math.abs(Math.sin(a * 22)));
        const ex = Math.cos(a) * pc.rx * w, ey = Math.sin(a) * pc.ry * w, x = pc.x + ex * Math.cos(pc.rot) - ey * Math.sin(pc.rot), y = pc.y + ex * Math.sin(pc.rot) + ey * Math.cos(pc.rot);
        j ? path.lineTo(x, y) : path.moveTo(x, y);
      }
      path.closePath();
    }
    for (const kind of ['flat', 'olive', 'green', 'sage', 'lime']) if (byKind[kind]) raised(byKind[kind], pattern(tiles[kind], r() * 360, r() * 200, r() * 200), kind === 'flat' ? 0.45 : 0.75, both);
    // ball moss: soft spheres, each with a fuzzy rim, over their shadows
    const ballFill = pattern(tiles.ball, 31), ballPaths = this.balls.map(b => {
      const path = new Path2D();
      for (let j = 0; j <= 36; j++) { const a = (j / 36) * TAU, w = 1 + 0.04 * Math.sin(a * 5 + b.seed) + 0.03 * Math.sin(a * 11 + b.seed * 2), x = b.x + Math.cos(a) * b.rad * w, y = b.y + Math.sin(a) * b.rad * w; j ? path.lineTo(x, y) : path.moveTo(x, y); }
      return path;
    });
    g.globalAlpha = 0.75; stretch(g, soft(ballPaths, 6), 6, 4, 7); g.globalAlpha = 1;
    this.balls.forEach((b, i) => {
      const path = ballPaths[i], tone = (b.seed * 7.3) % 1;
      g.fillStyle = ballFill; g.fill(path);
      if (tone < 0.3) { g.fillStyle = tone < 0.15 ? 'rgba(200,230,80,0.22)' : 'rgba(10,40,10,0.25)'; g.fill(path); }   // not every ball the same green
      const gr = g.createRadialGradient(b.x - b.rad * 0.38, b.y - b.rad * 0.42, b.rad * 0.05, b.x, b.y, b.rad * 1.04);
      gr.addColorStop(0, 'rgba(240,255,190,0.4)'); gr.addColorStop(0.4, 'rgba(240,255,190,0)'); gr.addColorStop(0.72, 'rgba(0,24,0,0.12)'); gr.addColorStop(1, 'rgba(0,20,0,0.6)');
      g.fillStyle = gr; g.fill(path);
      g.fillStyle = P.ball[1]; g.beginPath();
      for (let i = 0; i < b.rad * 2.2; i++) { const a = r() * TAU, d = b.rad * (0.96 + r() * 0.1), x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d, rad = 0.6 + r() * 0.8; if (Math.sin(a + 2.4) > -0.2) { g.moveTo(x + rad, y); g.arc(x, y, rad, 0, TAU); } }
      g.fill();
    });
    // spring: fresh lime tips on the moss
    if (season === 'plum' || season === 'sakura' || season === 'spring' || season === 'monsoon') {
      g.fillStyle = 'rgba(214,240,120,0.7)'; g.beginPath();
      for (let i = 0; i < (W * H) / 500; i++) { const x = r() * W, y = r() * H; if (this.inCalm(x, y) || !this.onMoss(x, y)) continue; g.moveTo(x + 0.9, y); g.arc(x, y, 0.5 + r() * 0.6, 0, TAU); }
      g.fill();
    }
    // the twigs: grey-brown, lit along the top, with a shadow on the moss and a crust of lichen here and there
    for (const tw of this.twigs) {
      g.lineCap = 'round';
      for (const [col, dx, dy, wk] of [['rgba(0,6,0,0.5)', 2.6, 3.8, 1.3], ['#5a5046', 0, 0, 1], ['#8d8070', -0.3, -0.4, 0.62], ['rgba(214,204,186,0.6)', -0.45, -0.6, 0.24]])
        for (const [x0, y0, x1, y1, w0, w1] of tw.segs) { g.strokeStyle = col; g.lineWidth = ((w0 + w1) / 2) * wk; g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x1 + dx, y1 + dy); g.stroke(); }
      if (tw.lichen) {
        const lr = rngOf(Math.round(tw.seed * 1000));
        for (const [x0, y0, x1, y1, w0] of tw.segs) if (w0 > 1.4 && lr() < 0.45) {
          const u = lr(), x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
          for (let i = 0; i < 5; i++) { g.fillStyle = ['#a9b996', '#c4cfae', '#8fa286'][i % 3]; g.beginPath(); g.arc(x + (lr() - 0.5) * w0 * 2, y + (lr() - 0.5) * w0 * 2, w0 * (0.35 + lr() * 0.4), 0, TAU); g.fill(); }
        }
      }
    }
    // fallen leaves and petals, then the flowers, mushrooms and berries
    const leaf = new Path2D(MAPLE), PETAL = new Path2D('M0,-4 C3,-3 3,2 0.8,4 L0,3 L-0.8,4 C-3,2 -3,-3 0,-4 Z'), GINKGO = new Path2D('M0,6 L-5.9,0.5 A8,8 0 0 1 5.9,0.5 Z');
    const PEEPAL = new Path2D('M0,8.5 L0,6 C-5.5,1.5 -6.8,-5.6 -1.2,-6.4 C-0.6,-6.5 0,-6 0,-5.4 C0,-6 0.6,-6.5 1.2,-6.4 C6.8,-5.6 5.5,1.5 0,6 Z');
    const PALASH = new Path2D('M-1.5,-5 C3.5,-6.5 7,-2 5.5,4.5 C4,1.5 1.5,-0.5 -2.2,-1 C-3.2,-2.4 -2.8,-4.4 -1.5,-5 Z');
    const STAR = new Path2D(); for (let j = 0; j < 6; j++) { const a = j * TAU / 6; STAR.ellipse(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 2.3, 1.2, a, 0, TAU); }
    const FALLEN = { petal: ['#f7c9d4', '#f2b5c4', '#fbdde4', '#f5bfcc'], ginkgo: ['#e7b93c', '#d9a52f', '#ecc24a', '#d29a2a'], maple: ['#c9472a', '#de6a2c', '#b8361f', '#e08a2d'],
      peepal: ['#c9a64a', '#b88a3a', '#9a8a4a', '#d8b860'], palash: ['#e8552a', '#f07a2e', '#e2622c', '#d84a20'], gulmohar: ['#e2402c', '#d93a26', '#f06a3a', '#c8301e'], amaltas: ['#f2c12e', '#f5cf3a', '#e8b420', '#f2c12e'], parijat: ['#fbf8f2', '#f8f4ec', '#fbf8f2', '#f6f0e6'] };
    for (const f of this.fallen) {
      g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.scale(f.s, f.s);
      const shape = { petal: PETAL, gulmohar: PETAL, amaltas: PETAL, ginkgo: GINKGO, peepal: PEEPAL, palash: PALASH, parijat: STAR }[f.kind] || leaf;
      g.save(); g.translate(0.9, 1.3); g.globalAlpha = 0.35; g.fillStyle = '#021002'; g.fill(shape); g.restore();
      g.fillStyle = FALLEN[f.kind][f.c];
      g.fill(shape);
      if (f.kind === 'parijat') { g.fillStyle = '#ee7a12'; g.beginPath(); g.arc(0, 0, 1.2, 0, TAU); g.fill(); }
      else if (f.kind === 'palash') { g.fillStyle = '#3b2a1c'; g.beginPath(); g.ellipse(-2.4, -3.2, 1.6, 2, 0.5, 0, TAU); g.fill(); }
      else if (f.kind === 'peepal') { g.strokeStyle = 'rgba(90,70,30,0.5)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(0, 7); g.lineTo(0, -5); g.stroke(); }
      g.restore();
    }
    for (const b of this.blooms) this.bloom(g, b);
    // winter frost on the moss, and a breath of it on the board
    if (season === 'winter') {
      g.fillStyle = 'rgba(240,246,250,0.5)'; g.beginPath();
      for (let i = 0; i < (W * H) / 60; i++) { const x = r() * W, y = r() * H; if (!this.onMoss(x, y) && r() < 0.85) continue; g.moveTo(x + 1, y); g.arc(x, y, 0.5 + r() * 0.8, 0, TAU); }
      g.fill();
      const fr = g.createLinearGradient(0, 0, 0, H); fr.addColorStop(0, 'rgba(230,240,248,0.1)'); fr.addColorStop(1, 'rgba(230,240,248,0.03)');
      g.fillStyle = fr; g.fillRect(0, 0, W, H);
    }
    // the edges of the board in shade, as a framed panel would be, deepest along the top and bottom where the page's
    // controls sit
    const vg = g.createRadialGradient(W / 2, H / 2, M * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,4,2,0.4)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    for (const [y0, y1, a] of [[0, this.top * 1.4, 0.4], [H, H - 150, 0.45]]) {
      const sg = g.createLinearGradient(0, y0, 0, y1); sg.addColorStop(0, `rgba(2,6,2,${a})`); sg.addColorStop(1, 'rgba(2,6,2,0)');
      g.fillStyle = sg; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
    }
    // the wet panel: deeper and richer
    const w = this.wetC.getContext('2d'); w.setTransform(1, 0, 0, 1, 0, 0); w.clearRect(0, 0, this.wetC.width, this.wetC.height);
    if ('filter' in w) { w.filter = 'saturate(1.4) brightness(0.8) contrast(1.12)'; w.drawImage(this.dry, 0, 0); w.filter = 'none'; }
    else { w.drawImage(this.dry, 0, 0); w.globalCompositeOperation = 'multiply'; w.fillStyle = '#7c9a6a'; w.fillRect(0, 0, this.wetC.width, this.wetC.height); w.globalCompositeOperation = 'source-over'; }
    this.mx.clearRect(0, 0, this.mask.width, this.mask.height);
    this.extras(true);
  }

  // one flower (or mushroom, or sprig of berries), seen from the front, with a little shadow on the moss behind
  bloom(g, b) {
    const { x, y, size: s, rot } = b;
    const sh = g.createRadialGradient(x + s * 0.25, y + s * 0.35, 0, x + s * 0.25, y + s * 0.35, s * 1.3);
    sh.addColorStop(0, 'rgba(0,14,0,0.4)'); sh.addColorStop(1, 'rgba(0,14,0,0)'); g.fillStyle = sh; g.fillRect(x - s * 1.2, y - s * 1.1, s * 2.8, s * 2.8);
    const petals = (n, len, wid, col, base, notch, r0 = rot) => {
      for (let j = 0; j < n; j++) {
        g.save(); g.translate(x, y); g.rotate(r0 + (j * TAU) / n);
        const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, base); gr.addColorStop(0.55, col); gr.addColorStop(1, col);
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.3, -wid, len * 0.9, -wid, len, notch ? -wid * 0.3 : 0);
        if (notch) { g.lineTo(len * 0.86, 0); g.lineTo(len, wid * 0.3); }
        g.bezierCurveTo(len * 0.9, wid, len * 0.3, wid, 0, 0); g.fill(); g.restore();
      }
    };
    const dot = (dx, dy, rad, col) => { g.fillStyle = col; g.beginPath(); g.arc(x + dx, y + dy, rad, 0, TAU); g.fill(); };
    switch (b.kind) {
      case 'plum': petals(5, s, s * 0.62, '#fdf3f5', '#efbfcc'); dot(0, 0, s * 0.26, '#e9c04a'); for (let j = 0; j < 8; j++) dot(Math.cos(j * 0.8 + rot) * s * 0.34, Math.sin(j * 0.8 + rot) * s * 0.34, s * 0.06, '#c9902a'); break;
      case 'sakura': petals(5, s, s * 0.55, '#f9cfdb', '#e893ab', true); dot(0, 0, s * 0.2, '#d9668a'); break;
      case 'celandine': petals(8, s, s * 0.28, '#f7d42a', '#e6b414'); dot(0, 0, s * 0.28, '#d99e12'); dot(-s * 0.4, -s * 0.4, s * 0.12, 'rgba(255,255,230,0.8)'); break;
      case 'forget': petals(5, s, s * 0.62, '#8cbcf2', '#6c9ee0'); dot(0, 0, s * 0.3, '#fbfbf2'); dot(0, 0, s * 0.17, '#f2cf3a'); break;
      case 'violet': petals(5, s, s * 0.58, '#7a58cc', '#4a2f96', false, -Math.PI / 2 + 0.2); dot(0, s * 0.1, s * 0.18, '#f4e27a'); break;
      case 'daisy': petals(14, s, s * 0.2, '#fdfcf6', '#f1d9df'); dot(0, 0, s * 0.34, '#f0bd2a'); dot(-s * 0.08, -s * 0.1, s * 0.16, '#f8d660'); break;
      case 'buttercup': petals(5, s, s * 0.66, '#f8d127', '#e0aa10'); dot(0, 0, s * 0.26, '#c9931a'); dot(-s * 0.35, -s * 0.45, s * 0.14, 'rgba(255,255,235,0.85)'); break;
      case 'clover': for (let j = 0; j < 22; j++) { const a = j * 2.4, d = Math.sqrt(j / 22) * s; dot(Math.cos(a) * d, Math.sin(a) * d - s * 0.1, s * 0.24, ['#e9aed0', '#cf7fab', '#f4d3e5'][j % 3]); } break;
      case 'thyme': for (let j = 0; j < 14; j++) { const a = j * 2.4 + rot, d = Math.sqrt(j / 14) * s; dot(Math.cos(a) * d, Math.sin(a) * d, s * 0.2, ['#c79ce2', '#a874cc', '#e0c4f0'][j % 3]); } break;
      case 'heather': {
        g.strokeStyle = '#5a4a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + s * 0.6); g.quadraticCurveTo(x + s * 0.15, y, x + Math.sin(rot) * s * 0.2, y - s * 0.7); g.stroke();
        for (let j = 0; j < 9; j++) { const u = j / 9; dot(Math.sin(rot) * s * 0.2 * u + (j % 2 ? 1 : -1) * s * 0.14, s * 0.55 - u * s * 1.2, s * 0.13 * (1 - u * 0.4), ['#c27ccc', '#d99ad9', '#a85fb4'][j % 3]); }
        break;
      }
      case 'mushroom': {
        const red = b.seed % 1 < 0.2, cap = red ? '#c8302a' : ['#b8662e', '#9c5a2c', '#c98a4a'][Math.floor(b.seed) % 3];
        g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(x - s * 0.16, y + s * 0.5); g.quadraticCurveTo(x - s * 0.1, y, x - s * 0.12, y - s * 0.2); g.lineTo(x + s * 0.12, y - s * 0.2); g.quadraticCurveTo(x + s * 0.1, y, x + s * 0.16, y + s * 0.5); g.fill();
        const gr = g.createRadialGradient(x - s * 0.2, y - s * 0.5, s * 0.05, x, y - s * 0.25, s * 0.7); gr.addColorStop(0, mixHex(cap, '#ffffff', 0.3)); gr.addColorStop(1, mixHex(cap, '#000000', 0.25));
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y - s * 0.22, s * 0.6, s * 0.42, 0, Math.PI, TAU); g.quadraticCurveTo(x, y - s * 0.08, x - s * 0.6, y - s * 0.22); g.fill();
        if (red) for (let j = 0; j < 5; j++) dot(Math.cos(j * 1.3 + 3.3) * s * 0.35, -s * 0.35 - Math.abs(Math.sin(j * 1.3)) * s * 0.15, s * 0.06, '#f6f0e6');
        break;
      }
      case 'mustard': for (let j = 0; j < 5; j++) {   // a head of little four-petalled flowers
        const a = j * 2.4 + rot, d = Math.sqrt(j / 5) * s * 0.75, fx = Math.cos(a) * d, fy = Math.sin(a) * d;
        for (let q = 0; q < 4; q++) { g.fillStyle = q % 2 ? '#f6d630' : '#efc71e'; g.beginPath(); g.ellipse(x + fx + Math.cos(q * 1.571 + rot) * s * 0.2, y + fy + Math.sin(q * 1.571 + rot) * s * 0.2, s * 0.2, s * 0.13, q * 1.571 + rot, 0, TAU); g.fill(); }
        dot(fx, fy, s * 0.08, '#c9921a');
      } break;
      case 'marigold': {   // a ruffled pompom, orange or yellow
        const yel = b.seed % 1 < 0.35, cols = yel ? ['#f2b81a', '#f7cc2e', '#fadc5a'] : ['#e5730c', '#f08c1a', '#f6a832'];
        [1, 0.74, 0.48].forEach((k, i) => petals(13, s * k, s * 0.3 * k, cols[i], mixHex(cols[i], '#8a3a06', 0.35), true, rot + i * 0.24));
        dot(0, 0, s * 0.16, yel ? '#d99a12' : '#c25a08');
        break;
      }
      case 'palash': {   // flame-of-the-forest: a dark twig with curved orange claws coming off it, each from a velvet calyx
        const tw = rot * 0.3 - 0.4, ux = Math.cos(tw), uy = Math.sin(tw);
        g.strokeStyle = '#3a2a1e'; g.lineWidth = Math.max(0.8, s * 0.09); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - ux * s, y - uy * s); g.lineTo(x + ux * s, y + uy * s); g.stroke();
        for (let j = 0; j < 4; j++) {
          const u = -0.8 + j * 0.5, side = j % 2 ? 1 : -1;
          g.save(); g.translate(x + ux * s * u, y + uy * s * u); g.rotate(tw + side * 1.1 + Math.PI / 2); g.scale(side * s / 9, s / 9);
          const gr = g.createLinearGradient(0, 0, 6, 8); gr.addColorStop(0, '#f2862e'); gr.addColorStop(1, '#e0441a');
          g.fillStyle = gr; g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(4, -2.5, 8, 1, 7, 8); g.bezierCurveTo(5.6, 4.2, 3, 2, -0.4, 1.4); g.closePath(); g.fill();
          g.fillStyle = '#4a3a24'; g.beginPath(); g.ellipse(0, 0.2, 1.5, 1.8, 0, 0, TAU); g.fill();
          g.restore();
        }
        break;
      }
      case 'gulmohar': {   // five scarlet petals, one of them streaked white and gold
        petals(5, s, s * 0.6, '#e33a28', '#b8231a', false);
        g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#f6ead0'; g.beginPath(); g.ellipse(s * 0.55, 0, s * 0.42, s * 0.3, 0, 0, TAU); g.fill();
        g.strokeStyle = '#d8302a'; g.lineWidth = Math.max(0.5, s * 0.05); for (const o of [-0.12, 0, 0.12]) { g.beginPath(); g.moveTo(s * 0.2, 0); g.lineTo(s * 0.85, s * o * 2); g.stroke(); }
        g.restore();
        for (let j = 0; j < 7; j++) { const a = rot + 0.5 + j * 0.75; g.strokeStyle = '#8a2a18'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7); g.stroke(); dot(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7, s * 0.05, '#5a1a0c'); }
        break;
      }
      case 'amaltas': for (let j = 0; j < 4; j++) {   // golden shower: a hanging string of cupped yellow flowers
        g.save(); g.translate(Math.sin(rot) * s * 0.25 * j, (j - 1.5) * s * 0.42);
        petals(5, s * 0.42, s * 0.3, j % 2 ? '#f7d23a' : '#f2c21e', '#d99e10', false, rot + j);
        g.restore(); dot(Math.sin(rot) * s * 0.25 * j, (j - 1.5) * s * 0.42, s * 0.07, '#b8820e');
      } break;
      case 'balsam': petals(5, s, s * 0.56, '#ea5c9e', '#b32f6c', true); dot(0, 0, s * 0.22, '#f8e2ee'); dot(0, 0, s * 0.1, '#e8b830'); break;
      case 'parijat': petals(6, s, s * 0.42, '#fcfaf4', '#efe4d6'); dot(0, 0, s * 0.24, '#ef7c14'); dot(-s * 0.05, -s * 0.06, s * 0.09, '#f7a64a'); break;
      case 'berry': {
        for (let j = 0; j < 3; j++) { g.save(); g.translate(x, y); g.rotate(rot + j * 2.1); g.fillStyle = ['#1f4a22', '#2a5e2a', '#183c1a'][j]; g.beginPath(); g.ellipse(s * 0.55, 0, s * 0.55, s * 0.26, 0, 0, TAU); g.fill(); g.restore(); }
        for (let j = 0; j < 3; j++) { const a = rot + j * 2.3 + 1, bx = Math.cos(a) * s * 0.25, by = Math.sin(a) * s * 0.25; dot(bx, by, s * 0.28, '#c41f26'); dot(bx - s * 0.08, by - s * 0.09, s * 0.08, 'rgba(255,230,230,0.85)'); }
        break;
      }
    }
  }

  // the living things that depend on the season and hour: spore stalks, dew, fireflies, light, and the visitors
  extras(fresh) {
    const { season, time, wx } = this.look, r = rngOf(Math.round(this.W * 5 + this.H) + 2), W = this.W, H = this.H;
    const mids = rb => rb.pts.map((_, j) => [(rb.L[j][0] + rb.R[j][0]) / 2, (rb.L[j][1] + rb.R[j][1]) / 2]).filter((_, j) => j % 7 === 0);
    const spots = [...this.balls.map(b => [b.x + (r() - 0.5) * b.rad, b.y + (r() - 0.5) * b.rad]), ...this.ribbons.flatMap(mids)].filter(([x, y]) => x > 0 && x < W && y > 0 && y < H && !this.inCalm(x, y, 1.05));
    const n = { plum: 80, sakura: 80, spring: 80, summer: 45, monsoon: 60, postmonsoon: 45, autumn: 30, hot: 20, cool: 25 }[season] || 0, young = season === 'plum' || season === 'sakura' || season === 'spring' || season === 'monsoon';
    this.stalks = spots.length ? Array.from({ length: n }, () => {
      const [x, y] = spots[Math.floor(r() * spots.length)];
      return { x, y, len: 9 + r() * 10, lean: 0.5 + (r() - 0.5) * 0.6, ph: r() * TAU, young: young ? r() < 0.5 : false, rust: season === 'autumn' || season === 'hot', bend: 0 };
    }) : [];
    this.dew = [];
    for (let i = 0; i < 2000 && this.dew.length < 220; i++) { const x = r() * W, y = r() * H; if (this.onMoss(x, y)) this.dew.push({ x, y, rad: 1 + r() * 1.8, need: r(), ph: r() * TAU, on: 0 }); }   // beads on the moss, not the board
    this.flies = (season === 'summer' || season === 'hot' || season === 'monsoon') && time === 'night' && (wx === 'clear' || wx === 'cloudy' || wx === 'haze') ? Array.from({ length: 16 }, () => ({ x: r() * W, y: r() * H, vx: 0, vy: 0, ph: r() * TAU, period: 2.4 + r() * 2.4 })) : [];
    this.dapples = Array.from({ length: 7 }, () => ({ cx: r(), cy: r(), ax: 0.08 + r() * 0.12, ay: 0.06 + r() * 0.1, fx: 0.01 + r() * 0.015, fy: 0.008 + r() * 0.012, ph: r() * TAU, s: 0.12 + r() * 0.14 }));
    // shafts of sun slanting in from the upper left, and the motes turning in them
    this.shafts = Array.from({ length: 4 }, (_, i) => ({ at: -0.15 + i * 0.3 + r() * 0.16, w: 0.05 + r() * 0.07, ph: r() * TAU, rate: 0.12 + r() * 0.1 }));
    this.motes = Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * H, vx: 0, vy: 0, s: 0.5 + r() * 1.1, ph: r() * TAU }));
    // the moss's own faint light at night, in clusters on the ribbons and balls, and round the mushrooms
    this.lum = [];
    if (time === 'night' && spots.length) {
      for (let c = 0; c < 16; c++) {
        const [cx, cy] = spots[Math.floor(r() * spots.length)], gold = r() < 0.3;
        for (let i = 0; i < 9 + r() * 12; i++) { const a = r() * TAU, d = Math.sqrt(r()) * this.M * 0.035; this.lum.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, rad: 0.8 + r() * 1.6, ph: r() * TAU, gold }); }
      }
      for (const b of this.blooms) if (b.kind === 'mushroom') this.lum.push({ x: b.x, y: b.y - b.size * 0.25, rad: b.size * 0.5, ph: r() * TAU, gold: false, cap: true });
    }
    // mist lying in drifts at dawn
    this.wisps = time === 'dawn' && wx !== 'rain' && wx !== 'storm' && wx !== 'dust' ? Array.from({ length: 6 }, () => ({ x: r() * W, y: H * (0.2 + r() * 0.7), w: this.M * (0.5 + r() * 0.6), h: this.M * (0.08 + r() * 0.08), v: 4 + r() * 6, a: 0.1 + r() * 0.1 })) : [];
    this.grit = wx === 'dust' ? Array.from({ length: 110 }, () => ({ x: r() * W, y: r() * H, s: 0.5 + r() * 1.3, v: 0.6 + r() * 0.8 })) : [];
    // the visitors: a new layout seats them afresh where they belong; otherwise they come and go by themselves
    if (fresh) { this.critters = []; this.populate(true); }
  }

  /* ---------- visitors ---------- */

  // how many of each kind belong here now
  wanted() {
    const { season, time, wx } = this.look, fine = wx === 'clear' || wx === 'cloudy' || wx === 'haze', out = {};
    if (season === 'monsoon' && wx !== 'dust' && wx !== 'snow') out.snail = wx === 'rain' || wx === 'storm' || time === 'night' ? 3 : 2;   // snails come out in the monsoon, rain or not
    if (!fine) return out;
    if (time === 'night') { if (season !== 'winter' && season !== 'plum' && season !== 'cool') out.moth = wx === 'clear' ? 3 : 1; return out; }
    for (const [kind, n] of Object.entries(VISITORS[season] || {})) {
      let m = time === 'day' ? n : Math.ceil(n / 2);
      if ((wx === 'cloudy' || wx === 'haze') && kind !== 'lady') m = Math.max(0, m - 1);
      if (m) out[kind] = m;
    }
    return out;
  }
  // bring visitors in (or seat them all, for a fresh layout) and send extras away
  populate(seat) {
    const want = this.wanted(), have = {};
    for (const c of this.critters) if (c.state !== 'leave') have[c.kind] = (have[c.kind] || 0) + 1;
    for (const kind of new Set([...Object.keys(want), ...Object.keys(have)])) {
      let d = (want[kind] || 0) - (have[kind] || 0);
      for (; d > 0; d--) { this.critters.push(this.spawn(kind, seat)); if (!seat) break; }   // newcomers arrive one at a time
      for (; d < 0; d++) { const c = this.critters.find(o => o.kind === kind && o.state !== 'leave'); if (c) this.leave(c); }
    }
  }
  spawn(kind, seat) {
    const r = this.r, W = this.W, H = this.H, M = this.M, species = BUTTERFLIES[this.look.season] || [];
    const c = { kind, ph: r() * TAU, flap: r() * TAU, open: 1, heading: -Math.PI / 2, timer: 1 + r() * 4, state: 'fly', x: 0, y: 0, tx: 0, ty: 0, perch: null };
    c.size = M * { butterfly: 0.032, moth: 0.02, bee: 0.017, hover: 0.014, dragon: 0.06, lady: 0.0068, snail: 0.019 }[kind] * (0.85 + r() * 0.3);
    if (kind === 'butterfly') c.species = species[Math.floor(r() * species.length)] || 'white';
    if (kind === 'dragon') { const list = DRAGON_FOR[this.look.season] || ['emperor']; c.species = list[Math.floor(r() * list.length)]; }
    if (kind === 'lady' || kind === 'snail') {   // ladybirds and snails are already somewhere on the moss; a newcomer fades in
      c.trail = [];
      const b = this.balls.filter(o => !this.inCalm(o.x, o.y, 1.1));
      const s = b[Math.floor(r() * b.length)] || { x: W * 0.15, y: H * 0.8 };
      return Object.assign(c, { x: s.x, y: s.y, state: 'crawl', heading: r() * TAU, fade: seat ? 1 : 0 });
    }
    if (seat) {
      const p = kind === 'butterfly' || kind === 'bee' ? this.freePerch(c, kind === 'bee') : null;
      if (p) { Object.assign(c, { x: p.x, y: p.y, state: 'rest', perch: p, heading: -Math.PI / 2 + (r() - 0.5) * 0.9, timer: 2 + r() * 8 }); p.busy = c; }
      else { const [x, y] = this.openSpot(); Object.assign(c, { x, y, tx: x, ty: y, state: kind === 'hover' || kind === 'dragon' ? 'hover' : 'fly' }); if (c.state === 'fly') this.target(c); }
    } else {
      const side = Math.floor(r() * 4), m = 40;
      c.x = side === 0 ? -m : side === 1 ? W + m : r() * W; c.y = side === 2 ? -m : side === 3 ? H + m : r() * H;
      this.target(c);
    }
    return c;
  }
  openSpot() {
    const r = this.r;
    for (let i = 0; i < 40; i++) { const x = 40 + r() * (this.W - 80), y = 40 + r() * (this.H - 80); if (!this.inCalm(x, y, 1.1)) return [x, y]; }
    return [this.W * 0.15, this.H * 0.8];
  }
  freePerch(c, flowersOnly) {
    const r = this.r, list = this.perches.filter(p => !p.busy && (!flowersOnly || p.flower));
    if (!list.length) return null;
    if (c.kind === 'bee' && c.x) { list.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)); return list[Math.floor(r() * Math.min(4, list.length))]; }
    return list[Math.floor(r() * list.length)];
  }
  // choose where to go next
  target(c) {
    if (c.perch) { c.perch.busy = null; c.perch = null; }
    const r = this.r;
    if (c.kind === 'moth') {   // moths come to the light of the clock
      const cr = this.clockRect?.();
      if (cr && cr.width) { const a = r() * TAU; c.tx = cr.left + cr.width / 2 + Math.cos(a) * cr.width * 0.6; c.ty = cr.top + cr.height / 2 + Math.sin(a) * cr.height * 0.9; }
      else [c.tx, c.ty] = this.openSpot();
      c.state = 'fly'; return;
    }
    const tips = c.kind === 'dragon' && r() < 0.55 ? this.tips.filter(q => !q.busy) : [];
    const p = (c.kind === 'butterfly' || c.kind === 'bee') && r() < 0.85 ? this.freePerch(c, c.kind === 'bee') : tips.length ? tips[Math.floor(r() * tips.length)] : null;
    if (p) { c.perch = p; p.busy = c; c.tx = p.twig ? p.x - Math.cos(p.ang) * c.size * 0.12 : p.x; c.ty = p.twig ? p.y - Math.sin(p.ang) * c.size * 0.12 : p.y; }
    else if (c.kind === 'hover' || c.kind === 'dragon') {
      const a = r() * TAU, d = this.M * (c.kind === 'dragon' ? 0.25 + r() * 0.35 : 0.06 + r() * 0.14);
      c.tx = Math.max(30, Math.min(this.W - 30, c.x + Math.cos(a) * d)); c.ty = Math.max(30, Math.min(this.H - 30, c.y + Math.sin(a) * d));
      if (this.inCalm(c.tx, c.ty, 0.9) && r() < 0.7) [c.tx, c.ty] = this.openSpot();
    } else [c.tx, c.ty] = this.openSpot();
    c.state = c.kind === 'hover' || c.kind === 'dragon' ? 'dart' : 'fly';
  }
  leave(c) {
    if (c.perch) { c.perch.busy = null; c.perch = null; }
    if (crawls(c)) { c.state = 'leave'; return; }
    const W = this.W, H = this.H, m = 80, opts = [[-m, c.y], [W + m, c.y], [c.x, -m], [c.x, H + m]];
    opts.sort((a, b) => Math.hypot(a[0] - c.x, a[1] - c.y) - Math.hypot(b[0] - c.x, b[1] - c.y));
    [c.tx, c.ty] = opts[0]; c.state = 'leave';
  }
  flee(c, from) {
    if (c.perch) { c.perch.busy = null; c.perch = null; }
    const dx = c.x - from[0], dy = c.y - from[1], d = Math.hypot(dx, dy) || 1, go = this.M * 0.28;
    c.tx = Math.max(30, Math.min(this.W - 30, c.x + (dx / d) * go)); c.ty = Math.max(30, Math.min(this.H - 30, c.y + (dy / d) * go));
    c.state = c.kind === 'hover' || c.kind === 'dragon' ? 'dart' : 'flee'; c.timer = 1.2;
  }

  stepCritters(dt) {
    const t = this.t, M = this.M, W = this.W, H = this.H, r = this.r, p = this.pointer;
    if ((this.census -= dt) <= 0) { this.census = 2.5; this.populate(false); }
    const threat = c => {
      let best = null, bd = Infinity;
      if (p.on && t - p.lastMove < 1.5) { const d = Math.hypot(p.x - c.x, p.y - c.y); if (d < bd) { bd = d; best = [p.x, p.y]; } }
      if (this.scare && t - this.scare.t < 0.6) { const d = Math.hypot(this.scare.x - c.x, this.scare.y - c.y) * 0.6; if (d < bd) { bd = d; best = [this.scare.x, this.scare.y]; } }
      return [bd, best];
    };
    for (const c of this.critters) {
      if (crawls(c)) {   // ladybirds and snails crawl, pause, and turn back from the edges and the pool
        if (c.state === 'leave') { c.fade -= dt * 0.5; if (c.fade <= 0) c.gone = true; continue; }
        c.fade = Math.min(1, c.fade + dt * 0.5);
        c.timer -= dt;
        if (c.timer < 0) { c.state = c.state === 'crawl' ? 'pause' : 'crawl'; c.timer = c.state === 'crawl' ? 3 + r() * 6 : 1 + r() * 3; }
        if (c.state === 'crawl') {
          let turn = Math.sin(t * 0.7 + c.ph) * 0.9;
          const ax = c.x + Math.cos(c.heading) * 30, ay = c.y + Math.sin(c.heading) * 30;
          if (ax < 20 || ax > W - 20 || ay < 20 || ay > H - 20 || this.inCalm(ax, ay, 1.02) || !this.onMoss(ax, ay)) turn += 2.5;
          c.heading += turn * dt;
          const v = M * (c.kind === 'snail' ? 0.0035 : 0.014); c.x += Math.cos(c.heading) * v * dt; c.y += Math.sin(c.heading) * v * dt;
          if (c.kind === 'snail' && (!c.trail.length || Math.hypot(c.x - c.trail[c.trail.length - 2], c.y - c.trail[c.trail.length - 1]) > 3)) { c.trail.push(c.x, c.y); if (c.trail.length > 240) c.trail.splice(0, 2); }
        }
        continue;
      }
      const [fd, from] = threat(c), shy = { butterfly: 110, moth: 50, bee: 60, hover: 90, dragon: 140 }[c.kind];
      if (fd < shy && c.state !== 'leave' && c.state !== 'flee' && c.state !== 'dart') this.flee(c, from);
      if (c.state === 'rest') {   // settled: wings open and close slowly; bees potter about the flower
        c.timer -= dt;
        c.open = c.kind === 'butterfly' ? 0.62 + 0.38 * Math.sin(t * 1.3 + c.ph) : 1;
        if (c.kind === 'bee' && c.perch) { c.x = c.perch.x + Math.sin(t * 1.9 + c.ph) * 2.5; c.y = c.perch.y + Math.cos(t * 1.4 + c.ph) * 1.8; c.heading += Math.sin(t * 0.8 + c.ph) * dt * 1.4; }
        if (c.timer < 0) this.target(c);
        continue;
      }
      if (c.state === 'hover') {   // hoverflies and dragonflies hang in the air, then dart
        c.timer -= dt; c.flap += dt * TAU * 30;
        c.hx = Math.sin(t * 21 + c.ph) * 0.6; c.hy = Math.cos(t * 17 + c.ph) * 0.6;
        if (c.timer < 0) this.target(c);
        continue;
      }
      const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
      if (c.kind === 'butterfly' || c.kind === 'moth') {   // fluttering, wandering, bobbing with each beat
        c.flap += dt * TAU * (c.kind === 'moth' ? 12 : 8.5);
        c.open = 0.12 + 0.88 * Math.abs(Math.cos(c.flap));
        const want = Math.atan2(dy, dx) + (d > 50 ? Math.sin(t * 1.9 + c.ph) * (c.kind === 'moth' ? 1.4 : 0.9) : 0);
        c.heading += angDiff(want, c.heading) * Math.min(1, dt * (d < 50 ? 7 : 2.6));
        const v = M * (c.kind === 'moth' ? 0.09 : 0.11) * (c.state === 'flee' ? 2.2 : 1) * (d < 50 ? Math.max(0.35, d / 50) : 1);
        c.x += Math.cos(c.heading) * v * dt; c.y += Math.sin(c.heading) * v * dt + Math.cos(c.flap) * 16 * dt;
      } else {   // bees weave; hoverflies and dragonflies go straight and quick
        c.flap += dt * TAU * 30;
        const fast = c.kind === 'dragon' ? 0.9 : c.kind === 'hover' ? 0.6 : 0.17, want = Math.atan2(dy, dx) + (c.kind === 'bee' && d > 30 ? Math.sin(t * 5 + c.ph) * 0.5 : 0);
        if (c.kind === 'bee') c.heading += angDiff(want, c.heading) * Math.min(1, dt * 6);
        else if (d > 2) c.heading += angDiff(want, c.heading) * Math.min(1, dt * 14);
        const v = M * fast * (c.state === 'flee' ? 1.8 : 1) * (d < 40 ? Math.max(0.2, d / 40) : 1), go = c.kind === 'bee' ? c.heading : want;
        c.x += Math.cos(go) * v * dt; c.y += Math.sin(go) * v * dt;
      }
      if (c.state === 'leave') { if (c.x < -60 || c.x > W + 60 || c.y < -60 || c.y > H + 60) c.gone = true; continue; }
      if (c.state === 'flee') { c.timer -= dt; if (c.timer < 0) this.target(c); continue; }
      if (d < 4) {
        if (c.perch) { c.state = 'rest'; c.x = c.tx; c.y = c.ty; c.timer = c.kind === 'bee' ? 1.5 + r() * 3.5 : 3 + r() * 8; if (c.kind === 'butterfly') c.heading = -Math.PI / 2 + (r() - 0.5) * 0.9; if (c.perch.twig) c.heading = c.perch.ang; }
        else if (c.kind === 'hover' || c.kind === 'dragon') { c.state = 'hover'; c.timer = c.kind === 'dragon' ? 0.8 + r() * 2.5 : 1 + r() * 2.5; }
        else this.target(c);
      }
    }
    this.critters = this.critters.filter(c => !c.gone);
  }

  // a visitor: a soft shadow on the moss (further off while flying), then the creature, seen from above
  drawCritter(g, c) {
    const flying = c.state !== 'rest' && !crawls(c), s = c.size, x = c.x + (c.hx || 0), y = c.y + (c.hy || 0);
    const off = flying ? 10 : 2, sr = s * (c.kind === 'butterfly' || c.kind === 'moth' ? 0.7 * Math.max(0.35, c.open) : c.kind === 'dragon' ? 0.45 : 0.6);
    g.globalAlpha = c.fade ?? 1;
    const sh = g.createRadialGradient(x + off, y + off * 1.3, 0, x + off, y + off * 1.3, sr * 1.4);
    sh.addColorStop(0, `rgba(0,14,0,${flying ? 0.22 : 0.4})`); sh.addColorStop(1, 'rgba(0,14,0,0)');
    g.fillStyle = sh; g.fillRect(x + off - sr * 1.4, y + off * 1.3 - sr * 1.4, sr * 2.8, sr * 2.8);
    g.save(); g.translate(x, y); g.rotate(c.heading + Math.PI / 2);
    if (c.kind === 'butterfly' || c.kind === 'moth') this.butterfly(g, c);
    else if (c.kind === 'bee') this.bee(g, c, flying);
    else if (c.kind === 'hover') this.hoverfly(g, c, flying);
    else if (c.kind === 'dragon') this.dragonfly(g, c, flying);
    else if (c.kind === 'snail') this.snail(g, c);
    else this.ladybird(g, c);
    g.restore();
    g.globalAlpha = 1;
  }
  // the wings of a species, painted once at the size it flies
  wing(sp) {
    return this.wingCache[sp] || (this.wingCache[sp] = wingSprite(sp, this.wingPx()));
  }
  wingPx() { return (this.M * 0.032 * 1.15 * this.k * 1.4) / 100; }   // a little finer than the largest butterfly needs
  butterfly(g, c) {
    const s = c.size, sp = c.kind === 'moth' ? 'moth' : c.species, img = this.wing(sp), u = s / 100;
    // the wings: they fold up over the back as they beat, so from above they narrow
    for (const side of [-1, 1]) {
      g.save(); g.scale(side * c.open, 1);
      g.drawImage(img, 0, -105 * u, (img.width / this.wingPx()) * u, (img.height / this.wingPx()) * u);
      g.restore();
    }
    // the body: a furred thorax, a ringed abdomen, the head and its clubbed antennae
    const dark = sp === 'moth' ? '#7a6c55' : '#211c19', lite = sp === 'moth' ? '#b3a283' : '#5a4e44';
    const ab = g.createLinearGradient(-s * 0.07, 0, s * 0.07, 0); ab.addColorStop(0, dark); ab.addColorStop(0.45, lite); ab.addColorStop(1, dark);
    g.fillStyle = ab; g.beginPath(); g.ellipse(0, s * 0.26, s * 0.06, s * 0.34, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = Math.max(0.4, s * 0.012);
    for (let i = 1; i < 6; i++) { const y = s * (0.02 + i * 0.09); g.beginPath(); g.moveTo(-s * 0.05, y); g.lineTo(s * 0.05, y); g.stroke(); }
    const th = g.createRadialGradient(-s * 0.03, -s * 0.12, 0, 0, -s * 0.08, s * 0.13); th.addColorStop(0, lite); th.addColorStop(1, dark);
    g.fillStyle = th; g.beginPath(); g.ellipse(0, -s * 0.08, s * 0.1, s * 0.16, 0, 0, TAU); g.fill();
    g.fillStyle = dark; g.beginPath(); g.arc(0, -s * 0.3, s * 0.075, 0, TAU); g.fill();
    g.strokeStyle = dark; g.lineWidth = Math.max(0.5, s * 0.022);
    for (const side of [-1, 1]) {
      if (sp === 'moth') { g.beginPath(); g.moveTo(side * s * 0.03, -s * 0.34); g.quadraticCurveTo(side * s * 0.2, -s * 0.5, side * s * 0.34, -s * 0.52); g.stroke(); continue; }
      g.beginPath(); g.moveTo(side * s * 0.02, -s * 0.36); g.quadraticCurveTo(side * s * 0.1, -s * 0.7, side * s * 0.26, -s * 0.86); g.stroke();
      g.fillStyle = dark; g.beginPath(); g.ellipse(side * s * 0.27, -s * 0.875, s * 0.028, s * 0.045, side * 0.6, 0, TAU); g.fill();
    }
  }
  bee(g, c, flying) {
    const L = c.size;
    // wings: a blur of beats in flight, folded back at rest
    g.fillStyle = flying ? 'rgba(235,240,250,0.32)' : 'rgba(235,240,250,0.6)';
    for (const side of [-1, 1]) for (const a of flying ? [0.5, 1.2] : [0.35]) { g.beginPath(); g.ellipse(side * L * 0.28, -L * 0.02, L * 0.34, L * 0.15, side * (Math.PI / 2 - a), 0, TAU); g.fill(); }
    const ab = new Path2D(); ab.ellipse(0, L * 0.22, L * 0.22, L * 0.34, 0, 0, TAU);
    g.fillStyle = '#d99a2a'; g.fill(ab);
    g.save(); g.clip(ab); g.fillStyle = '#2e2010'; for (const yy of [0.12, 0.3, 0.48]) g.fillRect(-L, L * yy, L * 2, L * 0.08); g.restore();
    g.fillStyle = '#8a5e28'; g.beginPath(); g.arc(0, -L * 0.1, L * 0.17, 0, TAU); g.fill();
    g.fillStyle = '#2a1e10'; g.beginPath(); g.arc(0, -L * 0.3, L * 0.11, 0, TAU); g.fill();
  }
  hoverfly(g, c, flying) {
    const L = c.size;
    g.fillStyle = flying ? 'rgba(235,240,250,0.3)' : 'rgba(235,240,250,0.55)';
    for (const side of [-1, 1]) for (const a of flying ? [0.4, 1.1] : [0.5]) { g.beginPath(); g.ellipse(side * L * 0.3, 0, L * 0.36, L * 0.13, side * (Math.PI / 2 - a), 0, TAU); g.fill(); }
    const ab = new Path2D(); ab.ellipse(0, L * 0.2, L * 0.17, L * 0.34, 0, 0, TAU);
    g.fillStyle = '#f0c232'; g.fill(ab);
    g.save(); g.clip(ab); g.fillStyle = '#1e1a12'; for (const yy of [0.02, 0.2, 0.38]) g.fillRect(-L, L * yy, L * 2, L * 0.09); g.restore();
    g.fillStyle = '#3e3220'; g.beginPath(); g.arc(0, -L * 0.1, L * 0.15, 0, TAU); g.fill();
    g.fillStyle = '#8a3a1c'; g.beginPath(); g.arc(0, -L * 0.28, L * 0.13, 0, TAU); g.fill();
  }
  dragonfly(g, c, flying) {
    const L = c.size, [thx, abd, eye, amber] = DRAGONS[c.species] || DRAGONS.emperor, px = (this.M * 0.06 * 1.15 * this.k * 0.6) / 100;
    const key = 'dw' + amber, W2 = this.wingCache[key] || (this.wingCache[key] = [dragonWing(px, false, amber), dragonWing(px, true, amber)]);
    // four wings, the hind ones broader at the root; in the air they blur into a shimmer, at rest they lie flat
    for (const [yy, img, sweep, len] of [[-0.16, W2[0], 0.06, 0.5], [-0.07, W2[1], -0.14, 0.47]]) for (const side of [-1, 1]) {
      for (const jit of flying ? [-0.16, 0.05, 0.2] : [0]) {
        g.save(); g.translate(0, L * yy); g.rotate(side > 0 ? -sweep - jit : Math.PI + sweep + jit); if (side < 0) g.scale(1, -1);
        g.globalAlpha = (c.fade ?? 1) * (flying ? 0.5 : 1);
        const sc = (L * len) / 100 / px; g.drawImage(img, -px * sc, -8 * px * sc, img.width * sc, img.height * sc);
        g.restore();
      }
    }
    g.globalAlpha = c.fade ?? 1;
    // the abdomen: ten metallic segments, ringed, tapering to the claspers
    for (let i = 9; i >= 0; i--) {
      const y0 = L * (0.02 + i * 0.058), wid = L * (0.034 - i * 0.0014) * (i < 2 ? 1.25 : 1);
      const gr = g.createLinearGradient(-wid, 0, wid, 0); gr.addColorStop(0, mixHex(abd, '#000000', 0.45)); gr.addColorStop(0.42, mixHex(abd, '#ffffff', 0.3)); gr.addColorStop(1, mixHex(abd, '#000000', 0.5));
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, y0 + L * 0.029, wid, L * 0.034, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(10,14,20,0.55)'; g.fillRect(-wid * 0.9, y0 + L * 0.052, wid * 1.8, L * 0.008);
    }
    g.fillStyle = mixHex(abd, '#000000', 0.5); g.beginPath(); g.moveTo(-L * 0.02, L * 0.6); g.lineTo(0, L * 0.66); g.lineTo(L * 0.02, L * 0.6); g.fill();
    // the thorax with its stripes, and the great eyes
    const tg = g.createRadialGradient(-L * 0.03, -L * 0.16, 0, 0, -L * 0.12, L * 0.09); tg.addColorStop(0, mixHex(thx, '#ffffff', 0.25)); tg.addColorStop(1, mixHex(thx, '#000000', 0.35));
    g.fillStyle = tg; g.beginPath(); g.ellipse(0, -L * 0.12, L * 0.058, L * 0.1, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(20,24,20,0.6)'; g.lineWidth = Math.max(0.5, L * 0.01);
    for (const side of [-1, 1]) { g.beginPath(); g.moveTo(side * L * 0.03, -L * 0.2); g.lineTo(side * L * 0.04, -L * 0.05); g.stroke(); }
    for (const side of [-1, 1]) {
      const eg = g.createRadialGradient(side * L * 0.03, -L * 0.27, 0, side * L * 0.035, -L * 0.255, L * 0.055); eg.addColorStop(0, mixHex(eye, '#ffffff', 0.45)); eg.addColorStop(0.6, eye); eg.addColorStop(1, mixHex(eye, '#000000', 0.45));
      g.fillStyle = eg; g.beginPath(); g.arc(side * L * 0.036, -L * 0.255, L * 0.05, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(-L * 0.05, -L * 0.28, L * 0.012, 0, TAU); g.arc(L * 0.025, -L * 0.285, L * 0.01, 0, TAU); g.fill();
  }
  snail(g, c) {
    const s = c.size, creep = Math.sin(this.t * 2 + c.ph) * s * 0.06;
    const body = g.createLinearGradient(-s * 0.4, 0, s * 0.4, 0); body.addColorStop(0, '#6e6250'); body.addColorStop(0.5, '#a39478'); body.addColorStop(1, '#6e6250');
    g.fillStyle = body; g.beginPath(); g.ellipse(0, -s * 0.15 + creep, s * 0.36, s * 1.25, 0, 0, TAU); g.fill();
    g.strokeStyle = '#5a4e3e'; g.lineWidth = Math.max(0.6, s * 0.07);
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * s * 0.12, -s * 1.15 + creep); g.lineTo(k * s * 0.32, -s * 1.7 + creep); g.stroke(); g.fillStyle = '#3a3226'; g.beginPath(); g.arc(k * s * 0.32, -s * 1.7 + creep, s * 0.09, 0, TAU); g.fill(); }
    const sh = g.createRadialGradient(-s * 0.25, s * 0.05, s * 0.05, 0, s * 0.3, s * 0.8); sh.addColorStop(0, '#d9a868'); sh.addColorStop(0.6, '#a2672e'); sh.addColorStop(1, '#5e3a1a');
    g.fillStyle = sh; g.beginPath(); g.arc(0, s * 0.3, s * 0.72, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,34,14,0.75)'; g.lineWidth = Math.max(0.6, s * 0.08); g.beginPath();
    for (let a = 0; a < 13; a += 0.25) { const rr = s * 0.66 * (1 - a / 14), px = Math.cos(a + c.ph) * rr, py = s * 0.3 + Math.sin(a + c.ph) * rr; a ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
    g.fillStyle = 'rgba(255,245,220,0.5)'; g.beginPath(); g.ellipse(-s * 0.25, s * 0.05, s * 0.18, s * 0.1, -0.6, 0, TAU); g.fill();
  }
  ladybird(g, c) {
    const s = c.size;
    g.fillStyle = '#141210'; g.beginPath(); g.arc(0, -s * 0.85, s * 0.5, Math.PI, TAU); g.lineTo(s * 0.5, -s * 0.7); g.lineTo(-s * 0.5, -s * 0.7); g.fill();
    g.fillStyle = '#f4f0e8'; for (const side of [-1, 1]) { g.beginPath(); g.arc(side * s * 0.28, -s * 0.95, s * 0.12, 0, TAU); g.fill(); }
    const gr = g.createRadialGradient(-s * 0.3, -s * 0.35, s * 0.1, 0, 0, s * 1.05); gr.addColorStop(0, '#f2563a'); gr.addColorStop(1, '#a81c12');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill();
    g.strokeStyle = '#141210'; g.lineWidth = Math.max(0.6, s * 0.1); g.beginPath(); g.moveTo(0, -s); g.lineTo(0, s); g.stroke();
    g.fillStyle = '#141210'; for (const [mx, my, mr] of [[0.45, -0.3, 0.22], [-0.45, -0.3, 0.22], [0.5, 0.4, 0.2], [-0.5, 0.4, 0.2], [0, -0.75, 0.18]]) { g.beginPath(); g.arc(s * mx, s * my, s * mr, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-s * 0.35, -s * 0.45, s * 0.22, s * 0.12, -0.6, 0, TAU); g.fill();
  }

  /** a click mists the moss where it lands, and startles anything nearby */
  pulse(strength = 1, x, y) {
    if (x == null) return;
    const rc = this.canvas.getBoundingClientRect(), px = x - rc.left, py = y - rc.top, R = this.M * 0.13;
    this.cue?.('mist', px / this.W);
    const mg = this.mx.createRadialGradient(px / 10, py / 10, 0, px / 10, py / 10, R / 10);
    mg.addColorStop(0, 'rgba(0,0,0,0.95)'); mg.addColorStop(0.6, 'rgba(0,0,0,0.6)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
    this.mx.globalCompositeOperation = 'source-over'; this.mx.fillStyle = mg; this.mx.fillRect(0, 0, this.mask.width, this.mask.height);
    for (let i = 0; i < 70; i++) { const a = this.r() * TAU, v = 30 + this.r() * 110; this.mist.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, age: 0, life: 0.6 + this.r() * 0.8, rad: 0.7 + this.r() * 1.6 }); }
    this.scare = { x: px, y: py, t: this.t };
    this.sampleIn = 0; this.misted = true;
  }
  thunder() { this.flashV = 1; }

  step(dt, still = false) {
    const L = this.look, t = (this.t += dt), W = this.W, H = this.H, r = this.r, S = SKY[L.wx] || SKY.clear, hour = HOUR[L.time] || HOUR.day;
    this.flashV *= Math.exp(-dt * 5);
    // the whole panel soaks up or dries toward what the weather and hour bring
    const goal = Math.min(1, S.wet + hour.dew);
    this.wet += (goal - this.wet) * (1 - Math.exp(-dt * (goal > this.wet ? 0.5 : 0.05)));
    // misted patches dry slowly, faster in sun
    const dry = (L.wx === 'clear' && L.time !== 'night' ? 0.03 : L.wx === 'cloudy' ? 0.015 : 0.006) * dt;
    this.mx.globalCompositeOperation = 'destination-out'; this.mx.fillStyle = `rgba(0,0,0,${dry.toFixed(4)})`; this.mx.fillRect(0, 0, this.mask.width, this.mask.height); this.mx.globalCompositeOperation = 'source-over';
    if ((this.sampleIn -= dt) <= 0) { this.sampleIn = 0.5; this.wetAt = this.mx.getImageData(0, 0, this.mask.width, this.mask.height).data; this.misted = this.wetAt.some((v, i) => i % 4 === 3 && v > 2); }
    // dew shows where the moss is wet
    for (const d of this.dew) {
      const m = this.wetAt ? this.wetAt[((Math.min(this.mask.height - 1, Math.floor(d.y / 10)) * this.mask.width + Math.min(this.mask.width - 1, Math.floor(d.x / 10))) * 4) + 3] / 255 : 0;
      const want = this.wet + m * (1 - this.wet) > 0.15 + d.need * 0.85 ? 1 : 0;
      d.on += (want - d.on) * (1 - Math.exp(-dt * (want ? 2 : 0.4)));
    }
    for (const p of this.mist) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 3); p.vy *= Math.exp(-dt * 3); }
    this.mist = this.mist.filter(p => p.age < p.life);
    // rain lands in tiny splashes; snow settles and builds up, and melts when it stops
    const rate = { rain: 10, storm: 26 }[L.wx] || 0;
    this.rainAcc += rate * dt;
    while (this.rainAcc >= 1) { this.rainAcc -= 1; if (this.splashes.length < 80) this.splashes.push({ x: r() * W, y: r() * H, age: 0 }); }
    for (const s of this.splashes) s.age += dt;
    this.splashes = this.splashes.filter(s => s.age < 0.35);
    if (L.wx === 'snow') { this.snowAcc += dt * 14; while (this.snowAcc >= 1) { this.snowAcc -= 1; if (this.settled.length < 900) this.settled.push({ x: r() * W, y: r() * H, rad: 0.8 + r() * 1.8, a: 0 }); } }
    for (const f of this.settled) f.a = L.wx === 'snow' ? Math.min(1, f.a + dt * 1.5) : f.a - dt * 0.01;
    this.settled = this.settled.filter(f => f.a > 0);
    // spore stalks sway, and bow away from the pointer
    const p = this.pointer;
    for (const s of this.stalks) {
      let push = 0;
      if (p.on) { const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy); if (d < 70) push = (1 - d / 70) * Math.sign(dx || 1) * 0.9; }
      s.bend += (push - s.bend) * (1 - Math.exp(-dt * 6));
    }
    for (const fl of this.flies) {
      fl.vx = Math.max(-14, Math.min(14, fl.vx + (r() - 0.5) * 40 * dt)); fl.vy = Math.max(-14, Math.min(14, fl.vy + (r() - 0.5) * 40 * dt));
      fl.x = (fl.x + fl.vx * dt + W) % W; fl.y = (fl.y + fl.vy * dt + H) % H;
    }
    // motes turning in the light, spores rising and drifting, mist and grit carried across
    for (const m of this.motes) {
      m.vx = Math.max(-6, Math.min(6, m.vx + (r() - 0.5) * 10 * dt)); m.vy = Math.max(-5, Math.min(5, m.vy + (r() - 0.52) * 10 * dt));
      m.x = (m.x + (m.vx + 2) * dt + W) % W; m.y = (m.y + m.vy * dt + H) % H;
    }
    for (const sp of this.spores) { sp.age += dt; sp.vx += Math.sin(t * 2.3 + sp.ph) * 12 * dt; sp.vx *= Math.exp(-dt * 0.8); sp.vy *= Math.exp(-dt * 0.6); sp.x += sp.vx * dt; sp.y += (sp.vy - 3) * dt; }
    this.spores = this.spores.filter(sp => sp.age < sp.life);
    for (const w of this.wisps) { w.x += w.v * dt; if (w.x - w.w > W) w.x = -w.w; }
    for (const m of this.grit) { m.x += (60 + 40 * Math.sin(t * 0.8 + m.y * 0.01)) * m.v * dt; m.y += 12 * m.v * dt; if (m.x > W + 4) { m.x = -4; m.y = r() * H; } if (m.y > H + 4) m.y = -4; }
    if (!still) this.stepCritters(dt);
  }

  render() {
    const g = this.ctx, L = this.look, W = this.W, H = this.H, t = this.t, k = this.k, S = SKY[L.wx] || SKY.clear, hour = HOUR[L.time] || HOUR.day, night = L.time === 'night';
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(this.dry, 0, 0);
    // wet moss: everywhere as much as the weather says, and more where it was misted
    if (this.wet > 0.06) { g.globalAlpha = this.wet; g.drawImage(this.wetC, 0, 0); g.globalAlpha = 1; }
    if (this.misted) {
      const tx = this.tmp.getContext('2d'); tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, this.tmp.width, this.tmp.height);
      tx.imageSmoothingQuality = 'high'; tx.drawImage(this.mask, 0, 0, this.tmp.width, this.tmp.height);
      tx.globalCompositeOperation = 'source-in'; tx.drawImage(this.wetC, 0, 0);
      g.drawImage(this.tmp, 0, 0);
    }
    g.setTransform(k, 0, 0, k, 0, 0);
    // spore stalks: a thin stem and a capsule
    if (this.stalks.length) {
      g.lineWidth = 1; g.lineCap = 'round';
      for (const s of this.stalks) {
        const a = -Math.PI / 2 + s.lean + Math.sin(t * 1.3 + s.ph) * 0.08 + s.bend, ex = s.x + Math.cos(a) * s.len, ey = s.y + Math.sin(a) * s.len;
        g.strokeStyle = s.young ? '#a9bc4e' : s.rust ? '#b0602a' : '#9a5a32'; g.beginPath(); g.moveTo(s.x, s.y); g.quadraticCurveTo(s.x + Math.cos(a) * s.len * 0.5 + 1.5, s.y + Math.sin(a) * s.len * 0.5, ex, ey); g.stroke();
        g.fillStyle = s.young ? '#c2d05e' : s.rust ? '#c8662a' : '#7a3f22'; g.beginPath(); g.ellipse(ex, ey, 1.4, 2.6, a + Math.PI / 2, 0, TAU); g.fill();
      }
    }
    // dew: a bead with a dark rim and a bright point
    for (const d of this.dew) {
      if (d.on < 0.03) continue;
      const tw = 0.75 + 0.25 * Math.sin(t * 2 + d.ph);
      g.globalAlpha = d.on * 0.5; g.fillStyle = 'rgba(16,36,12,0.9)'; g.beginPath(); g.arc(d.x + 0.4, d.y + 0.5, d.rad, 0, TAU); g.fill();
      g.globalAlpha = d.on * 0.55; g.fillStyle = 'rgba(214,236,214,0.9)'; g.beginPath(); g.arc(d.x, d.y, d.rad * 0.85, 0, TAU); g.fill();
      g.globalAlpha = d.on * tw; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(d.x - d.rad * 0.3, d.y - d.rad * 0.35, d.rad * 0.32, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    for (const s of this.splashes) { const u = s.age / 0.35; g.strokeStyle = `rgba(230,244,236,${(0.7 * (1 - u)).toFixed(3)})`; g.lineWidth = 1; g.beginPath(); g.arc(s.x, s.y, 1.5 + u * 5, 0, TAU); g.stroke(); }
    for (const f of this.settled) { g.fillStyle = `rgba(250,252,255,${(0.9 * f.a).toFixed(3)})`; g.beginPath(); g.arc(f.x, f.y, f.rad, 0, TAU); g.fill(); }
    // the visitors: crawlers and settled ones first, then those in the air
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const c of this.critters) if (c.trail?.length > 4) {   // a snail's silver trail, fading behind it
      const tr = c.trail, n = tr.length / 2;
      for (let i = 1; i < n; i++) { g.strokeStyle = `rgba(226,236,240,${(0.3 * (i / n) * (c.fade ?? 1)).toFixed(3)})`; g.lineWidth = c.size * 0.5; g.beginPath(); g.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); g.lineTo(tr[i * 2], tr[i * 2 + 1]); g.stroke(); }
    }
    for (const c of this.critters) if (c.state === 'rest' || crawls(c)) this.drawCritter(g, c);
    for (const c of this.critters) if (c.state !== 'rest' && !crawls(c)) this.drawCritter(g, c);
    for (const p of this.mist) { const u = p.age / p.life; g.fillStyle = `rgba(240,248,250,${(0.75 * (1 - u)).toFixed(3)})`; g.beginPath(); g.arc(p.x, p.y, p.rad, 0, TAU); g.fill(); }
    // dappled light through leaves overhead, drifting
    const da = S.dapple * (night ? 0 : L.time === 'day' ? 1 : 0.6);
    if (da > 0.02) {
      const dx = this.dap.getContext('2d'), dw = this.dap.width, dh = this.dap.height;
      dx.setTransform(1, 0, 0, 1, 0, 0); dx.clearRect(0, 0, dw, dh);
      for (const b of this.dapples) {
        const x = (b.cx + Math.sin(t * b.fx + b.ph) * b.ax) * dw, y = (b.cy + Math.cos(t * b.fy + b.ph) * b.ay) * dh, rad = b.s * Math.max(dw, dh);
        const gr = dx.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,248,215,0.9)'); gr.addColorStop(1, 'rgba(255,248,215,0)');
        dx.fillStyle = gr; dx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.75 * da; g.drawImage(this.dap, 0, 0, W, H); g.globalAlpha = 1;
    }
    // shafts of sun, stronger in haze, with motes lit where they cross them
    const sa = (S.shafts || 0) * (night ? 0 : L.time === 'day' ? 1 : 0.7);
    if (sa > 0.02) {
      const ang = 0.5, ca = Math.cos(ang), sn = Math.sin(ang), len = Math.hypot(W, H) * 1.1, D = W + H * Math.tan(ang), lit = [];
      g.globalCompositeOperation = 'screen';
      for (const b of this.shafts) {
        const x0 = b.at * D, w = b.w * D, k = sa * (0.55 + 0.45 * Math.sin(t * b.rate + b.ph));
        g.save(); g.translate(x0, -20); g.rotate(-ang); g.globalAlpha = 0.1 * k; g.drawImage(this.shaft, -w, 0, 2 * w, len); g.restore();   // faint: a moss wall hangs indoors
        lit.push([x0, w, k]);
      }
      g.globalCompositeOperation = 'lighter';
      for (const m of this.motes) {
        let a = 0;
        for (const [x0, w, k] of lit) { const u = ((m.x - x0) * ca - (m.y + 20) * sn) / (2 * w); a = Math.max(a, Math.exp(-(u * u) / 0.045) * k); }   // how far across the shaft it is
        if (a < 0.05) continue;
        g.globalAlpha = Math.min(1, a * (0.6 + 0.4 * Math.sin(t * 3 + m.ph))); g.drawImage(this.sprites.sun, m.x - m.s * 3, m.y - m.s * 3, m.s * 6, m.s * 6);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    for (const w of this.wisps) { g.globalAlpha = w.a * (0.8 + 0.2 * Math.sin(t * 0.2 + w.y)); g.drawImage(this.sprites.mist, w.x - w.w / 2, w.y - w.h / 2, w.w, w.h); }
    g.globalAlpha = 1;
    // the hour and the weather
    if (hour.tint) { g.globalCompositeOperation = 'soft-light'; g.fillStyle = hour.tint; g.globalAlpha = hour.a * 2; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (S.shade) { g.globalCompositeOperation = 'multiply'; g.fillStyle = S.shade; g.fillRect(0, 0, W, H); }
    if (night) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#56627c'; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'source-over';
    if (L.wx === 'fog') { g.fillStyle = 'rgba(226,232,228,0.34)'; g.fillRect(0, 0, W, H); }
    if (S.veil) { g.fillStyle = S.veil; g.fillRect(0, 0, W, H); }
    if (this.grit.length) { g.fillStyle = night ? 'rgba(110,94,72,0.4)' : 'rgba(170,128,74,0.55)'; for (const m of this.grit) { g.beginPath(); g.ellipse(m.x, m.y, m.s * 2.4, m.s * 0.7, 0.2, 0, TAU); g.fill(); } }
    // at night the moss glows, brightest where the pointer rests; spores glow as they rise
    const p = this.pointer;
    if (this.lum.length || this.spores.length) {
      g.globalCompositeOperation = 'lighter';
      for (const q of this.lum) {
        const near = p.on ? Math.max(0, 1 - Math.hypot(q.x - p.x, q.y - p.y) / 150) : 0, a = (q.cap ? 0.4 : 0.36) + 0.18 * Math.sin(t * 0.7 + q.ph) + near * 0.6, R = q.rad * (q.cap ? 3.4 : 5.5) * (1 + near * 0.6);
        g.globalAlpha = Math.min(1, a); g.drawImage(q.gold ? this.sprites.gold : this.sprites.green, q.x - R, q.y - R, 2 * R, 2 * R);
      }
      for (const sp of this.spores) {
        const u = sp.age / sp.life, a = Math.min(1, u * 6) * (1 - u), R = sp.s * (night ? 5 : 3);
        g.globalAlpha = a * (night ? 0.9 : 0.7); g.drawImage(night ? this.sprites.green : this.sprites.sun, sp.x - R, sp.y - R, 2 * R, 2 * R);
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    if (this.flies.length) {
      g.globalCompositeOperation = 'lighter';
      for (const fl of this.flies) {
        const on = Math.max(0, Math.sin((t * TAU) / fl.period + fl.ph)) ** 4; if (on < 0.02) continue;
        const gr = g.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, 9); gr.addColorStop(0, `rgba(226,247,140,${(0.9 * on).toFixed(3)})`); gr.addColorStop(1, 'rgba(200,236,110,0)');
        g.fillStyle = gr; g.fillRect(fl.x - 9, fl.y - 9, 18, 18);
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(235,242,255,${(this.flashV * 0.45).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = this.mist.length || this.t - this.pointer.lastMove < 3 || this.flashV > 0.02 || this.critters.some(c => c.state === 'flee' || c.state === 'dart');
      const dt = (now - this.last) / 1000;
      if (dt < (busy ? 1 / 61 : 1 / 31)) return;   // 60 fps while you mist it, move over it, or something darts; 30 otherwise
      this.last = now;
      this.slow = dt > (busy ? 1 / 40 : 1 / 22) ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 20 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): the panel as the weather has left it, the visitors settled. */
  renderStill() {
    this.wet = Math.min(1, (SKY[this.look.wx] || SKY.clear).wet + (HOUR[this.look.time] || HOUR.day).dew);
    for (let i = 0; i < 60; i++) this.step(1 / 30, true);
    for (const d of this.dew) d.on = Math.round(d.on);
    for (const c of this.critters) if (c.kind === 'butterfly' && c.state === 'rest') c.open = 1;
    this.render();
  }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
