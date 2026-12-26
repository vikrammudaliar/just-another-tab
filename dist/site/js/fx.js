// The page's picture-to-picture transitions, drawn with three.js: one WebGL canvas, laid over whichever picture is
// changing for the second or two the change takes, and gone again after.
//   roto    the pictures are cards on a turning wheel: the camera pulls back, the old picture swings away round the
//           pivot as the next one swings in from the other side, smeared by the speed of the turn and casting its
//           shadow, and the camera pushes back in as it lands level
//             wheel  a big wheel under the picture (the scenes window: a later scene comes in from the right)
//             dial   a pivot at the bottom middle, half a turn: the new card rises from below as the old one sets
//                    (the hours: a later hour turns clockwise, the way the sun goes)
//   twist   a new place opens out of its own sun: the old sky falls into the sun, zooming and twisting, while the new
//           one comes out of it, untwisting, through an opening whose edge is lit (wandering to a city, and home)
// Nothing is drawn until a transition starts; three.js itself loads after the page has opened.
import { gsap } from '../vendor/gsap.js';

const KIND = { roto: 0, twist: 1 };
const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const FRAG = `
uniform sampler2D uFrom, uTo;
uniform float uP, uKind, uDir, uA, uFromAR, uToAR, uSpan, uZoom, uBlur;
uniform vec2 uO, uC, uRes;
varying vec2 vUv;
const float PI = 3.14159265;
vec2 cover(vec2 uv, float ar) { vec2 s = uA > ar ? vec2(1., ar / uA) : vec2(uA / ar, 1.); return (uv - .5) * s + .5; }
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec2 toA(vec2 uv) { return (uv - .5) * vec2(uA, 1.); }
vec2 toU(vec2 p) { return p / vec2(uA, 1.) + .5; }
// how far P is outside a card turned by a about the pivot (<0 inside), with corners rounded by r
float cardDist(vec2 P, float a, float r) {
  vec2 q = uC + rot(P - uC, -a), h = abs(q) - vec2(uA * .5, .5) + r;
  return length(max(h, 0.)) + min(max(h.x, h.y), 0.) - r;
}
// a card: the whole picture, turned by a about the pivot, smeared along the turn; rgb and how much of it is there
vec4 card(sampler2D t, float ar, vec2 P, float a, float smear, float r, float px) {
  vec3 acc = vec3(0.);
  float cov = 0.;
  for (int i = 0; i < 7; i++) {
    float k = float(i) / 3. - 1.;
    float b = a + k * smear;
    float inside = 1. - smoothstep(-px, px, cardDist(P, b, r));
    vec2 q = uC + rot(P - uC, -b);
    acc += texture2D(t, cover(toU(q), ar)).rgb * inside;
    cov += inside;
  }
  return vec4(acc / max(cov, 1e-4), cov / 7.);
}
void main() {
  float e = uP, env = sin(PI * e), px = 1.5 / uRes.y;
  vec3 col;
  if (uKind < .5) {
    // the camera pulls back mid-turn: everything is seen smaller, about the middle of the picture
    float z = 1. - uZoom * env;
    vec2 P = toA(vUv) / z;
    float r = .035 * env, smear = uBlur * env * uSpan;
    float aOld = e * uSpan * uDir, aNew = (e - 1.) * uSpan * uDir;
    vec4 o = card(uFrom, uFromAR, P, aOld, smear, r, px / z);
    vec4 n = card(uTo, uToAR, P, aNew, smear, r, px / z);
    // the dark behind the cards, lit a little from the middle
    vec2 v = vUv - .5;
    vec3 bg = mix(vec3(.05, .06, .1), vec3(.008, .01, .02), clamp(length(v * vec2(uA, 1.)) * 1.3, 0., 1.));
    col = mix(bg, o.rgb * (1. - .3 * env), o.a);
    // the new card's shadow on the old card and the dark
    float dn = cardDist(P, aNew, r);
    col *= 1. - .62 * env * (1. - smoothstep(-.01, .16, dn)) * (1. - n.a);
    col = mix(col, n.rgb, n.a);
    // a line of light along the new card's edge
    col += vec3(1., .95, .88) * .5 * env * exp(-abs(dn) * 220.) * smoothstep(.02, .2, env);
  } else {
    // twist: an opening grows out of the sun at uO
    vec2 P = toA(vUv), O = toA(uO), Q = P - O;
    float rr = length(Q), far = length(vec2(uA * .5 + abs(O.x), .5 + abs(O.y)));
    float d = e * far * 1.16 - rr, k = clamp(rr / far, 0., 1.);
    // the old sky falls into the sun, zooming in and twisting, smeared toward it
    vec3 a = vec3(0.);
    for (int i = 0; i < 5; i++) {
      float s = 1. + 1.9 * e * (1. + float(i) * .07 * env);
      vec2 qo = O + rot(Q, -e * 1.8 * uDir * (1. - .5 * k)) / s;
      a += texture2D(uFrom, cover(toU(qo), uFromAR)).rgb;
    }
    a = a / 5. * (1. - .55 * e);
    // the new sky comes out of it, zoomed in and twisted, settling as it opens
    vec2 qi = O + rot(Q, (1. - e) * 2.3 * uDir * (1. - .45 * k)) / mix(2.4, 1., e);
    vec3 c = texture2D(uTo, cover(toU(qi), uToAR)).rgb;
    col = mix(a, c, smoothstep(-.006, .006, d));
    // the edge of the opening is lit like the sun
    col += vec3(1., .8, .55) * .75 * env * exp(-abs(d) * 24.);
  }
  gl_FragColor = vec4(col, 1.);
}`;

export const fx = { ok: false };
let T = null, R = null, U = null, scene = null, cam = null, cv = null, run = null, loading = null;

/** load three.js and set the canvas up (once); resolves to whether WebGL transitions are available */
export function loadFx() {
  if (loading) return loading;
  loading = (async () => {
    try {
      T = await import('../vendor/three.js');
      R = new T.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
      R.outputColorSpace = T.LinearSRGBColorSpace;    // the pictures' colours as they are, with no conversion
      R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      cv = R.domElement;
      cv.className = 'fx'; cv.setAttribute('aria-hidden', 'true');
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); fx.ok = false; if (run) finish(run, true); });
      const blank = texOf(Object.assign(document.createElement('canvas'), { width: 2, height: 2 }));
      U = {
        uFrom: { value: blank }, uTo: { value: blank }, uP: { value: 0 }, uKind: { value: 0 }, uDir: { value: 1 }, uA: { value: 1.6 },
        uFromAR: { value: 1 }, uToAR: { value: 1 }, uSpan: { value: .8 }, uZoom: { value: .2 }, uBlur: { value: .06 },
        uO: { value: new T.Vector2(.5, .5) }, uC: { value: new T.Vector2(0, -2.3) }, uRes: { value: new T.Vector2(1, 1) },
      };
      scene = new T.Scene();
      cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false }));
      mesh.frustumCulled = false;
      scene.add(mesh);
      R.setSize(8, 8, false); R.render(scene, cam);     // compile the shader now, not at the first transition
      fx.ok = true;
    } catch (err) { console.warn('transitions', err); fx.ok = false; }
    return fx.ok;
  })();
  return loading;
}

function texOf(img) {
  const t = new T.Texture(img);
  t.minFilter = t.magFilter = T.LinearFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = T.MirroredRepeatWrapping;       // a picture zoomed past its own edge shows itself mirrored, not black
  t.needsUpdate = true;
  return t;
}
const ratio = img => (img.naturalWidth || img.width) / Math.max(1, img.naturalHeight || img.height);

/** a decoded picture, for the far side of a transition */
export function picture(src) {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return (img.decode?.() ?? new Promise((ok, no) => { img.onload = ok; img.onerror = no; })).then(() => img);
}

/** the picture a stage is showing right now: its poster as it's drawn (drift and all), with the live scene's canvases
 *  over it. A WebGL scene's last frame can't be read back everywhere, so for those it's the poster alone. */
export function capture(host) {
  const k = Math.min(devicePixelRatio || 1, 1.5), out = document.createElement('canvas');   // its own size: the camera may be turning it
  out.width = Math.max(2, Math.round(host.offsetWidth * k)); out.height = Math.max(2, Math.round(host.offsetHeight * k));
  const g = out.getContext('2d'), W = out.width, H = out.height;
  g.fillStyle = '#070b16'; g.fillRect(0, 0, W, H);
  const img = host.querySelector('.poster:not(.next)');
  if (img?.complete && img.naturalWidth) {
    const t = getComputedStyle(img).transform, m = t && t !== 'none' ? new DOMMatrix(t) : null;
    g.save();
    if (m) { g.translate(W / 2 + m.e * k, H / 2 + m.f * k); g.scale(m.a, m.d); g.translate(-W / 2, -H / 2); }
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
    g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    g.restore();
  }
  const live = host.querySelector('.live.on');
  if (live) {
    try {
      for (const c of live.querySelectorAll('canvas')) {
        if (!c.width || !c.height || c.offsetWidth < 1 || c.getContext('2d') === null) continue;
        g.drawImage(c, c.offsetLeft * k, c.offsetTop * k, c.offsetWidth * k, c.offsetHeight * k);
      }
    } catch {}
  }
  return out;
}

const PRESET = {
  wheel: { duration: 1.5, ease: 'power2.inOut' },
  dial: { duration: 1.7, ease: 'power2.inOut' },
  twist: { duration: 2.1, ease: 'power2.inOut' },
};
/**
 * Lay the canvas over `host` showing `from`, then, once `to` (a picture, or a promise of one) is ready, play the
 * transition and take the canvas away. Returns a promise of whether it played to the end, or null when WebGL isn't
 * there (the caller falls back to its own CSS). The canvas covers the host the moment this returns, so the caller can
 * change what's under it straight away.
 *   kind   'roto' or 'twist'
 *   pivot  for roto: 'wheel' (a big wheel under the picture) or 'dial' (the bottom middle, half a turn)
 *   dir    1 or -1: which way it turns (for roto, 1 brings the next picture in from the right)
 *   origin [x%, y%]: where a twist opens from
 */
export function play(host, from, to, { kind = 'roto', dir = 1, pivot = 'wheel', origin = [50, 30], duration } = {}) {
  if (!fx.ok) return null;
  if (run) finish(run, true);
  const w = host.offsetWidth, h = host.offsetHeight;
  if (w < 4 || h < 4) return null;
  const how = kind === 'twist' ? 'twist' : pivot === 'dial' ? 'dial' : 'wheel', p = PRESET[how], A = w / h;
  R.setSize(w, h, false);
  const tf = texOf(from);
  U.uKind.value = KIND[kind] ?? 0;
  U.uFrom.value = tf; U.uTo.value = tf; U.uFromAR.value = U.uToAR.value = ratio(from);
  U.uP.value = 0; U.uDir.value = dir < 0 ? -1 : 1; U.uA.value = A;
  U.uRes.value.set(w, h);
  U.uO.value.set(origin[0] / 100, 1 - origin[1] / 100);
  // the dial turns half way round: the new card rises from below the bottom edge, the old one sets the other way
  if (how === 'dial') { U.uC.value.set(0, -.56); U.uSpan.value = Math.PI; U.uZoom.value = .34; U.uBlur.value = .011; }
  else {
    // the wheel is big enough, and turns far enough, that the two cards pass side by side with a gap between
    const Rw = 2.3;
    U.uC.value.set(0, -Rw); U.uSpan.value = (A + .34) / Rw; U.uZoom.value = .24; U.uBlur.value = .024;
  }
  const live = host.querySelector(':scope > .live');
  live ? live.after(cv) : host.append(cv);
  R.render(scene, cam);
  const state = { tex: [tf], tween: null, done: null };
  state.guard = setTimeout(() => finish(state, true), 5000);   // the next picture never came: let the page show itself
  run = state;
  const promise = new Promise(res => { state.done = res; });
  Promise.resolve(to).then(img => {
    if (run !== state) return;
    const tt = texOf(img);
    state.tex.push(tt);
    U.uTo.value = tt; U.uToAR.value = ratio(img);
    const d = duration ?? p.duration;
    clearTimeout(state.guard);
    state.guard = setTimeout(() => finish(state), (d * 3 + 1) * 1000);   // on a machine too slow to draw it, it ends anyway
    state.tween = gsap.to(U.uP, {
      value: 1, duration: d, ease: p.ease,
      onUpdate: () => R.render(scene, cam),
      onComplete: () => finish(state),
    });
  }).catch(() => { if (run === state) finish(state, true); });
  return promise;
}
function finish(state, early = false) {
  if (state.over) return;
  state.over = true;
  clearTimeout(state.guard);
  state.tween?.kill();
  if (run === state) { run = null; cv.remove(); }
  for (const t of state.tex) t.dispose();
  state.done?.(!early);
}
