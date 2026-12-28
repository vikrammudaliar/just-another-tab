// Current weather and the next few hours from Open-Meteo (free, no key).
// Coordinates are rounded to about a kilometre before they leave the device.

import { load, save } from './store.js';
import { maySendLocation } from './consent.js';
import { findPlaces } from './nearby.js';

const TTL = 30 * 60000;
const round = v => Math.round(v * 100) / 100;

/** @returns {Promise<{code:number, temp:number, isDay:boolean, humidity:number|null, visibility:number|null, gusts:number|null, hours:Array<{t:number, temp:number, code:number, pop:number|null}>, fetchedAt:number}|null>} */
export async function currentWeather(location, { force = false } = {}) {
  if (!location) return null;
  const lat = round(location.lat), lon = round(location.lon);
  const cached = await load('weather');
  const fresh = cached && cached.lat === lat && cached.lon === lon && Date.now() - cached.fetchedAt < TTL;
  if (fresh && !force) return cached;
  if (!(await maySendLocation())) return null;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day,relative_humidity_2m,visibility,wind_gusts_10m&hourly=temperature_2m,weather_code,precipitation_probability&forecast_hours=8&timeformat=unixtime&timezone=auto`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('weather ' + res.status);
    const { current, hourly = {}, utc_offset_seconds: utcOffset = null } = await res.json();
    const hours = (hourly.time || []).map((t, i) => ({ t: t * 1000, temp: hourly.temperature_2m?.[i], code: hourly.weather_code?.[i], pop: hourly.precipitation_probability?.[i] ?? null }));
    const reading = { lat, lon, code: current.weather_code, temp: current.temperature_2m, isDay: !!current.is_day, humidity: current.relative_humidity_2m ?? null, visibility: current.visibility ?? null, gusts: current.wind_gusts_10m ?? null, hours, utcOffset, fetchedAt: Date.now() };
    await save('weather', reading);
    return reading;
  } catch {
    return cached && cached.lat === lat && cached.lon === lon ? cached : null;   // offline: keep the last reading
  }
}

/** Place search for the settings panel. What is typed there says where someone is, so it stays here until it may be sent. */
export async function searchPlaces(query) {
  const q = query.trim();
  if (q.length < 2) return [];
  if (!(await maySendLocation())) return findPlaces(q);
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`);
  if (!res.ok) return [];
  const { results = [] } = await res.json();
  return results.map(r => ({ name: r.name, detail: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
}

/** The next whole hours after now, for the forecast strip. Older cached readings have none. */
export function nextHours(reading, now = Date.now(), n = 5) {
  return (reading?.hours || []).filter(h => h.t > now && h.temp != null).slice(0, n);
}

export function formatTemp(celsius, units) {
  return Math.round(units === 'F' ? celsius * 9 / 5 + 32 : celsius);
}
