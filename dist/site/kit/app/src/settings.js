// The settings card that opens from the gear: the scene, the place, units and clock, the seasons, what shows on the
// page, sound, and a preview of any time, weather and season.

import { searchPlaces } from './weather.js';
import { askToSendLocation } from './consent.js';
import { placeNear } from './nearby.js';
import { TEMPERATE, INDIAN, SEASON_LABEL } from './season.js';
import { SCENES, RANDOM } from './scenes.js';
import { themeOf } from './themes/index.js';
import { icon } from './icons.js';

const h3 = (ic, text) => '<h3>' + icon(ic) + text + '</h3>';
const sw = (key, ic, text, more = '') => '<label class="r sw">' + icon(ic) + '<span>' + text + more + '</span><input type="checkbox" role="switch" data-key="' + key + '"></label>';
const seg = (key, opts) => '<div class="seg" data-key="' + key + '">' + opts.map(([v, t]) => '<button type="button" data-v="' + v + '">' + t + '</button>').join('') + '</div>';
const sel = (key, ic, label, opts) => '<label class="r pick">' + icon(ic) + '<span>' + label + '</span><span class="select"><select data-pv="' + key + '" aria-label="Preview ' + label.toLowerCase() + '">' + opts + '</select>' + icon('chevron-down') + '</span></label>';
const opt = list => list.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('');

const PANEL = `
  <aside class="panel" id="panel" hidden aria-labelledby="panel-title">
    <header><h2 id="panel-title">Settings</h2><button class="close" type="button" aria-label="Close settings">${icon('x')}</button></header>
    <section>
      ${h3('image', 'Scene')}
      <div class="group">
        <button type="button" class="r scene-now" data-browse><span class="thumb"><img alt="" width="96" height="60"></span><span><b></b><small></small></span>${icon('chevron-right', 'ic go')}</button>
        <label class="r sw">${icon('shuffle')}<span>Surprise me<small>A different scene in every new tab</small></span><input type="checkbox" role="switch" data-surprise></label>
      </div>
    </section>
    <section data-section="location">
      ${h3('map-pin', 'Location')}
      <div class="group">
        <div class="r loc">${icon('map-pin', 'ic where')}<span class="loc-now"><b></b><small></small></span><button type="button" class="mini" data-clear-loc aria-label="Clear location" title="Clear location">${icon('x')}</button></div>
        <div class="r find">${icon('search')}<input class="search-city" type="search" placeholder="Search for a city" autocomplete="off" spellcheck="false" aria-label="Search for a city"><button type="button" class="btn" data-geo>${icon('locate-fixed')}<span>Use my location</span></button></div>
        <ul class="results" role="listbox"></ul>
      </div>
    </section>
    <section>
      ${h3('ruler', 'Units')}
      <div class="group">
        <div class="r">${icon('thermometer')}<span>Temperature</span>${seg('units', [['C', '°C'], ['F', '°F']])}</div>
        <div class="r">${icon('clock')}<span>Clock</span>${seg('clock', [['12', '12h'], ['24', '24h']])}</div>
      </div>
    </section>
    <section>
      ${h3('leaf', 'Seasons')}
      <div class="group"><div class="r wide">${seg('seasons', [['auto', 'By location'], ['temperate', 'Temperate'], ['indian', 'Indian']])}</div></div>
      <p class="hint">Temperate follows the trees through plum and cherry blossom to autumn leaves; Indian follows spring, the summer heat, the monsoon, the clear post-monsoon and the cool winter. By location picks Indian across South Asia.</p>
    </section>
    <section>
      ${h3('battery', 'Motion and battery')}
      <div class="group">
        <div class="r">${icon('wind')}<span>Motion</span>${seg('move', [['full', 'Full'], ['gentle', 'Gentle'], ['still', 'Still']])}</div>
        ${navigator.getBattery ? sw('batterySaver', 'battery', 'Save battery', '<small>Gentle by itself while unplugged</small>') : ''}
      </div>
      <p class="hint" data-move-hint></p>
    </section>
    <section>
      ${h3('layout-grid', 'On the page')}
      <div class="group">
        ${sw('showSearch', 'search', 'Search box')}
        ${sw('showShortcuts', 'layout-grid', 'Shortcuts')}
        ${sw('sound', 'volume-2', 'Ambient sound', "<small>The scene's own: rain, wind, water, birds, waves</small>")}
        <label class="r volume">${icon('volume-x', 'ic quiet')}<input type="range" min="0" max="1" step="0.05" data-key="volume" aria-label="Volume">${icon('volume-2', 'ic loud')}</label>
      </div>
    </section>
    <section>
      ${h3('eye', 'Preview')}
      <div class="group">
        ${sel('time', 'sun-moon', 'Time of day', opt([['', 'Live'], ['dawn', 'Dawn'], ['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night']]))}
        ${sel('wx', 'cloud-sun-rain', 'Weather', opt([['', 'Live'], ['clear', 'Clear'], ['cloudy', 'Cloudy'], ['fog', 'Fog'], ['haze', 'Haze'], ['dust', 'Dust storm'], ['rain', 'Rain'], ['snow', 'Snow'], ['storm', 'Storm']]))}
        ${sel('season', 'leaf', 'Season', '<option value="">Live</option>' + [['Temperate', TEMPERATE], ['Indian', INDIAN]].map(([g, list]) => '<optgroup label="' + g + '">' + list.map(k => '<option value="' + k + '">' + SEASON_LABEL[k] + '</option>').join('') + '</optgroup>').join(''))}
      </div>
      <p class="hint">Look at any time, weather and season. A new tab goes back to live.</p>
    </section>
    <footer>Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>, places by <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a>, icons by <a href="https://lucide.dev/" target="_blank" rel="noopener noreferrer">Lucide</a>. Your location stays on this device.</footer>
  </aside>`;

/**
 * @param {HTMLElement} root
 * @param {{get: () => object, set: (patch) => void, shown: () => string, openScenes: () => void, preview: () => object, setPreview: (p) => void, refetch: () => void}} api
 */
export function mountSettings(root, api) {
  root.innerHTML = PANEL;
  const panel = root.querySelector('.panel'), search = panel.querySelector('.search-city'), results = panel.querySelector('.results');
  const gear = () => document.querySelector('.gear');

  const refresh = () => {
    const s = api.get(), pv = api.preview(), scene = themeOf(api.shown?.() || s.theme);
    panel.querySelectorAll('.seg[data-key]').forEach(seg => seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(String(s[seg.dataset.key]) === b.dataset.v))));
    panel.querySelectorAll('input[type=checkbox][data-key]').forEach(c => { c.checked = !!s[c.dataset.key]; });
    panel.querySelector('[data-surprise]').checked = s.theme === RANDOM;
    const now = panel.querySelector('.scene-now');
    now.querySelector('img').src = scene.thumb; now.querySelector('b').textContent = scene.name; now.querySelector('small').textContent = scene.line;
    now.setAttribute('aria-label', 'Scene: ' + scene.name + '. Browse scenes');
    const loc = panel.querySelector('.loc');
    loc.querySelector('b').textContent = s.location ? s.location.name.split(' (')[0] : 'Not set';
    loc.querySelector('small').textContent = !s.location ? 'The light follows your time zone, with no weather.' : s.location.live ? 'Your location, found by this device' : 'Chosen place';
    loc.querySelector('.where').outerHTML = icon(s.location?.live ? 'navigation' : 'map-pin', 'ic where');
    loc.classList.toggle('unset', !s.location);
    panel.querySelector('[data-clear-loc]').hidden = !s.location;
    panel.querySelectorAll('select[data-pv]').forEach(sel => { sel.value = pv[sel.dataset.pv] || ''; sel.closest('.r').classList.toggle('on', !!pv[sel.dataset.pv]); });
    panel.querySelector('[data-move-hint]').textContent = s.lessMotion ? 'Still, because your system asks for less motion.'
      : s.saving ? 'Still, to spare this computer. Choose Full or Gentle to see it move.'
      : s.move === 'still' ? 'A still picture of the hour, the weather and the season. Uses almost nothing.'
      : s.move === 'gentle' ? 'Just as sharp. The scene comes to rest when you leave it alone, and moves again at a touch.'
      : s.batterySaver && s.onBattery ? 'Gentle for now, because you are on battery.'
      : 'Everything moves as smoothly as it can.';
    const vol = panel.querySelector('input[data-key=volume]'); vol.value = s.volume; vol.style.setProperty('--v', s.volume); vol.closest('.volume').hidden = !s.sound;
  };
  const open = section => {
    refresh(); panel.hidden = false; gear()?.setAttribute('aria-expanded', 'true');
    if (section === 'location') { panel.querySelector('[data-section=location]').scrollIntoView({ block: 'nearest' }); search.focus(); }
    else panel.querySelector('.close').focus();
  };
  const close = () => { panel.hidden = true; gear()?.setAttribute('aria-expanded', 'false'); results.innerHTML = ''; };

  panel.querySelector('.close').addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });
  document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && !e.target.closest('.gear, .place')) close(); });

  panel.querySelectorAll('.seg[data-key]').forEach(seg => seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    api.set({ [seg.dataset.key]: b.dataset.v }); refresh();
  }));
  panel.querySelectorAll('input[type=checkbox][data-key]').forEach(c => c.addEventListener('change', () => { api.set({ [c.dataset.key]: c.checked }); refresh(); }));
  panel.querySelector('[data-surprise]').addEventListener('change', e => { api.set({ theme: e.target.checked ? RANDOM : api.shown() }); refresh(); });
  panel.querySelector('[data-browse]').addEventListener('click', () => { close(); api.openScenes(); });
  panel.querySelector('input[data-key=volume]').addEventListener('input', e => { e.target.style.setProperty('--v', e.target.value); api.set({ volume: +e.target.value }); });
  panel.querySelectorAll('select[data-pv]').forEach(sel => sel.addEventListener('change', () => api.setPreview({ ...api.preview(), [sel.dataset.pv]: sel.value || null })));

  panel.querySelector('[data-geo]').addEventListener('click', e => {
    const btn = e.currentTarget, say = t => { btn.lastChild.textContent = t; };
    if (!navigator.geolocation) { say('Not available here'); return; }
    say('Finding you…');
    askToSendLocation().then(api.refetch);
    navigator.geolocation.getCurrentPosition(async pos => {
      const { latitude: lat, longitude: lon } = pos.coords;
      const name = await placeNear(lat, lon).catch(() => null);   // named on the device, from a list of towns and cities
      api.set({ location: { name: name || 'Current location (' + lat.toFixed(2) + ', ' + lon.toFixed(2) + ')', lat, lon, live: true } });
      say('Use my location'); refresh();
    }, () => { say('Blocked: search instead'); }, { timeout: 12000, maximumAge: 3600000 });
  });
  panel.querySelector('[data-clear-loc]').addEventListener('click', () => { api.set({ location: null }); refresh(); });

  let timer = 0, seq = 0;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const mine = ++seq;
      let found = [];
      try { found = await searchPlaces(search.value); } catch { /* offline */ }
      if (mine !== seq) return;
      results.innerHTML = '';
      found.forEach(p => {
        const li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.setAttribute('role', 'option');
        b.innerHTML = '<span></span><small></small>';
        b.firstChild.textContent = p.name; b.lastChild.textContent = p.detail;
        b.addEventListener('click', () => { askToSendLocation().then(api.refetch); api.set({ location: { name: p.name + (p.detail ? ', ' + p.detail.split(', ').pop() : ''), lat: p.lat, lon: p.lon } }); search.value = ''; results.innerHTML = ''; refresh(); });
        li.appendChild(b); results.appendChild(li);
      });
    }, 280);
  });

  return { open, close, refresh, toggle: section => (panel.hidden ? open(section) : close()) };
}
