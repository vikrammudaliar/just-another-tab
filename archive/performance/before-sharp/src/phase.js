// Which painting to show: the time of day from real sun times, the weather from a WMO code.

const HALF_HOUR = 30 * 60000;
export const PHASES = ['dawn', 'day', 'dusk', 'night'];
export const WEATHERS = ['clear', 'cloudy', 'fog', 'haze', 'dust', 'rain', 'snow', 'storm'];

/**
 * Dawn and dusk are the hour around sunrise and sunset; polar day and night stay put.
 * @param {Date} now
 * @param {{sunrise: Date|null, sunset: Date|null, polar: 'day'|'night'|null}} sun
 */
export function phaseAt(now, sun) {
  if (sun.polar) return sun.polar;
  const t = now.getTime(), rise = sun.sunrise.getTime(), set = sun.sunset.getTime();
  if (Math.abs(t - rise) <= HALF_HOUR * 1.5) return 'dawn';
  if (Math.abs(t - set) <= HALF_HOUR * 1.5) return 'dusk';
  return t > rise && t < set ? 'day' : 'night';
}

/** The next moment the phase can change, so a tab left open repaints on time. */
export function nextChange(now, sun) {
  if (sun.polar) return null;
  const marks = [-1.5, 1.5].flatMap(k => [sun.sunrise.getTime() + k * HALF_HOUR, sun.sunset.getTime() + k * HALF_HOUR]);
  const future = marks.filter(m => m > now.getTime()).sort((a, b) => a - b);
  return future.length ? new Date(future[0]) : null;
}

// WMO weather interpretation codes, as used by Open-Meteo.
const WMO = {
  0: ['clear', 'Clear'], 1: ['clear', 'Mainly clear'], 2: ['cloudy', 'Partly cloudy'], 3: ['cloudy', 'Overcast'],
  45: ['fog', 'Fog'], 48: ['fog', 'Freezing fog'],
  51: ['rain', 'Light drizzle'], 53: ['rain', 'Drizzle'], 55: ['rain', 'Heavy drizzle'], 56: ['rain', 'Freezing drizzle'], 57: ['rain', 'Freezing drizzle'],
  61: ['rain', 'Light rain'], 63: ['rain', 'Rain'], 65: ['rain', 'Heavy rain'], 66: ['rain', 'Freezing rain'], 67: ['rain', 'Freezing rain'],
  71: ['snow', 'Light snow'], 73: ['snow', 'Snow'], 75: ['snow', 'Heavy snow'], 77: ['snow', 'Snow grains'],
  80: ['rain', 'Light showers'], 81: ['rain', 'Showers'], 82: ['rain', 'Heavy showers'], 85: ['snow', 'Snow showers'], 86: ['snow', 'Heavy snow showers'],
  95: ['storm', 'Thunderstorm'], 96: ['storm', 'Thunderstorm with hail'], 99: ['storm', 'Thunderstorm with hail'],
};

/**
 * The weather as one of the eight the scenes draw. The WMO code says most of it; for a dry sky, the air says the rest:
 * a dust storm when the wind gusts hard through dry air, haze when the view is short (smog, dust in the air, a humid
 * murk), heat haze when it is hot enough to shimmer.
 * @param {{temp?: number, humidity?: number, visibility?: number, gusts?: number}} air what the station reports, if anything
 * @returns {{wx: string, label: string, heavy: boolean}}
 */
export function interpretWeather(code, night = false, air = {}) {
  let [wx, label] = WMO[code] || ['cloudy', 'Cloudy'];
  if (wx === 'clear' || wx === 'cloudy') {
    const { temp, humidity, visibility, gusts } = air;
    if (gusts >= 45 && humidity != null && humidity < 40) [wx, label] = ['dust', 'Dust storm'];
    else if (visibility != null && visibility < 4000) [wx, label] = ['haze', humidity >= 75 ? 'Humid haze' : 'Haze'];
    else if (temp >= 40 && !night) [wx, label] = ['haze', 'Heat haze'];
  }
  return { wx, label: wx === 'clear' && night ? label + ' night' : label, heavy: [55, 65, 67, 75, 82, 86, 99].includes(code) || (wx === 'dust' && air.gusts >= 60) };
}
