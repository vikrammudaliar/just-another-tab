# Builds the tabs website: the page (web/) with the extension's released new tab beside it (kit/app), and a small bridge
# so the page can change its scene and pause it.
#   python3 build.py <web folder> <released app folder> <empty out folder> [--preview]
import shutil,sys,pathlib,subprocess
web,app,out=map(pathlib.Path,sys.argv[1:4]); preview='--preview' in sys.argv
if out.exists() and any(out.iterdir()): sys.exit('the out folder is not empty')
shutil.copytree(web,out,dirs_exist_ok=True)
shutil.copytree(app,out/'kit/app',ignore=shutil.ignore_patterns('*.test.js','*.md','tab.html'))
def swap(text,a,b):
    assert text.count(a)==1,(text.count(a),a)
    return text.replace(a,b)
k=out/'kit/app'
s=swap((k/'src/main.js').read_text(),'\nboot();','''
// the website's bridge
addEventListener('message', e => {
  const m = e.source === parent && e.data?.jat, live = current?.view.live; if (!m) return;
  if (m.show) { forcedTheme = null; const { theme, ...look } = m.show; preview = { time: null, wx: null, season: null, ...look }; if (settings.theme !== theme) settings = { ...settings, theme }; update(); }
  if (m.hold === true) { live?.stop(); weather.stop(); }
  if (m.hold === false && live) tuneLive(current.view, { ...current.painting.look, u: last.light.u }, motionOn());
  if (m.run === false) { live?.stop(); weather.stop(); ambience.set(false); }
  if (m.run && live) { tuneLive(current.view, { ...current.painting.look, u: last.light.u }, motionOn()); ambience.set(settings.sound, settings.volume); }
});
boot().then(() => parent.postMessage({ tab: 'ready' }, '*'));''')
s=swap(s,"settings = { ...settings, ...patch };","settings = { ...settings, ...patch };\n    if (patch.theme) parent.postMessage({ tab: 'scene', theme: patch.theme === RANDOM ? drawn : patch.theme }, '*');")
s=swap(s,"const forcedTheme = pick(","let forcedTheme = pick(")
s=swap(s,"const isPreview = () => ","const isPreview = () => false && ")   # the page picks the hour, so the tab need not say so
(k/'src/tab.js').write_text(s)
p=k/'src/search.js'; t=p.read_text(); assert 'location.assign(q.url)' in t
p.write_text(t.replace('location.assign(q.url)',"parent.postMessage({ tab: 'away' }, '*')"))
# the page needs only the scenes' names, faces and tones, not the scenes
js="import {THEMES as T,toneFor as f} from '"+(k/'src/themes/index.js').resolve().as_uri()+"';console.log(JSON.stringify(T.map(({id,name,kind,clock})=>({id,name,kind,clock,tone:Object.fromEntries(['dawn','day','dusk','night'].map(t=>[t,f(id,t)]))}))))"
(out/'js/scenes.js').write_text('export const THEMES = '+subprocess.run(['node','--input-type=module','-e',js],check=True,capture_output=True,text=True).stdout.strip()+';\n')
t=swap((k/'newtab.html').read_text(),'src/main.js','src/tab.js')
t=swap(t,'</title>','''</title>
  <script>
    // drawn a little finer than one to one and no more: beside the page's own work, twice as fine is too much
    { const d = devicePixelRatio || 1; Object.defineProperty(window, 'devicePixelRatio', { get: () => Math.min(1.5, d) }); }
    // searches and links would leave the page: tell it instead
    // the demonstration does not slow down on battery unless the visitor asks it to
    try { const k = 'just-another-tab:settings', s = JSON.parse(localStorage.getItem(k) || '{}'); if (s.batterySaver === undefined) localStorage.setItem(k, JSON.stringify({ ...s, batterySaver: false })); } catch { /* no storage: the defaults do */ }
    window.chrome = { search: { query: () => parent.postMessage({ tab: 'away' }, '*') } };
    addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a) { e.preventDefault(); e.stopImmediatePropagation(); parent.postMessage({ tab: 'away' }, '*'); } }, true);
    addEventListener('keydown', e => { if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.('input,textarea,[contenteditable]')) parent.postMessage({ tab: 'another' }, '*'); });
  </script>''')
(k/'tab.html').write_text(t)
if preview:
    p=out/'index.html'; p.write_text(swap(p.read_text(),'<html lang="en">','<html lang="en" data-preview>'))
n=[f for f in out.rglob('*') if f.is_file()]
print(len(n),'files',round(sum(f.stat().st_size for f in n)/1048576,1),'MB')
