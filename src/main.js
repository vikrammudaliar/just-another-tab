// Boot: read settings, work out the light and the weather, paint, then keep everything in step while the tab is open.

import { loadSettings, load, save, onExternalChange } from './store.js';
import { sunNear, guessLocation } from './sun.js';
import { phaseAt, interpretWeather, PHASES, WEATHERS } from './phase.js';
import { kouFor } from './kou.js';
import { SEASONS, SEASON_LABEL, seasonFor, seasonalDate, moonPhase, calendarFor } from './season.js';
import { starFor } from './stars.js';
import { lightAt, lightFrom, PREVIEW_U } from './light.js';
import { currentWeather, formatTemp, nextHours } from './weather.js';
import { buildScene, geometry, placeLight, lightWash, paintFor, tuneLive, restScene } from './scene.js';
import { Doze, paced, MINUTE } from './doze.js';
import { Power, motionChoice, choiceToSettings } from './power.js';
import { Weather } from './animate.js';
import { mountUI, formatClock } from './ui.js';
import { mountSettings } from './settings.js';
import { sceneName, RANDOM, shuffleScene } from './scenes.js';
import { THEMES, themeOf, toneFor } from './themes/index.js';
import { paperTile } from './paper.js';
import { Ambience } from './sound.js';
import { mountDetails } from './details.js';
import { placeNear } from './nearby.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const pick = (v, list) => (list.includes(v) ? v : null);

let settings, reading = null, current = null, building = null, buildingKey = null, panel, details, ui, last = null;
let drawn = null;   // the scene Surprise me picked for this tab
let preview = { time: pick(params.get('time'), PHASES), wx: pick(params.get('wx'), WEATHERS), season: pick(params.get('season'), SEASONS) };
const forcedU = params.has('u') ? Math.max(0, Math.min(1, +params.get('u'))) : null;   // screenshots: where the sun is
const forcedTheme = pick(params.get('theme'), THEMES.map(t => t.id));
const ambience = new Ambience(() => last && ui && renderText(last));
const weather = new Weather($('#weather'), { onFlash: () => { ambience.thunder(); current?.view.live?.thunder(); }, cue: (name, pan) => ambience.cue(name, pan) });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function state(now = clockNow()) {
  const loc = settings.location || guessLocation(now);
  const sun = sunNear(now, loc.lat, loc.lon);
  const time = preview.time || phaseAt(now, sun);
  const w = reading ? interpretWeather(reading.code, time === 'night', reading) : null;
  const wx = preview.wx || w?.wx || 'clear';
  const sd = seasonalDate(now, loc.lat), calendar = settings.seasons === 'indian' || settings.seasons === 'temperate' ? settings.seasons : calendarFor(loc, Intl.DateTimeFormat().resolvedOptions().timeZone);
  const u = forcedU ?? PREVIEW_U[time];
  const light = preview.time ? { u, ...lightFrom(time, u, time === 'day' || time === 'night' ? 600 : 90) } : lightAt(now, time, loc.lat, loc.lon);
  const theme = themeOf(forcedTheme || (settings.theme === RANDOM ? drawn : settings.theme));
  const season = preview.season || seasonFor(calendar === 'indian' ? now : sd, calendar);
  return {
    theme: theme.id, sounds: theme.soundsFor?.({ season, time, wx }) || theme.sounds || {}, time, wx, heavy: !!w?.heavy && !preview.wx, lat: loc.lat, lon: loc.lon, at: now.getTime(),
    season, calendar, moon: moonPhase(now), south: loc.lat < 0, light, sun: settings.location ? sun : null,
    kou: calendar === 'indian' ? starFor(now) : (k => ({ title: 'Micro-season', native: k.kanji, lang: 'ja', english: k.english }))(kouFor(sd)),
    weather: reading && !preview.wx ? { label: w.label, temp: formatTemp(reading.temp, settings.units) } : preview.wx ? { label: { clear: time === 'night' ? 'Clear night' : 'Clear', cloudy: 'Cloudy', fog: 'Fog', haze: 'Haze', dust: 'Dust storm', rain: 'Light rain', snow: 'Light snow', storm: 'Thunderstorm' }[preview.wx], temp: sampleTemp ?? null } : null,
  };
}

const still = params.has('still');   // screenshots: no motion, no fades
if (still) document.documentElement.classList.add('still');
const urlPreview = !!(params.get('time') || params.get('wx') || params.get('season'));
const sampleTemp = params.get('temp');
const fixedNow = params.get('at') && !isNaN(new Date(params.get('at'))) ? new Date(params.get('at')) : null;   // screenshots: a fixed clock
const forcedClear = params.has('clear');   // screenshots: only the painting
const samplePlace = params.get('place');   // screenshots: a city name beside the sample temperature
const clockNow = () => fixedNow || new Date();
const power = new Power();
const saving = () => power.slow && !settings.fullMotion;   // a slow computer keeps still, unless Motion was turned on by hand since
const gentle = () => motionOn() && (settings.pace === 'gentle' || !!(settings.batterySaver && power.unplugged));
const motionOn = () => settings.motion && !reducedMotion.matches && !still && !saving();

const PREVIEW_WORDS = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night', clear: 'Clear', cloudy: 'Cloudy', fog: 'Fog', haze: 'Haze', dust: 'Dust', rain: 'Rain', snow: 'Snow', storm: 'Storm' };
const isPreview = () => !!(preview.time || preview.wx || preview.season) && !(urlPreview && preview.time === params.get('time') && preview.wx === params.get('wx') && preview.season === params.get('season'));

function renderText(st, now = clockNow()) {
  const place = settings.location ? { name: settings.location.name.split(' (')[0].split(',')[0], temp: st.weather && reading && !preview.wx ? st.weather.temp : null, live: !!settings.location.live }
    : samplePlace ? { name: samplePlace, temp: sampleTemp } : null;
  const status = isPreview() ? { kind: 'preview', text: 'Preview · ' + [preview.time, preview.wx].filter(Boolean).map(k => PREVIEW_WORDS[k]).concat(preview.season ? [SEASON_LABEL[preview.season]] : []).join(', ') }
    : st.weather ? { kind: 'live', text: 'Live weather · ' + st.weather.label }
    : settings.location ? { kind: 'live', text: 'Live light · weather unavailable' }
    : { kind: 'guess', text: 'Light from your time zone' };
  const shown = forcedClear ? { ...settings, clearView: true } : settings, live = current?.view.live;
  ui.update({ now, settings: shown, tone: toneFor(st.theme, st.time), sceneName: sceneName(st.theme), shuffled: settings.theme === RANDOM && !forcedTheme, place, status, soundState: ambience.state, ownClock: !!live?.ownsClock || !!resting?.ownsClock, floorTone: current?.painting.floorTone, clock: themeOf(st.theme).clock });
  if (live?.ownsClock) { live.setTime(formatClock(now, settings.clock).main); live.setClockVisible(!shown.clearView); }
}

// the box the page's clock digits fill, from baseline to cap height: a scene that writes the time itself draws it there
function clockRect() {
  const el = $('.time'), text = el?.firstChild;
  if (!text || text.nodeType !== 3) return null;
  const range = document.createRange(); range.selectNodeContents(text);
  const r = range.getBoundingClientRect(), cap = parseFloat(getComputedStyle(el).fontSize) * 0.72, mid = r.top + r.height * 0.49;
  return { left: r.left, right: r.right, width: r.width, top: mid - cap / 2, bottom: mid + cap / 2, height: cap };
}

/* ---------- gentle motion: a scene left alone comes to rest (src/doze.js) ---------- */

const doze = new Doze({
  halt() {
    const e = current?.view.live;
    if (e) { (e.pause || e.halt || e.stop).call(e); e.running = false; }
    weather.stop(); document.body.classList.add('dozing');
  },
  go() {
    document.body.classList.remove('dozing');
    if (!motionOn()) return;
    current?.view.live?.start();
    if (!document.hidden) weather.start();
  },
  busy() {   // something passing by; some scenes keep it in a helper
    const e = current?.view.live, r = e?.rare;
    return !!((r && 'now' in r ? r.now : r) || e?.life?.rare || e?.astir);
  },
});
weather.speed = () => doze.speed;
for (const kind of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'focus']) addEventListener(kind, () => doze.stir(), { passive: true });

/* ---------- a live scene in a hidden tab: after a while it lets go of its engine and graphics, and comes back when you do ---------- */

const REST_AFTER = 30000, CROWD = 6;   // rest after this long out of sight, or once this many newer scenes have started
let asleep = false, resting = null, restTimer = 0, newer = 0, rebuiltAt = -1e9;
const crowd = globalThis.BroadcastChannel ? new BroadcastChannel('just-another-tab') : null;
crowd?.addEventListener('message', () => { if (document.hidden && ++newer >= CROWD) rest(); });

function rest() {
  clearTimeout(restTimer);
  if (!document.hidden || asleep) return;
  if (building && buildingKey) { restTimer = setTimeout(rest, 2000); return; }   // still being put together
  if (!current?.view.live) return;
  keepSize();
  resting = { ownsClock: !!current.view.live.ownsClock };
  asleep = true;
  restScene(current.view);
  current = null;
}

// remembers the smaller picture a scene settled for, for the next tab
function keepSize() {
  const v = current?.view;
  if (v?.live?.budget < v?.full) power.keep(current.theme, v.live.budget);
}

// the browser took a scene's graphics away: when nobody is looking, rest; otherwise, unless it gives them back, start again
function lost(view, canvas) {
  if (current?.view !== view) return;
  if (document.hidden) { rest(); return; }
  let back = false; canvas.addEventListener('webglcontextrestored', () => { back = true; }, { once: true });
  setTimeout(() => {
    if (back || current?.view !== view || performance.now() - rebuiltAt < 10000) return;
    if (document.hidden) { rest(); return; }
    rebuiltAt = performance.now(); resting = { ownsClock: !!view.live?.ownsClock }; restScene(view); current = null; update();
  }, 1200);
}

function onVisibility() {
  clearTimeout(restTimer); newer = 0;
  if (document.hidden) { power.unwatch(); keepSize(); restTimer = setTimeout(rest, REST_AFTER); return; }
  asleep = false; doze.stir();
  if (motionOn()) power.watch(update);
  update();
}

function shine(st) {
  if (!current) return;
  placeLight(current.view, st.light.u);
  current.view.live?.setLook({ u: st.light.u });
  const w = lightWash(current.painting, st.time, st.light), el = $('#light');
  el.style.opacity = w.opacity.toFixed(3);
  if (w.background) { el.style.background = w.background; el.style.mixBlendMode = w.blend; }
}

async function paint(st, { instant = false } = {}) {
  if (asleep) return;
  const key = [st.theme, st.time, st.wx, st.season, st.time === 'night' ? st.moon.bucket : '', st.south, innerWidth, innerHeight].join('|');
  const wkey = [key, st.heavy, motionOn()].join('|');
  if (current?.key === key) {
    if (current.wkey !== wkey) {
      weather.set(current.painting, st, current.geom, motionOn(), current.view.el); current.wkey = wkey;
      if (current.view.live) tuneLive(current.view, { ...current.painting.look, u: st.light.u }, motionOn());
    }
    shine(st);
    return;
  }
  // a live scene takes new light, weather or a new window size in place: no rebuild, no fade
  if (current?.view.live && current.theme === st.theme) {
    const geom = geometry(innerWidth, innerHeight), painting = paintFor(st, geom);
    Object.assign(current, { key, wkey, painting, geom });
    const canvas = current.view.el.querySelector('canvas.live'); if (canvas) { canvas.style.width = geom.vw + 'px'; canvas.style.height = geom.vh + 'px'; }   // it was given the old window's size
    current.view.live.resize();
    tuneLive(current.view, { ...painting.look, u: st.light.u }, motionOn());
    dress(painting, st);
    weather.set(painting, st, geom, motionOn(), current.view.el);
    shine(st);
    document.body.dataset.painted = key;
    return;
  }
  if (building && buildingKey === key) return;   // it is on its way
  // a tab opened out of sight (a restored window, say) waits to be looked at before it starts a live scene
  if (document.hidden && themeOf(st.theme).kind === 'live') {
    asleep = true; dress(paintFor(st, geometry(innerWidth, innerHeight)), st); document.body.classList.add('ready');
    return;
  }
  const token = Symbol(); building = token; buildingKey = key;
  const stage = $('#stage'), old = [...stage.children], waking = !!resting;
  await buildScene(st, stage, {
    u: st.light.u,
    motion: motionOn(),
    hooks: { size: power.size(st.theme), gentle: gentle(), lost, clockRect, baseTop: () => $('.bottom')?.getBoundingClientRect().top ?? null, cue: (name, pan, level) => ambience.cue(name, pan, level) },
    onReady: (painting, geom, el, view = { el, painting, geom }) => {
      if (building !== token) { el._live?.destroy(); el.remove(); return; }
      buildingKey = null; resting = null;
      dress(painting, st);
      el.style.transitionDuration = instant ? '0s' : waking ? '0.6s' : old.length ? '2.4s' : '0.9s';
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('shown')));
      setTimeout(() => old.forEach(o => { o._live?.destroy(); o.remove(); }), instant ? 0 : waking ? 900 : 2600);
      current = { key, wkey, painting, geom, view, theme: st.theme };
      if (view.live) { paced(view.live, doze); crowd?.postMessage('live'); }
      doze.stir();
      weather.set(painting, st, geom, motionOn(), el);
      shine(st);
      renderText(st);   // a scene that writes the time itself takes over the clock now
    },
  });
  if (building === token) { document.body.classList.add('ready'); document.body.dataset.painted = key; }
}

// the page around the painting: its ground colour, the fade along the bottom, the paper grain, the vignette
function dress(painting, st) {
  document.documentElement.classList.toggle('dark', painting.room ? painting.room === 'dark' : st.time === 'night');
  document.body.style.backgroundColor = painting.bg;
  $('#floor').style.setProperty('--floor', painting.floor === false ? 'transparent' : floorColour(painting.bg, toneFor(st.theme, st.time), st.time));
  $('#paper').style.opacity = painting.paper.alpha;
  $('#vignette').style.setProperty('--vig', painting.paper.vignette);
}

// a soft fade along the bottom so the shortcuts and labels read on any scene
function floorColour(bg, tone, time) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16));
  return tone === 'dark' ? `rgba(${r},${g},${b},.72)` : time === 'night' ? `rgba(${r},${g},${b},.6)` : 'rgba(10,20,32,.24)';
}

async function refreshWeather(force = false) {
  if (!settings.location) { reading = null; return; }
  reading = await currentWeather(settings.location, { force });
}

function update({ instant = false } = {}) {
  const st = last = state();
  document.body.classList.toggle('motion', motionOn());
  document.body.classList.toggle('gentle', gentle());
  if (current?.view.live) current.view.live.gentle = gentle();
  doze.set(gentle()); doze.stir(MINUTE);
  renderText(st);
  details?.refresh();
  ambience.update(st);
  return paint(st, { instant });
}

// Surprise me: a scene for this tab, not the one the last tab drew
function draw(avoid) {
  drawn = shuffleScene(avoid);
  save('drawn', drawn);
}

async function boot() {
  [settings] = await Promise.all([loadSettings(), power.read()]);
  if (settings.theme === RANDOM) draw(await load('drawn'));
  const geom = geometry(innerWidth, innerHeight);
  document.documentElement.style.setProperty('--s', geom.s);
  paperTile().then(url => { $('#paper').style.backgroundImage = 'url(' + url + ')'; });
  const set = async patch => {
    const locChanged = 'location' in patch;
    if (patch.theme === RANDOM) draw(last?.theme);   // Surprise me, again: another scene now
    if ('move' in patch) patch = choiceToSettings(patch, power.slow);
    settings = { ...settings, ...patch };
    if ('sound' in patch || 'volume' in patch) ambience.set(settings.sound, settings.volume);
    update();
    await save('settings', settings);
    if (locChanged) { await refreshWeather(true); update(); }
  };
  ui = mountUI($('#app'), {
    get: () => settings,
    set,
    shown: () => last?.theme,
    openSettings: section => panel.toggle(section),
    toggleSound: () => set({ sound: !settings.sound }),
    endPreview: () => { preview = { time: null, wx: null, season: null }; panel.refresh(); update(); },
  });
  panel = mountSettings($('#settings-root'), {
    get: () => ({ ...settings, move: motionChoice(settings, saving()), saving: settings.motion && saving(), lessMotion: reducedMotion.matches, onBattery: !!power.unplugged }),
    set,
    shown: () => last?.theme,
    openScenes: () => ui.scenes.open(),
    preview: () => preview,
    setPreview: p => { preview = p; update(); },
    refetch: async () => { await refreshWeather(true); update(); },
  });
  // a location found before places were named on the device: name it now, once
  if (settings.location?.name?.startsWith('Current location (')) placeNear(settings.location.lat, settings.location.lon).then(name => name && set({ location: { ...settings.location, name, live: true } })).catch(() => {});
  // weather from cache first (fast), the network afterwards
  if (settings.location) reading = await currentWeather(settings.location).catch(() => null);
  await update({ instant: still });
  ambience.set(settings.sound, settings.volume);
  details = mountDetails($('#details'), $('#app'), () => ({ sun: last.sun, moon: last.moon, south: last.south, kou: last.kou, settings, offset: reading?.utcOffset ?? null, hours: preview.wx || preview.time ? [] : nextHours(reading, clockNow().getTime()) }));
  onExternalChange(async (key, value) => {
    if (key === 'settings' && value) {
      const moved = JSON.stringify(value.location) !== JSON.stringify(settings.location);
      settings = { ...settings, ...value };
      if (settings.theme === RANDOM && !drawn) drawn = last?.theme;   // another tab chose Surprise me: keep this one's scene
      ambience.set(settings.sound, settings.volume);
      if (moved) await refreshWeather();
      update(); panel.refresh();
    }
    if (key === 'weather' && value && settings.location && Math.abs(value.lat - settings.location.lat) < 0.01 && Math.abs(value.lon - settings.location.lon) < 0.01) { reading = value; update(); }
  });

  // keep time: the clock every minute, the light when it turns, the weather every half hour
  const tick = async () => {
    if (settings.location && (!reading || Date.now() - reading.fetchedAt > 30 * 60000)) await refreshWeather();
    update();
  };
  const alignToMinute = () => setTimeout(() => { tick(); alignToMinute(); }, 60000 - (Date.now() % 60000) + 50);
  alignToMinute();
  power.followBattery(() => { update(); panel.refresh(); });
  document.addEventListener('visibilitychange', () => { onVisibility(); if (!document.hidden) tick(); });
  addEventListener('pagehide', keepSize);
  if (document.hidden) restTimer = setTimeout(rest, REST_AFTER); else if (motionOn()) power.watch(update);
  reducedMotion.addEventListener?.('change', () => update());
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => update({ instant: true }), 350); });
  document.fonts?.ready.then(() => current?.view.live?.resize());   // the page's clock may move once its font arrives
  window.__tabReady = true;
}

boot();
