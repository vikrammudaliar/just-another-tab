// The page's layout: the name and the weather along the top; the clock, the date and "Search or wander" in the
// middle; the scene, the shortcuts and the view controls along the bottom. It is built once and the minute tick only
// changes its text, so nothing you are typing is ever lost.

import { classify, go } from './search.js';
import { mountScenes } from './scenes.js';
import { icon, PICKABLE } from './icons.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LOGO = '<svg class="logo" viewBox="0 0 64 26" aria-hidden="true"><path d="M2 23L14 11.5l7 6L33.5 3.5 47 18l5.5-5L62 23"/></svg>';
const MAX_SHORTCUTS = 8;

export function formatClock(date, clock) {
  const h = date.getHours(), m = String(date.getMinutes()).padStart(2, '0');
  if (clock === '24') return { main: String(h).padStart(2, '0') + ':' + m, suffix: '' };
  return { main: ((h + 11) % 12 + 1) + ':' + m, suffix: h < 12 ? 'am' : 'pm' };
}

// well-known places and the icon each wears; the first match wins, so the narrower ones come first
const KNOWN = [
  [/music\.youtube|spotify|music\.apple|soundcloud|gaana|jiosaavn|bandcamp|tidal\.com/, 'music'],
  [/mail|outlook\.(live|office)|proton\.me|fastmail|hey\.com/, 'mail'],
  [/calendar|cal\.com/, 'calendar'],
  [/keep\.google|notion|notes|evernote|obsidian|bear\.app|onenote/, 'notebook-pen'],
  [/todoist|ticktick|things|to-?do/, 'list-todo'],
  [/trello|jira|asana|linear\.app|monday\.com|clickup/, 'square-kanban'],
  [/docs\.google|word|office\.com|dropbox\.com\/paper|quip/, 'file-text'],
  [/drive\.google|dropbox|onedrive|icloud|box\.com/, 'cloud'],
  [/photos\.google|flickr|unsplash|pinterest/, 'image'],
  [/maps|openstreetmap|waze/, 'map'],
  [/github/, 'github'], [/gitlab/, 'gitlab'], [/figma/, 'figma'], [/youtube|youtu\.be/, 'youtube'],
  [/twitter|\bx\.com/, 'twitter'], [/instagram/, 'instagram'], [/facebook/, 'facebook'], [/linkedin/, 'linkedin'], [/slack/, 'slack'], [/twitch/, 'twitch'],
  [/netflix|primevideo|hotstar|disneyplus|hulu|max\.com|mubi|letterboxd|imdb/, 'clapperboard'],
  [/claude\.ai|chatgpt|openai|gemini|perplexity|copilot/, 'sparkles'],
  [/meet\.google|zoom\.us|teams\.(microsoft|live)/, 'video'],
  [/whatsapp|telegram|messenger|discord|signal/, 'message-circle'],
  [/reddit|news\.ycombinator|lobste\.rs/, 'messages-square'],
  [/news|nytimes|theguardian|bbc\.|reuters|thehindu|medium\.com|substack/, 'newspaper'],
  [/wikipedia|goodreads|kindle|archive\.org/, 'book-open'],
  [/stackoverflow|codepen|replit|leetcode|developer\.|mdn|devdocs/, 'code'],
  [/amazon|flipkart|ebay|etsy|aliexpress|myntra|shop/, 'shopping-cart'],
  [/bank|hdfc|icici|chase|paypal/, 'landmark'],
  [/finance|tradingview|zerodha|groww|robinhood|coinbase/, 'chart-line'],
  [/coursera|udemy|khanacademy|edx|duolingo|classroom\.google/, 'graduation-cap'],
  [/airbnb|booking\.com|skyscanner|makemytrip|expedia|flights/, 'plane'],
  [/swiggy|zomato|ubereats|doordash|deliveroo|recipe/, 'utensils'],
  [/translate/, 'globe'],
];

/** The Lucide icon a well-known place wears; null for the rest, which get their first letter. */
export function iconFor(url, name = '') {
  const s = (url + ' ' + name).toLowerCase();
  return KNOWN.find(([re]) => re.test(s))?.[1] || null;
}
/** What a shortcut wears: the icon picked for it, else the one its address suggests; null means its first letter. */
const wears = sc => (sc.icon === 'letter' ? null : sc.icon || iconFor(sc.url, sc.name));
const letter = name => esc((name || '?').trim().charAt(0).toUpperCase() || '?');

const isTyping = el => el && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));

/**
 * @param {HTMLElement} root the #app element
 * @param {{get: () => object, set: (patch) => void, shown: () => string, openSettings: (section?: string) => void, toggleSound: () => void, endPreview: () => void}} api
 */
export function mountUI(root, api) {
  root.innerHTML = `
    <header class="top">
      <div class="brand">${LOGO}<span>just another tab</span></div>
      <div class="corner">
        <button class="place" type="button" data-details="place"></button>
        <span class="divider" aria-hidden="true"></span>
        <button class="icon-btn speaker" type="button" aria-pressed="false" aria-label="Ambient sound">${icon('volume-2', 'ic on')}${icon('volume-x', 'ic off')}</button>
        <button class="icon-btn gear" type="button" aria-label="Settings" aria-expanded="false" aria-controls="panel">${icon('settings')}</button>
      </div>
    </header>
    <main class="center">
      <div class="time" aria-live="off"></div>
      <div class="date"></div>
      <form class="search" role="search" autocomplete="off">
        ${icon('search')}
        <input type="text" name="q" placeholder="Search or wander" aria-label="Search the web or type an address" spellcheck="false" autocapitalize="off">
        <kbd title="Press / to search">/</kbd>
      </form>
    </main>
    <footer class="bottom">
      <div class="scene-label"><i class="dot" aria-hidden="true"></i><div><b class="scene-name"></b><small class="status"></small></div></div>
      <nav class="shortcuts" aria-label="Shortcuts"></nav>
      <div class="views">
        <button class="link-btn clear-btn" type="button"></button>
        <button class="link-btn scenes-btn" type="button" data-open-scenes aria-controls="scenes">Scenes ${icon('arrow-up-right', 'ic arrow')}</button>
      </div>
    </footer>
    <div class="scenes-root"></div>
    <form class="add-form" hidden aria-labelledby="add-title">
      <h4 id="add-title">Add a shortcut</h4>
      <label>Name<input name="name" type="text" maxlength="24" placeholder="Maps" autocomplete="off"></label>
      <label>Address<input name="url" type="text" placeholder="maps.google.com" autocomplete="off" spellcheck="false" required></label>
      <p class="err" hidden>That doesn't look like an address.</p>
      <fieldset class="picker">
        <legend>Icon <small>Icons by <a href="https://lucide.dev/" target="_blank" rel="noopener noreferrer">Lucide</a></small></legend>
        <input class="find" type="search" placeholder="Find an icon" aria-label="Find an icon" autocomplete="off" spellcheck="false">
        <div class="icons" role="group" aria-label="Icons">
          <button type="button" data-icon="letter" title="First letter" aria-label="First letter" aria-pressed="false"><span class="mono" aria-hidden="true">M</span></button>
          ${PICKABLE.map(([n, label]) => '<button type="button" data-icon="' + n + '" title="' + label + '" aria-label="' + label + '" aria-pressed="false">' + icon(n) + '</button>').join('')}
        </div>
      </fieldset>
      <div class="row"><button type="button" class="btn ghost" data-cancel>Cancel</button><button type="submit" class="btn" data-save>Add</button></div>
    </form>`;
  const $ = s => root.querySelector(s);
  const input = $('.search input'), addForm = $('.add-form'), nav = $('.shortcuts');
  const scenes = mountScenes($('.scenes-root'), api);

  /* search: / to focus, Enter to go, Escape to clear */
  $('.search').addEventListener('submit', e => { e.preventDefault(); go(input.value); });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)) { e.preventDefault(); if (api.get().clearView) api.set({ clearView: false }); input.focus(); }
    if (e.key === 'Escape' && document.activeElement === input) { input.value = ''; input.blur(); }
  });

  /* the corner and the view controls */
  $('.gear').addEventListener('click', () => api.openSettings());
  $('.speaker').addEventListener('click', () => api.toggleSound());
  $('.place').addEventListener('click', () => { if (!api.get().location) api.openSettings('location'); });
  $('.clear-btn').addEventListener('click', () => api.set({ clearView: !api.get().clearView }));
  $('.scenes-btn').addEventListener('click', () => scenes.toggle());
  root.addEventListener('click', e => {
    if (e.target.closest('[data-end-preview]')) api.endPreview();
    if (e.target.closest('[data-set-location]')) api.openSettings('location');
  });

  /* shortcuts: plain links; hover shows edit and remove; Add (or edit) opens a small form with an icon picker */
  const renderShortcuts = () => {
    const list = api.get().shortcuts || [];
    nav.innerHTML = list.map((s, i) => {
      const ic = wears(s);
      return '<div class="sc"><a href="' + esc(s.url) + '">' + (ic ? icon(ic) : '<span class="mono" aria-hidden="true">' + letter(s.name) + '</span>') + '<span class="label">' + esc(s.name) + '</span></a>' +
        '<button class="edit" type="button" data-edit="' + i + '" aria-label="Edit ' + esc(s.name) + '" title="Edit">' + icon('pencil') + '</button>' +
        '<button class="rm" type="button" data-rm="' + i + '" aria-label="Remove ' + esc(s.name) + '" title="Remove">' + icon('x') + '</button></div>';
    }).join('') + (list.length < MAX_SHORTCUTS ? '<div class="sc"><button class="add" type="button" aria-expanded="false">' + icon('plus') + '<span class="label">Add</span></button></div>' : '');
  };
  // the form: editing is the index of the shortcut being changed (null when adding); chosen is the icon picked, or null
  // to follow the address (mail for a mail address and so on)
  let editing = null, chosen = null, opener = null;
  const picker = addForm.querySelector('.icons'), find = addForm.querySelector('.find');
  const guess = () => { const q = classify(addForm.elements.url.value); return iconFor(q?.kind === 'url' ? q.url : addForm.elements.url.value, addForm.elements.name.value) || 'letter'; };
  const showPick = () => {
    const on = chosen || guess();
    picker.querySelector('.mono').textContent = (addForm.elements.name.value.trim() || addForm.elements.url.value.replace(/^\w+:\/\/(www\.)?/, '').trim() || 'M').charAt(0).toUpperCase();
    picker.querySelectorAll('[data-icon]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.icon === on)));
  };
  const closeAdd = () => { addForm.hidden = true; opener?.setAttribute('aria-expanded', 'false'); opener = null; };
  const openForm = (anchor, i) => {
    const r = anchor.getBoundingClientRect(), sc = i == null ? null : api.get().shortcuts[i];
    addForm.reset(); find.value = ''; filter();
    editing = i; chosen = sc?.icon || null;
    addForm.querySelector('h4').textContent = sc ? 'Edit shortcut' : 'Add a shortcut';
    addForm.querySelector('[data-save]').textContent = sc ? 'Save' : 'Add';
    if (sc) { addForm.elements.name.value = sc.name; addForm.elements.url.value = sc.url; }
    addForm.querySelector('.err').hidden = true; addForm.hidden = false;
    addForm.style.left = Math.max(12, Math.min(innerWidth - addForm.offsetWidth - 12, r.left + r.width / 2 - addForm.offsetWidth / 2)) + 'px';
    addForm.style.bottom = innerHeight - r.top + 12 + 'px';
    showPick(); picker.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
    opener = anchor; anchor.setAttribute('aria-expanded', 'true'); addForm.elements.name.focus();
  };
  const filter = () => {
    const q = find.value.trim().toLowerCase();
    picker.querySelectorAll('[data-icon]').forEach(b => { b.hidden = !!q && !(b.title + ' ' + b.dataset.icon).toLowerCase().includes(q); });
  };
  nav.addEventListener('click', e => {
    const rm = e.target.closest('[data-rm]'), ed = e.target.closest('[data-edit]'), add = e.target.closest('.add');
    if (rm) { const list = [...(api.get().shortcuts || [])]; list.splice(+rm.dataset.rm, 1); api.set({ shortcuts: list }); closeAdd(); return; }
    const anchor = ed?.closest('.sc') || add;
    if (!anchor) return;
    if (!addForm.hidden && opener === anchor) { closeAdd(); return; }
    closeAdd(); openForm(anchor, ed ? +ed.dataset.edit : null);
  });
  addForm.addEventListener('input', e => { if (e.target === find) filter(); else showPick(); });
  find.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); picker.querySelector('[data-icon]:not([hidden])')?.click(); } });
  picker.addEventListener('click', e => { const b = e.target.closest('[data-icon]'); if (b) { chosen = b.dataset.icon; showPick(); } });
  addForm.addEventListener('submit', e => {
    e.preventDefault();
    const q = classify(addForm.elements.url.value);
    if (!q || q.kind !== 'url') { addForm.querySelector('.err').hidden = false; return; }
    const name = addForm.elements.name.value.trim() || new URL(q.url).hostname.replace(/^www\./, '').split('.')[0].replace(/^./, c => c.toUpperCase());
    const sc = { name, url: q.url, ...(chosen ? { icon: chosen } : {}) }, list = [...(api.get().shortcuts || [])];
    if (editing == null) list.push(sc); else list[editing] = sc;
    api.set({ shortcuts: list });
    closeAdd();
  });
  addForm.querySelector('[data-cancel]').addEventListener('click', closeAdd);
  document.addEventListener('pointerdown', e => { if (!addForm.hidden && !addForm.contains(e.target) && !e.target.closest('.add, .edit')) closeAdd(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !addForm.hidden) closeAdd(); });

  let lastShortcuts = '';
  return {
    scenes,
    /**
     * @param {{now: Date, settings: object, tone: string, sceneName: string, place: {name: string, temp: number|null, live?: boolean}|null,
     *   status: {kind: 'live'|'preview'|'guess', text: string}, soundState: string, shuffled?: boolean, ownClock?: boolean, floorTone?: 'light',
     *   clock?: {font?: string, weight?: number, track?: string, size?: number}}} v
     *   floorTone: the bottom row's lettering when the scene under it is darker than the rest (a pool of ferrofluid)
     *   clock: the scene's clock face (a family from styles/newtab.css, its weight, letter spacing and size)
     */
    update(v) {
      const s = v.settings, { main, suffix } = formatClock(v.now, s.clock);
      root.className = 'app tone-' + v.tone + (s.clearView ? ' clear' : '') + (s.showSearch === false ? ' no-search' : '') + (s.showShortcuts === false ? ' no-shortcuts' : '') + (v.ownClock ? ' own-clock' : '') + (v.floorTone ? ' floor-' + v.floorTone : '');
      $('.time').innerHTML = esc(main) + (suffix ? '<small>' + suffix + '</small>' : '');
      // the scene's clock face, if it has one
      const c = v.clock || {};
      for (const [k, val] of [['--clock-font', c.font ? `'${c.font}', var(--sans)` : ''], ['--clock-weight', c.weight], ['--clock-track', c.track], ['--clock-size', c.size]]) if (val) root.style.setProperty(k, String(val)); else root.style.removeProperty(k);
      $('.date').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(v.now);
      $('.place').innerHTML = v.place ? icon(v.place.live ? 'navigation' : 'map-pin', 'ic pin') + '<span>' + esc(v.place.name) + '</span>' + (v.place.temp != null ? ' <span class="deg">' + esc(v.place.temp) + '°</span>' : '') : icon('map-pin', 'ic pin') + '<span class="muted">Set location</span>';
      $('.place').setAttribute('aria-label', v.place ? v.place.name + (v.place.temp != null ? ', ' + v.place.temp + ' degrees' : '') + '. Details' : 'Set your location');
      $('.scene-name').innerHTML = esc(v.sceneName) + (v.shuffled ? '<span class="shuffled" title="Surprise me: a different scene in every new tab">' + icon('shuffle') + '</span>' : '');
      $('.status').innerHTML = v.status.kind === 'preview' ? esc(v.status.text) + ' · <button type="button" class="inline" data-end-preview>Back to live</button>'
        : v.status.kind === 'guess' ? esc(v.status.text) + ' · <button type="button" class="inline" data-set-location>Set location</button>' : esc(v.status.text);
      $('.dot').classList.toggle('live', v.status.kind === 'live');
      $('.clear-btn').textContent = s.clearView ? 'Show clock' : 'Clear view';
      const sp = $('.speaker');
      sp.setAttribute('aria-pressed', String(!!s.sound));
      sp.classList.toggle('waiting', !!s.sound && v.soundState === 'waiting');
      sp.title = !s.sound ? 'Turn on ambient sound' : v.soundState === 'waiting' ? 'Click anywhere on the page to start the sound' : 'Turn off ambient sound';
      const sc = JSON.stringify(s.shortcuts || []);
      if (sc !== lastShortcuts) { lastShortcuts = sc; renderShortcuts(); }
      scenes.refresh();
    },
  };
}
