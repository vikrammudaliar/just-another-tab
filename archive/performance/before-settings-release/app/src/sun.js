// Sunrise and sunset from the standard sunrise equation (NOAA approximation), accurate to a minute or two.
// Works offline, so the painting follows the real light even before any weather has loaded.

const RAD = Math.PI / 180;
const J1970 = 2440587.5, J2000 = 2451545.0, DAY_MS = 86400000;
const toJulian = date => date.getTime() / DAY_MS + J1970;
const fromJulian = j => new Date((j - J1970) * DAY_MS);

/**
 * @param {Date} date any moment on the local day of interest
 * @param {number} lat degrees, north positive
 * @param {number} lon degrees, east positive
 * @returns {{sunrise: Date|null, sunset: Date|null, polar: 'day'|'night'|null}}
 */
export function sunTimes(date, lat, lon) {
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const n = Math.round(toJulian(noon) - J2000 - 0.0009 + lon / 360);
  const jStar = n - lon / 360;
  const M = (357.5291 + 0.98560028 * jStar) % 360;
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const jTransit = J2000 + jStar + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lambda * RAD);
  const sinDec = Math.sin(lambda * RAD) * Math.sin(23.4397 * RAD);
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosW = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinDec) / (Math.cos(lat * RAD) * cosDec);
  if (cosW < -1) return { sunrise: null, sunset: null, polar: 'day' };
  if (cosW > 1) return { sunrise: null, sunset: null, polar: 'night' };
  const w = Math.acos(cosW) / RAD;
  return { sunrise: fromJulian(jTransit - w / 360), sunset: fromJulian(jTransit + w / 360), polar: null };
}

/** The sun times of the solar day nearest to now, so a city far from the browser's time zone gets the right day. */
export function sunNear(now, lat, lon) {
  const today = sunTimes(now, lat, lon);
  if (today.polar) return today;
  let best = today, gap = Infinity;
  for (const k of [-1, 0, 1]) {
    const s = k ? sunTimes(new Date(now.getTime() + k * DAY_MS), lat, lon) : today;
    if (s.polar) continue;
    const d = Math.abs((s.sunrise.getTime() + s.sunset.getTime()) / 2 - now.getTime());
    if (d < gap) { gap = d; best = s; }
  }
  return best;
}

// Time zones south of the equator, so a guessed location gets the right half of the year.
const SOUTH = /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Noumea|Apia|Efate|Tahiti)$|^America\/(Argentina|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Lima|Punta_Arenas|Campo_Grande|Cuiaba|Recife|Bahia|Fortaleza|Maceio|Belem)|^Africa\/(Johannesburg|Maputo|Harare|Windhoek|Lusaka|Gaborone|Maseru|Mbabane|Blantyre|Lubumbashi|Luanda)$|^Indian\/(Mauritius|Reunion|Antananarivo|Mayotte)$/;

/**
 * A rough position for people who have not shared a location: longitude from the time zone, a mid latitude.
 * It goes by the zone's standard time: summer time moves the clocks, not the place.
 */
export function guessLocation(date = new Date(), zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '') {
  const standard = Math.max(...[0, 6].map(month => new Date(date.getFullYear(), month, 1).getTimezoneOffset()));
  return { lat: SOUTH.test(zone) ? -33 : 35, lon: -standard / 4, guessed: true };
}
