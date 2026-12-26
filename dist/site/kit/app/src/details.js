// The small card that opens under the city and temperature: sunrise and sunset, the moon tonight, the next few hours
// and the day's micro-season.

import { moonPath } from './lib.js';
import { interpretWeather } from './phase.js';
import { formatTemp } from './weather.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const svg = (body, cls = '') => '<svg class="ic ' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
const cloud = (dy = 0) => '<path d="M7.5 ' + (17.5 + dy) + 'h9a3.5 3.5 0 0 0 .4-6.98 5 5 0 0 0-9.6-1.1A3.6 3.6 0 0 0 7.5 ' + (17.5 + dy) + 'z"/>';
const ICONS = {
  clear: '<circle cx="12" cy="12" r="4"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => '<path transform="rotate(' + a + ' 12 12)" d="M12 3.2v2.2"/>').join(''),
  night: '<path d="M15.5 4.5a7.5 7.5 0 1 0 4 12.6A6.2 6.2 0 0 1 15.5 4.5z"/>',
  cloudy: cloud(),
  fog: '<path d="M4 9h16M6 13h12M4 17h16"/>',
  rain: cloud(-3) + '<path d="M9 17.5l-1 3M13 17.5l-1 3M17 17.5l-1 3"/>',
  snow: cloud(-3) + '<circle cx="8.5" cy="19" r=".6"/><circle cx="12.5" cy="20" r=".6"/><circle cx="16.5" cy="19" r=".6"/>',
  storm: cloud(-3) + '<path d="M12.5 15l-2 3.5h3l-2 3.5"/>',
};
const SUNRISE = '<path d="M4 18h16M7.5 18a4.5 4.5 0 0 1 9 0M12 6v4M9.5 8.5L12 6l2.5 2.5"/>';
const SUNSET = '<path d="M4 18h16M7.5 18a4.5 4.5 0 0 1 9 0M12 10V6M9.5 7.5L12 10l2.5-2.5"/>';

function hourLabel(date, clock) {
  const h = date.getHours();
  return clock === '24' ? String(h).padStart(2, '0') + ':00' : ((h + 11) % 12 + 1) + ' ' + (h < 12 ? 'am' : 'pm');
}
function timeLabel(date, clock) {
  const h = date.getHours(), m = String(date.getMinutes()).padStart(2, '0');
  return clock === '24' ? String(h).padStart(2, '0') + ':' + m : ((h + 11) % 12 + 1) + ':' + m + ' ' + (h < 12 ? 'am' : 'pm');
}
const minutesOf = d => d.getHours() * 60 + d.getMinutes();

/**
 * @param {{sun: object|null, moon: object, south: boolean, hours: Array, settings: object, offset: number|null, kou: object}} v
 *   sun from sunNear (null without a location), hours from weather.nextHours ([] in preview or offline),
 *   offset the location's UTC offset in seconds, when the weather service has told us
 */
export function detailsHTML(v) {
  const { clock, units } = v.settings;
  // a city in another time zone gets its own local times, said so
  const shift = v.offset != null ? (v.offset + new Date().getTimezoneOffset() * 60) * 1000 : 0;
  const at = d => (shift ? new Date(d.getTime() + shift) : d);
  const place = shift && v.settings.location ? v.settings.location.name.split(',')[0] : '';
  let sun = '';
  if (v.sun?.polar) sun = '<div class="d-row">' + svg(ICONS.clear) + '<span>' + (v.sun.polar === 'day' ? 'Midnight sun: the sun stays up today' : 'Polar night: the sun stays down today') + '</span></div>';
  else if (v.sun) sun = '<div class="d-row d-sun"><span>' + svg(SUNRISE) + 'Sunrise <b>' + timeLabel(at(v.sun.sunrise), clock) + '</b></span><span>' + svg(SUNSET) + 'Sunset <b>' + timeLabel(at(v.sun.sunset), clock) + '</b></span></div>';
  const moonIcon = '<svg class="ic moon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" class="dark"/>' + (v.moon.lit > 0.02 ? '<path class="lit" d="' + moonPath(12, 12, 7.5, v.moon, v.south) + '"/>' : '') + '</svg>';
  const moon = '<div class="d-row">' + moonIcon + '<span>' + esc(v.moon.name) + '</span><small>' + Math.round(v.moon.lit * 100) + '% lit</small></div>';
  let hours = '';
  if (v.hours.length) {
    const rise = v.sun && !v.sun.polar ? minutesOf(at(v.sun.sunrise)) : 360, set = v.sun && !v.sun.polar ? minutesOf(at(v.sun.sunset)) : 1080;
    hours = '<div class="d-hours">' + v.hours.map(h => {
      const d = at(new Date(h.t)), m = minutesOf(d), night = v.sun?.polar ? v.sun.polar === 'night' : m < rise || m > set;
      const w = interpretWeather(h.code, night), icon = w.wx === 'clear' && night ? 'night' : w.wx;
      return '<div class="h" title="' + esc(w.label) + '"><small>' + hourLabel(d, clock) + '</small>' + svg(ICONS[icon] || ICONS.cloudy) + '<b>' + formatTemp(h.temp, units) + '°</b>' + (h.pop >= 30 ? '<i>' + Math.round(h.pop) + '%</i>' : '<i></i>') + '</div>';
    }).join('') + '</div>';
  }
  const note = !v.sun ? '<p class="d-note">Set a location for sunrise, sunset and the next hours.</p>' : place ? '<p class="d-note">Times are local to ' + esc(place) + '.</p>' : '';
  const kou = v.kou ? '<div class="d-kou"><small>' + esc(v.kou.title) + '</small><span>' + esc(v.kou.english) + '</span><b lang="' + esc(v.kou.lang) + '">' + esc(v.kou.native) + '</b></div>' : '';
  return sun + moon + hours + kou + note;
}

/**
 * @param {HTMLElement} card the empty #details element
 * @param {HTMLElement} ui the page's controls, whose [data-details] elements open the card
 * @param {() => object} data what detailsHTML needs, read fresh each time the card opens or refreshes
 */
export function mountDetails(card, ui, data) {
  let anchor = null, openT = 0, closeT = 0;
  // under (or over) the line that opened it, lined up with its nearer edge
  const place = () => {
    const r = anchor.getBoundingClientRect(), below = r.top < innerHeight / 2, right = r.left + r.width / 2 > innerWidth / 2;
    Object.assign(card.style, { top: below ? r.bottom + 10 + 'px' : '', bottom: below ? '' : innerHeight - r.top + 10 + 'px', left: right ? '' : r.left + 'px', right: right ? innerWidth - r.right + 'px' : '' });
  };
  const show = el => {
    clearTimeout(closeT); anchor = el;
    card.innerHTML = detailsHTML(data());
    card.hidden = false; place();
    requestAnimationFrame(() => card.classList.add('open'));
  };
  const hide = () => { card.classList.remove('open'); card.hidden = true; anchor = null; };
  const inside = n => n && (card.contains(n) || n.closest?.('[data-details]'));

  ui.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-details]');
    if (!el) return;
    clearTimeout(closeT); clearTimeout(openT);
    if (!anchor) openT = setTimeout(() => show(el), 220);
  });
  const leave = e => { if (inside(e.relatedTarget)) return; clearTimeout(openT); closeT = setTimeout(hide, 180); };
  ui.addEventListener('mouseout', leave);
  card.addEventListener('mouseout', leave);
  card.addEventListener('mouseover', () => clearTimeout(closeT));
  ui.addEventListener('focusin', e => { const el = e.target.closest('[data-details]'); if (el) show(el); });
  ui.addEventListener('focusout', e => { if (!inside(e.relatedTarget)) hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && anchor) hide(); });

  return {
    /** Keep an open card's numbers current. */
    refresh() {
      if (!anchor) return;
      if (!anchor.isConnected || !anchor.offsetParent) { hide(); return; }
      card.innerHTML = detailsHTML(data()); place();
    },
  };
}
