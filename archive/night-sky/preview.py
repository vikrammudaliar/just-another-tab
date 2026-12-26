# Builds the preview page of Night sky: the real new tab with only this theme, and a panel of controls.
# python3 preview.py <project folder> <empty out folder>
import re,shutil,sys,pathlib
src,out=map(pathlib.Path,sys.argv[1:3]); IDS='sky'.split()
if out.exists(): shutil.rmtree(out)
out.mkdir(parents=True)
for d in('fonts','styles','icons'): shutil.copytree(src/d,out/d)
(out/'src/themes').mkdir(parents=True)
for f in (src/'src').glob('*.js'): shutil.copy(f,out/'src')
for t in IDS: shutil.copytree(src/'src/themes'/t,out/'src/themes'/t,ignore=shutil.ignore_patterns('*.test.js'))
s=(src/'src/themes/index.js').read_text()
s=re.sub(r"import (\w+) from '\./(\w+)/theme\.js';\n",lambda m:m[0] if m[2] in IDS else '',s)
s=re.sub(r'THEMES = \[.*?\]','THEMES = ['+', '.join(IDS)+']',s); (out/'src/themes/index.js').write_text(s)
m=(src/'src/main.js').read_text(); a="\nboot();"
assert m.count(a)==1
m=m.replace(a,"""
// for the preview's panel
window.tab = {
  show({ theme, ...look }) { preview = { ...look }; panel.refresh(); return settings.theme === theme ? update() : (settings = { ...settings, theme }, update()); },
  theme: () => last?.theme, tone: () => toneFor(last.theme, last.time),
  sight(name) { const v = current?.view, live = v?.live || v?.el?._magic?.life || weather.life; live?.sight?.(name); },
  live: () => current?.view?.live,
};
boot();"""); (out/'src/main.js').write_text(m)
h=(src/'newtab.html').read_text()
h=h.replace('<title>New Tab</title>','''<title>Night sky preview</title>
  <meta name="claude:search" content="A live preview of a new-tab scene: the real night sky, with the Milky Way, constellations, moon and planets, over a mountain lake with a camp, and a bright landscape by day. Pick a season, a time and the weather, click things in it, hold the sky to turn it, look through the telescope or call up a rare sighting.">
  <style>
  #try{position:fixed;right:20px;top:92px;z-index:50;width:178px;display:grid;gap:8px;padding:12px;border-radius:16px;background:#141a28d9;color:#fff;font:500 13px/1.3 Inter,system-ui,sans-serif}
  #try label{display:grid;gap:3px}#try select,#try button{font:inherit;font-size:16px;min-height:40px;width:100%;padding:0 10px;color:#fff;background:#2b3448;border:0;border-radius:10px;cursor:pointer}
  #try option{background:#2b3448;color:#fff}#try :focus-visible{outline:2px solid #8ec8ff;outline-offset:2px}
  #try.shut{width:auto;padding:0;background:none}#try.shut>:not(#hide){display:none}#try.shut #hide{padding:0 14px;background:#141a28d9}
  @media(max-width:760px){#try{top:auto;bottom:190px;right:12px;width:164px}}
  </style>''')
h=h.replace('</body>','''<form id="try">
    <label>Season<select id="p-season"><option value="cool">Winter, India</option><option value="spring">Spring, India</option><option value="hot">Summer, India</option><option value="monsoon">Monsoon</option><option value="postmonsoon">Post-monsoon</option><option value="winter" selected>Winter</option><option value="plum">Plum blossom</option><option value="sakura">Cherry blossom</option><option value="summer">Summer</option><option value="autumn">Autumn</option></select></label>
    <label>Time<select id="p-time"><option value="dawn">Dawn</option><option value="day">Day</option><option value="dusk">Dusk</option><option value="night" selected>Night</option></select></label>
    <label>Weather<select id="p-wx"><option value="clear">Clear</option><option value="cloudy">Cloudy</option><option value="fog">Fog</option><option value="haze">Haze</option><option value="dust">Dust</option><option value="rain">Rain</option><option value="snow">Snow</option><option value="storm">Storm</option></select></label>
    <label>Rare sighting<select id="p-rare"></select></label>
    <button type="button" id="rare">Show it</button>
    <button type="button" id="scope">Use the telescope</button>
    <button type="button" id="hide" aria-expanded="true">Hide this panel</button>
  </form>
  <script type="module" src="preview.js"></script>
</body>''')
(out/'index.html').write_text(h)
(out/'preview.js').write_text('''// The panel: a season, an hour, the weather and a rare sighting for the new tab behind it.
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
''')
