// Night sky: the real sky over where you are, now. Two thousand stars to the fifth magnitude and more, in their
// colours, with the constellations' figures drawn faintly between them and their names; the Milky Way from its real
// outline; the moon where it is, in its phase; Mercury, Venus, Mars, Jupiter and Saturn where their orbits put them,
// named; all turning slowly with the hour, seen from a dark hillside facing the equator, a tent glowing and someone at
// a telescope beside it, a lone tree on the skyline. At dusk the brightest stars come out first; by day the sky is blue,
// the sun crosses it and clouds drift; the season's tree and snow on the hills come with the year. Meteors streak now
// and then, more in the nights of the great showers (the Quadrantids, Lyrids, Eta Aquariids, Perseids, Orionids,
// Leonids and Geminids), from their radiants. Click a bright star to have it named; click anywhere else in the sky for
// a meteor.
//
// Astronomy, roughly: the sidereal time and the sun from the usual low-precision formulas, the moon from its main
// terms (to a degree), the planets from JPL's Keplerian elements for 1800 to 2050 (to a fraction of a degree), the stars
// from the Hipparcos catalogue (see data.js). The sky is seen through a wide stereographic lens, so the figures keep
// their shapes. Drawn on a plain 2D canvas: the Milky Way and the land are painted on layers of their own, the Milky Way
// again every half minute as the sky turns; each frame adds the stars, the planets, the moon and what moves.

import { STARS, NAMES, LABELS, LINES, MILKY } from './data.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const norm = d => ((d % 360) + 360) % 360;

/* ---------- astronomy ---------- */

const daysJ2000 = ms => ms / 86400000 - 10957.5;
const gmst = d => norm(280.46061837 + 360.98564736629 * d);
const OBL = 23.4393 * RAD;
// an ecliptic direction (longitude, latitude in degrees) as right ascension and declination
function eclToEq(lon, lat) {
  const l = lon * RAD, b = lat * RAD, x = Math.cos(b) * Math.cos(l), y = Math.cos(b) * Math.sin(l), z = Math.sin(b);
  const ye = y * Math.cos(OBL) - z * Math.sin(OBL), ze = y * Math.sin(OBL) + z * Math.cos(OBL);
  return [norm(Math.atan2(ye, x) / RAD), Math.atan2(ze, Math.hypot(x, ye)) / RAD];
}
function sunEq(d) {
  const g = (357.528 + 0.9856003 * d) * RAD, L = 280.46 + 0.9856474 * d;
  return eclToEq(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g), 0);
}
function moonEq(d) {
  const L = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD;
  return eclToEq(L + 6.289 * Math.sin(M), 5.128 * Math.sin(F));
}
// JPL's approximate Keplerian elements (a, e, I, L, long. perihelion, long. node) at J2000, and their rates a century
const ORBITS = {
  Mercury: [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081], -0.4, '#d9cfc4'],
  Venus: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418], -4.4, '#fff8e6'],
  Earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0], 0, ''],
  Mars: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343], -1.5, '#ff9a6a'],
  Jupiter: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106], -9.4, '#fbeed2'],
  Saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794], -8.9, '#f1dca6'],
};
function helio(name, T) {
  const [e0, rate] = ORBITS[name], [a, e, I, L, wb, O] = e0.map((v, i) => v + rate[i] * T);
  const w = (wb - O) * RAD, M = ((L - wb) % 360) * RAD, i = I * RAD, o = O * RAD;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E);
  return [
    (Math.cos(w) * Math.cos(o) - Math.sin(w) * Math.sin(o) * Math.cos(i)) * x + (-Math.sin(w) * Math.cos(o) - Math.cos(w) * Math.sin(o) * Math.cos(i)) * y,
    (Math.cos(w) * Math.sin(o) + Math.sin(w) * Math.cos(o) * Math.cos(i)) * x + (-Math.sin(w) * Math.sin(o) + Math.cos(w) * Math.cos(o) * Math.cos(i)) * y,
    Math.sin(w) * Math.sin(i) * x + Math.cos(w) * Math.sin(i) * y,
  ];
}
function planetEq(name, d) {
  const T = d / 36525, p = helio(name, T), e = helio('Earth', T), g = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
  const ye = g[1] * Math.cos(OBL) - g[2] * Math.sin(OBL), ze = g[1] * Math.sin(OBL) + g[2] * Math.cos(OBL);
  const r = Math.hypot(...p), delta = Math.hypot(...g), mag = ORBITS[name][2] + 5 * Math.log10(r * delta);
  return [norm(Math.atan2(ye, g[0]) / RAD), Math.atan2(ze, Math.hypot(g[0], ye)) / RAD, mag];
}
// the great meteor showers: peak (month, day), radiant (ra, dec), how strong at the peak
const SHOWERS = [['Quadrantids', 1, 3, 230, 49, 110], ['Lyrids', 4, 22, 271, 34, 18], ['Eta Aquariids', 5, 6, 338, -1, 50], ['Perseids', 8, 12, 48, 58, 100], ['Orionids', 10, 21, 95, 16, 20], ['Leonids', 11, 17, 152, 22, 15], ['Geminids', 12, 14, 112, 33, 150]];

// a star's colour from its B-V index
const starCol = bv => (bv < 0 ? [176, 196, 255] : bv < 0.4 ? [228, 236, 255] : bv < 0.8 ? [255, 248, 232] : bv < 1.2 ? [255, 226, 186] : bv < 1.6 ? [255, 198, 150] : [255, 172, 128]);

// the parsed catalogues, made once
let SKY = null;
function sky() {
  if (SKY) return SKY;
  const stars = STARS.split(';').map(s => { const [ra, dec, mag, bv] = s.split(',').map(Number); return { ra, dec, mag, col: starCol(bv), ph: (ra * 7.3 + dec * 3.1) % TAU }; });
  const cons = Object.fromEntries(LABELS.split(';').map(s => { const [id, name] = s.split(','); return [id, name]; }));
  for (const s of NAMES.split(';')) { const [i, name, c] = s.split(':'); stars[+i].name = name; stars[+i].con = cons[c] || ''; }
  const labels = LABELS.split(';').map(s => { const [, name, ra, dec, rank] = s.split(','); return { name, ra: +ra, dec: +dec, rank: +rank }; });
  const lines = LINES.split(';').map(s => { const [rank, pts] = s.split('|'); return { rank: +rank, pts: pts.split(' ').map(p => p.split(',').map(Number)) }; });
  const milky = MILKY.split(';').map(s => { const [lvl, pts] = s.split('|'); return { lvl: +lvl, pts: pts.split(' ').map(p => p.split(',').map(Number)) }; });
  return (SKY = { stars, labels, lines, milky });
}

// the hour's sky, from the zenith to the horizon, and the land
const HOUR = {
  dawn: { sky: ['#1b2550', '#5a5a92', '#f0a882'], land: '#14131f', lim: 2.6, glow: '#ffb48a' },
  day: { sky: ['#3d7fd0', '#79b2e8', '#cbe6f7'], land: '#3e4a46', lim: -5, glow: '#fff4d8' },
  dusk: { sky: ['#151d45', '#4b3f7e', '#ee8f6a'], land: '#120f1a', lim: 2.6, glow: '#ff9a6a' },
  night: { sky: ['#03060f', '#0a1230', '#1a2650'], land: '#05070c', lim: 5.3, glow: null, night: true },
};
const WX = {
  clear: { cover: 0, clouds: 0 }, cloudy: { cover: 0.45, clouds: 7 }, fog: { cover: 0.7, clouds: 2, fog: 1 }, haze: { cover: 0.25, clouds: 1, fog: 0.4 },
  dust: { cover: 0.35, clouds: 1, fog: 0.6, dust: 1 }, rain: { cover: 0.95, clouds: 9, rain: 1 }, snow: { cover: 0.85, clouds: 8, snow: 1 }, storm: { cover: 1, clouds: 10, rain: 1.6 },
};
const TREE = { winter: null, cool: '#3b4a34', plum: '#c98aa6', sakura: '#e7a9bf', spring: '#5d7f42', summer: '#3d6a3a', hot: '#6b6a3a', monsoon: '#3a6d3e', autumn: '#a5592e', postmonsoon: '#41713e' };

export class NightSky {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'night', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false, lat: 35, lon: 0 };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.4e6; this.slow = 0; this.flashV = 0; this.offset = 0;
    this.seed = (Date.now() & 0xffff) + 401; this.r = rngOf(this.seed);
    this.meteors = []; this.nextMeteor = 4; this.tag = null; this.motes = []; this.mwAt = -99;
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { const r = canvas.getBoundingClientRect(); this.poke(e.clientX - r.left, e.clientY - r.top); } };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) addEventListener('pointerdown', this.onDown, { passive: true });
    document.addEventListener('visibilitychange', this.onVis);
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(dpr, Math.sqrt(this.budget / (w * h)));
    const cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.W = w; this.H = h; this.k = k;
    this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean, lat?: number, lon?: number, at?: number}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2), this.look.moon?.waxing, Math.round(this.look.lat ?? 0), Math.round(this.look.lon ?? 0)].join();
    const before = key();
    if (look.at != null) this.offset = look.at - Date.now();   // the page's clock (a fixed one in screenshots)
    Object.assign(this.look, look);
    if (key() !== before) this.build();
    if (!this.raf) this.render();
  }

  now() { return Date.now() + this.offset; }

  build() {
    const H0 = HOUR[this.look.time] || HOUR.night, X = WX[this.look.wx] || WX.clear, u = clamp(this.look.u ?? 0.5, 0, 1);
    // stars come out through the dusk and fade through the dawn; a bright moon and cloud hide the faint ones
    let lim = H0.lim;
    if (this.look.time === 'dusk') lim = lerp(1, 4, u); else if (this.look.time === 'dawn') lim = lerp(4, 0.5, u);
    if (this.look.time === 'night' && (this.look.moon?.lit ?? 0) > 0.7) lim -= 0.5;
    lim -= X.cover * 2.5 + (X.fog || 0) * 1.5;
    this.pal = { ...H0, X, lim };
    this.camera();
    this.paintLand();
    this.mwAt = -99; this.cacheAt = -99; this.motes = [];
    if (!this.raf) this.render();
  }

  // a wide stereographic lens, looking toward the equator a third of the way up the sky, the horizon low on the screen
  camera() {
    const W = this.W, H = this.H, lat = this.look.lat ?? 35, az = (lat >= 0 ? 180 : 0) * RAD, alt = 32 * RAD;
    const c = [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt)], U = [Math.cos(az), -Math.sin(az), 0];
    const V = [U[1] * c[2] - U[2] * c[1], U[2] * c[0] - U[0] * c[2], U[0] * c[1] - U[1] * c[0]];
    const f = (W / 2) / (2 * Math.tan(62 * RAD / 2)), horizonY = H * 0.8;
    this.cam = { c, U, V, f, cy: horizonY - 2 * Math.tan(alt / 2) * f };
  }

  // equatorial to the local sky ([east, north, up]) at this moment, and on to the screen
  local(ra, dec) {
    const H = (this.lst - ra) * RAD, d = dec * RAD, p = this.phi;
    return [-Math.cos(d) * Math.sin(H), Math.cos(p) * Math.sin(d) - Math.sin(p) * Math.cos(d) * Math.cos(H), Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H)];
  }
  project(v) {
    const C = this.cam, d = v[0] * C.c[0] + v[1] * C.c[1] + v[2] * C.c[2], k = Math.min(60, 2 / (1 + d));
    return [this.W / 2 + (v[0] * C.U[0] + v[1] * C.U[1] + v[2] * C.U[2]) * k * C.f, C.cy - (v[0] * C.V[0] + v[1] * C.V[1] + v[2] * C.V[2]) * k * C.f, d];
  }
  // where the sky is turned to now
  orient() {
    const d = daysJ2000(this.now());
    this.d = d; this.lst = norm(gmst(d) + (this.look.lon ?? 0)); this.phi = (this.look.lat ?? 35) * RAD;
  }

  /* ---------- the land ---------- */

  paintLand() {
    const W = this.W, H = this.H, k = this.k, P = this.pal, r = rngOf(this.seed + 5), season = this.look.season;
    const top = this.landTop = Math.floor(H * 0.58), c = this.land || (this.land = document.createElement('canvas'));
    c.width = Math.round(W * k); c.height = Math.round((H - top) * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, -top * k);
    const day = this.look.time === 'day', ink = day ? mixHex(P.land, '#7a8a6a', 0.25) : P.land;
    const hill = x => H * (0.8 + 0.035 * Math.sin(x / W * 5.3 + 1.2) + 0.02 * Math.sin(x / W * 11.7 + 0.4) + 0.012 * Math.sin(x / W * 23 + 2));
    this.hill = hill;
    // a far ridge, paler with the air, then the near hills
    g.fillStyle = day ? mixHex(P.sky[2], '#5f7a86', 0.45) : mixHex(P.land, P.sky[2], 0.22);
    g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, H * (0.775 + 0.02 * Math.sin(x / W * 8.1 + 3) + 0.012 * Math.sin(x / W * 17))); g.lineTo(W, H); g.closePath(); g.fill();
    g.fillStyle = ink; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, hill(x)); g.lineTo(W, H); g.closePath(); g.fill();
    if (season === 'winter' || this.look.wx === 'snow') { g.strokeStyle = day ? 'rgba(250,252,255,0.9)' : 'rgba(170,185,215,0.35)'; g.lineWidth = H * 0.008; g.beginPath(); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, hill(x) + H * 0.004); g.stroke(); }
    // a pair of pines on the skyline at the right, the season's snow on them in winter
    for (const [fx, sc] of [[0.85, 1], [0.885, 0.72]]) {
      const tx = W * fx, ty = hill(tx) + 2, th = H * 0.16 * sc, tiers = 5;
      g.fillStyle = ink; g.fillRect(tx - th * 0.015, ty - th * 0.2, th * 0.03, th * 0.2);
      for (let i = 0; i < tiers; i++) { const top = ty - th + i * th * 0.17, bot = top + th * 0.28, w = th * (0.1 + i * 0.045); g.beginPath(); g.moveTo(tx, top); g.lineTo(tx - w, bot); g.lineTo(tx + w, bot); g.closePath(); g.fill(); }
      if (season === 'winter' && day) { g.fillStyle = 'rgba(250,252,255,0.9)'; for (let i = 0; i < tiers; i++) { const top = ty - th + i * th * 0.17, w = th * (0.1 + i * 0.045) * 0.5; g.beginPath(); g.moveTo(tx, top); g.lineTo(tx - w, top + th * 0.12); g.lineTo(tx + w, top + th * 0.12); g.closePath(); g.fill(); } g.fillStyle = ink; }
    }
    void TREE; void r;
    // the camp at the left: a tent, someone at a telescope
    const cx = W * 0.16, cy = hill(cx) + H * 0.01, ts = H * 0.06;
    g.fillStyle = day ? '#d9894a' : ink; g.beginPath(); g.moveTo(cx - ts, cy); g.lineTo(cx, cy - ts * 0.85); g.lineTo(cx + ts, cy); g.closePath(); g.fill();
    this.tent = { x: cx, y: cy, s: ts };
    const px = cx + ts * 1.9, py = hill(px) + H * 0.006, ps = H * 0.05;
    g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = ps * 0.06;
    g.beginPath(); g.arc(px, py - ps * 0.88, ps * 0.1, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(px - ps * 0.12, py - ps * 0.75); g.lineTo(px + ps * 0.1, py - ps * 0.75); g.lineTo(px + ps * 0.08, py - ps * 0.3); g.lineTo(px - ps * 0.1, py - ps * 0.3); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(px - ps * 0.06, py - ps * 0.3); g.lineTo(px - ps * 0.08, py); g.moveTo(px + ps * 0.05, py - ps * 0.3); g.lineTo(px + ps * 0.09, py); g.moveTo(px + ps * 0.08, py - ps * 0.68); g.lineTo(px + ps * 0.3, py - ps * 0.82); g.stroke();
    const sx = px + ps * 0.45; g.beginPath(); g.moveTo(sx, py); g.lineTo(sx + ps * 0.08, py - ps * 0.55); g.moveTo(sx + ps * 0.18, py); g.lineTo(sx + ps * 0.08, py - ps * 0.55); g.moveTo(sx + ps * 0.08, py); g.lineTo(sx + ps * 0.08, py - ps * 0.55); g.stroke();
    g.lineWidth = ps * 0.11; g.beginPath(); g.moveTo(sx - ps * 0.12, py - ps * 0.5); g.lineTo(sx + ps * 0.42, py - ps * 0.95); g.stroke();
  }

  // the Milky Way: its outline at five levels, each a little brighter, softened; again every half minute
  paintMilky() {
    const W = this.W, H = this.H, q = 0.25, P = this.pal, M = sky().milky;
    const c = this.mw || (this.mw = document.createElement('canvas'));
    c.width = Math.ceil(W * q); c.height = Math.ceil(H * q);
    const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H);
    const strength = this.look.time === 'night' ? 1 : this.look.time === 'day' ? 0 : 0.12;
    if (strength * (1 - P.X.cover) < 0.05) { this.mwOn = false; return; }
    this.mwOn = true;
    for (let lvl = 1; lvl <= 5; lvl++) {
      g.fillStyle = `rgba(205,215,255,${(0.018 + lvl * 0.01) * strength * (1 - P.X.cover)})`; g.beginPath();
      for (const ring of M) {
        if (ring.lvl !== lvl) continue;
        ring.pts.forEach(([ra, dec], i) => { const [x, y] = this.project(this.local(ra, dec)); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
        g.closePath();
      }
      g.fill('evenodd');
    }
  }

  /* ---------- living ---------- */

  poke(x, y) {
    const H = this.H, pan = x / this.W;
    if (y > this.hill(x)) return;
    // a bright star near the click is named
    let best = null, bd = H * 0.025;
    for (const s of this.shown || []) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd && (s.name || s.planet)) { bd = d; best = s; } }
    if (best) { this.tag = { x: best.x, y: best.y, text: best.planet ? best.planet : best.name + (best.con ? '  ·  ' + best.con : ''), age: 0 }; this.cue?.('tinkle', pan); return; }
    this.meteor(x, y); this.cue?.('mist', pan);
  }

  // a meteor: from (x, y) or somewhere in the sky, streaking away from the radiant of a shower that is on
  meteor(x, y) {
    const r = this.r, W = this.W, H = this.H, sh = this.shower;
    if (x == null) { x = W * (0.1 + r() * 0.8); y = H * (0.08 + r() * 0.5); }
    let dx = r() - 0.5, dy = r() * 0.6 + 0.2;
    if (sh && r() < sh.share) { const [rx, ry] = this.project(this.local(sh.ra, sh.dec)); dx = x - rx; dy = y - ry; }
    const l = Math.hypot(dx, dy) || 1;
    this.meteors.push({ x, y, dx: dx / l, dy: dy / l, len: H * (0.12 + r() * 0.16), age: 0, life: 0.5 + r() * 0.5 });
  }

  thunder() { this.flashV = 1; }

  step(dt) {
    const t = (this.t += dt), r = this.r, W = this.W, H = this.H, P = this.pal, X = P.X;
    this.flashV *= Math.exp(-dt * 5);
    this.orient();
    if (this.t - this.mwAt > 30) { this.mwAt = this.t; this.paintMilky(); this.findShower(); }
    // meteors: now and then, more in a shower's nights, none through cloud or by day
    if (this.look.time !== 'day' && X.cover < 0.6 && (this.nextMeteor -= dt) <= 0) { this.nextMeteor = 1 / (1 / 50 + (this.shower?.rate || 0)) * (0.5 + r()); this.meteor(); }
    for (const m of this.meteors) m.age += dt;
    this.meteors = this.meteors.filter(m => m.age < m.life);
    if (this.tag) { this.tag.age += dt; if (this.tag.age > 4) this.tag = null; }
    const want = X.rain ? Math.round(120 * X.rain * W / 1440) : X.snow ? 120 : X.dust ? 60 : 0;
    while (this.motes.length < want) this.motes.push({ x: r() * W, y: r() * H, v: (X.rain ? 600 + r() * 200 : X.dust ? 20 : 35 + r() * 30) * H / 1000, a: r() * TAU });
    if (this.motes.length > want) this.motes.length = want;
    for (const m of this.motes) { m.y += m.v * dt * (X.dust ? 0.3 : 1); m.x += (X.dust ? -140 : X.rain ? -40 : Math.sin(t + m.a) * 14) * dt * H / 1000; if (m.y > H + 10 || m.x < -20) { m.y = X.dust ? r() * H : -10; m.x = X.dust ? W + 10 : r() * (W + 40); } }
  }

  // a shower on tonight: how near its peak, its radiant, how many meteors a second it adds
  findShower() {
    const now = new Date(this.now()), y = now.getFullYear();
    this.shower = null;
    for (const [name, mo, day, ra, dec, zhr] of SHOWERS) {
      const peak = new Date(y, mo - 1, day).getTime(), gap = Math.abs(now.getTime() - peak) / 86400000, near = Math.exp(-((gap / 3) ** 2));
      if (near > 0.05) this.shower = { name, ra, dec, rate: zhr * near / 60 / 12, share: 0.8 };
    }
  }

  /* ---------- drawing ---------- */

  // the sky itself, painted again every four seconds as it turns: the hour's colours, the Milky Way, the figures and
  // names, the stars, the planets, the sun or moon. The brighter stars are kept to twinkle each frame.
  paintSky() {
    const W = this.W, H = this.H, k = this.k, P = this.pal, X = P.X;
    const c = this.cache || (this.cache = document.createElement('canvas'));
    if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    this.cacheAt = this.t; this.cacheKey = this.mwAt;
    const twinkle = [];
    // the sky: the hour's colours, warmer toward the sun when it is low
    const air = g.createLinearGradient(0, 0, 0, H * 0.82);
    air.addColorStop(0, P.sky[0]); air.addColorStop(0.55, P.sky[1]); air.addColorStop(1, P.sky[2]);
    g.fillStyle = air; g.fillRect(0, 0, W, H);
    const sun = this.project(this.local(...this.sunPos()));
    if (P.glow) { const gl = g.createRadialGradient(sun[0], sun[1], 0, sun[0], sun[1], H * 0.9); gl.addColorStop(0, rgba(P.glow, 0.45 * (1 - X.cover * 0.6))); gl.addColorStop(1, rgba(P.glow, 0)); g.fillStyle = gl; g.fillRect(0, 0, W, H); }
    if (this.mwOn) { g.globalCompositeOperation = 'lighter'; g.drawImage(this.mw, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    // the constellations' figures, faintly, and their names
    const S = sky(), lineA = clamp((P.lim - 1.5) / 3, 0, 1) * 0.17;
    if (lineA > 0.01) {
      g.lineWidth = Math.max(0.7, H * 0.0011); g.strokeStyle = `rgba(150,175,230,${lineA})`; g.beginPath();
      for (const L of S.lines) {
        let prev = null;
        for (const [ra, dec] of L.pts) { const v = this.local(ra, dec), p = this.project(v); if (prev && v[2] > -0.02 && prev[2] > -0.02 && Math.abs(p[0] - prev[0]) < W * 0.5) { g.moveTo(prev[0], prev[1]); g.lineTo(p[0], p[1]); } prev = [p[0], p[1], v[2]]; }
      }
      g.stroke();
      g.fillStyle = `rgba(170,190,235,${lineA * 1.4})`; g.font = `500 ${Math.max(9, H * 0.012)}px system-ui, sans-serif`; g.textAlign = 'center';
      for (const c of S.labels) { if (c.rank > 1) continue; const v = this.local(c.ra, c.dec); if (v[2] < 0.12) continue; const [x, y] = this.project(v); if (x > W * 0.33 && x < W * 0.67 && y < H * 0.56) continue; if (x > 0 && x < W && y > H * 0.1) g.fillText(c.name.toUpperCase().split('').join(String.fromCharCode(8202)), x, y); }
    }
    // the stars
    const shown = [];
    for (const s of S.stars) {
      if (s.mag > P.lim) continue;
      const v = this.local(s.ra, s.dec);
      if (v[2] < 0) continue;
      const [x, y] = this.project(v);
      if (x < -5 || x > W + 5 || y < -5 || y > H) continue;
      const low = clamp(v[2] * 4, 0.25, 1), tw = 1 - (1 - low) * 0.3;
      const a = clamp((P.lim - s.mag + 0.5) / 1.5, 0, 1) * low * tw, rad = (0.75 + Math.max(0, 5.3 - s.mag) * 0.5) * H / 900;
      if (a < 0.03) continue;
      if (s.mag < 1.5) { const gl = g.createRadialGradient(x, y, 0, x, y, rad * 5); gl.addColorStop(0, `rgba(${s.col},${0.35 * a})`); gl.addColorStop(1, `rgba(${s.col},0)`); g.fillStyle = gl; g.fillRect(x - rad * 5, y - rad * 5, rad * 10, rad * 10); }
      g.fillStyle = `rgba(${s.col},${a})`; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
      if (s.name) shown.push({ x, y, name: s.name, con: s.con });
      if (s.mag < 2.8 || low < 0.6) twinkle.push({ x, y, r: rad * 1.05, col: s.col, a: a * (s.mag < 2.8 ? 0.45 : 0.3), f: 3 + (s.ph % 3), ph: s.ph });
    }
    // the planets, named
    g.font = `500 ${Math.max(9, H * 0.0125)}px system-ui, sans-serif`; g.textAlign = 'left';
    for (const name of ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) {
      const [ra, dec, mag] = planetEq(name, this.d);
      if (mag > P.lim + 0.5) continue;
      const v = this.local(ra, dec); if (v[2] < 0) continue;
      const [x, y] = this.project(v); if (x < 0 || x > W || y < 0 || y > H) continue;
      const rad = Math.max(1.4, (2.5 - mag) * 0.7) * H / 900, col = ORBITS[name][3];
      const gl = g.createRadialGradient(x, y, 0, x, y, rad * 6); gl.addColorStop(0, rgba(col, 0.4)); gl.addColorStop(1, rgba(col, 0)); g.fillStyle = gl; g.fillRect(x - rad * 6, y - rad * 6, rad * 12, rad * 12);
      g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
      if (y > H * 0.11) { g.fillStyle = rgba(col, 0.6); g.fillText(name, x + rad * 3, y - rad * 2); }
      shown.push({ x, y, planet: name });
    }
    this.shown = shown;
    // the sun by day, the moon when it is up
    if (this.look.time !== 'night' && sun[1] < this.hill(sun[0]) + H * 0.05 && X.cover < 0.8) { g.fillStyle = rgba('#fffbe8', 1 - X.cover); g.beginPath(); g.arc(sun[0], sun[1], H * 0.035, 0, TAU); g.fill(); }
    const mv = this.local(...moonEq(this.d));
    if (mv[2] > -0.02) { const [mx, my] = this.project(mv); this.drawMoon(g, mx, my, H * 0.03); }
    this.twinkle = twinkle;
  }

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, P = this.pal, X = P.X, t = this.t;
    if (this.d == null) this.orient();
    if (this.mwAt < 0) { this.mwAt = this.t; this.paintMilky(); this.findShower(); }
    if (!this.cache || this.t - this.cacheAt > 4 || this.cacheAt < 0 || this.cacheKey !== this.mwAt) this.paintSky();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(this.cache, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0);
    // the brighter stars twinkle, and every star low down
    g.globalCompositeOperation = 'lighter';
    for (const s of this.twinkle) { const a = (0.5 + 0.5 * Math.sin(t * s.f + s.ph)) * s.a; if (a < 0.02) continue; g.fillStyle = `rgba(${s.col},${a})`; g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    // meteors
    for (const m of this.meteors) {
      const u = m.age / m.life, hx = m.x + m.dx * m.len * u * 1.6, hy = m.y + m.dy * m.len * u * 1.6, tl = m.len * Math.min(1, u * 3) * (1 - u * 0.5);
      const tr = g.createLinearGradient(hx - m.dx * tl, hy - m.dy * tl, hx, hy); tr.addColorStop(0, 'rgba(255,255,255,0)'); tr.addColorStop(1, `rgba(235,245,255,${(1 - u) * 0.95})`);
      g.strokeStyle = tr; g.lineWidth = Math.max(1, H * 0.0022); g.beginPath(); g.moveTo(hx - m.dx * tl, hy - m.dy * tl); g.lineTo(hx, hy); g.stroke();
    }
    // clouds over it all, and haze
    if (X.clouds) this.drawClouds(g);
    if (X.fog) { const f = g.createLinearGradient(0, H * 0.3, 0, H * 0.85); f.addColorStop(0, rgba(P.sky[2], 0)); f.addColorStop(1, rgba(X.dust ? '#b98a58' : P.sky[2], 0.55 * X.fog)); g.fillStyle = f; g.fillRect(0, 0, W, H); }
    // the land, and the tent's glow at night
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.land, 0, Math.round(this.landTop * k)); g.setTransform(k, 0, 0, k, 0, 0);
    if (this.look.time !== 'day' && this.tent) { const T = this.tent, f = 0.85 + Math.sin(t * 9) * 0.05 + Math.sin(t * 5.3) * 0.05; const gl = g.createRadialGradient(T.x, T.y - T.s * 0.3, 0, T.x, T.y - T.s * 0.3, T.s * 2.2); gl.addColorStop(0, `rgba(255,170,90,${0.35 * f})`); gl.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = gl; g.fillRect(T.x - T.s * 2.2, T.y - T.s * 2.5, T.s * 4.4, T.s * 4.4); g.fillStyle = `rgba(255,190,110,${0.75 * f})`; g.beginPath(); g.moveTo(T.x - T.s * 0.6, T.y); g.lineTo(T.x, T.y - T.s * 0.6); g.lineTo(T.x + T.s * 0.6, T.y); g.closePath(); g.fill(); }
    // a star's name, after a click
    if (this.tag) { const T = this.tag, a = Math.min(1, (4 - T.age) * 1.5, T.age * 4); g.strokeStyle = `rgba(220,230,255,${0.5 * a})`; g.lineWidth = 1; g.beginPath(); g.arc(T.x, T.y, H * 0.012, 0, TAU); g.stroke(); g.fillStyle = `rgba(230,236,255,${a})`; g.font = `500 ${Math.max(11, H * 0.016)}px system-ui, sans-serif`; g.textAlign = T.x > W * 0.75 ? 'right' : 'left'; g.fillText(T.text, T.x + (T.x > W * 0.75 ? -1 : 1) * H * 0.02, T.y + H * 0.006); }
    // weather
    if (this.motes.length) {
      if (X.rain) { g.strokeStyle = 'rgba(180,195,225,0.4)'; g.lineWidth = 1; g.beginPath(); for (const m of this.motes) { g.moveTo(m.x, m.y); g.lineTo(m.x - H * 0.004, m.y - H * 0.016); } g.stroke(); }
      else { g.fillStyle = X.snow ? 'rgba(255,255,255,0.85)' : 'rgba(170,130,80,0.5)'; g.beginPath(); for (const m of this.motes) { g.moveTo(m.x + 2, m.y); g.arc(m.x, m.y, X.snow ? H * 0.0028 : H * 0.0015, 0, TAU); } g.fill(); }
    }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(225,232,255,${this.flashV * 0.4})`; g.fillRect(0, 0, W, H); }
  }

  // the sun's place: the real one, unless the page is showing an hour that is not now (a preview), when it is put
  // where that hour would have it
  sunPos() {
    const [ra, dec] = sunEq(this.d), v = this.local(ra, dec), time = this.look.time, u = clamp(this.look.u ?? 0.5, 0, 1);
    const want = time === 'day' ? v[2] > 0.05 : time === 'night' ? v[2] < -0.1 : Math.abs(v[2]) < 0.2;
    if (want) return [ra, dec];
    const az0 = (this.look.lat ?? 35) >= 0 ? 180 : 0, alt = time === 'day' ? 40 - 10 * Math.abs(u - 0.5) : time === 'dawn' ? -4 + 8 * u : time === 'dusk' ? 4 - 8 * u : -30;
    const az = (time === 'dawn' ? az0 - 70 : time === 'dusk' ? az0 + 70 : az0 + (u - 0.5) * 90) * RAD, a = alt * RAD;
    // back from a place in the sky to an equatorial one, for this moment
    const e = Math.sin(az) * Math.cos(a), n = Math.cos(az) * Math.cos(a), up = Math.sin(a), p = this.phi;
    const dec2 = Math.asin(Math.sin(p) * up + Math.cos(p) * n), Hh = Math.atan2(-e, Math.cos(p) * up - Math.sin(p) * n);
    return [norm(this.lst - Hh / RAD), dec2 / RAD];
  }

  drawMoon(g, x, y, R) {
    const m = this.look.moon || { lit: 1, waxing: true }, right = m.waxing !== !!this.look.south, day = this.look.time === 'day', X = this.pal.X;
    if (X.cover > 0.9) return;
    if (!day) { const gl = g.createRadialGradient(x, y, R * 0.8, x, y, R * 6); gl.addColorStop(0, `rgba(230,236,255,${0.25 * m.lit})`); gl.addColorStop(1, 'rgba(230,236,255,0)'); g.fillStyle = gl; g.fillRect(x - R * 6, y - R * 6, R * 12, R * 12); }
    g.fillStyle = day ? 'rgba(255,255,255,0.08)' : 'rgba(200,210,235,0.1)'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    if (m.lit < 0.03) return;
    g.save(); g.beginPath();
    const tx = (1 - 2 * m.lit) * R;
    if (right) { g.arc(x, y, R, -Math.PI / 2, Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, Math.PI / 2, -Math.PI / 2, tx > 0); }
    else { g.arc(x, y, R, Math.PI / 2, -Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, -Math.PI / 2, Math.PI / 2, tx > 0); }
    g.fillStyle = day ? 'rgba(255,255,255,0.8)' : '#f1eedf'; g.fill();
    g.clip(); g.fillStyle = day ? 'rgba(200,210,225,0.3)' : 'rgba(170,170,160,0.35)';
    const r = rngOf(9); for (let i = 0; i < 9; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.75; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, R * (0.06 + r() * 0.12), 0, TAU); g.fill(); }
    g.restore();
  }

  drawClouds(g) {
    const W = this.W, H = this.H, X = this.pal.X, t = this.t, r = rngOf(this.seed + 21), day = this.look.time === 'day';
    const col = day ? `rgba(255,255,255,${0.75 + X.cover * 0.15})` : this.look.time === 'night' ? `rgba(28,34,52,${0.6 + X.cover * 0.35})` : `rgba(120,96,128,${0.6 + X.cover * 0.3})`;
    g.fillStyle = col;
    if (X.cover > 0.8) { g.fillRect(0, 0, W, H); }
    for (let i = 0; i < X.clouds; i++) {
      const w = H * (0.3 + r() * 0.4), x = ((r() * (W + w) + t * H * 0.006 * (0.5 + r())) % (W + w)) - w, y = H * (0.08 + r() * 0.5);
      g.beginPath(); g.ellipse(x + w * 0.5, y, w * 0.5, w * 0.08, 0, 0, TAU); g.ellipse(x + w * 0.35, y - w * 0.05, w * 0.22, w * 0.08, 0, 0, TAU); g.ellipse(x + w * 0.65, y - w * 0.06, w * 0.25, w * 0.1, 0, 0, TAU); g.fill();
    }
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = this.meteors.length || this.flashV > 0.02 || this.tag;
      const dt = (now - this.last) / 1000;
      if (dt < (busy ? 1 / 61 : 1 / 25)) return;
      this.last = now;
      this.slow = dt > (busy ? 1 / 40 : 1 / 18) ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 20 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off). */
  renderStill() { this.step(1 / 30); this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
