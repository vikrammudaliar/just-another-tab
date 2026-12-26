// Names the place at some coordinates (from "Use my location") without asking any service: the nearest town or city
// in a list of every one of 15,000 people or more (src/places.js, from GeoNames), preferring a big city close by to the
// small town next door, so a suburb is named for its city.

let table = null;

async function load() {
  if (table) return table;
  const { PLACES, COUNTRIES } = await import('./places.js');
  const countries = Object.fromEntries(COUNTRIES.split('\n').map(l => l.split('|')));
  table = PLACES.split('\n').map(l => { const [lat, lon, name, cc, k] = l.split('|'); return { lat: +lat, lon: +lon, name, country: countries[cc] || cc, k: +k }; });
  return table;
}

const km = (a, b, c, d) => {
  const r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

/** "Hyderabad, India" for a point in or near Hyderabad; null if nothing is within 80 km (out at sea, say). */
export async function placeNear(lat, lon) {
  const list = await load();
  let best = null, score = Infinity;
  for (const p of list) {
    if (Math.abs(p.lat - lat) > 1 || Math.abs(p.lon - lon) > 1.5 / Math.max(0.2, Math.cos(lat * Math.PI / 180))) continue;
    const d = km(lat, lon, p.lat, p.lon);
    if (d > 80) continue;
    const s = d - 7 * Math.log10(1 + p.k);   // a city ten times bigger may be 7 km further away
    if (s < score) { score = s; best = p; }
  }
  return best ? best.name + ', ' + best.country : null;
}
