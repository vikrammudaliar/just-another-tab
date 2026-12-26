# Builds the preview page of the changed themes: the real new tab, with only these themes, and a panel of controls.
import re,shutil,sys,pathlib
src,out=map(pathlib.Path,sys.argv[1:3]); IDS='ferroclock lowpoly shadow mountains paper dotcity wash glass'.split()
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
};
boot();"""); (out/'src/main.js').write_text(m)
h=(src/'newtab.html').read_text()
h=h.replace('<title>New Tab</title>','''<title>Improved scenes preview</title>
  <meta name="claude:search" content="A live preview of eight improved new-tab scenes: a ferrofluid clock that glows at night, a polygon forest with a land for each season, shadows on a wall, misty peaks, a paper lighthouse, a city of dots, a watercolour lake and a glass garden. Pick a scene, season, time and weather, click things in it, or call up a rare sighting.">
  <style>
  #try{position:fixed;left:20px;top:92px;z-index:50;width:178px;display:grid;gap:8px;padding:12px;border-radius:16px;background:#141a28d9;color:#fff;font:500 13px/1.3 Inter,system-ui,sans-serif}
  #try label{display:grid;gap:3px}#try select,#try button{font:inherit;font-size:16px;min-height:40px;width:100%;padding:0 10px;color:#fff;background:#2b3448;border:0;border-radius:10px;cursor:pointer}
  #try option{background:#2b3448;color:#fff}#try :focus-visible{outline:2px solid #8ec8ff;outline-offset:2px}
  #try.shut{width:auto;padding:0;background:none}#try.shut>:not(#hide){display:none}#try.shut #hide{padding:0 14px;background:#141a28d9}
  @media(max-width:760px){#try{top:auto;bottom:150px;left:12px;width:164px}}
  </style>''')
h=h.replace('</body>','''<form id="try">
    <label>Scene<select id="p-theme"></select></label>
    <label>Season<select id="p-season"><option value="cool">Winter, India</option><option value="spring">Spring, India</option><option value="hot">Summer, India</option><option value="monsoon">Monsoon</option><option value="postmonsoon">Post-monsoon</option><option value="winter">Winter</option><option value="plum">Plum blossom</option><option value="sakura">Cherry blossom</option><option value="summer">Summer</option><option value="autumn" selected>Autumn</option></select></label>
    <label>Time<select id="p-time"><option value="dawn">Dawn</option><option value="day">Day</option><option value="dusk">Dusk</option><option value="night" selected>Night</option></select></label>
    <label>Weather<select id="p-wx"><option value="clear">Clear</option><option value="cloudy">Cloudy</option><option value="fog">Fog</option><option value="haze">Haze</option><option value="dust">Dust</option><option value="rain">Rain</option><option value="snow">Snow</option><option value="storm">Storm</option></select></label>
    <button type="button" id="rare">Rare sighting</button>
    <button type="button" id="hide" aria-expanded="true">Hide this panel</button>
  </form>
  <script type="module" src="preview.js"></script>
</body>''')
(out/'index.html').write_text(h)
(out/'preview.js').write_text('''// The panel: a scene, a season, an hour and the weather for the new tab behind it.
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
''')
