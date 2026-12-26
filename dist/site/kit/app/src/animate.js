// The living part of the painting, drawn on one canvas in painting units: rain, snow, drifting petals or leaves,
// ripples, a passing flock, lantern glow, twinkling stars, fireflies on warm nights, lightning, haze drifting low and a
// dust storm's grit and billows. A painting can ask for a little more (its `magic`): a drop of ink or colour that
// soaks into the paper where you click, rings on the water under the pointer, cranes crossing now and then, and the
// moon's or sun's glitter on the water, an angler whose boat drifts and whose rod twitches when a fish bites, and snow
// blowing off the summits, or a life of its own (`magic.life`, a class with touch, step and draw). Capped at 30 fps and paused when the tab is hidden.

import { rng, MAPLE_D } from './lib.js';

const MAPLE = new Path2D(MAPLE_D);
const rgba = (h, a) => 'rgba(' + [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',') + ',' + Math.max(0, a).toFixed(3) + ')';
const CALM_UI = 'button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details';

export class Weather {
  /** @param {HTMLCanvasElement} canvas @param {{onFlash?: () => void}} hooks onFlash runs at each lightning strike (for the thunder) */
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.ctx = canvas.getContext('2d');
    this.raf = 0; this.last = 0; this.t = 0;
    this.r = rng(Date.now() & 0xffff);
    this.ptr = { x: -1, y: -1, at: -9 }; this.drops = []; this.lastRing = 0;
    document.addEventListener('visibilitychange', () => (document.hidden ? this.stop() : this.motion && this.start()));
    const at = e => [(e.clientX - this.g.ox) / this.g.s, (e.clientY - this.g.oy) / this.g.s];
    addEventListener('pointermove', e => { if (this.p?.magic && this.g) { const [x, y] = at(e); Object.assign(this.ptr, { x, y, at: this.t }); } }, { passive: true });
    addEventListener('pointerdown', e => { if (this.p?.magic && this.g && this.raf && !e.target.closest?.(CALM_UI)) this.touch(...at(e)); }, { passive: true });
  }

  /** A click: rings where it lands on the water, and a drop of ink (or colour) soaking out into the paper. */
  touch(x, y) {
    const A = this.p.anchors, m = this.p.magic, r = this.r, w = A.water;
    if (this.life) { this.life.touch(x, y); return; }
    const wet = !!w && x > w[0] && x < w[2] && y > w[1] && y < w[3];
    if (wet) for (let k = 0; k < 3; k++) this.ripples.push({ x, y, age: -k * 0.32, life: 2.6, big: 2.2 - k * 0.4 });
    if (m.drop) {
      this.drops.push({ x, y, age: 0, life: wet ? 4 : 8, R: (wet ? 34 : 44) + r() * 28, wet, c: m.drop[Math.floor(r() * m.drop.length)], blobs: Array.from({ length: 7 }, () => [r() * 6.28, 0.45 + r() * 0.55, 0.22 + r() * 0.3]) });
      if (this.drops.length > 10) this.drops.shift();
    }
    this.hooks.cue?.(wet ? 'plop' : 'drip', x / this.g.SW);
  }

  /** @param painting from a painter; @param state {time, wx, heavy}; @param geom from scene.geometry; @param el the scene's element, for the layers the canvas moves itself */
  set(painting, state, geom, motion, el = null) {
    this.p = painting; this.state = state; this.g = geom; this.motion = motion; this.el = el; this.nodes = {};
    const { canvas } = this;
    this.reset();
    const magic = painting.magic, want = (this.wanted = {});   // a painting may have a life of its own to add (its magic.life)
    this.life = this.life && magic?.life ? Object.assign(this.life, { sky: magic.sky, ridge: magic.ridge, glacier: magic.glacier, pines: magic.pines }) : null;
    if (magic?.life && !this.life) magic.life().then(Life => { if (this.wanted === want) this.life = new Life(this, { sky: magic.sky, ridge: magic.ridge, glacier: magic.glacier, pines: magic.pines }); }).catch(() => {});
    this.stop();
    // nothing of its own to draw over this scene, now or later: no canvas and no loop
    if ((this.idle = this.nothing())) { canvas.width = canvas.height = 0; return; }
    canvas.width = Math.round(geom.vw * geom.dpr); canvas.height = Math.round(geom.vh * geom.dpr);
    canvas.style.width = geom.vw + 'px'; canvas.style.height = geom.vh + 'px';
    if (motion && !document.hidden) this.start(); else this.frame(0, true);
  }

  /** Whether the state just set up leaves this canvas empty for good (most live scenes: their engine draws everything). */
  nothing() {
    const p = this.p;
    return !p.magic && !p.anchors.water && this.nextFlock === Infinity && this.nextFlash === Infinity
      && ![this.rain, this.snow, this.petals, this.flies, this.grit, this.billows, this.glints, this.falls, this.plumes].some(a => a.length);
  }

  reset() {
    const { wx, heavy, time } = this.state, r = this.r, W = this.g.SW, H = 900;
    const rainy = wx === 'rain' || wx === 'storm';
    const n = rainy && this.p.particles !== false ? Math.round((wx === 'storm' ? 300 : heavy ? 260 : 170) * W / 1440) : 0;
    this.rain = Array.from({ length: n }, () => this.drop(true));
    const sn = wx === 'snow' && this.p.particles !== false ? Math.round((heavy ? 320 : 210) * W / 1440) : 0;
    this.snow = Array.from({ length: sn }, () => ({ x: r() * W, y: r() * H, rad: 1 + r() * 2.6 + (r() < 0.1 ? 2.5 : 0), vy: 22 + r() * 40, ph: r() * 6.28, a: 0.55 + r() * 0.45 }));
    const calm = wx === 'clear' || wx === 'cloudy' || wx === 'fog' || wx === 'haze';
    const kind = this.p.palette.petalKind;
    const nPetal = calm && kind !== 'none' ? (kind === 'leaf' ? (time === 'night' ? 0 : 4) : 7) : 0;
    this.petals = Array.from({ length: nPetal }, (_, i) => this.petal(i * 1.6 + r() * 3));
    this.ripples = [];
    this.nextRipple = 0.5;
    this.birds = null;
    this.nextFlock = calm && time !== 'night' && this.p.anchors.birds !== null ? 6 + r() * 14 : Infinity;
    this.flash = 0;
    this.nextFlash = wx === 'storm' ? 4 + r() * 8 : Infinity;
    const [fx, fy, fw, fh] = this.p.anchors.fireflies || [0, 600, W, 260];
    const nFly = ['summer', 'hot', 'monsoon'].includes(this.state.season) && time === 'night' && calm && this.p.anchors.fireflies !== null ? Math.round(16 * W / 1440) : 0;
    this.flies = Array.from({ length: nFly }, () => ({ x: fx + r() * fw, y: fy + r() * fh, vx: (r() - 0.5) * 10, vy: (r() - 0.5) * 6, ph: r() * 6.28, period: 2.4 + r() * 2.6, box: [fx, fy, fw, fh] }));
    // a dust storm's grit and rolling billows; haze lying in long soft banks near the horizon
    this.grit = Array.from({ length: wx === 'dust' && this.p.particles !== false ? Math.round(170 * W / 1440) : 0 }, () => this.speck(true));
    this.billows = wx === 'dust' || wx === 'haze' ? Array.from({ length: wx === 'dust' ? 6 : 4 }, () => ({ x: r() * W, y: wx === 'dust' ? 200 + r() * 650 : 400 + r() * 260, rx: 260 + r() * 320, ry: 50 + r() * 90, v: wx === 'dust' ? 90 + r() * 130 : 5 + r() * 8, a: wx === 'dust' ? 0.07 + r() * 0.08 : 0.06 + r() * 0.05 })) : [];
    // where the moon or sun glitters on the water: fixed sparkles that wink in and out
    this.glints = this.p.magic?.glitter ? Array.from({ length: 70 }, () => ({ v: r() ** 0.8, off: (r() + r() - 1), ph: r() * 6.28, rate: 1.5 + r() * 2.5, len: 2 + r() * 6 })) : [];
    this.drops = [];
    // a waterfall's water: streaks sliding down it, gathering speed, and spray rising where it lands
    this.falls = (this.p.magic?.falls || []).map(([x, y0, y1, w]) => ({ x, y0, y1, w, next: 0, spray: [], streaks: Array.from({ length: Math.round(w * 2.2) }, () => ({ u: r(), off: (r() - 0.5) * w, len: 0.04 + r() * 0.1, v: 0.28 + r() * 0.22, a: 0.4 + r() * 0.6 })) }));
    // snow streaming off the summits on the wind, in any weather that leaves the peaks in view
    const blown = this.p.magic?.spindrift && (wx === 'clear' || wx === 'cloudy' || wx === 'snow' || wx === 'haze');
    this.plumes = blown ? this.p.magic.spindrift.map(([x, y, k = 1]) => ({ x, y, k, next: r() * 2, puffs: [] })) : [];
    if (this.plumes.length) for (const pl of this.plumes) for (let i = 0; i < 60; i++) pl.puffs.push(this.puff(pl, r() * 10));
    this.biteAt = -1;
  }

  puff(pl, age = 0) {
    const r = this.r;
    const f = { x: pl.x + (r() - 0.2) * 8 * pl.k, y: pl.y + (r() - 0.5) * 5 * pl.k, vx: (18 + r() * 14) * pl.k, vy: (-3.5 + r() * 3) * pl.k, r0: (2.5 + r() * 3.5) * pl.k, life: 8 + r() * 5, age, a: 0.5 + r() * 0.5 };
    // a puff born already aged starts where the wind would have carried it by now, not on the summit (where sixty of
    // them stacked into a glowing blob in stills and for the first seconds of every tab)
    if (age) { const drag = Math.exp(-0.03 * age); f.x += f.vx * (1 - drag) / 0.03; f.vx *= drag; f.y += f.vy * age + 0.45 * age * age; f.vy += 0.9 * age; }
    return f;
  }

  /** A soft round sprite for mist and blown snow, made once. */
  sprite() {
    if (this._sprite) return this._sprite;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return (this._sprite = c);
  }

  /** The node of one of the scene's layers (found once it has been drawn). */
  node(name) {
    if (!this.nodes[name] && this.el) this.nodes[name] = this.el.querySelector('.layer-' + name);
    return this.nodes[name];
  }

  /**
   * The angler (painting.magic.angler): the boat drifts slowly along the lake and rocks; the rod sways in his hands,
   * and now and then a fish bites: the tip dips, he strikes, rings spread from the float. Moves the boat and rod layers
   * and draws the line and float; returns the boat's motion, for its lantern.
   */
  angle(an, t, dt, still) {
    const { ctx, g } = this, TAU = Math.PI * 2, pole = an.line === false;   // a boatman poling, rather than an angler
    const dx = an.drift * Math.sin(TAU * t / an.period), bob = 1.5 * Math.sin(TAU * t / 6.2), rock = 0.7 * Math.sin(TAU * t / 6.2 + 1.2);
    const bt = pole ? 99 : (t + 9) % an.bite, k = bt < 0.25 ? bt / 0.25 : bt < 0.7 ? 1 - 1.6 * (bt - 0.25) / 0.45 : bt < 3 ? -0.6 * (1 - (bt - 0.7) / 2.3) : 0;
    const rr = still ? 0 : pole ? 3.4 * Math.sin(TAU * t / 6.8) : 1.3 * Math.sin(TAU * t / 4.7) + 0.4 * Math.sin(TAU * t / 1.7) + 7 * k;
    const boatM = new DOMMatrix().translate(dx, bob).translate(an.pivot[0], an.pivot[1]).rotate(rock).translate(-an.pivot[0], -an.pivot[1]);
    const rodM = boatM.translate(an.hands[0], an.hands[1]).rotate(rr).translate(-an.hands[0], -an.hands[1]);
    const wet = pole ? rodM.transformPoint(new DOMPoint(an.water[0], an.water[1])) : { x: an.water[0] + dx, y: an.water[1] };
    if (!still && bt < this.biteAt) for (let i = 0; i < 3; i++) this.ripples.push({ x: wet.x, y: an.water[1], age: -i * 0.3, life: 2.4, big: 1.4 - i * 0.25 });
    if (!still && (this.ringIn = (this.ringIn ?? 2) - dt) <= 0) { this.ripples.push({ x: wet.x, y: an.water[1], age: 0, life: 2.6 }); this.ringIn = (pole ? 2 : 3) + this.r() * 4; }   // the float nods, or the pole stirs the water
    this.biteAt = bt;
    for (const [name, m] of [['boat', boatM], ['rod', rodM]]) {
      const n = this.node(name), L = this.p.layers[name];
      if (!n || !L) continue;
      const [bx, by] = L.bbox, s = g.s, px = new DOMMatrix([m.a, m.b, m.c, m.d, 0, 0]);
      // the same motion in the node's own pixels, about its top-left corner
      const o = m.transformPoint(new DOMPoint(bx, by));
      n.style.transformOrigin = '0 0';
      n.style.transform = 'matrix(' + [px.a, px.b, px.c, px.d, ((o.x - bx) * s).toFixed(2), ((o.y - by) * s).toFixed(2)].map(v => +(+v).toFixed(5)).join(',') + ')';
    }
    if (pole) return boatM;
    // the line from the rod's tip down to the float, sagging a little; the float dips when the fish takes it
    const tip = rodM.transformPoint(new DOMPoint(an.tip[0], an.tip[1])), fx = an.water[0] + dx, fy = an.water[1] + Math.max(0, k) * 2.5 + Math.sin(TAU * t / 2.3) * 0.6;
    ctx.globalAlpha = 0.7; ctx.strokeStyle = an.col; ctx.lineWidth = 0.75; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.quadraticCurveTo((tip.x + fx) / 2 + 3, (tip.y + fy) / 2 + 10 * (1 - Math.max(0, k)), fx, fy); ctx.stroke();
    ctx.globalAlpha = 0.85; ctx.fillStyle = an.float || an.col;
    ctx.beginPath(); ctx.ellipse(fx, fy - 1, 1.8, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    return boatM;
  }

  speck(anywhere) {
    const r = this.r;
    return { x: anywhere ? r() * this.g.SW : -30 - r() * 300, y: r() * 900, len: 6 + r() * 20, v: 380 + r() * 380, ph: r() * 6.28 };
  }

  drop(anywhere) {
    const r = this.r, W = this.g.SW;
    return { x: -160 + r() * (W + 220), y: anywhere ? r() * 900 : -220 * r() - 60, len: 60 + r() * 150, v: 1100 + r() * 700, a: 0.35 + r() * 0.65, w: r() < 0.25 ? 1.25 : 0.85 };
  }

  petal(delay = 0) {
    const r = this.r, { tips, leaves } = this.p.anchors;
    let x, y;
    if (tips && tips.length) [x, y] = tips[Math.floor(r() * tips.length)];
    else if (leaves) { x = leaves[0] + r() * leaves[2]; y = leaves[1] + r() * leaves[3]; }
    else { x = r() * this.g.SW; y = -20; }
    return { x, y, vx: 14 + r() * 26, vy: 16 + r() * 22, rot: r() * 6.28, spin: (r() - 0.5) * 2.4, ph: r() * 6.28, size: 0.8 + r() * 0.6, c: this.p.palette.petals[Math.floor(r() * this.p.palette.petals.length)], wait: delay };
  }

  start() {
    if (this.raf || this.idle) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const dt = (now - this.last) / 1000;
      if (dt < 1 / 31) return;
      this.last = now;
      this.frame(Math.min(dt, 0.1) * (this.speed?.() ?? 1));
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }

  frame(dt, still = false) {
    const { ctx, g, p, r } = this;
    this.t += dt;
    const t = this.t, W = g.SW, H = 900, s = g.s * g.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, g.ox * g.dpr, g.oy * g.dpr);
    const { wx } = this.state, A = p.anchors, C = p.palette;

    /* the angler and his boat */
    const boatM = p.magic?.angler ? this.angle(p.magic.angler, t, dt, still) : null;

    /* ripples on the water */
    const rainy = wx === 'rain' || wx === 'storm';
    if (!still) {
      this.nextRipple -= dt;
      if (this.nextRipple <= 0 && A.water) {
        const [x0, y0, x1, y1] = A.water;
        if (rainy) { for (let k = 0; k < 2; k++) this.ripples.push({ x: x0 + r() * (x1 - x0), y: y0 + r() ** 1.3 * (y1 - y0), age: 0, life: 1.1 + r() * 0.6 }); this.nextRipple = wx === 'storm' ? 0.08 : 0.14; }
        else if (A.line) { this.ripples.push({ x: A.line[0] + (r() - 0.5) * 4, y: A.line[1], age: 0, life: 2.6 }); this.nextRipple = 3 + r() * 4; }
        else { this.ripples.push({ x: x0 + r() * (x1 - x0), y: y0 + r() * (y1 - y0), age: 0, life: 2.4 }); this.nextRipple = 4 + r() * 6; }
      }
    } else if (rainy && A.water) {
      const [x0, y0, x1, y1] = A.water;
      for (let k = 0; k < 24; k++) this.ripples.push({ x: x0 + r() * (x1 - x0), y: y0 + r() * (y1 - y0), age: r() * 0.8, life: 1.4 });
    }
    ctx.strokeStyle = C.ripple; ctx.lineWidth = 1;
    this.ripples = this.ripples.filter(q => (q.age += dt) < q.life);
    if (!still && p.magic?.ripples && A.water && t - this.ptr.at < 0.15 && t - this.lastRing > 0.22) {   // rings trail the pointer across the water
      const [x0, y0, x1, y1] = A.water, { x, y } = this.ptr;
      if (x > x0 && x < x1 && y > y0 && y < y1) { this.ripples.push({ x, y, age: 0, life: 1.8, big: 0.9 }); this.lastRing = t; }
    }
    for (const q of this.ripples) {
      if (q.age < 0) continue;
      const u = q.age / q.life, depth = 0.5 + (q.y - (A.water ? A.water[1] : 600)) / 400, rx = (3 + 16 * u) * depth * (q.big || 1);
      ctx.globalAlpha = 0.55 * (1 - u);
      ctx.beginPath(); ctx.ellipse(q.x, q.y, rx, rx * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    }

    /* a drop of ink or colour soaking out into the paper: a soft disc with a darker rim where the pigment pools, and
       little blooms feathering out round it */
    ctx.globalAlpha = 1;
    for (const d of this.drops) {
      if (!still) d.age += dt;
      const u = d.age / d.life; if (u >= 1) continue;
      const grow = 1 - Math.exp(-d.age * 1.5), R = d.R * (0.2 + 0.8 * grow), a = (p.magic.strength ?? 1) * 0.8 * (1 - u) ** 1.6 * (d.wet ? 0.4 : 1);
      ctx.save(); ctx.translate(d.x, d.y); ctx.scale(1, d.wet ? 0.3 : 1); ctx.globalCompositeOperation = 'multiply';
      // one wandering outline, so nothing overlaps: lobes where the ink ran further into the fibres
      const [p1, p2, p3] = d.blobs[0], edge = (k, rr) => {
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) { const th = (i / 48) * Math.PI * 2, rad = rr * (1 + 0.16 * Math.sin(3 * th + p1 * 6) + 0.09 * Math.sin(5 * th + p2 * 9) + 0.05 * Math.sin(11 * th + p3 * 13)); ctx.lineTo(Math.cos(th) * rad, Math.sin(th) * rad); }
        ctx.closePath();
      };
      edge(1, R * 1.1); ctx.fillStyle = rgba(d.c, a * 0.18); ctx.fill();   // the bleed just beyond it
      const gr = ctx.createRadialGradient(-R * 0.15, -R * 0.1, 0, 0, 0, R * 1.2);
      gr.addColorStop(0, rgba(d.c, a * 0.9)); gr.addColorStop(0.6, rgba(d.c, a * 0.68)); gr.addColorStop(1, rgba(d.c, a * 0.78));
      edge(1, R); ctx.fillStyle = gr; ctx.fill();
      ctx.strokeStyle = rgba(d.c, a * 0.35); ctx.lineWidth = 2.2; ctx.stroke();   // where the ink pooled as it stopped
      ctx.fillStyle = rgba(d.c, a * 0.9);   // flecks thrown out when it landed
      if (!d.wet) for (const [ang, dist, size] of d.blobs) { ctx.beginPath(); ctx.arc(Math.cos(ang + 2) * d.R * (1.15 + dist * 0.6), Math.sin(ang + 2) * d.R * (1.15 + dist * 0.6), 1 + size * 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    this.drops = this.drops.filter(d => d.age < d.life);

    /* the moon's (or low sun's) glitter on the water, in a column under it that widens toward us */
    if (this.glints.length && A.water && (wx === 'clear' || wx === 'cloudy' || wx === 'haze')) {
      const night = this.state.time === 'night', lit = night ? (this.state.moon?.lit ?? 1) : this.state.time === 'day' ? 0.5 : 1;
      const [mx] = p.sun.path(this.state.light?.u ?? 0.5), [, y0, , y1] = A.water;
      if (lit > 0.15 && mx > 0 && mx < W) {   // the lake runs the width of the painting, wherever its ripples are kept
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = night ? '#fff4d8' : '#fff0c4'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        for (const g of this.glints) {
          const y = y0 + 6 + g.v * (y1 - y0 - 6), x = mx + g.off * (12 + g.v * 110), a = Math.max(0, Math.sin(t * g.rate + g.ph)) ** 3 * (night ? 1 : 0.55) * lit * (wx === 'clear' ? 1 : 0.4);
          if (a < 0.02 || x < 0 || x > W) continue;
          ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(x - g.len * (0.6 + g.v), y); ctx.lineTo(x + g.len * (0.6 + g.v), y); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
    }

    /* petals (sumi-e plum) or maple leaves (watercolour) drifting down */
    for (const q of this.petals) {
      if (!still) {
        if (q.wait > 0) { q.wait -= dt; continue; }
        q.x += (q.vx + Math.sin(t * 1.3 + q.ph) * 14) * dt; q.y += q.vy * dt; q.rot += q.spin * dt;
        if (q.y > H + 20 || q.x > W + 20) Object.assign(q, this.petal(2 + r() * 6));
      } else if (q.wait > 0) { q.x += q.vx * q.wait * 2; q.y += q.vy * q.wait * 2; q.wait = 0; }
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillStyle = q.c; ctx.globalAlpha = 0.85;
      if (C.petalKind === 'leaf') { ctx.scale(q.size, q.size * Math.abs(Math.cos(t * 2 + q.ph)) + 0.2); ctx.fill(MAPLE); }
      else { ctx.scale(1, Math.abs(Math.cos(t * 2.2 + q.ph)) * 0.8 + 0.25); ctx.beginPath(); ctx.ellipse(0, 0, 3.6 * q.size, 2.3 * q.size, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    /* a flock now and then */
    if (!still) {
      this.nextFlock -= dt;
      if (this.nextFlock <= 0 && !this.birds) {
        const [bx, by] = A.birds || [600, 300], dir = r() < 0.5 ? 1 : -1, crane = p.magic?.cranes && r() < 0.55;
        this.birds = crane   // a pair or three of red-crowned cranes, slow and stately
          ? { crane, x: dir > 0 ? -120 : W + 120, y: by - 80 + r() * 100, dir, v: 30 + r() * 8, flock: Array.from({ length: 2 + Math.floor(r() * 2) }, (_, i) => ({ dx: -i * 70 - r() * 20, dy: i * 26 + r() * 10, ph: r() * 6.28, s: 1 + r() * 0.2 })) }
          : { x: dir > 0 ? -80 : W + 80, y: by - 60 + r() * 120, dir, v: 40 + r() * 20, flock: Array.from({ length: 4 + Math.floor(r() * 4) }, (_, i) => ({ dx: -i * 22 - r() * 10, dy: (i % 2 ? 1 : -1) * (6 + i * 5) + r() * 6, ph: r() * 6.28, s: 0.7 + r() * 0.35 })) };
        this.nextFlock = 40 + r() * 50;
      }
    }
    if (this.birds) {
      const b = this.birds;
      if (!still) b.x += b.dir * b.v * dt;
      ctx.strokeStyle = C.bird; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.globalAlpha = 0.75;
      if (b.crane) for (const m of b.flock) {
        const d = b.dir, s = 22 * m.s, x = b.x + m.dx * d, y = b.y + m.dy + Math.sin(t * 0.6 + m.ph) * 4, f = Math.sin(t * 2.4 + m.ph), wy = -f * s * 0.85;
        ctx.globalAlpha = 0.9; ctx.lineWidth = 1.2; ctx.fillStyle = C.crane || '#f8f5ec';
        ctx.beginPath(); ctx.moveTo(x + d * s * 0.42, y - s * 0.02); ctx.lineTo(x + d * s * 1.15, y - s * 0.08); ctx.stroke();   // the neck stretched out
        ctx.beginPath(); ctx.moveTo(x - d * s * 0.45, y + s * 0.04); ctx.lineTo(x - d * s * 1.3, y + s * 0.12); ctx.stroke();   // the legs trailing
        ctx.beginPath(); ctx.ellipse(x, y, s * 0.5, s * 0.14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.bird; ctx.beginPath(); ctx.ellipse(x + d * s * 1.17, y - s * 0.09, s * 0.09, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c8302a'; ctx.beginPath(); ctx.arc(x + d * s * 1.16, y - s * 0.15, s * 0.045, 0, Math.PI * 2); ctx.fill();   // the red crown
        ctx.fillStyle = C.crane || '#f8f5ec'; ctx.beginPath(); ctx.moveTo(x - d * s * 0.28, y); ctx.quadraticCurveTo(x - d * s * 0.2, y + wy * 0.7, x + d * s * 0.02, y + wy); ctx.lineTo(x + d * s * 0.5, y + wy * 0.92); ctx.quadraticCurveTo(x + d * s * 0.3, y + wy * 0.4, x + d * s * 0.25, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.bird; ctx.beginPath(); ctx.moveTo(x + d * s * 0.02, y + wy); ctx.lineTo(x + d * s * 0.5, y + wy * 0.92); ctx.lineTo(x + d * s * 0.36, y + wy * 0.66); ctx.lineTo(x + d * s * 0.06, y + wy * 0.78); ctx.closePath(); ctx.fill();   // black flight feathers
      }
      else for (const m of b.flock) {
        const x = b.x + m.dx * b.dir, y = b.y + m.dy + Math.sin(t * 0.8 + m.ph) * 3, flap = Math.sin(t * 7 + m.ph) * 4 * m.s, sp = 9 * m.s;
        ctx.beginPath(); ctx.moveTo(x - sp, y - flap); ctx.quadraticCurveTo(x - sp / 2, y - 4 * m.s - flap / 2, x, y); ctx.quadraticCurveTo(x + sp / 2, y - 4 * m.s - flap / 2, x + sp, y - flap); ctx.stroke();
      }
      if (b.x < -260 || b.x > W + 260) this.birds = null;
    }

    /* snow blowing off the summits: soft puffs streaming away on the wind, growing and thinning as they go */
    if (this.plumes.length) {
      const sp = this.sprite(), night = this.state.time === 'night', base = (night ? 0.14 : 0.3) * (wx === 'clear' ? 1 : 0.75);
      for (const pl of this.plumes) {
        if (!still && (pl.next -= dt) <= 0) { pl.puffs.push(this.puff(pl)); pl.next = 0.12 + r() * 0.2; }
        for (const f of pl.puffs) {
          if (!still) { f.age += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 0.9 * dt; f.vx *= 1 - 0.03 * dt; }
          const u = f.age / f.life, rad = f.r0 * (1 + u * 5.5), a = base * f.a * (u < 0.06 ? u / 0.06 : (1 - u) ** 0.9);
          if (a < 0.003) continue;
          ctx.globalAlpha = a; ctx.drawImage(sp, f.x - rad * 1.8, f.y - rad * 0.8, rad * 3.6, rad * 1.6);
        }
        pl.puffs = pl.puffs.filter(f => f.age < f.life);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }

    /* waterfalls: pale streaks sliding down, spray drifting up from the pool */
    if (this.falls.length) {
      const sp = this.sprite(), night = this.state.time === 'night';
      ctx.strokeStyle = C.fall || '#ffffff'; ctx.lineCap = 'round';
      for (const f of this.falls) {
        const span = f.y1 - f.y0;
        for (const q of f.streaks) {
          if (!still) { q.u += q.v * dt * (0.6 + q.u); if (q.u > 1) { q.u -= 1; q.off = (r() - 0.5) * f.w; } }
          const y = f.y0 + span * q.u, a = q.a * Math.sin(Math.PI * Math.min(1, q.u)) ** 0.5 * (night ? 0.4 : 0.75);
          ctx.globalAlpha = a; ctx.lineWidth = 0.8 + q.a * 1.2;
          ctx.beginPath(); ctx.moveTo(f.x + q.off * (0.8 + q.u * 0.3), y); ctx.lineTo(f.x + q.off * (0.8 + q.u * 0.3), Math.min(f.y1, y + span * q.len)); ctx.stroke();
        }
        if (!still && (f.next -= dt) <= 0) { f.spray.push({ x: f.x + (r() - 0.5) * f.w * 2, y: f.y1 - 2, vx: (r() - 0.5) * 10, vy: -4 - r() * 6, r0: f.w * (0.5 + r() * 0.5), life: 2.5 + r() * 2, age: 0 }); f.next = 0.12 + r() * 0.15; }
        for (const s2 of f.spray) {
          if (!still) { s2.age += dt; s2.x += s2.vx * dt; s2.y += s2.vy * dt; }
          const u = s2.age / s2.life, rad = s2.r0 * (1 + u * 2.5);
          ctx.globalAlpha = (night ? 0.1 : 0.22) * (1 - u) * Math.min(1, u * 6); ctx.drawImage(sp, s2.x - rad, s2.y - rad * 0.7, rad * 2, rad * 1.4);
        }
        f.spray = f.spray.filter(s2 => s2.age < s2.life);
      }
      ctx.globalAlpha = 1;
    }

    /* the painting's own life (Misty peaks: an eagle, avalanches, lanterns) */
    if (this.life && !still) { this.life.step(dt); this.life.draw(ctx); }

    /* rain: long fine strokes, as in a woodblock print */
    if (this.rain.length) {
      const ang = wx === 'storm' ? 0.2 : 0.14, sx = Math.sin(ang), sy = Math.cos(ang);
      ctx.strokeStyle = C.rain; ctx.lineCap = 'round';
      for (const [lo, hi] of [[0, 0.5], [0.5, 0.8], [0.8, 1.01]]) {
        ctx.globalAlpha = (wx === 'storm' ? 0.5 : 0.42) * (lo + hi) / 2 + 0.06;
        for (const w of [0.85, 1.25]) {
          ctx.lineWidth = w; ctx.beginPath();
          for (const d of this.rain) if (d.a >= lo && d.a < hi && d.w === w) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.len * sx, d.y + d.len * sy); }
          ctx.stroke();
        }
      }
      if (!still) for (const d of this.rain) { d.x += d.v * sx * dt; d.y += d.v * sy * dt; if (d.y > H + 20) Object.assign(d, this.drop(false)); }
    }

    /* snow */
    if (this.snow.length) {
      ctx.fillStyle = C.snow;
      for (const f of this.snow) {
        if (!still) { f.y += f.vy * dt; f.x += Math.sin(t * 0.9 + f.ph) * 10 * dt + 4 * dt; if (f.y > H + 10) { f.y = -10; f.x = r() * W; } if (f.x > W + 10) f.x = -10; }
        ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.rad, 0, Math.PI * 2); ctx.fill();
      }
    }

    /* haze banks and dust billows rolling through, and a dust storm's grit */
    if (this.billows.length) {
      const col = wx === 'dust' ? (this.state.time === 'night' ? '90,74,60' : '196,150,90') : this.state.time === 'night' ? '110,116,140' : '242,232,212';
      for (const b of this.billows) {
        if (!still) { b.x += b.v * dt; if (b.x - b.rx > W) b.x = -b.rx; }
        ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1, b.ry / b.rx);
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, b.rx); gr.addColorStop(0, `rgba(${col},${b.a})`); gr.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = gr; ctx.fillRect(-b.rx, -b.rx, 2 * b.rx, 2 * b.rx); ctx.restore();
      }
    }
    if (this.grit.length) {
      ctx.strokeStyle = this.state.time === 'night' ? '#7a6a58' : C.dust || '#9a7444'; ctx.lineWidth = 1; ctx.globalAlpha = 0.5; ctx.beginPath();
      for (const d of this.grit) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.len, d.y - d.len * 0.06); }
      ctx.stroke(); ctx.globalAlpha = 1;
      if (!still) for (const d of this.grit) { d.x += d.v * dt; d.y += (Math.sin(t * 2 + d.ph) * 24 + 12) * dt; if (d.x > W + 30) Object.assign(d, this.speck(false)); }
    }

    /* warm lights: the boat lantern, village windows, a few brighter stars */
    if (A.lantern || (A.lights && A.lights.length) || (A.stars && A.stars.length) || this.flies.length) {
      ctx.globalCompositeOperation = 'lighter';
      if (A.lantern) {
        const f = 0.75 + 0.15 * Math.sin(t * 7.3) + 0.1 * Math.sin(t * 12.9 + 1), at = boatM ? boatM.transformPoint(new DOMPoint(A.lantern[0], A.lantern[1])) : { x: A.lantern[0], y: A.lantern[1] };
        const gr = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, 36);
        gr.addColorStop(0, C.lantern); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.42 * f; ctx.fillStyle = gr; ctx.fillRect(at.x - 40, at.y - 40, 80, 80);
      }
      (A.lights || []).forEach(([x, y], i) => { ctx.globalAlpha = 0.22 + 0.18 * Math.sin(t * (1.3 + i * 0.37) + i); ctx.fillStyle = C.lantern; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill(); });
      for (const f of this.flies) {
        if (!still) {
          f.vx = Math.max(-12, Math.min(12, f.vx + (r() - 0.5) * 40 * dt)); f.vy = Math.max(-7, Math.min(7, f.vy + (r() - 0.5) * 30 * dt));
          const [bx, by, bw, bh] = f.box;
          if (f.x < bx || f.x > bx + bw) f.vx = -f.vx * 0.8 + (f.x < bx ? 2 : -2);
          if (f.y < by || f.y > by + bh) f.vy = -f.vy * 0.8 + (f.y < by ? 1 : -1);
          f.x += f.vx * dt; f.y += f.vy * dt;
        }
        const on = Math.max(0, Math.sin((t * 6.283) / f.period + f.ph)) ** 4;
        if (on < 0.02) continue;
        const gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 7);
        gr.addColorStop(0, 'rgba(226,247,140,0.9)'); gr.addColorStop(0.3, 'rgba(200,236,110,0.35)'); gr.addColorStop(1, 'rgba(200,236,110,0)');
        ctx.globalAlpha = on; ctx.fillStyle = gr; ctx.fillRect(f.x - 7, f.y - 7, 14, 14);
      }
      (A.stars || []).forEach(([x, y, rad], i) => { ctx.globalAlpha = Math.max(0, 0.5 * Math.sin(t * (0.6 + (i % 7) * 0.21) + i * 1.7)); ctx.fillStyle = '#f4efe0'; ctx.beginPath(); ctx.arc(x, y, rad * 1.2, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalCompositeOperation = 'source-over';
    }

    /* lightning: two quick flashes */
    if (!still && wx === 'storm') {
      this.nextFlash -= dt;
      if (this.nextFlash <= 0) { this.flash = 1; this.flash2 = 0.22; this.nextFlash = 7 + r() * 14; this.hooks.onFlash?.(); }
      if (this.flash2 > 0 && (this.flash2 -= dt) <= 0) this.flash = 0.8;
      if (this.flash > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.32 * this.flash; ctx.fillStyle = C.flash; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); this.flash = Math.max(0, this.flash - dt * 5); }
    }
    ctx.globalAlpha = 1;
  }
}
