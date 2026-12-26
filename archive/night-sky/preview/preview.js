// The panel: a season, an hour, the weather and a rare sighting for the new tab behind it.
import { SIGHTS } from './src/themes/sky/sights.js';
const $ = id => document.getElementById(id), keys = ['season', 'time', 'wx'], hot = window.claude?.hot;
const read = () => Object.fromEntries(keys.map(k => [k, $('p-' + k).value]));
// only what can be seen at this hour and in this weather
const offer = () => { const { time, wx, season } = read(), fine = wx === 'clear', c = { time, wx, night: time === 'night', day: time === 'day', fine, wet: ['rain', 'snow', 'storm'].includes(wx), snow: season === 'winter' || wx === 'snow', sun: true }, was = $('p-rare').value; $('p-rare').replaceChildren(...Object.entries(SIGHTS).filter(([, s]) => s.when(c)).map(([id, s]) => new Option(s.name, id))); if (SIGHTS[was]?.when(c)) $('p-rare').value = was; };
const show = () => { offer(); return window.tab.show({ theme: 'sky', ...read() }); };
const begin = kept => { for (const k of keys) { if (kept?.[k]) $('p-' + k).value = kept[k]; $('p-' + k).addEventListener('change', show); } const wait = () => (window.__tabReady ? show() : setTimeout(wait, 30)); wait(); };
hot?.snapshot?.(read); if (hot?.ready) hot.ready(begin); else begin();
$('try').addEventListener('submit', e => e.preventDefault());
$('rare').addEventListener('click', () => { window.tab.sight($('p-rare').value); $('hide').click(); });   // out of the way of what comes
$('scope').addEventListener('click', () => { window.tab.live()?.peer(); $('hide').click(); });
$('hide').addEventListener('click', () => { const shut = $('try').classList.toggle('shut'); $('hide').textContent = shut ? 'Show the panel' : 'Hide this panel'; $('hide').setAttribute('aria-expanded', !shut); });
// out of the way of what the telescope shows, once the scene itself is clicked
addEventListener('pointerdown', e => { if (!e.target.closest('#try') && !$('try').classList.contains('shut')) $('hide').click(); });
if (innerWidth < 760) $('hide').click();   // on a phone it would cover the picture
