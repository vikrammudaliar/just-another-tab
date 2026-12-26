// Misty peaks: snowy alpine ranges above a valley of mist, painted soft. Far ranges with fine jagged ridgelines, a tall
// peak to the left and another to the right, each lit on its left face and shadowed blue-violet on its right, rock
// showing through the snow; mist at the foot of every range; pine slopes coming down from both sides into a valley of
// fog under the clock, and dark pines at the edges. The sky keeps the middle open for the clock; the sun stays right.
// Clouds travel slowly across the sky, banks of mist drift through the valley, and snow blows off the two summits.

import { rng, mix, f1, defsBuilder, skyOf, quad, moonPath, airVeil, seamless } from '../../lib.js';

const FULL = { lit: 1, waxing: true };
// sky from the top down, then the mountains: far snow, shadow, near snow, rock, pines near and far, mist
const PALETTES = {
  dawn:  { sky: ['#b6c8ea', '#d3ddf2', '#efe2e8', '#f6dbcf'], snow: '#f7f4f8', far: '#dfe2f1', shade: '#9aa6d6', rock: '#7f88b8', pine: ['#8a97c8', '#6a76ad', '#3c4785'], mist: '#f4eff4', sun: '#ffd2b0', cloud: '#fbe6dc', warm: '#f6b394' },
  day:   { sky: ['#9cb9e8', '#c1d2f1', '#e1e9f7', '#edf1f9'], snow: '#f8fafd', far: '#e2e8f6', shade: '#93a5d8', rock: '#7987bd', pine: ['#8697cc', '#6474b0', '#34428a'], mist: '#f2f5fb', sun: '#fff6e4', cloud: '#ffffff', warm: '#f8c49c' },
  dusk:  { sky: ['#8790c4', '#b19ac2', '#e7a897', '#f5c6a2'], snow: '#f6eef0', far: '#e2d8e6', shade: '#9a97cc', rock: '#7c7bb2', pine: ['#8a8cc0', '#686aa6', '#3a3d7c'], mist: '#f3e9ec', sun: '#ffc79a', cloud: '#f8d3bf', warm: '#f3a77f' },
  night: { sky: ['#050b22', '#0b1636', '#15245a', '#1f3066'], snow: '#9eabd2', far: '#5d6b9c', shade: '#36437a', rock: '#2c3768', pine: ['#2a3566', '#1d2752', '#0d1434'], mist: '#3a477a', sun: '#eef2fb', cloud: '#2c3a6c', warm: '#46548a' },
};
// how far down the snow comes (share of each mountain's height), and what the pines look like, by season
// snow: the snowline; pines: snow on them; larch and bloom: the share of the trees turned gold, or in flower (and the
// colours); ground: the slopes under the trees; lush: how green it all is; falls: meltwater or rain down the rock
const SEASONS = {
  winter: { snow: 1.1, pines: 0.55, larch: 0, bloom: 0, ground: ['#f3f6fc', 0.75] },
  plum: { snow: 0.85, pines: 0.2, larch: 0, bloom: 0.16, bloomC: ['#d9608e', '#f2a6c2'], ground: ['#e8e4ee', 0.45] },
  sakura: { snow: 0.6, pines: 0, larch: 0, bloom: 0.4, bloomC: ['#f0b3c6', '#f9d3de'], ground: ['#cfe0b4', 0.4], lush: 0.12 },
  summer: { snow: 0.3, pines: 0, larch: 0, bloom: 0, ground: ['#a9d08a', 0.6], lush: 0.42, falls: 1 },
  autumn: { snow: 0.45, pines: 0, larch: 0.55, larchC: ['#e09a35', '#cf5f2c'], bloom: 0, ground: ['#e2b469', 0.55] },
  // the Indian year in the Himalaya: rhododendron and flame of the forest in spring, the snowline high in summer, monsoon green
  cool: { snow: 0.95, pines: 0.25, larch: 0.12, larchC: ['#b98f4a', '#a8783c'], bloom: 0, ground: ['#ded3b6', 0.4] },
  spring: { snow: 0.7, pines: 0, larch: 0, bloom: 0.36, bloomC: ['#d8342c', '#f0663a'], ground: ['#c3d796', 0.45], lush: 0.16, falls: 1 },
  hot: { snow: 0.24, pines: 0, larch: 0.2, larchC: ['#c99a48', '#b8803a'], bloom: 0.09, bloomC: ['#e34a32', '#f08a3a'], ground: ['#dcc387', 0.6], dry: 0.36 },
  monsoon: { snow: 0.38, pines: 0, larch: 0, bloom: 0, ground: ['#7cc07a', 0.6], lush: 0.62, falls: 1.7 },
  postmonsoon: { snow: 0.55, pines: 0, larch: 0.1, larchC: ['#e6b84a', '#d99a3a'], bloom: 0.1, bloomC: ['#f6e3ec', '#c98ad0'], ground: ['#b7d68c', 0.5], lush: 0.3 },
};

export function paint({ time, wx, SW = 1440, season = 'autumn', moon = FULL, south = false }) {
  const W = SW, H = 900, night = time === 'night', S = SEASONS[season] || SEASONS.autumn;
  const { sky, fog, storm, haze, dust } = skyOf(wx);
  const P = { ...PALETTES[time] };
  if (S.dry) P.pine = P.pine.map(c => mix(c, '#9c8a62', S.dry));   // sun-dried slopes
  if (S.lush) P.pine = P.pine.map(c => mix(c, '#2f6a52', S.lush));   // monsoon green
  const D = defsBuilder();
  const base = [], sunL = [], cloudsL = [], mistL = [], mist2L = [];

  // the weather greys and flattens everything; snow and fog whiten it, storms darken it
  const k = fog ? 0.45 : storm ? 0.55 : dust ? 0.45 : haze ? 0.28 : { clear: 0, cloudy: 0.14, rain: 0.38, snow: 0.3 }[sky];
  const grey = night ? '#151d33' : sky === 'snow' ? '#e7ebf1' : fog ? '#e6eaf0' : storm ? '#5a6274' : dust ? '#c9a271' : haze ? '#e6ddd0' : '#a3abbb';
  const T = c => (k ? mix(c, grey, k) : c);
  const mistC = T(P.mist);

  D.add(`
    <filter id="streak" filterUnits="userSpaceOnUse" x="-100" y="0" width="${W + 200}" height="${H + 40}">
      <feTurbulence type="fractalNoise" baseFrequency="0.03 0.008" numOctaves="4" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3.2 -1.35" result="a"/>
      <feComposite in="SourceGraphic" in2="a" operator="in"/>
    </filter>
    <filter id="grain" filterUnits="userSpaceOnUse" x="-100" y="0" width="${W + 200}" height="${H + 40}">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.4 ${night ? 0.6 : 0.7}" result="spark"/>
      <feComposite in="spark" in2="SourceGraphic" operator="in" result="sparkIn"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sparkIn"/></feMerge>
    </filter>
    <filter id="soften" filterUnits="userSpaceOnUse" x="-100" y="0" width="${W + 200}" height="${H + 40}"><feGaussianBlur stdDeviation="1.6"/></filter>
    <filter id="soft" filterUnits="userSpaceOnUse" x="-400" y="-200" width="${W + 800}" height="${H + 400}"><feGaussianBlur stdDeviation="26 10"/></filter>
    <filter id="softX" filterUnits="userSpaceOnUse" x="-1200" y="-200" width="${W + 3000}" height="${H + 400}"><feGaussianBlur stdDeviation="26 10"/></filter>
    <filter id="veilX" filterUnits="userSpaceOnUse" x="-1000" y="0" width="${W + 2800}" height="${H + 100}">
      <feTurbulence type="fractalNoise" baseFrequency="0.002 0.03" numOctaves="3" seed="12" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.6 -0.25" result="na"/>
      <feComposite in="SourceGraphic" in2="na" operator="in" result="s"/>
      <feGaussianBlur in="s" stdDeviation="22 5" result="sb"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="30 9" result="soft"/>
      <feMerge><feMergeNode in="soft"/><feMergeNode in="sb"/></feMerge>
    </filter>
    <filter id="veil" filterUnits="userSpaceOnUse" x="-300" y="0" width="${W + 600}" height="${H + 100}">
      <feTurbulence type="fractalNoise" baseFrequency="0.002 0.03" numOctaves="3" seed="12" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.6 -0.25" result="na"/>
      <feComposite in="SourceGraphic" in2="na" operator="in" result="s"/>
      <feGaussianBlur in="s" stdDeviation="22 5" result="sb"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="30 9" result="soft"/>
      <feMerge><feMergeNode in="soft"/><feMergeNode in="sb"/></feMerge>
    </filter>`);

  /* ---------- sky ---------- */
  const skyC = P.sky.map(T);
  base.push('<rect width="' + W + '" height="' + H + '" fill="' + D.lin([[0, skyC[0]], [0.3, skyC[1]], [0.52, skyC[2]], [0.62, skyC[3]], [1, skyC[3]]], 0, 0, 0, H) + '"/>');
  const stars = [];
  if (night && (sky === 'clear' || (sky === 'cloudy' && !fog))) {
    const sr = rng(7); let st = '';
    for (let i = 0; i < Math.round((sky === 'clear' ? 160 : 40) * W / 1440); i++) { const x = sr() * W, y = sr() * 470, r = 0.4 + sr() ** 3 * 1.5; if (r > 1.1) stars.push([x, y, r]); st += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r.toFixed(2) + '" opacity="' + (0.3 + sr() * 0.6).toFixed(2) + '"/>'; }
    base.push('<g fill="#eef2fb">' + st + '</g>');
  }

  /* ---------- mountains ---------- */
  // a ridgeline: summits with concave flanks (the higher flank wins, so saddles stay between them), then fine jagged
  // detail by midpoint displacement
  const ridge = (seed, x0, x1, baseY, peaks, rough) => {
    const r = rng(seed), lift = x => Math.max(0, ...peaks.map(([px, h, w]) => h * Math.pow(Math.max(0, 1 - Math.abs(x - px) / w), 1.5)));
    const xs = [];
    for (let x = x0; x <= x1; x += 48) xs.push(x);
    for (const [px] of peaks) if (px > x0 && px < x1) xs.push(px);
    let pts = xs.sort((a, b) => a - b).map(x => [x, baseY - lift(x) - r() * rough]);
    for (const [px] of peaks) { const p = pts.find(q => q[0] === px); if (p) p[1] -= rough; }   // the summits stand clear
    for (let level = 0, amp = rough * 0.9; level < 3; level++, amp *= 0.55) {
      const next = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], mx = (ax + bx) / 2;
        next.push([mx + (r() - 0.5) * (bx - ax) * 0.3, (ay + by) / 2 + (r() - 0.6) * amp], [bx, by]);
      }
      pts = next;
    }
    return pts;
  };
  const P2 = p => f1(p[0]) + ',' + f1(p[1]);
  const toD = (pts, bottom) => 'M ' + f1(pts[0][0]) + ',' + bottom + ' L ' + pts.map(P2).join(' L ') + ' L ' + f1(pts[pts.length - 1][0]) + ',' + bottom + ' Z';
  // the face away from the sun, left of each summit: along the ridge from the saddle up to the summit, down a jagged
  // arete, and back up the gully under the saddle
  const shaded = (pts, peaks, seed, footY) => {
    const r = rng(seed); let d = '';
    for (const [px, , w] of peaks) {
      let s = -1;
      pts.forEach((p, i) => { if (Math.abs(p[0] - px) < w * 0.1 && (s < 0 || p[1] < pts[s][1])) s = i; });
      if (s < 1) continue;
      let e = s;
      for (let i = s - 1; i >= 0 && pts[i][0] > px - w * 0.85; i--) if (pts[i][1] > pts[e][1]) e = i;
      if (e === s) continue;
      const [sx, sy] = pts[s], [ex] = pts[e], span = sx - ex, ax = sx - span * (0.05 + r() * 0.2), arete = [];
      for (let k = 1; k <= 12; k++) { const u = k / 12; arete.push([sx + (ax - sx) * u + (r() - 0.5) * span * 0.12 * Math.sin(u * Math.PI), sy + (footY - sy) * u]); }
      d += 'M ' + pts.slice(e, s + 1).map(P2).join(' L ') + ' L ' + arete.map(P2).join(' L ') + ' L ' + f1(ex - span * 0.15) + ',' + f1(footY) + ' Z ';
    }
    return d;
  };
  const lines = [];
  // one range: lit snow cooling toward the foot, rock streaks that thicken below the snowline, the shaded faces, a
  // fine grain over it all, and mist gathering at its foot
  const range = (id, x0, x1, baseY, peaks, rough, footY, fade, snow, shade, a) => {
    const pts = ridge(id * 4 + 1, x0, x1, baseY, peaks, rough), top = Math.min(...pts.map(p => p[1])), d = toD(pts, H + 20), span = footY + fade - top;
    lines.push(pts);
    D.add('<clipPath id="m' + id + '"><path d="' + d + '"/></clipPath>');
    base.push('<path d="' + d + '" fill="' + D.lin([[0, snow], [0.45, snow], [0.82, mix(snow, shade, 0.4)], [1, mistC]], 0, top, 0, footY + fade) + '"/>');
    const line = Math.min(0.9, Math.max(0.15, S.snow * (sky === 'snow' ? 1.3 : 1)) * (footY - top) / span), rock = T(P.rock);
    const g = '<rect x="-100" y="' + f1(top) + '" width="' + (W + 200) + '" height="' + f1(span) + '" fill="' + D.lin([[0, rock, 0.08], [line, rock, 0.08], [Math.min(0.95, line + 0.1), rock, 0.5], [1, mistC, 0]], 0, top, 0, footY + fade) + '" filter="url(#streak)"/>'
      + '<path d="' + shaded(pts, peaks, id * 7 + 3, footY + fade * 0.5) + '" fill="' + D.lin([[0, shade, a], [0.65, shade, a * 0.8], [1, mistC, 0]], 0, top, 0, footY + fade) + '" filter="url(#soften)"/>';
    base.push('<g clip-path="url(#m' + id + ')"><g filter="url(#grain)">' + g + '</g></g>');
    base.push('<rect x="-300" y="' + f1(footY - 50) + '" width="' + (W + 600) + '" height="' + f1(fade + 50) + '" fill="' + D.lin([[0, mistC, 0], [0.6, mistC, fog ? 1 : 0.6], [1, mistC, fog ? 1 : 0.5]], 0, footY - 50, 0, footY + fade) + '" filter="url(#veil)"/>');
  };
  const X = (...ps) => ps.map(([x, h, w]) => [x * W, h, w * W]);
  // far ranges, pale and fine, across the whole width; nearer ones bolder
  range(1, -80, W + 80, 480, X([0.05, 50, 0.09], [0.19, 44, 0.1], [0.33, 66, 0.08], [0.46, 54, 0.09], [0.58, 82, 0.07], [0.7, 58, 0.09], [0.8, 96, 0.08], [0.93, 70, 0.09]), 16, 500, 40, T(P.far), T(mix(P.shade, P.far, 0.4)), 0.5);
  range(2, -80, W + 80, 552, X([0.28, 56, 0.1], [0.44, 38, 0.08], [0.61, 70, 0.08], [0.74, 112, 0.07], [0.89, 66, 0.09]), 14, 572, 44, T(mix(P.far, P.snow, 0.5)), T(mix(P.shade, P.far, 0.2)), 0.62);
  // the two tall peaks, one each side, the middle left open for the clock
  range(3, -100, 0.46 * W, 655, X([0.12, 372, 0.2], [0.03, 250, 0.07], [0.27, 150, 0.1]), 18, 640, 60, T(P.snow), T(P.shade), 0.78);
  range(4, 0.58 * W, W + 100, 665, X([0.85, 252, 0.12], [0.96, 168, 0.07], [0.72, 92, 0.07]), 16, 652, 56, T(P.snow), T(P.shade), 0.78);

  base.push(airVeil(D, W, H, wx, time, 560));   // haze or dust between the ranges and the slopes

  /* ---------- the pine slopes, coming down from both sides into a valley of fog ---------- */
  const pr = rng(29), trees = [[], [], []], warm = [[], [], [], [], [], []], bloom = [[], []];
  const tree = (x, y, h) => {   // a fir: a slender spire of drooping tiers
    const w = h * 0.2, tiers = 7; let d = 'M ' + f1(x) + ',' + f1(y - h);
    for (let t = 1; t <= tiers; t++) { const ty = y - h + (h * t) / tiers, tw = w * Math.pow(t / tiers, 0.9); d += ' L ' + f1(x + tw) + ',' + f1(ty) + ' L ' + f1(x + tw * 0.4) + ',' + f1(ty - h * 0.035); }
    for (let t = tiers; t >= 1; t--) { const ty = y - h + (h * t) / tiers, tw = w * Math.pow(t / tiers, 0.9); d += ' L ' + f1(x - tw * 0.4) + ',' + f1(ty - h * 0.035) + ' L ' + f1(x - tw) + ',' + f1(ty); }
    return d + ' Z ';
  };
  const slope = (side, topY, footX) => {   // the slope's top edge: from the screen's edge down into the valley
    const x0 = side < 0 ? -40 : W + 40;
    return u => [x0 + (footX - x0) * u, topY + (H + 40 - topY) * Math.pow(u, 1.7)];
  };
  const groundC = night ? mix(S.ground[0], '#141d40', 0.8) : time === 'dusk' ? mix(S.ground[0], '#8a6a9c', 0.3) : S.ground[0], groundK = S.ground[1];
  for (const edge of [slope(-1, 560, 0.42 * W), slope(1, 592, 0.58 * W)]) {
    const pts = []; for (let u = 0; u <= 1.001; u += 0.05) pts.push(edge(u));
    base.push('<path d="M ' + f1(edge(0)[0]) + ',' + (H + 40) + ' L ' + pts.map(P2).join(' L ') + ' Z" fill="' + D.lin([[0, T(mix(mix(P.pine[0], P.mist, 0.6), groundC, groundK))], [1, T(mix(mix(P.pine[1], P.mist, 0.3), groundC, groundK * 0.85))]], 0, 560, 0, H) + '"/>');
    lines.push(pts);
    // rows of firs down the slope, small and pale near the top, taller and darker below
    for (let row = 0; row < 8; row++) {
      const depth = row / 7, h = 24 + depth * 54, band = depth < 0.3 ? 0 : depth < 0.65 ? 1 : 2;
      for (let u = 0.01; u < 0.99; u += (0.009 + pr() * 0.008) * (1 + depth * 1.3)) {
        const [x, y] = edge(u), ty = y + row * (20 + depth * 12) + pr() * 10 + 4;
        if (ty > H + 30) continue;
        const t = tree(x + (pr() - 0.5) * 8, ty, h * (0.7 + pr() * 0.6));
        if (S.larch && pr() < S.larch) warm[band + (pr() < 0.4 ? 3 : 0)].push(t); else if (S.bloom && band && pr() < S.bloom) bloom[pr() < 0.45 ? 1 : 0].push(t); else trees[band].push(t);
      }
    }
  }
  const pineC = P.pine.map((c, i) => T(S.pines ? mix(c, P.snow, S.pines * (1 - i * 0.25)) : c));
  const larchC = (S.larchC || ['#d9973c', '#c9742c']).map(c => (night ? mix(c, '#26305e', 0.66) : c));
  const band = i => {
    if (trees[i].length) base.push('<path d="' + trees[i].join('') + '" fill="' + (i ? pineC[i] : T(mix(pineC[0], P.mist, 0.3))) + '"/>');
    for (const j of [0, 1]) if (warm[i + j * 3].length) base.push('<path d="' + warm[i + j * 3].join('') + '" fill="' + T(mix(larchC[j], P.mist, [0.42, 0.18, 0][i])) + '"/>');
  };
  band(0);
  base.push('<rect x="-100" y="590" width="' + (W + 200) + '" height="130" fill="' + D.lin([[0, mistC, 0], [0.6, mistC, 0.5], [1, mistC, 0]], 0, 590, 0, 720) + '" filter="url(#veil)"/>');
  band(1); band(2);
  bloom.forEach((list, j) => { if (list.length) base.push('<path d="' + list.join('') + '" fill="' + T(night ? mix(S.bloomC[j], '#232d5c', 0.62) : S.bloomC[j]) + '"/>'); });
  // dark firs framing the edges, then fog filling the valley floor and along the bottom
  const front = [];
  for (const [x, h] of [[0.012, 330], [0.045, 250], [0.075, 190], [0.1, 140], [0.125, 100], [0.988, 340], [0.958, 270], [0.932, 205], [0.905, 150], [0.882, 110]]) front.push(tree(x * W, H + 30, h + pr() * 30));
  base.push('<path d="' + front.join('') + '" fill="' + T(mix(P.pine[2], '#0a1030', 0.2)) + '"/>');
  base.push('<ellipse cx="' + f1(W / 2) + '" cy="' + (H - 30) + '" rx="' + f1(W * 0.28) + '" ry="140" fill="' + mistC + '" opacity="' + (fog ? 1 : 0.7) + '" filter="url(#soft)"/>');
  base.push('<rect y="800" width="' + W + '" height="100" fill="' + D.lin([[0, mistC, 0], [0.7, mistC, 0.6], [1, mistC, 0.75]], 0, 800, 0, 900) + '"/>');
  if (fog) base.push('<rect width="' + W + '" height="' + H + '" fill="' + D.lin([[0, mistC, 0.1], [0.55, mistC, 0.5], [1, mistC, 0.45]], 0, 0, 0, H) + '"/>');

  // the skyline: the highest point of any ridge at each x, for the sun's mask and paths
  const at = (pts, x) => { if (x < pts[0][0] || x > pts[pts.length - 1][0]) return H; for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * ((x - x0) / (x1 - x0 || 1)); } return H; };
  const skyline = x => Math.min(...lines.map(p => at(p, x)));
  const summit = (pts, k) => { const p = pts.reduce((a, b) => (b[1] < a[1] ? b : a)); return [p[0] + 4, p[1] + 5, k]; };

  /* ---------- sun or moon: a soft disc on its own layer, in the right third, behind the ranges ---------- */
  const R = { dawn: 44, day: 40, dusk: 48, night: 34 }[time];
  const rising = (x0, dir) => u => { const x = x0 + 0.02 * W * u; return [x, skyline(x) + dir * (70 - 150 * u)]; };
  const path = { dawn: rising(0.7 * W, 1), day: quad([0.66 * W, 330], [0.76 * W, 150], [0.86 * W, 330]), dusk: rising(0.72 * W, -1), night: quad([0.64 * W, 300], [0.75 * W, 120], [0.86 * W, 300]) }[time];
  const sunAt = path(0.5), moonless = night && moon.lit < 0.03, moonK = night ? 0.3 + 0.7 * moon.lit : 1;
  const sunA = moonless ? 0 : fog ? 0.25 : storm ? 0 : dust ? 0.45 : haze ? 0.75 : { clear: 1, cloudy: 0.75, rain: 0.1, snow: 0.3 }[sky];
  let glow = null;
  if (sunA) {
    const disc = '<circle cx="' + f1(sunAt[0]) + '" cy="' + f1(sunAt[1]) + '" r="' + R + '"';
    if (night) {
      glow = { r: R * 4.5, stops: [[0, P.sun, 0.22 * sunA * moonK], [0.4, P.sun, 0.08 * sunA * moonK], [1, P.sun, 0]] };
      sunL.push(disc + ' fill="' + mix(skyC[1], P.sun, 0.1 * sunA * moonK) + '"/><path d="' + moonPath(sunAt[0], sunAt[1], R, moon, south) + '" fill="' + P.sun + '" opacity="' + (0.94 * sunA).toFixed(2) + '"/>');
    } else {
      glow = { r: R * 5, stops: [[0, P.sun, 0.55 * sunA], [0.35, P.warm, 0.22 * sunA], [1, P.warm, 0]] };
      sunL.push(disc + ' fill="' + P.sun + '" opacity="' + (0.95 * sunA).toFixed(2) + '"/>');
    }
  }

  /* ---------- clouds: soft banks on their own layer, behind the ranges, travelling slowly east; drawn over one period of
     the layer and a little more, so it repeats without a seam. Lower banks are warmer at dawn and dusk ---------- */
  const CX0 = -400, CP = W + 800, CO = 500, cspan = CP + CO;
  const cr = rng(19), banks = wx === 'clear' ? (night ? 1.5 : 3.5) : sky === 'cloudy' && !fog ? 6 : sky === 'rain' ? 9 : 5;
  const cloudC = sky === 'rain' ? T(mix(P.cloud, '#59627a', storm ? 0.55 : 0.3)) : T(P.cloud);
  let cl = '';
  for (let i = 0; i < Math.round(banks * cspan / 1440); i++) {
    const x = CX0 + cr() * cspan, y = 70 + cr() * 260, w = (0.12 + cr() * 0.12) * 1440 * Math.max(1, W / 1440), warmth = sky === 'rain' || storm || night ? 0 : (0.35 + 0.65 * (y - 70) / 260) * (time === 'day' ? 0.35 : 0.85);
    const c = night ? cloudC : mix(cloudC, T(P.warm), warmth * 0.85);
    for (let j = 0; j < 3; j++) cl += '<ellipse cx="' + f1(x + (j - 1) * w * 0.35) + '" cy="' + f1(y + (j - 1) * 14 + (cr() - 0.5) * 16) + '" rx="' + f1(w * (0.4 + cr() * 0.2)) + '" ry="' + f1(10 + cr() * 16) + '" fill="' + c + '" opacity="' + (sky === 'rain' ? 0.75 : 0.42 + warmth * 0.3).toFixed(2) + '"/>';
  }
  if (cl) cloudsL.push(seamless(D, '<g filter="url(#softX)">' + cl + '</g>', CX0, CP, CO, -200, 800));

  /* ---------- mist drifting through the valley on two layers: a veil at the mountains' feet travelling east, and banks
     low over the valley floor, in front of the pines, drifting the other way ---------- */
  const MX0 = -400, MP = W + 800, MO = 500;
  mistL.push(seamless(D, '<rect x="' + MX0 + '" y="560" width="' + (MP + MO) + '" height="70" fill="' + D.lin([[0, mistC, 0], [0.5, mistC, fog ? 0.9 : 0.55], [1, mistC, 0]], 0, 560, 0, 630) + '" filter="url(#veilX)"/>', MX0, MP, MO, 400, 400));
  // the low mist: separate wisps at different heights with clear air between them, so it never reads as a stripe
  const mb = rng(23); let banksLow = '';
  for (let x = MX0 + mb() * 200; x < MX0 + MP + MO; x += 330 + mb() * 380) {
    const y = 690 + mb() * 100, rx = 110 + mb() * 150;
    banksLow += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rx) + '" ry="' + f1(9 + mb() * 12) + '" opacity="' + (0.3 + mb() * 0.4).toFixed(2) + '"/>';
    if (mb() < 0.6) banksLow += '<ellipse cx="' + f1(x + rx * (0.5 + mb() * 0.5)) + '" cy="' + f1(y + (mb() - 0.3) * 24) + '" rx="' + f1(rx * (0.4 + mb() * 0.3)) + '" ry="' + f1(6 + mb() * 8) + '" opacity="' + (0.25 + mb() * 0.3).toFixed(2) + '"/>';
  }
  mist2L.push(seamless(D, '<g filter="url(#softX)" fill="' + mistC + '" opacity="' + (fog ? 0.9 : 0.75) + '">' + banksLow + '</g>', MX0, MP, MO, 500, 500));

  let skyMask = 'M -400,-400 L ' + (W + 400) + ',-400';
  for (let x = W + 400; x >= -400; x -= 8) skyMask += ' L ' + x + ',' + f1(Math.min(H, skyline(x)) + 3);
  skyMask += ' Z';
  const drift = { sakura: ['#f6cdd5', '#f1b3c0', '#fbe4e8'], autumn: ['#d6a04a', '#c97b3c', '#e2b65a'], spring: ['#e0583a', '#ef7a3c', '#f2a14a'], postmonsoon: ['#f7f1e4', '#f3c96a', '#eef0e2'] }[season];

  return {
    skyMask,
    dark: night,
    tone: night ? 'light' : 'dark',
    bg: skyC[3],
    paper: { alpha: 0, vignette: 'rgba(0,0,0,0)' },
    defs: D.list.join(''),
    layers: {
      base: { bbox: [0, 0, W, H], svg: base.join('') },
      sun: { bbox: [sunAt[0] - R * 1.4, sunAt[1] - R * 1.4, R * 2.8, R * 2.8], svg: sunL.join(''), key: night ? 'm' + moon.bucket + (south ? 's' : '') : '' },
      clouds: { bbox: [CX0, -80, CP, 520], svg: cloudsL.join(''), res: 0.5, loop: Math.round(CP / 4) },
      mist: { bbox: [MX0, 480, MP, 220], svg: mistL.join(''), res: 0.5, loop: Math.round(MP / 7) },
      mist2: { bbox: [MX0, 610, MP, 270], svg: mist2L.join(''), res: 0.5, loop: Math.round(MP / 5), dir: -1 },
    },
    sun: { at: sunAt, path, glow },
    anchors: { water: null, line: null, lantern: null, tips: [], leaves: drift && !night ? [-60, 560, 260, 300] : null, birds: [0.42 * W, 260], lights: [], stars: stars.slice(0, 30), fireflies: [0.2 * W, 720, 0.6 * W, 140] },
    palette: { rain: night ? '#a9b6c9' : '#6a7898', snow: '#ffffff', petals: drift || [], ripple: '#ffffff', bird: T(P.pine[2]), lantern: '#ffd28a', flash: '#ffffff', petalKind: drift && !night ? (season === 'autumn' ? 'leaf' : 'petal') : 'none' },
    light: { golden: { max: 0.3 }, cool: { max: 0.22 } },
    // snow blowing off the two great summits, water down the rock in the wet and melting seasons, and what lives there
    magic: {
      spindrift: [summit(lines[2], 1), summit(lines[3], 0.8)],
      falls: S.falls && !fog ? [[0.215 * W, 480, 640, 7 * S.falls], [0.075 * W, 520, 650, 5 * S.falls], [0.905 * W, 520, 655, 6 * S.falls]] : [],
      life: () => import('./life.js').then(m => m.Peaks), sky: Array.from({ length: 121 }, (_, i) => [i / 120 * W, skyline(i / 120 * W)]), ridge: lines[2].filter(([x]) => x > 0.135 * W && x < 0.42 * W),
    },
  };
}
