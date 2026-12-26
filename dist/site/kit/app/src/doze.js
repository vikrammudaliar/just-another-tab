// Gentle motion's way of saving: every pixel stays, but a scene nobody touches eases to rest, like a pond after the
// wind has dropped, and then draws nothing at all. A touch of the mouse or a key brings it back; so does the turn of the
// minute, for a few seconds, so the light, the time and the hands of a watch move on.

export const AFTER = 20000, MINUTE = 4000, DOWN = 2500, UP = 800;   // ms: untouched before resting; awake at the minute; easing out and in

export class Doze {
  /** @param {{halt: () => void, go: () => void}} page stops and starts whatever is moving */
  constructor(page, clock = () => performance.now()) { this.page = page; this.clock = clock; this.on = false; this.halted = false; this.until = 0; this.from = 1; this.goal = 1; this.t0 = -1e9; }

  /** How fast time runs for the scene: 1, down to 0 as it comes to rest. */
  get speed() {
    if (!this.on) return 1;
    const u = (this.clock() - this.t0) / (this.goal ? UP : DOWN), k = this.goal ? this.from + u : this.from - u;
    return Math.max(0, Math.min(1, k));
  }

  set(on) {
    if (on === this.on) return;
    clearTimeout(this.timer); this.from = this.goal = 1; this.on = on;
    if (on) this.stir(); else if (this.halted) { this.halted = false; this.page.go(); }
  }

  /** Someone is here, or something changed: move for at least this long. */
  stir(ms = AFTER) {
    if (!this.on) return;
    const now = this.clock();
    this.until = Math.max(this.until, now + ms);
    if (!this.goal) { this.turn(1); clearTimeout(this.timer); this.timer = null; }
    if (this.halted) { this.halted = false; this.page.go(); }
    if (!this.timer) this.wait(this.until - now);
  }

  turn(goal) { this.from = this.speed; this.goal = goal; this.t0 = this.clock(); }
  wait(ms) { this.timer = setTimeout(() => this.tire(), Math.max(50, ms)); }
  tire() {
    this.timer = null;
    const left = this.until - this.clock();
    if (left > 0) { this.wait(left); return; }
    if (this.page.busy?.()) { this.wait(3000); return; }   // a rare sighting is let finish
    this.turn(0);
    this.timer = setTimeout(() => { this.timer = null; this.halted = true; this.page.halt(); }, DOWN);
  }
}

/** Lets an engine's time run at the doze's speed while it is animating. */
export function paced(engine, doze) {
  const name = engine.step ? 'step' : 'tick', own = engine[name];
  if (own) engine[name] = function (dt, ...rest) { return own.call(this, this.raf ? dt * Math.max(0.02, doze.speed) : dt, ...rest); };
}
