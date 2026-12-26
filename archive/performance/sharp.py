import sys,shutil,os
r=sys.argv[1]+'/'; code_only=len(sys.argv)>2; here=os.path.dirname(os.path.abspath(__file__))
def ed(f,*prs):
    s=open(r+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,s.count(a),a[:70]); s=s.replace(a,b)
    open(r+f,'w').write(s)
shutil.copyfile(here+'/doze.js',r+'src/doze.js')
s=open(r+'src/scene.js').read(); i=s.index('/** Turns a running scene gentle'); j=s.index('/**\n * Lets go of a live scene'); s=s[:i]+s[j:]
s=s.replace("view.full = engine.budget; engine.gentle = view.gentle = !!hooks.gentle;","view.full = engine.budget; engine.gentle = !!hooks.gentle;").replace("   // this computer, or its battery, needs a smaller picture","   // this computer needs a smaller picture"); open(r+'src/scene.js','w').write(s)
ed('src/power.js',("export const GENTLE_PICTURE = 1.3e6;    // and when it is asked to be gentle\n",""),("  size(theme, gentle = false) {","  size(theme) {"),
("const s = this.p.sizes[theme]?.px, most = this.slow ? SMALL_PICTURE : gentle ? GENTLE_PICTURE : null;\n    return most ? Math.min(most, s || Infinity) : s;","const s = this.p.sizes[theme]?.px;\n    return this.slow ? Math.min(SMALL_PICTURE, s || Infinity) : s;"))
ed('src/store.js',("'full' or 'gentle' (fewer frames, a smaller picture)","'full' or 'gentle' (fewer frames, and rest when left alone: src/doze.js)"))
ed('src/main.js',(", easeScene }"," }"),("import { Power, motion","import { Doze, paced, MINUTE } from './doze.js';\nimport { Power, motion"),("if (!v?.gentle && v?.live","if (v?.live"),
("size: power.size(st.theme, gentle())","size: power.size(st.theme)"),
("  if (current) easeScene(current.view, gentle(), power.size(current.theme, gentle()));\n","  if (current?.view.live) current.view.live.gentle = gentle();\n  doze.set(gentle()); doze.stir(MINUTE);\n"),
("function keepSize() {","""function keepSize() {"""),
("/* ---------- a live scene in a hidden tab:","""/* ---------- gentle motion: a scene left alone comes to rest (src/doze.js) ---------- */

const doze = new Doze({
  halt() {
    const e = current?.view.live;
    if (e) { (e.pause || e.halt || e.stop).call(e); e.running = false; }
    weather.stop(); document.body.classList.add('dozing');
  },
  go() {
    document.body.classList.remove('dozing');
    if (!motionOn()) return;
    current?.view.live?.start();
    if (!document.hidden) weather.start();
  },
  busy() {   // something passing by; some scenes keep it in a helper
    const e = current?.view.live, r = e?.rare;
    return !!((r && 'now' in r ? r.now : r) || e?.life?.rare || e?.astir);
  },
});
weather.speed = () => doze.speed;
for (const kind of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'focus']) addEventListener(kind, () => doze.stir(), { passive: true });

/* ---------- a live scene in a hidden tab:"""),
("  asleep = false;\n  if (motionOn()) power.watch","  asleep = false; doze.stir();\n  if (motionOn()) power.watch"),
("      if (view.live) crowd?.postMessage('live');\n","      if (view.live) { paced(view.live, doze); crowd?.postMessage('live'); }\n      doze.stir();\n"),
)
ed('src/animate.js',("      this.frame(Math.min(dt, 0.1));","      this.frame(Math.min(dt, 0.1) * (this.speed?.() ?? 1));"))
ed('src/settings.js',("'Fewer frames and a smaller picture: easier on the battery, the fans and older computers.'","'Just as sharp. The scene comes to rest when you leave it alone, and moves again at a touch.'"))
ed('styles/newtab.css',(".gentle .layer, .gentle .loop .track { animation-play-state: paused; }   /* the clouds wait: moving them redraws the whole window */",".dozing .layer, .dozing .loop .track { animation-play-state: paused; }   /* gentle motion, left alone: the clouds rest too */"))
T='src/themes/'
ed(T+'koi/engine.js',("if (this.settled || this.gentle) return;","if (this.settled) return;"),("if (gap > 0.028) this.late","if (gap > (this.gentle ? 0.05 : 0.028)) this.late"))
ed(T+'tinycity/engine.js',("this.settled || this.gentle ||","this.settled ||"),("if (gap > 0.028) this.slow++","if (gap > (this.gentle ? 0.05 : 0.028)) this.slow++"))
ed(T+'rangoli/engine.js',("this.settled || this.gentle ||","this.settled ||"),("if (gap > 0.045) this.slow++","if (gap > (this.gentle ? 0.055 : 0.045)) this.slow++"))
ed(T+'clockwork/engine.js',("if (!this.gentle && this.seen < 100","if (this.seen < 100"),("this.slow / 75 > 23 &&","this.slow / 75 > (this.gentle ? 45 : 23) &&"))
ed(T+'shadow/engine.js',("  stepVisitor(dt) {","  /** A rare sighting on its way past: gentle motion waits for it before coming to rest. */\n  get astir() { return !!VISITORS[this.visitor?.kind]?.rare; }\n\n  stepVisitor(dt) {"))
ed(T+'sand/engine.js',("  thunder() { this.flashV = 1;","  /** Figures still forming, or a rare sighting on its way past: gentle motion waits for them before coming to rest. */\n  get astir() { return !!(this.caravan || this.mirage || this.tornado || this.meteors.length) || this.grains.some(gr => gr.state !== 'rest'); }\n  thunder() { this.flashV = 1;"))
if not code_only:
    r8="never draw more than about 30 frames a second, and do not take that for a slow computer |"
    ed(T+'README.md',(r8,r8+"\n| `rare`, `astir` | optional: something is under way that should not be cut short; gentle motion waits for it before the scene comes to rest (src/doze.js), by slowing `step(dt)` or `tick(dt)` and then calling `pause()`, `halt()` or `stop()` |"))
    shutil.copyfile(here+'/doze.test.js',r+'test/doze.test.js')
    ed('test/power.test.js',("SMALL_PICTURE, GENTLE_PICTURE","SMALL_PICTURE"),("  const w = new Power(); w.p = fresh(null); assert.equal(w.size('koi', true), GENTLE_PICTURE); assert.equal(w.size('koi'), undefined);\n",""))
    ed('README.md',("Gentle (30 frames a second at most, a smaller picture, the painted scenes' clouds at rest)","Gentle (as sharp as Full, 30 frames a second at most, and the scene comes to rest after twenty seconds untouched, moving again at a touch and for a moment each minute)"),("src/power.js          ","src/doze.js           gentle motion: easing a scene to rest when it is left alone, and waking it\nsrc/power.js          "))
    ed('TESTING.md',("Gentle keeps every scene moving, a little softer;","Gentle is as sharp as Full; leave the mouse alone for twenty seconds and the scene slows to a stop, move it and the scene carries on, and each minute it stirs for a few seconds;"))
