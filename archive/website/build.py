# Builds the website: the page (web/), and the extension's released new tab beside it (kit/app), with a small bridge so
# the page can change its scene, call up a rare sighting and pause it.
#   python3 build.py <web folder> <released app folder> <empty out folder> [--preview]
import shutil,sys,pathlib
web,app,out=map(pathlib.Path,sys.argv[1:4]); preview='--preview' in sys.argv
if out.exists() and any(out.iterdir()): sys.exit('the out folder is not empty')
shutil.copytree(web,out,dirs_exist_ok=True)
shutil.copytree(app,out/'kit/app',ignore=shutil.ignore_patterns('*.test.js','*.md','tab.html'))
def swap(text,a,b):
    assert text.count(a)==1,a
    return text.replace(a,b)
k=out/'kit/app'
(k/'src/tab.js').write_text(swap((k/'src/main.js').read_text(),'\nboot();','''
// the website's bridge
addEventListener('message', e => {
  const m = e.source === parent && e.data?.jat, live = current?.view.live; if (!m) return;
  if (m.show) { const { theme, ...look } = m.show; preview = { time: null, wx: null, season: null, ...look }; if (settings.theme !== theme) settings = { ...settings, theme }; update(); }
  if (m.sight) live?.sight?.(...(last.theme === 'silhouette' ? [undefined, true] : []));
  if ('sound' in m) { ambience.on = m.sound; if (settings.sound !== m.sound) { settings = { ...settings, sound: m.sound }; if (last) renderText(last); } }
  if (m.run === false) { live?.stop(); weather.stop(); }
  if (m.run && live) tuneLive(current.view, { ...current.painting.look, u: last.light.u }, motionOn());
});
// its sounds are played by the page, which has one switch for all of them
const send = (tab, m) => parent.postMessage({ tab, ...m }, '*');
Object.assign(ambience, {
  set(on) { if (on !== this.on && (on || this.on)) send('sound', { on }); this.on = on; },
  update: ({ wx, heavy, time, season, sounds }) => send('mood', { mood: { wx, heavy, time, season, sounds } }),
  cue: (...cue) => send('cue', { cue: [cue[0], cue[1] ?? 0.5, cue[2] ?? 1] }), thunder: () => send('thunder'),
});
Object.defineProperty(ambience, 'state', { get() { return this.on ? 'playing' : 'off'; } });
boot().then(() => parent.postMessage({ tab: 'ready' }, '*'));'''))
t=(k/'newtab.html').read_text()
t=swap(t,'src/main.js','src/tab.js')
t=swap(t,'</title>','''</title>
  <script>
    // searches and links would leave the page: tell it instead
    window.chrome = { search: { query: () => parent.postMessage({ tab: 'away' }, '*') } };
    addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a) { e.preventDefault(); e.stopImmediatePropagation(); parent.postMessage({ tab: 'away' }, '*'); } }, true);
  </script>''')
(k/'tab.html').write_text(t)
# the address only sets the first scene; after that the page chooses
s=(k/'src/tab.js').read_text()
s=swap(s,"const forcedTheme = pick(","let forcedTheme = pick(")
s=swap(s,"if (m.show) {","if (m.show) { forcedTheme = null;")
(k/'src/tab.js').write_text(s)
if preview:
    p=out/'index.html'; p.write_text(swap(p.read_text(),'<html lang="en">','<html lang="en" data-preview>'))
n=[f for f in out.rglob('*') if f.is_file()]
print(len(n),'files',round(sum(f.stat().st_size for f in n)/1048576,1),'MB')
