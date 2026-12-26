// The village's animals, a hundred units tall at the back with their feet at (0, 0), facing right, dressed for a
// festival as the old cloth paintings have them: long lashes, garlands, painted horns, handprints in henna.

import { P } from './palettes.js';
import { PI, TAU, abs, at, cord, cos, disc, dots, flower, lay, lerp, line, marigold, max, min, mixHex, oval, petal, round, sin } from './pen.js';

const E = 1.5;
const frame = (g, x, y, h, dir, f) => { g.save(); g.translate(x, y); g.scale(dir * h / 100, h / 100); g.lineJoin = g.lineCap = 'round'; f(); g.restore(); };
/** A walking leg: hip, how long, how wide, where in the stride, how far it swings; hoof and anklet. */
function leg(g, col, x, y, w, p, step, hoof, ring) {
  const s = sin(p) * step, up = max(0, cos(p)) * step * 0.45, kx = x + s * 0.45 + up * 0.35, ky = y * 0.48 - up * 0.4, fx = x + s, fy = -4 - up;
  lay(g, col, E, () => { g.moveTo(x - w, y); g.quadraticCurveTo(kx - w * 0.62, ky, fx - w * 0.42, fy); g.lineTo(fx + w * 0.42, fy); g.quadraticCurveTo(kx + w * 0.62, ky, x + w, y); g.quadraticCurveTo(x + w * 0.8, y - w * 1.1, x, y - w * 1.1); g.quadraticCurveTo(x - w * 0.8, y - w * 1.1, x - w, y); });
  lay(g, hoof, E * 0.7, () => { g.moveTo(fx - w * 0.44, fy - 1); g.lineTo(fx - w * 0.6, fy + 4); g.lineTo(fx + w * 0.7, fy + 4); g.lineTo(fx + w * 0.44, fy - 1); g.closePath(); }); if (ring) line(g, ring, 2, () => { g.moveTo(fx - w * 0.45, fy - 5); g.lineTo(fx + w * 0.45, fy - 5); });
}
const eye = (g, x, y, s, shut = 0) => { if (shut) line(g, P.ink, s * 0.24, () => { g.moveTo(x - s, y); g.quadraticCurveTo(x, y + s * 0.6, x + s, y); }); else { lay(g, 'chalk', 0, () => { g.moveTo(x - s * 1.2, y); g.quadraticCurveTo(x, y - s * 1.2, x + s * 1.2, y); g.quadraticCurveTo(x, y + s, x - s * 1.2, y); }); disc(g, P.ink, x + s * 0.1, y, s * 0.52); disc(g, 'chalk', x + s * 0.3, y - s * 0.2, s * 0.14); line(g, P.ink, s * 0.24, () => { g.moveTo(x - s * 1.3, y); g.quadraticCurveTo(x, y - s * 1.3, x + s * 1.5, y - s * 0.3); }); } };
const string = (g, x0, y0, x1, y1, sag, n, s, a = 'orange', b = 'marigold') => { for (let i = 0; i <= n; i++) { const u = i / n; marigold(g, lerp(x0, x1, u) - sin(u * PI) * sag * 0.35, lerp(y0, y1, u) + sin(u * PI) * sag, s, i % 2 ? a : 'red', b); } };

/** A cow or a bullock. o: phase and step of the walk, t, down (0 to 1, head to the grass), nod, coat, cloth, calf */
export function cow(g, x, y, h, o = {}) {
  const { dir = 1, phase = 0, step = 0, t = 0, down = 0, coat = 'chalk', cloth = 'pink', trim = 'yellow', calf = false, bull = false, shut = 0, id = 0 } = o, far = mixHex(P[coat] || coat, P.brown, 0.22), s = step * 15;
  frame(g, x, y, h, dir, () => {
    const wag = sin(t * 2.3 + id) * 7; cord(g, coat, 2.6, E * 0.8, [[-54, -78], [-70 + wag * 0.3, -66], [-64 + wag, -36]], true); lay(g, 'brown', E * 0.6, () => at(g, -64 + wag, -38, PI + wag * 0.02, 1, () => petal(g, 17, 9, 0.6)));
    leg(g, far, -34, -46, 9, phase + PI * 0.9, s, 'brown', 'brass'); leg(g, far, 30, -44, 8, phase + PI * 0.1 + PI, s, 'brown', 'brass');
    lay(g, coat, E, () => { g.moveTo(-56, -70); g.bezierCurveTo(-60, -92, -40, -90, -24, -86); g.bezierCurveTo(-4, -82, 6, -84, 14, -98 - (bull ? 9 : 3)); g.bezierCurveTo(24, -108 - (bull ? 5 : 0), 34, -100, 38, -88); g.bezierCurveTo(52, -80, 50, -58, 40, -44); g.bezierCurveTo(28, -34, 6, -38, -14, -36); g.bezierCurveTo(-40, -34, -56, -40, -56, -70); });
    if (!bull && !calf) oval(g, 'blush', -26, -35, 9, 5, 0, E * 0.6);
    leg(g, coat, -44, -48, 10, phase, s, 'brown', 'brass'); leg(g, coat, 38, -46, 8.5, phase + PI, s, 'brown', 'brass');
    if (!calf) {   // the cloth on its back, and henna hands
      lay(g, trim, E, () => { g.moveTo(-40, -89); g.quadraticCurveTo(-14, -82, 12, -92); g.lineTo(15, -52); g.quadraticCurveTo(-12, -44, -40, -50); g.closePath(); }); lay(g, cloth, E * 0.6, () => { g.moveTo(-35, -85.5); g.quadraticCurveTo(-13, -79, 8, -86); g.lineTo(10, -57); g.quadraticCurveTo(-12, -50, -35, -55); g.closePath(); }); flower(g, -13, -68, 11, 'chalk', trim, 8, 0); for (const [a, b] of [[-28, -78], [2, -79], [-28, -60], [4, -63]]) flower(g, a, b, 4.6, trim, 'chalk', 5); for (let i = 0; i < 9; i++) disc(g, i % 2 ? 'red' : 'teal', -39 + i * 6.7, -47.6 + abs(i - 4) * -0.8 + 2.4, 2.4);
    } else dots(g, 'marigold', 2.6, [[-30, -70], [-18, -62], [-6, -72], [-38, -58], [6, -60]]);
    for (const [a, b] of [[28, -62]]) { disc(g, 'rust', a, b, 3.6); for (let i = 0; i < 5; i++) line(g, 'rust', 1.9, () => { g.moveTo(a, b); g.lineTo(a - 5 + i * 2.5, b - 7.5 + abs(i - 2) * 1); }); }
    // neck and head, swinging down to graze
    const a = down * 1.02 + sin(t * 1.1 + id) * 0.035 + (step ? sin(phase * 2) * 0.03 : 0); g.save(); g.translate(36, -82); g.rotate(a);
    lay(g, coat, E, () => { g.moveTo(-8, -10); g.bezierCurveTo(8, -20, 14, -26, 22, -28); g.lineTo(26, -8); g.bezierCurveTo(18, 6, 14, 22, 0, 30); g.bezierCurveTo(-10, 24, -12, 6, -8, -10); }); for (const q of [0, 1, 2]) line(g, far, 1.3, () => { g.moveTo(4 + q * 4.4, -9 + q * 1); g.quadraticCurveTo(6 + q * 3, 4, 1 + q * 3, 15 - q * 4); });
    string(g, -4, -14, 5, 24, 5, 7, 4.4); disc(g, 'brass', 8, 30, 5, E * 0.7); disc(g, P.ink, 8, 33, 1.2);
    g.translate(24, -20); g.rotate(-a * 0.32 + 0.06);
    const horn = (k, c) => { const H = calf ? 0.25 : bull ? 1.15 : 0.9; g.save(); g.translate(k, -11); g.scale(H, H); lay(g, c, E, () => { g.moveTo(-4, 1); g.bezierCurveTo(-10, -14, -4, -28, 8, -34); g.bezierCurveTo(3, -24, 2, -12, 4, 1); g.closePath(); }); if (!calf) { line(g, 'yellow', 3, () => { g.moveTo(-5.4, -9); g.lineTo(2.4, -9); }); disc(g, 'brass', 8, -34, 2.6); } g.restore(); };
    horn(4, 'blue'); const ear = sin(t * 3.1 + id) > 0.86 ? sin(t * 22) * 0.35 : 0; at(g, -5, -6, -1.9 + ear, 1, () => { lay(g, coat, E, () => petal(g, 19, 11, 0.55)); lay(g, 'blush', 0, () => petal(g, 14, 6, 0.55)); });
    lay(g, coat, E, () => { g.moveTo(-8, -9); g.bezierCurveTo(-2, -17, 10, -16, 15, -8); g.bezierCurveTo(22, 2, 30, 8, 31, 14); g.bezierCurveTo(31, 22, 22, 24, 17, 20); g.bezierCurveTo(8, 17, -2, 14, -7, 8); g.closePath(); }); lay(g, 'blush', 0, () => { g.moveTo(24, 6); g.bezierCurveTo(31, 10, 32, 21, 23, 22.4); g.bezierCurveTo(18, 22, 18, 12, 24, 6); }); oval(g, 'rust', 27, 13, 1.7, 1.2); line(g, 'rust', 1.2, () => { g.moveTo(18, 18.6); g.quadraticCurveTo(23, 19.4, 28, 17.6); }); eye(g, 8, -2, 4.8, shut); lay(g, 'red', 0, () => at(g, 12, -11, 0.5, 1, () => petal(g, 7, 3.6, 0.5))); horn(-2, 'red'); if (!calf) string(g, -5, -10, 11, -11, 2, 4, 2.4);
    g.restore();
  });
}

/** The elephant in its cloth: trunk (0 down to 1 raised), ears flapping; rider draws who sits on it. */
export function elephant(g, x, y, h, o = {}) {
  const { dir = 1, phase = 0, step = 0, t = 0, trunk = 0, cloth = 'red', trim = 'marigold', gold = false, rider = null, shut = 0 } = o, coat = gold ? 'marigold' : '#8d8aa6', far = gold ? 'ochre' : '#726e90', s = step * 10;
  frame(g, x, y, h, dir, () => {
    g.translate(0, abs(sin(phase)) * -step * 1.4); const wag = sin(t * 1.7) * 5; cord(g, coat, 3, E, [[-58, -68], [-68, -52], [-64 + wag, -32]], true); disc(g, P.ink, -64 + wag, -31, 3);
    leg(g, far, -30, -44, 13, phase + PI, s, 'cream', trim); leg(g, far, 28, -42, 12.5, phase, s, 'cream', trim);
    lay(g, coat, E, () => { g.moveTo(-60, -52); g.bezierCurveTo(-64, -90, -34, -102, -2, -100); g.bezierCurveTo(24, -100, 46, -92, 46, -64); g.bezierCurveTo(48, -36, 26, -30, 0, -30); g.bezierCurveTo(-30, -28, -56, -30, -60, -52); });
    leg(g, coat, -44, -46, 14, phase, s, 'cream', trim); leg(g, coat, 20, -44, 13, phase + PI, s, 'cream', trim);
    lay(g, trim, E, () => { g.moveTo(-40, -98); g.quadraticCurveTo(-10, -106, 20, -99); g.lineTo(24, -44); g.quadraticCurveTo(-10, -37, -46, -45); g.closePath(); }); lay(g, cloth, E * 0.6, () => { g.moveTo(-36, -94); g.quadraticCurveTo(-10, -101, 16, -95); g.lineTo(19, -51); g.quadraticCurveTo(-10, -44, -41, -51); g.closePath(); }); flower(g, -11, -72, 15, trim, 'chalk', 10); flower(g, -11, -72, 7, 'pink', 'yellow', 6); for (const [a, b] of [[-31, -86], [9, -87], [-34, -58], [12, -58]]) flower(g, a, b, 5.4, 'chalk', trim, 6); for (let i = 0; i < 9; i++) { const px = -43 + i * 8.1, py = -41.5 + (1 - ((i - 4) / 4) ** 2) * 3.4; line(g, 'chalk', 1, () => { g.moveTo(px, py); g.lineTo(px, py + 4); }); disc(g, i % 2 ? 'teal' : 'pink', px, py + 5.4, 2.7); }
    if (rider) { g.save(); g.translate(-10, -100); rider(g); g.restore(); }
    // the head
    g.save(); g.translate(46, -82); g.rotate(sin(t * 0.9) * 0.03 - trunk * 0.08); const k = trunk, tx = lerp(24, 48, k) + sin(t * 1.3) * 4 * (1 - k), ty = lerp(72, -26, k);
    const mid = [lerp(34, 46, k), lerp(28, 22, k)], tr = w => { const pt = u => { const v = 1 - u; return [v * v * v * 19 + 3 * v * v * u * mid[0] + 3 * v * u * u * lerp(mid[0] - 6, 60, k) + u * u * u * tx, v * v * v * 2 + 3 * v * v * u * mid[1] + 3 * v * u * u * lerp(52, 6, k) + u * u * u * ty]; }; const pts = Array.from({ length: 15 }, (_, i) => pt(i / 14)), n = i => { const a = pts[max(0, i - 1)], b = pts[min(14, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; }, wd = i => (11 - i * 0.46) * w; return { l: pts.map((p, i) => [p[0] + n(i)[0] * wd(i), p[1] + n(i)[1] * wd(i)]), r: pts.map((p, i) => [p[0] - n(i)[0] * wd(i), p[1] - n(i)[1] * wd(i)]), pts }; };
    const T = tr(1); cord(g, 'chalk', 5, 0.6, [[13, 18], [28, 26], [36, 14]], true);
    lay(g, coat, E, () => { T.l.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); [...T.r].reverse().forEach(p => g.lineTo(...p)); g.closePath(); }); for (let i = 5; i < 14; i++) line(g, far, 1.1, () => { g.moveTo(...T.l[i]); g.lineTo(...T.r[i]); });
    lay(g, coat, E, () => { g.moveTo(-20, 4); g.bezierCurveTo(-22, -20, -8, -32, 8, -28); g.bezierCurveTo(24, -26, 32, -10, 28, 8); g.bezierCurveTo(20, 20, 0, 26, -12, 20); g.closePath(); });
    lay(g, cloth, E * 0.6, () => { g.moveTo(-8, -28); g.quadraticCurveTo(10, -32, 21, -20); g.quadraticCurveTo(24, -6, 17, 5); g.quadraticCurveTo(10, -10, -8, -28); }); for (const [a, b, r] of [[8, -22, 3], [15, -14, 2.6], [18, -5, 2.1]]) disc(g, trim, a, b, r, 0.6); dots(g, 'chalk', 1.2, T.pts.slice(1, 8).map(p => p)); disc(g, 'chalk', ...T.pts[2], 2.4); disc(g, 'pink', ...T.pts[2], 1.4);
    eye(g, 12, 3, 3.8, shut); const flap = sin(t * 1.9) * 0.13; at(g, -8, -14, flap, 1, () => { lay(g, coat, E, () => { g.moveTo(4, -6); g.bezierCurveTo(-24, -16, -36, 6, -28, 26); g.bezierCurveTo(-22, 44, -6, 38, 2, 20); g.bezierCurveTo(6, 10, 8, 2, 4, -6); }); lay(g, 'rose', 0, () => { g.moveTo(-1, 0); g.bezierCurveTo(-20, -6, -28, 8, -22, 24); g.bezierCurveTo(-17, 34, -7, 30, -1, 16); g.closePath(); }); dots(g, 'chalk', 1.4, [[-17, 10], [-15, 18], [-10, 24], [-13, 4]]); });
    g.restore();
  });
}

/** The peacock: fan from 0 (its train on the ground) to 1 (a wheel of eyes, trembling). */
export function peacock(g, x, y, h, o = {}) {
  const { dir = 1, phase = 0, step = 0, t = 0, fan = 0, white = false, gold = false, peck = 0 } = o, B = gold ? 'orange' : white ? 'cloud' : 'blue', G = gold ? 'marigold' : white ? 'chalk' : 'leaf', G2 = gold ? 'yellow' : white ? 'cloud' : 'green';
  const eyeOf = (s) => { oval(g, white || gold ? 'snow' : 'lime', 0, 0, s, s * 1.25, 0, 0.8); oval(g, white ? 'sky' : gold ? 'orange' : 'marigold', 0, s * 0.1, s * 0.78, s); oval(g, white ? 'chalk' : gold ? 'yellow' : 'aqua', 0, s * 0.22, s * 0.56, s * 0.72); disc(g, white ? 'blue' : gold ? 'red' : 'navy', 0, s * 0.36, s * 0.36); };
  frame(g, x, y, h, dir, () => {
    if (fan > 0.02) for (let row = 0; row < 3; row++) { const n = [17, 14, 11][row], R = [150, 116, 82][row] * fan; for (let i = 0; i < n; i++) { const a = lerp(-1, 1, i / (n - 1)) * 1.62 * fan + sin(t * 26 + i) * 0.008; at(g, -4, -42, a, 1, () => { lay(g, i % 2 ? G : G2, 1, () => petal(g, R, R * 0.23, 0.72)); g.translate(0, -R * 0.82); eyeOf(R * 0.062 + 1.5); }); } }
    if (fan < 0.98) { const k = 1 - fan; for (let i = 0; i < 7; i++) { const a = -PI / 2 - 0.14 - i * 0.055 * (0.6 + 0.4 * k); at(g, -12, -44 + i, a, 1, () => { const L = (150 - abs(i - 3) * 9) * k; lay(g, i % 2 ? G : G2, 1, () => petal(g, L, 17, 0.7)); g.translate(0, -L * 0.85); eyeOf(6.4 * k); if (k > 0.5) { g.translate(0, L * 0.26); eyeOf(4.4 * k); } }); } }
    for (const i of [0, 1]) { const p = phase + i * PI, fx = (i ? 8 : -2) + sin(p) * 10 * step, fy = -max(0, cos(p)) * 8 * step; cord(g, 'stone', 2.4, 0.8, [[i ? 6 : 0, -32], [(i ? 8 : 0) + sin(p) * 3 * step, -16 + fy * 0.6], [fx, fy - 1]]); line(g, 'stone', 2, () => { g.moveTo(fx - 4, fy); g.lineTo(fx + 7, fy); }); }
    const n = peck * 1.25 + (step ? sin(phase * 2) * 0.08 : sin(t * 1.4) * 0.05);
    lay(g, B, E, () => { g.moveTo(-26, -46); g.bezierCurveTo(-20, -64, 6, -66, 20, -58); g.bezierCurveTo(32, -44, 14, -26, 0, -27); g.bezierCurveTo(-14, -28, -24, -36, -26, -46); }); lay(g, white ? 'snow' : 'ochre', E * 0.7, () => { g.moveTo(-24, -47); g.bezierCurveTo(-14, -58, 2, -56, 8, -48); g.bezierCurveTo(0, -36, -14, -36, -24, -47); }); for (const q of [0, 1, 2]) line(g, white ? 'cloud' : 'brown', 1.2, () => { g.moveTo(-18 + q * 7, -49); g.quadraticCurveTo(-14 + q * 7, -45, -17 + q * 7, -41); });
    g.save(); g.translate(16, -52); g.rotate(n); lay(g, B, E, () => { g.moveTo(-10, -2); g.bezierCurveTo(-4, -18, -6, -30, -2, -46); g.bezierCurveTo(0, -56, 14, -56, 15, -45); g.bezierCurveTo(14, -34, 16, -16, 7, 6); g.closePath(); }); dots(g, 'aqua', 1.3, [[0, -34], [6, -30], [1, -25], [7, -20], [1, -15], [7, -10], [0, -6]]); for (const a of [-0.5, -0.2, 0.1, 0.4]) { const ex = 4 + sin(a) * 17, ey = -53 - cos(a) * 14; line(g, B, 1.2, () => { g.moveTo(5, -52); g.lineTo(ex, ey); }); disc(g, white ? 'sky' : 'teal', ex, ey, 2.4, 0.7); } lay(g, 'marigold', E * 0.5, () => { g.moveTo(14, -49); g.lineTo(25, -44); g.lineTo(13, -42.5); g.closePath(); }); eye(g, 8.6, -46.4, 3); string(g, -3, -13, 10, -12, 4, 4, 2.2); g.restore();
  });
}

export function goat(g, x, y, h, o = {}) {
  const { dir = 1, phase = 0, step = 0, t = 0, down = 0, coat = '#4a2a22', patch = 'cream', bell = 'red', id = 0 } = o, s = step * 13;
  frame(g, x, y, h, dir, () => {
    const flick = sin(t * 9 + id) * 0.3 * (sin(t * 0.7 + id) > 0.3 ? 1 : 0); at(g, -40, -78, -0.7 + flick, 1, () => lay(g, coat, E, () => petal(g, 17, 9, 0.5)));
    for (const [a, p] of [[-26, PI], [22, 0]]) leg(g, mixHex(P[coat] || coat, P.ink, 0.3), a, -44, 6, phase + p, s, 'ink'); lay(g, coat, E, () => { g.moveTo(-42, -66); g.bezierCurveTo(-42, -86, -10, -84, 20, -86); g.bezierCurveTo(42, -84, 40, -48, 24, -42); g.bezierCurveTo(-4, -32, -40, -38, -42, -66); }); lay(g, patch, 0, () => { g.ellipse(-8, -64, 17, 14, 0.2, 0, TAU); }); for (const [a, p] of [[-34, 0], [28, PI]]) leg(g, coat, a, -46, 6.6, phase + p, s, 'ink');
    g.save(); g.translate(26, -76); g.rotate(down * 1.25 + sin(t * 1.3 + id) * 0.06); lay(g, coat, E, () => { g.moveTo(-10, 0); g.bezierCurveTo(-2, -16, 4, -26, 10, -30); g.lineTo(20, -16); g.bezierCurveTo(16, 0, 8, 12, -2, 16); g.closePath(); }); line(g, bell, 3.4, () => { g.moveTo(0, -14); g.lineTo(14, -4); }); disc(g, 'brass', 13, 0, 4, 1);
    g.translate(14, -26); for (const k of [3, -2]) cord(g, 'ochre', 4, 1, [[k, -8], [k - 5, -24], [k - 17, -22]], true); at(g, -2, -4, -2.3, 1, () => lay(g, patch, E, () => petal(g, 17, 8, 0.6))); lay(g, coat, E, () => { g.moveTo(-8, -6); g.bezierCurveTo(-4, -14, 8, -13, 12, -6); g.lineTo(24, 6); g.bezierCurveTo(26, 13, 16, 15, 12, 11); g.bezierCurveTo(2, 9, -8, 6, -8, -6); }); lay(g, patch, 0, () => { g.moveTo(10, -7); g.lineTo(24, 6); g.quadraticCurveTo(25, 11, 20, 12); g.lineTo(6, -3); g.closePath(); }); eye(g, 5, -3, 3.4); lay(g, patch, E * 0.7, () => at(g, 14, 11, PI + 0.15, 1, () => petal(g, 13, 7, 0.4))); g.restore();
  });
}

export function rooster(g, x, y, h, o = {}) {
  const { dir = 1, phase = 0, step = 0, t = 0, peck = 0, crow = 0, hen = false } = o;
  frame(g, x, y, h, dir, () => {
    if (!hen) ['pine', 'teal', 'blue', 'red', 'orange'].forEach((c, i) => at(g, -24, -52, -1.95 + i * 0.36 + sin(t * 2 + i) * 0.03, 1, () => lay(g, c, E, () => { g.moveTo(0, 0); g.bezierCurveTo(-13, -22, -16, -48, 6, -60 + i * 3); g.bezierCurveTo(-1, -40, 6, -20, 8, 0); g.closePath(); }))); else at(g, -22, -52, -0.9, 1, () => lay(g, 'rust', E, () => petal(g, 34, 22, 0.6)));
    for (const i of [0, 1]) { const p = phase + i * PI, fx = (i ? 8 : -2) + sin(p) * 9 * step, fy = -max(0, cos(p)) * 7 * step; cord(g, 'marigold', 3, 0.8, [[i ? 6 : -2, -26], [fx, fy - 1]]); line(g, 'marigold', 2.4, () => { g.moveTo(fx - 4, fy); g.lineTo(fx + 8, fy); }); }
    const c = hen ? 'cream' : 'orange'; lay(g, c, E, () => { g.moveTo(-32, -56); g.bezierCurveTo(-14, -56, 8, -56, 24, -68); g.bezierCurveTo(36, -40, 16, -20, 0, -20); g.bezierCurveTo(-18, -20, -30, -36, -32, -56); }); lay(g, hen ? 'straw' : 'red', E * 0.7, () => { g.moveTo(-22, -48); g.quadraticCurveTo(-2, -56, 12, -46); g.quadraticCurveTo(0, -28, -22, -48); }); dots(g, 'chalk', 1.6, [[-10, -46], [-3, -44], [4, -44], [-4, -38]]);
    g.save(); g.translate(16, -56); g.rotate(peck * 1.5 - crow * 0.5 + (step ? sin(phase * 2) * 0.1 : 0)); lay(g, hen ? c : 'yellow', E, () => { g.moveTo(-10, 6); g.bezierCurveTo(-8, -16, -4, -26, 4, -32); g.bezierCurveTo(16, -34, 18, -22, 15, -14); g.bezierCurveTo(14, -2, 16, 6, 8, 12); g.closePath(); }); for (const [a, b, r] of [[1, -34, 4], [7, -37, 4.8], [13, -33, 3.8]]) disc(g, 'red', a, b, r, 0.8); lay(g, 'marigold', E * 0.6, () => { g.moveTo(15, -27); g.lineTo(27, -24 - crow * 4); g.lineTo(16, -22); if (crow > 0.3) { g.lineTo(25, -17); g.lineTo(14, -18); } g.closePath(); }); oval(g, 'red', 14, -14, 3, 5, 0, 0.8); eye(g, 9.5, -24, 3); g.restore();
  });
}

/** The white mare of a wedding, or, with stripes, the tiger. */
export function horse(g, x, y, h, o = {}) {
  const { dir = 1, phase = 0, step = 0, t = 0, rider = null } = o, s = step * 17, far = '#d8c9c4';
  frame(g, x, y, h, dir, () => {
    g.translate(0, -abs(sin(phase)) * step * 3); lay(g, 'straw', E, () => { g.moveTo(-50, -86); g.bezierCurveTo(-74, -80, -66 + sin(t * 2) * 5, -44, -72 + sin(t * 2) * 7, -26); g.bezierCurveTo(-54, -36, -50, -58, -46, -74); g.closePath(); });
    leg(g, far, -30, -50, 8, phase + PI, s, 'ink', 'red'); leg(g, far, 30, -50, 7, phase, s, 'ink', 'red'); lay(g, 'chalk', E, () => { g.moveTo(-52, -74); g.bezierCurveTo(-52, -98, -22, -92, 0, -88); g.bezierCurveTo(18, -88, 42, -98, 46, -74); g.bezierCurveTo(44, -48, 20, -46, -6, -46); g.bezierCurveTo(-34, -44, -50, -50, -52, -74); }); leg(g, 'chalk', -40, -54, 9, phase, s, 'ink', 'red'); leg(g, 'chalk', 38, -52, 7.6, phase + PI, s, 'ink', 'red');
    lay(g, 'marigold', E, () => { g.moveTo(-28, -92); g.lineTo(18, -90); g.lineTo(20, -52); g.quadraticCurveTo(-4, -44, -32, -52); g.closePath(); }); lay(g, 'red', E * 0.6, () => { g.moveTo(-24, -88); g.lineTo(14, -87); g.lineTo(16, -57); g.quadraticCurveTo(-4, -50, -27, -57); g.closePath(); }); flower(g, -5, -71, 10, 'yellow', 'pink', 8); if (rider) { g.save(); g.translate(-5, -90); rider(g); g.restore(); }
    g.save(); g.translate(38, -84); g.rotate(sin(phase * 2) * 0.05 * step + sin(t) * 0.03); lay(g, 'chalk', E, () => { g.moveTo(-14, 2); g.bezierCurveTo(-6, -20, -2, -40, 10, -50); g.lineTo(26, -38); g.bezierCurveTo(20, -20, 18, 2, 8, 18); g.closePath(); }); lay(g, 'straw', E * 0.7, () => { g.moveTo(-16, 0); g.bezierCurveTo(-18, -26, -8, -50, 10, -56); g.bezierCurveTo(6, -40, 0, -20, -6, 2); g.closePath(); }); string(g, -4, -6, 14, 0, 7, 6, 3.6); g.translate(14, -46); lay(g, 'chalk', E, () => { g.moveTo(-8, 4); g.bezierCurveTo(-8, -10, 4, -14, 10, -8); g.lineTo(32, 10); g.bezierCurveTo(34, 18, 26, 22, 20, 18); g.bezierCurveTo(8, 16, -4, 14, -8, 4); }); at(g, 0, -9, 0.1, 1, () => lay(g, 'chalk', E, () => petal(g, 13, 8, 0.5))); line(g, 'red', 2.4, () => { g.moveTo(-4, 10); g.lineTo(12, -6); g.moveTo(17, 17); g.lineTo(26, 4); }); eye(g, 6, 0, 3.6); at(g, 3, -12, 0.2, 1, () => { lay(g, 'pink', E, () => petal(g, 26, 11, 0.7)); }); disc(g, 'brass', 4, -13, 3, 0.7); g.restore();
  });
}
export function tiger(g, x, y, h, o = {}) {
  const { dir = 1, phase = 0, step = 0, t = 0, roar = 0 } = o, s = step * 19, C = 'orange', far = 'rust';
  frame(g, x, y, h, dir, () => {
    const w = sin(t * 1.8) * 9; cord(g, C, 7, E, [[-62, -62], [-92, -52], [-88, -92 + w], [-72 + w, -98 + w]], true); for (const u of [0.45, 0.65, 0.85]) { const v = 1 - u, px = v ** 3 * -62 + 3 * v * v * u * -92 + 3 * v * u * u * -88 + u ** 3 * (-72 + w), py = v ** 3 * -62 + 3 * v * v * u * -52 + 3 * v * u * u * (-92 + w) + u ** 3 * (-98 + w); disc(g, 'ink', px, py, 4); }
    leg(g, far, -38, -42, 11, phase + PI, s, far); leg(g, far, 34, -40, 10, phase, s, far); lay(g, C, E, () => { g.moveTo(-66, -58); g.bezierCurveTo(-66, -84, -36, -80, -6, -78); g.bezierCurveTo(20, -78, 48, -92, 58, -66); g.bezierCurveTo(60, -40, 30, -32, 0, -34); g.bezierCurveTo(-34, -30, -62, -30, -66, -58); }); lay(g, 'cream', 0, () => { g.moveTo(-44, -36); g.quadraticCurveTo(0, -46, 44, -40); g.quadraticCurveTo(0, -29, -44, -36); }); leg(g, C, -50, -46, 12, phase, s, 'cream'); leg(g, C, 44, -44, 11, phase + PI, s, 'cream');
    for (let i = 0; i < 8; i++) at(g, -54 + i * 12.4, -80 + abs(i - 3.4) * -0.4, PI + (i % 2 ? 0.16 : -0.1), 1, () => lay(g, 'ink', 0, () => petal(g, i % 2 ? 22 : 31, 7, 0.3)));
    g.save(); g.translate(60, -80); g.rotate(-roar * 0.25 + sin(t * 1.2) * 0.03); for (const k of [-15, 13]) { disc(g, C, k, -20, 8, E); disc(g, 'rose', k, -19, 4); } oval(g, C, 0, 0, 24, 23, 0, E); for (const k of [-1, 1]) { oval(g, 'cream', k * 13, 9, 9, 8); for (const q of [-4, 3, 10]) line(g, 'ink', 2.4, () => { g.moveTo(k * 23, q); g.lineTo(k * 15, q + 1); }); oval(g, 'cream', k * 9, -7, 7, 5); eye(g, k * 9 + 1, -5, 4.6); } oval(g, 'cream', 3, 10, 11, 7.6); for (const q of [-1, 0, 1]) line(g, 'ink', 2.4, () => { g.moveTo(q * 6, -21); g.lineTo(q * 4, -13); }); if (roar > 0.05) { oval(g, 'red', 4, 16, 8, 2 + roar * 8, 0, 1); for (const k of [-1, 1]) lay(g, 'chalk', 0, () => { g.moveTo(4 + k * 6, 12); g.lineTo(4 + k * 3, 12); g.lineTo(4 + k * 4.4, 18); }); } else line(g, 'ink', 1.6, () => { g.moveTo(-3, 13); g.quadraticCurveTo(1, 16, 4, 12.4); g.quadraticCurveTo(7, 16, 11, 13); }); lay(g, 'pink', 0.8, () => { g.moveTo(-0.6, 5); g.lineTo(8.6, 5); g.lineTo(4, 10); g.closePath(); }); g.restore();
  });
}

/** A parrot on the wing (flap goes round), or sitting (flap null). Its height is its length here. */
export function parrot(g, x, y, s, dir, flap, a = 0) {
  g.save(); g.translate(x, y); g.scale(dir * s / 100, s / 100); g.rotate(a); g.lineJoin = 'round'; const f = flap === null ? null : sin(flap); at(g, -20, 4, -1.75, 1, () => { lay(g, 'teal', 2.4, () => petal(g, 62, 13, 0.5)); lay(g, 'lime', 0, () => petal(g, 44, 6, 0.5)); });
  if (f !== null) at(g, 4, -4, -0.5 - f * 0.9, [1, 1], () => lay(g, 'leaf', 2.4, () => petal(g, 52, 30, 0.6))); lay(g, 'green', 2.4, () => { g.moveTo(-28, 8); g.bezierCurveTo(-20, -14, 14, -20, 26, -16); g.bezierCurveTo(44, -16, 44, 4, 30, 6); g.bezierCurveTo(14, 18, -10, 18, -28, 8); }); line(g, 'red', 4, () => { g.moveTo(20, -15); g.quadraticCurveTo(26, -4, 20, 9); }); lay(g, 'red', 1.6, () => { g.moveTo(39, -11); g.quadraticCurveTo(53, -8, 45, 6); g.quadraticCurveTo(43, -1, 38, -1); g.closePath(); }); eye(g, 32, -7, 4);
  if (f !== null) at(g, 2, 0, -0.35 - f * 1.15, 1, () => { lay(g, 'lime', 2.4, () => petal(g, 60, 34, 0.6)); lay(g, 'green', 0, () => petal(g, 40, 18, 0.6)); }); else lay(g, 'leaf', 2.4, () => { g.moveTo(-30, 8); g.quadraticCurveTo(-8, -14, 14, -6); g.quadraticCurveTo(6, 12, -30, 8); }); g.restore();
}

/** A cart under a striped hood, its wheel turned by a; (0, 0) is under the axle. */
export function cart(g, x, y, h, dir, a, cols = ['red', 'yellow']) {
  frame(g, x, y, h, dir, () => { cord(g, 'brown', 4.6, E, [[20, -44], [96, -58]]); lay(g, 'cream', E, () => { g.moveTo(-42, -52); g.bezierCurveTo(-46, -118, 38, -118, 34, -52); g.closePath(); }); for (let i = 0; i < 7; i++) lay(g, cols[i % 2], 0, () => { const u = i / 7, v = (i + 1) / 7, X = q => -4 - cos(q * PI) * 37, Y = q => -52 - sin(q * PI) * 48; g.moveTo(X(u), Y(u)); g.lineTo(X((u + v) / 2), Y((u + v) / 2) - 1); g.lineTo(X(v), Y(v)); g.lineTo(-4 - cos(v * PI) * 25, -52 - sin(v * PI) * 30); g.lineTo(-4 - cos(u * PI) * 25, -52 - sin(u * PI) * 30); g.closePath(); }); lay(g, 'brown', E * 0.8, () => { g.ellipse(-4, -52, 23, 28, 0, PI, TAU); g.closePath(); }); lay(g, 'green', E, () => g.rect(-48, -54, 88, 12)); for (let i = 0; i < 8; i++) disc(g, i % 2 ? 'yellow' : 'chalk', -43 + i * 11, -48, 3); at(g, -4, -26, a, 1, () => { disc(g, 'brown', 0, 0, 26, E); disc(g, 'marigold', 0, 0, 20.5); round(g, 8, 0, (_, i) => lay(g, i % 2 ? 'red' : 'teal', 1, () => petal(g, 21, 9, 0.7))); disc(g, 'yellow', 0, 0, 5, E); }); });
}

