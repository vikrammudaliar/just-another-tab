import sys,shutil,os
root=sys.argv[1]; tests=len(sys.argv)>2
def ed(f,*prs):
    p=root+'/'+f; s=open(p).read()
    for a,b in prs:
        assert s.count(a)==1,(f,s.count(a),a[:70]); s=s.replace(a,b)
    open(p,'w').write(s)
here=os.path.dirname(os.path.abspath(__file__))
shutil.copyfile(here+'/power.js',root+'/src/power.js')
if tests: shutil.copyfile(here+'/power.test.js',root+'/test/power.test.js')

ed('src/animate.js',
("    canvas.width = Math.round(geom.vw * geom.dpr); canvas.height = Math.round(geom.vh * geom.dpr);\n    canvas.style.width = geom.vw + 'px'; canvas.style.height = geom.vh + 'px';\n", ""),
("    this.stop();\n    if (motion && !document.hidden) this.start(); else this.frame(0, true);\n", "    this.stop();\n    // nothing of its own to draw over this scene, now or later: no canvas and no loop\n    if ((this.idle = this.nothing())) { canvas.width = canvas.height = 0; return; }\n    canvas.width = Math.round(geom.vw * geom.dpr); canvas.height = Math.round(geom.vh * geom.dpr);\n    canvas.style.width = geom.vw + 'px'; canvas.style.height = geom.vh + 'px';\n    if (motion && !document.hidden) this.start(); else this.frame(0, true);\n"),
("  reset() {\n","  /** Whether the state just set up leaves this canvas empty for good (most live scenes: their engine draws everything). */\n  nothing() {\n    const p = this.p;\n    return !p.magic && !p.anchors.water && this.nextFlock === Infinity && this.nextFlash === Infinity\n      && ![this.rain, this.snow, this.petals, this.flies, this.grit, this.billows, this.glints, this.falls, this.plumes].some(a => a.length);\n  }\n\n  reset() {\n"),
("  start() {\n    if (this.raf) return;","  start() {\n    if (this.raf || this.idle) return;"),
)

ed('src/scene.js',
("    const engine = new Engine(canvas, { ...painting.place, clockRect: hooks.clockRect, baseTop: hooks.baseTop });\n",
 "    const engine = new Engine(canvas, { ...painting.place, clockRect: hooks.clockRect, baseTop: hooks.baseTop });\n    if (hooks.size < engine.budget) { view.full = engine.budget; engine.budget = hooks.size; engine.resize(); }   // this computer needs a smaller picture\n    view.full ??= engine.budget;\n"),
("    view.live = el._live = engine;\n",
 "    view.live = el._live = engine;\n    canvas.addEventListener('webglcontextlost', () => hooks.lost?.(view, canvas));\n"),
("/** Keeps a live engine in step",
 """/**
 * Lets go of a live scene's engine and the graphics memory it holds, leaving a picture of its last moment in its place:
 * browsers keep only about sixteen WebGL scenes alive over all tabs, and drop the oldest beyond that.
 */
export function restScene(view) {
  const { el, live } = view, canvas = el.querySelector('canvas.live'), snap = document.createElement('canvas');
  const w = canvas?.width || 1, h = canvas?.height || 1, k = Math.min(1, 1440 / w);
  snap.width = Math.max(1, Math.round(w * k)); snap.height = Math.max(1, Math.round(h * k));
  try { live.render(); snap.getContext('2d').drawImage(canvas, 0, 0, snap.width, snap.height); } catch { /* its graphics are gone already: an empty picture */ }
  live.destroy(); view.live = el._live = null;
  if (!canvas) return;
  snap.className = 'layer resting'; snap.style.cssText = canvas.style.cssText;
  canvas.replaceWith(snap); canvas.width = canvas.height = 0;
}

/** Keeps a live engine in step"""),
)

ed('src/main.js',
("tuneLive } from './scene.js';","tuneLive, restScene } from './scene.js';\nimport { Power } from './power.js';"),
("let settings, reading = null, current = null, building = null,","let settings, reading = null, current = null, building = null, buildingKey = null,"),
("const motionOn = () => settings.motion && !reducedMotion.matches && !still;",
 "const power = new Power();\nconst saving = () => power.slow && !settings.fullMotion;   // a slow computer keeps still, unless Motion was turned on by hand since\nconst motionOn = () => settings.motion && !reducedMotion.matches && !still && !saving();"),
("ownClock: !!live?.ownsClock, floorTone","ownClock: !!live?.ownsClock || !!resting?.ownsClock, floorTone"),
("function shine(st) {",
"""/* ---------- a live scene in a hidden tab: after a while it lets go of its engine and graphics, and comes back when you do ---------- */

const REST_AFTER = 30000, CROWD = 6;   // rest after this long out of sight, or once this many newer scenes have started
let asleep = false, resting = null, restTimer = 0, newer = 0, rebuiltAt = -1e9;
const crowd = globalThis.BroadcastChannel ? new BroadcastChannel('just-another-tab') : null;
crowd?.addEventListener('message', () => { if (document.hidden && ++newer >= CROWD) rest(); });

function rest() {
  clearTimeout(restTimer);
  if (!document.hidden || asleep) return;
  if (building && buildingKey) { restTimer = setTimeout(rest, 2000); return; }   // still being put together
  if (!current?.view.live) return;
  keepSize();
  resting = { ownsClock: !!current.view.live.ownsClock };
  asleep = true;
  restScene(current.view);
  current = null;
}

// remembers the smaller picture a scene settled for, for the next tab
function keepSize() {
  const v = current?.view;
  if (v?.live?.budget < v?.full) power.keep(current.theme, v.live.budget);
}

// the browser took a scene's graphics away: when nobody is looking, rest; otherwise, unless it gives them back, start again
function lost(view, canvas) {
  if (current?.view !== view) return;
  if (document.hidden) { rest(); return; }
  let back = false; canvas.addEventListener('webglcontextrestored', () => { back = true; }, { once: true });
  setTimeout(() => {
    if (back || current?.view !== view || performance.now() - rebuiltAt < 10000) return;
    if (document.hidden) { rest(); return; }
    rebuiltAt = performance.now(); resting = { ownsClock: !!view.live?.ownsClock }; restScene(view); current = null; update();
  }, 1200);
}

function onVisibility() {
  clearTimeout(restTimer); newer = 0;
  if (document.hidden) { power.unwatch(); keepSize(); restTimer = setTimeout(rest, REST_AFTER); return; }
  asleep = false;
  power.watch(update);
  update();
}

function shine(st) {"""),
("async function paint(st, { instant = false } = {}) {\n","async function paint(st, { instant = false } = {}) {\n  if (asleep) return;\n"),
("  const token = Symbol(); building = token;\n  const stage = $('#stage'), old = [...stage.children];\n",
"""  if (building && buildingKey === key) return;   // it is on its way
  // a tab opened out of sight (a restored window, say) waits to be looked at before it starts a live scene
  if (document.hidden && themeOf(st.theme).kind === 'live') {
    asleep = true; dress(paintFor(st, geometry(innerWidth, innerHeight)), st); document.body.classList.add('ready');
    return;
  }
  const token = Symbol(); building = token; buildingKey = key;
  const stage = $('#stage'), old = [...stage.children], waking = !!resting;
"""),
("    hooks: { clockRect,","    hooks: { size: power.size(st.theme), lost, clockRect,"),
("      if (building !== token) { el._live?.destroy(); el.remove(); return; }\n","      if (building !== token) { el._live?.destroy(); el.remove(); return; }\n      buildingKey = null; resting = null;\n"),
("instant ? '0s' : old.length ? '2.4s'","instant ? '0s' : waking ? '0.6s' : old.length ? '2.4s'"),
("instant ? 0 : 2600);","instant ? 0 : waking ? 900 : 2600);"),
("      current = { key, wkey, painting, geom, view, theme: st.theme };\n","      current = { key, wkey, painting, geom, view, theme: st.theme };\n      if (view.live) crowd?.postMessage('live');\n"),
("  document.body.classList.toggle('motion', motionOn());\n  if (building === token) {","  if (building === token) {"),
("  renderText(st);\n  details?.refresh();","  document.body.classList.toggle('motion', motionOn());\n  renderText(st);\n  details?.refresh();"),
("  settings = await loadSettings();\n","  [settings] = await Promise.all([loadSettings(), power.read()]);\n"),
("    settings = { ...settings, ...patch };\n    if ('sound'","    if ('motion' in patch) patch = { ...patch, fullMotion: patch.motion && power.slow };\n    settings = { ...settings, ...patch };\n    if ('sound'"),
("  panel = mountSettings($('#settings-root'), {\n    get: () => settings,","  panel = mountSettings($('#settings-root'), {\n    get: () => ({ ...settings, motion: settings.motion && !saving(), saving: settings.motion && saving() }),"),
("  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });","  document.addEventListener('visibilitychange', () => { onVisibility(); if (!document.hidden) tick(); });\n  addEventListener('pagehide', keepSize);\n  if (document.hidden) restTimer = setTimeout(rest, REST_AFTER); else if (motionOn()) power.watch(update);"),
)
ed('src/main.js',("  power.watch(update);\n  update();\n","  if (motionOn()) power.watch(update);\n  update();\n"))

ed('src/settings.js',
("    const vol = panel.querySelector('input[data-key=volume]');","    panel.querySelector('input[data-key=motion]').closest('.r').querySelector('small').textContent = s.saving ? 'Off to spare this computer; turn on to see it move' : 'Rain, snow, petals, mist';\n    const vol = panel.querySelector('input[data-key=volume]');"),
)
ed('src/store.js',("  sound: false, ","  fullMotion: false,     // motion turned on by hand on a computer found to be slow (src/power.js)\n  sound: false, "))

ed('src/themes/sand/engine.js',
("  resize() {\n","  resize() {\n    this.budget ??= 4 * 4.2e6;   // pixels in the picture: fewer on a computer that cannot keep up\n"),
("const dpr = Math.min(2, devicePixelRatio || 1), cw","const dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw"),
("      this.last = now;\n      this.step(Math.min(dt, 0.05)); this.render();","      this.last = now; this.slow = dt > 1 / 22 ? (this.slow || 0) + 1 : Math.max(0, (this.slow || 0) - 1);\n      if (this.slow > 24 && this.budget > 6e5) { this.budget = Math.max(5e5, this.canvas.width * this.canvas.height * 0.7); this.slow = 0; this.resize(); }\n      this.step(Math.min(dt, 0.05)); this.render();"),
)
ed('src/themes/paper/engine.js',
("  resize() {\n","  resize() {\n    this.budget ??= 1.7e7;   // pixels in the picture: fewer on a computer that cannot keep up\n"),
("const k = Math.min(1.5, devicePixelRatio || 1), cw","const k = Math.min(1.5, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw"),
("      this.last = now; this.frame++;\n","      this.last = now; this.frame++; this.late = dt > 1 / 7 ? (this.late || 0) + 1 : Math.max(0, (this.late || 0) - 1);\n      if (this.late > 10 && this.budget > 6e5) { this.budget = Math.max(5e5, this.canvas.width * this.canvas.height * 0.6); this.late = 0; this.resize(); }\n"),
)
