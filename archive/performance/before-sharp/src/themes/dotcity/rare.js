// The rare sightings of the dot city: something very large strolling behind the towers, or a saucer over the roofs with
// its beam down. Each is an outline filled with a grid of dots, like everything else in the city.

const TAU = Math.PI * 2;
// outlines a unit tall, feet at 0, facing right
const LIZARD = new Path2D('M-.18,0 L-.17,-.2 C-.3,-.2 -.42,-.12 -.62,-.02 C-.8,.04 -.95,.02 -1,-.02 C-.8,-.03 -.66,-.12 -.52,-.26 C-.42,-.4 -.34,-.5 -.22,-.6 C-.14,-.68 -.1,-.76 -.06,-.86 C-.02,-.98 .1,-1.02 .22,-.98 L.4,-.9 C.42,-.84 .38,-.8 .3,-.79 L.18,-.78 L.36,-.74 C.34,-.69 .22,-.68 .14,-.68 C.16,-.6 .18,-.52 .19,-.46 L.36,-.5 L.4,-.44 L.22,-.36 C.22,-.28 .2,-.2 .19,-.14 L.22,0 L.04,0 L.03,-.16 L-.04,-.16 L-.03,0 Z');
const SPINES = new Path2D('M-.1,-.88 L-.22,-.92 L-.14,-.76 Z M-.18,-.74 L-.36,-.76 L-.25,-.6 Z M-.28,-.6 L-.5,-.58 L-.36,-.44 Z M-.4,-.44 L-.62,-.4 L-.5,-.28 Z M-.56,-.28 L-.74,-.22 L-.64,-.14 Z');
const CAT = new Path2D('M-.42,0 L-.42,-.42 C-.52,-.5 -.6,-.62 -.62,-.78 C-.63,-.88 -.7,-.92 -.76,-.86 C-.8,-.94 -.7,-1.02 -.6,-.98 C-.5,-.94 -.5,-.76 -.42,-.66 C-.3,-.7 .0,-.7 .16,-.66 C.18,-.74 .2,-.8 .24,-.84 L.24,-1 L.35,-.9 L.46,-.9 L.56,-1 L.57,-.82 C.62,-.7 .56,-.6 .44,-.57 C.42,-.48 .38,-.42 .36,-.38 L.36,0 L.26,0 L.24,-.32 L.18,-.32 L.16,0 L.06,0 L.05,-.34 L-.2,-.34 L-.2,0 L-.3,0 L-.3,-.3 L-.32,0 Z');

export class Rare {
  constructor(city) { this.c = city; this.at = Math.random() < 1 / 12 ? 8 + Math.random() * 14 : 180 + Math.random() * 300; this.now = null; }

  sight(name, now) {
    const c = this.c, X = c.pal.X, ok = ['lizard', 'cat', ...(c.pal.night && !X.rain ? ['saucer'] : [])], k = ok.includes(name) ? name : ok[Math.floor(Math.random() * ok.length)], H = c.H;
    this.at = 180 + Math.random() * 300;
    const big = H * (k === 'cat' ? 0.23 : 0.25), p = 9 * c.u, night = c.pal.night;
    const s = (this.now = { k, t: 0, x: now ? c.W * 0.3 : k === 'saucer' ? -H * 0.15 : c.W + big, big, told: false });
    if (k === 'saucer') return;
    // turn the outline into dots, once
    const w = big * 2.4, h = big * 1.1;
    s.w = w; s.h = h;
    s.c = c.pic(w, h, g => {
      const test = document.createElement('canvas').getContext('2d'), dots = [[], []];
      for (let y = p / 2; y < h; y += p) for (let x = p / 2; x < w; x += p) { const u = (w / 2 - x) / big, v = (y - h) / big; if (k === 'lizard' && test.isPointInPath(SPINES, u, v)) dots[1].push([x, y]); else if (test.isPointInPath(k === 'lizard' ? LIZARD : CAT, u, v)) dots[k === 'cat' && (Math.floor(u * 7 + v * 2) % 2 === 0) && v < -0.35 ? 1 : 0].push([x, y]); }
      const cols = k === 'lizard' ? [night ? '#4f9a78' : '#5f9f7c', '#e79d3c'] : ['#e79d3c', '#d8452f'];
      dots.forEach((list, i) => { g.fillStyle = cols[i]; g.beginPath(); for (const [x, y] of list) { g.moveTo(x + p * 0.4, y); g.arc(x, y, p * 0.4, 0, TAU); } g.fill(); });
      // the eye
      const [ex, ey] = k === 'lizard' ? [0.17, -0.89] : [0.46, -0.76]; g.fillStyle = night ? '#fff1bf' : '#181a20'; g.beginPath(); g.arc(w / 2 - ex * big, h + ey * big, p * 0.55, 0, TAU); g.fill();
    });
  }

  step(dt) {
    const c = this.c, s = this.now;
    if (!s) { if ((this.at -= dt) <= 0) this.sight(); return; }
    s.t += dt;
    s.x += (s.k === 'saucer' ? c.W / 26 : -c.W / 34) * dt;
    if (!s.told && s.x > 0 && s.x < c.W * 0.93) { s.told = true; c.cue?.('ting', s.x / c.W); }
    if (s.x < -c.H * 0.4 || s.x > c.W + c.H * 0.4) this.now = null;
  }

  /** behind the nearest row of towers */
  draw(g) {
    const c = this.c, s = this.now; if (!s) return;
    const { H, u, t } = c;
    if (s.k !== 'saucer') {
      const stride = Math.abs(Math.sin(s.t * 2.2)), y = c.yRoad - H * 0.045 - s.h - stride * H * 0.008;
      g.save(); g.translate(s.x, y + s.h); g.rotate(Math.sin(s.t * 2.2) * 0.025); g.drawImage(s.c, -s.w / 2, -s.h, s.w, s.h); g.restore(); return;
    }
    const y = H * 0.5 + Math.sin(t * 1.3) * H * 0.012, R = H * 0.075, p = 7 * u;
    g.fillStyle = '#bfe6c8';   // the beam: dots thinning as it widens
    for (let j = 0; j < 16; j++) { const v = j / 15, n = 3 + j * 0.7; g.globalAlpha = 0.6 * (1 - v) * (0.7 + 0.3 * Math.sin(t * 6 - j)); g.beginPath(); for (let i = -n; i <= n; i++) { const x = s.x + i * p * 1.05, yy = y + R * 0.3 + j * p * 1.5; g.moveTo(x + p * 0.3, yy); g.arc(x, yy, p * 0.3, 0, TAU); } g.fill(); }
    g.globalAlpha = 1;
    const disc = (cx, cy, rx, ry, col) => { g.fillStyle = col; g.beginPath(); for (let yy = -ry; yy <= ry; yy += p) for (let xx = -Math.floor(rx / p) * p; xx <= rx; xx += p) if ((xx / rx) ** 2 + (yy / ry) ** 2 <= 1.02) { g.moveTo(cx + xx + p * 0.4, cy + yy); g.arc(cx + xx, cy + yy, p * 0.4, 0, TAU); } g.fill(); };
    disc(s.x, y - R * 0.34, R * 0.42, R * 0.38, '#9fd3e6'); disc(s.x, y, R, R * 0.27, '#c6ccd8');
    for (let i = -3; i <= 3; i++) { g.fillStyle = Math.floor(t * 5 + i) % 3 ? '#d8452f' : '#f6d58c'; g.beginPath(); g.arc(s.x + i * R * 0.27, y + R * 0.06, p * 0.5, 0, TAU); g.fill(); }
  }
}
