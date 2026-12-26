// Turns a painting into stacked layers on screen. Each layer is rendered once from SVG to a bitmap (and cached);
// only light layers move, and they move with CSS transforms so the browser composites them without repainting.
// The sun or moon is one of them: it travels along the painting's path as the minutes pass, behind the hills.
// A live theme's painting has no layers: its theme brings an engine that draws on a canvas every frame instead.
// The themes themselves are plug-ins (src/themes); this file only follows their contract.

import { themeOf } from './themes/index.js';
import { getLayer, putLayer } from './cache.js';

export const RENDER_VERSION = 7;
// what a live painting has unless its theme says otherwise: nothing painted, and the page's own light wash, weather
// particles, birds and fireflies off, since the engine draws its own (the lightning flash stays, for the thunder)
const LIVE = {
  place: {}, defs: '', layers: {}, sun: null, paper: { alpha: 0, vignette: 'transparent' },
  light: { golden: { max: 0 }, cool: { max: 0 }, lift: { max: 0 } }, particles: false, anchors: { birds: null, fireflies: null },
  palette: { petalKind: 'none', petals: [], flash: '#cfd8ee', rain: '#cfd8ee', snow: '#eef2f8', ripple: '#cfd8ee', bird: '#cfd8ee', lantern: '#ffd9a0' },
};
const ORDER = ['base', 'glint', 'sun', 'clouds', 'mist', 'near', 'near2', 'boat', 'rod', 'mist2', 'reeds', 'branch'];
const MASKED = new Set(['sun', 'clouds']);   // shown only in the sky, so they pass behind the hills

/** The painting is 900 units tall; its width follows the screen shape, and anything beyond the clamp is cropped. */
export function geometry(vw, vh) {
  const SW = Math.round(Math.min(2600, Math.max(1100, 900 * vw / vh)));
  const s = Math.max(vw / SW, vh / 900);
  return { vw, vh, SW, s, ox: (vw - SW * s) / 2, oy: (vh - 900 * s) / 2, dpr: Math.min(2, globalThis.devicePixelRatio || 1) };
}

export function paintFor(state, geom) {
  const p = themeOf(state.theme).paint({ time: state.time, wx: state.wx, SW: geom.SW, season: state.season, moon: state.moon, south: state.south, lat: state.lat, lon: state.lon, at: state.at });
  return p.live ? { ...LIVE, ...p } : p;
}

function svgFor(painting, name, layer, w, h) {
  const [x, y, bw, bh] = layer.bbox;
  const par = name === 'base' ? 'xMidYMid slice' : 'none';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' + x + ' ' + y + ' ' + bw + ' ' + bh + '" preserveAspectRatio="' + par + '"><defs>' + painting.defs + '</defs>' + layer.svg + '</svg>';
}

async function rasterize(svg, w, h) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

const toBlob = canvas => new Promise(resolve => {
  try { canvas.toBlob(b => resolve(b), 'image/webp', 0.92); } catch { resolve(null); }
});
const idle = fn => (globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 400));
const nextFrame = () => new Promise(r => setTimeout(r, 0));

/**
 * Builds the layered painting inside a new container, and calls onReady once every layer is in place, so the scene
 * fades in whole rather than its clouds and figures popping in after it.
 */
export async function buildScene(state, host, { onReady, u = 0.5, motion = true, hooks = {} } = {}) {
  const geom = geometry(innerWidth, innerHeight);
  const painting = paintFor(state, geom);
  const el = document.createElement('div');
  el.className = 'scene';
  host.appendChild(el);
  if (painting.live) return buildLive(themeOf(state.theme), painting, geom, el, { onReady, u, motion, hooks });
  const keyBase = [RENDER_VERSION, state.theme, state.time, state.wx, state.season, geom.vw + 'x' + geom.vh, geom.dpr].join('|');
  const pending = [], view = { el, painting, geom };
  const shift = sunShift(view, u);
  let wrap = null;

  for (const name of ORDER) {
    const layer = painting.layers[name];
    if (!layer || !layer.svg) continue;
    const isBase = name === 'base';
    const [bx, by, bw, bh] = layer.bbox;
    const rect = isBase ? [0, 0, geom.vw, geom.vh] : [geom.ox + bx * geom.s, geom.oy + by * geom.s, bw * geom.s, bh * geom.s];
    const res = geom.dpr * (layer.res || 1);
    const pw = Math.max(1, Math.round(rect[2] * res)), ph = Math.max(1, Math.round(rect[3] * res));
    const key = keyBase + '|' + name + (layer.key ? '|' + layer.key : '');

    let node;
    const cached = await getLayer(key);
    if (cached) {
      node = new Image();
      node.src = URL.createObjectURL(cached);
      try { await node.decode(); } catch { node = null; }
    }
    if (!node) {
      node = await rasterize(svgFor(painting, name, layer, pw, ph), pw, ph);
      if (layer.draw) {   // what a theme draws on this layer itself, and the rest of the layer over it
        const g = node.getContext('2d'), k = geom.s * res; g.save(); g.setTransform(k, 0, 0, k, (geom.ox - rect[0]) * res, (geom.oy - rect[1]) * res);
        await layer.draw(g).catch(() => {}); g.restore();
        if (layer.over) g.drawImage(await rasterize(svgFor(painting, name, { ...layer, svg: layer.over }, pw, ph), pw, ph), 0, 0);
      }
      const canvas = node;
      pending.push(() => toBlob(canvas).then(b => b && putLayer(key, b)));
    }
    node.className = 'layer layer-' + name;
    Object.assign(node.style, { left: rect[0] + 'px', top: rect[1] + 'px', width: rect[2] + 'px', height: rect[3] + 'px' });
    if (layer.loop) node = travelling(node, rect, layer);
    if (painting.puppets?.includes(name)) node.classList.add('puppet');
    if (layer.drift) node.style.setProperty('--d', (layer.drift * geom.s).toFixed(1) + 'px');
    if (layer.pivot) node.style.transformOrigin = ((layer.pivot[0] - bx) * geom.s).toFixed(1) + 'px ' + ((layer.pivot[1] - by) * geom.s).toFixed(1) + 'px';
    if (name === 'sun') { node.classList.add('follow'); node.style.transform = shift.both; }
    if (name === 'glint') { node.classList.add('follow'); node.style.transform = shift.x; node.style.opacity = shift.fade; }
    if (MASKED.has(name) && painting.skyMask) {
      if (!wrap) { wrap = maskWrap(painting, geom); el.appendChild(wrap); }
      wrap.appendChild(node);
    } else el.appendChild(node);
    if (isBase && painting.sun?.glow) {
      const glow = glowNode(painting, geom, shift.both);
      if (painting.sun.glow.masked && painting.skyMask) { wrap = maskWrap(painting, geom); wrap.appendChild(glow); el.appendChild(wrap); }
      else el.appendChild(glow);
    }
    await nextFrame();
  }
  onReady?.(painting, geom, el);
  if (pending.length) idle(() => pending.reduce((p, f) => p.then(f), Promise.resolve()));
  return view;
}

/**
 * Starts a live theme's engine on a canvas filling the scene. If the engine cannot start (no WebGL, say), it shows the
 * theme's still picture instead. hooks.clockRect tells an engine that draws its own clock where the page's clock sits;
 * hooks.baseTop where the page's bottom row of controls begins, hooks.cue plays a sound the engine asks for.
 */
async function buildLive(theme, painting, geom, el, { onReady, u, motion, hooks }) {
  const view = { el, painting, geom, live: null };
  const canvas = document.createElement('canvas');
  canvas.className = 'layer live';
  Object.assign(canvas.style, { left: 0, top: 0, width: geom.vw + 'px', height: geom.vh + 'px' });
  el.appendChild(canvas);
  try {
    const Engine = await theme.engine();
    const engine = new Engine(canvas, { ...painting.place, clockRect: hooks.clockRect, baseTop: hooks.baseTop });
    view.full = engine.budget; engine.gentle = view.gentle = !!hooks.gentle;
    if (hooks.size < engine.budget) { engine.budget = hooks.size; engine.resize(); }   // this computer, or its battery, needs a smaller picture
    engine.cue = hooks.cue;   // the engine's own sounds: a frog's plop, a gust, a gull
    engine.setLook({ ...painting.look, u });
    if (motion) engine.start(); else engine.renderStill();
    view.live = el._live = engine;
    canvas.addEventListener('webglcontextlost', () => hooks.lost?.(view, canvas));
  } catch {
    canvas.remove();
    if (theme.still) {
      const img = new Image();
      img.className = 'layer live-still'; img.alt = ''; img.src = (painting.look?.time === 'night' && theme.stillNight) || theme.still;
      Object.assign(img.style, { left: 0, top: 0, width: geom.vw + 'px', height: geom.vh + 'px', objectFit: 'cover' });
      el.appendChild(img);
    }
  }
  onReady?.(painting, geom, el, view);
  return view;
}

/** Turns a running scene gentle (30 frames a second at most, fewer pixels) or back, in place. */
export function easeScene(view, gentle, size) {
  const e = view.live;
  if (!e || view.gentle === gentle) return;
  e.gentle = view.gentle = gentle;
  const px = Math.min(view.full, size ?? Infinity);
  if (px !== e.budget && !isNaN(px)) { e.budget = px; e.slow = 0; e.resize(); }
}

/**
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

/** Keeps a live engine in step with the light, the weather and the motion setting, without rebuilding the scene. */
export function tuneLive(view, look, motion) {
  const e = view.live;
  if (!e) return;
  e.setLook(look);
  if (motion) e.start(); else if (e.raf || e.running) { e.stop(); e.running = false; e.renderStill(); }
}

/**
 * A layer that travels: its picture repeats every bbox width (the painter draws it so, see lib.seamless), so two copies
 * side by side slide across one width in layer.loop seconds and start again, for ever, with no seam. Where they are
 * follows the wall clock, so a new tab finds the clouds where the last one left them.
 */
function travelling(node, rect, layer) {
  const box = document.createElement('div'), track = document.createElement('div'), dir = layer.dir || 1;
  box.className = node.className + ' loop';
  Object.assign(box.style, { left: rect[0] + 'px', top: rect[1] + 'px', width: rect[2] + 'px', height: rect[3] + 'px' });
  track.className = 'track';
  track.style.setProperty('--w', (dir * rect[2]).toFixed(1) + 'px');
  track.style.animationDuration = layer.loop + 's';
  track.style.animationDelay = -((Date.now() / 1000) % layer.loop).toFixed(2) + 's';
  const copy = node instanceof HTMLCanvasElement ? document.createElement('canvas') : new Image();
  if (copy instanceof HTMLCanvasElement) { copy.width = node.width; copy.height = node.height; copy.getContext('2d').drawImage(node, 0, 0); } else copy.src = node.src;
  for (const [n, x] of [[node, 0], [copy, -dir * 100]]) { n.className = 'tile'; Object.assign(n.style, { left: x + '%', top: 0, width: '100%', height: '100%' }); track.appendChild(n); }
  box.appendChild(track);
  return box;
}

function maskWrap(painting, geom) {
  const wrap = document.createElement('div');
  wrap.className = 'mask-wrap';
  const m = '<svg xmlns="http://www.w3.org/2000/svg" width="' + geom.vw + '" height="' + geom.vh + '" viewBox="0 0 ' + geom.SW + ' 900" preserveAspectRatio="xMidYMid slice"><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7"/></filter><path d="' + painting.skyMask + '" fill="#fff" filter="url(#b)"/></svg>';
  const url = 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(m) + '")';
  wrap.style.webkitMaskImage = url; wrap.style.maskImage = url;
  return wrap;
}

const rgba = (hex, a) => 'rgba(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',') + ',' + a.toFixed(3) + ')';

/** The sun's or moon's halo: a CSS gradient, so it can follow the disc for free. */
function glowNode(painting, geom, transform) {
  const { at, glow } = painting.sun, r = glow.r * geom.s;
  const node = document.createElement('div');
  node.className = 'glow follow';
  Object.assign(node.style, {
    left: (geom.ox + at[0] * geom.s - r) + 'px', top: (geom.oy + at[1] * geom.s - r) + 'px', width: 2 * r + 'px', height: 2 * r + 'px', transform,
    background: 'radial-gradient(closest-side, ' + glow.stops.map(([o, c, a]) => rgba(c, a) + ' ' + Math.round(o * 100) + '%').join(', ') + ')',
    mixBlendMode: glow.blend || 'normal',
  });
  return node;
}

function sunShift({ painting, geom }, u) {
  if (!painting.sun) return { both: '', x: '', fade: '' };
  const [x, y] = painting.sun.path(u), dx = ((x - painting.sun.at[0]) * geom.s).toFixed(1), dy = ((y - painting.sun.at[1]) * geom.s).toFixed(1);
  return { both: 'translate3d(' + dx + 'px,' + dy + 'px,0)', x: 'translate3d(' + dx + 'px,0,0)', fade: painting.sun.glintFade ? painting.sun.glintFade(u).toFixed(3) : '' };
}

/** Moves the sun or moon (and its halo and reflection) to progress u through the phase. */
export function placeLight(view, u) {
  const shift = sunShift(view, u);
  view.el.querySelectorAll('.layer-sun, .glow').forEach(n => { n.style.transform = shift.both; });
  view.el.querySelectorAll('.layer-glint').forEach(n => { n.style.transform = shift.x; n.style.opacity = shift.fade; });
}

const WASH = {
  golden: { blend: 'soft-light', max: 0.5, bg: 'linear-gradient(to top, rgb(255,140,60) 0%, rgba(255,170,100,.8) 45%, rgba(255,205,150,.45) 100%)' },
  cool: { blend: 'multiply', max: 0.32, bg: 'linear-gradient(to bottom, rgb(78,96,150) 0%, rgba(96,112,168,.75) 100%)' },
  lift: { blend: 'screen', max: 0.2, bg: 'linear-gradient(to bottom, rgb(92,112,170) 0%, rgba(70,82,124,.5) 100%)' },
};

/** The thin wash of light over everything: golden before sunset, blue either side of the night. Painters can retune each. */
export function lightWash(painting, time, light) {
  const kind = light.golden > 0 ? 'golden' : light.blue > 0 ? (time === 'night' ? 'lift' : 'cool') : null;
  if (!kind) return { opacity: 0 };
  const w = { ...WASH[kind], ...painting.light?.[kind] }, amount = kind === 'golden' ? light.golden : light.blue;
  return { opacity: amount * w.max, background: w.bg, blend: w.blend };
}
