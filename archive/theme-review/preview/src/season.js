// The time of year, and the moon's phase. Both work offline, from the date alone.

// Two calendars of seasons. The temperate one follows the trees as they turn in Japan: buds in early winter, plum and
// cherry blossom, summer green, autumn leaves. The Indian one follows the year as the monsoon lands keep it: the cool
// winter, spring's blossom, the summer heat, the monsoon rains and the clear skies after them.
export const TEMPERATE = ['winter', 'plum', 'sakura', 'summer', 'autumn'];
export const INDIAN = ['cool', 'spring', 'hot', 'monsoon', 'postmonsoon'];
export const SEASONS = [...TEMPERATE, ...INDIAN];
export const SEASON_LABEL = {
  winter: 'Winter', plum: 'Plum blossom', sakura: 'Cherry blossom', summer: 'Summer', autumn: 'Autumn leaves',
  cool: 'Winter', spring: 'Spring', hot: 'Summer', monsoon: 'Monsoon', postmonsoon: 'Post-monsoon',
};
/** The temperate season nearest each Indian one, for anything that only knows the temperate year. */
export const TEMPERATE_OF = { cool: 'winter', spring: 'sakura', hot: 'summer', monsoon: 'summer', postmonsoon: 'autumn' };

// Northern-hemisphere start dates [month, day]
const STARTS = {
  temperate: [[1, 26, 'plum'], [3, 21, 'sakura'], [5, 11, 'summer'], [9, 11, 'autumn'], [12, 6, 'winter']],
  indian: [[2, 15, 'spring'], [4, 1, 'hot'], [6, 11, 'monsoon'], [10, 1, 'postmonsoon'], [12, 1, 'cool']],
};
const DAY_MS = 86400000;

// the lands the South Asian monsoon reaches, roughly, and their time zones
const MONSOON_ZONES = /^Asia\/(Kolkata|Calcutta|Dhaka|Karachi|Kathmandu|Katmandu|Colombo|Thimphu)$|^Indian\/Maldives$/;
/**
 * Which calendar a place keeps: 'indian' across South Asia, 'temperate' elsewhere.
 * @param {{lat: number, lon: number, guessed?: boolean}} loc @param {string} zone the browser's time zone
 */
export function calendarFor(loc, zone = '') {
  if (loc && !loc.guessed) return loc.lat > 5 && loc.lat < 37 && loc.lon > 60 && loc.lon < 98 ? 'indian' : 'temperate';
  return MONSOON_ZONES.test(zone) ? 'indian' : 'temperate';
}

/** The date to read the seasons from: half a year on south of the equator, where the year runs the other way. */
export function seasonalDate(date, lat = 0) {
  return lat < 0 ? new Date(date.getTime() + 182.6 * DAY_MS) : date;
}

/** @param {Date} date a seasonal date (see seasonalDate) @param {'temperate'|'indian'} calendar */
export function seasonFor(date, calendar = 'temperate') {
  const md = (date.getMonth() + 1) * 100 + date.getDate(), starts = STARTS[calendar] || STARTS.temperate;
  let season = starts[starts.length - 1][2];
  for (const [m, d, name] of starts) if (md >= m * 100 + d) season = name;
  return season;
}

const SYNODIC = 29.530588853, NEW_MOON_2000 = Date.UTC(2000, 0, 6, 18, 14);
const NAMES = [[1, 'New moon'], [6.4, 'Waxing crescent'], [8.4, 'First quarter'], [13.8, 'Waxing gibbous'], [15.8, 'Full moon'], [21.1, 'Waning gibbous'], [23.1, 'Last quarter'], [28.5, 'Waning crescent'], [99, 'New moon']];

/**
 * The mean lunar phase, good to within a day.
 * @returns {{age: number, lit: number, waxing: boolean, name: string, bucket: number}} age in days since new moon,
 *   lit the fraction of the disc in light, bucket a whole-day step for caching the drawn moon
 */
export function moonPhase(date) {
  const age = ((((date.getTime() - NEW_MOON_2000) / DAY_MS) % SYNODIC) + SYNODIC) % SYNODIC;
  const lit = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  return { age, lit, waxing: age < SYNODIC / 2, name: NAMES.find(([a]) => age < a)[1], bucket: Math.floor(age) };
}
