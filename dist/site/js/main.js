// justanothertab.com. The page is one day long. It opens as a plain grey new tab in a browser window, the camera
// pushes in until the tab is the visitor's own sky, and from there it runs through a day: the scenes in the morning,
// the clock in the afternoon, a whole day scrolled at once, the stars at night, rain, the real new tab in the small
// hours, the privacy lines in the quiet hours, and dawn again at the end. Every scene is the extension's own code
// (kit/scenes.js); only one runs at a time. The camera moves with the scroll (motion.js, with GSAP), and pictures
// change with a turn or a twist (fx.js, with three.js).

import { SCENES, HOURS, SEASONS, SEASON_NAMES, skyAt, mountScene, Ambience } from '../kit/scenes.js';
import { detectBrowser, installFor } from './config.js';
import { fx, loadFx, capture, play, picture } from './fx.js';
import { startMotion } from './motion.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outCubic = p => 1 - Math.pow(1 - p, 3);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const body = document.body, root = document.documentElement;
const byId = Object.fromEntries(SCENES.map(s => [s.id, s]));

// ---------- the sky, now ----------
const sky = { ...skyAt(), wx: 'clear' };
const HERO = { dawn: 'lowpoly', day: 'koi', dusk: 'silhouette', night: 'sky' };
// where the sun or moon is in each hero poster (%), for the reveal; other scenes open from the middle of the sky
const SUN = { 'lowpoly-dawn': [79, 33], 'silhouette-dusk': [78, 47], 'sky-night': [36, 38] };
// Wandering by day, the scene follows the place: a village in India, a koi pond in East Asia, the savanna in Africa,
// sunlight on plaster around the Mediterranean and the Gulf, whales of light in Europe, a city of dots in the Americas'
// big cities, a forest in the far north. By night it is always the real stars over the place.
const REGIONS = [
  ['rangoli', /^(IN|NP|LK|BD|BT)$/],
  ['koi', /^(JP|KR|KP|CN|TW|HK|MO|VN|TH|LA|KH|MM|MY|SG|ID|PH|BN|TL)$/],
  ['silhouette', /^(KE|TZ|UG|ZA|NA|BW|ZW|ZM|MZ|ET|SO|RW|BI|MW|AO|SN|ML|NE|TD|SD|SS|CF|CM|NG|GH|CI|BF|GN|SL|LR|TG|BJ|GA|CG|CD|MG|ER|DJ|MR|GM|GW|LS|SZ|AU)$/],
  ['shadow', /^(SA|AE|QA|OM|KW|BH|YE|JO|IQ|IR|AF|EG|LY|TN|DZ|MA|EH|SY|LB|IL|PS|TR|CY|GR|ES|PT|IT|MT)$/],
  ['lowpoly', /^(IS|NO|SE|FI|SJ|GL|FO|AX|CA|NZ|CL|RU|EE|LV|LT|MN|KZ)$/],
  ['clay', /^(GB|IE|FR|DE|NL|BE|LU|CH|AT|DK|PL|CZ|SK|HU|SI|HR|RS|BA|ME|MK|AL|RO|BG|UA|BY|MD|LI|MC|SM|AD|VA|GE|AM|AZ)$/],
  ['dotcity', /^(US|MX|BR|AR|CO|PE|VE|EC|BO|PY|UY|CU|DO|PR|GT|HN|SV|NI|CR|PA|JM|HT|TT|BS)$/],
];
const sceneFor = (h, where) => {
  if (h === 'night' || !where) return HERO[h];
  const r = REGIONS.find(([, re]) => re.test(where.cc));
  return !r ? HERO[h] : r[0] === 'dotcity' && where.k < 500 ? HERO[h] : r[0];
};
let here = sky, place = null;                          // the sky the hero shows: the visitor's, or a city they wandered to
let hour = sky.time;                                   // the hour the hero shows (the one there, or one they chose)
const uFor = h => (h === here.time ? here.u : h === 'day' ? 0.4 : 0.5);
const poster = (id, h) => `img/posters/${id}-${h}.jpg`;

// the time as the visitor's clock shows it, without am/pm (the clock faces hold only digits and the colon)
const h12 = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12;
const hm = (H, M) => (h12 ? `${H % 12 || 12}:${String(M).padStart(2, '0')}` : `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`);
const clockText = (d = new Date()) => hm(d.getHours(), d.getMinutes());
const faceOf = id => {
  const c = byId[id]?.clock || {};
  return { family: c.font ? `'${c.font}', var(--clock)` : 'var(--clock)', weight: c.weight || 300, track: c.track || '-.02em' };
};
const dress = (el, id) => { const f = faceOf(id); el.style.fontFamily = f.family; el.style.fontWeight = f.weight; el.style.letterSpacing = f.track; };

// what a click does in each live scene, for the cursor
const WRITES = ['sand', 'ferroclock', 'tinycity'];   // these three write the time themselves
const VERB = { koi: 'Feed the koi', paper: 'Make a swell', sand: 'Pour sand', ferroclock: 'Hold to pull the fluid', clockwork: 'Wind the spring', plush: 'Greet an animal', dotcity: 'Hop, or a firework', tinycity: 'Pour some paint', silhouette: 'Call an animal', shadow: 'Send a gust', glass: 'Click a fruit', clay: 'Call a whale', lowpoly: 'Say hello', rangoli: 'Wake the village', cozy: 'Light the lamp', sky: 'Name a star' };

// ---------- film grain, made here rather than downloaded ----------
(() => {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 180;
    const g = c.getContext('2d'), img = g.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    root.style.setProperty('--noise', `url(${c.toDataURL()})`);
  } catch {}
})();

// ---------- headings that rise word by word ----------
if (sky.time !== 'night') $('#sky-title').textContent = 'The real sky over you, tonight.';
function splitWords(el) {
  let i = 0;
  const walk = node => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const part of child.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(' '); continue; }
          const w = document.createElement('span'), inner = document.createElement('span');
          w.className = 'sw'; inner.textContent = part; inner.style.setProperty('--i', i++); w.append(inner); frag.append(w);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === 1) walk(child);
    }
  };
  walk(el);
  el.classList.add('split');
}
if (!reduced && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -12% 0px' });
  for (const el of $$('[data-split]')) { splitWords(el); io.observe(el); }
}
// the hero's title, letter by letter (each word kept whole)
const giant = $('#giant');
(() => {
  let i = 0;
  giant.innerHTML = giant.textContent.split(' ').map(w => `<span class="wd">${[...w].map(ch => `<span class="ch" style="--i:${i++}">${ch}</span>`).join('')}</span>`).join(' ');
  giant.setAttribute('aria-label', 'Just another tab.');
})();

// ---------- sound ----------
const ambience = new Ambience();
let soundOn = false;
const soundBtns = [$('#sound-btn'), $('#sound-big')];
function hearScene() {
  const live = stage.current, id = live?.id || 'cozy', look = live?.look || { time: 'night', wx: 'rain', season: sky.season };
  ambience.update({ time: look.time, wx: look.wx || 'clear', season: look.season || sky.season, heavy: false, sounds: byId[id]?.sounds || {} });
}
function setSound(on) {
  soundOn = on;
  ambience.set(on, 0.6);
  hearScene();
  for (const b of soundBtns) b.setAttribute('aria-pressed', String(on));
  $('#sound-btn').setAttribute('aria-label', on ? 'Turn the sound off' : 'Turn the sound on');
  $('#sound-big .lbl').textContent = on ? 'Sound off' : 'Sound on';
}
for (const b of soundBtns) b.addEventListener('click', () => setSound(!soundOn));

// ---------- the stage manager: one live scene at a time, in the slot that fills most of the screen ----------
const stage = {
  slots: new Map(),
  current: null,       // { slot, id, look, ctrl }
  token: 0,
  enabled: false,      // off until the opening has played: a scene starting would stall it
  settle: 0,
  add(name, el, want, opts = {}) { this.slots.set(name, { name, el, live: $('.live', el), want, ...opts }); },
  visible(slot) {
    const r = slot.el.getBoundingClientRect(), vh = innerHeight;
    return clamp((Math.min(r.bottom, vh) - Math.max(r.top, 0)) / vh);
  },
  pick() {
    if (!this.enabled) return;
    let best = null, bestV = 0;
    for (const s of this.slots.values()) { const v = this.visible(s); if (v > bestV + (this.current?.slot === s.name ? -0.12 : 0)) { best = s; bestV = v; } }
    const name = bestV > 0.3 ? best.name : null;
    clearTimeout(this.settle);
    if (name === (this.current?.slot ?? null)) return;
    if (this.current && this.visible(this.slots.get(this.current.slot)) < 0.2) this.show(null);   // gone: let it go now
    // start the next scene once the scroll settles: starting one is the heaviest thing the page does
    this.settle = setTimeout(() => this.show(name), 240);
  },
  async show(name) {
    const mine = ++this.token, old = this.current;
    if (old) { old.ctrl?.destroy(); this.slots.get(old.slot)?.live.classList.remove('on'); this.current = null; }
    if (!name) return;
    const slot = this.slots.get(name), { id, look } = slot.want();
    this.current = { slot: name, id, look, ctrl: null };
    let ctrl = null;
    try {
      ctrl = await mountScene(slot.live, id, look, { interactive: true, onCue: (n, x) => soundOn && ambience.cue(n, x), clockRect: slot.clockRect || null });
    } catch (err) { console.warn('scene', id, err); }
    if (mine !== this.token) { ctrl?.destroy(); return; }
    this.current.ctrl = ctrl;
    if (soundOn) hearScene();
    if (!ctrl) return;
    if (WRITES.includes(id)) ctrl.setTime(clockText());
    reduced ? ctrl.still() : ctrl.start();
    requestAnimationFrame(() => requestAnimationFrame(() => { if (mine === this.token) { slot.live.classList.add('on'); slot.onLive?.(ctrl); } }));
  },
  /** a transition is covering the slot: let its scene go now and leave the slot empty until refresh() */
  hold(name) {
    if (this.current?.slot !== name) return;
    ++this.token;                                      // a scene still starting there is dropped when it's ready
    this.current.ctrl?.destroy(); this.current.ctrl = null;
    const live = this.slots.get(name).live;
    live.style.transition = 'none'; live.classList.remove('on'); void live.offsetWidth; live.style.transition = '';
  },
  /** the slot wants a different scene (a tab, an hour): remount it if it's the one showing */
  refresh(name) { if (this.current?.slot === name) this.show(name); },
  /** the slot wants a different look of the same scene */
  set(name, look) {
    if (this.current?.slot !== name) return;
    this.current.look = { ...this.current.look, ...look };
    this.current.ctrl?.set(look);
    if (soundOn) hearScene();
  },
};

// A slot whose picture is changing behind a transition (fx.js): its old scene goes as the transition covers it, and the
// new one starts once the transition is over. Starting a scene is the heaviest thing the page does; it would stall the
// cut.
const swapping = {};
function refreshAfter(name, done) {
  if (!done) { stage.refresh(name); return; }
  const t = (swapping[name] = (swapping[name] || 0) + 1);
  stage.hold(name);
  done.then(() => {
    if (swapping[name] !== t) return;
    swapping[name] = 0;
    stage.refresh(name);
    if (name === 'hero') showTrick();
  });
}

// ---------- now: the hero ----------
const hero = $('.hero'), heroPoster = $('#hero-poster'), heroClock = $('#hero-clock');
function heroLook() { return { id: sceneFor(hour, place), look: { ...here, time: hour, u: uFor(hour), wx: 'clear' } }; }
function paintHour() {
  root.dataset.hour = hour;                            // the title's weight follows the hour
  const id = sceneFor(hour, place), [sx, sy] = SUN[`${id}-${hour}`] || [50, 30];
  heroPoster.src = poster(id, hour);
  heroPoster.alt = `${byId[id].name} at ${hour}`;
  hero.style.setProperty('--sx', sx + '%'); hero.style.setProperty('--sy', sy + '%');
  hero.dataset.tone = byId[id].tone(hour);
  dress(heroClock, id);
  for (const b of $$('.hours button')) b.setAttribute('aria-checked', String(b.dataset.hour === hour));
  // the next turn of the light there, in that place's own time
  const s = here, at = d => (place ? placeTime(place, d).full : d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })), now = Date.now();
  const next = !s.sunrise ? (s.time === 'night' ? 'the polar night' : 'the midnight sun') : s.sunset && now < s.sunset && now > s.sunrise ? `sunset at ${at(s.sunset)}` : `sunrise at ${at(s.sunrise)}`;
  const who = place ? `The sky over ${place.name}` : 'Your sky';
  $('#hero-where').textContent = `${hour === s.time ? `${who}, now` : `${who} at ${hour}`} · ${next}`;
  favicon(hour);
}
// even the tab's icon follows the sky: a sun by day, low and warm at dawn and dusk, a crescent at night
function favicon(h) {
  const art = {
    dawn: ['#2a2f5e', '<circle cx="16" cy="21" r="7.5" fill="#f4a46a"/><rect y="21" width="32" height="11" fill="#2a2f5e"/><path d="M5 21h22" stroke="#f4a46a" stroke-width="1.6"/>'],
    day: ['#79b2e8', '<circle cx="16" cy="15" r="7.5" fill="#ffd36b"/>'],
    dusk: ['#3a2350', '<circle cx="16" cy="19" r="8" fill="#f08a4b"/><rect y="21" width="32" height="11" fill="#3a2350"/>'],
    night: ['#0b1120', '<path d="M19.5 6.5a10 10 0 1 0 6.8 16.4A8.4 8.4 0 0 1 19.5 6.5z" fill="#eef1f8"/><circle cx="8" cy="9" r=".9" fill="#eef1f8"/><circle cx="24" cy="6" r=".7" fill="#eef1f8"/>'],
  }[h];
  let link = $('link[rel="icon"]');
  if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.append(link); }
  link.type = 'image/svg+xml';
  link.href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${art[0]}"/>${art[1]}</svg>`);
}
stage.add('hero', $('.hero .stage'), heroLook, { clockRect: () => heroClock.getBoundingClientRect(), onLive: () => showTrick() });
// another hour turns the sky over like a dial: later goes clockwise, the way the sun goes, earlier the other way
const DIAL = ['dawn', 'day', 'dusk', 'night'];
for (const b of $$('.hours button')) b.addEventListener('click', () => {
  if (b.dataset.hour === hour) return;
  const dir = DIAL.indexOf(b.dataset.hour) > DIAL.indexOf(hour) ? -1 : 1;
  hour = b.dataset.hour;
  travel(false, { kind: 'roto', pivot: 'dial', dir });
});
paintHour();

function tickClocks() {
  const t = clockText(), there = place && placeTime(place);
  heroClock.textContent = there ? there.text : t;
  $('#gallery-clock').textContent = t;
  $('#fc-a').textContent = t; $('#fc-b').textContent = t;
  $('#hero-date').textContent = there ? `${place.name} · ${there.date}` : new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  if (WRITES.includes(stage.current?.id)) stage.current.ctrl?.setTime(t);
  if (place) whint.innerHTML = sunLine(place, here);
}
tickClocks();
setInterval(tickClocks, 5000);

// the opening: a browser window with a plain grey new tab; its placeholder retypes itself; the visitor's sky opens
// from its sun or moon; the camera pushes in until the tab is the screen; the title rises
function opening() {
  let seen = false;
  try { seen = sessionStorage.getItem('jat-opened') === '1'; sessionStorage.setItem('jat-opened', '1'); } catch {}
  if (reduced || seen || scrollY > 40) {
    hero.style.transition = 'none';
    body.classList.add('shown'); body.classList.remove('intro');
    giant.classList.add('in');
    requestAnimationFrame(() => requestAnimationFrame(() => { hero.style.transition = ''; }));
    go(); return;
  }
  const ph = $('#blank-ph'), timers = [];
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  const sub = (id, on) => $('#' + id).classList.toggle('on', on);
  const off = () => ['wheel', 'keydown', 'pointerdown', 'touchmove'].forEach(k => removeEventListener(k, skip));
  const end = () => { body.classList.remove('intro', 'reveal', 'zoom'); off(); go(); };
  function skip() {
    timers.forEach(clearTimeout); off();
    ph.classList.remove('typing');
    body.classList.add('reveal', 'zoom', 'shown'); giant.classList.add('in');
    setTimeout(end, 1400);
  }
  ['wheel', 'keydown', 'pointerdown', 'touchmove'].forEach(k => addEventListener(k, skip, { passive: true }));
  at(250, () => sub('sub-a', true));
  // "Search or type a URL" back to "Search or ", then "wander"
  const from = 'Search or type a URL', to = 'Search or wander';
  let t = 900;
  at(t, () => ph.classList.add('typing'));
  for (let n = from.length - 1; n >= 10; n--) { const k = n; at(t += 38, () => { ph.textContent = from.slice(0, k); }); }
  t += 160;
  for (let n = 11; n <= to.length; n++) { const k = n; at(t += 70, () => { ph.textContent = to.slice(0, k); }); }
  at(t += 380, () => { ph.classList.remove('typing'); sub('sub-a', false); });
  at(t += 260, () => { body.classList.add('reveal'); sub('sub-b', true); });
  at(t += 1500, () => { body.classList.add('zoom'); sub('sub-b', false); });
  at(t += 900, () => { body.classList.add('shown'); giant.classList.add('in'); });
  at(t += 1400, end);
}
// the scenes start once the page has opened (the live one cross-fades over its poster), and so does the camera work
function go() {
  if (stage.enabled) return;
  stage.enabled = true; stage.pick();
  startMotion();
  setTimeout(loadFx, 1200);   // three.js, for the transitions, once the first scene has started
}

// ---------- wander: the hero's search box takes a city and shows the sky over it, now ----------
const wanderForm = $('#wander'), wq = $('#wander-q'), wlist = $('#wander-list'), whint = $('#wander-hint'), whome = $('#wander-home');
const HINT = 'Type any city to see its sky, right now.';
// cities to offer before anything is typed: India's first, then the world's, the ones at a different hour first
const INDIA = ['Mumbai|IN', 'Delhi|IN', 'Bengaluru|IN', 'Kolkata|IN', 'Chennai|IN', 'Hyderabad|IN', 'Varanasi|IN', 'Jaipur|IN', 'Udaipur|IN', 'Kochi|IN', 'Leh|IN', 'Shimla|IN', 'Amritsar|IN', 'Pune|IN', 'Agra|IN', 'Mysuru|IN', 'Ooty|IN', 'Madurai|IN', 'Srinagar|IN', 'Jodhpur|IN', 'Guwahati|IN', 'Puducherry|IN', 'Munnar|IN', 'Manali|IN', 'Gangtok|IN', 'Pushkar|IN'];
const PICKS = ['Tokyo|JP', 'Reykjavík|IS', 'Honolulu|US', 'Cape Town|ZA', 'New York City|US', 'Buenos Aires|AR', 'Sydney|AU', 'Cairo|EG', 'Kathmandu|NP', 'Lima|PE', 'Anchorage|US', 'Tromsø|NO', 'Ulan Bator|MN', 'Marrakesh|MA', 'Istanbul|TR', 'Mexico City|MX', 'Nairobi|KE', 'Auckland|NZ', 'Longyearbyen|SJ', 'Ushuaia|AR', 'Singapore|SG', 'Paris|FR', 'London|GB', 'Rio de Janeiro|BR', 'Bangkok|TH', 'Kyoto|JP', 'Seoul|KR', 'Lagos|NG', 'Los Angeles|US'];
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const slug = s => norm(s).replace(/ /g, '-');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOUR_WORD = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };
let cities = null, picks = null, opts = [], active = -1;
async function loadCities() {   // about 12,000 places with their time zones, fetched the first time someone wanders
  if (cities) return cities;
  const m = await import('./cities.js');
  cities = m.CITIES.split('\n').map(l => {
    const [lat, lon, name, cc, k, z] = l.split('|'), country = m.COUNTRIES[cc] || cc;
    return { lat: +lat, lon: +lon, name, cc, k: +k, zone: z === '' ? null : m.ZONES[+z], country, n: norm(name), c: norm(country) };
  });
  return cities;
}
/**
 * The time and date there, from its time zone (daylight saving included), or from its longitude if the browser lacks
 * the zone: text for the clock faces (digits only), full with am/pm where the visitor's clock has it, and the date.
 */
function placeTime(p, d = new Date()) {
  const fmt = (when, timeZone) => ({
    full: when.toLocaleTimeString(undefined, { timeZone, hour: 'numeric', minute: '2-digit' }),
    date: when.toLocaleDateString(undefined, { timeZone, weekday: 'long', day: 'numeric', month: 'long' }),
  });
  if (p.zone) {
    try {
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: p.zone, hourCycle: 'h23', hour: 'numeric', minute: 'numeric' }).formatToParts(d).map(x => [x.type, x.value]));
      return { text: hm(+parts.hour % 24, +parts.minute), ...fmt(d, p.zone) };
    } catch {}
  }
  const u = new Date(d.getTime() + Math.round(p.lon / 15) * 3600e3);
  return { text: hm(u.getUTCHours(), u.getUTCMinutes()), ...fmt(u, 'UTC') };
}
const skyFor = p => ({ ...skyAt({ lat: p.lat, lon: p.lon, zone: p.zone || '' }), wx: 'clear' });
/** the sun's height above the horizon there, now, in degrees (a low-precision solar position, good to a fraction of a degree) */
function sunAltitude(d, lat, lon) {
  const r = Math.PI / 180, n = d.getTime() / 864e5 - 10957.5;   // days since noon on 1 January 2000 (UT)
  const g = (357.529 + 0.98560028 * n) * r, L = (280.459 + 0.98564736 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r;
  const e = (23.439 - 0.00000036 * n) * r, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ha = ((18.697374558 + 24.06570982441908 * n) * 15 + lon) * r - ra;
  return Math.asin(Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(ha)) / r;
}
/**
 * Each hour has its own line about the place, with a small dial of the sun's path across its sky: first light and how
 * long until sunrise, how high the sun is and how much daylight is left, the golden then the blue hour, and at night
 * the moon and the wait for morning.
 */
function sunLine(p, s) {
  const now = Date.now(), name = esc(p.name);
  const dur = ms => { const m = Math.max(1, Math.round(Math.abs(ms) / 6e4)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim(); };
  let text, f, colour = { dawn: '#f4a46a', day: '#ffd36b', dusk: '#f0703c', night: '#eef1f8' }[s.time];
  if (!s.sunrise) {
    text = s.time === 'night' ? `<b>Polar night in ${name}.</b> The sun stays below the horizon all day.` : `<b>The midnight sun in ${name}.</b> The sun doesn’t set today.`;
    f = s.time === 'night' ? -1 : 0.5;
  } else {
    const rise = +s.sunrise, set = +s.sunset;
    f = (now - rise) / (set - rise);
    if (s.time === 'dawn') text = now < rise ? `<b>First light in ${name}.</b> Sunrise in ${dur(rise - now)}.` : `<b>Dawn in ${name}.</b> The sun came up ${dur(now - rise)} ago.`;
    else if (s.time === 'day') text = `<b>Day in ${name}.</b> The sun is ${Math.max(1, Math.round(sunAltitude(new Date(), p.lat, p.lon)))}° up, with ${dur(set - now)} of daylight left.`;
    else if (s.time === 'dusk') text = now < set ? `<b>Golden hour in ${name}.</b> Sunset in ${dur(set - now)}.` : `<b>Blue hour in ${name}.</b> The sun set ${dur(now - set)} ago.`;
    else text = `<b>Night in ${name}.</b> The moon is ${Math.round((s.moon?.lit ?? 0) * 100)}% lit; sunrise in ${dur((rise > now ? rise : rise + 864e5) - now)}.`;
  }
  // the dial: the horizon, the sun's arc over it, and where the sun is on it (below the horizon at night, with the moon up)
  const night = s.time === 'night', t = Math.min(1.06, Math.max(-0.06, f));
  const bx = (1 - t) ** 2 * 4 + 2 * (1 - t) * t * 32 + t * t * 60, by = (1 - t) ** 2 * 22 + 2 * (1 - t) * t * -8 + t * t * 22;
  const dot = night ? '<circle cx="32" cy="7" r="3.6" fill="#eef1f8"/><circle cx="33.8" cy="5.8" r="3.2" fill="rgba(8,12,24,.9)"/>' : `<circle cx="${bx.toFixed(1)}" cy="${Math.min(23, by).toFixed(1)}" r="3.6" fill="${colour}"/>`;
  const dial = `<svg class="sunpath" viewBox="0 0 64 28" aria-hidden="true"><path d="M4 22 Q32 -8 60 22" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.2"${night ? ' stroke-dasharray="2 3"' : ''}/><path d="M0 22H64" stroke="currentColor" stroke-opacity=".6" stroke-width="1"/>${dot}</svg>`;
  return `${dial}<span>${text}</span>`;
}
const hourWord = s => (s.sunrise ? HOUR_WORD[s.time] : s.time === 'night' ? 'Polar night' : 'Midnight sun');
function search(q) {
  const found = [];
  for (const p of cities) {
    const score = p.n === q ? 0 : p.n.startsWith(q) ? 1 : p.n.includes(' ' + q) ? 2 : q.length >= 3 && p.c.startsWith(q) ? 3 : -1;
    if (score >= 0) found.push([score, p]);
  }
  // India's places first; then the better match; then the bigger place
  return found.sort((a, b) => (b[1].cc === 'IN') - (a[1].cc === 'IN') || a[0] - b[0] || b[1].k - a[1].k).slice(0, 6).map(x => x[1]);
}
function suggestions() {
  if (picks) return picks;
  const find = keys => keys.map(k => cities.find(p => `${p.name}|${p.cc}` === k)).filter(Boolean).sort(() => Math.random() - 0.5);
  const india = find(INDIA).slice(0, 3), by = {};
  for (const p of find(PICKS)) (by[skyFor(p).time] ||= []).push(p);
  const order = HOURS.filter(h => h !== skyFor(india[0] || { lat: sky.lat, lon: sky.lon }).time).concat(HOURS);
  const world = [];
  for (let round = 0; world.length < 3 && round < 6; round++) for (const h of [...new Set(order)]) { const p = by[h]?.[round]; if (p && world.length < 3) world.push(p); }
  picks = [...india, ...world];
  picks.india = india.length;
  return picks;
}
function mark(name, q) {
  const head = name.slice(0, q.length);
  return q && norm(head) === q ? `<mark>${esc(head)}</mark>${esc(name.slice(q.length))}` : esc(name);
}
function render() {
  const q = norm(wq.value);
  opts = q ? search(q) : suggestions();
  active = opts.length ? 0 : -1;
  const head = text => `<li class="w-head" role="presentation">${text}</li>`;
  const rows = opts.map((p, i) => {
    const s = skyFor(p), t = placeTime(p);
    const group = q ? '' : i === 0 && opts.india ? head('Right now, in India') : i === (opts.india || 0) ? head('And around the world') : '';
    return `${group}<li role="option" id="w-${i}" data-i="${i}" aria-selected="${i === active}"><span class="w-name">${mark(p.name, q)}</span><span class="w-country">${esc(p.country)}</span><span class="w-when"><i class="ph" data-h="${s.time}" aria-hidden="true"></i><span><b>${hourWord(s)}</b> · ${t.full}</span></span></li>`;
  }).join('');
  wlist.innerHTML = rows || '<li class="w-none" role="presentation">No town by that name in the list. Try a bigger one nearby.</li>';
  openList(true);
}
function setActive(i) {
  active = i;
  $$('[role="option"]', wlist).forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
  wq.setAttribute('aria-activedescendant', i >= 0 ? `w-${i}` : '');
}
function openList(on) {
  wlist.hidden = !on;
  wq.setAttribute('aria-expanded', String(on));
  if (!on) wq.removeAttribute('aria-activedescendant'); else setActive(active);
  whint.style.opacity = on ? '0' : '';
}
/** show the sky the hero now wants (a place, an hour): quietly (a shared link, before the page opens), or with a
 *  transition: by default the new sky opening from its sun, twisting in (fx.js), or as a circle when WebGL isn't there */
const heroStage = $('.hero .stage');
function travel(quiet = false, how = { kind: 'twist' }) {
  const id = sceneFor(hour, place), seen = hero.getBoundingClientRect().bottom > 40;
  const swept = !quiet && !reduced && seen && fx.ok && play(heroStage, capture(heroStage), picture(poster(id, hour)), { origin: SUN[`${id}-${hour}`] || [50, 30], ...how });
  if (!quiet && !reduced && !swept) {
    $('.view').style.backgroundImage = `url("${heroPoster.currentSrc || heroPoster.src}")`;   // the old sky stays underneath
    hero.classList.remove('travel'); hero.classList.add('pre');
  }
  paintHour(); tickClocks(); setGalleryPoster();
  refreshAfter('hero', swept); stage.refresh('gallery');
  showTrick();   // the trick button waits for the new scene
  if (quiet || reduced || swept) return;
  const open = () => { hero.classList.remove('pre'); void hero.offsetWidth; hero.classList.add('travel'); };
  (heroPoster.decode?.() ?? Promise.resolve()).then(open, open);
}
hero.addEventListener('animationend', e => { if (e.animationName === 'travel') hero.classList.remove('travel'); });
function arriveAt(p, quiet = false) {
  place = p; here = skyFor(p); hour = here.time;
  travel(quiet);
  whome.hidden = false;
  whint.innerHTML = sunLine(p, here);
  try { history.replaceState(null, '', '#in-' + slug(p.name)); } catch {}
}
function choose(p) {
  if (!p) return;
  openList(false); wq.value = ''; wq.blur();
  arriveAt(p);
}
function home() {
  Object.assign(sky, skyAt(), { wx: 'clear' });
  place = null; here = sky; hour = sky.time;
  travel();
  whome.hidden = true; whint.textContent = HINT;
  try { history.replaceState(null, '', location.pathname + location.search); } catch {}
}
wq.addEventListener('focus', async () => { await loadCities(); if (document.activeElement === wq) render(); });
wq.addEventListener('input', async () => { await loadCities(); render(); });
wq.addEventListener('blur', () => setTimeout(() => openList(false), 150));
wq.addEventListener('keydown', e => {
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && opts.length) {
    e.preventDefault();
    if (wlist.hidden) { render(); return; }
    setActive((active + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length);
    $(`#w-${active}`)?.scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Escape') {
    if (!wlist.hidden) openList(false); else { wq.value = ''; wq.blur(); }
  }
});
wanderForm.addEventListener('submit', e => { e.preventDefault(); if (!wlist.hidden) choose(opts[active]); else render(); });
wanderForm.addEventListener('pointerdown', e => { if (e.target === wanderForm || e.target.closest('svg')) { e.preventDefault(); wq.focus(); } });
wlist.addEventListener('pointerdown', e => { const li = e.target.closest('[role="option"]'); if (li) { e.preventDefault(); choose(opts[+li.dataset.i]); } });
wlist.addEventListener('pointermove', e => { const li = e.target.closest('[role="option"]'); if (li && +li.dataset.i !== active) setActive(+li.dataset.i); });
whome.addEventListener('click', home);
addEventListener('keydown', e => {   // "/" goes to the search box, as it does in the extension
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]') || body.classList.contains('intro')) return;
  if (hero.getBoundingClientRect().bottom < innerHeight * 0.4) return;
  e.preventDefault(); wq.focus();
});
// a shared link (#in-reykjavik) opens onto that city's sky
async function arriveFromLink(s) {
  const p = (await loadCities()).filter(c => slug(c.name) === s).sort((a, b) => b.k - a.k)[0];
  if (!p) return;
  arriveAt(p, true);
  $('#sub-b').textContent = `It opens onto the sky over ${p.name}.`;
}
const shared = /^#in-([a-z0-9-]+)$/.exec(location.hash);
(shared ? Promise.race([arriveFromLink(shared[1]), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).catch(() => {})
  .then(() => Promise.race([heroPoster.decode?.() ?? Promise.resolve(), new Promise(r => setTimeout(r, 1500))])).catch(() => {}).finally(opening);

// ---------- each hero scene's own trick ----------
// Whatever scene opens the page has something of its own to do, beyond its clicks: hold to make it rain on the koi,
// moonrise over the ocean of light, night over the dot city, evening in the 90s village (the lamps and the television), or to
// turn the night sky through the hours; drag sideways to move the sun over the savanna or across the plaster wall, or
// to walk the forest through the seasons. A button under the hours says which, and holding or pressing it does it too.
const trickBtn = $('#trick'), trickLabel = $('#trick-label');
const HOLD_MS = 220;
const TRICKS = {
  sky: { kind: 'hold', label: 'Hold to turn the sky', busy: 'The sky is turning', lapse: true },
  koi: { kind: 'hold', label: 'Hold to make it rain', busy: 'Rain on the pond', on: () => ({ wx: 'rain' }) },
  clay: { kind: 'hold', label: 'Hold for moonrise', busy: 'The moon over the whales', on: () => ({ time: 'night', u: 0.45 }) },
  dotcity: { kind: 'hold', label: 'Hold to switch on the city', busy: 'The city at night', on: () => ({ time: 'night', u: 0.45 }) },
  rangoli: { kind: 'hold', label: () => (hour === 'dusk' ? 'Hold for nightfall' : 'Hold for evening: lamps and the TV'), busy: 'Lamps lit, everyone at the TV', on: () => (hour === 'dusk' ? { time: 'night', u: 0.35 } : { time: 'dusk', u: 0.75 }) },
  silhouette: { kind: 'drag', label: 'Drag sideways to move the sun', axis: 'u' },
  shadow: { kind: 'drag', label: 'Drag sideways to move the sun', axis: 'u' },
  lowpoly: { kind: 'drag', label: 'Drag sideways through the seasons', axis: 'season' },
};
const trick = { active: false, pending: 0, drag: null, lapse: null, demo: 0 };
const heroLive = () => (stage.current?.slot === 'hero' && stage.current.ctrl && !swapping.hero ? stage.current : null);
const trickNow = () => { const c = heroLive(); return c && TRICKS[c.id] ? { c, t: TRICKS[c.id] } : null; };
const labelOf = t => (typeof t.label === 'function' ? t.label() : t.label);
function showTrick() {
  const now = trickNow();
  trickBtn.hidden = !now;
  if (!now) return;
  trickBtn.dataset.kind = now.t.kind;
  if (!trick.active && !trick.drag) trickLabel.textContent = labelOf(now.t);
}
function trickSet(look) { stage.set('hero', look); if (reduced) heroLive()?.ctrl.still(); }
const restLook = () => ({ wx: 'clear', time: hour, u: uFor(hour), season: here.season });
function trickOn() {
  const now = trickNow();
  if (!now || trick.active || now.t.kind !== 'hold') return;
  trick.active = true;
  trickBtn.classList.add('active'); hero.classList.add('tricking');
  trickLabel.textContent = now.t.busy;
  if (now.t.lapse) skyLapse(true); else trickSet(now.t.on());   // with the sound on, the rain or the night is heard too
}
function trickOff() {
  clearTimeout(trick.pending); trick.pending = 0;
  if (!trick.active) return;
  trick.active = false;
  trickBtn.classList.remove('active'); hero.classList.remove('tricking');
  const now = trickNow();
  if (now?.t.lapse) skyLapse(false); else if (now) trickSet(restLook());
  showTrick();
}
// the night sky, turned through the hours: forty minutes a second, the clock running with it; let go and it's now again
function skyLapse(on) {
  if (!on) {
    if (!trick.lapse) return;
    cancelAnimationFrame(trick.lapse.raf); trick.lapse = null;
    const c = heroLive();
    if (c?.id === 'sky') { c.ctrl.set({ at: Date.now() }); c.ctrl.engine.cacheAt = -99; c.ctrl.engine.mwAt = -99; }
    tickClocks();
    return;
  }
  trick.lapse = { t0: performance.now(), base: Date.now(), n: 0, raf: 0 };
  const loop = () => {
    const c = heroLive();
    if (!trick.lapse || c?.id !== 'sky') return;
    const at = trick.lapse.base + (performance.now() - trick.lapse.t0) * 2400;
    c.ctrl.set({ at });
    // the sky keeps its stars painted for a few seconds at a time; ask for them again as it turns
    const e = c.ctrl.engine, n = trick.lapse.n++;
    if (n % 2 === 0) e.cacheAt = -99;
    if (n % 8 === 0) e.mwAt = -99;
    heroClock.textContent = place ? placeTime(place, new Date(at)).text : clockText(new Date(at));
    trick.lapse.raf = requestAnimationFrame(loop);
  };
  loop();
}
// dragging: the sun's place in the hour (0 to 1), or the season
const YEAR = SEASONS.temperate;
function dragTo(dx) {
  const d = trick.drag, now = trickNow();
  if (!d || !now) return;
  const span = Math.max(240, hero.clientWidth * 0.7);
  if (now.t.axis === 'u') {
    const u = clamp(d.u0 + dx / span, 0, 1);
    if (Math.abs(u - d.u) > 0.004) { d.u = u; trickSet({ u }); }
    trickLabel.textContent = hour === 'dusk' ? (u > 0.6 ? 'The sun is down' : 'The sun going down') : hour === 'dawn' ? 'The sun coming up' : 'The sun crossing the sky';
  } else {
    const k = ((d.k0 + Math.round(dx / (span / YEAR.length))) % YEAR.length + YEAR.length) % YEAR.length;
    if (k !== d.k) { d.k = k; trickSet({ season: YEAR[k] }); }
    trickLabel.textContent = SEASON_NAMES[YEAR[d.k]];
  }
}
function dragStart(x) {
  const c = heroLive();
  if (!c) return;
  trick.drag = { x0: x, u0: c.look.u ?? uFor(hour), u: c.look.u ?? uFor(hour), k0: Math.max(0, YEAR.indexOf(c.look.season)), k: Math.max(0, YEAR.indexOf(c.look.season)), moved: false };
}
// pressing the button: a drag trick shows itself off (the sun runs across and back; the forest moves a season on)
function demo() {
  const now = trickNow();
  if (!now || now.t.kind !== 'drag') return;
  if (now.t.axis === 'season') {
    const k = (Math.max(0, YEAR.indexOf(now.c.look.season)) + 1) % YEAR.length;
    trickSet({ season: YEAR[k] }); trickLabel.textContent = SEASON_NAMES[YEAR[k]];
    clearTimeout(trick.demo); trick.demo = setTimeout(showTrick, 2200);
    return;
  }
  const u0 = now.c.look.u ?? uFor(hour), t0 = performance.now();
  cancelAnimationFrame(trick.demo);
  const step = t => {
    const m = Math.min(1, (t - t0) / 3200), w = Math.sin(m * Math.PI);   // out to the far end and back
    trickSet({ u: clamp(u0 + (u0 < 0.5 ? 1 - u0 : -u0) * w, 0, 1) });
    if (m < 1) trick.demo = requestAnimationFrame(step); else trickSet({ u: u0 });
  };
  trick.demo = requestAnimationFrame(step);
}
// on the scene itself: hold (a beat, so a quick click is still the scene's own click), or drag sideways
hero.addEventListener('pointerdown', e => {
  const now = trickNow();
  if (!now || e.button > 0 || body.classList.contains('intro') || e.target.closest('[data-calm], a, button, input, form')) return;
  if (now.t.kind === 'hold') {
    trick.start = { x: e.clientX, y: e.clientY };
    trick.pending = setTimeout(trickOn, HOLD_MS);
  } else dragStart(e.clientX);
});
addEventListener('pointermove', e => {
  if (trick.pending && trick.start && Math.hypot(e.clientX - trick.start.x, e.clientY - trick.start.y) > 12) { clearTimeout(trick.pending); trick.pending = 0; }   // scrolling, not holding
  const d = trick.drag;
  if (!d) return;
  const dx = e.clientX - d.x0;
  if (!d.moved && Math.abs(dx) > 8) { d.moved = true; hero.classList.add('tricking'); }
  if (d.moved) dragTo(dx);
}, { passive: true });
const release = () => {
  trickOff();
  if (trick.drag) { const moved = trick.drag.moved; trick.drag = null; hero.classList.remove('tricking'); if (moved) setTimeout(showTrick, 1600); }
};
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
hero.addEventListener('contextmenu', e => { if (trick.active || trick.pending) e.preventDefault(); });
// the button: hold it for the hold tricks; press it for the drag ones; Space or Enter from the keyboard
trickBtn.addEventListener('pointerdown', e => { e.preventDefault(); if (trickNow()?.t.kind === 'hold') trickOn(); });
trickBtn.addEventListener('pointerleave', () => { if (trick.active) trickOff(); });
trickBtn.addEventListener('click', e => { if (e.detail === 0) return; if (trickNow()?.t.kind === 'drag') demo(); });
trickBtn.addEventListener('keydown', e => {
  if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return;
  e.preventDefault();
  if (trickNow()?.t.kind === 'hold') trickOn(); else demo();
});
trickBtn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') trickOff(); });

// ---------- smooth scrolling (a fine pointer only; never with reduced motion) ----------
const glide = (() => {
  if (!fine || reduced) return null;
  let target = scrollY, cur = scrollY, raf = 0;
  const max = () => root.scrollHeight - innerHeight;
  const step = () => {
    cur += (target - cur) * 0.1;
    if (Math.abs(target - cur) < 0.5) cur = target;
    scrollTo(0, cur);
    raf = cur !== target ? requestAnimationFrame(step) : 0;
  };
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || body.classList.contains('intro')) return;
    if (e.target.closest?.('.tabstrip, .chips') && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;   // sideways through the tabs
    e.preventDefault();
    if (!raf) target = cur = scrollY;
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    target = clamp(target + d, 0, max());
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: false });
  return { to(y) { if (!raf) target = cur = scrollY; target = clamp(y, 0, max()); if (!raf) raf = requestAnimationFrame(step); } };
})();
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a || e.defaultPrevented) return;
  const el = document.getElementById(a.getAttribute('href').slice(1));
  if (!el) return;
  e.preventDefault();
  const y = el.getBoundingClientRect().top + scrollY;
  glide ? glide.to(y) : scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  try { history.replaceState(null, '', a.getAttribute('href')); } catch {}
});

// ---------- the cursor: it names what a click does in the scene under it ----------
(() => {
  if (!fine || reduced) return;
  body.classList.add('has-cursor');
  const cur = $('.cursor'), tag = $('.cursor-tag');
  let x = -100, y = -100, tx = -100, ty = -100, raf = 0, label = '';
  const move = () => {
    x += (tx - x) * 0.3; y += (ty - y) * 0.3;
    cur.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(move) : 0;
  };
  const aim = (cx, cy, target) => {
    if (target?.closest?.('.wander')) { cur.classList.add('gone'); return; }   // the text cursor, for typing a city
    const link = target?.closest?.('a, button, [role="tab"], label');
    let text = '';
    const now = stage.current;
    if (!link && now?.ctrl && !target?.closest?.('[data-calm]')) {
      const slot = stage.slots.get(now.slot), r = slot.el.getBoundingClientRect();
      const showing = now.slot !== 'day' || $('.day-stage').classList.contains('on');
      if (showing && cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) text = VERB[now.id] || '';
    }
    cur.classList.toggle('link', !!link);
    if (text !== label) { label = text; if (text) tag.textContent = text; }
    cur.classList.toggle('tagged', !!text);
  };
  let last = null;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY; last = e;
    if (x < -50) { x = tx; y = ty; }
    cur.classList.remove('gone');
    if (!raf) raf = requestAnimationFrame(move);
    aim(e.clientX, e.clientY, e.target);
  }, { passive: true });
  addEventListener('scroll', () => { if (last) aim(last.clientX, last.clientY, document.elementFromPoint(last.clientX, last.clientY)); }, { passive: true });
  root.addEventListener('pointerleave', () => cur.classList.add('gone'));
  $('#real-frame').addEventListener('pointerenter', () => cur.classList.add('gone'));
  // buttons lean toward the pointer
  for (const el of $$('.magnetic')) {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.32).toFixed(1)}px`; });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  }
})();

// ---------- the bar, the ruler, and the page's own light ----------
const bar = $('.bar'), sunrise = $('.sunrise'), scenesEl = $('.scenes'), footEl = $('.foot');
const ruler = $$('.ruler a').map(a => [a, document.getElementById(a.getAttribute('href').slice(1))]);
function lightUnder(y) {
  const s = scenesEl.getBoundingClientRect(), sr = sunrise.getBoundingClientRect(), f = footEl.getBoundingClientRect();
  const d = day.pin.getBoundingClientRect(), paperDay = day.phase && byId.paper.tone(day.phase) === 'dark';   // the paper coast by day
  return (y >= sr.top + sr.height * 0.6 && y < s.bottom) || (y >= f.top && y < f.bottom) || (paperDay && y >= d.top && y < d.bottom);
}
function chrome() {
  bar.classList.toggle('solid', scrollY > innerHeight * 0.72);
  bar.dataset.ground = lightUnder(36) ? 'light' : '';
  $('.ruler').classList.toggle('away', footEl.getBoundingClientRect().top < innerHeight * 0.85);   // the footer has its own links
  let on = ruler[0][0];
  for (const [a, el] of ruler) if (el && el.getBoundingClientRect().top <= innerHeight * 0.5) on = a;
  for (const [a] of ruler) a.classList.toggle('on', a === on);
  // the sun comes up between the night of the hero and the morning of the scenes
  const r = sunrise.getBoundingClientRect();
  sunrise.style.setProperty('--rise', clamp((innerHeight - r.top) / (innerHeight + r.height)).toFixed(3));
}

// scenes open like a window as they arrive
const opens = $$('[data-open]');
function windows() {
  if (reduced) return;
  for (const el of opens) {
    const r = el.getBoundingClientRect(), p = clamp((innerHeight - r.top) / innerHeight);
    if (p >= 1 || r.bottom < 0 || r.top > innerHeight) { if (el.style.clipPath) el.style.clipPath = ''; continue; }
    const e = 1 - (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);   // eased in and out, so the opening lasts the whole way in
    el.style.clipPath = `inset(${(e * 16).toFixed(2)}% ${(e * 10).toFixed(2)}% ${(e * 16).toFixed(2)}% ${(e * 10).toFixed(2)}% round ${(e * 48).toFixed(1)}px)`;
  }
  // the real new tab tilts up into view
  const w = $('.real-window'), rw = w.getBoundingClientRect(), q = outCubic(clamp((innerHeight - rw.top) / (innerHeight * 0.9)));
  w.style.transform = q >= 1 ? '' : `rotateX(${((1 - q) * 24).toFixed(2)}deg) scale(${(0.9 + 0.1 * q).toFixed(3)})`;
}

// ---------- a whole day, scrolled ----------
const day = { el: $('.day'), pin: $('.day-pin'), canvas: $('.day-frames'), live: $('.day-stage'), frames: [], p: -1, phase: null, u: 0, wx: 'clear', season: sky.season, liveOnly: false, rest: 0, want: 0 };
const dctx = day.canvas.getContext('2d');
const PHASE_TIMES = { dawn: [5 * 60 + 10, 7 * 60], day: [7 * 60, 17 * 60 + 30], dusk: [17 * 60 + 30, 19 * 60 + 30], night: [19 * 60 + 30, 23 * 60 + 30] };
function loadFrames() {
  if (day.frames.length) return;
  day.frames = Array.from({ length: 32 }, (_, i) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { if (i === day.want || i === day.want + 1) drawDay(true); };
    img.src = `img/day/paper-${String(i).padStart(2, '0')}.jpg`;
    return img;
  });
}
function sizeDay() {
  const r = day.canvas.getBoundingClientRect(), dpr = Math.min(1.5, devicePixelRatio || 1);
  day.canvas.width = Math.round(r.width * dpr); day.canvas.height = Math.round(r.height * dpr);
  drawDay(true);
}
function cover(img, a) {
  const W = day.canvas.width, H = day.canvas.height, s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  dctx.globalAlpha = a; dctx.drawImage(img, (W - w) / 2, (H - h) * 0.62, w, h);
}
function dayProgress() {
  if (reduced) return clamp((HOURS.indexOf(sky.time) * 8 + sky.u * 7) / 31);
  const r = day.el.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - innerHeight));
}
function drawDay(force) {
  const p = dayProgress();
  if (!force && Math.abs(p - day.p) < 0.0004) return;
  day.p = p;
  const f = p * 31, i = Math.min(30, Math.floor(f)), k = f - i, a = day.frames[i], b = day.frames[i + 1];
  day.want = i;
  if (a?.complete && a.naturalWidth) {
    cover(a, 1);
    if (k > 0.01 && b?.complete && b.naturalWidth) cover(b, k);
    dctx.globalAlpha = 1;
  }
  const pi = Math.min(3, Math.floor(f / 8)), phase = HOURS[pi], u = clamp((f - pi * 8) / 7);
  const [t0, t1] = PHASE_TIMES[phase], mins = Math.round(t0 + (t1 - t0) * u);
  $('#day-time').textContent = hm(Math.floor(mins / 60), mins % 60);
  $('#day-phase').textContent = phase === 'day' && u > 0.35 && u < 0.65 ? 'noon' : phase;
  $('#day-bar').style.transform = `scaleX(${p})`;
  if (phase !== day.phase) {
    day.phase = phase;
    for (const c of $$('.day-captions p')) c.classList.toggle('on', c.dataset.phase === phase);
    day.pin.style.setProperty('--day-ink', byId.paper.tone(phase) === 'light' ? '#fff' : '#13213a');
  }
  day.u = u;
  $('.day-controls').classList.toggle('on', p > 0.03 || reduced);
}
function dayMoved() {
  drawDay();
  if (stage.current?.slot !== 'day') return;
  if (day.liveOnly) {               // the live scene follows the scroll on its own
    clearTimeout(day.rest);
    day.rest = setTimeout(() => stage.set('day', { time: day.phase, u: day.u }), 60);
    return;
  }
  day.live.classList.remove('on');
  clearTimeout(day.rest);
  day.rest = setTimeout(() => {    // at rest: the live scene takes over at this exact hour, so the sea can be clicked
    if (stage.current?.slot !== 'day' || !stage.current.ctrl) return;
    stage.set('day', { time: day.phase, u: day.u });
    requestAnimationFrame(() => day.live.classList.add('on'));
  }, 300);
}
stage.add('day', $('.day-stage'), () => ({ id: 'paper', look: { ...sky, time: day.phase || 'dawn', u: day.u, wx: day.wx, season: day.season } }), {
  onLive: () => { if (day.liveOnly || reduced) day.live.classList.add('on'); else dayMoved(); },
});
const WX = [['clear', 'Clear'], ['cloudy', 'Cloudy'], ['rain', 'Rain'], ['snow', 'Snow'], ['storm', 'Storm'], ['fog', 'Fog'], ['dust', 'Dust']];
const yearOf = sky.calendar === 'indian' ? SEASONS.indian : SEASONS.temperate;
const SHORT = { winter: 'Winter', plum: 'Plum', sakura: 'Sakura', summer: 'Summer', autumn: 'Autumn', cool: 'Winter', spring: 'Spring', hot: 'Summer', monsoon: 'Monsoon', postmonsoon: 'Post-monsoon' };
function chips(el, items, value, onPick) {
  el.innerHTML = items.map(([v, t, title]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${v === value}"${title ? ` title="${title}"` : ''}>${t}</button>`).join('');
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    for (const x of $$('button', el)) x.setAttribute('aria-checked', String(x === b));
    onPick(b.dataset.v);
  });
}
function liveDay(look) {
  day.liveOnly = true;
  Object.assign(day, look);
  if (stage.current?.slot === 'day' && stage.current.ctrl) { stage.set('day', { ...look, time: day.phase, u: day.u }); day.live.classList.add('on'); }
  if (look.wx === 'storm') setTimeout(() => { stage.current?.ctrl?.thunder(); if (soundOn) ambience.thunder(); }, 900);
}
chips($('#wx-chips'), WX, 'clear', wx => liveDay({ wx }));
chips($('#season-chips'), yearOf.map(s => [s, SHORT[s], SEASON_NAMES[s]]), sky.season, season => liveDay({ season }));

// ---------- 07:00 the tab strip ----------
const DOT = { mountains: '#8ea4bd', ink: '#cfc6b2', wash: '#79b39c', koi: '#2c7c86', paper: '#f0a77a', sand: '#f0a01c', ferroclock: '#3a3f4a', clockwork: '#b8742a', plush: '#9bd17f', dotcity: '#ff8fa8', tinycity: '#23b5d9', silhouette: '#f08a3c', shadow: '#e7cf9f', glass: '#e8384a', clay: '#4a7dff', lowpoly: '#4f9e6c', rangoli: '#d8453b', cozy: '#c88748', sky: '#2b3d7a' };
const TRY = {
  mountains: 'Click the sky for the eagle. Click the snow for an avalanche.',
  ink: 'Click the paper and a drop of ink soaks in. Cranes cross now and then.',
  wash: 'Click and a bloom of the season’s colour spreads.',
  koi: 'Click the water to feed the koi, or click a koi and it leaps. Hold still and they gather.',
  paper: 'Move the pointer and the paper layers shift. Click the sea and dolphins leap.',
  sand: 'Click a dune and it grows; hold to raise a peak. Each minute’s sand falls onto the dunes.',
  ferroclock: 'Press and hold near the pool to pull the fluid up. The pointer is a magnet.',
  clockwork: 'Click an animal and it opens. Click a wheel to spin it, or hold to wind the spring.',
  plush: 'Click a knitted animal and it answers in its own voice.',
  dotcity: 'Click the road and the car hops. Click the sky for a firework.',
  tinycity: 'Click a building to pour colour over it. Click a car, a person or a pool.',
  silhouette: 'Click an animal and it answers: a stag bellows, a wolf howls, a lion roars.',
  shadow: 'Click for a gust that shakes the branch.',
  glass: 'Click the fruit: the orange peels, the pomegranate scatters its seeds, the corn pops.',
  clay: 'Click a whale and it sings and leaps. Click the water to draw a fish.',
  lowpoly: 'Click its animals, water and fires. Click the trees for birds.',
  rangoli: 'Click the television, the radio, the handpump or anyone at all. Each answers in its own way.',
  cozy: 'Stroke the cat, switch the lamp, stop the record.',
  sky: 'Click a star and the telescope turns to it. Hold the sky and time runs.',
};
const tabs = $('#tabs'), gPanel = $('#gallery-panel'), galleryPoster = $('#gallery-poster'), galleryNext = $('#gallery-next'), mini = $('.mini'), galleryClock = $('#gallery-clock');
let galleryId = 'koi';
tabs.innerHTML = SCENES.map(s => `<button class="tab" role="tab" id="tab-${s.id}" data-id="${s.id}" aria-selected="false" aria-controls="gallery-panel" tabindex="-1" title="${s.name}" style="--c:${DOT[s.id] || '#888'}"><span class="dot" aria-hidden="true"></span><span class="t-name">${s.name}</span></button>`).join('')
  + '<button class="tab surprise" type="button" data-id="random" tabindex="-1"><span class="dot" aria-hidden="true"></span><span class="t-name">Surprise me</span></button>';
// a hover card under a tab, as a browser shows one: the scene's picture, its name and its line
(() => {
  const card = document.createElement('div');
  card.className = 'hovercard'; card.setAttribute('aria-hidden', 'true'); card.hidden = true;
  $('.gallery-window').append(card);
  let shown = null;
  tabs.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest('.tab'), s = t && byId[t.dataset.id];
    if (!s || shown === s.id) return;
    shown = s.id;
    card.innerHTML = `<img src="${poster(s.id, hour)}" alt=""><b>${esc(s.name)}</b><span>${s.live ? 'Live' : 'Painted'} · ${esc(s.line.split(/;\s*/)[0])}</span>`;
    const w = card.parentElement.getBoundingClientRect(), r = t.getBoundingClientRect();
    card.style.left = `${Math.max(8, Math.min(w.width - 268, r.left - w.left))}px`;
    card.hidden = false;
  });
  tabs.addEventListener('pointerleave', () => { shown = null; card.hidden = true; });
  tabs.addEventListener('click', () => { shown = null; card.hidden = true; });
})();
// back and forward in the address bar, and the arrows on the scene: the previous and the next scene
const stepScene = (d, from) => { const i = SCENES.findIndex(s => s.id === galleryId); selectScene(SCENES[(i + d + SCENES.length) % SCENES.length].id, { from, dir: d }); };
$('#scene-back').addEventListener('click', e => stepScene(-1, e.currentTarget));
$('#scene-fwd').addEventListener('click', e => stepScene(1, e.currentTarget));
$('#scene-prev').addEventListener('click', e => stepScene(-1, e.currentTarget));
$('#scene-next').addEventListener('click', e => stepScene(1, e.currentTarget));
function setGalleryPoster() {
  const s = byId[galleryId];
  galleryPoster.src = poster(galleryId, hour);
  galleryPoster.alt = `${s.name}, at ${hour}`;
  galleryPoster.classList.toggle('drift', !s.live && !reduced);
  mini.classList.toggle('dark', s.tone(hour) === 'dark');
}
function wipeTo(id, from, dir = 1) {
  const src = poster(id, hour);
  if (reduced) { setGalleryPoster(); return; }
  // the scenes are cards on a wheel: a later one turns in from the right, an earlier one from the left
  const swept = fx.ok && play(gPanel, capture(gPanel), picture(src), { kind: 'roto', pivot: 'wheel', dir });
  if (swept) { setGalleryPoster(); return swept; }
  // without WebGL: it opens from the tab that was clicked, as the hero opened from its sun
  if (!from) { setGalleryPoster(); return; }
  const tr = from.getBoundingClientRect(), vr = gPanel.getBoundingClientRect();
  galleryNext.style.setProperty('--wx', `${(((tr.left + tr.width / 2) - vr.left) / vr.width * 100).toFixed(1)}%`);
  galleryNext.hidden = true;
  galleryNext.src = src;
  const show = () => {
    if (galleryNext.getAttribute('src') !== src) return;
    galleryNext.hidden = false;
    galleryNext.style.animation = 'none'; void galleryNext.offsetWidth; galleryNext.style.animation = '';
  };
  (galleryNext.decode?.() ?? Promise.resolve()).then(show, show);
  galleryNext.onanimationend = () => { if (galleryNext.getAttribute('src') === src) { setGalleryPoster(); galleryNext.hidden = true; } };
}
function selectScene(id, { focus = false, from = null, auto: byAuto = false, dir = 0 } = {}) {
  const surprise = id === 'random';
  if (surprise) { const others = SCENES.filter(s => s.id !== galleryId); id = others[Math.floor(Math.random() * others.length)].id; }
  const first = !galleryPoster.getAttribute('src');
  if (!first && !byAuto) autoHold();   // someone chose: let them look before the window moves on
  if (id === galleryId && !first) return;
  const was = SCENES.findIndex(s => s.id === galleryId);
  galleryId = id;
  const s = byId[id], i = SCENES.indexOf(s);
  for (const t of $$('.tab', tabs)) { const on = t.dataset.id === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; }
  const tab = $(`#tab-${id}`);
  tabs.scrollTo({ left: tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });   // never scrolls the page
  if (focus) tab.focus({ preventScroll: true });
  gPanel.setAttribute('aria-labelledby', tab.id);
  $('#cap-index').innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b>/ ${SCENES.length}`;
  $('#cap-name').textContent = s.name;
  const tag = $('#cap-tag'); tag.textContent = s.live ? 'Live' : 'Painted'; tag.classList.toggle('live', s.live);
  $('#cap-line').textContent = s.line.split(/;\s*/)[0].replace(/^./, c => c.toUpperCase()) + '.';
  $('#cap-try').textContent = TRY[id];
  $('#gallery-url').textContent = `New Tab · ${s.name}`;
  dress(galleryClock, id);
  mini.classList.toggle('hide', WRITES.includes(id));
  mini.classList.toggle('dark', s.tone(hour) === 'dark');
  const swept = first ? setGalleryPoster() : wipeTo(id, from || tab, dir || (i >= was ? 1 : -1));
  refreshAfter('gallery', swept);
  if (byAuto || first) autoArm();
}

// The window plays on its own while it's on screen and left alone: the next scene every few seconds, the tab showing
// filling a bar until then. Pointing at it, clicking in it or choosing a tab holds it; it starts again after a while.
const AUTO = 8000;
const autoplay = { timer: 0, rest: 0, seen: false, hover: false, held: 0 };
const autoOn = () => autoplay.seen && !autoplay.hover && Date.now() >= autoplay.held && !reduced && !document.hidden;
function autoArm() {
  clearTimeout(autoplay.timer);
  tabs.classList.remove('auto');
  if (!autoOn()) return;
  void tabs.offsetWidth;                              // restart the bar under the tab showing
  tabs.classList.add('auto');
  autoplay.timer = setTimeout(() => {
    if (!autoOn()) { autoArm(); return; }
    const i = SCENES.findIndex(s => s.id === galleryId);
    selectScene(SCENES[(i + 1) % SCENES.length].id, { auto: true, dir: 1 });
  }, AUTO);
}
function autoHold(ms = 20000) {
  autoplay.held = Date.now() + ms;
  clearTimeout(autoplay.rest);
  autoplay.rest = setTimeout(autoArm, ms + 50);
  autoArm();
}
tabs.style.setProperty('--auto', `${AUTO}ms`);
tabs.addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) selectScene(t.dataset.id, { from: t }); });
tabs.addEventListener('pointerover', e => { const id = e.target.closest?.('.tab')?.dataset.id; if (id && byId[id]) new Image().src = poster(id, hour); });   // ready before the click
tabs.addEventListener('keydown', e => {
  const all = $$('.tab', tabs), i = all.indexOf(document.activeElement);
  if (i < 0) return;
  const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : null;
  if (n == null) return;
  e.preventDefault();
  const next = all[(n + all.length) % all.length];
  if (next.dataset.id === 'random') { next.focus(); return; }
  selectScene(next.dataset.id, { focus: true, from: next });
});
(() => {   // swipe the window on touch
  let x0 = null, y0 = 0;
  gPanel.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  gPanel.addEventListener('touchend', e => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;
    const i = SCENES.findIndex(s => s.id === galleryId), d = dx < 0 ? 1 : -1;
    selectScene(SCENES[(i + d + SCENES.length) % SCENES.length].id, { dir: d });
  }, { passive: true });
})();
stage.add('gallery', gPanel, () => ({ id: galleryId, look: { ...here, time: hour, u: uFor(hour), wx: 'clear' } }), {
  clockRect: () => {
    const q = galleryClock.getBoundingClientRect(); if (galleryId !== 'sand' && galleryId !== 'tinycity') return q;
    const cap = parseFloat(getComputedStyle(galleryClock).fontSize) * 0.72;   // the sand and the pools fill the figures themselves, not their line
    return { left: q.left, top: q.top + (q.height - cap) / 2, width: q.width, height: cap };
  },
  onLive: () => { galleryPoster.classList.remove('drift'); },
});
(() => {
  const win = $('.gallery-window');
  new IntersectionObserver(es => { autoplay.seen = es[es.length - 1].isIntersecting; autoArm(); }, { threshold: 0.5 }).observe(win);
  win.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { autoplay.hover = true; autoArm(); } });
  win.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { autoplay.hover = false; autoArm(); } });
  gPanel.addEventListener('pointerdown', () => autoHold());
  document.addEventListener('visibilitychange', autoArm);
})();
selectScene('koi');

// ---------- 14:00 the clock dresses for the scene ----------
const FACES = [
  { name: 'Mincho', font: 'Clock Mincho', weight: 500, track: '0', scenes: ['ink', 'koi'], bg: 'koi-day' },
  { name: 'Doto', font: 'Clock Doto', weight: 800, track: '.02em', scenes: ['dotcity'], bg: 'dotcity-night' },
  { name: 'Cormorant Garamond', font: 'Clock Cormorant', weight: 500, track: '0', scenes: ['wash', 'shadow', 'clockwork'], bg: 'wash-dawn' },
  { name: 'Fraunces', font: 'Clock Fraunces', weight: 400, track: '-.01em', scenes: ['cozy'], bg: 'cozy-dusk' },
  { name: 'Fredoka', font: 'Clock Fredoka', weight: 500, track: '0', scenes: ['plush', 'tinycity'], bg: 'plush-day' },
  { name: 'Chakra Petch', font: 'Clock Chakra Petch', weight: 500, track: '0', scenes: ['lowpoly'], bg: 'lowpoly-dawn' },
  { name: 'Amatic', font: 'Clock Amatic', weight: 700, track: '.02em', scenes: ['rangoli'], bg: 'rangoli-day', size: 1.22 },
  { name: 'Jost', font: 'Clock Jost', weight: 300, track: '0', scenes: ['paper', 'silhouette'], bg: 'silhouette-dusk' },
  { name: 'Jost Hairline', font: 'Clock Jost', weight: 200, track: '.01em', scenes: ['clay', 'sky'], bg: 'clay-night' },
];
// Scrolling through the section changes the face, and when the scrolling stops the faces go on changing by
// themselves; either way each melts into the next: two layers, one blurring out as the other blurs in, and the #morph
// filter cutting their alpha back to a hard edge, so the digits look like liquid changing shape and never fade away.
// The dots choose a face; the one showing fills until the next.
const CYCLE = 2800, MORPH = 900, SCROLL_REST = 2500;
const faces = { el: $('.faces'), pin: $('.faces-pin'), a: $('#fc-a'), b: $('#fc-b'), dots: $('#faces-dots'), i: 0, want: 0, bgs: [], raf: 0, timer: 0, on: false, scrollK: -1, scrolledAt: 0 };
faces.dots.style.setProperty('--cycle', `${CYCLE}ms`);
faces.dots.innerHTML = FACES.map((f, k) => `<button type="button" aria-label="${f.name}, the clock of ${f.scenes.map(id => byId[id].name).join(' and ')}" aria-current="${k === 0}"></button>`).join('');
function facesBg() {
  if (faces.bgs.length) return;
  faces.bgs = FACES.map(f => { const i = document.createElement('i'); i.style.backgroundImage = `url(img/posters/${f.bg}.jpg)`; $('#faces-bg').append(i); return i; });
  faces.bgs[faces.i]?.classList.add('on');
}
function dressFace(el, f) {
  Object.assign(el.style, { fontFamily: `'${f.font}', var(--clock)`, fontWeight: f.weight, letterSpacing: f.track, fontSize: f.size ? `min(${30 * f.size}vw, ${46 * f.size}vh)` : '' });
}
function faceShown(k) {   // the label, the colours behind and the dots follow the face
  const f = FACES[k];
  $('#faces-face').textContent = f.name;
  $('#faces-scenes').textContent = f.scenes.map(id => byId[id].name).join(', ');
  faces.bgs.forEach((b, j) => b.classList.toggle('on', j === k));
  $$('button', faces.dots).forEach((d, j) => { d.setAttribute('aria-current', String(j === k)); if (j === k) { d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; } });
}
function morphTo(k) {
  if (k === faces.i || faces.raf) return;
  const to = FACES[k];
  faceShown(k);
  if (reduced) { dressFace(faces.a, to); faces.i = k; return; }
  dressFace(faces.b, to);
  faces.b.textContent = faces.a.textContent;
  const t0 = performance.now(), blur = x => (x <= 0.001 ? 100 : Math.min(8 / x - 8, 100));
  const step = now => {
    const m = Math.min(1, (now - t0) / MORPH), e = m < 0.5 ? 2 * m * m : 1 - (2 - 2 * m) ** 2 / 2;
    faces.b.style.filter = `blur(${blur(e).toFixed(2)}px)`; faces.b.style.opacity = (e ** 0.4).toFixed(3);
    faces.a.style.filter = `blur(${blur(1 - e).toFixed(2)}px)`; faces.a.style.opacity = ((1 - e) ** 0.4).toFixed(3);
    if (m < 1) { faces.raf = requestAnimationFrame(step); return; }
    // the new face becomes the resting layer; if the scroll has moved on meanwhile, melt on to where it is now
    faces.raf = 0; faces.i = k;
    dressFace(faces.a, to); faces.a.textContent = faces.b.textContent;
    faces.a.style.filter = ''; faces.a.style.opacity = ''; faces.b.style.filter = ''; faces.b.style.opacity = '0';
    if (faces.want !== k) morphTo(faces.want);
  };
  faces.raf = requestAnimationFrame(step);
}
const goFace = k => { faces.want = k; if (!faces.raf) morphTo(k); };
function cycleFaces(on) {
  faces.on = on;
  clearInterval(faces.timer);
  faces.dots.classList.toggle('paused', !on || reduced);
  if (on && !reduced) faces.timer = setInterval(() => { if (Date.now() - faces.scrolledAt > SCROLL_REST) goFace((faces.i + 1) % FACES.length); }, CYCLE);
}
function facesMoved() {   // the scroll's place in the section picks the face
  if (reduced) return;
  const r = faces.el.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const k = Math.min(FACES.length - 1, Math.floor(clamp(-r.top / Math.max(1, r.height - innerHeight)) * FACES.length));
  if (k === faces.scrollK) return;
  faces.scrollK = k; faces.scrolledAt = Date.now();
  goFace(k); cycleFaces(faces.on);
}
faces.dots.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  faces.scrolledAt = Date.now();
  goFace($$('button', faces.dots).indexOf(b));
  cycleFaces(faces.on);   // the face chosen gets a full turn
});
new IntersectionObserver(es => cycleFaces(es[es.length - 1].isIntersecting), { threshold: 0.55 }).observe(faces.pin);
dressFace(faces.a, FACES[0]);
faceShown(0);

// ---------- 22:00 the real stars ----------
(() => {
  const night = sky.time === 'night', tonight = new Date();
  if (!night) { tonight.setHours(22, 0, 0, 0); if (tonight < new Date()) tonight.setDate(tonight.getDate() + 1); }
  const lit = Math.round((sky.moon?.lit ?? 0) * 100);
  const moon = lit < 3 ? 'a new moon' : lit > 97 ? 'a full moon' : `the moon ${lit}% lit, ${sky.moon?.waxing ? 'waxing' : 'waning'}`;
  $('#sky-when').textContent = night ? `Over you, now · ${moon}` : `Over you, tonight at ${clockText(tonight)} · ${moon}`;
  stage.add('sky', $('.sky .stage'), () => ({ id: 'sky', look: { ...sky, time: 'night', u: 0.5, wx: 'clear', at: night ? Date.now() : tonight.getTime() } }));
})();

// ---------- 23:30 rain on the glass; 05:40 dawn again ----------
stage.add('sound', $('.sound .stage'), () => ({ id: 'cozy', look: { ...sky, time: 'night', u: 0.5, wx: 'rain' } }));
stage.add('final', $('.final .stage'), () => ({ id: 'lowpoly', look: { ...sky, time: 'dawn', u: 0.55, wx: 'clear' } }));

// ---------- 01:00 the real new tab, in a frame ----------
(() => {
  const frame = $('#real-frame'), toast = $('#real-toast');
  let hide = 0;
  const say = text => { toast.textContent = text; toast.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => toast.classList.remove('on'), 3200); };
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow || e.data?.tab !== 'search') return;
    say(`In your own new tab, this searches “${String(e.data.text).slice(0, 60)}” with your search engine.`);
  });
  $('.real-window .viewport').style.backgroundImage = `url(${poster('wash', sky.time)})`;   // the frame's scene, until it's running
  frame.addEventListener('load', () => {
    setTimeout(() => frame.classList.add('on'), 400);
    try {
      frame.contentDocument.addEventListener('click', e => {
        const a = e.target.closest?.('a[href]');
        if (!a || !/^https?:/.test(a.href) || new URL(a.href).origin === location.origin) return;
        e.preventDefault();
        say(`In your own new tab, this opens ${new URL(a.href).hostname.replace(/^www\./, '')}.`);
      }, true);
    } catch {}
  });
  // load it when it's nearly in view; hide it when it's far away, so its scene stops drawing
  const io = new IntersectionObserver(es => {
    const near = es[es.length - 1].isIntersecting;
    if (near && !frame.getAttribute('src')) frame.src = 'kit/app/tab.html';
    frame.style.visibility = near ? '' : 'hidden';
  }, { rootMargin: '25% 0px' });
  io.observe($('.real-window'));
})();

// ---------- 03:00 the quiet hours ----------
// Scrolling plays it one beat at a time, each line arriving out of the dark as the last one recedes: three words, two
// promises, what this page knows about you (worked out here, and kept here), and the last line as the first light
// comes up for dawn. With reduced motion it is a plain column.
const quiet = { el: $('.quiet'), beats: $$('.q-stage > *'), at: [0, 0.11, 0.22, 0.34, 0.48, 0.62, 0.84], beat: -1 };
function ledger() {
  let lang = navigator.language || 'unknown';
  try { lang = new Intl.DisplayNames([navigator.language], { type: 'language' }).of(navigator.language) || lang; } catch {}
  const rows = [
    ['Time zone', Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown'],
    ['Local time', new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })],
    ['Language', lang],
    ['Screen', `${screen.width} × ${screen.height}`],
    ['Your sky', `${sky.time}, the moon ${Math.round((sky.moon?.lit ?? 0) * 100)}% lit`],
  ];
  if (place) rows.push(['You wandered to', `${place.name}, ${place.country}`]);
  $('#ledger').innerHTML = rows.map(([k, v], i) => `<dt style="--i:${i}">${esc(k)}</dt><dd style="--i:${i}">${esc(v)}</dd>`).join('');
}
function quietMoved() {
  if (reduced) return;
  const r = quiet.el.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
  let b = 0;
  quiet.at.forEach((t, k) => { if (p >= t) b = k; });
  if (b === quiet.beat) return;
  if (b === 4) ledger();   // freshly, a beat before it shows: the time now, and the place wandered to
  quiet.beat = b; quiet.el.dataset.beat = b;
  quiet.beats.forEach((el, k) => { el.classList.toggle('now', k === b); el.classList.toggle('past', k < b); });
  $$('.q-beats i').forEach((t, k) => t.classList.toggle('on', k <= b));
}
if (!reduced) { quiet.el.classList.add('staged'); $('.q-beats').innerHTML = quiet.at.map(() => '<i></i>').join(''); }
ledger();

// ---------- install ----------
(() => {
  const browser = detectBrowser(), mac = /Mac/.test(navigator.platform || navigator.userAgent);
  let away = false;
  const sheet = $('#after'), title = $('#after-title'), note = $('#after-note');
  const open = (head, text, keys = false) => {
    title.innerHTML = `<b>${head}</b>` + (keys ? ` <span class="keys"><kbd>${mac ? '⌘' : 'Ctrl'}</kbd><kbd>T</kbd></span>` : '');
    note.textContent = text; sheet.hidden = false;
  };
  for (const a of $$('[data-cta]')) {
    const it = installFor(browser, a.dataset.cta);
    a.textContent = a.dataset.cta === 'sticky' ? it.short : it.label;
    if (it.live) { a.href = it.href; a.rel = 'noopener'; a.addEventListener('click', () => { away = true; }); }
    else {
      a.href = '#get';
      a.addEventListener('click', e => {
        if (a.dataset.cta === 'final' || it.note) e.preventDefault();
        if (it.note) open(it.label + '.', it.note);
        else if (a.dataset.cta === 'final') open('Almost here.', `Just Another Tab is on its way to ${browser === 'firefox' ? 'Firefox Add-ons' : browser === 'edge' ? 'Edge Add-ons' : 'the Chrome Web Store'}. Keep this page and come back soon.`);
      });
    }
  }
  if (browser === 'safari' || browser === 'mobile') $('#final-note').textContent = 'For Chrome, Edge, Brave, Arc and Firefox on a computer.';
  document.addEventListener('visibilitychange', () => { if (!document.hidden && away) { away = false; open('Then open a new tab.', 'Your first one will look like your sky.', true); } });
  $('#after-close').addEventListener('click', () => { sheet.hidden = true; });
  $('#year').textContent = new Date().getFullYear();
})();

// ---------- the footer's wordmark, as wide as the page ----------
function fitMark() {
  const m = $('.foot-mark'), w = m.parentElement.clientWidth - parseFloat(getComputedStyle(m.parentElement).paddingLeft) * 2;
  m.style.setProperty('--fm', '100px');
  const natural = m.scrollWidth;
  if (natural > 0) m.style.setProperty('--fm', `${Math.max(36, Math.floor(100 * w / natural * 0.995))}px`);
}
document.fonts?.ready.then(fitMark);
fitMark();

// ---------- the loop: scroll and resize ----------
let queued = false;
function frame() {
  queued = false;
  chrome();
  windows();
  dayMoved();
  facesMoved();
  quietMoved();
  stage.pick();
  showTrick();
}
const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { sizeDay(); fitMark(); stage.current?.ctrl?.resize(); onScroll(); });
// load the day's frames and the faces' colours a screen before they're needed
const near = new IntersectionObserver(es => {
  for (const e of es) if (e.isIntersecting) { if (e.target === day.el) { loadFrames(); sizeDay(); } else facesBg(); near.unobserve(e.target); }
}, { rootMargin: '120% 0px' });
near.observe(day.el); near.observe(faces.el);
sizeDay();
frame();
window.__jat = true;
