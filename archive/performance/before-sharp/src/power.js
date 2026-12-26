// How much this computer can take, found out once and remembered on it, so that a new tab never has to struggle first.
// Without a working graphics card the browser either has no WebGL or draws it on the processor; and a card can simply be
// too slow. Such a computer is `slow`: its scenes are still pictures of the hour, the weather and the season, until
// Motion is turned on again in the settings. A scene that had to draw a smaller picture to keep up starts with that size
// in the next tab. All of it is forgotten after a while, in case it was only a busy moment or a driver has been mended.

import { load, save } from './store.js';

const DAY = 864e5, KEEP = 7 * DAY, KEEP_SIZE = DAY;
export const FEW = 12;                  // frames a second: fewer than this, twice, is too slow
export const SMALL_PICTURE = 8e5;       // pixels in a scene's picture on a slow computer
export const GENTLE_PICTURE = 1.3e6;    // and when it is asked to be gentle

/** Whether a WebGL renderer's name is a processor pretending to be a graphics card. */
export const isSoftware = name => /swiftshader|llvmpipe|softpipe|software|basic render|\bwarp\b/i.test(name || '');

/** True when this browser has no graphics card to draw WebGL with. */
export function noCard() {
  try {
    const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl');
    if (!g) return true;
    const info = g.getExtension('WEBGL_debug_renderer_info'), name = g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER);
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoftware(name);
  } catch { return true; }
}

/** The settings' one choice of motion: 'full', 'gentle' or 'still' (which a slow computer keeps to until told otherwise). */
export const motionChoice = (s, saving = false) => (!s.motion || saving ? 'still' : s.pace === 'gentle' ? 'gentle' : 'full');
/** And what that choice saves; moving on a slow computer has to be asked for by hand. */
export function choiceToSettings({ move, ...rest }, slow = false) {
  return { ...rest, motion: move !== 'still', ...(move !== 'still' && { pace: move }), fullMotion: move !== 'still' && slow };
}

/** What was remembered, without what is too old to trust. */
export function fresh(saved, now = Date.now()) {
  const p = { slow: false, at: 0, late: 0, okAt: 0, sizes: {}, ...saved };
  if (now - p.at > KEEP || p.at > now) Object.assign(p, { slow: false, at: 0, late: 0 });
  if (now - p.okAt > DAY || p.okAt > now) p.okAt = 0;
  p.sizes = Object.fromEntries(Object.entries(p.sizes || {}).filter(([, s]) => now - s.at < KEEP_SIZE));
  return p;
}

/** Takes in how many frames a second a tab managed: two poor tabs (or moments) in a row make a slow computer. */
export function judge(p, fps, now = Date.now()) {
  if (fps >= FEW) return { ...p, late: 0, okAt: now };
  const late = p.late + 1;
  return { ...p, late, slow: p.slow || late >= 2, at: now };
}

export class Power {
  async read() {
    this.p = fresh(await load('power'));
    if (!this.p.at) { Object.assign(this.p, { slow: noCard(), at: Date.now() }); this.write(); }
    return this;
  }
  write() { return save('power', this.p); }
  get slow() { return !!this.p?.slow; }

  /** How many pixels a scene's picture may have here, or undefined for as many as it likes. */
  size(theme, gentle = false) {
    const s = this.p.sizes[theme]?.px, most = this.slow ? SMALL_PICTURE : gentle ? GENTLE_PICTURE : null;
    return most ? Math.min(most, s || Infinity) : s;
  }
  /** Remembers the size a scene came down to. */
  keep(theme, px) {
    if (this.p.sizes[theme]?.px <= px) return;
    this.p.sizes[theme] = { px: Math.round(px), at: Date.now() }; this.write();
  }

  /** Follows the battery, where the browser shows it (Chromium does, Firefox does not); fn() runs when the plug goes in or out. */
  async followBattery(fn) {
    try {
      const b = await navigator.getBattery?.(); if (!b) return;
      const set = () => { this.unplugged = !b.charging && b.dischargingTime !== 0; };
      set(); b.addEventListener('chargingchange', () => { set(); fn(); });
      if (this.unplugged) fn();
    } catch { /* not told: as if plugged in */ }
  }

  /** Counts frames for a few seconds, once a day while all is well; calls back if the computer turns out to be slow. */
  watch(onSlow) {
    this.unwatch();
    if (this.slow || this.p.okAt) return;
    const count = () => {
      let n = 0; const t0 = performance.now();
      const step = now => {
        if (now - t0 < 4000) { n++; this.raf = requestAnimationFrame(step); return; }
        this.p = judge(this.p, n / ((now - t0) / 1000)); this.write();
        if (this.slow) onSlow(); else if (this.p.late) this.timer = setTimeout(count, 12000);   // a scene draws a smaller picture meanwhile
      };
      this.raf = requestAnimationFrame(step);
    };
    this.timer = setTimeout(count, 6000);
  }
  unwatch() { clearTimeout(this.timer); cancelAnimationFrame(this.raf); }
}
