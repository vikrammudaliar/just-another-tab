// Sumi-e: paper, black ink and one red. A branch that follows the season, ink peaks with pines, a fisherman on a misty lake.
// The painting is 900 units tall and as wide as the screen's shape asks (SW); left things stay left, right things stay right.

import { rng, mix, f1, gauss, noise1, fbm, bez, polyTaper, taper, defsBuilder, skyOf, quad, moonPath, seamless, MAPLE_D } from '../../lib.js';

const FULL = { lit: 1, waxing: true };

export function paint({ time, wx, SW = 1440, season = 'plum', moon = FULL, south = false }) {
  const W = SW, H = 900, dx = W - 1440, cx = dx / 2;
  const { sky, fog, storm, haze, dust } = skyOf(wx);
  const night = time === 'night';
  const D = defsBuilder();
  const base = [], sunL = [], cloudsL = [], mistL = [], boatL = [], rodL = [], reedsL = [], branchL = [];

  const PAPER = '#efece4', INK = '#1f1e23';
  const dim = night ? 0.28 : 0;
  const RED = mix('#e2312c', '#3a2a30', dim), CRIMSON = mix('#c92431', '#2e2228', dim), PINK = mix('#f2879a', '#4a3a44', dim);
  const FX0 = -300, FW = W + 600;   // filter regions cover the whole painting

  D.add(`
    <filter id="ink" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="2" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.025 0.42" numOctaves="2" seed="6" result="dry"/>
      <feColorMatrix in="dry" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.2 0 0 0 -0.32" result="dryA"/>
      <feComposite in="d" in2="dryA" operator="in" result="dd"/>
      <feGaussianBlur in="d" stdDeviation="0.7" result="soft"/>
      <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0.86 0" result="sa"/>
      <feMerge><feMergeNode in="sa"/><feMergeNode in="dd"/></feMerge>
    </filter>
    <filter id="bleed" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="8" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="6"/>
    </filter>
    <filter id="wash" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="4" seed="14" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.4 5" result="b"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="3" result="gr"/>
      <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.4 0 0 0 0.15" result="ga"/>
      <feComposite in="b" in2="ga" operator="in"/>
    </filter>
    <filter id="color" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="5" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.5" result="s"/>
      <feGaussianBlur in="d" stdDeviation="3" result="b"/>
      <feComposite in="s" in2="b" operator="out" result="e"/>
      <feColorMatrix in="e" type="matrix" values="0.62 0 0 0 0 0 0.62 0 0 0 0 0 0.62 0 0 0 0 0 0.9 0" result="ed"/>
      <feMerge><feMergeNode in="s"/><feMergeNode in="ed"/></feMerge>
    </filter>
    <filter id="mist" filterUnits="userSpaceOnUse" x="${FX0 - 100}" y="-300" width="${FW + 200}" height="1500">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.014" numOctaves="3" seed="5" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="70" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="18"/>
    </filter>
    <filter id="mistX" filterUnits="userSpaceOnUse" x="-900" y="-300" width="${W + 2400}" height="1500">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.014" numOctaves="3" seed="5" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="70" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="18"/>
    </filter>
    <filter id="washX" filterUnits="userSpaceOnUse" x="-900" y="-200" width="${W + 2400}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="4" seed="14" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.4 5" result="b"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="3" result="gr"/>
      <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.4 0 0 0 0.15" result="ga"/>
      <feComposite in="b" in2="ga" operator="in"/>
    </filter>
    <filter id="soft" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300"><feGaussianBlur stdDeviation="1.6"/></filter>
    <filter id="ripple" filterUnits="userSpaceOnUse" x="${FX0}" y="0" width="${FW}" height="1000">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.16" numOctaves="2" seed="13" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="14" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1 2"/>
    </filter>
    <filter id="mottle" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.0024" numOctaves="4" seed="12"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.42 0 0 0 0 0.41 0 0 0 0 0.39 -1.6 0 0 0 1.0"/>
    </filter>`);

  /* ---------- paper and sky ---------- */
  base.push('<rect width="' + W + '" height="' + H + '" fill="' + PAPER + '"/>');
  base.push('<rect width="' + W + '" height="' + H + '" filter="url(#mottle)" opacity="' + (night ? 0.5 : 0.32) + '"/>');
  const tint = { dawn: [['#f2c9c3', 0.55], ['#f6dccd', 0.35]], day: [['#e6e9ea', 0], ['#ffffff', 0]], dusk: [['#e8b48d', 0.55], ['#f0c7a2', 0.45]], night: [['#191c29', 0.94], ['#373c4e', 0.82]] }[time];
  base.push('<rect width="' + W + '" height="' + H + '" fill="' + D.lin([[0, tint[0][0], tint[0][1]], [0.55, tint[1][0], tint[1][1]], [0.8, tint[1][0], night ? 0.62 : tint[1][1] * 0.3], [1, tint[1][0], night ? 0.5 : 0]], 0, 0, 0, H) + '"/>');
  // haze is a thin warm wash; a dust storm a sepia one, heaviest low down
  const skyWash = storm ? 0.52 : fog ? 0.26 : dust ? 0.46 : haze ? 0.2 : { clear: 0, cloudy: 0.22, rain: 0.42, snow: 0.3 }[sky];
  const washC = dust ? ['#8a6a40', '#a0804e'] : haze ? ['#a89c88', '#b4aa98'] : [fog ? '#9a9ca1' : '#6f7178', '#8b8d93'];
  if (skyWash && !night) base.push('<rect width="' + W + '" height="' + H + '" fill="' + D.lin(dust ? [[0, washC[0], skyWash * 0.6], [0.6, washC[1], skyWash], [1, washC[1], skyWash * 0.8]] : [[0, washC[0], skyWash], [0.6, washC[1], skyWash * 0.6], [1, washC[1], skyWash * 0.25]], 0, 0, 0, H) + '"/>');
  if (skyWash && night) base.push('<rect width="' + W + '" height="' + H + '" fill="#12131a" opacity="' + (skyWash * 0.5).toFixed(2) + '"/>');

  /* far ridgeline — the sun sets behind it */
  const farN = noise1(41);
  const farY = x => 620 - Math.min(1, Math.max(0, (x - 380) / 300)) ** 1.6 * (150 + 110 * fbm(farN, x * 0.006) + 40 * gauss(x, 1100 + dx, 220));
  let far = 'M 380,' + H;
  for (let x = 380; x <= W + 60; x += 6) far += ' L ' + x + ',' + f1(farY(x));
    far += ' L ' + (W + 60) + ',' + H + ' Z';

  /* ---------- clouds: grey ink bands on their own layer, travelling slowly east across the sky; drawn over one period
     of the layer and a little more, so the layer repeats without a seam ---------- */
  const CX0 = -300, CP = W + 600, CO = 420, cspan = CP + CO;
  let clouds = '';
  if (wx !== 'clear') {
    let c = ''; const cr = rng(51); const N = Math.round((sky === 'cloudy' ? 9 : sky === 'rain' ? 11 : 7) * cspan / 1440);
    for (let i = 0; i < N; i++) { const y = 60 + ((i * 0.618) % 1) * 360 + cr() * 30; c += '<ellipse cx="' + f1(CX0 + cr() * cspan) + '" cy="' + f1(y) + '" rx="' + f1(260 + cr() * 360) + '" ry="' + f1(18 + cr() * 26) + '" opacity="' + ((storm ? 0.4 : 0.25) + cr() * 0.35).toFixed(2) + '"/>'; }
    clouds += '<g filter="url(#mistX)" fill="' + (night ? '#4a4d58' : storm ? '#4a4c53' : '#5d5f66') + '">' + c + '</g>';
    let d = ''; for (let i = 0; i < Math.round(5 * cspan / 1440); i++) { const y = 90 + (i % 5) * 70 + cr() * 30, x = CX0 + cr() * cspan; d += '<path d="M' + f1(x) + ',' + f1(y) + ' q' + f1(140 + cr() * 120) + ',' + f1(-8 + cr() * 10) + ' ' + f1(320 + cr() * 260) + ',' + f1(-4 + cr() * 8) + '" stroke-width="' + f1(10 + cr() * 14) + '" opacity="' + (0.12 + cr() * 0.14).toFixed(2) + '"/>'; }
    clouds += '<g fill="none" stroke="' + (night ? '#8d91a0' : '#4c4e55') + '" stroke-linecap="round" filter="url(#washX)">' + d + '</g>';
  } else {
    // a clear sky still has a few long dry strokes of cloud drifting through, faint
    let d = ''; const cr = rng(53);
    for (let i = 0; i < Math.round(4 * cspan / 1440); i++) { const y = 70 + ((i * 0.618) % 1) * 230 + cr() * 30, x = CX0 + cr() * cspan; d += '<path d="M' + f1(x) + ',' + f1(y) + ' q' + f1(180 + cr() * 140) + ',' + f1(-10 + cr() * 8) + ' ' + f1(380 + cr() * 280) + ',' + f1(-4 + cr() * 8) + '" stroke-width="' + f1(8 + cr() * 10) + '" opacity="' + (0.07 + cr() * 0.08).toFixed(2) + '"/>'; }
    clouds += '<g filter="url(#washX)" fill="none" stroke="' + (night ? '#8b8e9c' : '#55575e') + '" stroke-linecap="round" opacity="' + (night ? 1.6 : 1) + '">' + d + '</g>';
  }
  cloudsL.push(seamless(D, clouds, CX0, CP, CO, -200, 900));

  /* ---------- far range: soft blurred ink ---------- */
  const farInk = night ? '#575a66' : sky === 'snow' ? '#a0a2a8' : '#8c8e94';
  base.push('<g filter="url(#wash)"><path d="' + far + '" fill="' + D.lin([[0, farInk, 0.72], [0.4, farInk, 0.3], [0.78, farInk, 0]], 0, 330, 0, 640) + '"/></g>');

  /* ---------- near peaks ---------- */
  const peaks = [[930, 600], [1004, 452], [1048, 470], [1104, 344], [1150, 400], [1196, 286], [1240, 360], [1286, 330], [1338, 420], [1400, 470], [1500, 560]].map(([x, y]) => [x + dx, y]);
  const pN = noise1(77), ridgePts = [];
  for (let i = 0; i < peaks.length - 1; i++) { const [x0, y0] = peaks[i], [x1, y1] = peaks[i + 1]; for (let k = 0; k < 10; k++) { const u = k / 10, x = x0 + (x1 - x0) * u; ridgePts.push([x, y0 + (y1 - y0) * u + 9 * (fbm(pN, (x - dx) * 0.05) - 0.5)]); } }
  ridgePts.push(peaks[peaks.length - 1]);
  const peakD = 'M ' + (900 + dx) + ',' + (H - 120) + ' L ' + ridgePts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' L ') + ' L ' + (1520 + dx) + ',' + (H - 120) + ' Z';
  const peakInk = night ? '#2c2e38' : sky === 'snow' ? '#6c6e75' : '#4a4b51';
  base.push('<g filter="url(#wash)"><path d="' + peakD + '" fill="' + D.lin([[0, peakInk, 0.9], [0.3, peakInk, 0.55], [0.62, peakInk, 0.12], [0.85, peakInk, 0]], 0, 286, 0, 680) + '"/></g>');
  if (sky === 'snow') base.push('<g filter="url(#wash)"><path d="' + peakD + '" fill="' + D.lin([[0, '#fbfaf6', 0.92], [0.18, '#fbfaf6', 0.5], [0.3, '#fbfaf6', 0]], 0, 286, 0, 680) + '"/></g>');
  let cont = ''; const cr2 = rng(29);
  cont += '<path d="' + polyTaper(ridgePts.filter(p => p[1] < 600), (u, p) => 1.1 + 3.6 * Math.max(0, Math.min(1, (520 - p[1]) / 230)), 0.5, 5) + '"/>';
  peaks.forEach(([x, y], i) => {
    if (y > 440 || i === 0 || i === peaks.length - 1) return;
    const idx = i * 10;
    [-1, 1].forEach(dir => {
      const seg = []; for (let k = 2; k <= 8; k++) { const p = ridgePts[idx + dir * k]; if (p) seg.push([p[0] - dir * (10 + k * 1.5), p[1] + 22 + k * 3]); }
      if (seg.length > 3 && cr2() < 0.85) cont += '<path d="' + polyTaper(seg, u => 2.2 * (1 - u) + 0.3, 0.4, idx + dir) + '" opacity="' + (0.6 + cr2() * 0.3).toFixed(2) + '"/>';
    });
    const len = 60 + cr2() * 60, ddx = -(20 + cr2() * 30);
    cont += '<path d="' + taper([[[x - 4, y + 18], [x - 4 + ddx * 0.4, y + 18 + len * 0.4], [x - 4 + ddx * 0.8, y + 18 + len * 0.7], [x - 4 + ddx, y + 18 + len]]], 1.8, 0.3) + '" opacity=".55"/>';
  });
  const inkN = night ? '#14151b' : INK;
  base.push('<g fill="' + inkN + '" filter="url(#ink)" opacity=".85">' + cont + '</g>');
  const pine = (x, y, s) => {
    let d = '<path d="' + taper([[[x, y], [x - 4 * s, y - 20 * s], [x + 6 * s, y - 36 * s], [x + 2 * s, y - 58 * s]]], 3.4 * s, 1 * s) + '"/>';
    const pr = rng(Math.round(x - dx));
    [[-16, -26, 22], [12, -38, 18], [-10, -48, 16], [6, -58, 12], [18, -20, 14]].forEach(([px, py, w]) => {
      for (let k = 0; k < 9; k++) { const u = pr() * 2 - 1; d += '<ellipse cx="' + f1(x + (px + u * w * 0.6) * s) + '" cy="' + f1(y + (py - pr() * 4 * (1 - u * u)) * s) + '" rx="' + f1((2.6 + pr() * 3.4) * s) + '" ry="' + f1((1.4 + pr() * 1.2) * s) + '"/>'; }
      d += '<path d="M' + f1(x) + ',' + f1(y + py * s * 0.8) + ' L' + f1(x + px * s) + ',' + f1(y + py * s) + '" stroke="' + inkN + '" stroke-width="' + f1(1.2 * s) + '"/>';
    });
    return d;
  };
  base.push('<g fill="' + inkN + '" filter="url(#ink)">' + pine(1196 + dx, 292, 1.15) + pine(1290 + dx, 336, 0.7) + '</g>');

  if (time === 'dawn') base.push('<rect x="0" y="380" width="' + W + '" height="300" fill="' + D.lin([[0, '#efb3a8', 0], [0.6, '#efb3a8', wx === 'clear' ? 0.4 : 0.26], [1, '#efb3a8', 0]], 0, 380, 0, 680) + '"/>');

  /* mist dissolves the mountain feet */
  const mistC = night ? '#3a3d48' : mix(PAPER, '#8b8d93', skyWash * 0.6);
  const band = (y, op, rx = 420, seedShift = 0) => { const mr = rng(Math.round(y) + seedShift); let s = ''; const n = Math.ceil((W - 200) / 230) + 1; for (let i = 0; i < n; i++) s += '<ellipse cx="' + f1(300 + i * 230 + mr() * 120) + '" cy="' + f1(y + (mr() - 0.5) * 24) + '" rx="' + f1(rx * (0.6 + mr() * 0.6)) + '" ry="' + f1(22 + mr() * 22) + '"/>'; return '<g filter="url(#mist)" fill="' + mistC + '" opacity="' + op + '">' + s + '</g>'; };
  const mk = (fog ? 2 : { clear: 1, cloudy: 1.15, rain: 1.4, snow: 1.25 }[sky]) * (time === 'dawn' ? 1.3 : 1);
  base.push(band(612, Math.min(0.95, 0.75 * mk)), band(560, Math.min(0.9, 0.4 * mk), 360));
  if (fog) base.push('<rect width="' + W + '" height="' + H + '" fill="' + D.lin([[0, mistC, 0.1], [0.45, mistC, 0.45], [0.75, mistC, 0.3], [1, mistC, 0.12]], 0, 0, 0, H) + '"/>', band(700, 0.5, 520, 3));
  // the drifting mist: banks across one period of its layer and a little more, so it travels without a seam
  const MX0 = -300, MP = W + 600, MO = 400;
  const drifting = (y, op, rx, seed) => { const mr = rng(seed); let s = ''; const n = Math.ceil((MP + MO) / 230); for (let i = 0; i < n; i++) s += '<ellipse cx="' + f1(MX0 + i * 230 + mr() * 120) + '" cy="' + f1(y + (mr() - 0.5) * 24) + '" rx="' + f1(rx * (0.6 + mr() * 0.6)) + '" ry="' + f1(22 + mr() * 22) + '"/>'; return '<g filter="url(#mistX)" fill="' + mistC + '" opacity="' + op + '">' + s + '</g>'; };
  mistL.push(seamless(D, drifting(590, Math.min(0.7, (fog ? 0.6 : 0.32) * mk), 380, 9) + drifting(660, fog ? 0.45 : 0.18, 460, 11), MX0, MP, MO, 300, 600));

  /* ---------- the lake ---------- */
  const lakeInk = night ? '#202129' : '#3d3c42', inkF = night ? '#121218' : INK;
  let fs = ''; const fsr = rng(83);
  [[340, 120], [560, 90], [800, 150]].forEach(([c0, wdt]) => { const c = c0 + cx; for (let i = 0; i < 16; i++) { const x = c + (fsr() - 0.5) * wdt, edge = 1 - Math.abs(x - c) / (wdt / 2 + 1), h = 6 + fsr() * 22 * edge, y = 612 + fsr() * 4; fs += '<path d="M' + f1(x) + ',' + f1(y - h) + ' L' + f1(x + 3 + h * 0.18) + ',' + f1(y) + ' L' + f1(x - 3 - h * 0.18) + ',' + f1(y) + ' Z"/>'; } fs += '<ellipse cx="' + c + '" cy="613" rx="' + f1(wdt * 0.7) + '" ry="5"/>'; });
  const shoreTint = { sakura: '#d79aa6', summer: '#5d7a57', autumn: '#a85a3c', spring: '#d0703c', hot: '#b0904e', monsoon: '#4f7a4a', postmonsoon: '#6d8a5a' }[season];
  base.push('<g fill="' + (shoreTint ? mix(night ? '#2c2f3c' : '#7a7b81', shoreTint, night ? 0.2 : 0.5) : night ? '#2c2f3c' : '#7a7b81') + '" opacity=".38" filter="url(#wash)">' + fs + '</g>');
  let wtr = ''; const wr = rng(66);
  [[420, 662, 160], [900, 676, 120], [330, 760, 260], [760, 790, 300], [520, 846, 380], [980, 838, 160]].forEach(([x0, y, w], i) => { const x = x0 + cx, h = 2 + i * 0.6; wtr += '<path d="' + taper([[[x, y], [x + w * 0.33, y - h * (0.5 + wr())], [x + w * 0.66, y + h * 0.6], [x + w, y + (wr() - 0.5) * 4]]], h * 1.8, h * 0.25, 0.9) + '" opacity="' + (0.12 + wr() * 0.16).toFixed(2) + '"/>'; });
  base.push('<g fill="' + lakeInk + '" filter="url(#ink)">' + wtr + '</g>');
  base.push('<g fill="' + (night ? '#2a2c38' : '#5d5e64') + '" opacity=".7" filter="url(#ink)" transform="translate(' + f1(dx * 0.8) + ' 0)"><path d="M932,642 q22,6 46,-2 l-4,4 q-20,6 -38,0 z M952,640 l2,-9 l5,0 l1,9 z M948,631 l8,-6 l8,6 z"/></g>');

  /* ---------- the fisherman (own layer: he bobs) ---------- */
  const BX = 690 + cx, BY = 716;
  const hullPts = []; for (let i = 0; i <= 30; i++) hullPts.push(bez([[BX - 86, BY - 8], [BX - 30, BY + 9], [BX + 40, BY + 9], [BX + 92, BY - 12]], i / 30));
  const hull = polyTaper(hullPts, u => 1.5 + 10 * Math.sin(Math.PI * u) ** 0.8, 0.25, 7);
  const canopy = 'M' + (BX - 52) + ',' + (BY - 2) + ' C' + (BX - 50) + ',' + (BY - 30) + ' ' + (BX - 4) + ',' + (BY - 34) + ' ' + (BX + 4) + ',' + (BY - 2) + ' Z';
  const body = taper([[[BX + 44, BY - 2], [BX + 42, BY - 12], [BX + 40, BY - 22], [BX + 38, BY - 30]]], 12, 8, 0.2);
  const hat = 'M' + (BX + 21) + ',' + (BY - 30) + ' L' + (BX + 39) + ',' + (BY - 44) + ' L' + (BX + 58) + ',' + (BY - 30) + ' Q' + (BX + 39) + ',' + (BY - 26) + ' ' + (BX + 21) + ',' + (BY - 30) + ' Z';
  const rod = taper([[[BX + 46, BY - 20], [BX + 90, BY - 52], [BX + 140, BY - 90], [BX + 186, BY - 118]]], 2.4, 0.5, 0.2);
  const boatG = '<path d="' + canopy + '" fill="' + (night ? '#3a3b46' : '#77777d') + '" opacity=".85"/><g fill="' + inkF + '"><path d="' + hull + '"/><path d="' + body + '"/><path d="' + hat + '"/>' +
    '<path d="' + taper([[[BX - 52, BY - 2], [BX - 50, BY - 30], [BX - 4, BY - 34], [BX + 4, BY - 2]]], 2.6, 1.6, 0.4) + '"/></g>';
  boatL.push('<g opacity=".22" filter="url(#ripple)" transform="translate(0 ' + (2 * BY + 12) + ') scale(1 -1)"><g filter="url(#ink)">' + boatG + '</g></g>');
  boatL.push('<g filter="url(#ink)">' + boatG + '</g>');
  rodL.push('<g filter="url(#ink)" fill="' + inkF + '"><path d="' + rod + '"/><path d="' + taper([[[BX + 40, BY - 24], [BX + 43, BY - 22], [BX + 46, BY - 21], [BX + 50, BY - 20]]], 5, 4, 0.1) + '"/></g>');
  if (night) boatL.push('<circle cx="' + (BX - 54) + '" cy="' + (BY - 12) + '" r="4" fill="#ffb070"/>');
  if (sky === 'snow') boatL.push('<g fill="#fbfaf6" filter="url(#soft)"><path d="' + taper([[[BX - 50, BY - 22], [BX - 40, BY - 34], [BX - 10, BY - 36], [BX + 2, BY - 22]]], 5, 3, 0.5) + '"/><path d="' + taper([[[BX + 24, BY - 33], [BX + 34, BY - 40], [BX + 46, BY - 40], [BX + 55, BY - 33]]], 3, 2, 0.4) + '"/></g>');

  /* ---------- rocky bank; reeds in their own layer so they can sway ---------- */
  const rocks = ['M -20,905 L -20,800 L 40,770 L 96,782 L 150,748 L 214,770 L 262,812 L 300,850 L 330,905 Z', 'M 170,905 L 210,846 L 268,836 L 330,860 L 372,905 Z'];
  base.push('<g filter="url(#wash)">' + rocks.map((d, i) => '<path d="' + d + '" fill="' + D.lin([[0, night ? '#24252e' : '#55565c', 0.95], [0.6, night ? '#2c2d36' : '#7c7d82', 0.55], [1, night ? '#2c2d36' : '#8a8b90', 0.2]], 0, i ? 836 : 748, 0, 905) + '"/>').join('') + '</g>');
  let rk = '';
  [[[-20, 800], [40, 770], [96, 782], [150, 748], [214, 770], [262, 812], [300, 850]], [[210, 846], [268, 836], [330, 860], [372, 905]], [[150, 748], [140, 800], [118, 850]], [[96, 782], [110, 830]], [[262, 812], [240, 860]]].forEach((pts, i) => {
    const dense = []; for (let k = 0; k < pts.length - 1; k++) for (let m = 0; m < 6; m++) { const u = m / 6; dense.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u]); }
    dense.push(pts[pts.length - 1]); rk += '<path d="' + polyTaper(dense, u => i < 2 ? 4.2 - 2 * u : 2.4 * (1 - u) + 0.4, 0.6, 30 + i) + '"/>';
  });
  let dots = ''; const dr2 = rng(97); for (let i = 0; i < 26; i++) { const x = 10 + dr2() * 300, y = 760 + dr2() * 60; dots += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(2 + dr2() * 2.6) + '" ry="' + f1(1.4 + dr2() * 1.6) + '"/>'; }
  base.push('<g fill="' + inkF + '" filter="url(#ink)">' + rk + dots + '</g>');
  if (sky === 'snow') base.push('<g fill="#fbfaf6" filter="url(#wash)"><path d="M -20,806 L 40,776 L 96,788 L 150,754 L 214,776 L 262,818 L 250,826 L 210,792 L 150,772 L 96,800 L 40,792 L -20,822 Z"/></g>');
  let reeds = ''; const rr2 = rng(24);
  for (let i = 0; i < 15; i++) { const x0 = 30 + rr2() * 250, y0 = 790 + rr2() * 30, len = 120 + rr2() * 170, lean = 40 + rr2() * 120, x1 = x0 + lean, y1 = y0 - len; reeds += '<path d="' + taper([[[x0, y0], [x0 + lean * 0.1, y0 - len * 0.45], [x0 + lean * 0.5, y0 - len * 0.85], [x1, y1 + (rr2() < 0.4 ? len * 0.25 : 0)]]], 3.6 + rr2() * 2, 0.3, 0.35) + '" opacity="' + (0.7 + rr2() * 0.3).toFixed(2) + '"/>'; }
  reedsL.push('<g fill="' + inkF + '" filter="url(#ink)">' + reeds + '</g>');

  /* ---------- the branch (own layer: it sways): buds in winter, plum, then cherry blossom, green leaves, red maple; in the
     Indian year flame of the forest in spring, flame trees in summer, rain-beaded leaves in the monsoon, night jasmine after it ---------- */
  const inkB = night ? '#101016' : INK;
  const limbs = [
    [[[-60, 104], [60, 120], [170, 150], [290, 156]], [[290, 156], [400, 162], [520, 196], [650, 214]]],
    [[[150, 146], [190, 200], [228, 252], [292, 286]]], [[[262, 158], [300, 120], [350, 92], [430, 78]]],
    [[[392, 166], [430, 210], [470, 250], [520, 270]]], [[[500, 194], [560, 180], [620, 160], [700, 150]]],
    [[[560, 204], [600, 240], [640, 268], [690, 312]]], [[[80, 126], [110, 170], [120, 220], [150, 262]]],
  ];
  const widths = [[46, 4], [10, 1.2], [9, 1.2], [8, 1], [7, 1], [6, 0.9], [8, 1]];
  const limbD = limbs.map((s, i) => taper(s, widths[i][0], widths[i][1], i ? 0.35 : 0.55));
  const tw = rng(9), twigs = [], tips = [];
  limbs.forEach((segs, i) => segs.forEach(sg => { for (let k = 1; k < 5; k++) { const t = 0.15 + k * 0.2 + tw() * 0.08, p = bez(sg, t), a = (tw() < 0.5 ? -1 : 1) * (0.5 + tw() * 0.9) + (i === 0 ? 0.3 : 0), l = 18 + tw() * 34, q = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; twigs.push(taper([[p, [p[0] + (q[0] - p[0]) * 0.35, p[1] + (q[1] - p[1]) * 0.35], [p[0] + (q[0] - p[0]) * 0.7, p[1] + (q[1] - p[1]) * 0.7], q]], 2.4, 0.5, 0.2)); tips.push(q, p); } }));
  limbs.forEach(segs => tips.push(segs[segs.length - 1][3]));
  const fr = rng(31); let flw = '', hearts = '', buds = '', wet = '';
  const flower = (x, y, r, col) => {
    const a0 = fr() * 72, side = fr() < 0.22; let s = '';
    for (let p = 0; p < (side ? 3 : 5); p++) { if (!side && fr() < 0.12) continue; const a = side ? (-150 + p * 60 + fr() * 14) * Math.PI / 180 : (a0 + p * 72 + (fr() - 0.5) * 16) * Math.PI / 180, d = r * (0.46 + fr() * 0.12); s += '<ellipse cx="' + f1(x + Math.cos(a) * d) + '" cy="' + f1(y + Math.sin(a) * d * (side ? 0.6 : 1)) + '" rx="' + f1(r * (0.42 + fr() * 0.14)) + '" ry="' + f1(r * (0.38 + fr() * 0.14)) + '"/>'; }
    flw += '<g fill="' + col + '" opacity="' + (0.7 + fr() * 0.26).toFixed(2) + '">' + s + '</g>';
    if (!side) hearts += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r * 0.13) + '"/>';
  };
  const dimC = c => mix(c, '#3a2a30', dim);
  const SAKURA = ['#f6cdd5', '#f1b3c0', '#fbe4e8', '#eaa0b2', '#f8d9de'].map(dimC);
  const GREEN = ['#6f8f5a', '#58784a', '#89a56b', '#4a6640', '#7b9a55'].map(c => mix(c, '#2a2f33', dim * 1.6));
  const MAPLE = ['#c8432b', '#d55a2a', '#b8322a', '#e08a2e', '#a8302a', '#d9772f'].map(dimC);
  const pal = season === 'sakura' ? SAKURA : [RED, RED, CRIMSON, PINK, PINK, mix(RED, PINK, 0.5), mix(PINK, PAPER, 0.3)];
  const pick = list => list[Math.floor(fr() * list.length)];
  const leaf = (x, y, len, w, a, col) => {
    const ca = Math.cos(a), sa = Math.sin(a), mx = x + ca * len * 0.45, my = y + sa * len * 0.45;
    return '<path d="M' + f1(x) + ',' + f1(y) + ' Q' + f1(mx - sa * w) + ',' + f1(my + ca * w) + ' ' + f1(x + ca * len) + ',' + f1(y + sa * len) + ' Q' + f1(mx + sa * w) + ',' + f1(my - ca * w) + ' ' + f1(x) + ',' + f1(y) + ' Z" fill="' + col + '" opacity="' + (0.75 + fr() * 0.25).toFixed(2) + '"/>';
  };
  const bloom = [];
  const chance = { winter: 0.45, plum: 0.78, sakura: 0.92, summer: 0.85, autumn: 0.8, cool: 0.5, spring: 0.86, hot: 0.85, monsoon: 0.9, postmonsoon: 0.85 }[season] * (sky === 'snow' ? 0.55 : 1);
  const PALASH = ['#e5532a', '#ef6a2c', '#f28a35', '#d8442a'].map(dimC), GULMOHAR = ['#d8302a', '#e5452e', '#c92a26', '#ef6236'].map(dimC);
  let drops = '';
  // a palash flower: a curved orange claw, like a parrot's beak, hanging from a dark calyx
  const beak = (x, y, len, a, col) => {
    const c = Math.cos(a), sn = Math.sin(a), w = len * 0.24, mx = x + c * len * 0.5 - sn * len * 0.42, my = y + sn * len * 0.5 + c * len * 0.42;
    return '<path d="M' + f1(x - sn * w) + ',' + f1(y + c * w) + ' Q' + f1(mx - sn * w * 0.5) + ',' + f1(my + c * w * 0.5) + ' ' + f1(x + c * len) + ',' + f1(y + sn * len) + ' Q' + f1(mx + sn * w * 0.4) + ',' + f1(my - c * w * 0.4) + ' ' + f1(x + sn * w) + ',' + f1(y - c * w) + ' Z" fill="' + col + '" opacity="' + (0.82 + fr() * 0.16).toFixed(2) + '"/>';
  };
  // a fine pinnate leaf, gulmohar's: a midrib and a row of tiny leaflets each side
  const fern = (x, y, len, a, col) => {
    const c = Math.cos(a), sn = Math.sin(a); let d = 'M' + f1(x) + ',' + f1(y) + ' L' + f1(x + c * len) + ',' + f1(y + sn * len);
    for (let u = 0.15; u < 1; u += 0.12) for (const side of [-1, 1]) { const px = x + c * len * u, py = y + sn * len * u, l = len * 0.16 * (1 - u * 0.5); d += ' M' + f1(px) + ',' + f1(py) + ' l' + f1((c * 0.5 - sn * side) * l) + ',' + f1((sn * 0.5 + c * side) * l); }
    return '<path d="' + d + '" stroke="' + col + '" stroke-width="1.3" fill="none" opacity=".8"/>';
  };
  tips.forEach(([x, y]) => {
    if (fr() > chance) return;
    const j = () => (fr() - 0.5) * 22;
    if (season === 'winter' || season === 'cool') { const bc = season === 'winter' ? CRIMSON : dimC('#8a6a3a'); buds += '<circle cx="' + f1(x + j() * 0.5) + '" cy="' + f1(y + j() * 0.5) + '" r="' + f1(1.6 + fr() * 1.5) + '" fill="' + (fr() < 0.6 ? bc : mix(bc, inkB, 0.45)) + '"/>'; return; }
    bloom.push([x, y]);
    if (season === 'spring') {
      const n = 3 + Math.floor(fr() * 4), a0 = 1.2 + (fr() - 0.5) * 0.8;
      if (fr() < 0.4) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(10 + fr() * 10) + '" fill="' + PALASH[2] + '"/>';
      for (let k = 0; k < n; k++) flw += beak(x + j() * 0.4, y + j() * 0.3, 12 + fr() * 9, a0 + (k - n / 2) * 0.45, pick(PALASH));
      buds += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(2.4 + fr() * 1.4) + '" fill="' + mix(inkB, '#5a2a1a', 0.4) + '"/>';
      return;
    }
    if (season === 'hot') {
      if (fr() < 0.55) flw += fern(x, y, 26 + fr() * 22, 0.3 + fr() * 2.4, pick(GREEN));
      const n = 1 + Math.floor(fr() * 3);
      if (fr() < 0.4) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(9 + fr() * 10) + '" fill="' + GULMOHAR[3] + '"/>';
      for (let k = 0; k < n; k++) { const fx = x + j(), fy = y + (fr() - 0.5) * 18, rr = 6 + fr() * 8; flower(fx, fy, rr, pick(GULMOHAR)); if (fr() < 0.5) flw += '<ellipse cx="' + f1(fx + rr * 0.3) + '" cy="' + f1(fy - rr * 0.35) + '" rx="' + f1(rr * 0.3) + '" ry="' + f1(rr * 0.22) + '" fill="#f6efe2" opacity=".85"/>'; }
      return;
    }
    if (season === 'monsoon') {
      const n = 2 + Math.floor(fr() * 3), a0 = 0.6 + fr() * 2;
      if (fr() < 0.45) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(11 + fr() * 12) + '" fill="' + GREEN[1] + '"/>';
      for (let k = 0; k < n; k++) {
        const a = a0 + (k - n / 2) * 0.7 + (fr() - 0.5) * 0.4, len = 16 + fr() * 18;
        flw += leaf(x + j() * 0.4, y + j() * 0.4, len, 4 + fr() * 4, a, pick(GREEN));
        if (fr() < 0.55) { const dx = x + Math.cos(a) * len * 0.95, dy = y + Math.sin(a) * len * 0.95 + 3; drops += '<circle cx="' + f1(dx) + '" cy="' + f1(dy) + '" r="' + f1(1.8 + fr() * 1.4) + '" fill="#fbfaf6" stroke="' + mix(inkB, PAPER, 0.4) + '" stroke-width=".6" opacity=".9"/>'; }
      }
      return;
    }
    if (season === 'postmonsoon') {
      const n = 1 + Math.floor(fr() * 3);
      if (fr() < 0.5) flw += leaf(x, y, 16 + fr() * 12, 4 + fr() * 3, 0.5 + fr() * 2.2, pick(GREEN));
      for (let k = 0; k < n; k++) {   // parijat: a white star of petals round an orange tube
        const fx = x + j(), fy = y + (fr() - 0.5) * 16, rr = 5 + fr() * 4, a0 = fr() * 6.28; let st = '';
        for (let q = 0; q < 6; q++) { const a = a0 + q * 1.047; st += '<ellipse cx="' + f1(fx + Math.cos(a) * rr * 0.55) + '" cy="' + f1(fy + Math.sin(a) * rr * 0.55) + '" rx="' + f1(rr * 0.5) + '" ry="' + f1(rr * 0.2) + '" transform="rotate(' + f1(a * 57.3) + ' ' + f1(fx + Math.cos(a) * rr * 0.55) + ' ' + f1(fy + Math.sin(a) * rr * 0.55) + ')"/>'; }
        flw += '<g fill="' + dimC('#fbf8f0') + '" stroke="' + mix(inkB, PAPER, 0.7) + '" stroke-width=".5" opacity=".95">' + st + '</g><circle cx="' + f1(fx) + '" cy="' + f1(fy) + '" r="' + f1(rr * 0.22) + '" fill="' + dimC('#ef8a2a') + '"/>';
      }
      return;
    }
    if (season === 'summer') {
      const n = 2 + Math.floor(fr() * 3), a0 = 0.4 + fr() * 2.2;
      if (fr() < 0.35) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(10 + fr() * 10) + '" fill="' + GREEN[2] + '"/>';
      for (let k = 0; k < n; k++) flw += leaf(x + j() * 0.4, y + j() * 0.4, 14 + fr() * 16, 3.5 + fr() * 3.5, a0 + (k - n / 2) * 0.7 + (fr() - 0.5) * 0.4, pick(GREEN));
      return;
    }
    if (season === 'autumn') {
      const n = 1 + Math.floor(fr() * 3);
      if (fr() < 0.4) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(9 + fr() * 10) + '" fill="' + MAPLE[1] + '"/>';
      for (let k = 0; k < n; k++) flw += '<path d="' + MAPLE_D + '" transform="translate(' + f1(x + j()) + ' ' + f1(y + j() * 0.8) + ') rotate(' + Math.round(fr() * 360) + ') scale(' + (0.9 + fr() * 0.7).toFixed(2) + ')" fill="' + pick(MAPLE) + '" opacity="' + (0.8 + fr() * 0.2).toFixed(2) + '"/>';
      return;
    }
    const n = (season === 'sakura' ? 2 : 1) + Math.floor(fr() * 3);
    if (fr() < 0.45) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(9 + fr() * 10) + '" fill="' + (season === 'sakura' ? SAKURA[3] : PINK) + '"/>';
    for (let k = 0; k < n; k++) flower(x + j(), y + (fr() - 0.5) * 18, (season === 'sakura' ? 6 : 5) + fr() * 9, pick(pal));
    if (fr() < 0.6) buds += '<circle cx="' + f1(x + (fr() - 0.5) * 26) + '" cy="' + f1(y + (fr() - 0.5) * 22) + '" r="' + f1(2.2 + fr() * 2) + '" fill="' + pal[Math.floor(fr() * 3)] + '"/>';
  });
  // smaller on narrower screens, where the clock takes more of the width: it stays clear of the name above and the clock to its right
  const BS = Math.min(0.78, W / 2100), BT = 100, bt = ([x, y]) => [x * BS, y * BS + BT];
  branchL.push('<g transform="translate(0 ' + BT + ') scale(' + BS + ')">');
  branchL.push('<g filter="url(#bleed)" opacity=".14">' + wet + '</g>');
  branchL.push('<g filter="url(#bleed)" opacity=".42"><path d="' + limbD[0] + '" fill="' + inkB + '"/></g>');
  branchL.push('<g fill="' + inkB + '" filter="url(#ink)">' + limbD.map(d => '<path d="' + d + '"/>').join('') + twigs.map(d => '<path d="' + d + '"/>').join('') + '</g>');
  branchL.push('<g filter="url(#color)">' + flw + buds + '</g>' + drops + '<g fill="' + (season === 'sakura' ? dimC('#c8506a') : mix(CRIMSON, '#3a1018', 0.45)) + '" opacity="' + (season === 'sakura' ? 0.5 : 0.6) + '">' + hearts + '</g>');
  if (sky === 'snow') branchL.push('<g fill="#fbfaf6" filter="url(#soft)" opacity=".95">' + limbs.slice(0, 5).map((s, i) => '<path transform="translate(0 -' + (i ? 3 : 9) + ')" d="' + taper(s, widths[i][0] * 0.42, 0.6, 0.6) + '"/>').join('') + '</g>');
  branchL.push('</g>');

  const peakY = x => { if (x < ridgePts[0][0] || x > ridgePts[ridgePts.length - 1][0]) return H; for (let i = 1; i < ridgePts.length; i++) if (ridgePts[i][0] >= x) { const [x0, y0] = ridgePts[i - 1], [x1, y1] = ridgePts[i], u = (x - x0) / (x1 - x0 || 1); return y0 + (y1 - y0) * u; } return H; };
  /* ---------- sun or moon: their own layer, moved along the phase's path; the scene hides them behind the hills ---------- */
  const R = { dawn: 60, day: 54, dusk: 72, night: 52 }[time];
  // to the right, over the peaks, so the middle of the sky stays open for the clock
  const skyline = x => Math.min(farY(x), peakY(x));
  const rising = (x0, dir) => u => { const x = x0 + 20 * u; return [x, skyline(x) + dir * (70 - 140 * u)]; };
  const path = { dawn: rising(1320 + dx, 1), day: quad([1240 + dx, 300], [1330 + dx, 90], [1420 + dx, 300]), dusk: rising(1360 + dx, -1), night: quad([1220 + dx, 300], [1320 + dx, 100], [1420 + dx, 300]) }[time];
  const at = path(0.5);
  let glow = null;
  if (night) {
    const veiled = wx !== 'clear', k = 0.35 + 0.65 * moon.lit;
    if (sky !== 'rain' && moon.lit > 0.03) {
      glow = { r: 200, stops: [[0, '#d9d6cc', (veiled ? 0.22 : 0.28) * k], [0.5, '#a9a8a6', (veiled ? 0.08 : 0.1) * k], [1, '#a9a8a6', 0]] };
      const vis = veiled ? (fog ? 0.22 : 0.35) : 0.96;
      sunL.push('<g filter="url(#soft)"><circle cx="' + f1(at[0]) + '" cy="' + f1(at[1]) + '" r="' + R + '" fill="#f1ede1" opacity="' + (0.06 * vis).toFixed(3) + '"/><path d="' + moonPath(at[0], at[1], R, moon, south) + '" fill="#f1ede1" opacity="' + vis + '"/></g>');
    }
  } else {
    const sunA = fog ? 0.2 : dust ? 0.5 : haze ? 0.75 : { clear: 1, cloudy: 0.32, rain: 0, snow: 0.22 }[sky];
    if (sunA) {
      if (time !== 'day') glow = { r: R * 4, stops: [[0, RED, 0.18 * sunA], [1, RED, 0]] };
      sunL.push('<g filter="url(#color)" opacity="' + sunA + '"><circle cx="' + f1(at[0]) + '" cy="' + f1(at[1]) + '" r="' + R + '" fill="' + (time === 'dawn' ? mix(RED, '#f08a6a', 0.35) : RED) + '"/></g>');
    }
  }

  let skyMask = 'M -400,-400 L ' + (W + 400) + ',-400';
  for (let x = W + 400; x >= -400; x -= 8) skyMask += ' L ' + x + ',' + f1(Math.min(x < 380 ? 620 : farY(Math.min(x, W + 60)), peakY(x)) + 6);
  skyMask += ' Z';

  return {
    skyMask,
    dark: night,
    bg: night ? '#1f222c' : { dawn: '#ecdcd4', day: '#ebe8e0', dusk: '#e6d2bd' }[time],
    paper: { alpha: night ? 0.7 : 0.5, vignette: night ? 'rgba(0,0,0,.38)' : 'rgba(91,83,72,.2)' },
    defs: D.list.join(''),
    layers: {
      base: { bbox: [0, 0, W, H], svg: base.join('') },
      sun: { bbox: [at[0] - R * 1.6, at[1] - R * 1.6, R * 3.2, R * 3.2], svg: sunL.join(''), key: night ? 'm' + moon.bucket + (south ? 's' : '') : '' },
      clouds: { bbox: [CX0, -60, CP, 620], svg: cloudsL.join(''), res: 0.6, loop: Math.round(CP / 3.2) },
      mist: { bbox: [MX0, 470, MP, 300], svg: mistL.join(''), res: 0.5, loop: Math.round(MP / 6) },
      boat: { bbox: [BX - 110, BY - 60, 230, 150], svg: boatL.join(''), pivot: [BX, BY] },
      rod: { bbox: [BX + 20, BY - 140, 200, 140], svg: rodL.join('') },
      reeds: { bbox: [-40, 470, 500, 450], svg: reedsL.join(''), pivot: [150, 812] },
      branch: { bbox: [-110 * BS, 10 * BS + BT, 900 * BS, 400 * BS], svg: branchL.join(''), pivot: bt([-60, 104]) },
    },
    anchors: {
      water: [320 + cx * 0.5, 650, Math.min(W - 520, 1100 + cx), 872],
      line: null,
      lantern: night ? [BX - 54, BY - 12] : null,
      tips: bloom.map(bt),
      birds: [700 + cx, 300],
      lights: [], stars: [],
      fireflies: [0, 600, 620 + cx, 270],
    },
    sun: { at, path, glow },
    // a drop of sumi where you click, rings under the pointer, cranes, moonlight on the lake; the fisherman's boat drifts
    // and his rod twitches when a fish bites (the canvas draws the line)
    magic: { drop: ['#1c1b20'], ripples: true, cranes: true, glitter: true, angler: { pivot: [BX, BY], hands: [BX + 46, BY - 21], tip: [BX + 186, BY - 118], water: [BX + 192, BY + 22], drift: 46, period: 170, bite: 41, col: lakeInk, float: RED } },
    puppets: ['boat', 'rod'],
    light: { golden: { blend: 'multiply', max: 0.55, bg: 'linear-gradient(to top, rgb(255,186,128) 0%, rgba(255,206,160,.85) 50%, rgba(255,226,196,.55) 100%)' } },
    palette: { rain: night ? '#a9adbb' : '#4f5158', snow: '#fdfcf8', petals: { plum: [RED, PINK, CRIMSON, mix(PINK, PAPER, 0.3)], sakura: SAKURA, autumn: MAPLE, spring: PALASH, hot: GULMOHAR, postmonsoon: ['#fbf8f0', '#f6f1e4', '#ef8a2a'] }[season] || [], ripple: lakeInk, bird: INK, lantern: '#ff9a5a', flash: '#f4f2ea', petalKind: { plum: 'petal', sakura: 'petal', autumn: 'leaf', spring: 'petal', hot: 'petal', postmonsoon: 'petal' }[season] || 'none' },
  };
}
