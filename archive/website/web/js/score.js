// The film's sound. Every sound is the extension's own, made on the spot by its sound engine (kit/app/src/sound.js), so
// the page sounds as the new tab does. It is off until the visitor asks for it, and the blank pages are silent.
import { Ambience } from '../kit/app/src/sound.js';
import { THEMES } from '../kit/app/src/themes/index.js';

const LOUD = 0.8;
const mood = (id, time, season, wx = 'clear') => { const t = THEMES.find(q => q.id === id); return { wx, time, season, sounds: t.soundsFor?.({ season }) || t.sounds }; };

export class Score {
  constructor({ time, season }) {
    this.on = false; this.part = 'hero'; this.engine = null; this.scene = null; this.timers = [];
    // what is heard under each part, and what is heard as it arrives: [seconds, sound, left to right, how loud]
    this.PARTS = {
      hero: { mood: mood('clay', time, season) },
      stag: { mood: mood('silhouette', 'dusk', 'autumn'), cues: [[0.2, 'ting', 0.5], [1.6, 'stag', 0.45, 0.8]] },
      dragon: { mood: mood('plush', 'day', 'autumn'), cues: [[0.2, 'ting', 0.4], [1, 'gust', 0.5], [3.4, 'flutter', 0.6]] },
      koidragon: { mood: mood('koi', 'night', 'summer'), cues: [[0.2, 'ting', 0.5], [1.2, 'wash', 0.4], [3.4, 'plop', 0.6]] },
      tornado: { mood: mood('sand', 'day', 'summer', 'dust'), cues: [[0, 'gust', 0.7], [1.8, 'gust', 0.6], [3.8, 'gust', 0.75]] },
      skywhale: { mood: mood('plush', 'night', 'winter'), cues: [[0.2, 'ting', 0.5], [1.2, 'whale', 0.5, 0.9]] },
      tonight: { mood: mood('silhouette', time, season) },
      blank: { quiet: true },
      tab: {},   // whatever the tab itself asks for
      golden: { mood: mood('clay', 'night', 'summer'), cues: [[0.6, 'whale', 0.4, 1], [6, 'calf', 0.65, 0.8]] },
    };
  }

  /** Must first be called from a click: browsers keep a page silent until then. */
  turn(on) {
    this.on = on;
    if (on && !this.engine) this.engine = new Ambience();
    this.play(on);
  }

  /** The part of the page now on screen. */
  at(part) { if (part === this.part) return; this.part = part; if (this.on) this.play(true); }

  play(arriving) {
    this.timers.forEach(clearTimeout); this.timers = [];
    if (!this.engine) return;
    const p = this.PARTS[this.part], now = this.part === 'tab' ? this.scene : p.mood;
    this.engine.set(this.on, p.quiet ? 0 : LOUD);
    if (!this.on) return;
    if (now) this.engine.update(now);
    if (arriving) for (const [s, ...cue] of p.cues || []) this.timers.push(setTimeout(() => this.engine.cue(...cue), s * 1000 + 250));
  }

  /** The running tab's own mood, heard while it is on screen. */
  tab(m) { this.scene = m; if (this.on && this.part === 'tab') this.engine.update(m); }

  cue(name, pan, level, from = 'hero') { if (this.on && this.part === from) this.engine.cue(name, pan, level); }
  thunder(from) { if (this.on && this.part === from) this.engine.thunder(); }
}
