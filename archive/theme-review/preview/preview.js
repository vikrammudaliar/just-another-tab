// The panel: a scene, a season, an hour and the weather for the new tab behind it.
import { THEMES } from './src/themes/index.js';
const $ = id => document.getElementById(id), keys = ['theme', 'season', 'time', 'wx'], hot = window.claude?.hot;
for (const t of THEMES) $('p-theme').add(new Option(t.name, t.id));
const read = () => Object.fromEntries(keys.map(k => [k, $('p-' + k).value]));
const quiet = new Set(['wash']);   // it has no rare sighting of their own here
const show = () => { const v = read(); $('rare').hidden = quiet.has(v.theme); return window.tab.show(v); };
const begin = kept => {
  for (const k of keys) { if (kept?.[k]) $('p-' + k).value = kept[k]; $('p-' + k).addEventListener('change', show); }
  const wait = () => (window.__tabReady ? show() : setTimeout(wait, 30)); wait();
  // the Scenes drawer can change the scene too
  setInterval(() => { const t = window.__tabReady && window.tab.theme(); if (t && t !== $('p-theme').value) { $('p-theme').value = t; $('rare').hidden = quiet.has(t); } }, 500);
};
hot?.snapshot?.(read); if (hot?.ready) hot.ready(begin); else begin();
$('try').addEventListener('submit', e => e.preventDefault());
$('rare').addEventListener('click', () => window.tab.sight());
$('hide').addEventListener('click', () => { const shut = $('try').classList.toggle('shut'); $('hide').textContent = shut ? 'Show the panel' : 'Hide this panel'; $('hide').setAttribute('aria-expanded', !shut); });
