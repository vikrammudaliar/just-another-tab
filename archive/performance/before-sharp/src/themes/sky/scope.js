// The telescope: what it can be pointed at (any star to magnitude 4.6, the planets, the moon, the sun, and the clusters,
// clouds of gas and galaxies of lore.js), what each looks like through it, and what there is to say about it, now.

import { PLANETS, RAD, TAU, clamp, moonFar, planetAt, project, rngOf, sky, sunAt, sunFar, turn, vec } from './astro.js';
import { FACTS } from './facts.js';
import { VIEWS, ball, field, orb } from './lore.js';

const { sin, cos, max, min, hypot, PI } = Math;
const GREEK = { Alp: 'Alpha', Bet: 'Beta', Gam: 'Gamma', Del: 'Delta', Eps: 'Epsilon', Zet: 'Zeta', Eta: 'Eta', The: 'Theta', Iot: 'Iota', Kap: 'Kappa', Lam: 'Lambda', Mu: 'Mu', Nu: 'Nu', Xi: 'Xi', Omi: 'Omicron', Pi: 'Pi', Rho: 'Rho', Sig: 'Sigma', Tau: 'Tau', Ups: 'Upsilon', Phi: 'Phi', Chi: 'Chi', Psi: 'Psi', Ome: 'Omega' };
const OF = Object.fromEntries('And Andromedae,Ant Antliae,Aps Apodis,Aqr Aquarii,Aql Aquilae,Ara Arae,Ari Arietis,Aur Aurigae,Boo Boötis,Cae Caeli,Cam Camelopardalis,Cnc Cancri,CVn Canum Venaticorum,CMa Canis Majoris,CMi Canis Minoris,Cap Capricorni,Car Carinae,Cas Cassiopeiae,Cen Centauri,Cep Cephei,Cet Ceti,Cha Chamaeleontis,Cir Circini,Col Columbae,Com Comae Berenices,CrA Coronae Australis,CrB Coronae Borealis,Crv Corvi,Crt Crateris,Cru Crucis,Cyg Cygni,Del Delphini,Dor Doradus,Dra Draconis,Equ Equulei,Eri Eridani,For Fornacis,Gem Geminorum,Gru Gruis,Her Herculis,Hor Horologii,Hya Hydrae,Hyi Hydri,Ind Indi,Lac Lacertae,Leo Leonis,LMi Leonis Minoris,Lep Leporis,Lib Librae,Lup Lupi,Lyn Lyncis,Lyr Lyrae,Men Mensae,Mic Microscopii,Mon Monocerotis,Mus Muscae,Nor Normae,Oct Octantis,Oph Ophiuchi,Ori Orionis,Pav Pavonis,Peg Pegasi,Per Persei,Phe Phoenicis,Pic Pictoris,Psc Piscium,PsA Piscis Austrini,Pup Puppis,Pyx Pyxidis,Ret Reticuli,Sge Sagittae,Sgr Sagittarii,Sco Scorpii,Scl Sculptoris,Sct Scuti,Ser Serpentis,Sex Sextantis,Tau Tauri,Tel Telescopii,Tri Trianguli,TrA Trianguli Australis,Tuc Tucanae,UMa Ursae Majoris,UMi Ursae Minoris,Vel Velorum,Vir Virginis,Vol Volantis,Vul Vulpeculae'.split(',').map(s => [s.slice(0, 3), s.slice(4)]));
const NOTES = {
  Sirius: 'The brightest star of the night. A white dwarf circles it', Canopus: 'Spacecraft find their way by it', Arcturus: 'The brightest star north of the equator', 'Rigil Kentaurus': 'One of three, the nearest stars to the sun', Vega: 'It was the pole star 14,000 years ago', Capella: 'Really two giants, circling every 104 days', Rigel: 'The brightest star in Orion', Procyon: 'A white dwarf keeps it company', Achernar: 'It spins so fast that it bulges at the middle', Betelgeuse: 'In the sun’s place it would swallow Mars', Altair: 'It turns once in about nine hours', Acrux: 'The foot of the Southern Cross', Aldebaran: 'The eye of the bull', Spica: 'Two stars, so close that they are egg-shaped', Antares: 'Its name means the rival of Mars', Pollux: 'A giant planet circles it', Fomalhaut: 'A ring of icy dust lies around it', Deneb: 'One of the farthest stars you can see by eye', Regulus: 'The heart of the lion', Castor: 'Six stars, bound together', Mizar: 'Its faint neighbour is Alcor', Polaris: 'The north star: the whole sky turns about it', Algol: 'It dims every three days, as a partner crosses it', Almach: 'A gold star with a blue one beside it', Albireo: 'A gold star with a blue one beside it', Alnitak: 'The Horsehead Nebula lies beside it', Thuban: 'The pole star when the pyramids were built', Dubhe: 'With Merak it points to the north star', Merak: 'With Dubhe it points to the north star', Alcyone: 'The brightest of the Pleiades',
};
// a companion seen beside it: [x, y, how large, colour]
const PAIRS = { Albireo: [0.34, -0.2, 0.55, '130,175,255'], Almach: [0.3, 0.16, 0.5, '130,175,255'], Castor: [0.3, 0.14, 0.75, '205,222,255'], 'Rigil Kentaurus': [0.4, -0.16, 0.8, '255,190,120'], Toliman: [-0.4, 0.16, 1.2, '255,238,190'], Mizar: [0.27, 0.2, 0.6, '215,228,255'], Acrux: [0.26, -0.12, 0.9, '170,200,255'] };
const HEAT = { O: [42000, 31000], B: [30000, 10000], A: [9700, 7500], F: [7200, 6050], G: [5900, 5300], K: [5100, 3950], M: [3800, 2600] }, TINT = { O: 'blue', B: 'blue', A: 'white', F: 'pale yellow', G: 'yellow', K: 'orange', M: 'red' }, KIND = { s: 'supergiant', b: 'bright giant', g: 'giant', u: 'subgiant' }, WIDE = { s: 0.3, b: 0.25, g: 0.21, u: 0.16 };
const PLANET = {
  Mercury: ['The smallest planet', 'A year there lasts 88 days'], Venus: ['The hottest planet', 'Under its clouds, lead would melt'], Mars: ['The red planet', 'A day there is 24 hours and 37 minutes'], Jupiter: ['The largest planet', 'The dots beside it are its four great moons'], Saturn: ['The ringed planet', 'Its rings are ice, and thinner than a town is wide'],
};
const num = (v, n = 2) => { const p = 10 ** max(0, Math.floor(Math.log10(max(v, 1e-9))) - n + 1); return (v < 10 ? +v.toFixed(1) : Math.round(v / p) * p).toLocaleString('en-US'); };
const view = name => VIEWS.find(V => V.at === name), AU = 149.6;

/** The stars that can be pointed at, with what is known of each; read once. */
let KNOWN = null;
export function known() {
  return KNOWN ||= FACTS.split(';').map((s, i) => {
    const [mark, con, far, type = '', own] = s.split(','), star = sky().stars[i], figure = sky().figures.find(f => f.id === con), [letter, nth] = mark.split('-'), formal = mark && `${GREEK[letter] || letter}${nth ? '¹²³⁴⁵⁶⁷⁸⁹'[nth - 1] || '' : ''} ${OF[con]}`;
    return { kind: 'star', i, star, eq: star.v, name: star.name || own || formal || `A star in ${figure.name}`, formal, figure, far: +far, type };
  });
}
const PLACES = VIEWS.filter(V => Array.isArray(V.at)).map(V => ({ kind: 'deep', V, eq: vec(...V.at), name: V.name }));

/** The direction to it, among the fixed stars. */
export const toward = (e, q) => (q.kind === 'sun' ? sunAt(e.d) : q.kind === 'moon' ? e.moonEq : q.kind === 'planet' ? planetAt(q.name, e.d).v : q.eq);
/** What is at a place on the screen, if anything is: the brighter it is, the easier to hit. seen: (x, y) => how dark. */
export function at(e, x, y, seen) {
  const { H, T, cam } = e; let best = null, least = 1; const near = (q, reach) => { const v = turn(T, toward(e, q)); if (v[1] < 0.015 || v[2] < -0.7) return; const [X, Y] = project(cam, v), d = hypot(X - x, Y - y) / (H * reach); if (d < least && Y < e.hy - H * 0.08) { least = d; best = q; } };
  if (!e.light.night) near({ kind: 'sun', name: 'The Sun' }, 0.042); if (e.moonPx) near({ kind: 'moon', name: 'The Moon' }, 0.042); if (best || seen(x, y) < 0.3) return best;
  for (const name of PLANETS) near({ kind: 'planet', name }, 0.032); if (best) return best;
  for (const q of PLACES) near(q, 0.012); if (best) return best;
  for (const q of known()) near(q, clamp(0.034 - 0.0056 * q.star.mag, 0.009, 0.034)); if (best) return best;
  for (const q of PLACES) near(q, 0.026); return best;
}
/** What is worth a look now, best first: what is up and on the screen. */
export function worth(e) {
  const day = e.light.day || e.light.dark < 0.2, up = q => { const v = turn(e.T, toward(e, q)); if (v[1] < 0.06 || v[2] < -0.6) return false; const [x, y] = project(e.cam, v); return x > e.W * 0.02 && x < e.W * 0.98 && (y > e.H * 0.02 || q.kind === 'sun') && y < e.hy - e.H * 0.22; };   // clear of the peaks
  const planets = PLANETS.map(name => ({ kind: 'planet', name })).filter(up), moon = [{ kind: 'moon', name: 'The Moon' }].filter(q => (e.look.moon?.lit ?? 1) > 0.04 && up(q)); if (day) { const sun = [{ kind: 'sun', name: 'The Sun' }], can = [...sun, ...moon, ...planets.filter(q => q.name === 'Venus' || q.name === 'Jupiter')].filter(up); return can.length ? can : sun; }
  const stars = known().slice(0, 60).filter(up), places = PLACES.filter(up), out = [...planets.reverse(), ...moon]; for (let i = 0; i < max(places.length, 8); i++) out.push(...[places[i], stars[i]].filter(Boolean)); return out.length ? out : known().slice(0, 1);
}

/** What to say of it: a name, what it is, and a few lines. */
export function about(e, q) {
  const d = e.d;
  if (q.kind === 'star') {
    const { star, far, type, figure } = q, c = type[0], u = (+type[1] || 0) / 9, hot = c && HEAT[c][0] + (HEAT[c][1] - HEAT[c][0]) * u - 273, big = KIND[type[2]], lines = [], set = new Date(e.now()).getFullYear() - Math.round(far);
    if (far) lines.push(`${num(far)} light years away`); if (far >= 15 && far < 1900) lines.push(`The light you see left ${far > 200 ? 'around' : 'in'} ${far > 200 ? Math.round(set / 10) * 10 : set}`);
    const shine = far && 10 ** (0.4 * (4.83 - (star.mag - 5 * Math.log10(far / 32.6156)))), facts = [shine && (shine > 1.5 ? `As bright as ${num(shine)} suns` : shine > 0.75 ? 'About as bright as the sun' : 'Fainter than the sun'), hot && `${num(hot)} °C`].filter(Boolean); if (facts.length) lines.push(facts.join(', '));
    const note = NOTES[q.name]; if (note) lines.push(note); return { name: q.name, what: `${/^[aeiou]/.test(TINT[c] || '') ? 'An' : 'A'} ${TINT[c] ? TINT[c] + ' ' : ''}${big || 'star'} in ${figure.name}`, lines };
  }
  if (q.kind === 'planet') { const p = planetAt(q.name, d), km = p.far * AU, inner = q.name === 'Venus' || q.name === 'Mercury' || q.name === 'Mars'; return { name: q.name, what: PLANET[q.name][0], lines: [`${num(km, 3)} million km away now`, `Its light takes ${num(p.far * 8.317)} minutes to get here`, ...(inner ? [`${Math.round(p.full * 100)}% of its face is lit`] : []), PLANET[q.name][1]] }; }
  if (q.kind === 'moon') { const m = e.look.moon; return { name: 'The Moon', what: m?.name || 'Our only moon', lines: [`${num(moonFar(d), 3)} km away now`, ...(m ? [`${Math.round(m.lit * 100)}% of its face is lit`] : []), 'Its light takes a little over a second'] }; }
  if (q.kind === 'sun') return { name: 'The Sun', what: 'Our star, through a filter', lines: [`${num(sunFar(d) * AU, 3)} million km away now`, 'Its light takes about eight minutes', '5,500 °C. A million Earths would fit inside'] };
  return { name: q.name, what: q.V.what, lines: [q.V.far, q.V.say] };
}

// the shadow on a globe lit from the direction `a`, so that `lit` of it shows
function shade(g, R, lit, a) { g.save(); g.rotate(a); g.beginPath(); for (let i = 0; i <= 40; i++) { const u = (i / 40 - 0.5) * PI; g.lineTo(-cos(u) * R * 1.02, sin(u) * R * 1.02); } for (let i = 40; i >= 0; i--) { const u = (i / 40 - 0.5) * PI; g.lineTo((1 - 2 * lit) * cos(u) * R * 1.02, sin(u) * R * 1.02); } g.closePath(); g.shadowColor = 'rgba(3,5,13,1)'; g.shadowBlur = 6; g.fillStyle = 'rgba(3,5,13,.96)'; g.fill(); g.restore(); }
function drawPlanet(g, t, e, name) {
  const p = planetAt(name, e.d), sun = project(e.cam, turn(e.T, sunAt(e.d))), here = project(e.cam, turn(e.T, p.v)), a = Math.atan2(sun[1] - here[1], sun[0] - here[0]); if (name === 'Jupiter' || name === 'Saturn') { const pole = vec(40.59, 83.54); return view(name).draw(g, t, e, { ...p, tilt: p.v[0] * pole[0] + p.v[1] * pole[1] + p.v[2] * pole[2] }); }
  field(g, 11, 50); const r = rngOf(name.length * 7), R = name === 'Venus' ? 0.56 : name === 'Mars' ? 0.5 : 0.4; orb(g, 0, 0, R * 1.7, name === 'Mars' ? '255,130,80' : '255,240,210', 0.2);
  if (name === 'Venus') ball(g, R, [[0, '#e9dcb8'], [0.25, '#fff6dc'], [0.42, '#f1e2bb'], [0.6, '#fffaea'], [0.8, '#efdfb6'], [1, '#dccb9c']], 0.4);
  else { ball(g, R, name === 'Mars' ? [[0, '#c9764a'], [0.4, '#e08a55'], [0.7, '#cf6f42'], [1, '#a9552f']] : [[0, '#a79c90'], [0.5, '#c2b6a8'], [1, '#90867c']]); g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip(); g.globalCompositeOperation = 'multiply';
    if (name === 'Mars') { g.filter = 'blur(2px)'; g.fillStyle = 'rgba(110,60,48,.6)'; for (const [x, y, w, h, q] of [[-0.12, 0.1, 0.3, 0.07, -0.15], [0.2, 0.02, 0.09, 0.17, 0.4], [-0.3, 0.2, 0.16, 0.06, 0.3], [0.08, 0.28, 0.24, 0.05, 0.1], [-0.05, -0.27, 0.2, 0.04, -0.1]]) { g.beginPath(); g.ellipse(x, y, w, h, q, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fdf6f0'; g.beginPath(); g.ellipse(0.02, -R * 0.96, 0.15, 0.055, 0, 0, TAU); g.fill(); }
    else for (let i = 0; i < 90; i++) { const q = r() * TAU, d = Math.sqrt(r()) * R, s = 0.008 + r() ** 3 * 0.05; g.fillStyle = 'rgba(110,100,92,.4)'; g.beginPath(); g.arc(cos(q) * d, sin(q) * d, s, 0, TAU); g.fill(); } g.restore(); }
  shade(g, R, p.full, a);
}
function drawStar(g, t, q) {
  const { star, type } = q, c = star.hue.map(v => Math.round(v * 255)).join(), pale = star.hue.map(v => Math.round((v * 0.6 + 0.4) * 255)).join(), R = WIDE[type[2]] || 0.13, twin = PAIRS[q.name], alive = 1 + 0.03 * sin(t * 2.3) + 0.02 * sin(t * 5.1); field(g, q.i + 3, 90);
  const sun = (x, y, R, c, pale) => { g.globalCompositeOperation = 'lighter'; orb(g, x, y, R * 3.6 * alive, c, 0.34); orb(g, x, y, R * 1.9 * alive, c, 0.6); for (let k = 0; k < 4; k++) { const l = R * (k % 2 ? 2.2 : 3.9) * alive, w = R * 0.09; for (const s of [1, -1]) { g.save(); g.translate(x, y); g.rotate(k * PI / 4 + (s < 0 ? PI : 0)); const f = g.createLinearGradient(0, 0, l, 0); f.addColorStop(0, `rgba(${pale},.75)`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.beginPath(); g.moveTo(0, -w); g.lineTo(l, 0); g.lineTo(0, w); g.fill(); g.restore(); } } g.globalCompositeOperation = 'source-over';
    const z = g.createRadialGradient(x, y, 0, x, y, R); z.addColorStop(0, '#fff'); z.addColorStop(0.45, `rgb(${pale})`); z.addColorStop(0.92, `rgb(${c})`); z.addColorStop(1, `rgba(${c},0)`); g.fillStyle = z; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); };
  sun(twin ? -twin[0] / 2 : 0, twin ? -twin[1] / 2 : 0, R, c, pale); if (twin) sun(twin[0] / 2, twin[1] / 2, R * twin[2], twin[3], '240,246,255');
}
/** Draw it, in a round window from -1 to 1. */
export function show(g, t, e, q) { if (q.kind === 'star') drawStar(g, t, q); else if (q.kind === 'planet') drawPlanet(g, t, e, q.name); else (q.V || view(q.kind)).draw(g, t, e); }
