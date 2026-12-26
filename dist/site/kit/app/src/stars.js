// The star the sun is passing, for the Indian calendar's card: the solar year cut into 27 periods of about two weeks,
// one for each of the stars along the sun's path that farmers across South India still plant and wait for rain by.
// The usual starting dates; the actual day moves by one or two from year to year. The notes are the season's own
// lore, not forecasts.

export const STARS = [
  [1, 10, 'Nunki', 'The sun turns north; kites fill the sky'],
  [1, 23, 'Altair', 'Mustard flowers in the northern fields'],
  [2, 6, 'the Dolphin', 'Mango trees come into bud'],
  [2, 19, 'Sadachbia', 'The flame of the forest blazes orange'],
  [3, 4, 'Markab', 'Days grow warm; the colours of spring'],
  [3, 17, 'Algenib', 'Neem in flower; the koel starts calling'],
  [3, 31, 'the Fishes', 'A new year in many calendars; raw mangoes on the trees'],
  [4, 14, 'Sheratan', 'Summer settles in'],
  [4, 27, '41 Arietis', 'Dry heat; the flame trees flare red'],
  [5, 11, 'the Pleiades', 'The fiercest sun of the year'],
  [5, 25, 'Aldebaran', 'The hottest days, hot enough, they say, to crack rocks'],
  [6, 8, 'Meissa', 'The monsoon arrives; the first sowing'],
  [6, 22, 'Betelgeuse', 'Steady rains; the fields are ploughed'],
  [7, 6, 'Pollux', 'Heavy rains; the rivers rise'],
  [7, 20, 'Asellus', 'Long grey days of rain; paddy is planted out'],
  [8, 3, 'the Hydra', 'Drizzle, and green everywhere'],
  [8, 17, 'Regulus', 'Breaks in the rain; streams run full'],
  [8, 30, 'Zosma', 'Showers between bright spells'],
  [9, 13, 'Denebola', 'The rains begin to thin'],
  [9, 27, 'the Crow', 'The last heavy downpours'],
  [10, 10, 'Spica', 'Clear skies return over green land'],
  [10, 24, 'Arcturus', 'Late showers, said to turn to pearls in the oyster'],
  [11, 6, 'the Scales', 'Harvest begins; misty mornings'],
  [11, 19, 'Dschubba', 'Cool mornings and heavy dew'],
  [12, 2, 'Antares', 'The cool season sets in'],
  [12, 15, 'Shaula', 'Long nights; fog over the northern plains'],
  [12, 28, 'Kaus Media', 'The coldest days'],
];

/** The star the sun is passing on a date, shaped like a kō (see kou.js) so the details card can show either. */
export function starFor(date) {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  let k = STARS[STARS.length - 1];
  for (const n of STARS) if (md >= n[0] * 100 + n[1]) k = n;
  return { title: "The sun's star", native: k[2], lang: 'en', english: k[3] };
}
