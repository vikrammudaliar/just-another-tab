// Just Another Tab's scenes, for any web page: the list of scenes, the sky for a place and a moment, and a live scene
// running in a canvas. It runs the extension's own code in ./app/src, unchanged; nothing here needs a build step.
//
//   import { SCENES, skyAt, mountScene, Ambience } from './scenes.js';
//   const sky = skyAt();                                   // the visitor's hour, light, season and moon, from their clock
//   const scene = await mountScene(box, 'koi', sky);       // a live scene filling an element (null for the painted ones)
//   scene.start();                                         // animate (or scene.still() for one frame)
//   scene.set({ wx: 'rain' });                             // change the hour, weather, season or light at any time
//   scene.destroy();                                       // let go of it

import { THEMES } from './app/src/themes/index.js';
import { guessLocation, sunNear } from './app/src/sun.js';
import { phaseAt } from './app/src/phase.js';
import { lightAt } from './app/src/light.js';
import { calendarFor, seasonalDate, seasonFor, moonPhase } from './app/src/season.js';
export { Ambience } from './app/src/sound.js';

export const HOURS = ['dawn', 'day', 'dusk', 'night'];
export const WEATHERS = ['clear', 'cloudy', 'fog', 'haze', 'dust', 'rain', 'snow', 'storm'];
export const SEASONS = { temperate: ['winter', 'plum', 'sakura', 'summer', 'autumn'], indian: ['cool', 'spring', 'hot', 'monsoon', 'postmonsoon'] };
export const SEASON_NAMES = { winter: 'Winter', plum: 'Plum blossom', sakura: 'Cherry blossom', summer: 'Summer', autumn: 'Autumn', cool: 'Winter (India)', spring: 'Spring (India)', hot: 'Summer (India)', monsoon: 'Monsoon', postmonsoon: 'Post-monsoon' };

/** Every scene: id, name, one line, painted or live, its clock face, its sounds, its thumbnail, and the text tone over it. */
export const SCENES = THEMES.map(t => ({
  id: t.id, name: t.name, line: t.line, kind: t.kind, live: t.kind === 'live', clock: t.clock || null, sounds: t.sounds || {}, thumb: t.thumb,
  tone: time => (t.tone ? t.tone(time) : time === 'night' ? 'light' : 'dark'),   // light or dark text over the scene at that hour
}));

/**
 * The sky for a place and a moment. Without lat and lon it guesses them from the time zone, as the extension does:
 * no permission prompt, no network.
 * @returns {{time: string, u: number, season: string, calendar: string, moon: object, south: boolean, lat: number, lon: number, at: number, sunrise: Date|null, sunset: Date|null}}
 */
export function skyAt({ now = new Date(), lat, lon, zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } = {}) {
  const guess = guessLocation(now, zone), known = lat != null && lon != null, loc = known ? { lat, lon } : guess;
  const sun = sunNear(now, loc.lat, loc.lon), time = phaseAt(now, sun), light = lightAt(now, time, loc.lat, loc.lon);
  const calendar = calendarFor(known ? loc : { ...loc, guessed: true }, zone);
  const season = seasonFor(calendar === 'indian' ? now : seasonalDate(now, loc.lat), calendar);
  return { time, u: light.u, season, calendar, moon: moonPhase(now), south: loc.lat < 0, lat: loc.lat, lon: loc.lon, at: now.getTime(), sunrise: sun.sunrise || null, sunset: sun.sunset || null };
}

/**
 * Run a live scene filling an element, or in a canvas of your own (size it with CSS; the scene fills it). Given an
 * element, it makes a fresh canvas inside it and takes it away again on destroy(). Given a canvas, use a new one for
 * each scene: a canvas keeps the kind of drawing it was first given (the koi pond, the ferrofluid clock and the ocean of light draw with WebGL, the others
 * in 2D). Returns null for a painted scene or one that cannot run here (the koi pond, the ferrofluid clock, falling sand and the ocean of light need WebGL): show its
 * poster instead.
 * @param {HTMLElement} target an element to fill (give it a size and position: relative, absolute or fixed), or a canvas
 * @param {string} id a scene id from SCENES
 * @param {object} look any of time (dawn, day, dusk, night), u (0 to 1 through that hour), wx (a weather), season, moon,
 *   south, lat, lon, at; anything left out comes from skyAt() and clear weather
 * @param {{interactive?: boolean, onCue?: (name: string, x: number) => void, clockRect?: () => DOMRect|null}} options
 *   interactive: whether the scene answers the pointer (mount only one interactive scene at a time); onCue: the scene asks
 *   for a sound (pass it to Ambience#cue); clockRect: where the page shows a clock, for the scenes that draw the time in
 *   sand or fluid
 */
export async function mountScene(target, id, look = {}, { interactive = true, onCue, clockRect } = {}) {
  const theme = THEMES.find(t => t.id === id);
  if (!theme) throw new Error(`No scene called "${id}"`);
  if (theme.kind !== 'live') return null;
  const Engine = await theme.engine();
  if (Engine.supported && !Engine.supported()) return null;
  const own = !(target instanceof HTMLCanvasElement), canvas = own ? document.createElement('canvas') : target;
  if (own) { canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; target.append(canvas); }
  let sky = { ...skyAt(), wx: 'clear', ...look };
  const paint = () => {
    const r = canvas.getBoundingClientRect(), SW = 900 * Math.max(0.3, (r.width || innerWidth) / Math.max(1, r.height || innerHeight));
    return theme.paint({ time: sky.time, wx: sky.wx, season: sky.season, moon: sky.moon, south: sky.south, lat: sky.lat, lon: sky.lon, at: sky.at, SW });
  };
  let painting = paint(), engine;
  try { engine = new Engine(canvas, { ...painting.place, interactive, clockRect: clockRect || null, baseTop: () => canvas.getBoundingClientRect().bottom }); }
  catch { if (own) canvas.remove(); return null; }
  engine.cue = (name, x) => onCue?.(name, x);
  engine.setLook({ ...painting.look, u: sky.u });
  return {
    id, theme, engine, canvas,
    /** the colour shown behind the scene while it starts */
    get background() { return painting.bg; },
    /** change the hour, light, weather, season or moon */
    set(next) { sky = { ...sky, ...next }; painting = paint(); engine.setLook({ ...painting.look, u: sky.u }); },
    start() { engine.start(); },
    stop() { engine.stop(); },
    /** one still frame (for reduced motion) */
    still() { engine.renderStill(); },
    /** call when the canvas changes size without the window resizing */
    resize() { engine.resize(); },
    /** a lightning flash */
    thunder() { engine.thunder?.(); },
    /** the time, for the scenes that write it themselves (the ferrofluid clock) */
    setTime(text) { engine.setTime?.(text); },
    destroy() { engine.destroy(); if (own) canvas.remove(); },
  };
}
