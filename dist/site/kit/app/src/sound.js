// Ambient sound, made on the fly with Web Audio (no recordings): rain and its drops, wind, water lapping at the shore,
// thunder a moment after each lightning flash, and each scene's own: surf, gulls and a foghorn on the paper coast; a
// brook's bubbles and a bamboo knocker by the koi; a temple bell over the ink lake
// and the peaks, a hawk over the peaks and the boat creaking on the lake; the waterfall by the watercolour lake; sand
// hissing in the sand picture, the hum of the magnet under the ferrofluid, and traffic far off with a horn now and then
// in the dot city; a music box over leaves or water in the knitted world; leaves rustling and a woodpecker in the poly forest; dry grass
// or water and leaves among the silhouettes, whose animals call only when clicked; surf and a hum in the dark on the ocean of light, whose whales sing only when clicked; a neighbour's radio
// and, by night, a train far off in the 90s village; birds through a window and a clock ticking by the shadow wall, wind
// chimes behind the glass; a record crackling, a clock and a few soft chords in the cozy room; the clockwork's ticking, on its beat; a slow hum of the night
// under the night sky. The wild scenes hear
// the season too: songbirds by day and an owl at night, crickets on warm nights, cicadas in the heat, and in India's
// seasons the koel in spring and summer, and peacocks and a chorus of frogs in the monsoon. Live scenes can ask for a
// sound of their own (a frog's plop, a gust, a swell) through cue().
// Off by default and quiet; it fades out whenever the tab is hidden, so only the tab you are looking at plays.

const AC = globalThis.AudioContext || globalThis.webkitAudioContext;

/** A few seconds of looping stereo noise; the end is cross-faded into the start so the loop has no seam. */
function noise(ctx, kind, seconds = 6) {
  const rate = ctx.sampleRate, fade = Math.round(rate * 0.25), len = Math.round(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(len + fade);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < raw.length; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'pink') {   // Paul Kellet's filter
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      } else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; raw[i] = last * 3.5; }
      else raw[i] = w;
    }
    const out = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) out[i] = i < fade ? raw[i] * (i / fade) + raw[len + i] * (1 - i / fade) : raw[i];
  }
  return buf;
}

const WARM = new Set(['summer', 'autumn', 'hot', 'monsoon', 'postmonsoon']);
const exp = rate => -Math.log(1 - Math.random()) / rate;   // seconds to the next event, at so many a second

// each animal's call, for cue(): the voice is Ambience.call(), `a`; when, where and how loud come from the scene
const vary = (list, by = 0.06) => { const k = 1 + (Math.random() * 2 - 1) * by; return list.map(f => f * k); };
export const BEASTS = {
  lion: (a, t, p, v) => {   // the roar, then grunts dying away
    const mouth = [[260, 1.6, 1.4], [620, 2.5, 1], [1150, 3, 0.4]];
    a.call(t, p, { f: vary([85, 165, 150, 95, 70]), len: 2.1, peak: 0.34 * v, mouth, rough: 0.16, roughRate: 27, breath: 0.35, attack: 0.35 });
    for (let k = 0; k < 3; k++) a.call(t + 2.25 + k * 0.6, p, { f: [110, 78], len: 0.42, peak: 0.24 * v * (1 - k * 0.22), mouth, rough: 0.18, roughRate: 26, breath: 0.4 });
  },
  tiger: (a, t, p, v) => { const mouth = [[340, 1.6, 1.3], [820, 2.5, 1], [1700, 3, 0.35]]; a.call(t, p, { f: vary([130, 240, 215, 110]), len: 1.35, peak: 0.32 * v, mouth, rough: 0.2, roughRate: 34, breath: 0.4, attack: 0.16 }); a.call(t + 1.6, p, { f: [120, 85], len: 0.8, peak: 0.18 * v, mouth, rough: 0.25, roughRate: 24, breath: 0.6 }); },
  leopard: (a, t, p, v) => { for (let k = 0; k < 6; k++) a.call(t + k * 0.3, p, { f: k % 2 ? [150, 130] : [105, 95], len: 0.24, peak: 0.24 * v, mouth: [[k % 2 ? 900 : 480, 1.5, 1.2], [1500, 3, 0.4]], rough: 0.3, roughRate: 36, breath: 0.9 }); },   // like a saw through wood
  lynx: (a, t, p, v) => { a.call(t, p, { f: vary([330, 560, 700, 520, 340]), len: 1.15, peak: 0.38 * v, mouth: [[850, 2.5, 1], [2100, 4, 0.6]], rough: 0.05, roughRate: 31, breath: 0.1, attack: 0.2 }); a.call(t + 1.35, p, { f: [180, 130], len: 0.7, peak: 0.27 * v, rough: 0.22, breath: 0.4 }); },
  bear: (a, t, p, v) => { const mouth = [[300, 1.5, 1.3], [700, 2.5, 0.8]]; a.call(t, p, { f: vary([95, 135, 120, 85]), len: 1.6, peak: 0.32 * v, mouth, rough: 0.24, roughRate: 21, breath: 0.5, attack: 0.2 }); for (const d of [1.8, 2.15]) a.call(t + d, p, { f: [100, 75], len: 0.24, peak: 0.18 * v, mouth, rough: 0.2, breath: 1.2 }); },
  elephant: (a, t, p, v) => {   // a rumble under a brassy blast
    a.call(t, p, { f: [68, 84, 70], len: 1.7, peak: 0.16 * v, mouth: [[150, 1.2, 1.5], [420, 2, 0.6]], rough: 0.05, roughRate: 17 });
    a.call(t + 0.15, p, { f: vary([420, 820, 980, 900, 620]), len: 1.35, peak: 0.24 * v, mouth: [[950, 1.8, 1], [2100, 3, 0.8], [3300, 4, 0.35]], rough: 0.07, roughRate: 47, breath: 0.15, attack: 0.08 });
  },
  rhino: (a, t, p, v) => { for (const [d, l] of [[0, 0.3], [0.42, 0.22], [0.75, 0.55]]) a.call(t + d, p, { f: [105, 70], len: l, peak: 0.24 * v, mouth: [[380, 1.2, 1], [1300, 1.5, 0.8]], rough: 0.25, roughRate: 23, breath: 1.6, attack: 0.02 }); },   // snorts
  zebra: (a, t, p, v) => { for (let k = 0; k < 5; k++) { a.call(t + k * 0.36, p, { f: vary([520, 860, 740], 0.03), len: 0.17, peak: 0.4 * v * (1 - k * 0.1), mouth: [[950, 2.5, 1], [2300, 4, 0.5]], rough: 0.06, roughRate: 60, breath: 0.2, attack: 0.02 }); a.call(t + k * 0.36 + 0.18, p, { f: [330, 260], len: 0.14, peak: 0.26 * v * (1 - k * 0.1), rough: 0.1, breath: 0.5, attack: 0.02 }); } },   // kwa-ha, kwa-ha
  giraffe: (a, t, p, v) => { a.call(t, p, { f: [92, 104, 98, 90], len: 2, peak: 0.26 * v, type: 'triangle', mouth: [[180, 1, 1.6], [400, 2, 0.8]], vibrato: 0.02, attack: 0.4 }); a.call(t + 2.1, p, { f: [120, 90], len: 0.3, peak: 0.16 * v, breath: 1.8, attack: 0.02 }); },   // a low hum and a snort
  oryx: (a, t, p, v) => { for (const d of [0, 0.7]) a.call(t + d, p, { f: vary([125, 165, 130]), len: 0.5, peak: 0.29 * v, mouth: [[420, 2, 1.2], [1000, 3, 0.5]], rough: 0.05, breath: 0.15 }); },
  kudu: (a, t, p, v) => { for (const d of [0, 0.85]) a.call(t + d, p, { f: vary([340, 380, 190]), len: 0.32, peak: 0.27 * v, mouth: [[650, 1.8, 1.2], [1500, 3, 0.5]], rough: 0.18, roughRate: 55, breath: 0.6, attack: 0.012 }); },   // a hoarse bark
  ostrich: (a, t, p, v) => { for (const [d, l] of [[0, 0.32], [0.5, 0.32], [1, 1.1]]) a.call(t + d, p, { f: [105, 122, 100], len: l, peak: 0.42 * v, type: 'triangle', mouth: [[160, 1, 1.6], [330, 2, 0.8]], attack: 0.08 }); },   // booms: hoo, hoo, hooo
  stag: (a, t, p, v) => { const mouth = [[430, 2, 1.2], [1050, 3, 0.7], [2000, 4, 0.2]]; a.call(t, p, { f: vary([105, 175, 190, 165, 110]), len: 2.1, peak: 0.3 * v, mouth, rough: 0.09, roughRate: 38, breath: 0.2, attack: 0.25 }); for (const d of [2.2, 2.6]) a.call(t + d, p, { f: [135, 95], len: 0.28, peak: 0.2 * v, mouth, rough: 0.12, breath: 0.4 }); },   // the roar of the rut
  elk: (a, t, p, v) => { a.call(t, p, { f: vary([330, 780, 1350, 1900, 1950, 1850, 700]), len: 2.7, peak: 0.16 * v, type: 'triangle', mouth: [[1100, 0.7, 1], [2000, 1.5, 0.9]], vibrato: 0.008, breath: 0.05, attack: 0.3 }); for (const d of [2.85, 3.2, 3.55]) a.call(t + d, p, { f: [170, 115], len: 0.2, peak: 0.2 * v, rough: 0.1, breath: 0.4 }); },   // a bugle climbing to a whistle
  moose: (a, t, p, v) => { for (const [d, l] of [[0, 0.45], [0.8, 0.45], [1.6, 0.9]]) a.call(t + d, p, { f: vary([118, 150, 112]), len: l, peak: 0.3 * v, mouth: [[330, 2.5, 1.3], [950, 4, 0.7]], rough: 0.06, breath: 0.15 }); },
  doe: (a, t, p, v) => { for (const d of [0, 0.75]) a.call(t + d, p, { f: vary([420, 520, 290]), len: 0.26, peak: 0.33 * v, mouth: [[800, 2, 1.1], [1900, 3, 0.5]], rough: 0.08, roughRate: 50, breath: 0.35, attack: 0.015 }); },
  roe: (a, t, p, v) => { for (const d of [0, 0.55, 1.2]) a.call(t + d, p, { f: vary([470, 560, 250]), len: 0.24, peak: 0.26 * v, mouth: [[700, 1.8, 1.2], [1600, 3, 0.6]], rough: 0.22, roughRate: 62, breath: 0.5, attack: 0.01 }); },
  fawn: (a, t, p, v) => { for (const d of [0, 0.45]) a.call(t + d, p, { f: vary([880, 1250, 960]), len: 0.26, peak: 0.26 * v, type: 'triangle', mouth: [[1200, 1.5, 1.2], [2600, 3, 0.6]], vibrato: 0.03 }); },   // a thin bleat for its mother
  fox: (a, t, p, v) => { for (const d of [0, 0.3, 0.6]) a.call(t + d, p, { f: vary([620, 980, 560]), len: 0.19, peak: 0.24 * v, mouth: [[1100, 2, 1.1], [2500, 3, 0.6]], rough: 0.14, roughRate: 70, breath: 0.35, attack: 0.012 }); },
  wolf: (a, t, p, v) => { const mouth = [[520, 1.2, 1.1], [1000, 2, 0.6]], f = vary([255, 420, 470, 465, 440, 290]); a.call(t, p * 0.7, { f, len: 3.4, peak: 0.2 * v, type: 'triangle', mouth, vibrato: 0.007, breath: 0.03, attack: 0.5 }); a.call(t + 1.1, -p * 0.6, { f: f.map(x => x * 1.19), len: 3.1, peak: 0.06 * v, type: 'triangle', mouth, vibrato: 0.009, attack: 0.7 }); },   // and one far off answers
  boar: (a, t, p, v) => { for (let k = 0; k < 4; k++) a.call(t + k * 0.27 + Math.random() * 0.05, p, { f: [115, 85], len: 0.17, peak: 0.36 * v, mouth: [[420, 1.6, 1.2], [1200, 2.5, 0.6]], rough: 0.35, roughRate: 32, breath: 0.6, attack: 0.02 }); if (Math.random() < 0.4) a.call(t + 1.2, p, { f: [900, 1500, 1100], len: 0.4, peak: 0.14 * v, mouth: [[1800, 2, 1]], rough: 0.1 }); },
  ibex: (a, t, p, v) => { for (const d of [0, 0.6]) a.call(t + d, p, { f: vary([360, 410, 330]), len: 0.45, peak: 0.48 * v, mouth: [[900, 2.5, 1], [2200, 4, 0.5]], trill: 13, breath: 0.1 }); },
  chamois: (a, t, p, v) => { for (const d of [0, 0.7]) a.call(t + d, p, { f: vary([2300, 2700, 2050]), len: 0.32, peak: 0.17 * v, type: 'triangle', mouth: [[2400, 1.5, 1]], breath: 0.25, attack: 0.02 }); },   // a warning whistle through the nose
  rabbit: (a, t, p, v) => { for (const d of [0, 0.22]) a.tone(t + d, p, 'sine', [150, 62], 0.13, 0.3 * v, 500, 0.7, 0.003); },   // a thump of the hind feet
  crane: (a, t, p, v) => { for (const [d, l] of [[0, 0.34], [0.42, 0.34], [0.84, 0.7]]) a.call(t + d, p, { f: vary([640, 860, 800], 0.03), len: l, peak: 0.44 * v, mouth: [[1000, 2, 1], [2200, 3, 0.8]], trill: 27, attack: 0.02 }); },
  peacock: (a, t, p, v) => { for (const d of [0, 0.95]) a.call(t + d, p, { f: vary([520, 980, 1020, 610]), len: 0.72, peak: 0.4 * v, mouth: [[1150, 2, 1], [2500, 3.5, 0.7]], rough: 0.02, roughRate: 40, attack: 0.09 }); },
  geese: (a, t, p, v) => { for (let k = 0; k < 6; k++) a.call(t + k * 0.24 + Math.random() * 0.12, p + (Math.random() - 0.5) * 0.2, { f: vary(k % 2 ? [430, 560, 470] : [330, 400, 350], 0.08), len: 0.17, peak: 0.29 * v, mouth: [[900, 3, 1], [1900, 4, 0.5]], rough: 0.04, attack: 0.02 }); },
  alpaca: (a, t, p, v) => { a.call(t, p, { f: vary([250, 300, 285, 340]), len: 1.1, peak: 0.3 * v, type: 'triangle', mouth: [[420, 1.5, 1.4], [900, 2.5, 0.5]], vibrato: 0.02, attack: 0.15 }); a.call(t + 1.25, p, { f: vary([330, 280]), len: 0.5, peak: 0.24 * v, type: 'triangle', mouth: [[420, 1.5, 1.4]], vibrato: 0.02 }); },   // a hum, asking
  duck: (a, t, p, v) => { for (let k = 0; k < 4; k++) a.call(t + k * 0.23, p, { f: vary([310, 340, 240], 0.04), len: 0.16, peak: 0.7 * v * (1 - k * 0.15), mouth: [[1050, 3, 1.1], [2300, 4, 0.6]], rough: 0.06, roughRate: 55, attack: 0.012 }); },
  chick: (a, t, p, v) => { for (const d of [0, 0.17, 0.42, 0.57]) a.tone(t + d, p, 'sine', [3100 + Math.random() * 300, 4300, 3300], 0.075, 0.14 * v, 7000, 0.7, 0.008); },
  parrot: (a, t, p, v) => { for (const [d, f, l] of [[0, [700, 1500, 1250], 0.3], [0.42, [900, 1750, 800], 0.34], [0.9, [1300, 900, 1500], 0.24]]) a.call(t + d, p, { f: vary(f), len: l, peak: 0.25 * v, mouth: [[1700, 2, 1], [3100, 3, 0.7]], rough: 0.13, roughRate: 74, breath: 0.2, attack: 0.02 }); },
  eagle: (a, t, p, v) => { for (let k = 0; k < 6; k++) a.tone(t + (k ? 0.25 : 0) + k * 0.13, p, 'triangle', k ? [2900 - k * 90, 2200 - k * 80] : [2300, 3000, 2700], k ? 0.09 : 0.26, 0.17 * v, 5200, 0.7, 0.012); },   // a thin, high chatter
  penguin: (a, t, p, v) => { for (const [d, l] of [[0, 0.2], [0.27, 0.2], [0.55, 0.6]]) a.call(t + d, p, { f: vary([260, 390, 330]), len: l, peak: 0.62 * v, mouth: [[850, 2.5, 1.1], [1900, 3, 0.5]], trill: 24, rough: 0.05, attack: 0.025 }); },
  whale: (a, t, p, v) => { a.call(t, p, { f: vary([150, 210, 330, 260, 180]), len: 2.6, peak: 0.3 * v, type: 'triangle', mouth: [[300, 1, 1.4], [700, 2, 0.6]], vibrato: 0.015, attack: 0.5 }); a.call(t + 2.3, p, { f: vary([420, 610, 520]), len: 1.3, peak: 0.14 * v, type: 'triangle', mouth: [[620, 1.2, 1.2]], vibrato: 0.02, attack: 0.3 }); a.burst(t + 0.15, p, 0.8, 0.05 * v, 'highpass', 2600); },   // a song, and the spout
  calf: (a, t, p, v) => { a.call(t, p, { f: vary([330, 470, 620, 540]), len: 1.1, peak: 0.2 * v, type: 'triangle', mouth: [[620, 1, 1.3]], vibrato: 0.02, attack: 0.2 }); a.call(t + 1.2, p, { f: vary([560, 780]), len: 0.6, peak: 0.13 * v, type: 'triangle', mouth: [[800, 1.2, 1.2]], vibrato: 0.02, attack: 0.12 }); },   // a small, high answer to its mother
  dolphin: (a, t, p, v) => { for (let k = 0; k < 9; k++) a.burst(t + k * 0.034 * (1 - k * 0.03), p, 0.012, 0.11 * v, 'bandpass', 5200); for (const [d, f] of [[0.34, [5200, 8200, 6800]], [0.66, [6200, 9200, 5400]]]) a.tone(t + d, p, 'sine', vary(f), 0.26, 0.085 * v, 11000, 0.7, 0.03); },   // clicks, then two whistles
  orca: (a, t, p, v) => { a.call(t, p, { f: vary([620, 900, 860, 1500]), len: 0.85, peak: 0.2 * v, mouth: [[1100, 1.6, 1], [2400, 2.5, 0.6]], vibrato: 0.01, attack: 0.05 }); a.call(t + 1, p, { f: vary([880, 760, 1250]), len: 0.5, peak: 0.14 * v, mouth: [[1200, 1.6, 1], [2600, 2.5, 0.5]], attack: 0.04 }); },
  narwhal: (a, t, p, v) => { for (let k = 0; k < 16; k++) a.burst(t + k * 0.055 * (1 - k * 0.022), p, 0.012, 0.09 * v, 'bandpass', 3400); a.tone(t + 0.75, p, 'sine', vary([1400, 2300, 1900]), 0.6, 0.09 * v, 6000, 0.7, 0.08); },
  whaleshark: (a, t, p, v) => { a.tone(t, p, 'triangle', [70, 88, 62], 2.2, 0.26 * v, 420, 0.7, 0.6); a.burst(t + 0.3, p, 1.4, 0.04 * v, 'lowpass', 500); },   // it has no voice: the water it moves
  manta: (a, t, p, v) => { for (const d of [0, 0.8]) a.tone(t + d, p, 'sine', [150, 235, 130], 0.8, 0.17 * v, 700, 0.7, 0.25); a.burst(t + 0.1, p, 0.9, 0.05 * v, 'lowpass', 900); },   // two slow wingbeats
  jelly: (a, t, p, v) => { [523, 784, 988, 1319].forEach((f, k) => a.tone(t + k * 0.13, p, 'sine', [f, f * 1.004], 1.5, 0.075 * v, 5000, 0.7, 0.04)); },   // a soft chord of glass
  octopus: (a, t, p, v) => { for (let k = 0; k < 6; k++) a.tone(t + k * 0.09 + Math.random() * 0.03, p, 'sine', [240 + k * 60, 620 + k * 90], 0.07, 0.12 * v, 2400, 0.7, 0.006); },   // bubbles
  turtle: (a, t, p, v) => { a.call(t, p, { f: [130, 165, 120], len: 0.7, peak: 0.28 * v, type: 'triangle', mouth: [[360, 1.5, 1.3]], breath: 0.7, attack: 0.12 }); },
  frog: (a, t, p, v) => { for (const [d, l] of [[0, 0.16], [0.24, 0.16], [0.5, 0.34]]) a.call(t + d, p, { f: vary([190, 240, 205], 0.04), len: l, peak: 0.46 * v, mouth: [[620, 2.5, 1.1], [1500, 3.5, 0.7]], trill: 38, attack: 0.012 }); },   // the pond's: rrk, rrk, rrrrk
  bluebird: (a, t, p, v) => { for (const [d, f] of [[0, [2600, 3400]], [0.16, [3300, 2500]], [0.36, [2500, 3000, 3700]], [0.56, [3500, 2700]]]) a.tone(t + d, p, 'sine', f, 0.12, 0.13 * v, 7000, 0.7, 0.012); },
  hummingbird: (a, t, p, v) => { a.tone(t, p, 'triangle', [52, 58, 50], 0.9, 0.16 * v, 600, 0.7, 0.1, 0); for (const d of [0.1, 0.24, 0.33]) a.tone(t + d, p, 'sine', [5200, 6100], 0.04, 0.045 * v, 9000, 0.7, 0.005); },
  hooves: (a, t, p, v) => { for (let k = 0; k < 9; k++) { const at = t + (k / 3 | 0) * 0.36 + (k % 3) * 0.09; a.tone(at, p, 'sine', [130, 58], 0.09, 0.2 * v * (1 - k * 0.07), 420, 0.7, 0.002); a.burst(at, p, 0.04, 0.05 * v * (1 - k * 0.07), 'bandpass', 700); } },
  // the 90s village: its cattle and hens, its people, and its things: radio, television, bicycle bell, handpump, kettle
  moo: (a, t, p, v) => { a.call(t, p, { f: vary([128, 172, 165, 150, 118]), len: 1.5, peak: 0.3 * v, mouth: [[310, 1.6, 1.4], [720, 2.5, 0.7]], rough: 0.05, roughRate: 22, attack: 0.16 }); },
  cluck: (a, t, p, v) => { for (const [d, k] of [[0, 1], [0.17, 1], [0.34, 1.05], [0.56, 1.5]]) a.call(t + d, p, { f: vary([470 * k, 620 * k, 430 * k], 0.04), len: k > 1.2 ? 0.26 : 0.09, peak: 0.34 * v, mouth: [[900, 2.4, 1], [1900, 3, 0.6]], attack: 0.01 }); },
  giggle: (a, t, p, v) => { for (let k = 0; k < 5; k++) a.call(t + k * 0.13, p, { f: vary([560 - k * 22, 690 - k * 26, 500 - k * 20], 0.04), len: 0.1, peak: 0.2 * v * (1 - k * 0.12), type: 'triangle', mouth: [[850, 1.8, 1.2], [2300, 3, 0.7]], breath: 0.3, attack: 0.012 }); },
  chuckle: (a, t, p, v) => { for (let k = 0; k < 4; k++) a.call(t + k * 0.17, p, { f: vary([190 - k * 8, 225 - k * 10, 160 - k * 6], 0.04), len: 0.13, peak: 0.22 * v * (1 - k * 0.14), mouth: [[620, 1.8, 1.2], [1250, 3, 0.5]], breath: 0.25, attack: 0.015 }); },
  snore: (a, t, p, v) => { a.call(t, p, { f: vary([78, 92, 70]), len: 1.1, peak: 0.24 * v, mouth: [[260, 1.4, 1.3], [700, 2.5, 0.3]], rough: 0.2, roughRate: 21, breath: 0.4, attack: 0.3 }); a.burst(t + 1.4, p, 0.7, 0.05 * v, 'bandpass', 900); },
  bangles: (a, t, p, v) => { for (const d of [0, 0.07, 0.13, 0.3, 0.36]) for (const f of [3300, 4700]) a.chime(t + d + Math.random() * 0.01, p, f * (0.97 + Math.random() * 0.06), 0.03 * v, 0.16); },
  bicycle: (a, t, p, v) => { for (const q of [0, 0.42]) for (let k = 0; k < 7; k++) { a.chime(t + q + k * 0.038, p, 2350, 0.07 * v, 0.3); a.chime(t + q + k * 0.038, p, 3520, 0.035 * v, 0.2); } },
  pump: (a, t, p, v) => { for (let k = 0; k < 3; k++) { a.tone(t + k * 0.85, p, 'sawtooth', [420, 620, 510], 0.26, 0.05 * v, 1700, 5, 0.04); a.tone(t + k * 0.85 + 0.34, p, 'triangle', [150, 90], 0.12, 0.16 * v, 600, 0.8, 0.004); a.burst(t + k * 0.85 + 0.36, p, 0.55, 0.12 * v, 'bandpass', 1500); } },
  sizzle: (a, t, p, v) => { a.burst(t, p, 1.3, 0.13 * v, 'highpass', 4200); for (let k = 0; k < 9; k++) a.burst(t + Math.random() * 1.1, p, 0.018, 0.2 * v, 'bandpass', 2600 + Math.random() * 2000); },
  // a tune out of a small speaker, made up on the spot: mostly steps, home at the end
  song: (a, t, p, v) => { const S = [523, 587, 659, 698, 784, 880, 988, 1047]; let i = 2 + Math.floor(Math.random() * 4), q = 0; a.burst(t, p, 0.12, 0.08 * v, 'bandpass', 1800); for (let k = 0; k < 15; k++) { const l = k === 14 ? 0.7 : k % 4 === 3 ? 0.36 : 0.18, f = k === 14 ? S[0] * 2 : S[i]; a.tone(t + 0.15 + q, p, 'sawtooth', [f * 0.985, f, f], l * 1.05, 0.075 * v, 1900, 1.6, 0.02, k % 4 === 3 ? 6 : 0); if (k % 2 === 0) a.tone(t + 0.15 + q, p, 'triangle', [k % 4 ? 150 : 98, 80], 0.09, 0.12 * v, 700, 1, 0.003); q += l; i = Math.max(0, Math.min(7, i + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.8 ? 1 : 2))); } },
  static: (a, t, p, v) => { for (let k = 0; k < 5; k++) a.burst(t + k * 0.27, p, 0.3, (0.16 - k * 0.02) * v, 'bandpass', 2200 + (k % 2) * 1700); a.tone(t + 0.3, p, 'square', [900, 2100, 700, 1500], 0.8, 0.02 * v, 2600, 3, 0.1); },
  tractor: (a, t, p, v) => { a.tone(t, p, 'square', [330, 330], 0.32, 0.09 * v, 1200, 0.8, 0.01); for (let k = 0; k < 14; k++) a.tone(t + 0.45 + k * 0.11, p, 'triangle', [95, 52], 0.08, 0.2 * v, 420, 0.8, 0.004); },
  bat: (a, t, p, v) => { a.tone(t, p, 'triangle', [560, 300], 0.07, 0.3 * v, 1900, 1.2, 0.001); a.burst(t, p, 0.035, 0.3 * v, 'bandpass', 1400); },
  kettle: (a, t, p, v) => { a.tone(t, p, 'sine', [1500, 2150, 2250, 2200], 1.2, 0.07 * v, 5000, 0.7, 0.25); a.burst(t, p, 1.2, 0.06 * v, 'highpass', 3600); for (const d of [1.0, 1.18, 1.3]) a.chime(t + d, p, 2900 + Math.random() * 500, 0.05 * v, 0.25); },
  phone: (a, t, p, v) => { for (const d of [0, 0.6]) for (const f of [1250, 1560]) a.tone(t + d, p, 'square', [f, f], 0.42, 0.045 * v, 3000, 1, 0.01, 22); },
  marbles: (a, t, p, v) => { for (let k = 0; k < 8; k++) a.chime(t + k * 0.07 + Math.random() * 0.05, p, 3900 + Math.random() * 1700, 0.06 * v * (1 - k * 0.08), 0.09); },
  switch: (a, t, p, v) => { a.burst(t, p, 0.012, 0.32 * v, 'bandpass', 2900); a.tone(t, p, 'triangle', [720, 420], 0.03, 0.12 * v, 2400, 0.8, 0.001); },
  // the whole village at once, when the power goes and when it is back
  aww: (a, t, p, v) => { for (let k = 0; k < 8; k++) { const f = (k % 2 ? 210 : 390) * (0.88 + Math.random() * 0.26); a.call(t + Math.random() * 0.16, p + (Math.random() - 0.5) * 0.9, { f: [f * 1.25, f * 1.1, f * 0.8], len: 1.1, peak: 0.06 * v, mouth: [[600, 1.6, 1.2], [1000, 2.5, 0.6]], breath: 0.25, attack: 0.1 }); } },
  hurray: (a, t, p, v) => { for (let k = 0; k < 9; k++) { const f = (k % 3 ? 430 : 230) * (0.88 + Math.random() * 0.26); a.call(t + Math.random() * 0.2, p + (Math.random() - 0.5) * 0.9, { f: [f, f * 1.45, f * 1.6, f * 1.2], len: 0.95, peak: 0.055 * v, mouth: [[800, 1.6, 1.2], [1500, 2.5, 0.7]], breath: 0.3, attack: 0.06 }); } for (let k = 0; k < 12; k++) a.burst(t + 0.4 + Math.random() * 0.9, p + (Math.random() - 0.5) * 0.9, 0.02, 0.08 * v, 'bandpass', 1500); },
  train: (a, t, p, v) => { for (const [d, l] of [[0, 0.6], [0.85, 1.5]]) for (const f of [311, 392, 466]) a.tone(t + d, p, 'sawtooth', [f * 0.97, f, f, f * 0.98], l, 0.035 * v, 1300, 0.7, 0.08); for (let k = 0; k < 14; k++) a.burst(t + 1.2 + (k >> 1) * 0.42 + (k % 2) * 0.12, p, 0.05, 0.09 * v, 'lowpass', 500); },
  aeroplane: (a, t, p, v) => { a.tone(t, p, 'sawtooth', [92, 104, 112, 98, 84], 3.4, 0.1 * v, 520, 0.8, 1.1, 14); a.burst(t, p, 3, 0.03 * v, 'lowpass', 700); },
  cowbells: (a, t, p, v) => { for (const d of [0.5, 0.82, 1.2]) for (const f of [587, 845]) a.tone(t + d, p, 'square', [f, f], 0.3, 0.035 * v, 2400, 1.2, 0.003); },
  // the wind-up animals of the clockwork: ratchets, reeds, music-box pins and bellows
  brassbeetle: (a, t, p, v) => { for (let k = 0; k < 7; k++) a.burst(t + k * 0.045, p, 0.02, 0.16 * v, 'bandpass', 2600 + k * 160); a.tone(t + 0.35, p, 'sawtooth', [92, 128, 122, 96], 1.5, 0.12 * v, 900, 1.4, 0.12); a.tone(t + 0.35, p, 'triangle', [184, 256, 244, 192], 1.5, 0.07 * v, 1800, 1, 0.12); },
  purr: (a, t, p, v) => { for (let k = 0; k < 68; k++) { const b = k % 34, q = Math.sin(Math.PI * (b + 1) / 35); a.burst(t + k * 0.041, p, 0.05, (k < 34 ? 0.30 : 0.22) * v * q, 'lowpass', k < 34 ? 210 : 165); } },   // the cozy room's cat, a breath in and a breath out
  brassbird: (a, t, p, v) => { [2093, 2637, 3136, 2794, 3520, 3136].forEach((f, k) => { a.chime(t + k * 0.1, p, f, 0.05 * v, 0.7); }); for (let k = 0; k < 10; k++) a.burst(t + k * 0.05, p, 0.03, 0.05 * v, 'bandpass', 900); },
  brassoctopus: (a, t, p, v) => { a.burst(t, p, 0.9, 0.1 * v, 'highpass', 3000); for (let k = 0; k < 7; k++) a.tone(t + 0.15 + k * 0.1 + Math.random() * 0.03, p, 'sine', [190 + k * 45, 520 + k * 70], 0.08, 0.13 * v, 2000, 0.7, 0.006); a.chime(t + 0.2, p, 415, 0.06 * v, 1.2); },
  brassowl: (a, t, p, v) => { for (const [d, l] of [[0, 0.3], [0.42, 0.16], [0.64, 0.75]]) { a.tone(t + d, p, 'sine', [370, 392, 366], l, 0.2 * v, 1200, 0.7, 0.05); a.tone(t + d, p, 'triangle', [740, 784, 732], l, 0.035 * v, 2400, 0.7, 0.05); a.burst(t + d, p, l, 0.02 * v, 'bandpass', 1500); } for (let k = 0; k < 12; k++) a.burst(t + k * 0.13, p, 0.014, 0.07 * v, 'bandpass', 3300); },
  brassdragonfly: (a, t, p, v) => { a.tone(t, p, 'sawtooth', [148, 236, 210, 262, 150], 1.2, 0.09 * v, 1500, 2, 0.06); a.tone(t, p, 'square', [296, 472, 420, 524, 300], 1.2, 0.025 * v, 2600, 2, 0.06); a.chime(t + 0.9, p, 2489, 0.05 * v, 0.9); },
  brasssnail: (a, t, p, v) => { for (let k = 0; k < 18; k++) a.burst(t + 1.4 * (k / 18) ** 1.5, p, 0.016, 0.12 * v, 'bandpass', 2100); a.tone(t, p, 'triangle', [520, 390, 262], 0.5, 0.1 * v, 1600, 0.7, 0.01); },
  shake: (a, t, p, v) => { for (let k = 0; k < 11; k++) a.burst(t + k * 0.075, p, 0.055, 0.6 * v * Math.sin((k + 1) / 12 * Math.PI), 'bandpass', k % 2 ? 1500 : 900); },   // a wet coat shaken out
};

export class Ambience {
  /** @param {(state: string) => void} onState hears 'off', 'playing' or 'waiting' (the browser wants a click first) */
  constructor(onState = () => {}) {
    this.ctx = null; this.on = false; this.volume = 0.6; this.mood = null; this.onState = onState;
    this.rates = {}; this.nextAt = {};
    document.addEventListener('visibilitychange', () => this.visibility());
    const unlock = () => { if (this.ctx?.state === 'suspended' && !document.hidden) this.ctx.resume(); };
    addEventListener('pointerdown', unlock, true);
    addEventListener('keydown', unlock, true);
  }

  get state() { return !this.ctx ? 'off' : this.ctx.state === 'running' ? 'playing' : 'waiting'; }

  /** Turn the sound on or off and set its volume (0..1); cheap to call often. */
  set(on, volume) {
    this.volume = volume;
    if (on && !this.ctx && AC) this.build();
    else if (!on && this.ctx) this.teardown();
    this.on = on;
    this.level();
  }

  /**
   * Match the sound to the painting.
   * @param {{wx, heavy, time, season, sounds}} st sounds: the theme's own ({water, sea, falls, hiss, hum, indoor, wild, city, leaves, grass, vinyl, drone, muffled, voices})
   */
  update(st) {
    this.mood = st;
    if (!this.ctx) return;
    const { wx, heavy, time, season } = st, S = st.sounds || {}, has = v => (S.voices || []).includes(v);
    const night = time === 'night', day = time === 'day' || time === 'dawn', calm = wx === 'clear' || wx === 'cloudy' || wx === 'fog' || wx === 'haze';
    const fine = wx === 'clear' || wx === 'cloudy' || wx === 'haze', wet = wx === 'rain' || wx === 'storm', cold = season === 'winter' || season === 'plum' || season === 'cool';
    const lake = !!S.water, wild = !!S.wild;
    const target = {
      rain: wx === 'rain' ? (heavy ? 0.42 : 0.3) : wx === 'storm' ? 0.48 : 0,
      rumble: wx === 'rain' ? (heavy ? 0.22 : 0.14) : wx === 'storm' ? 0.3 : 0,
      wind: S.indoor ? 0 : Math.max(lake || S.sea || !calm ? 0 : 0.25, ({ clear: 0.05, cloudy: 0.11, fog: 0.05, haze: 0.06, dust: 0.34, rain: 0.06, snow: 0.12, storm: 0.2 }[wx] ?? 0.08) * (cold ? 1.4 : 1)),   // a breeze where there is no lake
      water: lake && calm ? 0.22 : lake && wx === 'snow' ? 0.08 : 0,
      surf: S.sea ? (wx === 'storm' ? 0.5 : wet || wx === 'dust' ? 0.36 : 0.26) : 0,
      hiss: S.hiss ? (wx === 'dust' || wx === 'storm' ? 0.07 : 0.03) : 0,
      hum: S.hum ? (night ? 0.028 : 0.035) : 0,
      traffic: S.city ? (night ? 0.08 : 0.13) : 0,
      falls: S.falls ? (wet ? 0.26 : 0.2) : 0,
      leaves: S.leaves ? ({ clear: 0.05, cloudy: 0.08, fog: 0.03, haze: 0.05, dust: 0.12, rain: 0.06, snow: 0.04, storm: 0.14 }[wx] ?? 0.05) : 0,
      grass: S.grass ? (wx === 'dust' || wx === 'storm' ? 0.03 : 0.015) : 0,
      vinyl: S.vinyl ? 0.012 : 0,
      drone: S.drone ? (night ? 0.03 : time === 'dusk' || time === 'dawn' ? 0.012 : 0) : 0,
      cicadas: wild && !night && fine && (season === 'hot' || season === 'summer') ? (season === 'hot' ? 0.06 : 0.04) : 0,
      crickets: (wild || S.crickets) && night && calm && WARM.has(season) ? 1 : 0,
    };
    const now = this.ctx.currentTime;
    for (const [k, v] of Object.entries(target)) this.bus[k].gain.setTargetAtTime(v, now, 1.5);
    this.dropRate = wx === 'rain' ? (heavy ? 16 : 8) : wx === 'storm' ? 18 : 0;
    this.storm = wx === 'storm';
    this.cricketsOn = !!target.crickets;
    this.crackling = !!S.vinyl; this.muffled = !!S.muffled;
    // voices: how many a second of each
    const r = {};
    if (wild && fine && !night) r.birds = (time === 'dawn' ? 0.45 : time === 'day' ? 0.16 : 0.08) * (cold ? 0.35 : 1);
    if (wild && night && calm) r.owl = 1 / 45;
    if (has('bell') && wx !== 'storm') r.bell = time === 'dawn' || time === 'dusk' ? 1 / 50 : 1 / 110;
    if (has('gulls') && day && wx !== 'storm' && wx !== 'fog') r.gulls = 1 / 14;
    if (has('foghorn') && (wx === 'fog' || wx === 'storm' || wx === 'dust')) r.foghorn = 1 / 32;
    if (has('bees') && !night && fine && !cold) r.bees = 1 / 9;
    if (has('drips')) r.drips = wet ? 1.4 : wx === 'fog' ? 0.6 : S.indoor ? 0.12 : time === 'dawn' ? 0.25 : 0;
    if (has('bubbles') && calm) r.bubbles = 3;
    if (has('bamboo')) r.bamboo = 1 / 40;
    if (S.city && wx !== 'storm') r.horn = night ? 1 / 90 : 1 / 32;
    if (wild && (season === 'spring' || season === 'hot') && !night && !wet && wx !== 'dust') r.koel = 1 / 28;
    if (wild && season === 'monsoon' && !night && wx !== 'storm') r.peacock = 1 / 50;
    if (wild && season === 'monsoon' && (night || time === 'dusk' || wet)) r.frogs = night ? 4 : 2;
    // each scene's own voices
    if (has('hawk') && day && fine) r.hawk = 1 / 70;
    if (has('creak') && calm) r.creak = 1 / 25;
    if (has('musicbox')) r.musicbox = 1 / 50;
    if (has('doves') && day && fine) r.doves = 1 / 18;
    if (has('lion') && night && calm) r.lion = 1 / 60;
    if (has('chimes')) r.chimes = wx === 'cloudy' || wx === 'dust' || wx === 'storm' || wx === 'rain' ? 1 / 12 : 1 / 30;
    if (has('keys')) r.keys = 1 / 35;
    if (has('rooster') && time === 'dawn') r.rooster = 1 / 20; else if (has('rooster') && time === 'day') r.rooster = 1 / 120;
    if (has('sheep') && day) r.sheep = 1 / 30;
    if (has('woodpecker') && day && !wet) r.woodpecker = 1 / 35;
    if (has('cowbell') && day) r.cowbell = 1 / 14;
    if (has('radio') && calm) r.radio = night || time === 'dusk' ? 1 / 22 : 1 / 45;
    if (has('train') && night) r.train = 1 / 75;
    if (has('peacock') && day && !wet) r.peacock = Math.max(r.peacock || 0, 1 / 45);
    this.ticking = has('tick');
    for (const k of Object.keys(this.nextAt)) if (!r[k]) delete this.nextAt[k];
    this.rates = r;
  }

  /** A roll of thunder, a second or three after the flash. */
  thunder() {
    if (!this.ctx || !this.storm || this.ctx.state !== 'running') return;
    const ctx = this.ctx, t = ctx.currentTime + 0.8 + Math.random() * 2.6, len = 4 + Math.random() * 3;
    const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this.brown; lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(130, t + 1.4);
    g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 + Math.random() * 0.4, t + 0.12 + Math.random() * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(lp); lp.connect(g); g.connect(this.master);
    src.start(t, Math.random() * 2); src.stop(t + len + 0.1);
  }

  /** A sound a scene asks for: 'plop', 'drip', 'ting', 'gust', 'mist', 'wash', 'pour', 'squeak', 'tinkle', 'blip', 'pop', 'baa', 'hoot', 'howl', 'yip', 'flutter', 'meow', 'roar', 'trumpet', 'drum' or 'rooster', the clockwork's 'escape', 'ratchet', 'gear', 'whirr', 'steam', 'chime' or 'cuckoo', the tiny city's 'beep', 'toot' or 'paint'; or an animal by name ('lion', 'stag', 'crane': see BEASTS), its 'hooves' or its 'shake'. @param pan -1..1, or 0..1 across the screen @param level how near, 0..1, for the animals */
  cue(name, pan = 0.5, level = 1) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.on) return;
    const t = this.ctx.currentTime + 0.01, p = Math.max(-0.9, Math.min(0.9, pan * 1.6 - 0.8));
    if (BEASTS[name]) { BEASTS[name](this, t, p, level * 0.72); return; }
    ({ plop: () => this.plop(t, p, 0.12), drip: () => this.tap(t, p), gust: () => this.whoosh(t, p, 2.6, 0.32, [280, 1300, 380], this.pink),
      ting: () => this.ting(t, p), mist: () => this.burst(t, p, 0.5, 0.05, 'highpass', 3200), wash: () => this.whoosh(t, p, 3.2, 0.3, [260, 1100, 300], this.pink),
      pour: () => this.burst(t, p, 0.9, 0.06, 'bandpass', 4200), squeak: () => this.squeak(t, p), tinkle: () => this.tinkle(t, p),
      blip: () => this.tone(t, p, 'square', [280, 860], 0.14, 0.03, 2800, 0.7, 0.004), pop: () => this.pop(t, p),
      escape: () => { this.burst(t, p, 0.022, 0.11 * level, 'bandpass', level < 1 ? 2500 : 3300); this.tone(t, p, 'sine', [level < 1 ? 900 : 1180, 700], 0.03, 0.035 * level, 3000, 0.7, 0.002); },   // the clockwork's tick, and its tock
      ratchet: () => { this.burst(t, p, 0.02, 0.2 * level, 'bandpass', 2300); this.burst(t + 0.025, p, 0.016, 0.12 * level, 'bandpass', 3700); }, chime: () => { for (const [d, f] of [[0, 1047], [0.16, 1319], [0.32, 1568]]) this.chime(t + d, p, f, 0.05, 1.6); },
      gear: () => { for (let k = 0; k < 16; k++) this.burst(t + 1.7 * (k / 16) ** 1.7, p, 0.02, 0.1 * level * (1 - k / 20), 'bandpass', 1700 + (k % 2) * 700); this.tone(t, p, 'triangle', [210, 150, 90], 1.3, 0.02 * level, 700, 1, 0.03); },
      whirr: () => { for (let k = 0; k < 46; k++) this.burst(t + 3.4 * (k / 46) ** 1.6, p, 0.02, 0.05 * level * (1 - k / 52), 'bandpass', 1500 + (k % 3) * 600); this.tone(t, p, 'triangle', [90, 260, 170, 80], 3.2, 0.035 * level, 900, 1, 0.2); },
      steam: () => { this.burst(t, p, 1.1, 0.055 * level, 'highpass', 2800); this.tone(t, p, 'sine', [1150, 1480, 1390], 0.6, 0.012 * level, 4000, 0.7, 0.08); }, cuckoo: () => { this.tone(t, p, 'sine', [784, 784], 0.24, 0.07, 2400, 0.7, 0.02); this.tone(t + 0.36, p, 'sine', [622, 622], 0.42, 0.07, 2400, 0.7, 0.02); },
      beep: () => { for (const [d, l] of [[0, 0.07], [0.12, 0.13]]) for (const f of [587, 740]) this.tone(t + d, p, 'square', [f, f], l, 0.02 * level, 2200, 0.7, 0.005); }, toot: () => { for (const [d, l] of [[0, 0.28], [0.42, 0.7]]) for (const f of [523, 659, 784]) this.tone(t + d, p, 'triangle', [f * 0.985, f, f], l, 0.04 * level, 2600, 0.7, 0.03); },   // the tiny city's cars and its train
      paint: () => { this.burst(t, p, 0.35, 0.05 * level, 'lowpass', 900); [392, 523, 659, 784].forEach((f, k) => this.tone(t + 0.05 + k * 0.06, p, 'sine', [f * 0.8, f], 0.16, 0.045 * level, 2400, 0.7, 0.008)); },   // colour poured over a building
      baa: () => this.baa(t, p), hoot: () => this.voice('owl', t, p), howl: () => this.howl(t, p), yip: () => this.yip(t, p), flutter: () => this.flutter(t, p),
      meow: () => this.meow(t, p), roar: () => this.roar(t, p, 0.08), trumpet: () => this.trumpet(t, p), drum: () => this.dhol(t, p, 0.06), rooster: () => this.rooster(t, p, 0.06), peacock: () => this.voice('peacock', t, p) }[name] || (() => {}))();
  }

  build() {
    const ctx = this.ctx = new AC();
    ctx.onstatechange = () => this.onState(this.state);
    const limiter = ctx.createDynamicsCompressor();   // keeps thunder and heavy rain from clipping
    limiter.threshold.value = -16; limiter.ratio.value = 6; limiter.attack.value = 0.01; limiter.release.value = 0.4;
    limiter.connect(ctx.destination);
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(limiter);
    const pink = this.pink = noise(ctx, 'pink'), brown = this.brown = noise(ctx, 'brown'); this.white = noise(ctx, 'white', 1);
    const filter = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const lfo = (rate, depth, param, type = 'sine') => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); };
    // source → filters → swell (slow movement) → level (what update() sets) → master
    const bed = (buf, nodes, swell) => {
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.start(0, Math.random() * buf.duration);
      return chain(src, nodes, swell);
    };
    const chain = (src, nodes, swell) => {
      const sw = ctx.createGain(), level = ctx.createGain(); level.gain.value = 0;
      let n = src; for (const x of nodes) { n.connect(x); n = x; }
      n.connect(sw); sw.connect(level); level.connect(this.master);
      if (swell) { sw.gain.value = swell[0]; swell.slice(1).forEach(([rate, depth]) => lfo(rate, depth, sw.gain)); }
      return level;
    };
    const windBand = filter('bandpass', 480, 0.8); lfo(0.07, 260, windBand.frequency);
    // the magnet's hum: a low mains tone and its overtones, beating slowly
    const hum = ctx.createGain(); hum.gain.value = 0.5;
    for (const [f, a] of [[55, 1], [110.4, 0.5], [165, 0.18]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = a; o.connect(g); g.connect(hum); o.start(); }
    // the night's drone: an open chord, low and soft, its voices drifting a little against each other
    const drone = ctx.createGain(); drone.gain.value = 0.35;
    for (const [f, a] of [[110, 1], [164.8, 0.7], [220.4, 0.55], [329.6, 0.25], [659.5, 0.06]]) { const o = ctx.createOscillator(), gn = ctx.createGain(); o.frequency.value = f; gn.gain.value = a; o.connect(gn); gn.connect(drone); lfo(0.05 + f / 10000, f * 0.002, o.frequency); o.start(); }
    // voices heard through a window: everything above a low murmur taken off
    this.muffle = filter('lowpass', 1100); this.muffle.connect(this.master);
    // cicadas: a band of high noise chopped forty times a second
    const chop = ctx.createGain(); chop.gain.value = 0.5; lfo(43, 0.5, chop.gain, 'square');
    this.bus = {
      rain: bed(pink, [filter('highpass', 500), filter('lowpass', 7000)]),
      rumble: bed(brown, [filter('lowpass', 420)]),
      wind: bed(brown, [windBand], [0.65, [0.05, 0.35]]),
      water: bed(brown, [filter('lowpass', 360)], [0.62, [0.17, 0.3], [0.29, 0.18]]),
      surf: bed(pink, [filter('bandpass', 650, 0.5), filter('lowpass', 2400)], [0.5, [0.085, 0.48], [0.031, 0.15]]),   // waves coming in and drawing back
      hiss: bed(this.white, [filter('highpass', 2600), filter('lowpass', 8500)], [0.7, [0.05, 0.25]]),
      hum: chain(hum, [filter('lowpass', 380)], [0.8, [0.21, 0.15]]),
      cicadas: bed(this.white, [filter('bandpass', 6200, 5), chop], [0.6, [0.04, 0.4]]),
      traffic: bed(brown, [filter('highpass', 45), filter('lowpass', 300)], [0.6, [0.06, 0.3], [0.023, 0.22]]),   // a city's roar, swelling as cars pass
      falls: bed(pink, [filter('bandpass', 1100, 0.4), filter('lowpass', 4200)], [0.85, [0.13, 0.08]]),   // a waterfall: a steady roar
      leaves: bed(pink, [filter('bandpass', 3000, 0.7)], [0.55, [0.08, 0.5], [0.21, 0.2]]),   // leaves rustling as the wind comes and goes
      grass: bed(this.white, [filter('highpass', 4500), filter('lowpass', 9000)], [0.6, [0.05, 0.4]]),   // dry grass hissing
      vinyl: bed(this.white, [filter('bandpass', 5000, 0.3)]),   // the surface of a record
      drone: chain(drone, [filter('lowpass', 900)], [0.7, [0.03, 0.3]]),   // the night's slow hum
      crickets: ctx.createGain(),
    };
    this.bus.crickets.gain.value = 0; this.bus.crickets.connect(this.master);
    this.crickets = [4300, 4720, 5150].map((f, i) => ({ f, pan: [-0.6, 0.15, 0.7][i], period: 0.55 + Math.random() * 0.35, next: 0, restUntil: 0, level: 0.025 - i * 0.004 }));
    this.nextDrop = 0; this.nextAt = {}; this.nextTick = 0; this.nextCrackle = 0;
    this.timer = setInterval(() => this.schedule(), 100);
    if (this.mood) this.update(this.mood);
    this.onState(this.state);
  }

  teardown() {
    const ctx = this.ctx; this.ctx = null;
    clearInterval(this.timer);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => ctx.close(), 600);
    this.onState('off');
  }

  level() {
    if (!this.ctx) return;
    const audible = this.on && !document.hidden ? this.volume * 2.4 : 0;
    this.master.gain.setTargetAtTime(audible, this.ctx.currentTime, audible ? 0.8 : 0.2);
  }

  visibility() {
    if (!this.ctx) return;
    if (document.hidden) { this.level(); clearTimeout(this.sleep); this.sleep = setTimeout(() => document.hidden && this.ctx?.suspend(), 700); }
    else { clearTimeout(this.sleep); this.ctx.resume().catch(() => {}); this.level(); }
  }

  /** Every tenth of a second: queue the raindrops, cricket chirps and voices due in the next quarter second. */
  schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, until = now + 0.25;
    if (this.nextDrop < now) this.nextDrop = now;
    if (this.dropRate) while (this.nextDrop < until) { this.drop(this.nextDrop); this.nextDrop += exp(this.dropRate); }
    if (this.cricketsOn) for (const c of this.crickets) {
      if (c.next < now) c.next = now + Math.random() * c.period;
      while (c.next < until) {
        if (c.next >= c.restUntil) this.chirp(c.next, c);
        if (Math.random() < 0.04) c.restUntil = c.next + 2 + Math.random() * 5;   // crickets pause now and then
        c.next += c.period * (0.9 + Math.random() * 0.2);
      }
    }
    if (this.ticking) {   // a clock: tick, tock, once a second
      if (this.nextTick < now) this.nextTick = Math.ceil(now);
      while (this.nextTick < until) { this.burst(this.nextTick, 0.35, 0.03, Math.round(this.nextTick) % 2 ? 0.05 : 0.04, 'bandpass', Math.round(this.nextTick) % 2 ? 3400 : 2700); this.nextTick += 1; }
    }
    if (this.crackling) {   // a record's crackle: tiny clicks, now and then a louder one
      if (this.nextCrackle < now) this.nextCrackle = now;
      while (this.nextCrackle < until) { this.burst(this.nextCrackle, Math.random() * 1.2 - 0.6, 0.004 + Math.random() * 0.006, Math.random() < 0.1 ? 0.03 : 0.004 + Math.random() * 0.008, 'highpass', 2200); this.nextCrackle += exp(7); }
    }
    for (const [name, rate] of Object.entries(this.rates)) {
      if (this.nextAt[name] == null || this.nextAt[name] < now - 1) this.nextAt[name] = now + exp(rate) * (rate < 0.2 ? 0.5 : 1);
      while (this.nextAt[name] < until) { this.voice(name, this.nextAt[name], Math.random() * 1.6 - 0.8); this.nextAt[name] += exp(rate); }
    }
  }

  voice(name, t, pan) {
    // birds and the like come through a window, muffled, where the scene asks
    this.route = this.muffled && ['birds', 'koel', 'peacock', 'owl', 'frogs'].includes(name) ? this.muffle : null;
    try { this.say(name, t, pan); } finally { this.route = null; }
  }

  say(name, t, pan) {
    const r = Math.random;
    switch (name) {
      case 'birds': return this.song(t, pan);
      case 'owl': for (const [d, f, l] of [[0, 400, 0.32], [0.55, 380, 0.22], [0.85, 380, 0.5]]) this.tone(t + d, pan, 'sine', [f, f * 0.94], l, 0.05, 900); return;
      case 'bell': return this.bell(t, pan * 0.4);
      case 'gulls': { const n = 2 + Math.floor(r() * 3), f = 1300 + r() * 400; for (let i = 0; i < n; i++) this.tone(t + i * (0.32 + r() * 0.1), pan, 'sawtooth', [f, f * 1.35, f * 0.9], 0.28, 0.06, 2400, 2.5); return; }
      case 'foghorn': for (const [d, f] of [[0, 92], [2.4, 78]]) this.tone(t + d, pan * 0.3, 'sawtooth', [f, f], 2.1, 0.07, 520, 0.7, 0.35); return;
      case 'bees': return this.buzz(t, pan);
      case 'drips': return this.plop(t, pan, 0.035 + r() * 0.03, 1400 + r() * 1400);
      case 'bubbles': return this.plop(t, pan * 0.6, 0.012 + r() * 0.012, 500 + r() * 900, 0.04);
      case 'bamboo': this.whoosh(t, pan, 0.8, 0.04, [900, 1300, 900], this.white); this.knock(t + 0.75, pan); return;
      case 'koel': { const n = 3 + Math.floor(r() * 4), f = 620 + r() * 80; for (let i = 0; i < n; i++) { const k = 1 + i * 0.07; this.tone(t + i * 0.75, pan, 'triangle', [f * k, f * 1.3 * k], 0.14, 0.04, 2400); this.tone(t + i * 0.75 + 0.17, pan, 'triangle', [f * 1.2 * k, f * 1.75 * k], 0.36, 0.05, 2400); } return; }
      case 'peacock': for (let i = 0; i < 2 + Math.floor(r() * 2); i++) this.tone(t + i * 0.9, pan, 'sawtooth', [560, 980, 640], 0.62, 0.11, 1500, 1.8); return;
      case 'horn': { const f = 330 + r() * 120; for (let i = 0; i < 1 + Math.floor(r() * 2); i++) { this.tone(t + i * 0.24, pan * 0.7, 'square', [f, f], 0.17, 0.008, 1100, 0.7, 0.01); this.tone(t + i * 0.24, pan * 0.7, 'square', [f * 1.26, f * 1.26], 0.17, 0.006, 1100, 0.7, 0.01); } return; }
      case 'frogs': { const f = 140 + r() * 120; this.tone(t, pan, 'square', [f, f * 0.9], 0.18 + r() * 0.2, 0.035, 900, 0.8, 0.01, 22 + r() * 10); return; }
      case 'hawk': for (const [d, a] of [[0, 1], [0.95, 0.7]]) this.tone(t + d, pan * 0.6, 'sine', [3300, 3500, 2500], 0.85, 0.022 * a, 5000, 0.7, 0.03); return;
      case 'creak': this.tone(t, pan * 0.4, 'sawtooth', [140, 110, 150], 0.6, 0.04, 900, 3, 0.05, 35); return;
      case 'musicbox': { const scale = [1047, 1175, 1319, 1568, 1760, 2093], n = 4 + Math.floor(r() * 4); let i = Math.floor(r() * scale.length); for (let k = 0; k < n; k++) { i = Math.max(0, Math.min(scale.length - 1, i + (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 2)))); this.chime(t + k * 0.28, pan * 0.5, scale[i], 0.018, 0.9); } return; }
      case 'doves': for (const [d, f, l] of [[0, 430, 0.32], [0.45, 450, 0.28], [0.85, 400, 0.5]]) this.tone(t + d, pan, 'sine', [f, f * 0.88], l, 0.035, 900, 0.7, 0.06); return;
      case 'lion': return this.roar(t, pan * 0.7, 0.035);
      case 'chimes': { const scale = [1568, 1760, 2093, 2349, 2637, 3136], n = 3 + Math.floor(r() * 4); for (let k = 0; k < n; k++) this.chime(t + k * (0.12 + r() * 0.3), pan + (r() - 0.5) * 0.4, scale[Math.floor(r() * scale.length)], 0.012, 2.4); return; }
      case 'keys': return this.keys(t, pan * 0.4);
      case 'rooster': return this.rooster(t, pan * 0.6, 0.035);
      case 'sheep': return this.baa(t, pan);
      case 'woodpecker': { const n = 10 + Math.floor(r() * 8); for (let k = 0; k < n; k++) this.tone(t + k * 0.055, pan, 'triangle', [1150, 900], 0.02, 0.03 * (1 - k / (n + 4)), 3000, 0.7, 0.001); return; }
      case 'cowbell': { const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const d = k * (0.3 + r() * 0.25); this.tone(t + d, pan, 'square', [587, 587], 0.22, 0.025, 1300, 2, 0.002); this.tone(t + d, pan, 'square', [845, 845], 0.18, 0.018, 1300, 2, 0.002); } return; }
      case 'radio': this.route = this.muffle; return BEASTS.song(this, t, pan * 0.5, 0.42);   // next door's, over the wall
      case 'train': this.route = this.muffle; return BEASTS.train(this, t, pan * 0.4, 0.4);
    }
  }

  /* ---------- the voices' instruments ---------- */

  /**
   * An animal's call, made the way a throat makes one: a buzzing source gliding through freqs, roughened, with some breath
   * in it, through the resonances of a throat and mouth.
   * @param {{f: number[], len: number, peak?: number, type?: string, mouth?: number[][], rough?: number, roughRate?: number, breath?: number, attack?: number, vibrato?: number, trill?: number}} o
   *   mouth: resonances [Hz, sharpness, gain]; rough: how much the pitch rasps, as a share of it; trill: beats a second that chop it
   */
  call(t, pan, { f, len, peak = 0.12, type = 'sawtooth', mouth = [[500, 2, 1], [1300, 3, 0.5]], rough = 0, roughRate = 30, breath = 0, attack = 0.05, vibrato = 0, trill = 0 }) {
    const ctx = this.ctx, end = t + len, sum = ctx.createGain(), env = ctx.createGain(), out = this.pan(pan), mid = f.reduce((a, b) => a + b, 0) / f.length;
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(f[0], t);
    f.slice(1).forEach((v, i) => osc.frequency.exponentialRampToValueAtTime(v, t + len * (i + 1) / (f.length - 1)));
    const wobble = (kind, rate, depth, to) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = kind; o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(to); o.start(t); o.stop(end + 0.1); };
    if (rough) { wobble('sawtooth', roughRate, mid * rough, osc.frequency); wobble('triangle', roughRate * 1.63, mid * rough * 0.6, osc.frequency); }
    if (vibrato) wobble('sine', 5.5, mid * vibrato, osc.frequency);
    osc.connect(sum); osc.start(t); osc.stop(end + 0.1);
    if (breath) { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = this.pink; n.loop = true; g.gain.value = breath * 4; n.connect(g); g.connect(sum); n.start(t, Math.random() * 4); n.stop(end + 0.1); }
    for (const [hz, q, a] of mouth) { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = hz; b.Q.value = q; g.gain.value = a; sum.connect(b); b.connect(g); g.connect(env); }
    env.gain.value = 0; env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(peak, t + Math.min(attack, len * 0.45)); env.gain.setValueAtTime(peak, t + len * 0.6); env.gain.exponentialRampToValueAtTime(0.0001, end);
    if (trill) { const chop = ctx.createGain(); chop.gain.value = 0.55; wobble('sine', trill, 0.45, chop.gain); env.connect(chop); chop.connect(out); } else env.connect(out);
  }

  /** An oscillator gliding through freqs over len seconds, through a filter, with an attack and a fade; am adds a fast tremolo. */
  tone(t, pan, type, freqs, len, peak, cutoff = 3000, q = 0.8, attack = 0.02, am = 0) {
    const ctx = this.ctx, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), out = this.pan(pan);
    o.type = type; o.frequency.setValueAtTime(freqs[0], t);
    freqs.slice(1).forEach((fr, i) => o.frequency.linearRampToValueAtTime(fr, t + (len * (i + 1)) / (freqs.length - 1)));
    f.type = q > 1.5 ? 'bandpass' : 'lowpass'; f.frequency.value = cutoff; f.Q.value = q;
    g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.setValueAtTime(peak, t + Math.max(attack, len * 0.7)); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05);
    o.connect(f); f.connect(g);
    if (am) { const tr = ctx.createGain(), lf = ctx.createOscillator(), d = ctx.createGain(); tr.gain.value = 0.5; lf.type = 'square'; lf.frequency.value = am; d.gain.value = 0.5; lf.connect(d); d.connect(tr.gain); g.connect(tr); tr.connect(out); lf.start(t); lf.stop(t + len + 0.1); }
    else g.connect(out);
    o.start(t); o.stop(t + len + 0.1);
  }
  /** A songbird's phrase: a few quick whistled notes, each a fast sweep. */
  song(t, pan) {
    const r = Math.random, n = 3 + Math.floor(r() * 5), base = 2200 + r() * 1600, shape = r();
    for (let i = 0; i < n; i++) {
      const f = base * (1 + 0.25 * Math.sin(i * 1.7 + shape * 6)), up = r() < 0.5;
      this.tone(t + i * (0.09 + r() * 0.06), pan, 'sine', up ? [f * 0.8, f * 1.15] : [f * 1.2, f * 0.85], 0.06 + r() * 0.05, 0.018, 7000, 0.7, 0.008);
    }
  }
  /** A temple bell: inharmonic partials ringing down, the low ones longest, two of them beating. */
  bell(t, pan) {
    const ctx = this.ctx, f0 = 98 + Math.random() * 40, out = this.pan(pan);
    for (const [k, a, d] of [[1, 0.038, 9], [1.004, 0.03, 9], [2.0, 0.022, 6], [2.76, 0.018, 4.5], [5.4, 0.009, 2.5], [8.9, 0.005, 1.4]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f0 * k;
      g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.1);
    }
  }
  /** A bee going by: a buzz that rises and falls in pitch as it passes. */
  buzz(t, pan) {
    const len = 1.2 + Math.random() * 1.4, f = 200 + Math.random() * 50;
    this.tone(t, pan, 'sawtooth', [f * 1.06, f * 1.04, f * 0.96], len, 0.028, 700, 2, len * 0.4);
  }
  /** A drop or bubble: a short sine that rises (a bubble) or falls (a drip). */
  plop(t, pan, peak, f = 420, len = 0.09) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(), out = this.pan(pan);
    o.frequency.setValueAtTime(f * 0.6, t); o.frequency.exponentialRampToValueAtTime(f * 1.8, t + len);
    g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  /** A squeaky toy squeezed: air forced through a reed, a nasal tone that rises and falls, a little breathy. */
  squeak(t, pan) {
    const f = 760 + Math.random() * 260, len = 0.2 + Math.random() * 0.08;
    this.tone(t, pan, 'square', [f * 0.85, f * 1.32, f * 1.1, f * 0.9], len, 0.035, 2600, 3, 0.012);
    this.tone(t, pan, 'sine', [f * 1.7, f * 2.5, f * 2.1], len, 0.02, 5000, 1, 0.01);
    this.burst(t, pan, len * 0.8, 0.012, 'bandpass', 2400);
  }
  /** Two small bells touching: a felt star or moon swinging on its thread. */
  tinkle(t, pan) {
    const ctx = this.ctx, out = this.pan(pan);
    for (const [dt, f0] of [[0, 2100 + Math.random() * 300], [0.09, 2700 + Math.random() * 300]]) for (const [k, a, d] of [[1, 0.02, 0.9], [2.76, 0.008, 0.4], [5.4, 0.003, 0.2]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f0 * k;
      g.gain.value = 0; g.gain.setValueAtTime(0.0001, t + dt); g.gain.linearRampToValueAtTime(a, t + dt + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + d);
      o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + d + 0.05);
    }
  }
  /** Something rare is seen: a small clear bell struck twice, the second higher, and left to ring. */
  ting(t, pan) { this.chime(t, pan, 1568, 0.09, 1.5); this.chime(t + 0.13, pan, 2349, 0.11, 2.6); this.chime(t + 0.13, pan, 4699, 0.02, 1.2); }
  /** A sheep's bleat: a nasal tone, wavering, falling at the end. */
  baa(t, pan) {
    const f = 330 + Math.random() * 80;
    this.tone(t, pan, 'sawtooth', [f, f * 1.05, f * 0.92, f * 0.8], 0.6, 0.022, 1500, 2.2, 0.03, 16);
    this.tone(t, pan, 'triangle', [f * 2, f * 2.1, f * 1.84], 0.55, 0.008, 3000, 1, 0.03, 16);
  }
  /** A wolf far off: a long rising and falling call. */
  howl(t, pan) {
    const f = 300 + Math.random() * 60;
    this.tone(t, pan * 0.6, 'triangle', [f, f * 1.7, f * 1.75, f * 1.45, f * 1.1], 2.6, 0.03, 1600, 0.8, 0.25);
    this.tone(t, pan * 0.6, 'sine', [f * 2, f * 3.4, f * 3.5, f * 2.9], 2.4, 0.008, 2600, 0.8, 0.3);
  }
  /** A bell-like note: a pure tone with a fainter one an octave and a fifth up, ringing down. */
  chime(t, pan, f, peak, len) {
    const ctx = this.ctx, out = this.pan(pan);
    for (const [k, a, d] of [[1, peak, len], [3.01, peak * 0.25, len * 0.4]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k;
      g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
    }
  }
  /** A soft chord on an electric piano, strummed a little, from a slow lo-fi turn of four. */
  keys(t, pan) {
    const chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]], c = chords[(this.chord = ((this.chord ?? -1) + 1) % chords.length)];
    c.forEach((m, i) => { const f = 440 * 2 ** ((m - 69) / 12); this.tone(t + i * 0.025, pan, 'triangle', [f, f * 0.999], 2.8, 0.011, 1500, 0.7, 0.03); this.tone(t + i * 0.025, pan, 'sine', [f * 2, f * 2], 1.4, 0.004, 3000, 0.7, 0.01); });
  }
  /** A lion's roar, or one far off: a long low call rising and falling, then grunts. */
  roar(t, pan, peak) {
    this.tone(t, pan, 'sawtooth', [80, 145, 125, 70], 2.1, peak, 380, 0.8, 0.25);
    for (let k = 0; k < 3; k++) this.tone(t + 2.3 + k * 0.55, pan, 'sawtooth', [95, 70], 0.35, peak * 0.6, 320, 0.8, 0.04);
  }
  /** An elephant trumpeting: a brassy call that climbs and falls. */
  trumpet(t, pan) {
    this.tone(t, pan, 'sawtooth', [380, 900, 860, 640], 1.1, 0.045, 2600, 1.5, 0.05);
    this.tone(t, pan, 'square', [760, 1800, 1700, 1280], 1.0, 0.012, 3200, 1.2, 0.05);
  }
  /** A cat's mew: a nasal call, up and down. */
  meow(t, pan) {
    this.tone(t, pan, 'sawtooth', [520, 760, 640, 470], 0.55, 0.026, 2200, 2.2, 0.03);
    this.tone(t, pan, 'triangle', [1040, 1520, 1280, 940], 0.5, 0.008, 3500, 1, 0.03);
  }
  /** A rooster's crow: cock-a-doodle-doo, a hoarse call in four parts. */
  rooster(t, pan, peak) {
    [[0, [520, 640], 0.16], [0.2, [620, 760], 0.14], [0.38, [700, 980, 900], 0.32], [0.74, [900, 760, 520], 0.6]].forEach(([d, fs, l]) => this.tone(t + d, pan, 'sawtooth', fs, l, peak, 1700, 2.2, 0.02));
  }
  /** A bar on the dhol: low strokes on one head, slaps on the other. */
  dhol(t, pan, peak) {
    const low = [0, 3, 4, 6], slap = [2, 5, 7];
    for (const i of low) this.tone(t + i * 0.24, pan, 'sine', [115, 55], 0.28, peak, 400, 0.7, 0.003);
    for (const i of slap) this.burst(t + i * 0.24, pan, 0.07, peak * 0.5, 'bandpass', 1800);
  }
  /** A fox's bark: two short, hoarse yips, each falling. */
  yip(t, pan) {
    const f = 760 + Math.random() * 140;
    for (const d of [0, 0.24]) { this.tone(t + d, pan, 'sawtooth', [f, f * 1.2, f * 0.62], 0.15, 0.03, 2200, 1.8, 0.006); this.burst(t + d, pan, 0.08, 0.008, 'bandpass', 2600); }
  }
  /** Birds taking off: a quick patter of wingbeats, thinning out. */
  flutter(t, pan) {
    for (let i = 0; i < 12; i++) this.burst(t + i * 0.05 + Math.random() * 0.03, pan + (Math.random() - 0.5) * 0.3, 0.035, 0.035 * (1 - i / 14), 'bandpass', 700 + Math.random() * 900);
  }
  /** A firework far off: a thump, then a crackle as the sparks spread. */
  pop(t, pan) {
    this.tone(t, pan, 'sine', [120, 42], 0.4, 0.08, 420, 0.7, 0.003);
    for (let i = 0; i < 7; i++) this.burst(t + 0.18 + Math.random() * 0.6, pan + (Math.random() - 0.5) * 0.3, 0.025, 0.012 + Math.random() * 0.01, 'bandpass', 3500 + Math.random() * 3000);
  }
  /** A soft tap, as of a drop of ink landing on paper. */
  tap(t, pan) { this.tone(t, pan, 'sine', [700, 380], 0.07, 0.05, 1600, 0.7, 0.003); this.burst(t, pan, 0.05, 0.03, 'lowpass', 1800); }
  /** A hollow knock of bamboo on stone. */
  knock(t, pan) { this.tone(t, pan, 'triangle', [460, 400], 0.16, 0.07, 1400, 0.7, 0.002); this.burst(t, pan, 0.06, 0.05, 'bandpass', 900); }
  /** A burst of noise through one filter. */
  burst(t, pan, len, peak, type, f) {
    const ctx = this.ctx, src = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), out = this.pan(pan);
    src.buffer = this.white; b.type = type; b.frequency.value = f; b.Q.value = type === 'bandpass' ? 3 : 0.7;
    const rise = Math.min(0.01, len * 0.3);   // the attack always ends before the fall begins
    g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + rise); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.001), t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.01);
    src.loop = true; src.connect(b); b.connect(g); g.connect(out); src.start(t, Math.random() * 0.5); src.stop(t + len + 0.05);
  }
  /** A rush of noise swelling and dying, its band sweeping through freqs: a gust, a wave. */
  whoosh(t, pan, len, peak, freqs, buf) {
    const ctx = this.ctx, src = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), out = this.pan(pan);
    src.buffer = buf; b.type = 'bandpass'; b.Q.value = 0.8; b.frequency.setValueAtTime(freqs[0], t);
    freqs.slice(1).forEach((f, i) => b.frequency.exponentialRampToValueAtTime(f, t + (len * (i + 1)) / (freqs.length - 1)));
    g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + len * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.loop = true; src.connect(b); b.connect(g); g.connect(out); src.start(t, Math.random() * buf.duration); src.stop(t + len + 0.1);
  }

  drop(t) {
    const ctx = this.ctx, src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), out = this.pan(Math.random() * 1.6 - 0.8);
    src.buffer = this.white; bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 3500; bp.Q.value = 3 + Math.random() * 4;
    const peak = (this.storm ? 0.16 : 0.12) * (0.3 + Math.random() * 0.7);
    g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 + Math.random() * 0.05);
    src.connect(bp); bp.connect(g); g.connect(out);
    src.start(t, Math.random() * 0.8, 0.1);
  }

  chirp(t, c) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(), out = this.pan(c.pan, this.bus.crickets);
    o.frequency.value = c.f; g.gain.value = 0;
    const pulses = Math.random() < 0.3 ? 4 : 3;
    for (let i = 0; i < pulses; i++) { const p = t + i * 0.045; g.gain.setValueAtTime(0, p); g.gain.linearRampToValueAtTime(c.level, p + 0.006); g.gain.setValueAtTime(c.level, p + 0.022); g.gain.linearRampToValueAtTime(0, p + 0.03); }
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + pulses * 0.045 + 0.05);
  }

  pan(x, to = this.route || this.master) {
    if (!this.ctx.createStereoPanner) return to;
    const p = this.ctx.createStereoPanner(); p.pan.value = x; p.connect(to); return p;
  }
}
