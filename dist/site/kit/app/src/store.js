// Settings and the last weather reading, kept in extension storage (or localStorage when opened as a plain page).

import { DEFAULT_THEME } from './themes/index.js';

const ext = globalThis.browser?.storage ? globalThis.browser : globalThis.chrome?.storage ? globalThis.chrome : null;

export const DEFAULTS = {
  theme: DEFAULT_THEME,  // the scene: the id of one of the installed themes (src/themes), or 'random' for a new one in each tab
  units: 'C',            // 'C' or 'F'
  clock: '24',           // '12' or '24'
  seasons: 'auto',       // which calendar of seasons: 'auto' (by location), 'temperate' or 'indian'
  motion: true,          // animate rain, snow, petals, mist and the boat
  fullMotion: false,     // motion turned on by hand on a computer found to be slow (src/power.js)
  pace: 'full',          // with motion on: 'full' or 'gentle' (fewer frames, and rest when left alone: src/doze.js)
  batterySaver: true,    // gentle by itself while the computer runs on its battery
  sound: false,          // ambient sound: the scene's own, with the weather's
  volume: 0.6,           // 0..1
  location: null,        // { name, lat, lon } once chosen
  showSearch: true,      // the "Search or wander" box
  showShortcuts: true,   // the shortcuts along the bottom
  clearView: false,      // only the painting
  shortcuts: [
    { name: 'Mail', url: 'https://mail.google.com/' },
    { name: 'Calendar', url: 'https://calendar.google.com/' },
    { name: 'Notes', url: 'https://keep.google.com/' },
  ],
};

export async function load(key, fallback = null) {
  try {
    if (ext) { const out = await ext.storage.local.get(key); return out[key] ?? fallback; }
    const raw = localStorage.getItem('just-another-tab:' + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

export async function save(key, value) {
  try {
    if (ext) await ext.storage.local.set({ [key]: value });
    else localStorage.setItem('just-another-tab:' + key, JSON.stringify(value));
  } catch { /* private windows and blocked storage: settings simply do not persist */ }
}

export async function loadSettings() {
  return { ...DEFAULTS, ...(await load('settings', {})) };
}

/** Other tabs share settings and weather readings through storage; fn(key, newValue) hears about them. */
export function onExternalChange(fn) {
  ext?.storage?.onChanged?.addListener((changes, area) => { if (area === 'local') for (const k of Object.keys(changes)) fn(k, changes[k].newValue); });
}
