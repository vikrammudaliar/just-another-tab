import sys
r=sys.argv[1]+'/'; code_only=len(sys.argv)>2
def ed(f,*prs):
    s=open(r+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,s.count(a),a[:70]); s=s.replace(a,b)
    open(r+f,'w').write(s)
T='src/themes/'
ed(T+'dotcity/engine.js',("      if (dt < 1 / 61) return;","      if (dt < (this.gentle ? 1 / 31 : 1 / 61)) return;"),("this.slow = dt > 1 / 40 ?","this.slow = dt > (this.gentle ? 1 / 22 : 1 / 40) ?"))
ed(T+'silhouette/engine.js',("const busy = this.rare || this.flocks","const busy = !this.gentle && (this.rare || this.flocks"),("this.motes.length > 0 || this.fall.length > 0;","this.motes.length > 0 || this.fall.length > 0);"))
ed(T+'plush/engine.js',("const busy = this.hearts.length ||","const busy = !this.gentle && (this.hearts.length ||"),("Math.abs(a.sqv) > 0.4), dt =","Math.abs(a.sqv) > 0.4)), dt ="))
ed(T+'lowpoly/engine.js',("const busy = this.waves.length ||","const busy = !this.gentle && (this.waves.length ||"),("this.birds.some(b => b.fast);","this.birds.some(b => b.fast));"))
ed(T+'sand/engine.js',("const busy = this.fall.length ||","const busy = !this.gentle && (this.fall.length ||"),("gr.state !== 'rest'), dt =","gr.state !== 'rest')), dt ="),("(busy ? 1 / 61 : 1 / 41)","(busy ? 1 / 61 : this.gentle ? 1 / 31 : 1 / 41)"))
ed(T+'koi/engine.js',("const busy = this.pellets.length ||","const busy = !this.gentle && (this.pellets.length ||"),("|| !this.settled, gap =","|| !this.settled), gap ="),("  pace(gap) { if (this.settled) return;","  pace(gap) { if (this.settled || this.gentle) return;"))
ed(T+'clay/engine.js',("const brisk = this.busy > 0 ||","const brisk = !this.gentle && (this.busy > 0 ||"),("this.pod.some(a => a.act), dt =","this.pod.some(a => a.act)), dt ="),("(brisk ? 1 / 61 : 1 / 41)","(brisk ? 1 / 61 : this.gentle ? 1 / 31 : 1 / 41)"))
ed(T+'glass/engine.js',("const brisk = this.busy > 0, dt","const brisk = !this.gentle && this.busy > 0, dt"),("(brisk ? 1 / 61 : 1 / 41)","(brisk ? 1 / 61 : this.gentle ? 1 / 31 : 1 / 41)"))
ed(T+'ferroclock/engine.js',("const idle = this.t - this.pointer.lastMove > 8 &&","const idle = this.gentle || this.t - this.pointer.lastMove > 8 &&"))
ed(T+'cozy/engine.js',("const calm = this.ready && this.habits.still && this.cloth.fast < 0.05 && !this.rare;","const calm = this.gentle || this.ready && this.habits.still && this.cloth.fast < 0.05 && !this.rare;"))
ed(T+'sky/engine.js',("busy = this.hand.down ||","busy = !this.gentle && (this.hand.down ||"),("now - this.woke < 4000, goal","now - this.woke < 4000), goal"))
ed(T+'tinycity/engine.js',("goal(now) { return !this.settled","goal(now) { return this.gentle ? 1 / 31 : !this.settled"),("pace(gap) { if (this.settled ||","pace(gap) { if (this.settled || this.gentle ||"))
ed(T+'rangoli/engine.js',("goal(now) { return !this.settled","goal(now) { return this.gentle ? 1 / 31 : !this.settled"),("pace(gap) { if (this.settled ||","pace(gap) { if (this.settled || this.gentle ||"))
ed(T+'clockwork/engine.js',("goal(now) { return this.seen < 100","goal(now) { return this.gentle ? 1 / 31 : this.seen < 100"),("if (this.seen < 100 && gap < 400)","if (!this.gentle && this.seen < 100 && gap < 400)"))

ed('src/scene.js',
("    if (hooks.size < engine.budget) { view.full = engine.budget; engine.budget = hooks.size; engine.resize(); }   // this computer needs a smaller picture\n    view.full ??= engine.budget;\n",
 "    view.full = engine.budget; engine.gentle = view.gentle = !!hooks.gentle;\n    if (hooks.size < engine.budget) { engine.budget = hooks.size; engine.resize(); }   // this computer, or its battery, needs a smaller picture\n"),
("/**\n * Lets go of a live scene's engine",
"""/** Turns a running scene gentle (30 frames a second at most, fewer pixels) or back, in place. */
export function easeScene(view, gentle, size) {
  const e = view.live;
  if (!e || view.gentle === gentle) return;
  e.gentle = view.gentle = gentle;
  const px = Math.min(view.full, size ?? Infinity);
  if (px !== e.budget && !isNaN(px)) { e.budget = px; e.slow = 0; e.resize(); }
}

/**
 * Lets go of a live scene's engine"""))

ed('src/power.js',
("export const SMALL_PICTURE = 8e5;       // pixels in a scene's picture on a slow computer\n",
 "export const SMALL_PICTURE = 8e5;       // pixels in a scene's picture on a slow computer\nexport const GENTLE_PICTURE = 1.3e6;    // and when it is asked to be gentle\n"),
("  /** How many pixels a scene's picture may have here, or undefined for as many as it likes. */\n  size(theme) {\n    const s = this.p.sizes[theme]?.px;\n    return this.slow ? Math.min(SMALL_PICTURE, s || Infinity) : s;\n",
 "  /** How many pixels a scene's picture may have here, or undefined for as many as it likes. */\n  size(theme, gentle = false) {\n    const s = this.p.sizes[theme]?.px, most = this.slow ? SMALL_PICTURE : gentle ? GENTLE_PICTURE : null;\n    return most ? Math.min(most, s || Infinity) : s;\n"),
("  /** Counts frames for a few seconds,",
"""  /** Follows the battery, where the browser shows it (Chromium does, Firefox does not); fn() runs when the plug goes in or out. */
  async followBattery(fn) {
    try {
      const b = await navigator.getBattery?.(); if (!b) return;
      const set = () => { this.unplugged = !b.charging && b.dischargingTime !== 0; };
      set(); b.addEventListener('chargingchange', () => { set(); fn(); });
      if (this.unplugged) fn();
    } catch { /* not told: as if plugged in */ }
  }

  /** Counts frames for a few seconds,"""))
ed('src/store.js',("  sound: false, ","  pace: 'full',          // with motion on: 'full' or 'gentle' (fewer frames, a smaller picture)\n  batterySaver: true,    // gentle by itself while the computer runs on its battery\n  sound: false, "))

ed('src/main.js',
("tuneLive, restScene }","tuneLive, restScene, easeScene }"),
("import { Power } from","import { Power, motionChoice, choiceToSettings } from"),
("const motionOn = () =>","const gentle = () => motionOn() && (settings.pace === 'gentle' || !!(settings.batterySaver && power.unplugged));\nconst motionOn = () =>"),
("  if (v?.live?.budget < v?.full)","  if (!v?.gentle && v?.live?.budget < v?.full)"),
("size: power.size(st.theme), lost,","size: power.size(st.theme, gentle()), gentle: gentle(), lost,"),
("  document.body.classList.toggle('motion', motionOn());\n","  document.body.classList.toggle('motion', motionOn());\n  document.body.classList.toggle('gentle', gentle());\n  if (current) easeScene(current.view, gentle(), power.size(current.theme, gentle()));\n"),
("    if ('motion' in patch) patch = { ...patch, fullMotion: patch.motion && power.slow };\n","    if ('move' in patch) patch = choiceToSettings(patch, power.slow);\n"),
("get: () => ({ ...settings, motion: settings.motion && !saving(), saving: settings.motion && saving() }),",
 "get: () => ({ ...settings, move: motionChoice(settings, saving()), saving: settings.motion && saving(), lessMotion: reducedMotion.matches, onBattery: !!power.unplugged }),"),
("  document.addEventListener('visibilitychange', () => { onVisibility();","  power.followBattery(() => { update(); panel.refresh(); });\n  document.addEventListener('visibilitychange', () => { onVisibility();"))
s=open(r+'src/power.js').read()
s=s.replace("/** What was remembered,","""/** The settings' one choice of motion: 'full', 'gentle' or 'still' (which a slow computer keeps to until told otherwise). */
export const motionChoice = (s, saving = false) => (!s.motion || saving ? 'still' : s.pace === 'gentle' ? 'gentle' : 'full');
/** And what that choice saves; moving on a slow computer has to be asked for by hand. */
export function choiceToSettings({ move, ...rest }, slow = false) {
  return { ...rest, motion: move !== 'still', ...(move !== 'still' && { pace: move }), fullMotion: move !== 'still' && slow };
}

/** What was remembered,""",1); open(r+'src/power.js','w').write(s)

ed('src/settings.js',
("        ${sw('motion', 'wind', 'Motion', '<small>Rain, snow, petals, mist</small>')}\n",""),
("    <section>\n      ${h3('layout-grid', 'On the page')}",
"""    <section>
      ${h3('battery', 'Motion and battery')}
      <div class="group">
        <div class="r">${icon('wind')}<span>Motion</span>${seg('move', [['full', 'Full'], ['gentle', 'Gentle'], ['still', 'Still']])}</div>
        ${navigator.getBattery ? sw('batterySaver', 'battery', 'Save battery', '<small>Gentle by itself while unplugged</small>') : ''}
      </div>
      <p class="hint" data-move-hint></p>
    </section>
    <section>
      ${h3('layout-grid', 'On the page')}"""),
("    panel.querySelector('input[data-key=motion]').closest('.r').querySelector('small').textContent = s.saving ? 'Off to spare this computer; turn on to see it move' : 'Rain, snow, petals, mist';\n",
 """    panel.querySelector('[data-move-hint]').textContent = s.lessMotion ? 'Still, because your system asks for less motion.'
      : s.saving ? 'Still, to spare this computer. Choose Full or Gentle to see it move.'
      : s.move === 'still' ? 'A still picture of the hour, the weather and the season. Uses almost nothing.'
      : s.move === 'gentle' ? 'Fewer frames and a smaller picture: easier on the battery, the fans and older computers.'
      : s.batterySaver && s.onBattery ? 'Gentle for now, because you are on battery.'
      : 'Everything moves as smoothly as it can.';
"""))
ed('src/icons.js',('  "leaf":','  "battery": "<path d=\\"M 22 14 L 22 10\\"/><rect x=\\"2\\" y=\\"6\\" width=\\"16\\" height=\\"12\\" rx=\\"2\\"/>",\n  "leaf":'))
ed('styles/newtab.css',("@media (prefers-reduced-motion: reduce) { .layer,",".gentle .layer, .gentle .loop .track { animation-play-state: paused; }   /* the clouds wait: moving them redraws the whole window */\n@media (prefers-reduced-motion: reduce) { .layer,"))
if not code_only:
    ed('tools/lucide.mjs',("'sun-moon', 'cloud-sun-rain', 'ruler']","'sun-moon', 'cloud-sun-rain', 'ruler', 'battery']"))
    ed('README.md',("- **On the page:** the search box, the shortcuts, motion, ambient sound","- **Motion and battery:** Full, Gentle (30 frames a second at most, a smaller picture, the painted scenes' clouds at rest) or Still; and Save battery, on by default, which turns Gentle by itself while the computer is unplugged (Chromium browsers; Firefox does not say).\n- **On the page:** the search box, the shortcuts, ambient sound"))
    ed('src/themes/README.md',("| `thunder()` | optional","| `gentle` | set by the page: when true, never draw more than about 30 frames a second, and do not take that for a slow computer |\n| `thunder()` | optional"))
    ed('TESTING.md',("and Settings says Motion is off to spare the computer; turning it on makes them move.","and Settings says they are still to spare the computer; Full or Gentle makes them move.\n- [ ] Settings, Motion: Gentle keeps every scene moving, a little softer; Still stops it; Full brings it back. On a laptop with Save battery on, pull the plug: the hint says Gentle for now; plug in: Full again."))
    s=open(r+'test/power.test.js').read()
    s=s.replace("Power, SMALL_PICTURE }","Power, SMALL_PICTURE, GENTLE_PICTURE, motionChoice, choiceToSettings }")
    s+="""
test('one choice of motion: full, gentle or still, and moving on a slow computer has to be asked for', () => {
  assert.equal(motionChoice({ motion: true }), 'full'); assert.equal(motionChoice({ motion: true, pace: 'gentle' }), 'gentle');
  assert.equal(motionChoice({ motion: false, pace: 'gentle' }), 'still'); assert.equal(motionChoice({ motion: true }, true), 'still');
  assert.deepEqual(choiceToSettings({ move: 'gentle' }), { motion: true, pace: 'gentle', fullMotion: false });
  assert.deepEqual(choiceToSettings({ move: 'still' }, true), { motion: false, fullMotion: false });
  assert.equal(choiceToSettings({ move: 'full' }, true).fullMotion, true);
  const w = new Power(); w.p = fresh(null); assert.equal(w.size('koi', true), GENTLE_PICTURE); assert.equal(w.size('koi'), undefined);
});
"""
    open(r+'test/power.test.js','w').write(s)
