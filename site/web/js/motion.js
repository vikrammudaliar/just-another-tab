// The camera work, with GSAP's ScrollTrigger: as the page scrolls, its pictures pan, zoom and turn into place, and
// they push in and turn away again as they go.
//   the hero        pushes in hard and turns as the page leaves it; its words go first
//   the scenes      the window swings up into place from its bottom corner
//   the clock       grows out of the dark, then keeps pushing in, the colours behind it turning
//   a whole day     the frames drift across, closing in
//   the stars, the rain, dawn   each picture arrives steeply tilted and close, turns level as it fills the screen (the
//                   window around it opening as it does), then pushes in and turns the other way as it leaves
//   the hours       each section's hour, outlined as big as the screen, drifts up and across behind it, growing
//   the sunrise     the title runs across it, with the scroll
// None of it with reduced motion, and none of it until the page has opened (the opening has its own camera).
import { gsap, ScrollTrigger } from '../vendor/gsap.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const scrub = (trigger, start, end) => ({ trigger, start, end, scrub: true, invalidateOnRefresh: true });

let started = false;
export function startMotion() {
  if (started || reduced) return;
  started = true;
  gsap.defaults({ ease: 'none' });

  // (each turn is paired with enough zoom that the picture still covers its frame, even on a tall phone screen)
  gsap.timeline({ scrollTrigger: scrub('.hero', 'top top', 'bottom top') })
    .to('.hero .stage', { scale: 1.45, rotation: -10, yPercent: 4 }, 0)
    .to('.hero-copy', { yPercent: -60, opacity: 0, duration: .6 }, 0)
    .to('.hero-ui', { '--hy': '-160px', duration: .6 }, 0);

  gsap.fromTo('.gallery-window', { rotation: -14, yPercent: 30, scale: .78, transformOrigin: '0% 100%' },
    { rotation: 0, yPercent: 0, scale: 1, ease: 'power1.out', scrollTrigger: scrub('.gallery-window', 'top bottom', 'top 22%') });

  // the clock section is 420vh: the first 100vh brings it in, the rest is pinned
  gsap.timeline({ scrollTrigger: scrub('.faces', 'top bottom', 'bottom bottom') })
    .fromTo('.faces-clock', { scale: .3 }, { scale: 1, duration: 1, ease: 'power2.out' }, 0)
    .to('.faces-clock', { scale: 1.2, duration: 3.2 }, 1)
    .fromTo('.faces-bg', { rotation: -20, scale: 1.5 }, { rotation: 40, scale: 1.75, duration: 4.2 }, 0);

  gsap.fromTo('.day-frames, .day-stage', { scale: 1.2, xPercent: -2.4 },
    { scale: 1.05, xPercent: 2.4, scrollTrigger: scrub('.day', 'top bottom', 'bottom top') });

  // the full-bleed pictures, from their top meeting the bottom of the screen to their bottom leaving the top: in
  // (the first half), level for a moment, then out
  for (const [sel, turn] of [['.sky', 15], ['.sound', -15], ['.final', 13]]) {
    const s = $(sel), stage = $('.stage', s), copy = $('.over', s);
    gsap.timeline({ scrollTrigger: scrub(s, 'top bottom', 'bottom top') })
      .fromTo(stage, { rotation: turn, scale: 1.65 }, { rotation: 0, scale: 1, duration: 1, ease: 'power2.out' }, 0)
      .fromTo(copy, { y: 220 }, { y: 0, duration: 1, ease: 'power2.out' }, 0)
      .to(stage, { rotation: -turn * .6, scale: 1.4, duration: .7, ease: 'power1.in' }, 1.3)
      .to(copy, { y: -140, duration: .7 }, 1.3);
  }

  // each section's hour, as big as the screen, drifts up and across as the section passes, growing as it goes
  document.querySelectorAll('.bigtime').forEach((el, k) => {
    const side = k % 2 ? 1 : -1;
    gsap.fromTo(el, { yPercent: 55, xPercent: 10 * side, rotation: -4 * side, scale: .8 },
      { yPercent: -55, xPercent: -10 * side, rotation: 4 * side, scale: 1.12, scrollTrigger: scrub(el.closest('section'), 'top bottom', 'bottom top') });
  });

  // the title across the sunrise: it runs on its own, faster and leaning while the page is scrolled, and backwards
  // when it's scrolled back; it rests when it's off screen
  const mq = $('.mq');
  if (mq) {
    mq.append(...[...mq.children].map(n => n.cloneNode(true)));
    const loop = gsap.to(mq, { xPercent: -50, duration: 34, repeat: -1, paused: true });
    loop.totalTime(loop.duration() * 100);   // room to run backwards
    const lean = gsap.quickTo(mq, 'skewX', { duration: .5, ease: 'power3' });
    let settle = 0;
    ScrollTrigger.create({
      trigger: '.sunrise', start: 'top bottom', end: 'bottom top',
      onToggle: s => (s.isActive ? loop.resume() : loop.pause()),
      onUpdate: s => {
        const v = s.getVelocity(), dir = s.direction;
        gsap.to(loop, { timeScale: dir * Math.min(9, 1 + Math.abs(v) / 260), duration: .25, overwrite: true });
        lean(gsap.utils.clamp(-14, 14, -v / 160));
        clearTimeout(settle);
        settle = setTimeout(() => { gsap.to(loop, { timeScale: dir, duration: 1.4, overwrite: true }); lean(0); }, 140);
      },
    });
  }
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
