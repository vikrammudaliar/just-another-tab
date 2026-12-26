// Small deterministic drawing helpers shared by the painters.

export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
export const f1 = v => v.toFixed(1);
export const gauss = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
export const noise1 = seed => { const r = rng(seed), t = []; for (let i = 0; i < 1024; i++) t.push(r()); return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return t[i & 1023] * (1 - u) + t[(i + 1) & 1023] * u; }; };
export const fbm = (n, x, o = 4) => { let a = 0, amp = 0.5, f = 1, s = 0; for (let k = 0; k < o; k++) { a += amp * n(x * f); s += amp; amp *= 0.5; f *= 2.03; } return a / s; };
export const bez = (p, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]); };

/** A filled brush stroke along a polyline; wfn(u, point) gives the width at each point. */
export function polyTaper(pts, wfn, wob = 0.3, seed = 1) {
  const Lp = [], Rp = [], tN = noise1(seed);
  pts.forEach((pt, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
    const w = Math.max(0.3, wfn(i / (pts.length - 1), pt) * (1 - wob / 2 + wob * tN(i * 0.4)) / 2);
    Lp.push([pt[0] - dy / m * w, pt[1] + dx / m * w]); Rp.push([pt[0] + dy / m * w, pt[1] - dx / m * w]);
  });
  return 'M' + Lp.map(q => f1(q[0]) + ',' + f1(q[1])).join(' L') + ' L' + Rp.reverse().map(q => f1(q[0]) + ',' + f1(q[1])).join(' L') + ' Z';
}

/** A tapering stroke along chained cubic segments [[p0, c1, c2, p1], ...]. */
export function taper(segs, w0, w1, wob = 0.3, steps = 22) {
  const pts = []; segs.forEach((sg, si) => { for (let i = si ? 1 : 0; i <= steps; i++) pts.push(bez(sg, i / steps)); });
  return polyTaper(pts, u => w0 + (w1 - w0) * u ** 0.8, wob, pts.length * 13 + Math.round(segs[0][0][0]));
}

/** Collects <defs> for one painting: gradients get unique ids. */
export function defsBuilder() {
  const list = []; let gid = 0;
  const stops = s => s.map(([o, c, a = 1]) => '<stop offset="' + o + '" stop-color="' + c + '" stop-opacity="' + a + '"/>').join('');
  return {
    list,
    add: s => list.push(s),
    lin(s, x1, y1, x2, y2) { const id = 'g' + (gid++); list.push('<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops(s) + '</linearGradient>'); return 'url(#' + id + ')'; },
    box(s) { const id = 'g' + (gid++); list.push('<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + stops(s) + '</linearGradient>'); return 'url(#' + id + ')'; },
    rad(s) { const id = 'g' + (gid++); list.push('<radialGradient id="' + id + '">' + stops(s) + '</radialGradient>'); return 'url(#' + id + ')'; },
  };
}

/**
 * Normalises the eight weathers onto the three skies each painter draws (clear, cloudy, rain, snow), plus flags for
 * fog, storm, haze and dust. Haze and dust draw as a cloudy sky unless a painter does more with them.
 */
export const skyOf = wx => ({ sky: wx === 'storm' ? 'rain' : wx === 'fog' || wx === 'haze' || wx === 'dust' ? 'cloudy' : wx, fog: wx === 'fog', storm: wx === 'storm', haze: wx === 'haze' || wx === 'dust', dust: wx === 'dust' });

/** The temperate season nearest an Indian one (see season.js), for a painter that only knows the temperate year. */
export const temperateOf = season => ({ cool: 'winter', spring: 'sakura', hot: 'summer', monsoon: 'summer', postmonsoon: 'autumn' })[season] || season;

/**
 * The air itself, as a veil over the far part of a painting: haze is a pale, warm milkiness thickest toward the
 * horizon; a dust storm is an ochre murk with streaks of blown dust. Returns SVG (empty in other weathers).
 * @param {object} D a defsBuilder @param {number} horizon where the veil is thickest
 */
export function airVeil(D, W, H, wx, time, horizon = 600) {
  if (wx !== 'haze' && wx !== 'dust') return '';
  const night = time === 'night', dust = wx === 'dust';
  const c = night ? (dust ? '#4a3f33' : '#3c4258') : dust ? '#c9a06a' : time === 'dusk' ? '#e6c3a3' : time === 'dawn' ? '#ead7cc' : '#e4ddd0';
  const a = dust ? 0.62 : 0.42, id = 'veil' + wx;
  let out = '<rect width="' + W + '" height="' + H + '" fill="' + D.lin([[0, c, a * 0.45], [horizon / H, c, a], [1, c, a * 0.7]], 0, 0, 0, H) + '"/>';
  if (dust) {
    D.add('<filter id="' + id + '" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.0025 0.03" numOctaves="3" seed="21"/><feColorMatrix values="0 0 0 0 0.62  0 0 0 0 0.45  0 0 0 0 0.25  0 0 0 1.6 -0.55"/></filter>');
    out += '<rect width="' + W + '" height="' + H + '" filter="url(#' + id + ')" opacity="' + (night ? 0.25 : 0.55) + '"/>';
  }
  return out;
}

/** A maple leaf, 16 units across, centred on 0,0 (shared by the painters and the canvas). */
export const MAPLE_D = 'M0,-8 L1.6,-3.2 L5.4,-6 L4.4,-1.6 L8.4,-1 L4.2,1.6 L5.4,4.6 L1.2,3.2 L0.4,8 L-0.4,8 L-1.2,3.2 L-5.4,4.6 L-4.2,1.6 L-8.4,-1 L-4.4,-1.6 L-5.4,-6 L-1.6,-3.2 Z';

/** A point along a quadratic curve a → c → b, as a function of u in 0..1 (the sun's and moon's paths). */
export const quad = (a, c, b) => u => [0, 1].map(k => (1 - u) * (1 - u) * a[k] + 2 * (1 - u) * u * c[k] + u * u * b[k]);

/**
 * The lit part of the moon as a path: the bright limb on one side, the terminator as half an ellipse.
 * Lit on the right while waxing in the northern hemisphere; mirrored in the southern.
 * @param {{lit: number, waxing: boolean}} moon from season.moonPhase
 */
export function moonPath(x, y, r, moon, south = false) {
  const right = moon.waxing !== south, crescent = moon.lit < 0.5, tx = r * Math.abs(1 - 2 * moon.lit);
  const outer = right ? 1 : 0, inner = right === crescent ? 0 : 1;
  return 'M' + f1(x) + ',' + f1(y - r) + ' A' + f1(r) + ',' + f1(r) + ' 0 0 ' + outer + ' ' + f1(x) + ',' + f1(y + r) + ' A' + f1(tx) + ',' + f1(r) + ' 0 0 ' + inner + ' ' + f1(x) + ',' + f1(y - r) + ' Z';
}

/**
 * Makes a travelling layer's picture repeat seamlessly every P units from x0 (scene.js slides two copies of it side by
 * side). Draw the content over x0 .. x0 + P + O: the last O units are faded in over the first O, so the right edge
 * runs straight on into the left. Filters and all, since the fade is applied to the finished picture.
 * @param {object} D a defsBuilder @param {string} svg the content @param {number} y0 @param {number} h its rough extent
 */
export function seamless(D, svg, x0, P, O, y0 = -1000, h = 3000) {
  const id = 'sl' + D.list.length, region = 'maskUnits="userSpaceOnUse" x="' + (x0 - 2 * P) + '" y="' + y0 + '" width="' + 5 * P + '" height="' + h + '"';
  const ramp = (k, a, b) => '<linearGradient id="' + id + k + '" gradientUnits="userSpaceOnUse" x1="' + x0 + '" y1="0" x2="' + (x0 + O) + '" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="' + a + '"/><stop offset="1" stop-color="#fff" stop-opacity="' + b + '"/></linearGradient>';
  const mask = k => '<mask id="' + id + k + 'm" ' + region + '><rect x="' + (x0 - 2 * P) + '" y="' + y0 + '" width="' + 5 * P + '" height="' + h + '" fill="url(#' + id + k + ')"/></mask>';
  D.add(ramp('a', 0, 1) + ramp('b', 1, 0) + mask('a') + mask('b'));
  return '<g mask="url(#' + id + 'am)">' + svg + '</g><g mask="url(#' + id + 'bm)"><g transform="translate(' + -P + ' 0)">' + svg + '</g></g>';
}
