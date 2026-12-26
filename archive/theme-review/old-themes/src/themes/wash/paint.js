// Watercolour lake: a shan shui landscape painted in watercolour on cream paper. Jade peaks, round-topped and
// steep-sided, stand in ranks that pale into the mist between them; a waterfall drops down a cliff on the left into the
// lake; on the right a pavilion stands on the rocks under a leaning pine; a boatman poles his canopied boat across water
// that holds their reflections; a flowering branch reaches in from the top corner; the sun is a soft disc of colour.
// The middle of the sky stays open for the clock. Clouds and mist travel, the waterfall falls, the boat drifts.
// The seasons show in the branch and on the ridges, in the temperate year and the Indian one (flame of the forest,
// golden shower, monsoon green, night jasmine after the monsoon).

import { rng, mix, f1, noise1, fbm, bez, taper, polyTaper, defsBuilder, skyOf, quad, moonPath, seamless, airVeil, MAPLE_D } from '../../lib.js';

const FULL = { lit: 1, waxing: true };

export function paint({ time, wx, SW = 1440, season = 'autumn', moon = FULL, south = false }) {
  const W = SW, H = 900, HZ = 640, dx = W - 1440, cx = dx / 2;
  const { sky, fog, storm, haze, dust } = skyOf(wx);
  const night = time === 'night';
  const D = defsBuilder();
  const base = [], sunL = [], glintL = [], cloudsL = [], mistL = [], nearL = [], near2L = [], boatL = [], rodL = [], mist2L = [], branchL = [];

  // paper, sky from the top down, the ranks of peaks far to near, rock, moss, water, the sun, clouds, the figures' ink
  const PAL = {
    dawn:  { paper: '#f7efe7', top: '#e3d5df', low: '#f8dfcc', far: '#c4bfd3', mid: '#9aa1bd', near: '#6f7a9c', deep: '#465072', rock: '#7f809a', moss: '#98a684', water: '#ece0e0', sun: '#f09370', cloud: '#fbe6dc', under: '#d6bccb', warm: '#f3b08e', ink: '#3b384a', mist: '#f8eee9', light: '#ffd29a', robe: '#7f9a8a', roof: '#454356' },
    day:   { paper: '#f6f1e5', top: '#e2eae4', low: '#f6f0e0', far: '#b4cbc1', mid: '#7ea79b', near: '#5a8a7f', deep: '#2e5a54', rock: '#6f8a80', moss: '#7aa266', water: '#eaeee5', sun: '#f2b679', cloud: '#fdfbf5', under: '#cfdcdc', warm: '#f6cf9f', ink: '#2e3937', mist: '#f6f3e9', light: '#ffe2a0', robe: '#6f9a7c', roof: '#3d4548' },
    dusk:  { paper: '#f6eadc', top: '#d6c0cc', low: '#f6cca6', far: '#c2aab6', mid: '#9a8696', near: '#6c5f73', deep: '#463d52', rock: '#7e707c', moss: '#9a9370', water: '#f0d9c4', sun: '#e9683e', cloud: '#f9d2b3', under: '#b78f9c', warm: '#f09a68', ink: '#33283a', mist: '#f5e1d1', light: '#ffc978', robe: '#7a8a76', roof: '#3d3440' },
    night: { paper: '#1c2336', top: '#0f1529', low: '#27324f', far: '#303c5a', mid: '#26314d', near: '#1b2440', deep: '#121a30', rock: '#2b344d', moss: '#2c3b42', water: '#1e2741', sun: '#f3eedb', cloud: '#303a5a', under: '#1a2240', warm: '#3a466a', ink: '#0b0f1e', mist: '#3b4769', light: '#ffc46b', robe: '#2c3a44', roof: '#141a2a' },
  }[time];
  const GREY = { dawn: '#c9c3cb', day: '#c6cbca', dusk: '#bcb1b2', night: '#353b4c' }[time];
  const SNOWG = { dawn: '#ebe6e9', day: '#eceeec', dusk: '#e2d9d6', night: '#4d5569' }[time];
  const HAZEG = { dawn: '#e6d8cf', day: '#e4dccb', dusk: '#e6c6a9', night: '#3a3f52' }[time], DUSTG = { dawn: '#cfa77d', day: '#cba771', dusk: '#bc8d5f', night: '#3c3528' }[time];
  const K = fog ? 0.5 : storm ? 0.62 : dust ? 0.46 : haze ? 0.28 : { clear: 0, cloudy: 0.32, rain: 0.5, snow: 0.42 }[sky];
  const DARK = new Set(['near', 'deep', 'rock', 'ink', 'roof', 'robe']);
  const weathered = (c, dark) => {
    if (!K) return c;
    c = mix(c, sky === 'snow' ? SNOWG : fog ? mix(GREY, '#ecebe6', night ? 0 : 0.45) : dust ? DUSTG : haze ? HAZEG : GREY, dark ? K * 0.5 : K);
    return sky === 'rain' && !night ? mix(c, '#3b4150', storm ? 0.16 : 0.07) : c;
  };
  const C = key => (key === 'sun' || key === 'light' ? PAL[key] : weathered(PAL[key], DARK.has(key)));
  /** A season's colour, in this light and weather. */
  const S = c => weathered(mix(c, PAL.deep, { dawn: 0.25, day: 0, dusk: 0.3, night: 0.75 }[time]), false);
  const mistC = C('mist');

  const FX0 = -300, FW = W + 600;
  D.add(`
    <filter id="wc" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="7" result="gr"/>
      <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.4" result="ga"/>
      <feComposite in="d" in2="ga" operator="in" result="gd"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed="21" result="pool"/>
      <feColorMatrix in="pool" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 0.45" result="pa"/>
      <feComposite in="gd" in2="pa" operator="in" result="pd"/>
      <feGaussianBlur in="d" stdDeviation="3" result="b"/>
      <feComposite in="d" in2="b" operator="out" result="e"/>
      <feColorMatrix in="e" type="matrix" values="0.72 0 0 0 0  0 0.72 0 0 0  0 0 0.72 0 0  0 0 0 0.75 0" result="ed"/>
      <feGaussianBlur in="pd" stdDeviation="0.5" result="body"/>
      <feMerge><feMergeNode in="body"/><feMergeNode in="ed"/></feMerge>
    </filter>
    <filter id="wet" filterUnits="userSpaceOnUse" x="${FX0}" y="-300" width="${FW}" height="1500" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.008" numOctaves="3" seed="31" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="60" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="8"/>
    </filter>
    <filter id="mist" filterUnits="userSpaceOnUse" x="-1000" y="-300" width="${W + 2600}" height="1500">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.012" numOctaves="3" seed="5" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="80" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="18"/>
    </filter>
    <filter id="cloudy" filterUnits="userSpaceOnUse" x="-1000" y="-300" width="${W + 2600}" height="1200" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="4" seed="61" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="34" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="5" result="s"/>
      <feGaussianBlur in="d" stdDeviation="14" result="bb"/>
      <feComposite in="s" in2="bb" operator="out" result="e"/>
      <feColorMatrix in="e" type="matrix" values="0.9 0 0 0 0  0 0.9 0 0 0  0 0 0.9 0 0  0 0 0 0.25 0" result="ed"/>
      <feMerge><feMergeNode in="s"/><feMergeNode in="ed"/></feMerge>
    </filter>
    <filter id="brush" filterUnits="userSpaceOnUse" x="${FX0}" y="-100" width="${FW}" height="1100">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="9" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.45"/>
    </filter>
    <filter id="ripple" filterUnits="userSpaceOnUse" x="${FX0}" y="${HZ - 20}" width="${FW}" height="${H - HZ + 120}">
      <feTurbulence type="fractalNoise" baseFrequency="0.002 0.09" numOctaves="2" seed="13" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.4 3"/>
    </filter>
    <filter id="soft" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300"><feGaussianBlur stdDeviation="1.4"/></filter>
    <filter id="haze" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="glow" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300"><feGaussianBlur stdDeviation="6"/></filter>
    <clipPath id="water"><rect x="-400" y="${HZ}" width="${W + 800}" height="${H - HZ + 20}"/></clipPath>
    <linearGradient id="deepfade" gradientUnits="userSpaceOnUse" x1="0" y1="${HZ}" x2="0" y2="${H}"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="reflfade" maskUnits="userSpaceOnUse" x="-400" y="${HZ}" width="${W + 800}" height="${H - HZ + 20}"><rect x="-400" y="${HZ}" width="${W + 800}" height="${H - HZ + 20}" fill="url(#deepfade)"/></mask>
    <filter id="mottle" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.003" numOctaves="4" seed="12"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.42  0 0 0 0 0.36  -1.5 0 0 0 0.9"/>
    </filter>
    <filter id="tooth" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.12" numOctaves="3" seed="2" result="t"/>
      <feDiffuseLighting in="t" lighting-color="#ffffff" surfaceScale="1.2" result="l"><feDistantLight azimuth="235" elevation="60"/></feDiffuseLighting>
      <feColorMatrix in="l" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -0.33 -0.33 -0.33 0 1"/>
    </filter>`);
  const P2 = p => f1(p[0]) + ',' + f1(p[1]);
  const toD = (pts, bottom) => 'M' + f1(pts[0][0]) + ',' + bottom + ' L' + pts.map(P2).join(' L') + ' L' + f1(pts[pts.length - 1][0]) + ',' + bottom + ' Z';
  const at = (pts, x) => { if (x < pts[0][0] || x > pts[pts.length - 1][0]) return H; for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * ((x - x0) / (x1 - x0 || 1)); } return H; };

  /* ---------- paper and sky ---------- */
  base.push('<rect width="' + W + '" height="' + H + '" fill="' + C('paper') + '"/>');
  base.push('<rect width="' + W + '" height="' + H + '" fill="' + D.lin([[0, C('top'), night ? 1 : 0.75], [0.38, mix(C('top'), C('low'), 0.5), night ? 0.95 : 0.25], [0.66, C('low'), night ? 0.9 : 0.6], [0.72, C('low'), night ? 0.8 : 0.3], [1, C('low'), night ? 0.7 : 0]], 0, 0, 0, H) + '"/>');
  if (sky === 'rain' || sky === 'snow' || fog) {
    const dark = night ? '#141a2c' : mix(GREY, '#4e5262', sky === 'rain' ? (storm ? 0.85 : 0.6) : 0.25);
    base.push('<rect width="' + W + '" height="' + HZ + '" fill="' + D.lin([[0, dark, sky === 'rain' ? 0.7 : 0.35], [0.75, dark, 0.15], [1, dark, 0]], 0, 0, 0, HZ) + '"/>');
  }
  base.push('<rect width="' + W + '" height="' + H + '" filter="url(#mottle)" opacity="' + (night ? 0.35 : 0.22) + '"/>');
  const stars = [];
  if (night && wx === 'clear') {
    let st = ''; const sr = rng(77);
    for (let i = 0; i < Math.round(170 * W / 1440); i++) { const x = sr() * W, y = sr() * HZ * 0.7, rr = 0.5 + sr() ** 3 * 1.5; if (rr > 1.1) stars.push([x, y, rr]); st += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + rr.toFixed(2) + '" fill="#f4efe0" opacity="' + (0.25 + sr() * 0.6).toFixed(2) + '"/>'; }
    base.push('<g>' + st + '</g>');
  }

  // the seasons on the ridges and in the branch
  const TREE = { plum: ['#c98a98', '#6f8f62'], sakura: ['#e6a9b6', '#7f9a66'], summer: ['#4f7f5a', '#6a9a64'], autumn: ['#c8643c', '#d9a040'], winter: ['#55665e', '#7a8a80'],
    cool: ['#5a6a5e', '#8a8a6a'], spring: ['#e2622e', '#6f8f52'], hot: ['#e9b630', '#6a8f4a'], monsoon: ['#3f7a4a', '#5a9a52'], postmonsoon: ['#5f8f52', '#d8a23e'] }[season] || ['#4f7f5a', '#6a9a64'];

  /* ---------- the peaks: round-topped and steep-sided, rank behind rank, each paler and losing its feet in the mist ---------- */
  // a ridgeline: domes (the highest one wins at each point, so saddles stay between them) roughened a little more the
  // higher it climbs; peaks are [x, height, half-width, lean]
  const karst = (seed, baseY, peaks, rough, x0 = -120, x1 = W + 120) => {
    const n = noise1(seed), pts = [];
    for (let x = x0; x <= x1; x += 5) {
      let lift = 0;
      for (const [px, h, w, lean = 0] of peaks) { let u = (x - px) / w; if (Math.abs(u) >= 1) continue; u += lean * (1 - u * u); lift = Math.max(lift, h * Math.pow(Math.max(0, 1 - u * u), 0.42)); }
      pts.push([x, baseY - lift - rough * (fbm(n, x * 0.018) - 0.45) * (0.3 + lift / 160)]);
    }
    return pts;
  };
  const X = (...ps) => ps.map(([x, h, w, l]) => [x * W + (x > 0.5 ? dx * 0.15 : 0), h, w * 1440, l]);
  const ranks = [
    // far: pale, low in the middle under the clock, taller toward the sides
    { pts: karst(41, HZ - 30, X([0.06, 150, 0.06], [0.16, 120, 0.05], [0.29, 175, 0.06, 0.15], [0.38, 118, 0.05], [0.47, 82, 0.06], [0.55, 104, 0.05], [0.63, 150, 0.05, -0.1], [0.71, 205, 0.06], [0.8, 170, 0.05], [0.9, 236, 0.06, 0.12], [0.99, 180, 0.05]), 22), col: C('far'), op: 0.85, shade: 0.22, strokes: 0, trees: 0 },
    // middle: jade, with trees along the ridges
    { pts: karst(57, HZ - 8, X([0.24, 165, 0.05], [0.36, 214, 0.055, -0.15], [0.43, 140, 0.045], [0.6, 150, 0.045], [0.68, 205, 0.05, 0.1], [0.77, 276, 0.055], [0.87, 312, 0.06, -0.12], [0.97, 250, 0.055]), 26), col: C('mid'), op: 0.95, shade: 0.42, strokes: 0.3, trees: 0.6 },
  ];
  const lines = [];
  let ranksSvg = '';
  ranks.forEach((rk, i) => {
    const { pts } = rk, top = Math.min(...pts.map(p => p[1])), d = toD(pts, H + 40), r = rng(91 + i);
    lines.push(pts);
    D.add('<clipPath id="rk' + i + '"><path d="' + d + '"/></clipPath>');
    let g = '<path d="' + d + '" fill="' + D.lin([[0, mix(rk.col, C('deep'), 0.22), rk.op], [0.3, rk.col, rk.op], [0.62, mix(rk.col, mistC, 0.3), rk.op * 0.8], [0.86, mix(rk.col, mistC, 0.6), rk.op * 0.35], [1, mistC, 0]], 0, top, 0, HZ + 4) + '"/>';
    // the faces away from the light (to the right of each summit), and brush strokes down the rock
    let shade = '', strokes = '', trees = '';
    for (let k = 1; k < pts.length - 1; k++) {
      const [x, y] = pts[k];
      if (pts[k - 1][1] > y && pts[k + 1][1] >= y && HZ - y > 90) {   // a summit
        const hgt = HZ - y, w = hgt * 0.62;
        shade += '<path d="M' + f1(x) + ',' + f1(y) + ' C' + f1(x + w * 0.1) + ',' + f1(y + hgt * 0.3) + ' ' + f1(x - w * 0.05) + ',' + f1(y + hgt * 0.6) + ' ' + f1(x + w * 0.15) + ',' + (HZ + 6) + ' L' + f1(x + w * 1.4) + ',' + (HZ + 6) + ' L' + f1(x + w * 1.4) + ',' + f1(y) + ' Z"/>';
        for (let s = 0; s < Math.round(rk.strokes * hgt / 12); s++) {
          const sx = x + (r() - 0.35) * w * 1.1, sy = at(pts, sx) + 6 + r() * 10, len = 30 + r() * hgt * 0.45, bend = (r() - 0.5) * 16;
          if (sy > HZ - 40) continue;
          strokes += '<path d="' + taper([[[sx, sy], [sx + bend * 0.3, sy + len * 0.33], [sx + bend * 0.7, sy + len * 0.66], [sx + bend, sy + len]]], 2.6 + r() * 2.4, 0.4, 0.5) + '" opacity="' + (0.35 + r() * 0.4).toFixed(2) + '"/>';
        }
      }
      // little trees on the high ground: dark round crowns in a row along the ridge
      if (rk.trees && HZ - y > 120 && r() < rk.trees * 0.35) { const s = 0.7 + r() * 0.7; trees += '<ellipse cx="' + f1(x) + '" cy="' + f1(y + 1) + '" rx="' + f1(4 * s) + '" ry="' + f1(3 * s) + '"/><ellipse cx="' + f1(x + 3 * s) + '" cy="' + f1(y - 2 * s) + '" rx="' + f1(3 * s) + '" ry="' + f1(2.4 * s) + '"/>'; }
    }
    const shadeC = mix(rk.col, C('deep'), 0.55);
    g += '<g clip-path="url(#rk' + i + ')"><g filter="url(#wet)"><g fill="' + D.lin([[0, shadeC, rk.shade], [0.55, shadeC, rk.shade * 0.7], [1, shadeC, 0]], 0, top, 0, HZ) + '">' + shade + '</g></g>' +
      (strokes ? '<g fill="' + mix(rk.col, C('deep'), 0.75) + '" opacity=".5" filter="url(#soft)">' + strokes + '</g>' : '') + '</g>';
    if (trees) g += '<g fill="' + mix(S(TREE[0] || '#4f7a5a'), C('deep'), 0.35) + '" opacity=".85">' + trees + '</g>';
    if (sky === 'snow') g += '<g clip-path="url(#rk' + i + ')"><path d="' + d + '" fill="' + D.lin([[0, '#fbfaf7', 0.95], [0.16, '#fbfaf7', 0.5], [0.3, '#fbfaf7', 0]], 0, top, 0, HZ) + '"/></g>';
    ranksSvg += '<g filter="url(#wc)">' + g + '</g>';
    // mist lying between this rank and the next
    ranksSvg += mistBand(HZ - 40 + i * 18, Math.min(0.95, (0.55 + i * 0.1) * mistK()), 560, 3 + i);
  });

  function mistBand(y, op, rx = 560, seed = 0, x0 = -200, span = W + 400) {
    const mr = rng((y | 0) + seed * 13); let s = '';
    for (let x = x0 + mr() * 120; x < x0 + span; x += 240 + mr() * 160) s += '<ellipse cx="' + f1(x) + '" cy="' + f1(y + (mr() - 0.5) * 18) + '" rx="' + f1(rx * (0.5 + mr() * 0.6)) + '" ry="' + f1(16 + mr() * 18) + '"/>';
    return '<g filter="url(#mist)" fill="' + mistC + '" opacity="' + op.toFixed(2) + '">' + s + '</g>';
  }
  function mistK() { return (fog ? 2 : { clear: 1, cloudy: 1.2, rain: 1.5, snow: 1.3 }[sky]) * (time === 'dawn' ? 1.3 : 1); }


  base.push(airVeil(D, W, H, wx, time, HZ - 60));
  base.push(ranksSvg);

  /* ---------- the lake: a pale wash, the peaks' reflections broken by ripples, streaks of light across it ---------- */
  base.push('<rect x="-60" y="' + HZ + '" width="' + (W + 120) + '" height="' + (H - HZ + 10) + '" fill="' + D.lin([[0, mix(C('water'), mistC, 0.4)], [0.35, C('water')], [1, mix(C('water'), C('mid'), night ? 0.2 : 0.18)]], 0, HZ, 0, H) + '"/>');
  base.push('<g clip-path="url(#water)" mask="url(#reflfade)" opacity="' + (sky === 'rain' ? 0.3 : 0.55) + '"><g filter="url(#ripple)"><g transform="translate(0 ' + (2 * HZ) + ') scale(1 -1)">' + ranksSvg + '</g></g></g>');
  base.push(mistBand(HZ + 6, Math.min(0.85, 0.45 * mistK()), 640, 9));
  let streak = ''; const wr = rng(88);
  for (let i = 0; i < Math.round(52 * W / 1440); i++) { const y = HZ + 8 + (wr() ** 1.7) * (H - HZ - 20), x = wr() * W, len = 30 + wr() * 260 * (1 - (y - HZ) / (H - HZ) * 0.4); streak += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(len) + '" height="' + f1(1 + wr() * 1.8) + '" rx="1"/>'; }
  base.push('<g fill="' + (night ? '#6a76a0' : '#ffffff') + '" opacity="' + (sky === 'rain' ? 0.2 : night ? 0.3 : 0.6) + '" filter="url(#soft)">' + streak + '</g>');
  // the swirl of white brushwork the water makes round the boat
  const BX = 520 + cx * 0.4, BY = 742;
  base.push('<g fill="none" stroke="' + (night ? '#56628a' : '#ffffff') + '" stroke-linecap="round" opacity="' + (night ? 0.4 : 0.75) + '" filter="url(#brush)">' +
    '<path d="M' + (BX + 90) + ',' + (BY + 4) + ' C' + (BX + 160) + ',' + (BY - 6) + ' ' + (BX + 260) + ',' + (BY - 4) + ' ' + (BX + 300) + ',' + (BY + 8) + ' C' + (BX + 320) + ',' + (BY + 14) + ' ' + (BX + 290) + ',' + (BY + 22) + ' ' + (BX + 250) + ',' + (BY + 18) + '" stroke-width="2.2"/>' +
    '<path d="M' + (BX + 70) + ',' + (BY + 14) + ' C' + (BX + 140) + ',' + (BY + 8) + ' ' + (BX + 210) + ',' + (BY + 10) + ' ' + (BX + 236) + ',' + (BY + 20) + '" stroke-width="1.4"/>' +
    '<path d="M' + (BX + 330) + ',' + (BY + 26) + ' C' + (BX + 380) + ',' + (BY + 20) + ' ' + (BX + 440) + ',' + (BY + 24) + ' ' + (BX + 470) + ',' + (BY + 32) + '" stroke-width="1.6"/></g>');
  if (fog) base.push('<rect width="' + W + '" height="' + H + '" fill="' + D.lin([[0, mistC, 0.15], [0.5, mistC, 0.5], [1, mistC, 0.25]], 0, 0, 0, H) + '"/>');
  base.push('<rect width="' + W + '" height="' + H + '" filter="url(#tooth)" opacity="' + (night ? 0.24 : 0.28) + '" style="mix-blend-mode:multiply"/>');

  /* ---------- the sun or moon: a soft disc of colour on its own layer, over the peaks on the right ---------- */
  const sky0 = x => Math.min(...lines.map(p => at(p, x)));
  const R = { dawn: 46, day: 40, dusk: 54, night: 36 }[time];
  const rising = (x0, dir) => u => { const x = x0 + 24 * u; return [x, sky0(x) + dir * (70 - 150 * u)]; };
  const path = { dawn: rising(1150 + dx * 0.8, 1), day: quad([1020 + dx * 0.8, 250], [1130 + dx * 0.8, 120], [1240 + dx * 0.8, 250]), dusk: rising(1110 + dx * 0.8, -1), night: quad([1000 + dx * 0.8, 260], [1110 + dx * 0.8, 110], [1220 + dx * 0.8, 260]) }[time];
  const sAt = path(0.5), covered = sky === 'rain' || fog || (sky === 'snow'), moonless = night && moon.lit < 0.03, moonK = night ? 0.3 + 0.7 * moon.lit : 1;
  const sunA = moonless ? 0 : covered ? (fog ? 0.25 : 0.12) : storm ? 0 : dust ? 0.5 : haze ? 0.75 : sky === 'cloudy' ? 0.55 : 1;
  let glow = null;
  if (sunA) {
    glow = { r: R * (night ? 4.5 : 4), stops: [[0, C('sun'), (night ? 0.3 : 0.42) * sunA * moonK], [0.45, C('sun'), (night ? 0.1 : 0.16) * sunA * moonK], [1, C('sun'), 0]] };
    if (night) {
      const skyAt = mix(C('top'), C('low'), sAt[1] / HZ);
      D.add('<clipPath id="lit"><path d="' + moonPath(sAt[0], sAt[1], R, moon, south) + '"/></clipPath>');
      sunL.push('<g filter="url(#brush)" opacity="' + sunA + '"><circle cx="' + f1(sAt[0]) + '" cy="' + f1(sAt[1]) + '" r="' + R + '" fill="' + skyAt + '"/><g clip-path="url(#lit)"><circle cx="' + f1(sAt[0]) + '" cy="' + f1(sAt[1]) + '" r="' + R + '" fill="' + C('sun') + '"/><circle cx="' + f1(sAt[0] - 9) + '" cy="' + f1(sAt[1] + 6) + '" r="11" fill="#d9d2bd" opacity=".45"/><circle cx="' + f1(sAt[0] + 12) + '" cy="' + f1(sAt[1] - 10) + '" r="7" fill="#d9d2bd" opacity=".35"/></g></g>');
    } else {
      // a disc laid wet: deeper at its heart and soft at the rim, a paler bloom on one side
      sunL.push('<g filter="url(#wc)" opacity="' + sunA + '"><circle cx="' + f1(sAt[0]) + '" cy="' + f1(sAt[1]) + '" r="' + R + '" fill="' + C('sun') + '" opacity=".88"/><circle cx="' + f1(sAt[0] - R * 0.25) + '" cy="' + f1(sAt[1] - R * 0.3) + '" r="' + f1(R * 0.45) + '" fill="' + mix(C('sun'), '#fff6e6', 0.45) + '" opacity=".55"/></g>');
    }
    // its light broken into strokes on the water below
    let col = ''; const gr = rng(99);
    for (let i = 0; i < 28; i++) { const y = HZ + 8 + i * 9 + gr() * 6, w = 80 * (1 - i / 36) * (0.5 + gr()); col += '<rect x="' + f1(sAt[0] - w / 2 + (gr() - 0.5) * 20) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(2 + gr() * 2.4) + '" rx="1.5"/>'; }
    glintL.push('<g fill="' + C('sun') + '" opacity="' + ((night ? 0.55 : 0.5) * sunA * moonK).toFixed(2) + '" filter="url(#soft)">' + col + '</g>');
  }

  /* ---------- clouds: on their own layer, travelling slowly east behind the peaks; drawn over one period and a little
     more, so the layer repeats without a seam ---------- */
  const CX0 = -400, CP = W + 800, CO = 500, cspan = CP + CO;
  const puff = (x0, y0, w, h, top, under, op, seed) => {
    const cr = rng(seed); let s = ''; const n = 5 + Math.floor(cr() * 4);
    for (let i = 0; i < n; i++) s += '<ellipse cx="' + f1(x0 + (cr() - 0.5) * w) + '" cy="' + f1(y0 + (cr() - 0.5) * h * 0.4) + '" rx="' + f1(w * (0.2 + cr() * 0.24)) + '" ry="' + f1(h * (0.3 + cr() * 0.3)) + '"/>';
    return '<g fill="' + under + '" opacity="' + (op * 0.6).toFixed(2) + '" transform="translate(0 ' + f1(h * 0.28) + ')">' + s + '</g><g fill="' + top + '" opacity="' + op.toFixed(2) + '">' + s + '</g>';
  };
  let clouds = ''; const cr = rng(55);
  if (wx === 'clear' && !night) {
    // a few white clouds, and at dawn and dusk long warm bands near the sun's height
    for (let i = 0; i < Math.round(3 * cspan / 1440); i++) clouds += puff(CX0 + cr() * cspan, 90 + cr() * 220, 200 + cr() * 180, 34 + cr() * 22, C('cloud'), C('under'), 0.8, 300 + i);
    if (time !== 'day') for (let i = 0; i < Math.round(5 * cspan / 1440); i++) { const y = 150 + cr() * 200; clouds += '<ellipse cx="' + f1(CX0 + cr() * cspan) + '" cy="' + f1(y) + '" rx="' + f1(160 + cr() * 220) + '" ry="' + f1(7 + cr() * 9) + '" fill="' + mix(C('warm'), C('sun'), cr() * 0.5) + '" opacity="' + (0.45 + cr() * 0.35).toFixed(2) + '"/>'; }
  } else if (wx === 'clear') {
    for (let i = 0; i < Math.round(3 * cspan / 1440); i++) clouds += '<ellipse cx="' + f1(CX0 + cr() * cspan) + '" cy="' + f1(120 + cr() * 240) + '" rx="' + f1(200 + cr() * 220) + '" ry="' + f1(8 + cr() * 8) + '" fill="' + C('cloud') + '" opacity=".5"/>';
  } else {
    const lightC = night ? '#3c4768' : mix(C('paper'), GREY, sky === 'snow' || fog ? 0.25 : 0.5), darkC = night ? '#1b2238' : mix(GREY, '#56596a', sky === 'rain' ? (storm ? 0.9 : 0.7) : 0.4);
    const N = Math.round((sky === 'rain' ? 8 : sky === 'cloudy' ? 9 : 6) * cspan / 1440);
    for (let i = 0; i < N; i++) clouds += puff(CX0 + cr() * cspan, 50 + ((i * 0.618) % 1) * 320 + cr() * 30, 380 + cr() * 440, 34 + cr() * 40, lightC, darkC, sky === 'snow' || fog ? 0.45 : sky === 'rain' ? 0.6 : 0.72, 100 + i);
  }
  if (clouds) cloudsL.push(seamless(D, '<g filter="url(#cloudy)">' + clouds + '</g>', CX0, CP, CO, -200, 900));

  // the mist travels on two layers: high, behind the near rocks, drifting east; low over the water, drifting west
  const MX0 = -400, MP = W + 800, MO = 500;
  mistL.push(seamless(D, mistBand(HZ - 64, Math.min(0.7, (fog ? 0.6 : 0.32) * mistK()), 480, 21, MX0, MP + MO) + mistBand(HZ - 20, Math.min(0.6, (fog ? 0.5 : 0.2) * mistK()), 560, 23, MX0, MP + MO), MX0, MP, MO, 300, 600));
  mist2L.push(seamless(D, mistBand(HZ + 50, fog ? 0.45 : 0.16, 420, 27, MX0, MP + MO), MX0, MP, MO, 400, 600));

  /* ---------- the cliff on the left, with its waterfall, and its reflection ---------- */
  const cliffTop = [[-80, 168], [-20, 140], [40, 122], [96, 128], [140, 160], [178, 214], [214, 268], [244, 306], [262, 318], [288, 324], [318, 350], [346, 410], [370, 486], [392, 566], [404, 618], [412, HZ + 4]];
  const cn = noise1(5), cliff = [];
  for (let i = 0; i < cliffTop.length - 1; i++) { const [x0, y0] = cliffTop[i], [x1, y1] = cliffTop[i + 1]; for (let k = 0; k < 6; k++) { const u = k / 6, x = x0 + (x1 - x0) * u; cliff.push([x + 4 * (fbm(cn, x * 0.05 + 3) - 0.5), y0 + (y1 - y0) * u + 8 * (fbm(cn, x * 0.04) - 0.5)]); } }
  cliff.push(cliffTop[cliffTop.length - 1]);
  const cliffD = 'M-80,' + (HZ + 4) + ' L' + cliff.map(P2).join(' L') + ' Z';
  D.add('<clipPath id="cliffclip"><path d="' + cliffD + '"/></clipPath>');
  const FALL = [262, 322, HZ - 4, 9];   // the waterfall: x, its lip, where it lands, its width
  const cr2 = rng(71);
  let crev = '', moss = '', pines = '';
  for (let i = 0; i < 44; i++) { const x = -40 + cr2() * 430, top = at(cliff, x), y = top + 14 + cr2() * 140, len = 50 + cr2() * 200; if (y + 20 > HZ || Math.abs(x - FALL[0]) < 18) continue; crev += '<path d="' + taper([[[x, y], [x + (cr2() - 0.5) * 10, y + len * 0.33], [x + (cr2() - 0.5) * 16, y + len * 0.66], [x + (cr2() - 0.5) * 20, Math.min(HZ - 10, y + len)]]], 3 + cr2() * 4, 0.5, 0.6) + '" opacity="' + (0.3 + cr2() * 0.4).toFixed(2) + '"/>'; }
  // moss and little shrubs on the ledges
  for (let i = 0; i < 70; i++) { const x = -40 + cr2() * 440, y = at(cliff, x) + 4 + cr2() * (cr2() < 0.55 ? 16 : 200), s = 0.8 + cr2() * 1.3; if (y > HZ - 30) continue; for (let k = 0; k < 5; k++) moss += '<ellipse cx="' + f1(x + (cr2() - 0.5) * 14 * s) + '" cy="' + f1(y + (cr2() - 0.5) * 5 * s) + '" rx="' + f1((3 + cr2() * 4) * s) + '" ry="' + f1((2 + cr2() * 2.4) * s) + '"/>'; }
  const pine = (x, y, h, lean, seed) => {   // a shan shui pine: a leaning trunk and flat pads of needles
    const pr = rng(seed), top = [x + lean, y - h];
    let d = '<path d="' + taper([[[x, y], [x + lean * 0.2, y - h * 0.4], [x + lean * 0.7, y - h * 0.75], top]], h * 0.07, h * 0.02, 0.3) + '"/>';
    for (let k = 0; k < 5; k++) { const u = 0.35 + k * 0.15, px = x + lean * u * 0.9 + (k % 2 ? 1 : -1) * h * (0.15 + pr() * 0.12), py = y - h * u; d += '<path d="M' + f1(x + lean * u * 0.8) + ',' + f1(py + 3) + ' L' + f1(px) + ',' + f1(py) + '" stroke-width="' + f1(h * 0.025) + '"/>'; for (let m = 0; m < 7; m++) d += '<ellipse cx="' + f1(px + (pr() - 0.5) * h * 0.32) + '" cy="' + f1(py - pr() * h * 0.05) + '" rx="' + f1(h * (0.05 + pr() * 0.05)) + '" ry="' + f1(h * (0.025 + pr() * 0.02)) + '"/>'; }
    return d;
  };
  pines += pine(52, 128, 64, 10, 3) + pine(118, 146, 44, -6, 4) + pine(-6, 146, 52, 8, 5);
  const fallW = FALL[3];
  const reserve = (d, y0, c) => '<path d="' + d + '" fill="' + D.lin([[0, c, 1], [0.8, c, 1], [1, c, 0]], 0, y0, 0, HZ + 6) + '"/>';
  const cliffG = reserve(cliffD, 120, mix(C('paper'), C('rock'), 0.35)) + '<g filter="url(#wc)"><path d="' + cliffD + '" fill="' + D.lin([[0, mix(C('rock'), C('deep'), 0.3), 0.96], [0.35, mix(C('rock'), C('near'), 0.4), 0.94], [0.7, mix(C('rock'), mistC, 0.3), 0.8], [0.9, mix(C('rock'), mistC, 0.6), 0.5], [1, mistC, 0.2]], 0, 120, 0, HZ) + '"/>' +
    '<g clip-path="url(#cliffclip)"><g filter="url(#wet)"><path d="M150,140 C190,260 260,300 300,330 L420,330 L420,' + HZ + ' L190,' + HZ + ' Z" fill="' + D.lin([[0, C('deep'), 0.4], [1, C('deep'), 0]], 0, 200, 0, HZ) + '"/></g>' +
    '<g fill="' + mix(C('rock'), C('deep'), 0.8) + '" opacity=".7" filter="url(#soft)">' + crev + '</g>' +
    // the rock either side of the falling water is wet and dark
    '<path d="' + taper([[[FALL[0] - fallW - 2, FALL[1]], [FALL[0] - fallW - 5, FALL[1] + 100], [FALL[0] - fallW - 6, FALL[2] - 120], [FALL[0] - fallW - 10, FALL[2]]]], 9, 14, 0.4) + '" fill="' + C('deep') + '" opacity=".75"/>' +
    '<path d="' + taper([[[FALL[0] + fallW + 2, FALL[1]], [FALL[0] + fallW + 5, FALL[1] + 100], [FALL[0] + fallW + 6, FALL[2] - 120], [FALL[0] + fallW + 10, FALL[2]]]], 8, 12, 0.4) + '" fill="' + C('deep') + '" opacity=".7"/></g>' +
    '<g fill="' + mix(S(TREE[1]), C('moss'), 0.4) + '" opacity=".85">' + moss + '</g>' +
    '<g fill="' + mix(C('ink'), C('deep'), 0.4) + '" stroke="' + mix(C('ink'), C('deep'), 0.4) + '">' + pines + '</g></g>' +
    // the fall itself: paper left bare, widening as it drops, and a pale pool where it lands
    '<g fill="' + (night ? '#8a96b8' : '#fdfcf7') + '" filter="url(#soft)">' + [[-0.45, 2.2, 5, 0.9], [0.1, 2.8, 8, 0.95], [0.6, 1.6, 4.5, 0.75]].map(([o, w0, w1, a]) => { const x0 = FALL[0] + o * fallW * 0.8, x1 = FALL[0] + o * fallW * 1.6; return '<path d="' + taper([[[x0, FALL[1]], [x0 - 1, FALL[1] + (FALL[2] - FALL[1]) * 0.3], [x1 + 1, FALL[1] + (FALL[2] - FALL[1]) * 0.7], [x1, FALL[2]]]], w0, w1, 0.5) + '" opacity="' + a + '"/>'; }).join('') + '</g>' +
    (sky === 'snow' ? '<g clip-path="url(#cliffclip)"><path d="' + cliffD + '" fill="' + D.lin([[0, '#fbfaf7', 0.95], [0.2, '#fbfaf7', 0.3], [0.32, '#fbfaf7', 0]], 0, 120, 0, HZ) + '"/></g>' : '');
  nearL.push('<g clip-path="url(#water)" mask="url(#reflfade)" opacity=".4"><g filter="url(#ripple)"><g transform="translate(0 ' + (2 * HZ + 8) + ') scale(1 -1)">' + cliffG + '</g></g></g>');
  nearL.push(cliffG);
  nearL.push('<g filter="url(#mist)" fill="' + mistC + '"><ellipse cx="' + FALL[0] + '" cy="' + (HZ - 4) + '" rx="70" ry="16" opacity=".9"/><ellipse cx="' + (FALL[0] - 120) + '" cy="' + (HZ - 10) + '" rx="180" ry="22" opacity=".6"/></g>');

  /* ---------- the rocks on the right, a pavilion on them under a leaning pine, and their reflection ---------- */
  const RX = W - 560, PX = RX + 180, PY = 630;   // the rocks begin here; the pavilion's footing
  const rocks = karst(9, HZ + 12, [[RX + 30, 18, 46], [RX + 92, 34, 60], [RX + 180, 52, 92], [RX + 270, 78, 66, 0.2], [RX + 338, 116, 76], [RX + 420, 142, 88, -0.15], [RX + 516, 162, 104], [RX + 610, 150, 90]], 10, RX - 20, W + 60)
    .map(([x, y]) => [x, Math.abs(x - PX) < 64 ? Math.max(y, PY) + (Math.abs(x - PX) > 56 ? (Math.abs(x - PX) - 56) * 0.6 : 0) : y]);
  const rockD = 'M' + (RX - 20) + ',' + (HZ + 14) + ' L' + rocks.map(P2).join(' L') + ' L' + (W + 60) + ',' + (HZ + 14) + ' Z';
  D.add('<clipPath id="rockclip"><path d="' + rockD + '"/></clipPath>');
  const pc = mix('#7a4434', C('deep'), night ? 0.7 : 0.15), roof = C('roof'), stone = mix('#a49e92', C('rock'), 0.4);
  const pav = (x, y) => {
    const p = (a, b) => f1(x + a) + ',' + f1(y + b);
    let s = '<path d="M' + p(-64, 0) + ' L' + p(64, 0) + ' L' + p(60, 9) + ' L' + p(-60, 9) + ' Z" fill="' + stone + '"/>';
    s += '<rect x="' + f1(x - 50) + '" y="' + f1(y - 72) + '" width="100" height="70" fill="' + mix(roof, C('deep'), 0.3) + '" opacity=".28"/>';   // the shade inside
    for (const px of [-48, -17, 17, 48]) s += '<rect x="' + f1(x + px - 2.5) + '" y="' + f1(y - 74) + '" width="5" height="74" fill="' + pc + '"/>';
    s += '<rect x="' + f1(x - 52) + '" y="' + f1(y - 26) + '" width="104" height="3" fill="' + pc + '"/>';
    for (let bx = -46; bx <= 46; bx += 7) if (Math.abs(bx) > 4 || true) s += '<rect x="' + f1(x + bx - 0.6) + '" y="' + f1(y - 24) + '" width="1.2" height="22" fill="' + pc + '" opacity=".8"/>';
    s += '<rect x="' + f1(x - 56) + '" y="' + f1(y - 80) + '" width="112" height="6" fill="' + mix(pc, roof, 0.4) + '"/>';
    // the roof: wide eaves sweeping up at the corners, a ridge to the finial
    s += '<path d="M' + p(-86, -74) + ' C' + p(-70, -78) + ' ' + p(-60, -82) + ' ' + p(-52, -90) + ' L' + p(-18, -114) + ' Q' + p(0, -122) + ' ' + p(18, -114) + ' L' + p(52, -90) + ' C' + p(60, -82) + ' ' + p(70, -78) + ' ' + p(86, -74) + ' C' + p(62, -82) + ' ' + p(30, -84) + ' ' + p(0, -84) + ' C' + p(-30, -84) + ' ' + p(-62, -82) + ' ' + p(-86, -74) + ' Z" fill="' + roof + '"/>';
    s += '<path d="M' + p(0, -118) + ' L' + p(-50, -88) + ' M' + p(0, -118) + ' L' + p(50, -88) + ' M' + p(0, -118) + ' L' + p(-14, -86) + ' M' + p(0, -118) + ' L' + p(14, -86) + '" stroke="' + mix(roof, '#ffffff', 0.18) + '" stroke-width="1.2" fill="none" opacity=".7"/>';
    s += '<rect x="' + f1(x - 1.6) + '" y="' + f1(y - 132) + '" width="3.2" height="12" fill="' + roof + '"/><circle cx="' + f1(x) + '" cy="' + f1(y - 133) + '" r="3.4" fill="' + roof + '"/>';
    if (sky === 'snow') s += '<path d="M' + p(-80, -78) + ' C' + p(-60, -84) + ' ' + p(-40, -96) + ' ' + p(-18, -112) + ' Q' + p(0, -120) + ' ' + p(18, -112) + ' C' + p(40, -96) + ' ' + p(60, -84) + ' ' + p(80, -78) + ' C' + p(50, -86) + ' ' + p(-50, -86) + ' ' + p(-80, -78) + ' Z" fill="#fbfaf7" opacity=".9"/>';
    if (night) s += '<rect x="' + f1(x - 4) + '" y="' + f1(y - 66) + '" width="8" height="11" rx="2" fill="' + C('light') + '"/>';
    return s;
  };
  let rmoss = ''; const rr2 = rng(47);
  for (let i = 0; i < 30; i++) { const x = RX + 20 + rr2() * 580, y = at(rocks, x) + 3 + rr2() * 20, s = 0.6 + rr2(); if (Math.abs(x - PX) < 70 && y < PY + 10) continue; for (let k = 0; k < 4; k++) rmoss += '<ellipse cx="' + f1(x + (rr2() - 0.5) * 14 * s) + '" cy="' + f1(y + (rr2() - 0.5) * 5 * s) + '" rx="' + f1((3 + rr2() * 4) * s) + '" ry="' + f1((2 + rr2() * 2) * s) + '"/>'; }
  let rcrev = '';
  for (let i = 0; i < 26; i++) { const x = RX + 40 + rr2() * 560, y = at(rocks, x) + 6 + rr2() * 24, len = 14 + rr2() * Math.min(80, HZ + 8 - y); rcrev += '<path d="' + taper([[[x, y], [x - 4, y + len * 0.4], [x - 6, y + len * 0.7], [x - 10, y + len]]], 3 + rr2() * 3, 0.5, 0.6) + '" opacity="' + (0.3 + rr2() * 0.4).toFixed(2) + '"/>'; }
  const bigPine = (() => {   // the pine leaning out over the pavilion and the water
    const x = RX + 330, y = 562, pr = rng(17);
    let d = '<path d="' + taper([[[x, y], [x - 20, y - 50], [x - 70, y - 80], [x - 130, y - 104]], [[x - 130, y - 104], [x - 170, y - 120], [x - 190, y - 140], [x - 236, y - 148]]], 15, 4, 0.35) + '"/>';
    d += '<path d="' + taper([[[x - 70, y - 80], [x - 60, y - 110], [x - 40, y - 130], [x - 20, y - 150]]], 7, 2, 0.3) + '"/>';
    const pads = [[x - 236, y - 152, 46, 12], [x - 184, y - 138, 40, 11], [x - 128, y - 114, 48, 12], [x - 22, y - 156, 40, 11], [x - 60, y - 128, 30, 9], [x - 214, y - 128, 30, 9], [x - 90, y - 96, 28, 8]];
    let pad = '', padHi = '';
    for (const [px, py, w, h] of pads) for (let k = 0; k < Math.round(w / 2.2); k++) { const u = pr() * 2 - 1, dome = h * Math.pow(1 - u * u, 0.55), ex = px + u * w * 0.55, ey = py + h * 0.25 - pr() * dome, rx = (4 + pr() * 7) * (0.6 + w / 140), ry = rx * (0.45 + pr() * 0.2); pad += '<ellipse cx="' + f1(ex) + '" cy="' + f1(ey) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '"/>'; if (ey < py - dome * 0.3 && pr() < 0.6) padHi += '<ellipse cx="' + f1(ex - 2) + '" cy="' + f1(ey - ry * 0.4) + '" rx="' + f1(rx * 0.7) + '" ry="' + f1(ry * 0.5) + '"/>'; }
    const trunk = mix(C('ink'), '#5a4638', night ? 0.1 : 0.45), needles = mix(S('#2f5a48'), C('deep'), 0.3);
    return '<g fill="' + trunk + '">' + d + '</g><g fill="' + needles + '" opacity=".92">' + pad + '</g><g fill="' + mix(needles, night ? '#40507a' : '#9ab87a', 0.5) + '" opacity=".5">' + padHi + '</g>' + (sky === 'snow' ? '<g fill="#fbfaf7" opacity=".9">' + padHi + '</g>' : '');
  })();
  const rockG = reserve(rockD, 500, mix(C('paper'), C('rock'), 0.35)) + '<g filter="url(#wc)"><path d="' + rockD + '" fill="' + D.lin([[0, mix(C('rock'), C('deep'), 0.3), 0.97], [0.6, mix(C('rock'), C('near'), 0.35), 0.96], [0.92, mix(C('rock'), C('deep'), 0.6), 0.95], [1, mix(C('rock'), mistC, 0.4), 0.5]], 0, 500, 0, HZ + 14) + '"/>' +
    '<g clip-path="url(#rockclip)"><g fill="' + mix(C('rock'), C('deep'), 0.85) + '" opacity=".7" filter="url(#soft)">' + rcrev + '</g></g>' +
    '<g fill="' + mix(S(TREE[1]), C('moss'), 0.5) + '" opacity=".85">' + rmoss + '</g>' +
    '<g filter="url(#brush)">' + pav(PX, PY) + '</g>' + bigPine + '</g>';
  near2L.push('<g clip-path="url(#water)" mask="url(#reflfade)" opacity=".42"><g filter="url(#ripple)"><g transform="translate(0 ' + (2 * HZ + 14) + ') scale(1 -1)">' + rockG + '</g></g></g>');
  near2L.push(rockG);
  near2L.push(mistBand(HZ + 4, Math.min(0.7, 0.4 * mistK()), 200, 31, RX - 60, 600));

  /* ---------- the boatman and his canopied boat (own layers: the boat drifts, his pole sways) ---------- */
  const ink = C('ink'), canopyC = mix(S('#7ba88c'), C('deep'), night ? 0.4 : 0.15), robe = C('robe'), hat = mix('#c9b07c', C('deep'), night ? 0.7 : 0.1);
  const hullPts = []; for (let i = 0; i <= 30; i++) hullPts.push(bez([[BX - 78, BY - 9], [BX - 30, BY + 9], [BX + 40, BY + 9], [BX + 82, BY - 12]], i / 30));
  const boatG = '<path d="' + polyTaper(hullPts, u => 1.6 + 11 * Math.sin(Math.PI * u) ** 0.8, 0.25, 7) + '" fill="' + mix(ink, '#5a4232', night ? 0.1 : 0.4) + '"/>' +
    '<path d="M' + (BX - 6) + ',' + (BY - 2) + ' C' + (BX - 8) + ',' + (BY - 34) + ' ' + (BX + 48) + ',' + (BY - 36) + ' ' + (BX + 48) + ',' + (BY - 3) + ' Z" fill="' + canopyC + '"/>' +
    '<path d="M' + (BX + 4) + ',' + (BY - 22) + ' C' + (BX + 14) + ',' + (BY - 28) + ' ' + (BX + 30) + ',' + (BY - 28) + ' ' + (BX + 40) + ',' + (BY - 22) + '" stroke="' + mix(canopyC, ink, 0.4) + '" stroke-width="1.2" fill="none"/>' +
    '<path d="' + taper([[[BX - 50, BY - 4], [BX - 50, BY - 16], [BX - 49, BY - 28], [BX - 48, BY - 40]]], 13, 8, 0.2) + '" fill="' + robe + '"/>' +
    '<path d="M' + (BX - 48) + ',' + (BY - 32) + ' L' + (BX - 40) + ',' + (BY - 30) + '" stroke="' + robe + '" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M' + (BX - 62) + ',' + (BY - 41) + ' L' + (BX - 48) + ',' + (BY - 54) + ' L' + (BX - 34) + ',' + (BY - 41) + ' Q' + (BX - 48) + ',' + (BY - 38) + ' ' + (BX - 62) + ',' + (BY - 41) + ' Z" fill="' + hat + '"/>' +
    (sky === 'snow' ? '<path d="M' + (BX - 4) + ',' + (BY - 20) + ' C' + (BX + 2) + ',' + (BY - 36) + ' ' + (BX + 44) + ',' + (BY - 38) + ' ' + (BX + 46) + ',' + (BY - 20) + ' C' + (BX + 30) + ',' + (BY - 30) + ' ' + (BX + 10) + ',' + (BY - 30) + ' ' + (BX - 4) + ',' + (BY - 20) + ' Z" fill="#fbfaf7"/>' : '');
  boatL.push('<g opacity=".25" filter="url(#ripple)" transform="translate(0 ' + (2 * BY + 12) + ') scale(1 -1)"><g filter="url(#brush)">' + boatG + '</g></g>');
  boatL.push('<g filter="url(#brush)">' + boatG + '</g>');
  const lantern = night || (time === 'dusk' && sky === 'rain');
  if (lantern) boatL.push('<circle cx="' + (BX + 52) + '" cy="' + (BY - 14) + '" r="3.6" fill="' + C('light') + '"/>');
  const HANDS = [BX - 40, BY - 30], POLE_TOP = [BX - 26, BY - 68], POLE_END = [BX - 82, BY + 44];
  rodL.push('<g filter="url(#brush)"><path d="' + taper([[POLE_TOP, [POLE_TOP[0] + (POLE_END[0] - POLE_TOP[0]) * 0.33, POLE_TOP[1] + (POLE_END[1] - POLE_TOP[1]) * 0.33], [POLE_TOP[0] + (POLE_END[0] - POLE_TOP[0]) * 0.66, POLE_TOP[1] + (POLE_END[1] - POLE_TOP[1]) * 0.66], POLE_END]], 2.4, 1.6, 0.1) + '" fill="' + mix(ink, '#6a5038', night ? 0.1 : 0.5) + '"/>' +
    '<path d="' + taper([[[BX - 47, BY - 33], [BX - 45, BY - 32], [BX - 43, BY - 31], [BX - 40, BY - 30]]], 4, 3.4, 0.1) + '" fill="' + robe + '"/></g>');

  /* ---------- the flowering branch from the top corner (own layer: it sways) ---------- */
  const BS = Math.min(0.8, W / 2000), BT = 96, bt = ([x, y]) => [x * BS, y * BS + BT];
  const limbs = [
    [[[-60, 40], [60, 60], [170, 96], [280, 112]], [[280, 112], [390, 128], [480, 170], [580, 196]]],
    [[[150, 88], [190, 140], [218, 196], [270, 236]]], [[[300, 116], [340, 84], [380, 64], [450, 54]]],
    [[[420, 150], [450, 200], [480, 246], [530, 266]]], [[[500, 180], [560, 172], [610, 160], [680, 150]]], [[[70, 62], [96, 110], [104, 160], [126, 206]]],
  ];
  const widths = [[34, 3.4], [9, 1], [8, 1], [7, 1], [6, 0.9], [7, 1]];
  const tw = rng(9), twigs = [], tips = [];
  limbs.forEach((segs, i) => segs.forEach(sg => { for (let k = 1; k < 5; k++) { const t = 0.15 + k * 0.2 + tw() * 0.08, p = bez(sg, t), a = (tw() < 0.5 ? -1 : 1) * (0.5 + tw() * 0.9) + (i === 0 ? 0.3 : 0), l = 16 + tw() * 30, q = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; twigs.push(taper([[p, [p[0] + (q[0] - p[0]) * 0.35, p[1] + (q[1] - p[1]) * 0.35], [p[0] + (q[0] - p[0]) * 0.7, p[1] + (q[1] - p[1]) * 0.7], q]], 2.2, 0.5, 0.2)); tips.push(q, p); } }));
  limbs.forEach(segs => tips.push(segs[segs.length - 1][3]));
  const fr = rng(31), pick = l => l[Math.floor(fr() * l.length)];
  const BLOOM = {
    plum: { c: ['#fbf6f2', '#f6dfe4', '#f3cdd6'], heart: '#c8506a', leaf: null, n: 0.8 }, sakura: { c: ['#f6cdd5', '#f1b3c0', '#fbe4e8', '#eaa0b2'], heart: '#c8506a', leaf: null, n: 0.9 },
    summer: { c: ['#fbf8f0', '#f6f3e8'], heart: '#d8b04a', leaf: ['#6f9a5a', '#86ad6a', '#5a8a52'], n: 0.85 }, autumn: { c: null, heart: null, leaf: ['#c8432b', '#e08a2e', '#e9b23a', '#b8322a'], n: 0.85, maple: true },
    winter: { c: null, heart: null, leaf: null, n: 0.4, buds: '#b8323a' }, cool: { c: null, heart: null, leaf: null, n: 0.45, buds: '#8a6a3a' },
    spring: { c: ['#e5532a', '#ef6a2c', '#f28a35'], heart: '#5a2a1a', leaf: null, n: 0.85, beak: true }, hot: { c: ['#f2c230', '#e9b020', '#f6d24a'], heart: null, leaf: ['#6f9a4a', '#86ad5a'], n: 0.85, chain: true },
    monsoon: { c: null, heart: null, leaf: ['#3f7a4a', '#5a9a52', '#4f8a4a'], n: 0.95, drops: true }, postmonsoon: { c: ['#fbf8f0', '#f6f1e4'], heart: '#ef8a2a', leaf: ['#6f9a5a', '#5a8a52'], n: 0.85 },
  }[season];
  let flw = '', leaves = '', buds = '', drops = '';
  const bloomAt = [];
  const leaf = (x, y, len, w, a, col) => { const ca = Math.cos(a), sa = Math.sin(a), mx = x + ca * len * 0.45, my = y + sa * len * 0.45; return '<path d="M' + f1(x) + ',' + f1(y) + ' Q' + f1(mx - sa * w) + ',' + f1(my + ca * w) + ' ' + f1(x + ca * len) + ',' + f1(y + sa * len) + ' Q' + f1(mx + sa * w) + ',' + f1(my - ca * w) + ' ' + f1(x) + ',' + f1(y) + ' Z" fill="' + col + '" opacity="' + (0.75 + fr() * 0.25).toFixed(2) + '"/>'; };
  const flower = (x, y, r, col) => { const a0 = fr() * 72; let s = ''; for (let p = 0; p < 5; p++) { const a = (a0 + p * 72) * Math.PI / 180; s += '<ellipse cx="' + f1(x + Math.cos(a) * r * 0.5) + '" cy="' + f1(y + Math.sin(a) * r * 0.5) + '" rx="' + f1(r * 0.42) + '" ry="' + f1(r * 0.38) + '"/>'; } flw += '<g fill="' + col + '" opacity="' + (0.8 + fr() * 0.2).toFixed(2) + '">' + s + '</g>'; if (BLOOM.heart) flw += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r * 0.14) + '" fill="' + S(BLOOM.heart) + '" opacity=".7"/>'; };
  tips.forEach(([x, y]) => {
    if (fr() > BLOOM.n * (sky === 'snow' ? 0.6 : 1)) return;
    const j = () => (fr() - 0.5) * 20;
    if (BLOOM.buds) { buds += '<circle cx="' + f1(x + j() * 0.4) + '" cy="' + f1(y + j() * 0.4) + '" r="' + f1(1.6 + fr() * 1.5) + '" fill="' + S(BLOOM.buds) + '"/>'; return; }
    bloomAt.push([x, y]);
    if (BLOOM.leaf) for (let k = 0; k < (BLOOM.maple ? 0 : 1 + Math.floor(fr() * 3)); k++) { const a = 0.4 + fr() * 2.4, len = 13 + fr() * 14; leaves += leaf(x + j() * 0.4, y + j() * 0.4, len, 3.5 + fr() * 3, a, S(pick(BLOOM.leaf))); if (BLOOM.drops && fr() < 0.5) drops += '<circle cx="' + f1(x + Math.cos(a) * len) + '" cy="' + f1(y + Math.sin(a) * len + 3) + '" r="' + f1(1.6 + fr() * 1.3) + '" fill="#fbfaf6" stroke="' + C('deep') + '" stroke-width=".5" opacity=".9"/>'; }
    if (BLOOM.maple) { for (let k = 0; k < 1 + Math.floor(fr() * 3); k++) flw += '<path d="' + MAPLE_D + '" transform="translate(' + f1(x + j()) + ' ' + f1(y + j() * 0.8) + ') rotate(' + Math.round(fr() * 360) + ') scale(' + (0.9 + fr() * 0.7).toFixed(2) + ')" fill="' + S(pick(BLOOM.leaf)) + '" opacity="' + (0.8 + fr() * 0.2).toFixed(2) + '"/>'; return; }
    if (BLOOM.beak) { const n = 3 + Math.floor(fr() * 3), a0 = 1.2 + (fr() - 0.5) * 0.8; for (let k = 0; k < n; k++) { const a = a0 + (k - n / 2) * 0.45, len = 12 + fr() * 8, c = Math.cos(a), sn = Math.sin(a), w = len * 0.24, mx = x + c * len * 0.5 - sn * len * 0.42, my = y + sn * len * 0.5 + c * len * 0.42; flw += '<path d="M' + f1(x - sn * w) + ',' + f1(y + c * w) + ' Q' + f1(mx) + ',' + f1(my) + ' ' + f1(x + c * len) + ',' + f1(y + sn * len) + ' Q' + f1(mx + sn * w * 0.4) + ',' + f1(my - c * w * 0.4) + ' ' + f1(x + sn * w) + ',' + f1(y - c * w) + ' Z" fill="' + S(pick(BLOOM.c)) + '" opacity=".9"/>'; } return; }
    if (BLOOM.chain) { const n = 5 + Math.floor(fr() * 5); for (let k = 0; k < n; k++) flower(x + Math.sin(k * 0.9) * 2, y + k * 6, 3.4 + fr() * 1.6 - k * 0.15, S(pick(BLOOM.c))); return; }
    if (BLOOM.c) for (let k = 0; k < 1 + Math.floor(fr() * 3); k++) flower(x + j(), y + (fr() - 0.5) * 16, (season === 'summer' || season === 'postmonsoon' ? 4 : 6) + fr() * 6, S(pick(BLOOM.c)));
  });
  const limbC = mix(C('ink'), '#5a4a42', night ? 0.1 : 0.3);
  branchL.push('<g transform="translate(0 ' + BT + ') scale(' + BS + ')">');
  branchL.push('<g fill="' + limbC + '" filter="url(#wc)">' + limbs.map((s, i) => '<path d="' + taper(s, widths[i][0], widths[i][1], i ? 0.35 : 0.5) + '"/>').join('') + twigs.map(d => '<path d="' + d + '"/>').join('') + '</g>');
  branchL.push('<g filter="url(#brush)">' + leaves + flw + buds + '</g>' + drops);
  if (sky === 'snow' || season === 'winter') branchL.push('<g fill="#fbfaf6" filter="url(#soft)" opacity="' + (sky === 'snow' ? 0.95 : 0.6) + '">' + limbs.slice(0, 4).map((s, i) => '<path transform="translate(0 -' + (i ? 3 : 7) + ')" d="' + taper(s, widths[i][0] * 0.4, 0.6, 0.6) + '"/>').join('') + '</g>');
  branchL.push('</g>');

  /* ---------- where the sky is, for the sun and clouds to pass behind the peaks and rocks ---------- */
  const skyline = x => Math.min(sky0(x), at(cliff, x), at(rocks, x), HZ);
  let skyMask = 'M -400,-400 L ' + (W + 400) + ',-400';
  for (let x = W + 400; x >= -400; x -= 8) skyMask += ' L ' + x + ',' + f1(skyline(Math.max(-80, Math.min(W + 80, x))) + 4);
  skyMask += ' Z';

  return {
    skyMask,
    dark: night,
    bg: night ? '#141a32' : C('low'),
    paper: { alpha: night ? 0.6 : 0.36, vignette: night ? 'rgba(0,0,0,.35)' : 'rgba(107,85,54,.1)' },
    defs: D.list.join(''),
    layers: {
      base: { bbox: [0, 0, W, H], svg: base.join('') },
      glint: { bbox: [sAt[0] - 120, HZ, 240, H - HZ + 10], svg: glintL.join(''), key: night ? 'm' + moon.bucket : '' },
      sun: { bbox: [sAt[0] - R * 1.6, sAt[1] - R * 1.6, R * 3.2, R * 3.2], svg: sunL.join(''), key: night ? 'm' + moon.bucket + (south ? 's' : '') : '' },
      clouds: { bbox: [CX0, -60, CP, 640], svg: cloudsL.join(''), res: 0.6, loop: Math.round(CP / 3.5) },
      mist: { bbox: [MX0, HZ - 160, MP, 220], svg: mistL.join(''), res: 0.5, loop: Math.round(MP / 6) },
      near: { bbox: [-80, 60, 520, H - 60], svg: nearL.join('') },
      near2: { bbox: [RX - 120, 380, W - RX + 240, H - 380], svg: near2L.join('') },
      boat: { bbox: [BX - 100, BY - 64, 200, 140], svg: boatL.join(''), pivot: [BX, BY] },
      rod: { bbox: [BX - 100, BY - 80, 90, 140], svg: rodL.join('') },
      mist2: { bbox: [MX0, HZ - 20, MP, 160], svg: mist2L.join(''), res: 0.5, loop: Math.round(MP / 4), dir: -1 },
      branch: { bbox: [-100 * BS, -20 * BS + BT, 820 * BS, 360 * BS], svg: branchL.join(''), pivot: bt([-60, 40]) },
    },
    anchors: {
      water: [440, HZ + 14, Math.min(W - 600, 1000 + cx), 880],
      line: null,
      lantern: lantern ? [BX + 52, BY - 14] : null,
      tips: bloomAt.map(bt),
      birds: [640 + cx, 300],
      lights: night ? [[PX, PY - 60]] : [],
      stars: stars.slice(0, 40),
      fireflies: [380, 600, W - 900, 220],
    },
    // a drop of the season's pigment blooms where you click; rings follow the pointer over the lake; cranes cross; the
    // waterfall falls; the boatman poles his boat slowly along
    magic: {
      drop: { winter: ['#3b5b86', '#5a6a86'], plum: ['#b8436a', '#3b6b66'], sakura: ['#d0607e', '#5a8f80'], summer: ['#3f8a6a', '#2e6e80'], autumn: ['#c0602a', '#b8862a'], cool: ['#5a6a86', '#c8a03a'], spring: ['#e0662a', '#c8a83a'], hot: ['#d8a02c', '#3f8a6a'], monsoon: ['#2e7a5a', '#3a6a9a'], postmonsoon: ['#e88a1a', '#3b6b66'] }[season] || ['#3b6b66'],
      strength: 0.7, ripples: true, cranes: true, glitter: !covered,
      falls: [[FALL[0], FALL[1] + 4, FALL[2] - 2, FALL[3] * 1.4]],
      angler: { pivot: [BX, BY], hands: HANDS, tip: POLE_END, water: [BX - 60, BY + 6], drift: 60, period: 210, line: false, col: ink },
    },
    puppets: ['boat', 'rod'],
    sun: { at: sAt, path, glow, glintFade: { dawn: u => Math.min(1, Math.max(0, (u - 0.42) / 0.25)), dusk: u => Math.min(1, Math.max(0, (0.82 - u) / 0.25)) }[time] },
    light: { golden: { max: 0.5 } },
    palette: {
      rain: night ? '#b9c3dc' : '#59606e', snow: '#fdfdfb', ripple: night ? '#8a96bb' : mix(C('paper'), C('deep'), 0.35), bird: C('ink'), lantern: C('light'), flash: '#f3f4f6', fall: night ? '#c8d0e6' : '#ffffff', crane: '#fbfaf5',
      petals: (BLOOM.c || BLOOM.leaf || []).map(S), petalKind: BLOOM.maple ? 'leaf' : BLOOM.c && !BLOOM.chain ? 'petal' : 'none',
    },
  };
}
