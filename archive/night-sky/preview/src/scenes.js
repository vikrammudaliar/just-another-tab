// The scenes, and the drawer that picks one. The scenes are the installed themes (src/themes), each a plug-in with
// its own folder; the drawer lays them out in one grid, a small mark on the live ones, with Surprise me at the end:
// a different scene in every new tab.

import { THEMES, themeOf, toneFor } from './themes/index.js';
import { icon } from './icons.js';

export const SCENES = THEMES;
export const sceneName = id => themeOf(id).name;
export { toneFor };
/** The setting that picks a scene for each new tab. */
export const RANDOM = 'random';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** A scene for a new tab when the setting is Surprise me: any but the one shown last, so two tabs in a row differ. */
export function shuffleScene(avoid, rnd = Math.random) {
  const pool = SCENES.length > 1 ? SCENES.filter(s => s.id !== avoid) : SCENES;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))].id;
}

export const LIVE_MARK = 'Live: moves and answers your pointer';
const thumb = s => '<span class="thumb"><img src="' + esc(s.thumb) + '" alt="" width="240" height="150" loading="lazy">' + (s.kind === 'live' ? '<i class="badge" title="' + LIVE_MARK + '">' + icon('mouse-pointer-click') + '</i>' : '') + '</span>';
/** A scene's card, as the drawer and the settings show it. */
export const sceneCard = s => '<button type="button" data-scene="' + esc(s.id) + '" aria-pressed="false">' + thumb(s) + '<b>' + esc(s.name) + (s.kind === 'live' ? '<span class="sr">, live</span>' : '') + '</b><small>' + esc(s.line) + '</small></button>';
/** The Surprise me card: four scenes in one frame. */
export const surpriseCard = () => '<button type="button" data-scene="' + RANDOM + '" aria-pressed="false"><span class="thumb mosaic">' +
  SCENES.filter((s, i) => i % 2 === 0).slice(0, 4).map(s => '<img src="' + esc(s.thumb) + '" alt="" width="120" height="75" loading="lazy">').join('') +
  '<i class="badge shuffle">' + icon('shuffle') + '</i></span><b>Surprise me</b><small>A different scene in every new tab</small></button>';

/**
 * @param {HTMLElement} root where the drawer lives
 * @param {{get: () => object, set: (patch) => void, shown: () => string}} api shown: the scene on the page now
 */
export function mountScenes(root, api) {
  root.innerHTML = '<aside class="drawer" id="scenes" hidden aria-label="Scenes"><header><h2>Scenes</h2><button class="close" type="button" aria-label="Close scenes">' + icon('x') + '</button></header>' +
    '<ul class="scene-grid">' + SCENES.map(s => '<li>' + sceneCard(s) + '</li>').join('') + '<li>' + surpriseCard() + '</li></ul>' +
    '<p class="hint"><i class="badge" aria-hidden="true">' + icon('mouse-pointer-click') + '</i>' + LIVE_MARK + '. Every scene follows your time of day, weather and season.</p></aside>';
  const drawer = root.querySelector('.drawer');
  const refresh = () => drawer.querySelectorAll('[data-scene]').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.scene === api.get().theme));
    b.classList.toggle('now', api.get().theme === RANDOM && b.dataset.scene === api.shown?.());   // the one Surprise me drew
  });
  const open = () => { refresh(); drawer.hidden = false; drawer.querySelector('[aria-pressed="true"]')?.focus(); };
  const close = () => { drawer.hidden = true; };
  drawer.querySelector('.close').addEventListener('click', close);
  drawer.addEventListener('click', e => { const b = e.target.closest('[data-scene]'); if (b) { api.set({ theme: b.dataset.scene }); refresh(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) close(); });
  document.addEventListener('pointerdown', e => { if (!drawer.hidden && !drawer.contains(e.target) && !e.target.closest('[data-open-scenes]')) close(); });
  return { open, close, toggle: () => (drawer.hidden ? open() : close()), refresh };
}
