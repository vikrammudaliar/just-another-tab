// ../out/js/config.js
var STORES = {
  chrome: null,
  // the Chrome Web Store listing (also serves Brave, Arc, Opera and Vivaldi)
  edge: null,
  // Microsoft Edge Add-ons
  firefox: null
  // Firefox Add-ons (addons.mozilla.org)
};
var HOME = "https://justanothertab.com";
var PREVIEW = document.documentElement.hasAttribute("data-preview");
function detectBrowser(nav = navigator) {
  const ua = nav.userAgent || "", brands = (nav.userAgentData?.brands || []).map((b) => b.brand).join(" ");
  if (nav.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || /Macintosh/.test(ua) && nav.maxTouchPoints > 1) return "mobile";
  if (/Firefox\//.test(ua)) return "firefox";
  if (/Edg\//.test(ua) || /Microsoft Edge/.test(brands)) return "edge";
  if (nav.brave) return "brave";
  if (/Chrome\/|Chromium/.test(ua) || /Chrom/.test(brands)) return "chrome";
  return /Safari\//.test(ua) ? "safari" : "other";
}
var NAMES = { chrome: "Chrome", brave: "Brave", edge: "Edge", firefox: "Firefox" };
var STORE_OF = { chrome: "chrome", brave: "chrome", edge: "edge", firefox: "firefox" };
var STORE_NAMES = { chrome: "the Chrome Web Store", edge: "Edge Add-ons", firefox: "Firefox Add-ons" };
function installFor(browser2, placement = "hero") {
  const store = STORE_OF[browser2], url = store && STORES[store];
  if (store && (url || PREVIEW)) {
    let href = null;
    if (url) {
      const u = new URL(url);
      for (const [k, v] of [["source", "justanothertab.com"], ["medium", "site"], ["campaign", placement]]) u.searchParams.set("utm_" + k, v);
      href = u.href;
    }
    return { label: `Add to ${NAMES[browser2]}, it's free`, short: `Add to ${NAMES[browser2]}`, href, title: "This is a preview", note: `Once your listing is live, this button opens ${STORE_NAMES[store]}.` };
  }
  if (store) return { label: `Coming soon to ${STORE_NAMES[store]}`, short: "Coming soon", href: null, title: "Almost here", note: `Just Another Tab isn't in ${STORE_NAMES[store]} yet. Keep the link and come back.`, copy: true };
  if (browser2 === "mobile") return { label: "Send it to your computer", short: "Send to computer", href: null, title: "It lives on your computer", note: "Just Another Tab is for Chrome, Edge, Brave, Arc and Firefox on a computer. Send yourself the link and open it there.", copy: true };
  return { label: "Get it for your other browser", short: "Get it", href: null, title: browser2 === "safari" ? "Not on Safari yet" : "Not on this browser yet", note: "Open this page in Chrome, Edge, Brave, Arc or Firefox on a computer.", copy: true };
}

// ../out/kit/app/src/sound.js
var AC = globalThis.AudioContext || globalThis.webkitAudioContext;
function noise(ctx, kind, seconds = 6) {
  const rate = ctx.sampleRate, fade = Math.round(rate * 0.25), len = Math.round(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(len + fade);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last2 = 0;
    for (let i = 0; i < raw.length; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === "pink") {
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      } else if (kind === "brown") {
        last2 = (last2 + 0.02 * w) / 1.02;
        raw[i] = last2 * 3.5;
      } else raw[i] = w;
    }
    const out = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) out[i] = i < fade ? raw[i] * (i / fade) + raw[len + i] * (1 - i / fade) : raw[i];
  }
  return buf;
}
var WARM = /* @__PURE__ */ new Set(["summer", "autumn", "hot", "monsoon", "postmonsoon"]);
var exp = (rate) => -Math.log(1 - Math.random()) / rate;
var vary = (list, by = 0.06) => {
  const k = 1 + (Math.random() * 2 - 1) * by;
  return list.map((f) => f * k);
};
var BEASTS = {
  lion: (a, t, p2, v) => {
    const mouth = [[260, 1.6, 1.4], [620, 2.5, 1], [1150, 3, 0.4]];
    a.call(t, p2, { f: vary([85, 165, 150, 95, 70]), len: 2.1, peak: 0.34 * v, mouth, rough: 0.16, roughRate: 27, breath: 0.35, attack: 0.35 });
    for (let k = 0; k < 3; k++) a.call(t + 2.25 + k * 0.6, p2, { f: [110, 78], len: 0.42, peak: 0.24 * v * (1 - k * 0.22), mouth, rough: 0.18, roughRate: 26, breath: 0.4 });
  },
  tiger: (a, t, p2, v) => {
    const mouth = [[340, 1.6, 1.3], [820, 2.5, 1], [1700, 3, 0.35]];
    a.call(t, p2, { f: vary([130, 240, 215, 110]), len: 1.35, peak: 0.32 * v, mouth, rough: 0.2, roughRate: 34, breath: 0.4, attack: 0.16 });
    a.call(t + 1.6, p2, { f: [120, 85], len: 0.8, peak: 0.18 * v, mouth, rough: 0.25, roughRate: 24, breath: 0.6 });
  },
  leopard: (a, t, p2, v) => {
    for (let k = 0; k < 6; k++) a.call(t + k * 0.3, p2, { f: k % 2 ? [150, 130] : [105, 95], len: 0.24, peak: 0.24 * v, mouth: [[k % 2 ? 900 : 480, 1.5, 1.2], [1500, 3, 0.4]], rough: 0.3, roughRate: 36, breath: 0.9 });
  },
  // like a saw through wood
  lynx: (a, t, p2, v) => {
    a.call(t, p2, { f: vary([330, 560, 700, 520, 340]), len: 1.15, peak: 0.38 * v, mouth: [[850, 2.5, 1], [2100, 4, 0.6]], rough: 0.05, roughRate: 31, breath: 0.1, attack: 0.2 });
    a.call(t + 1.35, p2, { f: [180, 130], len: 0.7, peak: 0.27 * v, rough: 0.22, breath: 0.4 });
  },
  bear: (a, t, p2, v) => {
    const mouth = [[300, 1.5, 1.3], [700, 2.5, 0.8]];
    a.call(t, p2, { f: vary([95, 135, 120, 85]), len: 1.6, peak: 0.32 * v, mouth, rough: 0.24, roughRate: 21, breath: 0.5, attack: 0.2 });
    for (const d of [1.8, 2.15]) a.call(t + d, p2, { f: [100, 75], len: 0.24, peak: 0.18 * v, mouth, rough: 0.2, breath: 1.2 });
  },
  elephant: (a, t, p2, v) => {
    a.call(t, p2, { f: [68, 84, 70], len: 1.7, peak: 0.16 * v, mouth: [[150, 1.2, 1.5], [420, 2, 0.6]], rough: 0.05, roughRate: 17 });
    a.call(t + 0.15, p2, { f: vary([420, 820, 980, 900, 620]), len: 1.35, peak: 0.24 * v, mouth: [[950, 1.8, 1], [2100, 3, 0.8], [3300, 4, 0.35]], rough: 0.07, roughRate: 47, breath: 0.15, attack: 0.08 });
  },
  rhino: (a, t, p2, v) => {
    for (const [d, l] of [[0, 0.3], [0.42, 0.22], [0.75, 0.55]]) a.call(t + d, p2, { f: [105, 70], len: l, peak: 0.24 * v, mouth: [[380, 1.2, 1], [1300, 1.5, 0.8]], rough: 0.25, roughRate: 23, breath: 1.6, attack: 0.02 });
  },
  // snorts
  zebra: (a, t, p2, v) => {
    for (let k = 0; k < 5; k++) {
      a.call(t + k * 0.36, p2, { f: vary([520, 860, 740], 0.03), len: 0.17, peak: 0.4 * v * (1 - k * 0.1), mouth: [[950, 2.5, 1], [2300, 4, 0.5]], rough: 0.06, roughRate: 60, breath: 0.2, attack: 0.02 });
      a.call(t + k * 0.36 + 0.18, p2, { f: [330, 260], len: 0.14, peak: 0.26 * v * (1 - k * 0.1), rough: 0.1, breath: 0.5, attack: 0.02 });
    }
  },
  // kwa-ha, kwa-ha
  giraffe: (a, t, p2, v) => {
    a.call(t, p2, { f: [92, 104, 98, 90], len: 2, peak: 0.26 * v, type: "triangle", mouth: [[180, 1, 1.6], [400, 2, 0.8]], vibrato: 0.02, attack: 0.4 });
    a.call(t + 2.1, p2, { f: [120, 90], len: 0.3, peak: 0.16 * v, breath: 1.8, attack: 0.02 });
  },
  // a low hum and a snort
  oryx: (a, t, p2, v) => {
    for (const d of [0, 0.7]) a.call(t + d, p2, { f: vary([125, 165, 130]), len: 0.5, peak: 0.29 * v, mouth: [[420, 2, 1.2], [1e3, 3, 0.5]], rough: 0.05, breath: 0.15 });
  },
  kudu: (a, t, p2, v) => {
    for (const d of [0, 0.85]) a.call(t + d, p2, { f: vary([340, 380, 190]), len: 0.32, peak: 0.27 * v, mouth: [[650, 1.8, 1.2], [1500, 3, 0.5]], rough: 0.18, roughRate: 55, breath: 0.6, attack: 0.012 });
  },
  // a hoarse bark
  ostrich: (a, t, p2, v) => {
    for (const [d, l] of [[0, 0.32], [0.5, 0.32], [1, 1.1]]) a.call(t + d, p2, { f: [105, 122, 100], len: l, peak: 0.42 * v, type: "triangle", mouth: [[160, 1, 1.6], [330, 2, 0.8]], attack: 0.08 });
  },
  // booms: hoo, hoo, hooo
  stag: (a, t, p2, v) => {
    const mouth = [[430, 2, 1.2], [1050, 3, 0.7], [2e3, 4, 0.2]];
    a.call(t, p2, { f: vary([105, 175, 190, 165, 110]), len: 2.1, peak: 0.3 * v, mouth, rough: 0.09, roughRate: 38, breath: 0.2, attack: 0.25 });
    for (const d of [2.2, 2.6]) a.call(t + d, p2, { f: [135, 95], len: 0.28, peak: 0.2 * v, mouth, rough: 0.12, breath: 0.4 });
  },
  // the roar of the rut
  elk: (a, t, p2, v) => {
    a.call(t, p2, { f: vary([330, 780, 1350, 1900, 1950, 1850, 700]), len: 2.7, peak: 0.16 * v, type: "triangle", mouth: [[1100, 0.7, 1], [2e3, 1.5, 0.9]], vibrato: 8e-3, breath: 0.05, attack: 0.3 });
    for (const d of [2.85, 3.2, 3.55]) a.call(t + d, p2, { f: [170, 115], len: 0.2, peak: 0.2 * v, rough: 0.1, breath: 0.4 });
  },
  // a bugle climbing to a whistle
  moose: (a, t, p2, v) => {
    for (const [d, l] of [[0, 0.45], [0.8, 0.45], [1.6, 0.9]]) a.call(t + d, p2, { f: vary([118, 150, 112]), len: l, peak: 0.3 * v, mouth: [[330, 2.5, 1.3], [950, 4, 0.7]], rough: 0.06, breath: 0.15 });
  },
  doe: (a, t, p2, v) => {
    for (const d of [0, 0.75]) a.call(t + d, p2, { f: vary([420, 520, 290]), len: 0.26, peak: 0.33 * v, mouth: [[800, 2, 1.1], [1900, 3, 0.5]], rough: 0.08, roughRate: 50, breath: 0.35, attack: 0.015 });
  },
  roe: (a, t, p2, v) => {
    for (const d of [0, 0.55, 1.2]) a.call(t + d, p2, { f: vary([470, 560, 250]), len: 0.24, peak: 0.26 * v, mouth: [[700, 1.8, 1.2], [1600, 3, 0.6]], rough: 0.22, roughRate: 62, breath: 0.5, attack: 0.01 });
  },
  fawn: (a, t, p2, v) => {
    for (const d of [0, 0.45]) a.call(t + d, p2, { f: vary([880, 1250, 960]), len: 0.26, peak: 0.26 * v, type: "triangle", mouth: [[1200, 1.5, 1.2], [2600, 3, 0.6]], vibrato: 0.03 });
  },
  // a thin bleat for its mother
  fox: (a, t, p2, v) => {
    for (const d of [0, 0.3, 0.6]) a.call(t + d, p2, { f: vary([620, 980, 560]), len: 0.19, peak: 0.24 * v, mouth: [[1100, 2, 1.1], [2500, 3, 0.6]], rough: 0.14, roughRate: 70, breath: 0.35, attack: 0.012 });
  },
  wolf: (a, t, p2, v) => {
    const mouth = [[520, 1.2, 1.1], [1e3, 2, 0.6]], f = vary([255, 420, 470, 465, 440, 290]);
    a.call(t, p2 * 0.7, { f, len: 3.4, peak: 0.2 * v, type: "triangle", mouth, vibrato: 7e-3, breath: 0.03, attack: 0.5 });
    a.call(t + 1.1, -p2 * 0.6, { f: f.map((x) => x * 1.19), len: 3.1, peak: 0.06 * v, type: "triangle", mouth, vibrato: 9e-3, attack: 0.7 });
  },
  // and one far off answers
  boar: (a, t, p2, v) => {
    for (let k = 0; k < 4; k++) a.call(t + k * 0.27 + Math.random() * 0.05, p2, { f: [115, 85], len: 0.17, peak: 0.36 * v, mouth: [[420, 1.6, 1.2], [1200, 2.5, 0.6]], rough: 0.35, roughRate: 32, breath: 0.6, attack: 0.02 });
    if (Math.random() < 0.4) a.call(t + 1.2, p2, { f: [900, 1500, 1100], len: 0.4, peak: 0.14 * v, mouth: [[1800, 2, 1]], rough: 0.1 });
  },
  ibex: (a, t, p2, v) => {
    for (const d of [0, 0.6]) a.call(t + d, p2, { f: vary([360, 410, 330]), len: 0.45, peak: 0.48 * v, mouth: [[900, 2.5, 1], [2200, 4, 0.5]], trill: 13, breath: 0.1 });
  },
  chamois: (a, t, p2, v) => {
    for (const d of [0, 0.7]) a.call(t + d, p2, { f: vary([2300, 2700, 2050]), len: 0.32, peak: 0.17 * v, type: "triangle", mouth: [[2400, 1.5, 1]], breath: 0.25, attack: 0.02 });
  },
  // a warning whistle through the nose
  rabbit: (a, t, p2, v) => {
    for (const d of [0, 0.22]) a.tone(t + d, p2, "sine", [150, 62], 0.13, 0.3 * v, 500, 0.7, 3e-3);
  },
  // a thump of the hind feet
  crane: (a, t, p2, v) => {
    for (const [d, l] of [[0, 0.34], [0.42, 0.34], [0.84, 0.7]]) a.call(t + d, p2, { f: vary([640, 860, 800], 0.03), len: l, peak: 0.44 * v, mouth: [[1e3, 2, 1], [2200, 3, 0.8]], trill: 27, attack: 0.02 });
  },
  peacock: (a, t, p2, v) => {
    for (const d of [0, 0.95]) a.call(t + d, p2, { f: vary([520, 980, 1020, 610]), len: 0.72, peak: 0.4 * v, mouth: [[1150, 2, 1], [2500, 3.5, 0.7]], rough: 0.02, roughRate: 40, attack: 0.09 });
  },
  geese: (a, t, p2, v) => {
    for (let k = 0; k < 6; k++) a.call(t + k * 0.24 + Math.random() * 0.12, p2 + (Math.random() - 0.5) * 0.2, { f: vary(k % 2 ? [430, 560, 470] : [330, 400, 350], 0.08), len: 0.17, peak: 0.29 * v, mouth: [[900, 3, 1], [1900, 4, 0.5]], rough: 0.04, attack: 0.02 });
  },
  alpaca: (a, t, p2, v) => {
    a.call(t, p2, { f: vary([250, 300, 285, 340]), len: 1.1, peak: 0.3 * v, type: "triangle", mouth: [[420, 1.5, 1.4], [900, 2.5, 0.5]], vibrato: 0.02, attack: 0.15 });
    a.call(t + 1.25, p2, { f: vary([330, 280]), len: 0.5, peak: 0.24 * v, type: "triangle", mouth: [[420, 1.5, 1.4]], vibrato: 0.02 });
  },
  // a hum, asking
  duck: (a, t, p2, v) => {
    for (let k = 0; k < 4; k++) a.call(t + k * 0.23, p2, { f: vary([310, 340, 240], 0.04), len: 0.16, peak: 0.7 * v * (1 - k * 0.15), mouth: [[1050, 3, 1.1], [2300, 4, 0.6]], rough: 0.06, roughRate: 55, attack: 0.012 });
  },
  chick: (a, t, p2, v) => {
    for (const d of [0, 0.17, 0.42, 0.57]) a.tone(t + d, p2, "sine", [3100 + Math.random() * 300, 4300, 3300], 0.075, 0.14 * v, 7e3, 0.7, 8e-3);
  },
  parrot: (a, t, p2, v) => {
    for (const [d, f, l] of [[0, [700, 1500, 1250], 0.3], [0.42, [900, 1750, 800], 0.34], [0.9, [1300, 900, 1500], 0.24]]) a.call(t + d, p2, { f: vary(f), len: l, peak: 0.25 * v, mouth: [[1700, 2, 1], [3100, 3, 0.7]], rough: 0.13, roughRate: 74, breath: 0.2, attack: 0.02 });
  },
  eagle: (a, t, p2, v) => {
    for (let k = 0; k < 6; k++) a.tone(t + (k ? 0.25 : 0) + k * 0.13, p2, "triangle", k ? [2900 - k * 90, 2200 - k * 80] : [2300, 3e3, 2700], k ? 0.09 : 0.26, 0.17 * v, 5200, 0.7, 0.012);
  },
  // a thin, high chatter
  penguin: (a, t, p2, v) => {
    for (const [d, l] of [[0, 0.2], [0.27, 0.2], [0.55, 0.6]]) a.call(t + d, p2, { f: vary([260, 390, 330]), len: l, peak: 0.62 * v, mouth: [[850, 2.5, 1.1], [1900, 3, 0.5]], trill: 24, rough: 0.05, attack: 0.025 });
  },
  whale: (a, t, p2, v) => {
    a.call(t, p2, { f: vary([150, 210, 330, 260, 180]), len: 2.6, peak: 0.3 * v, type: "triangle", mouth: [[300, 1, 1.4], [700, 2, 0.6]], vibrato: 0.015, attack: 0.5 });
    a.call(t + 2.3, p2, { f: vary([420, 610, 520]), len: 1.3, peak: 0.14 * v, type: "triangle", mouth: [[620, 1.2, 1.2]], vibrato: 0.02, attack: 0.3 });
    a.burst(t + 0.15, p2, 0.8, 0.05 * v, "highpass", 2600);
  },
  // a song, and the spout
  calf: (a, t, p2, v) => {
    a.call(t, p2, { f: vary([330, 470, 620, 540]), len: 1.1, peak: 0.2 * v, type: "triangle", mouth: [[620, 1, 1.3]], vibrato: 0.02, attack: 0.2 });
    a.call(t + 1.2, p2, { f: vary([560, 780]), len: 0.6, peak: 0.13 * v, type: "triangle", mouth: [[800, 1.2, 1.2]], vibrato: 0.02, attack: 0.12 });
  },
  // a small, high answer to its mother
  dolphin: (a, t, p2, v) => {
    for (let k = 0; k < 9; k++) a.burst(t + k * 0.034 * (1 - k * 0.03), p2, 0.012, 0.11 * v, "bandpass", 5200);
    for (const [d, f] of [[0.34, [5200, 8200, 6800]], [0.66, [6200, 9200, 5400]]]) a.tone(t + d, p2, "sine", vary(f), 0.26, 0.085 * v, 11e3, 0.7, 0.03);
  },
  // clicks, then two whistles
  orca: (a, t, p2, v) => {
    a.call(t, p2, { f: vary([620, 900, 860, 1500]), len: 0.85, peak: 0.2 * v, mouth: [[1100, 1.6, 1], [2400, 2.5, 0.6]], vibrato: 0.01, attack: 0.05 });
    a.call(t + 1, p2, { f: vary([880, 760, 1250]), len: 0.5, peak: 0.14 * v, mouth: [[1200, 1.6, 1], [2600, 2.5, 0.5]], attack: 0.04 });
  },
  narwhal: (a, t, p2, v) => {
    for (let k = 0; k < 16; k++) a.burst(t + k * 0.055 * (1 - k * 0.022), p2, 0.012, 0.09 * v, "bandpass", 3400);
    a.tone(t + 0.75, p2, "sine", vary([1400, 2300, 1900]), 0.6, 0.09 * v, 6e3, 0.7, 0.08);
  },
  whaleshark: (a, t, p2, v) => {
    a.tone(t, p2, "triangle", [70, 88, 62], 2.2, 0.26 * v, 420, 0.7, 0.6);
    a.burst(t + 0.3, p2, 1.4, 0.04 * v, "lowpass", 500);
  },
  // it has no voice: the water it moves
  manta: (a, t, p2, v) => {
    for (const d of [0, 0.8]) a.tone(t + d, p2, "sine", [150, 235, 130], 0.8, 0.17 * v, 700, 0.7, 0.25);
    a.burst(t + 0.1, p2, 0.9, 0.05 * v, "lowpass", 900);
  },
  // two slow wingbeats
  jelly: (a, t, p2, v) => {
    [523, 784, 988, 1319].forEach((f, k) => a.tone(t + k * 0.13, p2, "sine", [f, f * 1.004], 1.5, 0.075 * v, 5e3, 0.7, 0.04));
  },
  // a soft chord of glass
  octopus: (a, t, p2, v) => {
    for (let k = 0; k < 6; k++) a.tone(t + k * 0.09 + Math.random() * 0.03, p2, "sine", [240 + k * 60, 620 + k * 90], 0.07, 0.12 * v, 2400, 0.7, 6e-3);
  },
  // bubbles
  turtle: (a, t, p2, v) => {
    a.call(t, p2, { f: [130, 165, 120], len: 0.7, peak: 0.28 * v, type: "triangle", mouth: [[360, 1.5, 1.3]], breath: 0.7, attack: 0.12 });
  },
  frog: (a, t, p2, v) => {
    for (const [d, l] of [[0, 0.16], [0.24, 0.16], [0.5, 0.34]]) a.call(t + d, p2, { f: vary([190, 240, 205], 0.04), len: l, peak: 0.46 * v, mouth: [[620, 2.5, 1.1], [1500, 3.5, 0.7]], trill: 38, attack: 0.012 });
  },
  // the pond's: rrk, rrk, rrrrk
  bluebird: (a, t, p2, v) => {
    for (const [d, f] of [[0, [2600, 3400]], [0.16, [3300, 2500]], [0.36, [2500, 3e3, 3700]], [0.56, [3500, 2700]]]) a.tone(t + d, p2, "sine", f, 0.12, 0.13 * v, 7e3, 0.7, 0.012);
  },
  hummingbird: (a, t, p2, v) => {
    a.tone(t, p2, "triangle", [52, 58, 50], 0.9, 0.16 * v, 600, 0.7, 0.1, 0);
    for (const d of [0.1, 0.24, 0.33]) a.tone(t + d, p2, "sine", [5200, 6100], 0.04, 0.045 * v, 9e3, 0.7, 5e-3);
  },
  hooves: (a, t, p2, v) => {
    for (let k = 0; k < 9; k++) {
      const at2 = t + (k / 3 | 0) * 0.36 + k % 3 * 0.09;
      a.tone(at2, p2, "sine", [130, 58], 0.09, 0.2 * v * (1 - k * 0.07), 420, 0.7, 2e-3);
      a.burst(at2, p2, 0.04, 0.05 * v * (1 - k * 0.07), "bandpass", 700);
    }
  },
  shake: (a, t, p2, v) => {
    for (let k = 0; k < 11; k++) a.burst(t + k * 0.075, p2, 0.055, 0.6 * v * Math.sin((k + 1) / 12 * Math.PI), "bandpass", k % 2 ? 1500 : 900);
  }
  // a wet coat shaken out
};
var Ambience = class {
  /** @param {(state: string) => void} onState hears 'off', 'playing' or 'waiting' (the browser wants a click first) */
  constructor(onState = () => {
  }) {
    this.ctx = null;
    this.on = false;
    this.volume = 0.6;
    this.mood = null;
    this.onState = onState;
    this.rates = {};
    this.nextAt = {};
    document.addEventListener("visibilitychange", () => this.visibility());
    const unlock = () => {
      if (this.ctx?.state === "suspended" && !document.hidden) this.ctx.resume();
    };
    addEventListener("pointerdown", unlock, true);
    addEventListener("keydown", unlock, true);
  }
  get state() {
    return !this.ctx ? "off" : this.ctx.state === "running" ? "playing" : "waiting";
  }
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
    const { wx, heavy, time, season: season2 } = st, S = st.sounds || {}, has = (v) => (S.voices || []).includes(v);
    const night = time === "night", day = time === "day" || time === "dawn", calm2 = wx === "clear" || wx === "cloudy" || wx === "fog" || wx === "haze";
    const fine = wx === "clear" || wx === "cloudy" || wx === "haze", wet = wx === "rain" || wx === "storm", cold = season2 === "winter" || season2 === "plum" || season2 === "cool";
    const lake = !!S.water, wild = !!S.wild;
    const target = {
      rain: wx === "rain" ? heavy ? 0.42 : 0.3 : wx === "storm" ? 0.48 : 0,
      rumble: wx === "rain" ? heavy ? 0.22 : 0.14 : wx === "storm" ? 0.3 : 0,
      wind: S.indoor ? 0 : Math.max(lake || S.sea || !calm2 ? 0 : 0.25, ({ clear: 0.05, cloudy: 0.11, fog: 0.05, haze: 0.06, dust: 0.34, rain: 0.06, snow: 0.12, storm: 0.2 }[wx] ?? 0.08) * (cold ? 1.4 : 1)),
      // a breeze where there is no lake
      water: lake && calm2 ? 0.22 : lake && wx === "snow" ? 0.08 : 0,
      surf: S.sea ? wx === "storm" ? 0.5 : wet || wx === "dust" ? 0.36 : 0.26 : 0,
      hiss: S.hiss ? wx === "dust" || wx === "storm" ? 0.07 : 0.03 : 0,
      hum: S.hum ? night ? 0.028 : 0.035 : 0,
      traffic: S.city ? night ? 0.08 : 0.13 : 0,
      falls: S.falls ? wet ? 0.26 : 0.2 : 0,
      leaves: S.leaves ? { clear: 0.05, cloudy: 0.08, fog: 0.03, haze: 0.05, dust: 0.12, rain: 0.06, snow: 0.04, storm: 0.14 }[wx] ?? 0.05 : 0,
      grass: S.grass ? wx === "dust" || wx === "storm" ? 0.03 : 0.015 : 0,
      vinyl: S.vinyl ? 0.012 : 0,
      drone: S.drone ? night ? 0.03 : time === "dusk" || time === "dawn" ? 0.012 : 0 : 0,
      cicadas: wild && !night && fine && (season2 === "hot" || season2 === "summer") ? season2 === "hot" ? 0.06 : 0.04 : 0,
      crickets: (wild || S.crickets) && night && calm2 && WARM.has(season2) ? 1 : 0
    };
    const now = this.ctx.currentTime;
    for (const [k, v] of Object.entries(target)) this.bus[k].gain.setTargetAtTime(v, now, 1.5);
    this.dropRate = wx === "rain" ? heavy ? 16 : 8 : wx === "storm" ? 18 : 0;
    this.storm = wx === "storm";
    this.cricketsOn = !!target.crickets;
    this.crackling = !!S.vinyl;
    this.muffled = !!S.muffled;
    const r = {};
    if (wild && fine && !night) r.birds = (time === "dawn" ? 0.45 : time === "day" ? 0.16 : 0.08) * (cold ? 0.35 : 1);
    if (wild && night && calm2) r.owl = 1 / 45;
    if (has("bell") && wx !== "storm") r.bell = time === "dawn" || time === "dusk" ? 1 / 50 : 1 / 110;
    if (has("gulls") && day && wx !== "storm" && wx !== "fog") r.gulls = 1 / 14;
    if (has("foghorn") && (wx === "fog" || wx === "storm" || wx === "dust")) r.foghorn = 1 / 32;
    if (has("bees") && !night && fine && !cold) r.bees = 1 / 9;
    if (has("drips")) r.drips = wet ? 1.4 : wx === "fog" ? 0.6 : S.indoor ? 0.12 : time === "dawn" ? 0.25 : 0;
    if (has("bubbles") && calm2) r.bubbles = 3;
    if (has("bamboo")) r.bamboo = 1 / 40;
    if (S.city && wx !== "storm") r.horn = night ? 1 / 90 : 1 / 32;
    if (wild && (season2 === "spring" || season2 === "hot") && !night && !wet && wx !== "dust") r.koel = 1 / 28;
    if (wild && season2 === "monsoon" && !night && wx !== "storm") r.peacock = 1 / 50;
    if (wild && season2 === "monsoon" && (night || time === "dusk" || wet)) r.frogs = night ? 4 : 2;
    if (has("hawk") && day && fine) r.hawk = 1 / 70;
    if (has("creak") && calm2) r.creak = 1 / 25;
    if (has("musicbox")) r.musicbox = 1 / 50;
    if (has("doves") && day && fine) r.doves = 1 / 18;
    if (has("lion") && night && calm2) r.lion = 1 / 60;
    if (has("chimes")) r.chimes = wx === "cloudy" || wx === "dust" || wx === "storm" || wx === "rain" ? 1 / 12 : 1 / 30;
    if (has("keys")) r.keys = 1 / 35;
    if (has("rooster") && time === "dawn") r.rooster = 1 / 20;
    else if (has("rooster") && time === "day") r.rooster = 1 / 120;
    if (has("sheep") && day) r.sheep = 1 / 30;
    if (has("woodpecker") && day && !wet) r.woodpecker = 1 / 35;
    if (has("cowbell") && day) r.cowbell = 1 / 14;
    if (has("drum") && (night || time === "dusk") && !wet) r.drum = 1 / 9;
    if (has("flute") && (night || time === "dusk") && !wet) r.flute = 1 / 20;
    if (has("peacock") && day && !wet) r.peacock = Math.max(r.peacock || 0, 1 / 45);
    this.ticking = has("tick");
    for (const k of Object.keys(this.nextAt)) if (!r[k]) delete this.nextAt[k];
    this.rates = r;
  }
  /** A roll of thunder, a second or three after the flash. */
  thunder() {
    if (!this.ctx || !this.storm || this.ctx.state !== "running") return;
    const ctx = this.ctx, t = ctx.currentTime + 0.8 + Math.random() * 2.6, len = 4 + Math.random() * 3;
    const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g2 = ctx.createGain();
    src.buffer = this.brown;
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(130, t + 1.4);
    g2.gain.value = 0;
    g2.gain.setValueAtTime(1e-4, t);
    g2.gain.exponentialRampToValueAtTime(0.5 + Math.random() * 0.4, t + 0.12 + Math.random() * 0.3);
    g2.gain.exponentialRampToValueAtTime(1e-4, t + len);
    src.connect(lp);
    lp.connect(g2);
    g2.connect(this.master);
    src.start(t, Math.random() * 2);
    src.stop(t + len + 0.1);
  }
  /** A sound a scene asks for: 'plop', 'drip', 'ting', 'gust', 'mist', 'wash', 'pour', 'squeak', 'tinkle', 'blip', 'pop', 'baa', 'hoot', 'howl', 'yip', 'flutter', 'meow', 'roar', 'trumpet', 'drum' or 'rooster', the tiny city's 'beep', 'toot', 'paint' or 'chime'; or an animal by name ('lion', 'stag', 'crane': see BEASTS), its 'hooves' or its 'shake'. @param pan -1..1, or 0..1 across the screen @param level how near, 0..1, for the animals */
  cue(name, pan = 0.5, level = 1) {
    if (!this.ctx || this.ctx.state !== "running" || !this.on) return;
    const t = this.ctx.currentTime + 0.01, p2 = Math.max(-0.9, Math.min(0.9, pan * 1.6 - 0.8));
    if (BEASTS[name]) {
      BEASTS[name](this, t, p2, level * 0.72);
      return;
    }
    ({
      plop: () => this.plop(t, p2, 0.12),
      drip: () => this.tap(t, p2),
      gust: () => this.whoosh(t, p2, 2.6, 0.32, [280, 1300, 380], this.pink),
      ting: () => this.ting(t, p2),
      mist: () => this.burst(t, p2, 0.5, 0.05, "highpass", 3200),
      wash: () => this.whoosh(t, p2, 3.2, 0.3, [260, 1100, 300], this.pink),
      pour: () => this.burst(t, p2, 0.9, 0.06, "bandpass", 4200),
      squeak: () => this.squeak(t, p2),
      tinkle: () => this.tinkle(t, p2),
      blip: () => this.tone(t, p2, "square", [280, 860], 0.14, 0.03, 2800, 0.7, 4e-3),
      pop: () => this.pop(t, p2),
      chime: () => {
        for (const [d, f] of [[0, 1047], [0.16, 1319], [0.32, 1568]]) this.chime(t + d, p2, f, 0.05, 1.6);
      },
      beep: () => {
        for (const [d, l] of [[0, 0.07], [0.12, 0.13]]) for (const f of [587, 740]) this.tone(t + d, p2, "square", [f, f], l, 0.02 * level, 2200, 0.7, 5e-3);
      },
      toot: () => {
        for (const [d, l] of [[0, 0.28], [0.42, 0.7]]) for (const f of [523, 659, 784]) this.tone(t + d, p2, "triangle", [f * 0.985, f, f], l, 0.04 * level, 2600, 0.7, 0.03);
      },
      // the tiny city's cars and its train
      paint: () => {
        this.burst(t, p2, 0.35, 0.05 * level, "lowpass", 900);
        [392, 523, 659, 784].forEach((f, k) => this.tone(t + 0.05 + k * 0.06, p2, "sine", [f * 0.8, f], 0.16, 0.045 * level, 2400, 0.7, 8e-3));
      },
      // colour poured over a building
      baa: () => this.baa(t, p2),
      hoot: () => this.voice("owl", t, p2),
      howl: () => this.howl(t, p2),
      yip: () => this.yip(t, p2),
      flutter: () => this.flutter(t, p2),
      meow: () => this.meow(t, p2),
      roar: () => this.roar(t, p2, 0.08),
      trumpet: () => this.trumpet(t, p2),
      drum: () => this.dhol(t, p2, 0.06),
      rooster: () => this.rooster(t, p2, 0.06),
      peacock: () => this.voice("peacock", t, p2)
    }[name] || (() => {
    }))();
  }
  build() {
    const ctx = this.ctx = new AC();
    ctx.onstatechange = () => this.onState(this.state);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.01;
    limiter.release.value = 0.4;
    limiter.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(limiter);
    const pink = this.pink = noise(ctx, "pink"), brown = this.brown = noise(ctx, "brown");
    this.white = noise(ctx, "white", 1);
    const filter = (type, f, q = 0.7) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      return b;
    };
    const lfo = (rate, depth, param, type = "sine") => {
      const o = ctx.createOscillator(), g2 = ctx.createGain();
      o.type = type;
      o.frequency.value = rate;
      g2.gain.value = depth;
      o.connect(g2);
      g2.connect(param);
      o.start();
    };
    const bed = (buf, nodes, swell) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.start(0, Math.random() * buf.duration);
      return chain(src, nodes, swell);
    };
    const chain = (src, nodes, swell) => {
      const sw = ctx.createGain(), level = ctx.createGain();
      level.gain.value = 0;
      let n = src;
      for (const x of nodes) {
        n.connect(x);
        n = x;
      }
      n.connect(sw);
      sw.connect(level);
      level.connect(this.master);
      if (swell) {
        sw.gain.value = swell[0];
        swell.slice(1).forEach(([rate, depth]) => lfo(rate, depth, sw.gain));
      }
      return level;
    };
    const windBand = filter("bandpass", 480, 0.8);
    lfo(0.07, 260, windBand.frequency);
    const hum = ctx.createGain();
    hum.gain.value = 0.5;
    for (const [f, a] of [[55, 1], [110.4, 0.5], [165, 0.18]]) {
      const o = ctx.createOscillator(), g2 = ctx.createGain();
      o.frequency.value = f;
      g2.gain.value = a;
      o.connect(g2);
      g2.connect(hum);
      o.start();
    }
    const drone = ctx.createGain();
    drone.gain.value = 0.35;
    for (const [f, a] of [[110, 1], [164.8, 0.7], [220.4, 0.55], [329.6, 0.25], [659.5, 0.06]]) {
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.frequency.value = f;
      gn.gain.value = a;
      o.connect(gn);
      gn.connect(drone);
      lfo(0.05 + f / 1e4, f * 2e-3, o.frequency);
      o.start();
    }
    this.muffle = filter("lowpass", 1100);
    this.muffle.connect(this.master);
    const chop = ctx.createGain();
    chop.gain.value = 0.5;
    lfo(43, 0.5, chop.gain, "square");
    this.bus = {
      rain: bed(pink, [filter("highpass", 500), filter("lowpass", 7e3)]),
      rumble: bed(brown, [filter("lowpass", 420)]),
      wind: bed(brown, [windBand], [0.65, [0.05, 0.35]]),
      water: bed(brown, [filter("lowpass", 360)], [0.62, [0.17, 0.3], [0.29, 0.18]]),
      surf: bed(pink, [filter("bandpass", 650, 0.5), filter("lowpass", 2400)], [0.5, [0.085, 0.48], [0.031, 0.15]]),
      // waves coming in and drawing back
      hiss: bed(this.white, [filter("highpass", 2600), filter("lowpass", 8500)], [0.7, [0.05, 0.25]]),
      hum: chain(hum, [filter("lowpass", 380)], [0.8, [0.21, 0.15]]),
      cicadas: bed(this.white, [filter("bandpass", 6200, 5), chop], [0.6, [0.04, 0.4]]),
      traffic: bed(brown, [filter("highpass", 45), filter("lowpass", 300)], [0.6, [0.06, 0.3], [0.023, 0.22]]),
      // a city's roar, swelling as cars pass
      falls: bed(pink, [filter("bandpass", 1100, 0.4), filter("lowpass", 4200)], [0.85, [0.13, 0.08]]),
      // a waterfall: a steady roar
      leaves: bed(pink, [filter("bandpass", 3e3, 0.7)], [0.55, [0.08, 0.5], [0.21, 0.2]]),
      // leaves rustling as the wind comes and goes
      grass: bed(this.white, [filter("highpass", 4500), filter("lowpass", 9e3)], [0.6, [0.05, 0.4]]),
      // dry grass hissing
      vinyl: bed(this.white, [filter("bandpass", 5e3, 0.3)]),
      // the surface of a record
      drone: chain(drone, [filter("lowpass", 900)], [0.7, [0.03, 0.3]]),
      // the night's slow hum
      crickets: ctx.createGain()
    };
    this.bus.crickets.gain.value = 0;
    this.bus.crickets.connect(this.master);
    this.crickets = [4300, 4720, 5150].map((f, i) => ({ f, pan: [-0.6, 0.15, 0.7][i], period: 0.55 + Math.random() * 0.35, next: 0, restUntil: 0, level: 0.025 - i * 4e-3 }));
    this.nextDrop = 0;
    this.nextAt = {};
    this.nextTick = 0;
    this.nextCrackle = 0;
    this.timer = setInterval(() => this.schedule(), 100);
    if (this.mood) this.update(this.mood);
    this.onState(this.state);
  }
  teardown() {
    const ctx = this.ctx;
    this.ctx = null;
    clearInterval(this.timer);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => ctx.close(), 600);
    this.onState("off");
  }
  level() {
    if (!this.ctx) return;
    const audible = this.on && !document.hidden ? this.volume * 2.4 : 0;
    this.master.gain.setTargetAtTime(audible, this.ctx.currentTime, audible ? 0.8 : 0.2);
  }
  visibility() {
    if (!this.ctx) return;
    if (document.hidden) {
      this.level();
      clearTimeout(this.sleep);
      this.sleep = setTimeout(() => document.hidden && this.ctx?.suspend(), 700);
    } else {
      clearTimeout(this.sleep);
      this.ctx.resume().catch(() => {
      });
      this.level();
    }
  }
  /** Every tenth of a second: queue the raindrops, cricket chirps and voices due in the next quarter second. */
  schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime, until = now + 0.25;
    if (this.nextDrop < now) this.nextDrop = now;
    if (this.dropRate) while (this.nextDrop < until) {
      this.drop(this.nextDrop);
      this.nextDrop += exp(this.dropRate);
    }
    if (this.cricketsOn) for (const c of this.crickets) {
      if (c.next < now) c.next = now + Math.random() * c.period;
      while (c.next < until) {
        if (c.next >= c.restUntil) this.chirp(c.next, c);
        if (Math.random() < 0.04) c.restUntil = c.next + 2 + Math.random() * 5;
        c.next += c.period * (0.9 + Math.random() * 0.2);
      }
    }
    if (this.ticking) {
      if (this.nextTick < now) this.nextTick = Math.ceil(now);
      while (this.nextTick < until) {
        this.burst(this.nextTick, 0.35, 0.03, Math.round(this.nextTick) % 2 ? 0.05 : 0.04, "bandpass", Math.round(this.nextTick) % 2 ? 3400 : 2700);
        this.nextTick += 1;
      }
    }
    if (this.crackling) {
      if (this.nextCrackle < now) this.nextCrackle = now;
      while (this.nextCrackle < until) {
        this.burst(this.nextCrackle, Math.random() * 1.2 - 0.6, 4e-3 + Math.random() * 6e-3, Math.random() < 0.1 ? 0.03 : 4e-3 + Math.random() * 8e-3, "highpass", 2200);
        this.nextCrackle += exp(7);
      }
    }
    for (const [name, rate] of Object.entries(this.rates)) {
      if (this.nextAt[name] == null || this.nextAt[name] < now - 1) this.nextAt[name] = now + exp(rate) * (rate < 0.2 ? 0.5 : 1);
      while (this.nextAt[name] < until) {
        this.voice(name, this.nextAt[name], Math.random() * 1.6 - 0.8);
        this.nextAt[name] += exp(rate);
      }
    }
  }
  voice(name, t, pan) {
    this.route = this.muffled && ["birds", "koel", "peacock", "owl", "frogs"].includes(name) ? this.muffle : null;
    try {
      this.say(name, t, pan);
    } finally {
      this.route = null;
    }
  }
  say(name, t, pan) {
    const r = Math.random;
    switch (name) {
      case "birds":
        return this.song(t, pan);
      case "owl":
        for (const [d, f, l] of [[0, 400, 0.32], [0.55, 380, 0.22], [0.85, 380, 0.5]]) this.tone(t + d, pan, "sine", [f, f * 0.94], l, 0.05, 900);
        return;
      case "bell":
        return this.bell(t, pan * 0.4);
      case "gulls": {
        const n = 2 + Math.floor(r() * 3), f = 1300 + r() * 400;
        for (let i = 0; i < n; i++) this.tone(t + i * (0.32 + r() * 0.1), pan, "sawtooth", [f, f * 1.35, f * 0.9], 0.28, 0.06, 2400, 2.5);
        return;
      }
      case "foghorn":
        for (const [d, f] of [[0, 92], [2.4, 78]]) this.tone(t + d, pan * 0.3, "sawtooth", [f, f], 2.1, 0.07, 520, 0.7, 0.35);
        return;
      case "bees":
        return this.buzz(t, pan);
      case "drips":
        return this.plop(t, pan, 0.035 + r() * 0.03, 1400 + r() * 1400);
      case "bubbles":
        return this.plop(t, pan * 0.6, 0.012 + r() * 0.012, 500 + r() * 900, 0.04);
      case "bamboo":
        this.whoosh(t, pan, 0.8, 0.04, [900, 1300, 900], this.white);
        this.knock(t + 0.75, pan);
        return;
      case "koel": {
        const n = 3 + Math.floor(r() * 4), f = 620 + r() * 80;
        for (let i = 0; i < n; i++) {
          const k = 1 + i * 0.07;
          this.tone(t + i * 0.75, pan, "triangle", [f * k, f * 1.3 * k], 0.14, 0.04, 2400);
          this.tone(t + i * 0.75 + 0.17, pan, "triangle", [f * 1.2 * k, f * 1.75 * k], 0.36, 0.05, 2400);
        }
        return;
      }
      case "peacock":
        for (let i = 0; i < 2 + Math.floor(r() * 2); i++) this.tone(t + i * 0.9, pan, "sawtooth", [560, 980, 640], 0.62, 0.11, 1500, 1.8);
        return;
      case "horn": {
        const f = 330 + r() * 120;
        for (let i = 0; i < 1 + Math.floor(r() * 2); i++) {
          this.tone(t + i * 0.24, pan * 0.7, "square", [f, f], 0.17, 8e-3, 1100, 0.7, 0.01);
          this.tone(t + i * 0.24, pan * 0.7, "square", [f * 1.26, f * 1.26], 0.17, 6e-3, 1100, 0.7, 0.01);
        }
        return;
      }
      case "frogs": {
        const f = 140 + r() * 120;
        this.tone(t, pan, "square", [f, f * 0.9], 0.18 + r() * 0.2, 0.035, 900, 0.8, 0.01, 22 + r() * 10);
        return;
      }
      case "hawk":
        for (const [d, a] of [[0, 1], [0.95, 0.7]]) this.tone(t + d, pan * 0.6, "sine", [3300, 3500, 2500], 0.85, 0.022 * a, 5e3, 0.7, 0.03);
        return;
      case "creak":
        this.tone(t, pan * 0.4, "sawtooth", [140, 110, 150], 0.6, 0.04, 900, 3, 0.05, 35);
        return;
      case "musicbox": {
        const scale = [1047, 1175, 1319, 1568, 1760, 2093], n = 4 + Math.floor(r() * 4);
        let i = Math.floor(r() * scale.length);
        for (let k = 0; k < n; k++) {
          i = Math.max(0, Math.min(scale.length - 1, i + (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 2))));
          this.chime(t + k * 0.28, pan * 0.5, scale[i], 0.018, 0.9);
        }
        return;
      }
      case "doves":
        for (const [d, f, l] of [[0, 430, 0.32], [0.45, 450, 0.28], [0.85, 400, 0.5]]) this.tone(t + d, pan, "sine", [f, f * 0.88], l, 0.035, 900, 0.7, 0.06);
        return;
      case "lion":
        return this.roar(t, pan * 0.7, 0.035);
      case "chimes": {
        const scale = [1568, 1760, 2093, 2349, 2637, 3136], n = 3 + Math.floor(r() * 4);
        for (let k = 0; k < n; k++) this.chime(t + k * (0.12 + r() * 0.3), pan + (r() - 0.5) * 0.4, scale[Math.floor(r() * scale.length)], 0.012, 2.4);
        return;
      }
      case "keys":
        return this.keys(t, pan * 0.4);
      case "rooster":
        return this.rooster(t, pan * 0.6, 0.035);
      case "sheep":
        return this.baa(t, pan);
      case "woodpecker": {
        const n = 10 + Math.floor(r() * 8);
        for (let k = 0; k < n; k++) this.tone(t + k * 0.055, pan, "triangle", [1150, 900], 0.02, 0.03 * (1 - k / (n + 4)), 3e3, 0.7, 1e-3);
        return;
      }
      case "cowbell": {
        const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          const d = k * (0.3 + r() * 0.25);
          this.tone(t + d, pan, "square", [587, 587], 0.22, 0.025, 1300, 2, 2e-3);
          this.tone(t + d, pan, "square", [845, 845], 0.18, 0.018, 1300, 2, 2e-3);
        }
        return;
      }
      case "drum":
        return this.dhol(t, pan * 0.3, 0.03);
      case "flute": {
        const notes = [[587, 587], [659, 659], [740, 784], [880, 880], [784, 740], [659, 659]], step = 0.42 + r() * 0.1;
        notes.forEach(([a, b], k) => this.tone(t + k * step, pan * 0.3, "triangle", [a, b], step * 1.05, 0.05, 2600, 0.8, 0.06));
        return;
      }
    }
  }
  /* ---------- the voices' instruments ---------- */
  /**
   * An animal's call, made the way a throat makes one: a buzzing source gliding through freqs, roughened, with some breath
   * in it, through the resonances of a throat and mouth.
   * @param {{f: number[], len: number, peak?: number, type?: string, mouth?: number[][], rough?: number, roughRate?: number, breath?: number, attack?: number, vibrato?: number, trill?: number}} o
   *   mouth: resonances [Hz, sharpness, gain]; rough: how much the pitch rasps, as a share of it; trill: beats a second that chop it
   */
  call(t, pan, { f, len, peak = 0.12, type = "sawtooth", mouth = [[500, 2, 1], [1300, 3, 0.5]], rough = 0, roughRate = 30, breath = 0, attack = 0.05, vibrato = 0, trill = 0 }) {
    const ctx = this.ctx, end = t + len, sum = ctx.createGain(), env = ctx.createGain(), out = this.pan(pan), mid = f.reduce((a, b) => a + b, 0) / f.length;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f[0], t);
    f.slice(1).forEach((v, i) => osc.frequency.exponentialRampToValueAtTime(v, t + len * (i + 1) / (f.length - 1)));
    const wobble = (kind, rate, depth, to) => {
      const o = ctx.createOscillator(), g2 = ctx.createGain();
      o.type = kind;
      o.frequency.value = rate;
      g2.gain.value = depth;
      o.connect(g2);
      g2.connect(to);
      o.start(t);
      o.stop(end + 0.1);
    };
    if (rough) {
      wobble("sawtooth", roughRate, mid * rough, osc.frequency);
      wobble("triangle", roughRate * 1.63, mid * rough * 0.6, osc.frequency);
    }
    if (vibrato) wobble("sine", 5.5, mid * vibrato, osc.frequency);
    osc.connect(sum);
    osc.start(t);
    osc.stop(end + 0.1);
    if (breath) {
      const n = ctx.createBufferSource(), g2 = ctx.createGain();
      n.buffer = this.pink;
      n.loop = true;
      g2.gain.value = breath * 4;
      n.connect(g2);
      g2.connect(sum);
      n.start(t, Math.random() * 4);
      n.stop(end + 0.1);
    }
    for (const [hz, q, a] of mouth) {
      const b = ctx.createBiquadFilter(), g2 = ctx.createGain();
      b.type = "bandpass";
      b.frequency.value = hz;
      b.Q.value = q;
      g2.gain.value = a;
      sum.connect(b);
      b.connect(g2);
      g2.connect(env);
    }
    env.gain.value = 0;
    env.gain.setValueAtTime(1e-4, t);
    env.gain.linearRampToValueAtTime(peak, t + Math.min(attack, len * 0.45));
    env.gain.setValueAtTime(peak, t + len * 0.6);
    env.gain.exponentialRampToValueAtTime(1e-4, end);
    if (trill) {
      const chop = ctx.createGain();
      chop.gain.value = 0.55;
      wobble("sine", trill, 0.45, chop.gain);
      env.connect(chop);
      chop.connect(out);
    } else env.connect(out);
  }
  /** An oscillator gliding through freqs over len seconds, through a filter, with an attack and a fade; am adds a fast tremolo. */
  tone(t, pan, type, freqs, len, peak, cutoff = 3e3, q = 0.8, attack = 0.02, am = 0) {
    const ctx = this.ctx, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g2 = ctx.createGain(), out = this.pan(pan);
    o.type = type;
    o.frequency.setValueAtTime(freqs[0], t);
    freqs.slice(1).forEach((fr, i) => o.frequency.linearRampToValueAtTime(fr, t + len * (i + 1) / (freqs.length - 1)));
    f.type = q > 1.5 ? "bandpass" : "lowpass";
    f.frequency.value = cutoff;
    f.Q.value = q;
    g2.gain.value = 0;
    g2.gain.setValueAtTime(1e-4, t);
    g2.gain.linearRampToValueAtTime(peak, t + attack);
    g2.gain.setValueAtTime(peak, t + Math.max(attack, len * 0.7));
    g2.gain.exponentialRampToValueAtTime(1e-4, t + len + 0.05);
    o.connect(f);
    f.connect(g2);
    if (am) {
      const tr = ctx.createGain(), lf = ctx.createOscillator(), d = ctx.createGain();
      tr.gain.value = 0.5;
      lf.type = "square";
      lf.frequency.value = am;
      d.gain.value = 0.5;
      lf.connect(d);
      d.connect(tr.gain);
      g2.connect(tr);
      tr.connect(out);
      lf.start(t);
      lf.stop(t + len + 0.1);
    } else g2.connect(out);
    o.start(t);
    o.stop(t + len + 0.1);
  }
  /** A songbird's phrase: a few quick whistled notes, each a fast sweep. */
  song(t, pan) {
    const r = Math.random, n = 3 + Math.floor(r() * 5), base = 2200 + r() * 1600, shape = r();
    for (let i = 0; i < n; i++) {
      const f = base * (1 + 0.25 * Math.sin(i * 1.7 + shape * 6)), up = r() < 0.5;
      this.tone(t + i * (0.09 + r() * 0.06), pan, "sine", up ? [f * 0.8, f * 1.15] : [f * 1.2, f * 0.85], 0.06 + r() * 0.05, 0.018, 7e3, 0.7, 8e-3);
    }
  }
  /** A temple bell: inharmonic partials ringing down, the low ones longest, two of them beating. */
  bell(t, pan) {
    const ctx = this.ctx, f0 = 98 + Math.random() * 40, out = this.pan(pan);
    for (const [k, a, d] of [[1, 0.038, 9], [1.004, 0.03, 9], [2, 0.022, 6], [2.76, 0.018, 4.5], [5.4, 9e-3, 2.5], [8.9, 5e-3, 1.4]]) {
      const o = ctx.createOscillator(), g2 = ctx.createGain();
      o.frequency.value = f0 * k;
      g2.gain.value = 0;
      g2.gain.setValueAtTime(1e-4, t);
      g2.gain.linearRampToValueAtTime(a, t + 0.01);
      g2.gain.exponentialRampToValueAtTime(1e-4, t + d);
      o.connect(g2);
      g2.connect(out);
      o.start(t);
      o.stop(t + d + 0.1);
    }
  }
  /** A bee going by: a buzz that rises and falls in pitch as it passes. */
  buzz(t, pan) {
    const len = 1.2 + Math.random() * 1.4, f = 200 + Math.random() * 50;
    this.tone(t, pan, "sawtooth", [f * 1.06, f * 1.04, f * 0.96], len, 0.028, 700, 2, len * 0.4);
  }
  /** A drop or bubble: a short sine that rises (a bubble) or falls (a drip). */
  plop(t, pan, peak, f = 420, len = 0.09) {
    const ctx = this.ctx, o = ctx.createOscillator(), g2 = ctx.createGain(), out = this.pan(pan);
    o.frequency.setValueAtTime(f * 0.6, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.8, t + len);
    g2.gain.value = 0;
    g2.gain.setValueAtTime(1e-4, t);
    g2.gain.linearRampToValueAtTime(peak, t + 4e-3);
    g2.gain.exponentialRampToValueAtTime(1e-4, t + len);
    o.connect(g2);
    g2.connect(out);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  /** A squeaky toy squeezed: air forced through a reed, a nasal tone that rises and falls, a little breathy. */
  squeak(t, pan) {
    const f = 760 + Math.random() * 260, len = 0.2 + Math.random() * 0.08;
    this.tone(t, pan, "square", [f * 0.85, f * 1.32, f * 1.1, f * 0.9], len, 0.035, 2600, 3, 0.012);
    this.tone(t, pan, "sine", [f * 1.7, f * 2.5, f * 2.1], len, 0.02, 5e3, 1, 0.01);
    this.burst(t, pan, len * 0.8, 0.012, "bandpass", 2400);
  }
  /** Two small bells touching: a felt star or moon swinging on its thread. */
  tinkle(t, pan) {
    const ctx = this.ctx, out = this.pan(pan);
    for (const [dt, f0] of [[0, 2100 + Math.random() * 300], [0.09, 2700 + Math.random() * 300]]) for (const [k, a, d] of [[1, 0.02, 0.9], [2.76, 8e-3, 0.4], [5.4, 3e-3, 0.2]]) {
      const o = ctx.createOscillator(), g2 = ctx.createGain();
      o.frequency.value = f0 * k;
      g2.gain.value = 0;
      g2.gain.setValueAtTime(1e-4, t + dt);
      g2.gain.linearRampToValueAtTime(a, t + dt + 4e-3);
      g2.gain.exponentialRampToValueAtTime(1e-4, t + dt + d);
      o.connect(g2);
      g2.connect(out);
      o.start(t + dt);
      o.stop(t + dt + d + 0.05);
    }
  }
  /** Something rare is seen: a small clear bell struck twice, the second higher, and left to ring. */
  ting(t, pan) {
    this.chime(t, pan, 1568, 0.09, 1.5);
    this.chime(t + 0.13, pan, 2349, 0.11, 2.6);
    this.chime(t + 0.13, pan, 4699, 0.02, 1.2);
  }
  /** A sheep's bleat: a nasal tone, wavering, falling at the end. */
  baa(t, pan) {
    const f = 330 + Math.random() * 80;
    this.tone(t, pan, "sawtooth", [f, f * 1.05, f * 0.92, f * 0.8], 0.6, 0.022, 1500, 2.2, 0.03, 16);
    this.tone(t, pan, "triangle", [f * 2, f * 2.1, f * 1.84], 0.55, 8e-3, 3e3, 1, 0.03, 16);
  }
  /** A wolf far off: a long rising and falling call. */
  howl(t, pan) {
    const f = 300 + Math.random() * 60;
    this.tone(t, pan * 0.6, "triangle", [f, f * 1.7, f * 1.75, f * 1.45, f * 1.1], 2.6, 0.03, 1600, 0.8, 0.25);
    this.tone(t, pan * 0.6, "sine", [f * 2, f * 3.4, f * 3.5, f * 2.9], 2.4, 8e-3, 2600, 0.8, 0.3);
  }
  /** A bell-like note: a pure tone with a fainter one an octave and a fifth up, ringing down. */
  chime(t, pan, f, peak, len) {
    const ctx = this.ctx, out = this.pan(pan);
    for (const [k, a, d] of [[1, peak, len], [3.01, peak * 0.25, len * 0.4]]) {
      const o = ctx.createOscillator(), g2 = ctx.createGain();
      o.frequency.value = f * k;
      g2.gain.value = 0;
      g2.gain.setValueAtTime(1e-4, t);
      g2.gain.linearRampToValueAtTime(a, t + 4e-3);
      g2.gain.exponentialRampToValueAtTime(1e-4, t + d);
      o.connect(g2);
      g2.connect(out);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  }
  /** A soft chord on an electric piano, strummed a little, from a slow lo-fi turn of four. */
  keys(t, pan) {
    const chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]], c = chords[this.chord = ((this.chord ?? -1) + 1) % chords.length];
    c.forEach((m, i) => {
      const f = 440 * 2 ** ((m - 69) / 12);
      this.tone(t + i * 0.025, pan, "triangle", [f, f * 0.999], 2.8, 0.011, 1500, 0.7, 0.03);
      this.tone(t + i * 0.025, pan, "sine", [f * 2, f * 2], 1.4, 4e-3, 3e3, 0.7, 0.01);
    });
  }
  /** A lion's roar, or one far off: a long low call rising and falling, then grunts. */
  roar(t, pan, peak) {
    this.tone(t, pan, "sawtooth", [80, 145, 125, 70], 2.1, peak, 380, 0.8, 0.25);
    for (let k = 0; k < 3; k++) this.tone(t + 2.3 + k * 0.55, pan, "sawtooth", [95, 70], 0.35, peak * 0.6, 320, 0.8, 0.04);
  }
  /** An elephant trumpeting: a brassy call that climbs and falls. */
  trumpet(t, pan) {
    this.tone(t, pan, "sawtooth", [380, 900, 860, 640], 1.1, 0.045, 2600, 1.5, 0.05);
    this.tone(t, pan, "square", [760, 1800, 1700, 1280], 1, 0.012, 3200, 1.2, 0.05);
  }
  /** A cat's mew: a nasal call, up and down. */
  meow(t, pan) {
    this.tone(t, pan, "sawtooth", [520, 760, 640, 470], 0.55, 0.026, 2200, 2.2, 0.03);
    this.tone(t, pan, "triangle", [1040, 1520, 1280, 940], 0.5, 8e-3, 3500, 1, 0.03);
  }
  /** A rooster's crow: cock-a-doodle-doo, a hoarse call in four parts. */
  rooster(t, pan, peak) {
    [[0, [520, 640], 0.16], [0.2, [620, 760], 0.14], [0.38, [700, 980, 900], 0.32], [0.74, [900, 760, 520], 0.6]].forEach(([d, fs, l]) => this.tone(t + d, pan, "sawtooth", fs, l, peak, 1700, 2.2, 0.02));
  }
  /** A bar on the dhol: low strokes on one head, slaps on the other. */
  dhol(t, pan, peak) {
    const low = [0, 3, 4, 6], slap = [2, 5, 7];
    for (const i of low) this.tone(t + i * 0.24, pan, "sine", [115, 55], 0.28, peak, 400, 0.7, 3e-3);
    for (const i of slap) this.burst(t + i * 0.24, pan, 0.07, peak * 0.5, "bandpass", 1800);
  }
  /** A fox's bark: two short, hoarse yips, each falling. */
  yip(t, pan) {
    const f = 760 + Math.random() * 140;
    for (const d of [0, 0.24]) {
      this.tone(t + d, pan, "sawtooth", [f, f * 1.2, f * 0.62], 0.15, 0.03, 2200, 1.8, 6e-3);
      this.burst(t + d, pan, 0.08, 8e-3, "bandpass", 2600);
    }
  }
  /** Birds taking off: a quick patter of wingbeats, thinning out. */
  flutter(t, pan) {
    for (let i = 0; i < 12; i++) this.burst(t + i * 0.05 + Math.random() * 0.03, pan + (Math.random() - 0.5) * 0.3, 0.035, 0.035 * (1 - i / 14), "bandpass", 700 + Math.random() * 900);
  }
  /** A firework far off: a thump, then a crackle as the sparks spread. */
  pop(t, pan) {
    this.tone(t, pan, "sine", [120, 42], 0.4, 0.08, 420, 0.7, 3e-3);
    for (let i = 0; i < 7; i++) this.burst(t + 0.18 + Math.random() * 0.6, pan + (Math.random() - 0.5) * 0.3, 0.025, 0.012 + Math.random() * 0.01, "bandpass", 3500 + Math.random() * 3e3);
  }
  /** A soft tap, as of a drop of ink landing on paper. */
  tap(t, pan) {
    this.tone(t, pan, "sine", [700, 380], 0.07, 0.05, 1600, 0.7, 3e-3);
    this.burst(t, pan, 0.05, 0.03, "lowpass", 1800);
  }
  /** A hollow knock of bamboo on stone. */
  knock(t, pan) {
    this.tone(t, pan, "triangle", [460, 400], 0.16, 0.07, 1400, 0.7, 2e-3);
    this.burst(t, pan, 0.06, 0.05, "bandpass", 900);
  }
  /** A burst of noise through one filter. */
  burst(t, pan, len, peak, type, f) {
    const ctx = this.ctx, src = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g2 = ctx.createGain(), out = this.pan(pan);
    src.buffer = this.white;
    b.type = type;
    b.frequency.value = f;
    b.Q.value = type === "bandpass" ? 3 : 0.7;
    const rise = Math.min(0.01, len * 0.3);
    g2.gain.setValueAtTime(0, 0);
    g2.gain.setValueAtTime(0, t);
    g2.gain.linearRampToValueAtTime(peak, t + rise);
    g2.gain.exponentialRampToValueAtTime(Math.max(1e-4, peak * 1e-3), t + len);
    g2.gain.linearRampToValueAtTime(0, t + len + 0.01);
    src.loop = true;
    src.connect(b);
    b.connect(g2);
    g2.connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + len + 0.05);
  }
  /** A rush of noise swelling and dying, its band sweeping through freqs: a gust, a wave. */
  whoosh(t, pan, len, peak, freqs, buf) {
    const ctx = this.ctx, src = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g2 = ctx.createGain(), out = this.pan(pan);
    src.buffer = buf;
    b.type = "bandpass";
    b.Q.value = 0.8;
    b.frequency.setValueAtTime(freqs[0], t);
    freqs.slice(1).forEach((f, i) => b.frequency.exponentialRampToValueAtTime(f, t + len * (i + 1) / (freqs.length - 1)));
    g2.gain.value = 0;
    g2.gain.setValueAtTime(1e-4, t);
    g2.gain.linearRampToValueAtTime(peak, t + len * 0.35);
    g2.gain.exponentialRampToValueAtTime(1e-4, t + len);
    src.loop = true;
    src.connect(b);
    b.connect(g2);
    g2.connect(out);
    src.start(t, Math.random() * buf.duration);
    src.stop(t + len + 0.1);
  }
  drop(t) {
    const ctx = this.ctx, src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g2 = ctx.createGain(), out = this.pan(Math.random() * 1.6 - 0.8);
    src.buffer = this.white;
    bp.type = "bandpass";
    bp.frequency.value = 1800 + Math.random() * 3500;
    bp.Q.value = 3 + Math.random() * 4;
    const peak = (this.storm ? 0.16 : 0.12) * (0.3 + Math.random() * 0.7);
    g2.gain.value = 0;
    g2.gain.setValueAtTime(1e-4, t);
    g2.gain.linearRampToValueAtTime(peak, t + 2e-3);
    g2.gain.exponentialRampToValueAtTime(1e-4, t + 0.03 + Math.random() * 0.05);
    src.connect(bp);
    bp.connect(g2);
    g2.connect(out);
    src.start(t, Math.random() * 0.8, 0.1);
  }
  chirp(t, c) {
    const ctx = this.ctx, o = ctx.createOscillator(), g2 = ctx.createGain(), out = this.pan(c.pan, this.bus.crickets);
    o.frequency.value = c.f;
    g2.gain.value = 0;
    const pulses = Math.random() < 0.3 ? 4 : 3;
    for (let i = 0; i < pulses; i++) {
      const p2 = t + i * 0.045;
      g2.gain.setValueAtTime(0, p2);
      g2.gain.linearRampToValueAtTime(c.level, p2 + 6e-3);
      g2.gain.setValueAtTime(c.level, p2 + 0.022);
      g2.gain.linearRampToValueAtTime(0, p2 + 0.03);
    }
    o.connect(g2);
    g2.connect(out);
    o.start(t);
    o.stop(t + pulses * 0.045 + 0.05);
  }
  pan(x, to = this.route || this.master) {
    if (!this.ctx.createStereoPanner) return to;
    const p2 = this.ctx.createStereoPanner();
    p2.pan.value = x;
    p2.connect(to);
    return p2;
  }
};

// ../out/kit/app/src/lib.js
var rng = (seed) => () => {
  seed |= 0;
  seed = seed + 1831565813 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
var hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
var mix = (a, b, u) => {
  const A = hex(a), B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, "0")).join("");
};
var f1 = (v) => v.toFixed(1);
var gauss = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
var noise1 = (seed) => {
  const r = rng(seed), t = [];
  for (let i = 0; i < 1024; i++) t.push(r());
  return (x) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return t[i & 1023] * (1 - u) + t[i + 1 & 1023] * u;
  };
};
var fbm = (n, x, o = 4) => {
  let a = 0, amp = 0.5, f = 1, s = 0;
  for (let k = 0; k < o; k++) {
    a += amp * n(x * f);
    s += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return a / s;
};
var bez = (p2, t) => {
  const u = 1 - t;
  return [0, 1].map((k) => u * u * u * p2[0][k] + 3 * u * u * t * p2[1][k] + 3 * u * t * t * p2[2][k] + t * t * t * p2[3][k]);
};
function polyTaper(pts, wfn, wob = 0.3, seed = 1) {
  const Lp = [], Rp = [], tN = noise1(seed);
  pts.forEach((pt, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
    const w = Math.max(0.3, wfn(i / (pts.length - 1), pt) * (1 - wob / 2 + wob * tN(i * 0.4)) / 2);
    Lp.push([pt[0] - dy / m * w, pt[1] + dx / m * w]);
    Rp.push([pt[0] + dy / m * w, pt[1] - dx / m * w]);
  });
  return "M" + Lp.map((q) => f1(q[0]) + "," + f1(q[1])).join(" L") + " L" + Rp.reverse().map((q) => f1(q[0]) + "," + f1(q[1])).join(" L") + " Z";
}
function taper(segs, w0, w1, wob = 0.3, steps = 22) {
  const pts = [];
  segs.forEach((sg, si) => {
    for (let i = si ? 1 : 0; i <= steps; i++) pts.push(bez(sg, i / steps));
  });
  return polyTaper(pts, (u) => w0 + (w1 - w0) * u ** 0.8, wob, pts.length * 13 + Math.round(segs[0][0][0]));
}
function defsBuilder() {
  const list = [];
  let gid = 0;
  const stops = (s) => s.map(([o, c, a = 1]) => '<stop offset="' + o + '" stop-color="' + c + '" stop-opacity="' + a + '"/>').join("");
  return {
    list,
    add: (s) => list.push(s),
    lin(s, x1, y1, x2, y2) {
      const id = "g" + gid++;
      list.push('<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops(s) + "</linearGradient>");
      return "url(#" + id + ")";
    },
    box(s) {
      const id = "g" + gid++;
      list.push('<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + stops(s) + "</linearGradient>");
      return "url(#" + id + ")";
    },
    rad(s) {
      const id = "g" + gid++;
      list.push('<radialGradient id="' + id + '">' + stops(s) + "</radialGradient>");
      return "url(#" + id + ")";
    }
  };
}
var skyOf = (wx) => ({ sky: wx === "storm" ? "rain" : wx === "fog" || wx === "haze" || wx === "dust" ? "cloudy" : wx, fog: wx === "fog", storm: wx === "storm", haze: wx === "haze" || wx === "dust", dust: wx === "dust" });
function airVeil(D, W2, H, wx, time, horizon = 600) {
  if (wx !== "haze" && wx !== "dust") return "";
  const night = time === "night", dust = wx === "dust";
  const c = night ? dust ? "#4a3f33" : "#3c4258" : dust ? "#c9a06a" : time === "dusk" ? "#e6c3a3" : time === "dawn" ? "#ead7cc" : "#e4ddd0";
  const a = dust ? 0.62 : 0.42, id = "veil" + wx;
  let out = '<rect width="' + W2 + '" height="' + H + '" fill="' + D.lin([[0, c, a * 0.45], [horizon / H, c, a], [1, c, a * 0.7]], 0, 0, 0, H) + '"/>';
  if (dust) {
    D.add('<filter id="' + id + '" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.0025 0.03" numOctaves="3" seed="21"/><feColorMatrix values="0 0 0 0 0.62  0 0 0 0 0.45  0 0 0 0 0.25  0 0 0 1.6 -0.55"/></filter>');
    out += '<rect width="' + W2 + '" height="' + H + '" filter="url(#' + id + ')" opacity="' + (night ? 0.25 : 0.55) + '"/>';
  }
  return out;
}
var MAPLE_D = "M0,-8 L1.6,-3.2 L5.4,-6 L4.4,-1.6 L8.4,-1 L4.2,1.6 L5.4,4.6 L1.2,3.2 L0.4,8 L-0.4,8 L-1.2,3.2 L-5.4,4.6 L-4.2,1.6 L-8.4,-1 L-4.4,-1.6 L-5.4,-6 L-1.6,-3.2 Z";
var quad = (a, c, b) => (u) => [0, 1].map((k) => (1 - u) * (1 - u) * a[k] + 2 * (1 - u) * u * c[k] + u * u * b[k]);
function moonPath(x, y, r, moon, south = false) {
  const right = moon.waxing !== south, crescent = moon.lit < 0.5, tx = r * Math.abs(1 - 2 * moon.lit);
  const outer = right ? 1 : 0, inner = right === crescent ? 0 : 1;
  return "M" + f1(x) + "," + f1(y - r) + " A" + f1(r) + "," + f1(r) + " 0 0 " + outer + " " + f1(x) + "," + f1(y + r) + " A" + f1(tx) + "," + f1(r) + " 0 0 " + inner + " " + f1(x) + "," + f1(y - r) + " Z";
}
function seamless(D, svg, x0, P, O, y0 = -1e3, h = 3e3) {
  const id = "sl" + D.list.length, region = 'maskUnits="userSpaceOnUse" x="' + (x0 - 2 * P) + '" y="' + y0 + '" width="' + 5 * P + '" height="' + h + '"';
  const ramp = (k, a, b) => '<linearGradient id="' + id + k + '" gradientUnits="userSpaceOnUse" x1="' + x0 + '" y1="0" x2="' + (x0 + O) + '" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="' + a + '"/><stop offset="1" stop-color="#fff" stop-opacity="' + b + '"/></linearGradient>';
  const mask = (k) => '<mask id="' + id + k + 'm" ' + region + '><rect x="' + (x0 - 2 * P) + '" y="' + y0 + '" width="' + 5 * P + '" height="' + h + '" fill="url(#' + id + k + ')"/></mask>';
  D.add(ramp("a", 0, 1) + ramp("b", 1, 0) + mask("a") + mask("b"));
  return '<g mask="url(#' + id + 'am)">' + svg + '</g><g mask="url(#' + id + 'bm)"><g transform="translate(' + -P + ' 0)">' + svg + "</g></g>";
}

// ../out/kit/app/src/themes/mountains/paint.js
var FULL = { lit: 1, waxing: true };
var PALETTES = {
  dawn: { sky: ["#b6c8ea", "#d3ddf2", "#efe2e8", "#f6dbcf"], snow: "#f7f4f8", far: "#dfe2f1", shade: "#9aa6d6", rock: "#7f88b8", pine: ["#8a97c8", "#6a76ad", "#3c4785"], mist: "#f4eff4", sun: "#ffd2b0", cloud: "#fbe6dc", warm: "#f6b394" },
  day: { sky: ["#9cb9e8", "#c1d2f1", "#e1e9f7", "#edf1f9"], snow: "#f8fafd", far: "#e2e8f6", shade: "#93a5d8", rock: "#7987bd", pine: ["#8697cc", "#6474b0", "#34428a"], mist: "#f2f5fb", sun: "#fff6e4", cloud: "#ffffff", warm: "#f8c49c" },
  dusk: { sky: ["#8790c4", "#b19ac2", "#e7a897", "#f5c6a2"], snow: "#f6eef0", far: "#e2d8e6", shade: "#9a97cc", rock: "#7c7bb2", pine: ["#8a8cc0", "#686aa6", "#3a3d7c"], mist: "#f3e9ec", sun: "#ffc79a", cloud: "#f8d3bf", warm: "#f3a77f" },
  night: { sky: ["#050b22", "#0b1636", "#15245a", "#1f3066"], snow: "#9eabd2", far: "#5d6b9c", shade: "#36437a", rock: "#2c3768", pine: ["#2a3566", "#1d2752", "#0d1434"], mist: "#3a477a", sun: "#eef2fb", cloud: "#2c3a6c", warm: "#46548a" }
};
var SEASONS = {
  winter: { snow: 1, pines: 0.25, larch: 0, bloom: 0 },
  plum: { snow: 0.85, pines: 0.12, larch: 0, bloom: 0 },
  sakura: { snow: 0.6, pines: 0, larch: 0, bloom: 0.05 },
  summer: { snow: 0.38, pines: 0, larch: 0, bloom: 0 },
  autumn: { snow: 0.5, pines: 0, larch: 0.1, bloom: 0 },
  // the Indian year in the Himalaya: rhododendron and flame of the forest in spring, the snowline high in summer, monsoon green
  cool: { snow: 0.92, pines: 0.15, larch: 0, bloom: 0 },
  spring: { snow: 0.7, pines: 0, larch: 0, bloom: 0.07, bloomC: "#e0583a" },
  hot: { snow: 0.32, pines: 0, larch: 0.05, bloom: 0.03, bloomC: "#e34a32", dry: 0.25 },
  monsoon: { snow: 0.45, pines: 0, larch: 0, bloom: 0, lush: 0.35 },
  postmonsoon: { snow: 0.55, pines: 0, larch: 0.04, bloom: 0 }
};
function paint({ time, wx, SW = 1440, season: season2 = "autumn", moon = FULL, south = false }) {
  const W2 = SW, H = 900, night = time === "night", S = SEASONS[season2] || SEASONS.autumn;
  const { sky, fog, storm, haze, dust } = skyOf(wx);
  const P = { ...PALETTES[time] };
  if (S.dry) P.pine = P.pine.map((c) => mix(c, "#9c8a62", S.dry));
  if (S.lush) P.pine = P.pine.map((c) => mix(c, "#2f6a52", S.lush));
  const D = defsBuilder();
  const base = [], sunL = [], cloudsL = [], mistL = [], mist2L = [];
  const k = fog ? 0.45 : storm ? 0.55 : dust ? 0.45 : haze ? 0.28 : { clear: 0, cloudy: 0.14, rain: 0.38, snow: 0.3 }[sky];
  const grey = night ? "#151d33" : sky === "snow" ? "#e7ebf1" : fog ? "#e6eaf0" : storm ? "#5a6274" : dust ? "#c9a271" : haze ? "#e6ddd0" : "#a3abbb";
  const T = (c) => k ? mix(c, grey, k) : c;
  const mistC = T(P.mist);
  D.add(`
    <filter id="streak" filterUnits="userSpaceOnUse" x="-100" y="0" width="${W2 + 200}" height="${H + 40}">
      <feTurbulence type="fractalNoise" baseFrequency="0.03 0.008" numOctaves="4" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3.2 -1.35" result="a"/>
      <feComposite in="SourceGraphic" in2="a" operator="in"/>
    </filter>
    <filter id="grain" filterUnits="userSpaceOnUse" x="-100" y="0" width="${W2 + 200}" height="${H + 40}">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.4 ${night ? 0.6 : 0.7}" result="spark"/>
      <feComposite in="spark" in2="SourceGraphic" operator="in" result="sparkIn"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sparkIn"/></feMerge>
    </filter>
    <filter id="soften" filterUnits="userSpaceOnUse" x="-100" y="0" width="${W2 + 200}" height="${H + 40}"><feGaussianBlur stdDeviation="1.6"/></filter>
    <filter id="soft" filterUnits="userSpaceOnUse" x="-400" y="-200" width="${W2 + 800}" height="${H + 400}"><feGaussianBlur stdDeviation="26 10"/></filter>
    <filter id="softX" filterUnits="userSpaceOnUse" x="-1200" y="-200" width="${W2 + 3e3}" height="${H + 400}"><feGaussianBlur stdDeviation="26 10"/></filter>
    <filter id="veilX" filterUnits="userSpaceOnUse" x="-1000" y="0" width="${W2 + 2800}" height="${H + 100}">
      <feTurbulence type="fractalNoise" baseFrequency="0.002 0.03" numOctaves="3" seed="12" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.6 -0.25" result="na"/>
      <feComposite in="SourceGraphic" in2="na" operator="in" result="s"/>
      <feGaussianBlur in="s" stdDeviation="22 5" result="sb"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="30 9" result="soft"/>
      <feMerge><feMergeNode in="soft"/><feMergeNode in="sb"/></feMerge>
    </filter>
    <filter id="veil" filterUnits="userSpaceOnUse" x="-300" y="0" width="${W2 + 600}" height="${H + 100}">
      <feTurbulence type="fractalNoise" baseFrequency="0.002 0.03" numOctaves="3" seed="12" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.6 -0.25" result="na"/>
      <feComposite in="SourceGraphic" in2="na" operator="in" result="s"/>
      <feGaussianBlur in="s" stdDeviation="22 5" result="sb"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="30 9" result="soft"/>
      <feMerge><feMergeNode in="soft"/><feMergeNode in="sb"/></feMerge>
    </filter>`);
  const skyC = P.sky.map(T);
  base.push('<rect width="' + W2 + '" height="' + H + '" fill="' + D.lin([[0, skyC[0]], [0.3, skyC[1]], [0.52, skyC[2]], [0.62, skyC[3]], [1, skyC[3]]], 0, 0, 0, H) + '"/>');
  const stars = [];
  if (night && (sky === "clear" || sky === "cloudy" && !fog)) {
    const sr = rng(7);
    let st = "";
    for (let i = 0; i < Math.round((sky === "clear" ? 160 : 40) * W2 / 1440); i++) {
      const x = sr() * W2, y = sr() * 470, r = 0.4 + sr() ** 3 * 1.5;
      if (r > 1.1) stars.push([x, y, r]);
      st += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r.toFixed(2) + '" opacity="' + (0.3 + sr() * 0.6).toFixed(2) + '"/>';
    }
    base.push('<g fill="#eef2fb">' + st + "</g>");
  }
  const ridge = (seed, x0, x1, baseY, peaks, rough) => {
    const r = rng(seed), lift = (x) => Math.max(0, ...peaks.map(([px, h, w]) => h * Math.pow(Math.max(0, 1 - Math.abs(x - px) / w), 1.5)));
    const xs = [];
    for (let x = x0; x <= x1; x += 48) xs.push(x);
    for (const [px] of peaks) if (px > x0 && px < x1) xs.push(px);
    let pts = xs.sort((a, b) => a - b).map((x) => [x, baseY - lift(x) - r() * rough]);
    for (const [px] of peaks) {
      const p2 = pts.find((q) => q[0] === px);
      if (p2) p2[1] -= rough;
    }
    for (let level = 0, amp = rough * 0.9; level < 3; level++, amp *= 0.55) {
      const next = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], mx = (ax + bx) / 2;
        next.push([mx + (r() - 0.5) * (bx - ax) * 0.3, (ay + by) / 2 + (r() - 0.6) * amp], [bx, by]);
      }
      pts = next;
    }
    return pts;
  };
  const P2 = (p2) => f1(p2[0]) + "," + f1(p2[1]);
  const toD = (pts, bottom) => "M " + f1(pts[0][0]) + "," + bottom + " L " + pts.map(P2).join(" L ") + " L " + f1(pts[pts.length - 1][0]) + "," + bottom + " Z";
  const shaded = (pts, peaks, seed, footY) => {
    const r = rng(seed);
    let d = "";
    for (const [px, , w] of peaks) {
      let s = -1;
      pts.forEach((p2, i) => {
        if (Math.abs(p2[0] - px) < w * 0.1 && (s < 0 || p2[1] < pts[s][1])) s = i;
      });
      if (s < 1) continue;
      let e = s;
      for (let i = s - 1; i >= 0 && pts[i][0] > px - w * 0.85; i--) if (pts[i][1] > pts[e][1]) e = i;
      if (e === s) continue;
      const [sx, sy] = pts[s], [ex] = pts[e], span = sx - ex, ax = sx - span * (0.05 + r() * 0.2), arete = [];
      for (let k2 = 1; k2 <= 12; k2++) {
        const u = k2 / 12;
        arete.push([sx + (ax - sx) * u + (r() - 0.5) * span * 0.12 * Math.sin(u * Math.PI), sy + (footY - sy) * u]);
      }
      d += "M " + pts.slice(e, s + 1).map(P2).join(" L ") + " L " + arete.map(P2).join(" L ") + " L " + f1(ex - span * 0.15) + "," + f1(footY) + " Z ";
    }
    return d;
  };
  const lines = [];
  const range = (id, x0, x1, baseY, peaks, rough, footY, fade, snow, shade, a) => {
    const pts = ridge(id * 4 + 1, x0, x1, baseY, peaks, rough), top = Math.min(...pts.map((p2) => p2[1])), d = toD(pts, H + 20), span = footY + fade - top;
    lines.push(pts);
    D.add('<clipPath id="m' + id + '"><path d="' + d + '"/></clipPath>');
    base.push('<path d="' + d + '" fill="' + D.lin([[0, snow], [0.45, snow], [0.82, mix(snow, shade, 0.4)], [1, mistC]], 0, top, 0, footY + fade) + '"/>');
    const line2 = Math.min(0.9, Math.max(0.15, S.snow * (sky === "snow" ? 1.3 : 1)) * (footY - top) / span), rock = T(P.rock);
    const g2 = '<rect x="-100" y="' + f1(top) + '" width="' + (W2 + 200) + '" height="' + f1(span) + '" fill="' + D.lin([[0, rock, 0.08], [line2, rock, 0.08], [Math.min(0.95, line2 + 0.1), rock, 0.5], [1, mistC, 0]], 0, top, 0, footY + fade) + '" filter="url(#streak)"/><path d="' + shaded(pts, peaks, id * 7 + 3, footY + fade * 0.5) + '" fill="' + D.lin([[0, shade, a], [0.65, shade, a * 0.8], [1, mistC, 0]], 0, top, 0, footY + fade) + '" filter="url(#soften)"/>';
    base.push('<g clip-path="url(#m' + id + ')"><g filter="url(#grain)">' + g2 + "</g></g>");
    base.push('<rect x="-300" y="' + f1(footY - 50) + '" width="' + (W2 + 600) + '" height="' + f1(fade + 50) + '" fill="' + D.lin([[0, mistC, 0], [0.6, mistC, fog ? 1 : 0.6], [1, mistC, fog ? 1 : 0.5]], 0, footY - 50, 0, footY + fade) + '" filter="url(#veil)"/>');
  };
  const X = (...ps) => ps.map(([x, h, w]) => [x * W2, h, w * W2]);
  range(1, -80, W2 + 80, 480, X([0.05, 50, 0.09], [0.19, 44, 0.1], [0.33, 66, 0.08], [0.46, 54, 0.09], [0.58, 82, 0.07], [0.7, 58, 0.09], [0.8, 96, 0.08], [0.93, 70, 0.09]), 16, 500, 40, T(P.far), T(mix(P.shade, P.far, 0.4)), 0.5);
  range(2, -80, W2 + 80, 552, X([0.28, 56, 0.1], [0.44, 38, 0.08], [0.61, 70, 0.08], [0.74, 112, 0.07], [0.89, 66, 0.09]), 14, 572, 44, T(mix(P.far, P.snow, 0.5)), T(mix(P.shade, P.far, 0.2)), 0.62);
  range(3, -100, 0.46 * W2, 655, X([0.12, 372, 0.2], [0.03, 250, 0.07], [0.27, 150, 0.1]), 18, 640, 60, T(P.snow), T(P.shade), 0.78);
  range(4, 0.58 * W2, W2 + 100, 665, X([0.85, 252, 0.12], [0.96, 168, 0.07], [0.72, 92, 0.07]), 16, 652, 56, T(P.snow), T(P.shade), 0.78);
  base.push(airVeil(D, W2, H, wx, time, 560));
  const pr = rng(29), trees = [[], [], []], warm = [[], [], []], bloom = [];
  const tree = (x, y, h) => {
    const w = h * 0.2, tiers = 7;
    let d = "M " + f1(x) + "," + f1(y - h);
    for (let t = 1; t <= tiers; t++) {
      const ty = y - h + h * t / tiers, tw = w * Math.pow(t / tiers, 0.9);
      d += " L " + f1(x + tw) + "," + f1(ty) + " L " + f1(x + tw * 0.4) + "," + f1(ty - h * 0.035);
    }
    for (let t = tiers; t >= 1; t--) {
      const ty = y - h + h * t / tiers, tw = w * Math.pow(t / tiers, 0.9);
      d += " L " + f1(x - tw * 0.4) + "," + f1(ty - h * 0.035) + " L " + f1(x - tw) + "," + f1(ty);
    }
    return d + " Z ";
  };
  const slope = (side, topY, footX) => {
    const x0 = side < 0 ? -40 : W2 + 40;
    return (u) => [x0 + (footX - x0) * u, topY + (H + 40 - topY) * Math.pow(u, 1.7)];
  };
  for (const edge of [slope(-1, 560, 0.42 * W2), slope(1, 592, 0.58 * W2)]) {
    const pts = [];
    for (let u = 0; u <= 1.001; u += 0.05) pts.push(edge(u));
    base.push('<path d="M ' + f1(edge(0)[0]) + "," + (H + 40) + " L " + pts.map(P2).join(" L ") + ' Z" fill="' + D.lin([[0, T(mix(P.pine[0], P.mist, 0.6))], [1, T(mix(P.pine[1], P.mist, 0.3))]], 0, 560, 0, H) + '"/>');
    lines.push(pts);
    for (let row = 0; row < 8; row++) {
      const depth = row / 7, h = 24 + depth * 54, band2 = depth < 0.3 ? 0 : depth < 0.65 ? 1 : 2;
      for (let u = 0.01; u < 0.99; u += (9e-3 + pr() * 8e-3) * (1 + depth * 1.3)) {
        const [x, y] = edge(u), ty = y + row * (20 + depth * 12) + pr() * 10 + 4;
        if (ty > H + 30) continue;
        const t = tree(x + (pr() - 0.5) * 8, ty, h * (0.7 + pr() * 0.6));
        if (S.larch && pr() < S.larch) warm[band2].push(t);
        else if (S.bloom && band2 && pr() < S.bloom) bloom.push(t);
        else trees[band2].push(t);
      }
    }
  }
  const pineC = P.pine.map((c, i) => T(S.pines ? mix(c, P.snow, S.pines * (1 - i * 0.25)) : c));
  const larchC = night ? "#4a4a6a" : "#d9973c";
  const band = (i) => {
    if (trees[i].length) base.push('<path d="' + trees[i].join("") + '" fill="' + (i ? pineC[i] : T(mix(pineC[0], P.mist, 0.3))) + '"/>');
    if (warm[i].length) base.push('<path d="' + warm[i].join("") + '" fill="' + T(mix(larchC, P.mist, [0.45, 0.18, 0][i])) + '"/>');
  };
  band(0);
  base.push('<rect x="-100" y="590" width="' + (W2 + 200) + '" height="130" fill="' + D.lin([[0, mistC, 0], [0.6, mistC, 0.5], [1, mistC, 0]], 0, 590, 0, 720) + '" filter="url(#veil)"/>');
  band(1);
  band(2);
  if (bloom.length) base.push('<path d="' + bloom.join("") + '" fill="' + T(night ? "#4a4870" : S.bloomC || "#efc3d3") + '"/>');
  const front = [];
  for (const [x, h] of [[0.012, 330], [0.045, 250], [0.075, 190], [0.1, 140], [0.125, 100], [0.988, 340], [0.958, 270], [0.932, 205], [0.905, 150], [0.882, 110]]) front.push(tree(x * W2, H + 30, h + pr() * 30));
  base.push('<path d="' + front.join("") + '" fill="' + T(mix(P.pine[2], "#0a1030", 0.2)) + '"/>');
  base.push('<ellipse cx="' + f1(W2 / 2) + '" cy="' + (H - 30) + '" rx="' + f1(W2 * 0.28) + '" ry="140" fill="' + mistC + '" opacity="' + (fog ? 1 : 0.7) + '" filter="url(#soft)"/>');
  base.push('<rect y="800" width="' + W2 + '" height="100" fill="' + D.lin([[0, mistC, 0], [0.7, mistC, 0.6], [1, mistC, 0.75]], 0, 800, 0, 900) + '"/>');
  if (fog) base.push('<rect width="' + W2 + '" height="' + H + '" fill="' + D.lin([[0, mistC, 0.1], [0.55, mistC, 0.5], [1, mistC, 0.45]], 0, 0, 0, H) + '"/>');
  const at2 = (pts, x) => {
    if (x < pts[0][0] || x > pts[pts.length - 1][0]) return H;
    for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      return y0 + (y1 - y0) * ((x - x0) / (x1 - x0 || 1));
    }
    return H;
  };
  const skyline = (x) => Math.min(...lines.map((p2) => at2(p2, x)));
  const summit = (pts, k2) => {
    const p2 = pts.reduce((a, b) => b[1] < a[1] ? b : a);
    return [p2[0] + 4, p2[1] + 5, k2];
  };
  const R = { dawn: 44, day: 40, dusk: 48, night: 34 }[time];
  const rising = (x0, dir) => (u) => {
    const x = x0 + 0.02 * W2 * u;
    return [x, skyline(x) + dir * (70 - 150 * u)];
  };
  const path = { dawn: rising(0.7 * W2, 1), day: quad([0.66 * W2, 330], [0.76 * W2, 150], [0.86 * W2, 330]), dusk: rising(0.72 * W2, -1), night: quad([0.64 * W2, 300], [0.75 * W2, 120], [0.86 * W2, 300]) }[time];
  const sunAt = path(0.5), moonless = night && moon.lit < 0.03, moonK = night ? 0.3 + 0.7 * moon.lit : 1;
  const sunA = moonless ? 0 : fog ? 0.25 : storm ? 0 : dust ? 0.45 : haze ? 0.75 : { clear: 1, cloudy: 0.75, rain: 0.1, snow: 0.3 }[sky];
  let glow = null;
  if (sunA) {
    const disc = '<circle cx="' + f1(sunAt[0]) + '" cy="' + f1(sunAt[1]) + '" r="' + R + '"';
    if (night) {
      glow = { r: R * 4.5, stops: [[0, P.sun, 0.22 * sunA * moonK], [0.4, P.sun, 0.08 * sunA * moonK], [1, P.sun, 0]] };
      sunL.push(disc + ' fill="' + mix(skyC[1], P.sun, 0.1 * sunA * moonK) + '"/><path d="' + moonPath(sunAt[0], sunAt[1], R, moon, south) + '" fill="' + P.sun + '" opacity="' + (0.94 * sunA).toFixed(2) + '"/>');
    } else {
      glow = { r: R * 5, stops: [[0, P.sun, 0.55 * sunA], [0.35, P.warm, 0.22 * sunA], [1, P.warm, 0]] };
      sunL.push(disc + ' fill="' + P.sun + '" opacity="' + (0.95 * sunA).toFixed(2) + '"/>');
    }
  }
  const CX0 = -400, CP = W2 + 800, CO = 500, cspan = CP + CO;
  const cr = rng(19), banks = wx === "clear" ? night ? 1.5 : 3.5 : sky === "cloudy" && !fog ? 6 : sky === "rain" ? 9 : 5;
  const cloudC = sky === "rain" ? T(mix(P.cloud, "#59627a", storm ? 0.55 : 0.3)) : T(P.cloud);
  let cl = "";
  for (let i = 0; i < Math.round(banks * cspan / 1440); i++) {
    const x = CX0 + cr() * cspan, y = 70 + cr() * 260, w = (0.12 + cr() * 0.12) * 1440 * Math.max(1, W2 / 1440), warmth = sky === "rain" || storm || night ? 0 : (0.35 + 0.65 * (y - 70) / 260) * (time === "day" ? 0.35 : 0.85);
    const c = night ? cloudC : mix(cloudC, T(P.warm), warmth * 0.85);
    for (let j = 0; j < 3; j++) cl += '<ellipse cx="' + f1(x + (j - 1) * w * 0.35) + '" cy="' + f1(y + (j - 1) * 14 + (cr() - 0.5) * 16) + '" rx="' + f1(w * (0.4 + cr() * 0.2)) + '" ry="' + f1(10 + cr() * 16) + '" fill="' + c + '" opacity="' + (sky === "rain" ? 0.75 : 0.42 + warmth * 0.3).toFixed(2) + '"/>';
  }
  if (cl) cloudsL.push(seamless(D, '<g filter="url(#softX)">' + cl + "</g>", CX0, CP, CO, -200, 800));
  const MX0 = -400, MP = W2 + 800, MO = 500;
  mistL.push(seamless(D, '<rect x="' + MX0 + '" y="560" width="' + (MP + MO) + '" height="70" fill="' + D.lin([[0, mistC, 0], [0.5, mistC, fog ? 0.9 : 0.55], [1, mistC, 0]], 0, 560, 0, 630) + '" filter="url(#veilX)"/>', MX0, MP, MO, 400, 400));
  const mb = rng(23);
  let banksLow = "";
  for (let x = MX0 + mb() * 200; x < MX0 + MP + MO; x += 330 + mb() * 380) {
    const y = 690 + mb() * 100, rx = 110 + mb() * 150;
    banksLow += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rx) + '" ry="' + f1(9 + mb() * 12) + '" opacity="' + (0.3 + mb() * 0.4).toFixed(2) + '"/>';
    if (mb() < 0.6) banksLow += '<ellipse cx="' + f1(x + rx * (0.5 + mb() * 0.5)) + '" cy="' + f1(y + (mb() - 0.3) * 24) + '" rx="' + f1(rx * (0.4 + mb() * 0.3)) + '" ry="' + f1(6 + mb() * 8) + '" opacity="' + (0.25 + mb() * 0.3).toFixed(2) + '"/>';
  }
  mist2L.push(seamless(D, '<g filter="url(#softX)" fill="' + mistC + '" opacity="' + (fog ? 0.9 : 0.75) + '">' + banksLow + "</g>", MX0, MP, MO, 500, 500));
  let skyMask = "M -400,-400 L " + (W2 + 400) + ",-400";
  for (let x = W2 + 400; x >= -400; x -= 8) skyMask += " L " + x + "," + f1(Math.min(H, skyline(x)) + 3);
  skyMask += " Z";
  const drift = { sakura: ["#f6cdd5", "#f1b3c0", "#fbe4e8"], autumn: ["#d6a04a", "#c97b3c", "#e2b65a"], spring: ["#e0583a", "#ef7a3c", "#f2a14a"], postmonsoon: ["#f7f1e4", "#f3c96a", "#eef0e2"] }[season2];
  return {
    skyMask,
    dark: night,
    tone: night ? "light" : "dark",
    bg: skyC[3],
    paper: { alpha: 0, vignette: "rgba(0,0,0,0)" },
    defs: D.list.join(""),
    layers: {
      base: { bbox: [0, 0, W2, H], svg: base.join("") },
      sun: { bbox: [sunAt[0] - R * 1.4, sunAt[1] - R * 1.4, R * 2.8, R * 2.8], svg: sunL.join(""), key: night ? "m" + moon.bucket + (south ? "s" : "") : "" },
      clouds: { bbox: [CX0, -80, CP, 520], svg: cloudsL.join(""), res: 0.5, loop: Math.round(CP / 4) },
      mist: { bbox: [MX0, 480, MP, 220], svg: mistL.join(""), res: 0.5, loop: Math.round(MP / 7) },
      mist2: { bbox: [MX0, 610, MP, 270], svg: mist2L.join(""), res: 0.5, loop: Math.round(MP / 5), dir: -1 }
    },
    sun: { at: sunAt, path, glow },
    anchors: { water: null, line: null, lantern: null, tips: [], leaves: drift && !night ? [-60, 560, 260, 300] : null, birds: [0.42 * W2, 260], lights: [], stars: stars.slice(0, 30), fireflies: [0.2 * W2, 720, 0.6 * W2, 140] },
    palette: { rain: night ? "#a9b6c9" : "#6a7898", snow: "#ffffff", petals: drift || [], ripple: "#ffffff", bird: T(P.pine[2]), lantern: "#ffd28a", flash: "#ffffff", petalKind: drift && !night ? season2 === "autumn" ? "leaf" : "petal" : "none" },
    light: { golden: { max: 0.3 }, cool: { max: 0.22 } },
    // snow blowing off the two great summits
    magic: { spindrift: [summit(lines[2], 1), summit(lines[3], 0.8)] }
  };
}

// ../out/kit/app/src/themes/mountains/theme.js
var theme_default = {
  id: "mountains",
  name: "Misty peaks",
  line: "Snowy peaks above a valley of mist and pines",
  kind: "painted",
  sounds: { wild: true, voices: ["bell", "hawk"] },
  // wind in the pines, birds, a hawk calling, a bell from a temple down the valley
  paint,
  thumb: new URL("./thumb.jpg", new URL("src/themes/mountains/theme.js", document.baseURI)).href,
  preview: { query: "time=day&wx=clear&u=0.42" }
};

// ../out/kit/app/src/themes/ink/paint.js
var FULL2 = { lit: 1, waxing: true };
function paint2({ time, wx, SW = 1440, season: season2 = "plum", moon = FULL2, south = false }) {
  const W2 = SW, H = 900, dx = W2 - 1440, cx = dx / 2;
  const { sky, fog, storm, haze, dust } = skyOf(wx);
  const night = time === "night";
  const D = defsBuilder();
  const base = [], sunL = [], cloudsL = [], mistL = [], boatL = [], rodL = [], reedsL = [], branchL = [];
  const PAPER = "#efece4", INK = "#1f1e23";
  const dim = night ? 0.28 : 0;
  const RED = mix("#e2312c", "#3a2a30", dim), CRIMSON = mix("#c92431", "#2e2228", dim), PINK = mix("#f2879a", "#4a3a44", dim);
  const FX0 = -300, FW = W2 + 600;
  D.add(`
    <filter id="ink" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="2" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.025 0.42" numOctaves="2" seed="6" result="dry"/>
      <feColorMatrix in="dry" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.2 0 0 0 -0.32" result="dryA"/>
      <feComposite in="d" in2="dryA" operator="in" result="dd"/>
      <feGaussianBlur in="d" stdDeviation="0.7" result="soft"/>
      <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0.86 0" result="sa"/>
      <feMerge><feMergeNode in="sa"/><feMergeNode in="dd"/></feMerge>
    </filter>
    <filter id="bleed" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="8" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="16" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="6"/>
    </filter>
    <filter id="wash" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="4" seed="14" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.4 5" result="b"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="3" result="gr"/>
      <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.4 0 0 0 0.15" result="ga"/>
      <feComposite in="b" in2="ga" operator="in"/>
    </filter>
    <filter id="color" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="5" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.5" result="s"/>
      <feGaussianBlur in="d" stdDeviation="3" result="b"/>
      <feComposite in="s" in2="b" operator="out" result="e"/>
      <feColorMatrix in="e" type="matrix" values="0.62 0 0 0 0 0 0.62 0 0 0 0 0 0.62 0 0 0 0 0 0.9 0" result="ed"/>
      <feMerge><feMergeNode in="s"/><feMergeNode in="ed"/></feMerge>
    </filter>
    <filter id="mist" filterUnits="userSpaceOnUse" x="${FX0 - 100}" y="-300" width="${FW + 200}" height="1500">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.014" numOctaves="3" seed="5" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="70" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="18"/>
    </filter>
    <filter id="mistX" filterUnits="userSpaceOnUse" x="-900" y="-300" width="${W2 + 2400}" height="1500">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.014" numOctaves="3" seed="5" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="70" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="18"/>
    </filter>
    <filter id="washX" filterUnits="userSpaceOnUse" x="-900" y="-200" width="${W2 + 2400}" height="1300">
      <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="4" seed="14" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.4 5" result="b"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="3" result="gr"/>
      <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.4 0 0 0 0.15" result="ga"/>
      <feComposite in="b" in2="ga" operator="in"/>
    </filter>
    <filter id="soft" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300"><feGaussianBlur stdDeviation="1.6"/></filter>
    <filter id="ripple" filterUnits="userSpaceOnUse" x="${FX0}" y="0" width="${FW}" height="1000">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.16" numOctaves="2" seed="13" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="14" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1 2"/>
    </filter>
    <filter id="mottle" filterUnits="userSpaceOnUse" x="0" y="0" width="${W2}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.0024" numOctaves="4" seed="12"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.42 0 0 0 0 0.41 0 0 0 0 0.39 -1.6 0 0 0 1.0"/>
    </filter>`);
  base.push('<rect width="' + W2 + '" height="' + H + '" fill="' + PAPER + '"/>');
  base.push('<rect width="' + W2 + '" height="' + H + '" filter="url(#mottle)" opacity="' + (night ? 0.5 : 0.32) + '"/>');
  const tint = { dawn: [["#f2c9c3", 0.55], ["#f6dccd", 0.35]], day: [["#e6e9ea", 0], ["#ffffff", 0]], dusk: [["#e8b48d", 0.55], ["#f0c7a2", 0.45]], night: [["#191c29", 0.94], ["#373c4e", 0.82]] }[time];
  base.push('<rect width="' + W2 + '" height="' + H + '" fill="' + D.lin([[0, tint[0][0], tint[0][1]], [0.55, tint[1][0], tint[1][1]], [0.8, tint[1][0], night ? 0.62 : tint[1][1] * 0.3], [1, tint[1][0], night ? 0.5 : 0]], 0, 0, 0, H) + '"/>');
  const skyWash = storm ? 0.52 : fog ? 0.26 : dust ? 0.46 : haze ? 0.2 : { clear: 0, cloudy: 0.22, rain: 0.42, snow: 0.3 }[sky];
  const washC = dust ? ["#8a6a40", "#a0804e"] : haze ? ["#a89c88", "#b4aa98"] : [fog ? "#9a9ca1" : "#6f7178", "#8b8d93"];
  if (skyWash && !night) base.push('<rect width="' + W2 + '" height="' + H + '" fill="' + D.lin(dust ? [[0, washC[0], skyWash * 0.6], [0.6, washC[1], skyWash], [1, washC[1], skyWash * 0.8]] : [[0, washC[0], skyWash], [0.6, washC[1], skyWash * 0.6], [1, washC[1], skyWash * 0.25]], 0, 0, 0, H) + '"/>');
  if (skyWash && night) base.push('<rect width="' + W2 + '" height="' + H + '" fill="#12131a" opacity="' + (skyWash * 0.5).toFixed(2) + '"/>');
  const farN = noise1(41);
  const farY = (x) => 620 - Math.min(1, Math.max(0, (x - 380) / 300)) ** 1.6 * (150 + 110 * fbm(farN, x * 6e-3) + 40 * gauss(x, 1100 + dx, 220));
  let far = "M 380," + H;
  for (let x = 380; x <= W2 + 60; x += 6) far += " L " + x + "," + f1(farY(x));
  far += " L " + (W2 + 60) + "," + H + " Z";
  const CX0 = -300, CP = W2 + 600, CO = 420, cspan = CP + CO;
  let clouds = "";
  if (wx !== "clear") {
    let c = "";
    const cr = rng(51);
    const N = Math.round((sky === "cloudy" ? 9 : sky === "rain" ? 11 : 7) * cspan / 1440);
    for (let i = 0; i < N; i++) {
      const y = 60 + i * 0.618 % 1 * 360 + cr() * 30;
      c += '<ellipse cx="' + f1(CX0 + cr() * cspan) + '" cy="' + f1(y) + '" rx="' + f1(260 + cr() * 360) + '" ry="' + f1(18 + cr() * 26) + '" opacity="' + ((storm ? 0.4 : 0.25) + cr() * 0.35).toFixed(2) + '"/>';
    }
    clouds += '<g filter="url(#mistX)" fill="' + (night ? "#4a4d58" : storm ? "#4a4c53" : "#5d5f66") + '">' + c + "</g>";
    let d = "";
    for (let i = 0; i < Math.round(5 * cspan / 1440); i++) {
      const y = 90 + i % 5 * 70 + cr() * 30, x = CX0 + cr() * cspan;
      d += '<path d="M' + f1(x) + "," + f1(y) + " q" + f1(140 + cr() * 120) + "," + f1(-8 + cr() * 10) + " " + f1(320 + cr() * 260) + "," + f1(-4 + cr() * 8) + '" stroke-width="' + f1(10 + cr() * 14) + '" opacity="' + (0.12 + cr() * 0.14).toFixed(2) + '"/>';
    }
    clouds += '<g fill="none" stroke="' + (night ? "#8d91a0" : "#4c4e55") + '" stroke-linecap="round" filter="url(#washX)">' + d + "</g>";
  } else {
    let d = "";
    const cr = rng(53);
    for (let i = 0; i < Math.round(4 * cspan / 1440); i++) {
      const y = 70 + i * 0.618 % 1 * 230 + cr() * 30, x = CX0 + cr() * cspan;
      d += '<path d="M' + f1(x) + "," + f1(y) + " q" + f1(180 + cr() * 140) + "," + f1(-10 + cr() * 8) + " " + f1(380 + cr() * 280) + "," + f1(-4 + cr() * 8) + '" stroke-width="' + f1(8 + cr() * 10) + '" opacity="' + (0.07 + cr() * 0.08).toFixed(2) + '"/>';
    }
    clouds += '<g filter="url(#washX)" fill="none" stroke="' + (night ? "#8b8e9c" : "#55575e") + '" stroke-linecap="round" opacity="' + (night ? 1.6 : 1) + '">' + d + "</g>";
  }
  cloudsL.push(seamless(D, clouds, CX0, CP, CO, -200, 900));
  const farInk = night ? "#575a66" : sky === "snow" ? "#a0a2a8" : "#8c8e94";
  base.push('<g filter="url(#wash)"><path d="' + far + '" fill="' + D.lin([[0, farInk, 0.72], [0.4, farInk, 0.3], [0.78, farInk, 0]], 0, 330, 0, 640) + '"/></g>');
  const peaks = [[930, 600], [1004, 452], [1048, 470], [1104, 344], [1150, 400], [1196, 286], [1240, 360], [1286, 330], [1338, 420], [1400, 470], [1500, 560]].map(([x, y]) => [x + dx, y]);
  const pN = noise1(77), ridgePts = [];
  for (let i = 0; i < peaks.length - 1; i++) {
    const [x0, y0] = peaks[i], [x1, y1] = peaks[i + 1];
    for (let k = 0; k < 10; k++) {
      const u = k / 10, x = x0 + (x1 - x0) * u;
      ridgePts.push([x, y0 + (y1 - y0) * u + 9 * (fbm(pN, (x - dx) * 0.05) - 0.5)]);
    }
  }
  ridgePts.push(peaks[peaks.length - 1]);
  const peakD = "M " + (900 + dx) + "," + (H - 120) + " L " + ridgePts.map((p2) => f1(p2[0]) + "," + f1(p2[1])).join(" L ") + " L " + (1520 + dx) + "," + (H - 120) + " Z";
  const peakInk = night ? "#2c2e38" : sky === "snow" ? "#6c6e75" : "#4a4b51";
  base.push('<g filter="url(#wash)"><path d="' + peakD + '" fill="' + D.lin([[0, peakInk, 0.9], [0.3, peakInk, 0.55], [0.62, peakInk, 0.12], [0.85, peakInk, 0]], 0, 286, 0, 680) + '"/></g>');
  if (sky === "snow") base.push('<g filter="url(#wash)"><path d="' + peakD + '" fill="' + D.lin([[0, "#fbfaf6", 0.92], [0.18, "#fbfaf6", 0.5], [0.3, "#fbfaf6", 0]], 0, 286, 0, 680) + '"/></g>');
  let cont = "";
  const cr2 = rng(29);
  cont += '<path d="' + polyTaper(ridgePts.filter((p2) => p2[1] < 600), (u, p2) => 1.1 + 3.6 * Math.max(0, Math.min(1, (520 - p2[1]) / 230)), 0.5, 5) + '"/>';
  peaks.forEach(([x, y], i) => {
    if (y > 440 || i === 0 || i === peaks.length - 1) return;
    const idx = i * 10;
    [-1, 1].forEach((dir) => {
      const seg = [];
      for (let k = 2; k <= 8; k++) {
        const p2 = ridgePts[idx + dir * k];
        if (p2) seg.push([p2[0] - dir * (10 + k * 1.5), p2[1] + 22 + k * 3]);
      }
      if (seg.length > 3 && cr2() < 0.85) cont += '<path d="' + polyTaper(seg, (u) => 2.2 * (1 - u) + 0.3, 0.4, idx + dir) + '" opacity="' + (0.6 + cr2() * 0.3).toFixed(2) + '"/>';
    });
    const len = 60 + cr2() * 60, ddx = -(20 + cr2() * 30);
    cont += '<path d="' + taper([[[x - 4, y + 18], [x - 4 + ddx * 0.4, y + 18 + len * 0.4], [x - 4 + ddx * 0.8, y + 18 + len * 0.7], [x - 4 + ddx, y + 18 + len]]], 1.8, 0.3) + '" opacity=".55"/>';
  });
  const inkN = night ? "#14151b" : INK;
  base.push('<g fill="' + inkN + '" filter="url(#ink)" opacity=".85">' + cont + "</g>");
  const pine = (x, y, s) => {
    let d = '<path d="' + taper([[[x, y], [x - 4 * s, y - 20 * s], [x + 6 * s, y - 36 * s], [x + 2 * s, y - 58 * s]]], 3.4 * s, 1 * s) + '"/>';
    const pr = rng(Math.round(x - dx));
    [[-16, -26, 22], [12, -38, 18], [-10, -48, 16], [6, -58, 12], [18, -20, 14]].forEach(([px, py, w]) => {
      for (let k = 0; k < 9; k++) {
        const u = pr() * 2 - 1;
        d += '<ellipse cx="' + f1(x + (px + u * w * 0.6) * s) + '" cy="' + f1(y + (py - pr() * 4 * (1 - u * u)) * s) + '" rx="' + f1((2.6 + pr() * 3.4) * s) + '" ry="' + f1((1.4 + pr() * 1.2) * s) + '"/>';
      }
      d += '<path d="M' + f1(x) + "," + f1(y + py * s * 0.8) + " L" + f1(x + px * s) + "," + f1(y + py * s) + '" stroke="' + inkN + '" stroke-width="' + f1(1.2 * s) + '"/>';
    });
    return d;
  };
  base.push('<g fill="' + inkN + '" filter="url(#ink)">' + pine(1196 + dx, 292, 1.15) + pine(1290 + dx, 336, 0.7) + "</g>");
  if (time === "dawn") base.push('<rect x="0" y="380" width="' + W2 + '" height="300" fill="' + D.lin([[0, "#efb3a8", 0], [0.6, "#efb3a8", wx === "clear" ? 0.4 : 0.26], [1, "#efb3a8", 0]], 0, 380, 0, 680) + '"/>');
  const mistC = night ? "#3a3d48" : mix(PAPER, "#8b8d93", skyWash * 0.6);
  const band = (y, op, rx = 420, seedShift = 0) => {
    const mr = rng(Math.round(y) + seedShift);
    let s = "";
    const n = Math.ceil((W2 - 200) / 230) + 1;
    for (let i = 0; i < n; i++) s += '<ellipse cx="' + f1(300 + i * 230 + mr() * 120) + '" cy="' + f1(y + (mr() - 0.5) * 24) + '" rx="' + f1(rx * (0.6 + mr() * 0.6)) + '" ry="' + f1(22 + mr() * 22) + '"/>';
    return '<g filter="url(#mist)" fill="' + mistC + '" opacity="' + op + '">' + s + "</g>";
  };
  const mk = (fog ? 2 : { clear: 1, cloudy: 1.15, rain: 1.4, snow: 1.25 }[sky]) * (time === "dawn" ? 1.3 : 1);
  base.push(band(612, Math.min(0.95, 0.75 * mk)), band(560, Math.min(0.9, 0.4 * mk), 360));
  if (fog) base.push('<rect width="' + W2 + '" height="' + H + '" fill="' + D.lin([[0, mistC, 0.1], [0.45, mistC, 0.45], [0.75, mistC, 0.3], [1, mistC, 0.12]], 0, 0, 0, H) + '"/>', band(700, 0.5, 520, 3));
  const MX0 = -300, MP = W2 + 600, MO = 400;
  const drifting = (y, op, rx, seed) => {
    const mr = rng(seed);
    let s = "";
    const n = Math.ceil((MP + MO) / 230);
    for (let i = 0; i < n; i++) s += '<ellipse cx="' + f1(MX0 + i * 230 + mr() * 120) + '" cy="' + f1(y + (mr() - 0.5) * 24) + '" rx="' + f1(rx * (0.6 + mr() * 0.6)) + '" ry="' + f1(22 + mr() * 22) + '"/>';
    return '<g filter="url(#mistX)" fill="' + mistC + '" opacity="' + op + '">' + s + "</g>";
  };
  mistL.push(seamless(D, drifting(590, Math.min(0.7, (fog ? 0.6 : 0.32) * mk), 380, 9) + drifting(660, fog ? 0.45 : 0.18, 460, 11), MX0, MP, MO, 300, 600));
  const lakeInk = night ? "#202129" : "#3d3c42", inkF = night ? "#121218" : INK;
  let fs = "";
  const fsr = rng(83);
  [[340, 120], [560, 90], [800, 150]].forEach(([c0, wdt]) => {
    const c = c0 + cx;
    for (let i = 0; i < 16; i++) {
      const x = c + (fsr() - 0.5) * wdt, edge = 1 - Math.abs(x - c) / (wdt / 2 + 1), h = 6 + fsr() * 22 * edge, y = 612 + fsr() * 4;
      fs += '<path d="M' + f1(x) + "," + f1(y - h) + " L" + f1(x + 3 + h * 0.18) + "," + f1(y) + " L" + f1(x - 3 - h * 0.18) + "," + f1(y) + ' Z"/>';
    }
    fs += '<ellipse cx="' + c + '" cy="613" rx="' + f1(wdt * 0.7) + '" ry="5"/>';
  });
  const shoreTint = { sakura: "#d79aa6", summer: "#5d7a57", autumn: "#a85a3c", spring: "#d0703c", hot: "#b0904e", monsoon: "#4f7a4a", postmonsoon: "#6d8a5a" }[season2];
  base.push('<g fill="' + (shoreTint ? mix(night ? "#2c2f3c" : "#7a7b81", shoreTint, night ? 0.2 : 0.5) : night ? "#2c2f3c" : "#7a7b81") + '" opacity=".38" filter="url(#wash)">' + fs + "</g>");
  let wtr = "";
  const wr = rng(66);
  [[420, 662, 160], [900, 676, 120], [330, 760, 260], [760, 790, 300], [520, 846, 380], [980, 838, 160]].forEach(([x0, y, w], i) => {
    const x = x0 + cx, h = 2 + i * 0.6;
    wtr += '<path d="' + taper([[[x, y], [x + w * 0.33, y - h * (0.5 + wr())], [x + w * 0.66, y + h * 0.6], [x + w, y + (wr() - 0.5) * 4]]], h * 1.8, h * 0.25, 0.9) + '" opacity="' + (0.12 + wr() * 0.16).toFixed(2) + '"/>';
  });
  base.push('<g fill="' + lakeInk + '" filter="url(#ink)">' + wtr + "</g>");
  base.push('<g fill="' + (night ? "#2a2c38" : "#5d5e64") + '" opacity=".7" filter="url(#ink)" transform="translate(' + f1(dx * 0.8) + ' 0)"><path d="M932,642 q22,6 46,-2 l-4,4 q-20,6 -38,0 z M952,640 l2,-9 l5,0 l1,9 z M948,631 l8,-6 l8,6 z"/></g>');
  const BX = 690 + cx, BY = 716;
  const hullPts = [];
  for (let i = 0; i <= 30; i++) hullPts.push(bez([[BX - 86, BY - 8], [BX - 30, BY + 9], [BX + 40, BY + 9], [BX + 92, BY - 12]], i / 30));
  const hull = polyTaper(hullPts, (u) => 1.5 + 10 * Math.sin(Math.PI * u) ** 0.8, 0.25, 7);
  const canopy = "M" + (BX - 52) + "," + (BY - 2) + " C" + (BX - 50) + "," + (BY - 30) + " " + (BX - 4) + "," + (BY - 34) + " " + (BX + 4) + "," + (BY - 2) + " Z";
  const body2 = taper([[[BX + 44, BY - 2], [BX + 42, BY - 12], [BX + 40, BY - 22], [BX + 38, BY - 30]]], 12, 8, 0.2);
  const hat = "M" + (BX + 21) + "," + (BY - 30) + " L" + (BX + 39) + "," + (BY - 44) + " L" + (BX + 58) + "," + (BY - 30) + " Q" + (BX + 39) + "," + (BY - 26) + " " + (BX + 21) + "," + (BY - 30) + " Z";
  const rod = taper([[[BX + 46, BY - 20], [BX + 90, BY - 52], [BX + 140, BY - 90], [BX + 186, BY - 118]]], 2.4, 0.5, 0.2);
  const boatG = '<path d="' + canopy + '" fill="' + (night ? "#3a3b46" : "#77777d") + '" opacity=".85"/><g fill="' + inkF + '"><path d="' + hull + '"/><path d="' + body2 + '"/><path d="' + hat + '"/><path d="' + taper([[[BX - 52, BY - 2], [BX - 50, BY - 30], [BX - 4, BY - 34], [BX + 4, BY - 2]]], 2.6, 1.6, 0.4) + '"/></g>';
  boatL.push('<g opacity=".22" filter="url(#ripple)" transform="translate(0 ' + (2 * BY + 12) + ') scale(1 -1)"><g filter="url(#ink)">' + boatG + "</g></g>");
  boatL.push('<g filter="url(#ink)">' + boatG + "</g>");
  rodL.push('<g filter="url(#ink)" fill="' + inkF + '"><path d="' + rod + '"/><path d="' + taper([[[BX + 40, BY - 24], [BX + 43, BY - 22], [BX + 46, BY - 21], [BX + 50, BY - 20]]], 5, 4, 0.1) + '"/></g>');
  if (night) boatL.push('<circle cx="' + (BX - 54) + '" cy="' + (BY - 12) + '" r="4" fill="#ffb070"/>');
  if (sky === "snow") boatL.push('<g fill="#fbfaf6" filter="url(#soft)"><path d="' + taper([[[BX - 50, BY - 22], [BX - 40, BY - 34], [BX - 10, BY - 36], [BX + 2, BY - 22]]], 5, 3, 0.5) + '"/><path d="' + taper([[[BX + 24, BY - 33], [BX + 34, BY - 40], [BX + 46, BY - 40], [BX + 55, BY - 33]]], 3, 2, 0.4) + '"/></g>');
  const rocks = ["M -20,905 L -20,800 L 40,770 L 96,782 L 150,748 L 214,770 L 262,812 L 300,850 L 330,905 Z", "M 170,905 L 210,846 L 268,836 L 330,860 L 372,905 Z"];
  base.push('<g filter="url(#wash)">' + rocks.map((d, i) => '<path d="' + d + '" fill="' + D.lin([[0, night ? "#24252e" : "#55565c", 0.95], [0.6, night ? "#2c2d36" : "#7c7d82", 0.55], [1, night ? "#2c2d36" : "#8a8b90", 0.2]], 0, i ? 836 : 748, 0, 905) + '"/>').join("") + "</g>");
  let rk = "";
  [[[-20, 800], [40, 770], [96, 782], [150, 748], [214, 770], [262, 812], [300, 850]], [[210, 846], [268, 836], [330, 860], [372, 905]], [[150, 748], [140, 800], [118, 850]], [[96, 782], [110, 830]], [[262, 812], [240, 860]]].forEach((pts, i) => {
    const dense = [];
    for (let k = 0; k < pts.length - 1; k++) for (let m = 0; m < 6; m++) {
      const u = m / 6;
      dense.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u]);
    }
    dense.push(pts[pts.length - 1]);
    rk += '<path d="' + polyTaper(dense, (u) => i < 2 ? 4.2 - 2 * u : 2.4 * (1 - u) + 0.4, 0.6, 30 + i) + '"/>';
  });
  let dots = "";
  const dr2 = rng(97);
  for (let i = 0; i < 26; i++) {
    const x = 10 + dr2() * 300, y = 760 + dr2() * 60;
    dots += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(2 + dr2() * 2.6) + '" ry="' + f1(1.4 + dr2() * 1.6) + '"/>';
  }
  base.push('<g fill="' + inkF + '" filter="url(#ink)">' + rk + dots + "</g>");
  if (sky === "snow") base.push('<g fill="#fbfaf6" filter="url(#wash)"><path d="M -20,806 L 40,776 L 96,788 L 150,754 L 214,776 L 262,818 L 250,826 L 210,792 L 150,772 L 96,800 L 40,792 L -20,822 Z"/></g>');
  let reeds = "";
  const rr2 = rng(24);
  for (let i = 0; i < 15; i++) {
    const x0 = 30 + rr2() * 250, y0 = 790 + rr2() * 30, len = 120 + rr2() * 170, lean = 40 + rr2() * 120, x1 = x0 + lean, y1 = y0 - len;
    reeds += '<path d="' + taper([[[x0, y0], [x0 + lean * 0.1, y0 - len * 0.45], [x0 + lean * 0.5, y0 - len * 0.85], [x1, y1 + (rr2() < 0.4 ? len * 0.25 : 0)]]], 3.6 + rr2() * 2, 0.3, 0.35) + '" opacity="' + (0.7 + rr2() * 0.3).toFixed(2) + '"/>';
  }
  reedsL.push('<g fill="' + inkF + '" filter="url(#ink)">' + reeds + "</g>");
  const inkB = night ? "#101016" : INK;
  const limbs = [
    [[[-60, 104], [60, 120], [170, 150], [290, 156]], [[290, 156], [400, 162], [520, 196], [650, 214]]],
    [[[150, 146], [190, 200], [228, 252], [292, 286]]],
    [[[262, 158], [300, 120], [350, 92], [430, 78]]],
    [[[392, 166], [430, 210], [470, 250], [520, 270]]],
    [[[500, 194], [560, 180], [620, 160], [700, 150]]],
    [[[560, 204], [600, 240], [640, 268], [690, 312]]],
    [[[80, 126], [110, 170], [120, 220], [150, 262]]]
  ];
  const widths = [[46, 4], [10, 1.2], [9, 1.2], [8, 1], [7, 1], [6, 0.9], [8, 1]];
  const limbD = limbs.map((s, i) => taper(s, widths[i][0], widths[i][1], i ? 0.35 : 0.55));
  const tw = rng(9), twigs = [], tips = [];
  limbs.forEach((segs, i) => segs.forEach((sg) => {
    for (let k = 1; k < 5; k++) {
      const t = 0.15 + k * 0.2 + tw() * 0.08, p2 = bez(sg, t), a = (tw() < 0.5 ? -1 : 1) * (0.5 + tw() * 0.9) + (i === 0 ? 0.3 : 0), l = 18 + tw() * 34, q = [p2[0] + Math.cos(a) * l, p2[1] + Math.sin(a) * l];
      twigs.push(taper([[p2, [p2[0] + (q[0] - p2[0]) * 0.35, p2[1] + (q[1] - p2[1]) * 0.35], [p2[0] + (q[0] - p2[0]) * 0.7, p2[1] + (q[1] - p2[1]) * 0.7], q]], 2.4, 0.5, 0.2));
      tips.push(q, p2);
    }
  }));
  limbs.forEach((segs) => tips.push(segs[segs.length - 1][3]));
  const fr = rng(31);
  let flw = "", hearts = "", buds = "", wet = "";
  const flower = (x, y, r, col) => {
    const a0 = fr() * 72, side = fr() < 0.22;
    let s = "";
    for (let p2 = 0; p2 < (side ? 3 : 5); p2++) {
      if (!side && fr() < 0.12) continue;
      const a = side ? (-150 + p2 * 60 + fr() * 14) * Math.PI / 180 : (a0 + p2 * 72 + (fr() - 0.5) * 16) * Math.PI / 180, d = r * (0.46 + fr() * 0.12);
      s += '<ellipse cx="' + f1(x + Math.cos(a) * d) + '" cy="' + f1(y + Math.sin(a) * d * (side ? 0.6 : 1)) + '" rx="' + f1(r * (0.42 + fr() * 0.14)) + '" ry="' + f1(r * (0.38 + fr() * 0.14)) + '"/>';
    }
    flw += '<g fill="' + col + '" opacity="' + (0.7 + fr() * 0.26).toFixed(2) + '">' + s + "</g>";
    if (!side) hearts += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r * 0.13) + '"/>';
  };
  const dimC = (c) => mix(c, "#3a2a30", dim);
  const SAKURA = ["#f6cdd5", "#f1b3c0", "#fbe4e8", "#eaa0b2", "#f8d9de"].map(dimC);
  const GREEN = ["#6f8f5a", "#58784a", "#89a56b", "#4a6640", "#7b9a55"].map((c) => mix(c, "#2a2f33", dim * 1.6));
  const MAPLE = ["#c8432b", "#d55a2a", "#b8322a", "#e08a2e", "#a8302a", "#d9772f"].map(dimC);
  const pal = season2 === "sakura" ? SAKURA : [RED, RED, CRIMSON, PINK, PINK, mix(RED, PINK, 0.5), mix(PINK, PAPER, 0.3)];
  const pick = (list) => list[Math.floor(fr() * list.length)];
  const leaf = (x, y, len, w, a, col) => {
    const ca = Math.cos(a), sa = Math.sin(a), mx = x + ca * len * 0.45, my = y + sa * len * 0.45;
    return '<path d="M' + f1(x) + "," + f1(y) + " Q" + f1(mx - sa * w) + "," + f1(my + ca * w) + " " + f1(x + ca * len) + "," + f1(y + sa * len) + " Q" + f1(mx + sa * w) + "," + f1(my - ca * w) + " " + f1(x) + "," + f1(y) + ' Z" fill="' + col + '" opacity="' + (0.75 + fr() * 0.25).toFixed(2) + '"/>';
  };
  const bloom = [];
  const chance = { winter: 0.45, plum: 0.78, sakura: 0.92, summer: 0.85, autumn: 0.8, cool: 0.5, spring: 0.86, hot: 0.85, monsoon: 0.9, postmonsoon: 0.85 }[season2] * (sky === "snow" ? 0.55 : 1);
  const PALASH = ["#e5532a", "#ef6a2c", "#f28a35", "#d8442a"].map(dimC), GULMOHAR = ["#d8302a", "#e5452e", "#c92a26", "#ef6236"].map(dimC);
  let drops = "";
  const beak = (x, y, len, a, col) => {
    const c = Math.cos(a), sn = Math.sin(a), w = len * 0.24, mx = x + c * len * 0.5 - sn * len * 0.42, my = y + sn * len * 0.5 + c * len * 0.42;
    return '<path d="M' + f1(x - sn * w) + "," + f1(y + c * w) + " Q" + f1(mx - sn * w * 0.5) + "," + f1(my + c * w * 0.5) + " " + f1(x + c * len) + "," + f1(y + sn * len) + " Q" + f1(mx + sn * w * 0.4) + "," + f1(my - c * w * 0.4) + " " + f1(x + sn * w) + "," + f1(y - c * w) + ' Z" fill="' + col + '" opacity="' + (0.82 + fr() * 0.16).toFixed(2) + '"/>';
  };
  const fern = (x, y, len, a, col) => {
    const c = Math.cos(a), sn = Math.sin(a);
    let d = "M" + f1(x) + "," + f1(y) + " L" + f1(x + c * len) + "," + f1(y + sn * len);
    for (let u = 0.15; u < 1; u += 0.12) for (const side of [-1, 1]) {
      const px = x + c * len * u, py = y + sn * len * u, l = len * 0.16 * (1 - u * 0.5);
      d += " M" + f1(px) + "," + f1(py) + " l" + f1((c * 0.5 - sn * side) * l) + "," + f1((sn * 0.5 + c * side) * l);
    }
    return '<path d="' + d + '" stroke="' + col + '" stroke-width="1.3" fill="none" opacity=".8"/>';
  };
  tips.forEach(([x, y]) => {
    if (fr() > chance) return;
    const j = () => (fr() - 0.5) * 22;
    if (season2 === "winter" || season2 === "cool") {
      const bc = season2 === "winter" ? CRIMSON : dimC("#8a6a3a");
      buds += '<circle cx="' + f1(x + j() * 0.5) + '" cy="' + f1(y + j() * 0.5) + '" r="' + f1(1.6 + fr() * 1.5) + '" fill="' + (fr() < 0.6 ? bc : mix(bc, inkB, 0.45)) + '"/>';
      return;
    }
    bloom.push([x, y]);
    if (season2 === "spring") {
      const n2 = 3 + Math.floor(fr() * 4), a0 = 1.2 + (fr() - 0.5) * 0.8;
      if (fr() < 0.4) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(10 + fr() * 10) + '" fill="' + PALASH[2] + '"/>';
      for (let k = 0; k < n2; k++) flw += beak(x + j() * 0.4, y + j() * 0.3, 12 + fr() * 9, a0 + (k - n2 / 2) * 0.45, pick(PALASH));
      buds += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(2.4 + fr() * 1.4) + '" fill="' + mix(inkB, "#5a2a1a", 0.4) + '"/>';
      return;
    }
    if (season2 === "hot") {
      if (fr() < 0.55) flw += fern(x, y, 26 + fr() * 22, 0.3 + fr() * 2.4, pick(GREEN));
      const n2 = 1 + Math.floor(fr() * 3);
      if (fr() < 0.4) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(9 + fr() * 10) + '" fill="' + GULMOHAR[3] + '"/>';
      for (let k = 0; k < n2; k++) {
        const fx = x + j(), fy = y + (fr() - 0.5) * 18, rr = 6 + fr() * 8;
        flower(fx, fy, rr, pick(GULMOHAR));
        if (fr() < 0.5) flw += '<ellipse cx="' + f1(fx + rr * 0.3) + '" cy="' + f1(fy - rr * 0.35) + '" rx="' + f1(rr * 0.3) + '" ry="' + f1(rr * 0.22) + '" fill="#f6efe2" opacity=".85"/>';
      }
      return;
    }
    if (season2 === "monsoon") {
      const n2 = 2 + Math.floor(fr() * 3), a0 = 0.6 + fr() * 2;
      if (fr() < 0.45) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(11 + fr() * 12) + '" fill="' + GREEN[1] + '"/>';
      for (let k = 0; k < n2; k++) {
        const a = a0 + (k - n2 / 2) * 0.7 + (fr() - 0.5) * 0.4, len = 16 + fr() * 18;
        flw += leaf(x + j() * 0.4, y + j() * 0.4, len, 4 + fr() * 4, a, pick(GREEN));
        if (fr() < 0.55) {
          const dx2 = x + Math.cos(a) * len * 0.95, dy = y + Math.sin(a) * len * 0.95 + 3;
          drops += '<circle cx="' + f1(dx2) + '" cy="' + f1(dy) + '" r="' + f1(1.8 + fr() * 1.4) + '" fill="#fbfaf6" stroke="' + mix(inkB, PAPER, 0.4) + '" stroke-width=".6" opacity=".9"/>';
        }
      }
      return;
    }
    if (season2 === "postmonsoon") {
      const n2 = 1 + Math.floor(fr() * 3);
      if (fr() < 0.5) flw += leaf(x, y, 16 + fr() * 12, 4 + fr() * 3, 0.5 + fr() * 2.2, pick(GREEN));
      for (let k = 0; k < n2; k++) {
        const fx = x + j(), fy = y + (fr() - 0.5) * 16, rr = 5 + fr() * 4, a0 = fr() * 6.28;
        let st = "";
        for (let q = 0; q < 6; q++) {
          const a = a0 + q * 1.047;
          st += '<ellipse cx="' + f1(fx + Math.cos(a) * rr * 0.55) + '" cy="' + f1(fy + Math.sin(a) * rr * 0.55) + '" rx="' + f1(rr * 0.5) + '" ry="' + f1(rr * 0.2) + '" transform="rotate(' + f1(a * 57.3) + " " + f1(fx + Math.cos(a) * rr * 0.55) + " " + f1(fy + Math.sin(a) * rr * 0.55) + ')"/>';
        }
        flw += '<g fill="' + dimC("#fbf8f0") + '" stroke="' + mix(inkB, PAPER, 0.7) + '" stroke-width=".5" opacity=".95">' + st + '</g><circle cx="' + f1(fx) + '" cy="' + f1(fy) + '" r="' + f1(rr * 0.22) + '" fill="' + dimC("#ef8a2a") + '"/>';
      }
      return;
    }
    if (season2 === "summer") {
      const n2 = 2 + Math.floor(fr() * 3), a0 = 0.4 + fr() * 2.2;
      if (fr() < 0.35) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(10 + fr() * 10) + '" fill="' + GREEN[2] + '"/>';
      for (let k = 0; k < n2; k++) flw += leaf(x + j() * 0.4, y + j() * 0.4, 14 + fr() * 16, 3.5 + fr() * 3.5, a0 + (k - n2 / 2) * 0.7 + (fr() - 0.5) * 0.4, pick(GREEN));
      return;
    }
    if (season2 === "autumn") {
      const n2 = 1 + Math.floor(fr() * 3);
      if (fr() < 0.4) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(9 + fr() * 10) + '" fill="' + MAPLE[1] + '"/>';
      for (let k = 0; k < n2; k++) flw += '<path d="' + MAPLE_D + '" transform="translate(' + f1(x + j()) + " " + f1(y + j() * 0.8) + ") rotate(" + Math.round(fr() * 360) + ") scale(" + (0.9 + fr() * 0.7).toFixed(2) + ')" fill="' + pick(MAPLE) + '" opacity="' + (0.8 + fr() * 0.2).toFixed(2) + '"/>';
      return;
    }
    const n = (season2 === "sakura" ? 2 : 1) + Math.floor(fr() * 3);
    if (fr() < 0.45) wet += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(9 + fr() * 10) + '" fill="' + (season2 === "sakura" ? SAKURA[3] : PINK) + '"/>';
    for (let k = 0; k < n; k++) flower(x + j(), y + (fr() - 0.5) * 18, (season2 === "sakura" ? 6 : 5) + fr() * 9, pick(pal));
    if (fr() < 0.6) buds += '<circle cx="' + f1(x + (fr() - 0.5) * 26) + '" cy="' + f1(y + (fr() - 0.5) * 22) + '" r="' + f1(2.2 + fr() * 2) + '" fill="' + pal[Math.floor(fr() * 3)] + '"/>';
  });
  const BS = Math.min(0.78, W2 / 2100), BT = 100, bt = ([x, y]) => [x * BS, y * BS + BT];
  branchL.push('<g transform="translate(0 ' + BT + ") scale(" + BS + ')">');
  branchL.push('<g filter="url(#bleed)" opacity=".14">' + wet + "</g>");
  branchL.push('<g filter="url(#bleed)" opacity=".42"><path d="' + limbD[0] + '" fill="' + inkB + '"/></g>');
  branchL.push('<g fill="' + inkB + '" filter="url(#ink)">' + limbD.map((d) => '<path d="' + d + '"/>').join("") + twigs.map((d) => '<path d="' + d + '"/>').join("") + "</g>");
  branchL.push('<g filter="url(#color)">' + flw + buds + "</g>" + drops + '<g fill="' + (season2 === "sakura" ? dimC("#c8506a") : mix(CRIMSON, "#3a1018", 0.45)) + '" opacity="' + (season2 === "sakura" ? 0.5 : 0.6) + '">' + hearts + "</g>");
  if (sky === "snow") branchL.push('<g fill="#fbfaf6" filter="url(#soft)" opacity=".95">' + limbs.slice(0, 5).map((s, i) => '<path transform="translate(0 -' + (i ? 3 : 9) + ')" d="' + taper(s, widths[i][0] * 0.42, 0.6, 0.6) + '"/>').join("") + "</g>");
  branchL.push("</g>");
  const peakY = (x) => {
    if (x < ridgePts[0][0] || x > ridgePts[ridgePts.length - 1][0]) return H;
    for (let i = 1; i < ridgePts.length; i++) if (ridgePts[i][0] >= x) {
      const [x0, y0] = ridgePts[i - 1], [x1, y1] = ridgePts[i], u = (x - x0) / (x1 - x0 || 1);
      return y0 + (y1 - y0) * u;
    }
    return H;
  };
  const R = { dawn: 60, day: 54, dusk: 72, night: 52 }[time];
  const skyline = (x) => Math.min(farY(x), peakY(x));
  const rising = (x0, dir) => (u) => {
    const x = x0 + 20 * u;
    return [x, skyline(x) + dir * (70 - 140 * u)];
  };
  const path = { dawn: rising(1320 + dx, 1), day: quad([1240 + dx, 300], [1330 + dx, 90], [1420 + dx, 300]), dusk: rising(1360 + dx, -1), night: quad([1220 + dx, 300], [1320 + dx, 100], [1420 + dx, 300]) }[time];
  const at2 = path(0.5);
  let glow = null;
  if (night) {
    const veiled = wx !== "clear", k = 0.35 + 0.65 * moon.lit;
    if (sky !== "rain" && moon.lit > 0.03) {
      glow = { r: 200, stops: [[0, "#d9d6cc", (veiled ? 0.22 : 0.28) * k], [0.5, "#a9a8a6", (veiled ? 0.08 : 0.1) * k], [1, "#a9a8a6", 0]] };
      const vis = veiled ? fog ? 0.22 : 0.35 : 0.96;
      sunL.push('<g filter="url(#soft)"><circle cx="' + f1(at2[0]) + '" cy="' + f1(at2[1]) + '" r="' + R + '" fill="#f1ede1" opacity="' + (0.06 * vis).toFixed(3) + '"/><path d="' + moonPath(at2[0], at2[1], R, moon, south) + '" fill="#f1ede1" opacity="' + vis + '"/></g>');
    }
  } else {
    const sunA = fog ? 0.2 : dust ? 0.5 : haze ? 0.75 : { clear: 1, cloudy: 0.32, rain: 0, snow: 0.22 }[sky];
    if (sunA) {
      if (time !== "day") glow = { r: R * 4, stops: [[0, RED, 0.18 * sunA], [1, RED, 0]] };
      sunL.push('<g filter="url(#color)" opacity="' + sunA + '"><circle cx="' + f1(at2[0]) + '" cy="' + f1(at2[1]) + '" r="' + R + '" fill="' + (time === "dawn" ? mix(RED, "#f08a6a", 0.35) : RED) + '"/></g>');
    }
  }
  let skyMask = "M -400,-400 L " + (W2 + 400) + ",-400";
  for (let x = W2 + 400; x >= -400; x -= 8) skyMask += " L " + x + "," + f1(Math.min(x < 380 ? 620 : farY(Math.min(x, W2 + 60)), peakY(x)) + 6);
  skyMask += " Z";
  return {
    skyMask,
    dark: night,
    bg: night ? "#1f222c" : { dawn: "#ecdcd4", day: "#ebe8e0", dusk: "#e6d2bd" }[time],
    paper: { alpha: night ? 0.7 : 0.5, vignette: night ? "rgba(0,0,0,.38)" : "rgba(91,83,72,.2)" },
    defs: D.list.join(""),
    layers: {
      base: { bbox: [0, 0, W2, H], svg: base.join("") },
      sun: { bbox: [at2[0] - R * 1.6, at2[1] - R * 1.6, R * 3.2, R * 3.2], svg: sunL.join(""), key: night ? "m" + moon.bucket + (south ? "s" : "") : "" },
      clouds: { bbox: [CX0, -60, CP, 620], svg: cloudsL.join(""), res: 0.6, loop: Math.round(CP / 3.2) },
      mist: { bbox: [MX0, 470, MP, 300], svg: mistL.join(""), res: 0.5, loop: Math.round(MP / 6) },
      boat: { bbox: [BX - 110, BY - 60, 230, 150], svg: boatL.join(""), pivot: [BX, BY] },
      rod: { bbox: [BX + 20, BY - 140, 200, 140], svg: rodL.join("") },
      reeds: { bbox: [-40, 470, 500, 450], svg: reedsL.join(""), pivot: [150, 812] },
      branch: { bbox: [-110 * BS, 10 * BS + BT, 900 * BS, 400 * BS], svg: branchL.join(""), pivot: bt([-60, 104]) }
    },
    anchors: {
      water: [320 + cx * 0.5, 650, Math.min(W2 - 520, 1100 + cx), 872],
      line: null,
      lantern: night ? [BX - 54, BY - 12] : null,
      tips: bloom.map(bt),
      birds: [700 + cx, 300],
      lights: [],
      stars: [],
      fireflies: [0, 600, 620 + cx, 270]
    },
    sun: { at: at2, path, glow },
    // a drop of sumi where you click, rings under the pointer, cranes, moonlight on the lake; the fisherman's boat drifts
    // and his rod twitches when a fish bites (the canvas draws the line)
    magic: { drop: ["#1c1b20"], ripples: true, cranes: true, glitter: true, angler: { pivot: [BX, BY], hands: [BX + 46, BY - 21], tip: [BX + 186, BY - 118], water: [BX + 192, BY + 22], drift: 46, period: 170, bite: 41, col: lakeInk, float: RED } },
    puppets: ["boat", "rod"],
    light: { golden: { blend: "multiply", max: 0.55, bg: "linear-gradient(to top, rgb(255,186,128) 0%, rgba(255,206,160,.85) 50%, rgba(255,226,196,.55) 100%)" } },
    palette: { rain: night ? "#a9adbb" : "#4f5158", snow: "#fdfcf8", petals: { plum: [RED, PINK, CRIMSON, mix(PINK, PAPER, 0.3)], sakura: SAKURA, autumn: MAPLE, spring: PALASH, hot: GULMOHAR, postmonsoon: ["#fbf8f0", "#f6f1e4", "#ef8a2a"] }[season2] || [], ripple: lakeInk, bird: INK, lantern: "#ff9a5a", flash: "#f4f2ea", petalKind: { plum: "petal", sakura: "petal", autumn: "leaf", spring: "petal", hot: "petal", postmonsoon: "petal" }[season2] || "none" }
  };
}

// ../out/kit/app/src/themes/ink/theme.js
var theme_default2 = {
  id: "ink",
  name: "Ink lake",
  line: "A fisherman on a misty lake, a branch that follows the season",
  kind: "painted",
  sounds: { water: true, wild: true, voices: ["bell", "creak"] },
  // the lake, birds and the season, a temple bell across the water, the boat creaking
  clock: { font: "Clock Mincho", weight: 500, track: "0em", size: 0.92 },
  paint: paint2,
  thumb: new URL("./thumb.jpg", new URL("src/themes/ink/theme.js", document.baseURI)).href,
  preview: { query: "time=day&wx=clear&season=sakura&u=0.3" }
};

// ../out/kit/app/src/themes/wash/paint.js
var FULL3 = { lit: 1, waxing: true };
function paint3({ time, wx, SW = 1440, season: season2 = "autumn", moon = FULL3, south = false }) {
  const W2 = SW, H = 900, HZ = 640, dx = W2 - 1440, cx = dx / 2;
  const { sky, fog, storm, haze, dust } = skyOf(wx);
  const night = time === "night";
  const D = defsBuilder();
  const base = [], sunL = [], glintL = [], cloudsL = [], mistL = [], nearL = [], near2L = [], boatL = [], rodL = [], mist2L = [], branchL = [];
  const PAL = {
    dawn: { paper: "#f7efe7", top: "#e3d5df", low: "#f8dfcc", far: "#c4bfd3", mid: "#9aa1bd", near: "#6f7a9c", deep: "#465072", rock: "#7f809a", moss: "#98a684", water: "#ece0e0", sun: "#f09370", cloud: "#fbe6dc", under: "#d6bccb", warm: "#f3b08e", ink: "#3b384a", mist: "#f8eee9", light: "#ffd29a", robe: "#7f9a8a", roof: "#454356" },
    day: { paper: "#f6f1e5", top: "#e2eae4", low: "#f6f0e0", far: "#b4cbc1", mid: "#7ea79b", near: "#5a8a7f", deep: "#2e5a54", rock: "#6f8a80", moss: "#7aa266", water: "#eaeee5", sun: "#f2b679", cloud: "#fdfbf5", under: "#cfdcdc", warm: "#f6cf9f", ink: "#2e3937", mist: "#f6f3e9", light: "#ffe2a0", robe: "#6f9a7c", roof: "#3d4548" },
    dusk: { paper: "#f6eadc", top: "#d6c0cc", low: "#f6cca6", far: "#c2aab6", mid: "#9a8696", near: "#6c5f73", deep: "#463d52", rock: "#7e707c", moss: "#9a9370", water: "#f0d9c4", sun: "#e9683e", cloud: "#f9d2b3", under: "#b78f9c", warm: "#f09a68", ink: "#33283a", mist: "#f5e1d1", light: "#ffc978", robe: "#7a8a76", roof: "#3d3440" },
    night: { paper: "#1c2336", top: "#0f1529", low: "#27324f", far: "#303c5a", mid: "#26314d", near: "#1b2440", deep: "#121a30", rock: "#2b344d", moss: "#2c3b42", water: "#1e2741", sun: "#f3eedb", cloud: "#303a5a", under: "#1a2240", warm: "#3a466a", ink: "#0b0f1e", mist: "#3b4769", light: "#ffc46b", robe: "#2c3a44", roof: "#141a2a" }
  }[time];
  const GREY = { dawn: "#c9c3cb", day: "#c6cbca", dusk: "#bcb1b2", night: "#353b4c" }[time];
  const SNOWG = { dawn: "#ebe6e9", day: "#eceeec", dusk: "#e2d9d6", night: "#4d5569" }[time];
  const HAZEG = { dawn: "#e6d8cf", day: "#e4dccb", dusk: "#e6c6a9", night: "#3a3f52" }[time], DUSTG = { dawn: "#cfa77d", day: "#cba771", dusk: "#bc8d5f", night: "#3c3528" }[time];
  const K = fog ? 0.5 : storm ? 0.62 : dust ? 0.46 : haze ? 0.28 : { clear: 0, cloudy: 0.32, rain: 0.5, snow: 0.42 }[sky];
  const DARK = /* @__PURE__ */ new Set(["near", "deep", "rock", "ink", "roof", "robe"]);
  const weathered = (c, dark) => {
    if (!K) return c;
    c = mix(c, sky === "snow" ? SNOWG : fog ? mix(GREY, "#ecebe6", night ? 0 : 0.45) : dust ? DUSTG : haze ? HAZEG : GREY, dark ? K * 0.5 : K);
    return sky === "rain" && !night ? mix(c, "#3b4150", storm ? 0.16 : 0.07) : c;
  };
  const C = (key) => key === "sun" || key === "light" ? PAL[key] : weathered(PAL[key], DARK.has(key));
  const S = (c) => weathered(mix(c, PAL.deep, { dawn: 0.25, day: 0, dusk: 0.3, night: 0.75 }[time]), false);
  const mistC = C("mist");
  const FX0 = -300, FW = W2 + 600;
  D.add(`
    <filter id="wc" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="7" result="gr"/>
      <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.4" result="ga"/>
      <feComposite in="d" in2="ga" operator="in" result="gd"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed="21" result="pool"/>
      <feColorMatrix in="pool" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 0.45" result="pa"/>
      <feComposite in="gd" in2="pa" operator="in" result="pd"/>
      <feGaussianBlur in="d" stdDeviation="3" result="b"/>
      <feComposite in="d" in2="b" operator="out" result="e"/>
      <feColorMatrix in="e" type="matrix" values="0.72 0 0 0 0  0 0.72 0 0 0  0 0 0.72 0 0  0 0 0 0.75 0" result="ed"/>
      <feGaussianBlur in="pd" stdDeviation="0.5" result="body"/>
      <feMerge><feMergeNode in="body"/><feMergeNode in="ed"/></feMerge>
    </filter>
    <filter id="wet" filterUnits="userSpaceOnUse" x="${FX0}" y="-300" width="${FW}" height="1500" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.008" numOctaves="3" seed="31" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="60" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="8"/>
    </filter>
    <filter id="mist" filterUnits="userSpaceOnUse" x="-1000" y="-300" width="${W2 + 2600}" height="1500">
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.012" numOctaves="3" seed="5" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="80" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="18"/>
    </filter>
    <filter id="cloudy" filterUnits="userSpaceOnUse" x="-1000" y="-300" width="${W2 + 2600}" height="1200" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="4" seed="61" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="34" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="5" result="s"/>
      <feGaussianBlur in="d" stdDeviation="14" result="bb"/>
      <feComposite in="s" in2="bb" operator="out" result="e"/>
      <feColorMatrix in="e" type="matrix" values="0.9 0 0 0 0  0 0.9 0 0 0  0 0 0.9 0 0  0 0 0 0.25 0" result="ed"/>
      <feMerge><feMergeNode in="s"/><feMergeNode in="ed"/></feMerge>
    </filter>
    <filter id="brush" filterUnits="userSpaceOnUse" x="${FX0}" y="-100" width="${FW}" height="1100">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="9" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="0.45"/>
    </filter>
    <filter id="ripple" filterUnits="userSpaceOnUse" x="${FX0}" y="${HZ - 20}" width="${FW}" height="${H - HZ + 120}">
      <feTurbulence type="fractalNoise" baseFrequency="0.002 0.09" numOctaves="2" seed="13" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="1.4 3"/>
    </filter>
    <filter id="soft" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300"><feGaussianBlur stdDeviation="1.4"/></filter>
    <filter id="haze" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="glow" filterUnits="userSpaceOnUse" x="${FX0}" y="-200" width="${FW}" height="1300"><feGaussianBlur stdDeviation="6"/></filter>
    <clipPath id="water"><rect x="-400" y="${HZ}" width="${W2 + 800}" height="${H - HZ + 20}"/></clipPath>
    <linearGradient id="deepfade" gradientUnits="userSpaceOnUse" x1="0" y1="${HZ}" x2="0" y2="${H}"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="reflfade" maskUnits="userSpaceOnUse" x="-400" y="${HZ}" width="${W2 + 800}" height="${H - HZ + 20}"><rect x="-400" y="${HZ}" width="${W2 + 800}" height="${H - HZ + 20}" fill="url(#deepfade)"/></mask>
    <filter id="mottle" filterUnits="userSpaceOnUse" x="0" y="0" width="${W2}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.003" numOctaves="4" seed="12"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.42  0 0 0 0 0.36  -1.5 0 0 0 0.9"/>
    </filter>
    <filter id="tooth" filterUnits="userSpaceOnUse" x="0" y="0" width="${W2}" height="${H}">
      <feTurbulence type="fractalNoise" baseFrequency="0.12" numOctaves="3" seed="2" result="t"/>
      <feDiffuseLighting in="t" lighting-color="#ffffff" surfaceScale="1.2" result="l"><feDistantLight azimuth="235" elevation="60"/></feDiffuseLighting>
      <feColorMatrix in="l" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -0.33 -0.33 -0.33 0 1"/>
    </filter>`);
  const P2 = (p2) => f1(p2[0]) + "," + f1(p2[1]);
  const toD = (pts, bottom) => "M" + f1(pts[0][0]) + "," + bottom + " L" + pts.map(P2).join(" L") + " L" + f1(pts[pts.length - 1][0]) + "," + bottom + " Z";
  const at2 = (pts, x) => {
    if (x < pts[0][0] || x > pts[pts.length - 1][0]) return H;
    for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      return y0 + (y1 - y0) * ((x - x0) / (x1 - x0 || 1));
    }
    return H;
  };
  base.push('<rect width="' + W2 + '" height="' + H + '" fill="' + C("paper") + '"/>');
  base.push('<rect width="' + W2 + '" height="' + H + '" fill="' + D.lin([[0, C("top"), night ? 1 : 0.75], [0.38, mix(C("top"), C("low"), 0.5), night ? 0.95 : 0.25], [0.66, C("low"), night ? 0.9 : 0.6], [0.72, C("low"), night ? 0.8 : 0.3], [1, C("low"), night ? 0.7 : 0]], 0, 0, 0, H) + '"/>');
  if (sky === "rain" || sky === "snow" || fog) {
    const dark = night ? "#141a2c" : mix(GREY, "#4e5262", sky === "rain" ? storm ? 0.85 : 0.6 : 0.25);
    base.push('<rect width="' + W2 + '" height="' + HZ + '" fill="' + D.lin([[0, dark, sky === "rain" ? 0.7 : 0.35], [0.75, dark, 0.15], [1, dark, 0]], 0, 0, 0, HZ) + '"/>');
  }
  base.push('<rect width="' + W2 + '" height="' + H + '" filter="url(#mottle)" opacity="' + (night ? 0.35 : 0.22) + '"/>');
  const stars = [];
  if (night && wx === "clear") {
    let st = "";
    const sr = rng(77);
    for (let i = 0; i < Math.round(170 * W2 / 1440); i++) {
      const x = sr() * W2, y = sr() * HZ * 0.7, rr = 0.5 + sr() ** 3 * 1.5;
      if (rr > 1.1) stars.push([x, y, rr]);
      st += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + rr.toFixed(2) + '" fill="#f4efe0" opacity="' + (0.25 + sr() * 0.6).toFixed(2) + '"/>';
    }
    base.push("<g>" + st + "</g>");
  }
  const TREE = {
    plum: ["#c98a98", "#6f8f62"],
    sakura: ["#e6a9b6", "#7f9a66"],
    summer: ["#4f7f5a", "#6a9a64"],
    autumn: ["#c8643c", "#d9a040"],
    winter: ["#55665e", "#7a8a80"],
    cool: ["#5a6a5e", "#8a8a6a"],
    spring: ["#e2622e", "#6f8f52"],
    hot: ["#e9b630", "#6a8f4a"],
    monsoon: ["#3f7a4a", "#5a9a52"],
    postmonsoon: ["#5f8f52", "#d8a23e"]
  }[season2] || ["#4f7f5a", "#6a9a64"];
  const karst = (seed, baseY, peaks, rough, x0 = -120, x1 = W2 + 120) => {
    const n = noise1(seed), pts = [];
    for (let x = x0; x <= x1; x += 5) {
      let lift = 0;
      for (const [px, h, w, lean = 0] of peaks) {
        let u = (x - px) / w;
        if (Math.abs(u) >= 1) continue;
        u += lean * (1 - u * u);
        lift = Math.max(lift, h * Math.pow(Math.max(0, 1 - u * u), 0.42));
      }
      pts.push([x, baseY - lift - rough * (fbm(n, x * 0.018) - 0.45) * (0.3 + lift / 160)]);
    }
    return pts;
  };
  const X = (...ps) => ps.map(([x, h, w, l]) => [x * W2 + (x > 0.5 ? dx * 0.15 : 0), h, w * 1440, l]);
  const ranks = [
    // far: pale, low in the middle under the clock, taller toward the sides
    { pts: karst(41, HZ - 30, X([0.06, 150, 0.06], [0.16, 120, 0.05], [0.29, 175, 0.06, 0.15], [0.38, 118, 0.05], [0.47, 82, 0.06], [0.55, 104, 0.05], [0.63, 150, 0.05, -0.1], [0.71, 205, 0.06], [0.8, 170, 0.05], [0.9, 236, 0.06, 0.12], [0.99, 180, 0.05]), 22), col: C("far"), op: 0.85, shade: 0.22, strokes: 0, trees: 0 },
    // middle: jade, with trees along the ridges
    { pts: karst(57, HZ - 8, X([0.24, 165, 0.05], [0.36, 214, 0.055, -0.15], [0.43, 140, 0.045], [0.6, 150, 0.045], [0.68, 205, 0.05, 0.1], [0.77, 276, 0.055], [0.87, 312, 0.06, -0.12], [0.97, 250, 0.055]), 26), col: C("mid"), op: 0.95, shade: 0.42, strokes: 0.3, trees: 0.6 }
  ];
  const lines = [];
  let ranksSvg = "";
  ranks.forEach((rk, i) => {
    const { pts } = rk, top = Math.min(...pts.map((p2) => p2[1])), d = toD(pts, H + 40), r = rng(91 + i);
    lines.push(pts);
    D.add('<clipPath id="rk' + i + '"><path d="' + d + '"/></clipPath>');
    let g2 = '<path d="' + d + '" fill="' + D.lin([[0, mix(rk.col, C("deep"), 0.22), rk.op], [0.3, rk.col, rk.op], [0.62, mix(rk.col, mistC, 0.3), rk.op * 0.8], [0.86, mix(rk.col, mistC, 0.6), rk.op * 0.35], [1, mistC, 0]], 0, top, 0, HZ + 4) + '"/>';
    let shade = "", strokes = "", trees = "";
    for (let k = 1; k < pts.length - 1; k++) {
      const [x, y] = pts[k];
      if (pts[k - 1][1] > y && pts[k + 1][1] >= y && HZ - y > 90) {
        const hgt = HZ - y, w = hgt * 0.62;
        shade += '<path d="M' + f1(x) + "," + f1(y) + " C" + f1(x + w * 0.1) + "," + f1(y + hgt * 0.3) + " " + f1(x - w * 0.05) + "," + f1(y + hgt * 0.6) + " " + f1(x + w * 0.15) + "," + (HZ + 6) + " L" + f1(x + w * 1.4) + "," + (HZ + 6) + " L" + f1(x + w * 1.4) + "," + f1(y) + ' Z"/>';
        for (let s = 0; s < Math.round(rk.strokes * hgt / 12); s++) {
          const sx = x + (r() - 0.35) * w * 1.1, sy = at2(pts, sx) + 6 + r() * 10, len = 30 + r() * hgt * 0.45, bend = (r() - 0.5) * 16;
          if (sy > HZ - 40) continue;
          strokes += '<path d="' + taper([[[sx, sy], [sx + bend * 0.3, sy + len * 0.33], [sx + bend * 0.7, sy + len * 0.66], [sx + bend, sy + len]]], 2.6 + r() * 2.4, 0.4, 0.5) + '" opacity="' + (0.35 + r() * 0.4).toFixed(2) + '"/>';
        }
      }
      if (rk.trees && HZ - y > 120 && r() < rk.trees * 0.35) {
        const s = 0.7 + r() * 0.7;
        trees += '<ellipse cx="' + f1(x) + '" cy="' + f1(y + 1) + '" rx="' + f1(4 * s) + '" ry="' + f1(3 * s) + '"/><ellipse cx="' + f1(x + 3 * s) + '" cy="' + f1(y - 2 * s) + '" rx="' + f1(3 * s) + '" ry="' + f1(2.4 * s) + '"/>';
      }
    }
    const shadeC = mix(rk.col, C("deep"), 0.55);
    g2 += '<g clip-path="url(#rk' + i + ')"><g filter="url(#wet)"><g fill="' + D.lin([[0, shadeC, rk.shade], [0.55, shadeC, rk.shade * 0.7], [1, shadeC, 0]], 0, top, 0, HZ) + '">' + shade + "</g></g>" + (strokes ? '<g fill="' + mix(rk.col, C("deep"), 0.75) + '" opacity=".5" filter="url(#soft)">' + strokes + "</g>" : "") + "</g>";
    if (trees) g2 += '<g fill="' + mix(S(TREE[0] || "#4f7a5a"), C("deep"), 0.35) + '" opacity=".85">' + trees + "</g>";
    if (sky === "snow") g2 += '<g clip-path="url(#rk' + i + ')"><path d="' + d + '" fill="' + D.lin([[0, "#fbfaf7", 0.95], [0.16, "#fbfaf7", 0.5], [0.3, "#fbfaf7", 0]], 0, top, 0, HZ) + '"/></g>';
    ranksSvg += '<g filter="url(#wc)">' + g2 + "</g>";
    ranksSvg += mistBand(HZ - 40 + i * 18, Math.min(0.95, (0.55 + i * 0.1) * mistK()), 560, 3 + i);
  });
  function mistBand(y, op, rx = 560, seed = 0, x0 = -200, span = W2 + 400) {
    const mr = rng((y | 0) + seed * 13);
    let s = "";
    for (let x = x0 + mr() * 120; x < x0 + span; x += 240 + mr() * 160) s += '<ellipse cx="' + f1(x) + '" cy="' + f1(y + (mr() - 0.5) * 18) + '" rx="' + f1(rx * (0.5 + mr() * 0.6)) + '" ry="' + f1(16 + mr() * 18) + '"/>';
    return '<g filter="url(#mist)" fill="' + mistC + '" opacity="' + op.toFixed(2) + '">' + s + "</g>";
  }
  function mistK() {
    return (fog ? 2 : { clear: 1, cloudy: 1.2, rain: 1.5, snow: 1.3 }[sky]) * (time === "dawn" ? 1.3 : 1);
  }
  base.push(airVeil(D, W2, H, wx, time, HZ - 60));
  base.push(ranksSvg);
  base.push('<rect x="-60" y="' + HZ + '" width="' + (W2 + 120) + '" height="' + (H - HZ + 10) + '" fill="' + D.lin([[0, mix(C("water"), mistC, 0.4)], [0.35, C("water")], [1, mix(C("water"), C("mid"), night ? 0.2 : 0.18)]], 0, HZ, 0, H) + '"/>');
  base.push('<g clip-path="url(#water)" mask="url(#reflfade)" opacity="' + (sky === "rain" ? 0.3 : 0.55) + '"><g filter="url(#ripple)"><g transform="translate(0 ' + 2 * HZ + ') scale(1 -1)">' + ranksSvg + "</g></g></g>");
  base.push(mistBand(HZ + 6, Math.min(0.85, 0.45 * mistK()), 640, 9));
  let streak = "";
  const wr = rng(88);
  for (let i = 0; i < Math.round(52 * W2 / 1440); i++) {
    const y = HZ + 8 + wr() ** 1.7 * (H - HZ - 20), x = wr() * W2, len = 30 + wr() * 260 * (1 - (y - HZ) / (H - HZ) * 0.4);
    streak += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(len) + '" height="' + f1(1 + wr() * 1.8) + '" rx="1"/>';
  }
  base.push('<g fill="' + (night ? "#6a76a0" : "#ffffff") + '" opacity="' + (sky === "rain" ? 0.2 : night ? 0.3 : 0.6) + '" filter="url(#soft)">' + streak + "</g>");
  const BX = 520 + cx * 0.4, BY = 742;
  base.push('<g fill="none" stroke="' + (night ? "#56628a" : "#ffffff") + '" stroke-linecap="round" opacity="' + (night ? 0.4 : 0.75) + '" filter="url(#brush)"><path d="M' + (BX + 90) + "," + (BY + 4) + " C" + (BX + 160) + "," + (BY - 6) + " " + (BX + 260) + "," + (BY - 4) + " " + (BX + 300) + "," + (BY + 8) + " C" + (BX + 320) + "," + (BY + 14) + " " + (BX + 290) + "," + (BY + 22) + " " + (BX + 250) + "," + (BY + 18) + '" stroke-width="2.2"/><path d="M' + (BX + 70) + "," + (BY + 14) + " C" + (BX + 140) + "," + (BY + 8) + " " + (BX + 210) + "," + (BY + 10) + " " + (BX + 236) + "," + (BY + 20) + '" stroke-width="1.4"/><path d="M' + (BX + 330) + "," + (BY + 26) + " C" + (BX + 380) + "," + (BY + 20) + " " + (BX + 440) + "," + (BY + 24) + " " + (BX + 470) + "," + (BY + 32) + '" stroke-width="1.6"/></g>');
  if (fog) base.push('<rect width="' + W2 + '" height="' + H + '" fill="' + D.lin([[0, mistC, 0.15], [0.5, mistC, 0.5], [1, mistC, 0.25]], 0, 0, 0, H) + '"/>');
  base.push('<rect width="' + W2 + '" height="' + H + '" filter="url(#tooth)" opacity="' + (night ? 0.24 : 0.28) + '" style="mix-blend-mode:multiply"/>');
  const sky0 = (x) => Math.min(...lines.map((p2) => at2(p2, x)));
  const R = { dawn: 46, day: 40, dusk: 54, night: 36 }[time];
  const rising = (x0, dir) => (u) => {
    const x = x0 + 24 * u;
    return [x, sky0(x) + dir * (70 - 150 * u)];
  };
  const path = { dawn: rising(1150 + dx * 0.8, 1), day: quad([1020 + dx * 0.8, 250], [1130 + dx * 0.8, 120], [1240 + dx * 0.8, 250]), dusk: rising(1110 + dx * 0.8, -1), night: quad([1e3 + dx * 0.8, 260], [1110 + dx * 0.8, 110], [1220 + dx * 0.8, 260]) }[time];
  const sAt = path(0.5), covered = sky === "rain" || fog || sky === "snow", moonless = night && moon.lit < 0.03, moonK = night ? 0.3 + 0.7 * moon.lit : 1;
  const sunA = moonless ? 0 : covered ? fog ? 0.25 : 0.12 : storm ? 0 : dust ? 0.5 : haze ? 0.75 : sky === "cloudy" ? 0.55 : 1;
  let glow = null;
  if (sunA) {
    glow = { r: R * (night ? 4.5 : 4), stops: [[0, C("sun"), (night ? 0.3 : 0.42) * sunA * moonK], [0.45, C("sun"), (night ? 0.1 : 0.16) * sunA * moonK], [1, C("sun"), 0]] };
    if (night) {
      const skyAt = mix(C("top"), C("low"), sAt[1] / HZ);
      D.add('<clipPath id="lit"><path d="' + moonPath(sAt[0], sAt[1], R, moon, south) + '"/></clipPath>');
      sunL.push('<g filter="url(#brush)" opacity="' + sunA + '"><circle cx="' + f1(sAt[0]) + '" cy="' + f1(sAt[1]) + '" r="' + R + '" fill="' + skyAt + '"/><g clip-path="url(#lit)"><circle cx="' + f1(sAt[0]) + '" cy="' + f1(sAt[1]) + '" r="' + R + '" fill="' + C("sun") + '"/><circle cx="' + f1(sAt[0] - 9) + '" cy="' + f1(sAt[1] + 6) + '" r="11" fill="#d9d2bd" opacity=".45"/><circle cx="' + f1(sAt[0] + 12) + '" cy="' + f1(sAt[1] - 10) + '" r="7" fill="#d9d2bd" opacity=".35"/></g></g>');
    } else {
      sunL.push('<g filter="url(#wc)" opacity="' + sunA + '"><circle cx="' + f1(sAt[0]) + '" cy="' + f1(sAt[1]) + '" r="' + R + '" fill="' + C("sun") + '" opacity=".88"/><circle cx="' + f1(sAt[0] - R * 0.25) + '" cy="' + f1(sAt[1] - R * 0.3) + '" r="' + f1(R * 0.45) + '" fill="' + mix(C("sun"), "#fff6e6", 0.45) + '" opacity=".55"/></g>');
    }
    let col = "";
    const gr = rng(99);
    for (let i = 0; i < 28; i++) {
      const y = HZ + 8 + i * 9 + gr() * 6, w = 80 * (1 - i / 36) * (0.5 + gr());
      col += '<rect x="' + f1(sAt[0] - w / 2 + (gr() - 0.5) * 20) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(2 + gr() * 2.4) + '" rx="1.5"/>';
    }
    glintL.push('<g fill="' + C("sun") + '" opacity="' + ((night ? 0.55 : 0.5) * sunA * moonK).toFixed(2) + '" filter="url(#soft)">' + col + "</g>");
  }
  const CX0 = -400, CP = W2 + 800, CO = 500, cspan = CP + CO;
  const puff = (x0, y0, w, h, top, under, op, seed) => {
    const cr3 = rng(seed);
    let s = "";
    const n = 5 + Math.floor(cr3() * 4);
    for (let i = 0; i < n; i++) s += '<ellipse cx="' + f1(x0 + (cr3() - 0.5) * w) + '" cy="' + f1(y0 + (cr3() - 0.5) * h * 0.4) + '" rx="' + f1(w * (0.2 + cr3() * 0.24)) + '" ry="' + f1(h * (0.3 + cr3() * 0.3)) + '"/>';
    return '<g fill="' + under + '" opacity="' + (op * 0.6).toFixed(2) + '" transform="translate(0 ' + f1(h * 0.28) + ')">' + s + '</g><g fill="' + top + '" opacity="' + op.toFixed(2) + '">' + s + "</g>";
  };
  let clouds = "";
  const cr = rng(55);
  if (wx === "clear" && !night) {
    for (let i = 0; i < Math.round(3 * cspan / 1440); i++) clouds += puff(CX0 + cr() * cspan, 90 + cr() * 220, 200 + cr() * 180, 34 + cr() * 22, C("cloud"), C("under"), 0.8, 300 + i);
    if (time !== "day") for (let i = 0; i < Math.round(5 * cspan / 1440); i++) {
      const y = 150 + cr() * 200;
      clouds += '<ellipse cx="' + f1(CX0 + cr() * cspan) + '" cy="' + f1(y) + '" rx="' + f1(160 + cr() * 220) + '" ry="' + f1(7 + cr() * 9) + '" fill="' + mix(C("warm"), C("sun"), cr() * 0.5) + '" opacity="' + (0.45 + cr() * 0.35).toFixed(2) + '"/>';
    }
  } else if (wx === "clear") {
    for (let i = 0; i < Math.round(3 * cspan / 1440); i++) clouds += '<ellipse cx="' + f1(CX0 + cr() * cspan) + '" cy="' + f1(120 + cr() * 240) + '" rx="' + f1(200 + cr() * 220) + '" ry="' + f1(8 + cr() * 8) + '" fill="' + C("cloud") + '" opacity=".5"/>';
  } else {
    const lightC = night ? "#3c4768" : mix(C("paper"), GREY, sky === "snow" || fog ? 0.25 : 0.5), darkC = night ? "#1b2238" : mix(GREY, "#56596a", sky === "rain" ? storm ? 0.9 : 0.7 : 0.4);
    const N = Math.round((sky === "rain" ? 8 : sky === "cloudy" ? 9 : 6) * cspan / 1440);
    for (let i = 0; i < N; i++) clouds += puff(CX0 + cr() * cspan, 50 + i * 0.618 % 1 * 320 + cr() * 30, 380 + cr() * 440, 34 + cr() * 40, lightC, darkC, sky === "snow" || fog ? 0.45 : sky === "rain" ? 0.6 : 0.72, 100 + i);
  }
  if (clouds) cloudsL.push(seamless(D, '<g filter="url(#cloudy)">' + clouds + "</g>", CX0, CP, CO, -200, 900));
  const MX0 = -400, MP = W2 + 800, MO = 500;
  mistL.push(seamless(D, mistBand(HZ - 64, Math.min(0.7, (fog ? 0.6 : 0.32) * mistK()), 480, 21, MX0, MP + MO) + mistBand(HZ - 20, Math.min(0.6, (fog ? 0.5 : 0.2) * mistK()), 560, 23, MX0, MP + MO), MX0, MP, MO, 300, 600));
  mist2L.push(seamless(D, mistBand(HZ + 50, fog ? 0.45 : 0.16, 420, 27, MX0, MP + MO), MX0, MP, MO, 400, 600));
  const cliffTop = [[-80, 168], [-20, 140], [40, 122], [96, 128], [140, 160], [178, 214], [214, 268], [244, 306], [262, 318], [288, 324], [318, 350], [346, 410], [370, 486], [392, 566], [404, 618], [412, HZ + 4]];
  const cn = noise1(5), cliff = [];
  for (let i = 0; i < cliffTop.length - 1; i++) {
    const [x0, y0] = cliffTop[i], [x1, y1] = cliffTop[i + 1];
    for (let k = 0; k < 6; k++) {
      const u = k / 6, x = x0 + (x1 - x0) * u;
      cliff.push([x + 4 * (fbm(cn, x * 0.05 + 3) - 0.5), y0 + (y1 - y0) * u + 8 * (fbm(cn, x * 0.04) - 0.5)]);
    }
  }
  cliff.push(cliffTop[cliffTop.length - 1]);
  const cliffD = "M-80," + (HZ + 4) + " L" + cliff.map(P2).join(" L") + " Z";
  D.add('<clipPath id="cliffclip"><path d="' + cliffD + '"/></clipPath>');
  const FALL = [262, 322, HZ - 4, 9];
  const cr2 = rng(71);
  let crev = "", moss = "", pines = "";
  for (let i = 0; i < 44; i++) {
    const x = -40 + cr2() * 430, top = at2(cliff, x), y = top + 14 + cr2() * 140, len = 50 + cr2() * 200;
    if (y + 20 > HZ || Math.abs(x - FALL[0]) < 18) continue;
    crev += '<path d="' + taper([[[x, y], [x + (cr2() - 0.5) * 10, y + len * 0.33], [x + (cr2() - 0.5) * 16, y + len * 0.66], [x + (cr2() - 0.5) * 20, Math.min(HZ - 10, y + len)]]], 3 + cr2() * 4, 0.5, 0.6) + '" opacity="' + (0.3 + cr2() * 0.4).toFixed(2) + '"/>';
  }
  for (let i = 0; i < 70; i++) {
    const x = -40 + cr2() * 440, y = at2(cliff, x) + 4 + cr2() * (cr2() < 0.55 ? 16 : 200), s = 0.8 + cr2() * 1.3;
    if (y > HZ - 30) continue;
    for (let k = 0; k < 5; k++) moss += '<ellipse cx="' + f1(x + (cr2() - 0.5) * 14 * s) + '" cy="' + f1(y + (cr2() - 0.5) * 5 * s) + '" rx="' + f1((3 + cr2() * 4) * s) + '" ry="' + f1((2 + cr2() * 2.4) * s) + '"/>';
  }
  const pine = (x, y, h, lean, seed) => {
    const pr = rng(seed), top = [x + lean, y - h];
    let d = '<path d="' + taper([[[x, y], [x + lean * 0.2, y - h * 0.4], [x + lean * 0.7, y - h * 0.75], top]], h * 0.07, h * 0.02, 0.3) + '"/>';
    for (let k = 0; k < 5; k++) {
      const u = 0.35 + k * 0.15, px = x + lean * u * 0.9 + (k % 2 ? 1 : -1) * h * (0.15 + pr() * 0.12), py = y - h * u;
      d += '<path d="M' + f1(x + lean * u * 0.8) + "," + f1(py + 3) + " L" + f1(px) + "," + f1(py) + '" stroke-width="' + f1(h * 0.025) + '"/>';
      for (let m = 0; m < 7; m++) d += '<ellipse cx="' + f1(px + (pr() - 0.5) * h * 0.32) + '" cy="' + f1(py - pr() * h * 0.05) + '" rx="' + f1(h * (0.05 + pr() * 0.05)) + '" ry="' + f1(h * (0.025 + pr() * 0.02)) + '"/>';
    }
    return d;
  };
  pines += pine(52, 128, 64, 10, 3) + pine(118, 146, 44, -6, 4) + pine(-6, 146, 52, 8, 5);
  const fallW = FALL[3];
  const reserve = (d, y0, c) => '<path d="' + d + '" fill="' + D.lin([[0, c, 1], [0.8, c, 1], [1, c, 0]], 0, y0, 0, HZ + 6) + '"/>';
  const cliffG = reserve(cliffD, 120, mix(C("paper"), C("rock"), 0.35)) + '<g filter="url(#wc)"><path d="' + cliffD + '" fill="' + D.lin([[0, mix(C("rock"), C("deep"), 0.3), 0.96], [0.35, mix(C("rock"), C("near"), 0.4), 0.94], [0.7, mix(C("rock"), mistC, 0.3), 0.8], [0.9, mix(C("rock"), mistC, 0.6), 0.5], [1, mistC, 0.2]], 0, 120, 0, HZ) + '"/><g clip-path="url(#cliffclip)"><g filter="url(#wet)"><path d="M150,140 C190,260 260,300 300,330 L420,330 L420,' + HZ + " L190," + HZ + ' Z" fill="' + D.lin([[0, C("deep"), 0.4], [1, C("deep"), 0]], 0, 200, 0, HZ) + '"/></g><g fill="' + mix(C("rock"), C("deep"), 0.8) + '" opacity=".7" filter="url(#soft)">' + crev + '</g><path d="' + taper([[[FALL[0] - fallW - 2, FALL[1]], [FALL[0] - fallW - 5, FALL[1] + 100], [FALL[0] - fallW - 6, FALL[2] - 120], [FALL[0] - fallW - 10, FALL[2]]]], 9, 14, 0.4) + '" fill="' + C("deep") + '" opacity=".75"/><path d="' + taper([[[FALL[0] + fallW + 2, FALL[1]], [FALL[0] + fallW + 5, FALL[1] + 100], [FALL[0] + fallW + 6, FALL[2] - 120], [FALL[0] + fallW + 10, FALL[2]]]], 8, 12, 0.4) + '" fill="' + C("deep") + '" opacity=".7"/></g><g fill="' + mix(S(TREE[1]), C("moss"), 0.4) + '" opacity=".85">' + moss + '</g><g fill="' + mix(C("ink"), C("deep"), 0.4) + '" stroke="' + mix(C("ink"), C("deep"), 0.4) + '">' + pines + '</g></g><g fill="' + (night ? "#8a96b8" : "#fdfcf7") + '" filter="url(#soft)">' + [[-0.45, 2.2, 5, 0.9], [0.1, 2.8, 8, 0.95], [0.6, 1.6, 4.5, 0.75]].map(([o, w0, w1, a]) => {
    const x0 = FALL[0] + o * fallW * 0.8, x1 = FALL[0] + o * fallW * 1.6;
    return '<path d="' + taper([[[x0, FALL[1]], [x0 - 1, FALL[1] + (FALL[2] - FALL[1]) * 0.3], [x1 + 1, FALL[1] + (FALL[2] - FALL[1]) * 0.7], [x1, FALL[2]]]], w0, w1, 0.5) + '" opacity="' + a + '"/>';
  }).join("") + "</g>" + (sky === "snow" ? '<g clip-path="url(#cliffclip)"><path d="' + cliffD + '" fill="' + D.lin([[0, "#fbfaf7", 0.95], [0.2, "#fbfaf7", 0.3], [0.32, "#fbfaf7", 0]], 0, 120, 0, HZ) + '"/></g>' : "");
  nearL.push('<g clip-path="url(#water)" mask="url(#reflfade)" opacity=".4"><g filter="url(#ripple)"><g transform="translate(0 ' + (2 * HZ + 8) + ') scale(1 -1)">' + cliffG + "</g></g></g>");
  nearL.push(cliffG);
  nearL.push('<g filter="url(#mist)" fill="' + mistC + '"><ellipse cx="' + FALL[0] + '" cy="' + (HZ - 4) + '" rx="70" ry="16" opacity=".9"/><ellipse cx="' + (FALL[0] - 120) + '" cy="' + (HZ - 10) + '" rx="180" ry="22" opacity=".6"/></g>');
  const RX = W2 - 560, PX = RX + 180, PY = 630;
  const rocks = karst(9, HZ + 12, [[RX + 30, 18, 46], [RX + 92, 34, 60], [RX + 180, 52, 92], [RX + 270, 78, 66, 0.2], [RX + 338, 116, 76], [RX + 420, 142, 88, -0.15], [RX + 516, 162, 104], [RX + 610, 150, 90]], 10, RX - 20, W2 + 60).map(([x, y]) => [x, Math.abs(x - PX) < 64 ? Math.max(y, PY) + (Math.abs(x - PX) > 56 ? (Math.abs(x - PX) - 56) * 0.6 : 0) : y]);
  const rockD = "M" + (RX - 20) + "," + (HZ + 14) + " L" + rocks.map(P2).join(" L") + " L" + (W2 + 60) + "," + (HZ + 14) + " Z";
  D.add('<clipPath id="rockclip"><path d="' + rockD + '"/></clipPath>');
  const pc = mix("#7a4434", C("deep"), night ? 0.7 : 0.15), roof = C("roof"), stone = mix("#a49e92", C("rock"), 0.4);
  const pav = (x, y) => {
    const p2 = (a, b) => f1(x + a) + "," + f1(y + b);
    let s = '<path d="M' + p2(-64, 0) + " L" + p2(64, 0) + " L" + p2(60, 9) + " L" + p2(-60, 9) + ' Z" fill="' + stone + '"/>';
    s += '<rect x="' + f1(x - 50) + '" y="' + f1(y - 72) + '" width="100" height="70" fill="' + mix(roof, C("deep"), 0.3) + '" opacity=".28"/>';
    for (const px of [-48, -17, 17, 48]) s += '<rect x="' + f1(x + px - 2.5) + '" y="' + f1(y - 74) + '" width="5" height="74" fill="' + pc + '"/>';
    s += '<rect x="' + f1(x - 52) + '" y="' + f1(y - 26) + '" width="104" height="3" fill="' + pc + '"/>';
    for (let bx = -46; bx <= 46; bx += 7) if (Math.abs(bx) > 4 || true) s += '<rect x="' + f1(x + bx - 0.6) + '" y="' + f1(y - 24) + '" width="1.2" height="22" fill="' + pc + '" opacity=".8"/>';
    s += '<rect x="' + f1(x - 56) + '" y="' + f1(y - 80) + '" width="112" height="6" fill="' + mix(pc, roof, 0.4) + '"/>';
    s += '<path d="M' + p2(-86, -74) + " C" + p2(-70, -78) + " " + p2(-60, -82) + " " + p2(-52, -90) + " L" + p2(-18, -114) + " Q" + p2(0, -122) + " " + p2(18, -114) + " L" + p2(52, -90) + " C" + p2(60, -82) + " " + p2(70, -78) + " " + p2(86, -74) + " C" + p2(62, -82) + " " + p2(30, -84) + " " + p2(0, -84) + " C" + p2(-30, -84) + " " + p2(-62, -82) + " " + p2(-86, -74) + ' Z" fill="' + roof + '"/>';
    s += '<path d="M' + p2(0, -118) + " L" + p2(-50, -88) + " M" + p2(0, -118) + " L" + p2(50, -88) + " M" + p2(0, -118) + " L" + p2(-14, -86) + " M" + p2(0, -118) + " L" + p2(14, -86) + '" stroke="' + mix(roof, "#ffffff", 0.18) + '" stroke-width="1.2" fill="none" opacity=".7"/>';
    s += '<rect x="' + f1(x - 1.6) + '" y="' + f1(y - 132) + '" width="3.2" height="12" fill="' + roof + '"/><circle cx="' + f1(x) + '" cy="' + f1(y - 133) + '" r="3.4" fill="' + roof + '"/>';
    if (sky === "snow") s += '<path d="M' + p2(-80, -78) + " C" + p2(-60, -84) + " " + p2(-40, -96) + " " + p2(-18, -112) + " Q" + p2(0, -120) + " " + p2(18, -112) + " C" + p2(40, -96) + " " + p2(60, -84) + " " + p2(80, -78) + " C" + p2(50, -86) + " " + p2(-50, -86) + " " + p2(-80, -78) + ' Z" fill="#fbfaf7" opacity=".9"/>';
    if (night) s += '<rect x="' + f1(x - 4) + '" y="' + f1(y - 66) + '" width="8" height="11" rx="2" fill="' + C("light") + '"/>';
    return s;
  };
  let rmoss = "";
  const rr2 = rng(47);
  for (let i = 0; i < 30; i++) {
    const x = RX + 20 + rr2() * 580, y = at2(rocks, x) + 3 + rr2() * 20, s = 0.6 + rr2();
    if (Math.abs(x - PX) < 70 && y < PY + 10) continue;
    for (let k = 0; k < 4; k++) rmoss += '<ellipse cx="' + f1(x + (rr2() - 0.5) * 14 * s) + '" cy="' + f1(y + (rr2() - 0.5) * 5 * s) + '" rx="' + f1((3 + rr2() * 4) * s) + '" ry="' + f1((2 + rr2() * 2) * s) + '"/>';
  }
  let rcrev = "";
  for (let i = 0; i < 26; i++) {
    const x = RX + 40 + rr2() * 560, y = at2(rocks, x) + 6 + rr2() * 24, len = 14 + rr2() * Math.min(80, HZ + 8 - y);
    rcrev += '<path d="' + taper([[[x, y], [x - 4, y + len * 0.4], [x - 6, y + len * 0.7], [x - 10, y + len]]], 3 + rr2() * 3, 0.5, 0.6) + '" opacity="' + (0.3 + rr2() * 0.4).toFixed(2) + '"/>';
  }
  const bigPine = (() => {
    const x = RX + 330, y = 562, pr = rng(17);
    let d = '<path d="' + taper([[[x, y], [x - 20, y - 50], [x - 70, y - 80], [x - 130, y - 104]], [[x - 130, y - 104], [x - 170, y - 120], [x - 190, y - 140], [x - 236, y - 148]]], 15, 4, 0.35) + '"/>';
    d += '<path d="' + taper([[[x - 70, y - 80], [x - 60, y - 110], [x - 40, y - 130], [x - 20, y - 150]]], 7, 2, 0.3) + '"/>';
    const pads = [[x - 236, y - 152, 46, 12], [x - 184, y - 138, 40, 11], [x - 128, y - 114, 48, 12], [x - 22, y - 156, 40, 11], [x - 60, y - 128, 30, 9], [x - 214, y - 128, 30, 9], [x - 90, y - 96, 28, 8]];
    let pad = "", padHi = "";
    for (const [px, py, w, h] of pads) for (let k = 0; k < Math.round(w / 2.2); k++) {
      const u = pr() * 2 - 1, dome = h * Math.pow(1 - u * u, 0.55), ex = px + u * w * 0.55, ey = py + h * 0.25 - pr() * dome, rx = (4 + pr() * 7) * (0.6 + w / 140), ry = rx * (0.45 + pr() * 0.2);
      pad += '<ellipse cx="' + f1(ex) + '" cy="' + f1(ey) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '"/>';
      if (ey < py - dome * 0.3 && pr() < 0.6) padHi += '<ellipse cx="' + f1(ex - 2) + '" cy="' + f1(ey - ry * 0.4) + '" rx="' + f1(rx * 0.7) + '" ry="' + f1(ry * 0.5) + '"/>';
    }
    const trunk = mix(C("ink"), "#5a4638", night ? 0.1 : 0.45), needles = mix(S("#2f5a48"), C("deep"), 0.3);
    return '<g fill="' + trunk + '">' + d + '</g><g fill="' + needles + '" opacity=".92">' + pad + '</g><g fill="' + mix(needles, night ? "#40507a" : "#9ab87a", 0.5) + '" opacity=".5">' + padHi + "</g>" + (sky === "snow" ? '<g fill="#fbfaf7" opacity=".9">' + padHi + "</g>" : "");
  })();
  const rockG = reserve(rockD, 500, mix(C("paper"), C("rock"), 0.35)) + '<g filter="url(#wc)"><path d="' + rockD + '" fill="' + D.lin([[0, mix(C("rock"), C("deep"), 0.3), 0.97], [0.6, mix(C("rock"), C("near"), 0.35), 0.96], [0.92, mix(C("rock"), C("deep"), 0.6), 0.95], [1, mix(C("rock"), mistC, 0.4), 0.5]], 0, 500, 0, HZ + 14) + '"/><g clip-path="url(#rockclip)"><g fill="' + mix(C("rock"), C("deep"), 0.85) + '" opacity=".7" filter="url(#soft)">' + rcrev + '</g></g><g fill="' + mix(S(TREE[1]), C("moss"), 0.5) + '" opacity=".85">' + rmoss + '</g><g filter="url(#brush)">' + pav(PX, PY) + "</g>" + bigPine + "</g>";
  near2L.push('<g clip-path="url(#water)" mask="url(#reflfade)" opacity=".42"><g filter="url(#ripple)"><g transform="translate(0 ' + (2 * HZ + 14) + ') scale(1 -1)">' + rockG + "</g></g></g>");
  near2L.push(rockG);
  near2L.push(mistBand(HZ + 4, Math.min(0.7, 0.4 * mistK()), 200, 31, RX - 60, 600));
  const ink = C("ink"), canopyC = mix(S("#7ba88c"), C("deep"), night ? 0.4 : 0.15), robe = C("robe"), hat = mix("#c9b07c", C("deep"), night ? 0.7 : 0.1);
  const hullPts = [];
  for (let i = 0; i <= 30; i++) hullPts.push(bez([[BX - 78, BY - 9], [BX - 30, BY + 9], [BX + 40, BY + 9], [BX + 82, BY - 12]], i / 30));
  const boatG = '<path d="' + polyTaper(hullPts, (u) => 1.6 + 11 * Math.sin(Math.PI * u) ** 0.8, 0.25, 7) + '" fill="' + mix(ink, "#5a4232", night ? 0.1 : 0.4) + '"/><path d="M' + (BX - 6) + "," + (BY - 2) + " C" + (BX - 8) + "," + (BY - 34) + " " + (BX + 48) + "," + (BY - 36) + " " + (BX + 48) + "," + (BY - 3) + ' Z" fill="' + canopyC + '"/><path d="M' + (BX + 4) + "," + (BY - 22) + " C" + (BX + 14) + "," + (BY - 28) + " " + (BX + 30) + "," + (BY - 28) + " " + (BX + 40) + "," + (BY - 22) + '" stroke="' + mix(canopyC, ink, 0.4) + '" stroke-width="1.2" fill="none"/><path d="' + taper([[[BX - 50, BY - 4], [BX - 50, BY - 16], [BX - 49, BY - 28], [BX - 48, BY - 40]]], 13, 8, 0.2) + '" fill="' + robe + '"/><path d="M' + (BX - 48) + "," + (BY - 32) + " L" + (BX - 40) + "," + (BY - 30) + '" stroke="' + robe + '" stroke-width="3.4" stroke-linecap="round"/><path d="M' + (BX - 62) + "," + (BY - 41) + " L" + (BX - 48) + "," + (BY - 54) + " L" + (BX - 34) + "," + (BY - 41) + " Q" + (BX - 48) + "," + (BY - 38) + " " + (BX - 62) + "," + (BY - 41) + ' Z" fill="' + hat + '"/>' + (sky === "snow" ? '<path d="M' + (BX - 4) + "," + (BY - 20) + " C" + (BX + 2) + "," + (BY - 36) + " " + (BX + 44) + "," + (BY - 38) + " " + (BX + 46) + "," + (BY - 20) + " C" + (BX + 30) + "," + (BY - 30) + " " + (BX + 10) + "," + (BY - 30) + " " + (BX - 4) + "," + (BY - 20) + ' Z" fill="#fbfaf7"/>' : "");
  boatL.push('<g opacity=".25" filter="url(#ripple)" transform="translate(0 ' + (2 * BY + 12) + ') scale(1 -1)"><g filter="url(#brush)">' + boatG + "</g></g>");
  boatL.push('<g filter="url(#brush)">' + boatG + "</g>");
  const lantern = night || time === "dusk" && sky === "rain";
  if (lantern) boatL.push('<circle cx="' + (BX + 52) + '" cy="' + (BY - 14) + '" r="3.6" fill="' + C("light") + '"/>');
  const HANDS = [BX - 40, BY - 30], POLE_TOP = [BX - 26, BY - 68], POLE_END = [BX - 82, BY + 44];
  rodL.push('<g filter="url(#brush)"><path d="' + taper([[POLE_TOP, [POLE_TOP[0] + (POLE_END[0] - POLE_TOP[0]) * 0.33, POLE_TOP[1] + (POLE_END[1] - POLE_TOP[1]) * 0.33], [POLE_TOP[0] + (POLE_END[0] - POLE_TOP[0]) * 0.66, POLE_TOP[1] + (POLE_END[1] - POLE_TOP[1]) * 0.66], POLE_END]], 2.4, 1.6, 0.1) + '" fill="' + mix(ink, "#6a5038", night ? 0.1 : 0.5) + '"/><path d="' + taper([[[BX - 47, BY - 33], [BX - 45, BY - 32], [BX - 43, BY - 31], [BX - 40, BY - 30]]], 4, 3.4, 0.1) + '" fill="' + robe + '"/></g>');
  const BS = Math.min(0.8, W2 / 2e3), BT = 96, bt = ([x, y]) => [x * BS, y * BS + BT];
  const limbs = [
    [[[-60, 40], [60, 60], [170, 96], [280, 112]], [[280, 112], [390, 128], [480, 170], [580, 196]]],
    [[[150, 88], [190, 140], [218, 196], [270, 236]]],
    [[[300, 116], [340, 84], [380, 64], [450, 54]]],
    [[[420, 150], [450, 200], [480, 246], [530, 266]]],
    [[[500, 180], [560, 172], [610, 160], [680, 150]]],
    [[[70, 62], [96, 110], [104, 160], [126, 206]]]
  ];
  const widths = [[34, 3.4], [9, 1], [8, 1], [7, 1], [6, 0.9], [7, 1]];
  const tw = rng(9), twigs = [], tips = [];
  limbs.forEach((segs, i) => segs.forEach((sg) => {
    for (let k = 1; k < 5; k++) {
      const t = 0.15 + k * 0.2 + tw() * 0.08, p2 = bez(sg, t), a = (tw() < 0.5 ? -1 : 1) * (0.5 + tw() * 0.9) + (i === 0 ? 0.3 : 0), l = 16 + tw() * 30, q = [p2[0] + Math.cos(a) * l, p2[1] + Math.sin(a) * l];
      twigs.push(taper([[p2, [p2[0] + (q[0] - p2[0]) * 0.35, p2[1] + (q[1] - p2[1]) * 0.35], [p2[0] + (q[0] - p2[0]) * 0.7, p2[1] + (q[1] - p2[1]) * 0.7], q]], 2.2, 0.5, 0.2));
      tips.push(q, p2);
    }
  }));
  limbs.forEach((segs) => tips.push(segs[segs.length - 1][3]));
  const fr = rng(31), pick = (l) => l[Math.floor(fr() * l.length)];
  const BLOOM = {
    plum: { c: ["#fbf6f2", "#f6dfe4", "#f3cdd6"], heart: "#c8506a", leaf: null, n: 0.8 },
    sakura: { c: ["#f6cdd5", "#f1b3c0", "#fbe4e8", "#eaa0b2"], heart: "#c8506a", leaf: null, n: 0.9 },
    summer: { c: ["#fbf8f0", "#f6f3e8"], heart: "#d8b04a", leaf: ["#6f9a5a", "#86ad6a", "#5a8a52"], n: 0.85 },
    autumn: { c: null, heart: null, leaf: ["#c8432b", "#e08a2e", "#e9b23a", "#b8322a"], n: 0.85, maple: true },
    winter: { c: null, heart: null, leaf: null, n: 0.4, buds: "#b8323a" },
    cool: { c: null, heart: null, leaf: null, n: 0.45, buds: "#8a6a3a" },
    spring: { c: ["#e5532a", "#ef6a2c", "#f28a35"], heart: "#5a2a1a", leaf: null, n: 0.85, beak: true },
    hot: { c: ["#f2c230", "#e9b020", "#f6d24a"], heart: null, leaf: ["#6f9a4a", "#86ad5a"], n: 0.85, chain: true },
    monsoon: { c: null, heart: null, leaf: ["#3f7a4a", "#5a9a52", "#4f8a4a"], n: 0.95, drops: true },
    postmonsoon: { c: ["#fbf8f0", "#f6f1e4"], heart: "#ef8a2a", leaf: ["#6f9a5a", "#5a8a52"], n: 0.85 }
  }[season2];
  let flw = "", leaves = "", buds = "", drops = "";
  const bloomAt = [];
  const leaf = (x, y, len, w, a, col) => {
    const ca = Math.cos(a), sa = Math.sin(a), mx = x + ca * len * 0.45, my = y + sa * len * 0.45;
    return '<path d="M' + f1(x) + "," + f1(y) + " Q" + f1(mx - sa * w) + "," + f1(my + ca * w) + " " + f1(x + ca * len) + "," + f1(y + sa * len) + " Q" + f1(mx + sa * w) + "," + f1(my - ca * w) + " " + f1(x) + "," + f1(y) + ' Z" fill="' + col + '" opacity="' + (0.75 + fr() * 0.25).toFixed(2) + '"/>';
  };
  const flower = (x, y, r, col) => {
    const a0 = fr() * 72;
    let s = "";
    for (let p2 = 0; p2 < 5; p2++) {
      const a = (a0 + p2 * 72) * Math.PI / 180;
      s += '<ellipse cx="' + f1(x + Math.cos(a) * r * 0.5) + '" cy="' + f1(y + Math.sin(a) * r * 0.5) + '" rx="' + f1(r * 0.42) + '" ry="' + f1(r * 0.38) + '"/>';
    }
    flw += '<g fill="' + col + '" opacity="' + (0.8 + fr() * 0.2).toFixed(2) + '">' + s + "</g>";
    if (BLOOM.heart) flw += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r * 0.14) + '" fill="' + S(BLOOM.heart) + '" opacity=".7"/>';
  };
  tips.forEach(([x, y]) => {
    if (fr() > BLOOM.n * (sky === "snow" ? 0.6 : 1)) return;
    const j = () => (fr() - 0.5) * 20;
    if (BLOOM.buds) {
      buds += '<circle cx="' + f1(x + j() * 0.4) + '" cy="' + f1(y + j() * 0.4) + '" r="' + f1(1.6 + fr() * 1.5) + '" fill="' + S(BLOOM.buds) + '"/>';
      return;
    }
    bloomAt.push([x, y]);
    if (BLOOM.leaf) for (let k = 0; k < (BLOOM.maple ? 0 : 1 + Math.floor(fr() * 3)); k++) {
      const a = 0.4 + fr() * 2.4, len = 13 + fr() * 14;
      leaves += leaf(x + j() * 0.4, y + j() * 0.4, len, 3.5 + fr() * 3, a, S(pick(BLOOM.leaf)));
      if (BLOOM.drops && fr() < 0.5) drops += '<circle cx="' + f1(x + Math.cos(a) * len) + '" cy="' + f1(y + Math.sin(a) * len + 3) + '" r="' + f1(1.6 + fr() * 1.3) + '" fill="#fbfaf6" stroke="' + C("deep") + '" stroke-width=".5" opacity=".9"/>';
    }
    if (BLOOM.maple) {
      for (let k = 0; k < 1 + Math.floor(fr() * 3); k++) flw += '<path d="' + MAPLE_D + '" transform="translate(' + f1(x + j()) + " " + f1(y + j() * 0.8) + ") rotate(" + Math.round(fr() * 360) + ") scale(" + (0.9 + fr() * 0.7).toFixed(2) + ')" fill="' + S(pick(BLOOM.leaf)) + '" opacity="' + (0.8 + fr() * 0.2).toFixed(2) + '"/>';
      return;
    }
    if (BLOOM.beak) {
      const n = 3 + Math.floor(fr() * 3), a0 = 1.2 + (fr() - 0.5) * 0.8;
      for (let k = 0; k < n; k++) {
        const a = a0 + (k - n / 2) * 0.45, len = 12 + fr() * 8, c = Math.cos(a), sn = Math.sin(a), w = len * 0.24, mx = x + c * len * 0.5 - sn * len * 0.42, my = y + sn * len * 0.5 + c * len * 0.42;
        flw += '<path d="M' + f1(x - sn * w) + "," + f1(y + c * w) + " Q" + f1(mx) + "," + f1(my) + " " + f1(x + c * len) + "," + f1(y + sn * len) + " Q" + f1(mx + sn * w * 0.4) + "," + f1(my - c * w * 0.4) + " " + f1(x + sn * w) + "," + f1(y - c * w) + ' Z" fill="' + S(pick(BLOOM.c)) + '" opacity=".9"/>';
      }
      return;
    }
    if (BLOOM.chain) {
      const n = 5 + Math.floor(fr() * 5);
      for (let k = 0; k < n; k++) flower(x + Math.sin(k * 0.9) * 2, y + k * 6, 3.4 + fr() * 1.6 - k * 0.15, S(pick(BLOOM.c)));
      return;
    }
    if (BLOOM.c) for (let k = 0; k < 1 + Math.floor(fr() * 3); k++) flower(x + j(), y + (fr() - 0.5) * 16, (season2 === "summer" || season2 === "postmonsoon" ? 4 : 6) + fr() * 6, S(pick(BLOOM.c)));
  });
  const limbC = mix(C("ink"), "#5a4a42", night ? 0.1 : 0.3);
  branchL.push('<g transform="translate(0 ' + BT + ") scale(" + BS + ')">');
  branchL.push('<g fill="' + limbC + '" filter="url(#wc)">' + limbs.map((s, i) => '<path d="' + taper(s, widths[i][0], widths[i][1], i ? 0.35 : 0.5) + '"/>').join("") + twigs.map((d) => '<path d="' + d + '"/>').join("") + "</g>");
  branchL.push('<g filter="url(#brush)">' + leaves + flw + buds + "</g>" + drops);
  if (sky === "snow" || season2 === "winter") branchL.push('<g fill="#fbfaf6" filter="url(#soft)" opacity="' + (sky === "snow" ? 0.95 : 0.6) + '">' + limbs.slice(0, 4).map((s, i) => '<path transform="translate(0 -' + (i ? 3 : 7) + ')" d="' + taper(s, widths[i][0] * 0.4, 0.6, 0.6) + '"/>').join("") + "</g>");
  branchL.push("</g>");
  const skyline = (x) => Math.min(sky0(x), at2(cliff, x), at2(rocks, x), HZ);
  let skyMask = "M -400,-400 L " + (W2 + 400) + ",-400";
  for (let x = W2 + 400; x >= -400; x -= 8) skyMask += " L " + x + "," + f1(skyline(Math.max(-80, Math.min(W2 + 80, x))) + 4);
  skyMask += " Z";
  return {
    skyMask,
    dark: night,
    bg: night ? "#141a32" : C("low"),
    paper: { alpha: night ? 0.6 : 0.36, vignette: night ? "rgba(0,0,0,.35)" : "rgba(107,85,54,.1)" },
    defs: D.list.join(""),
    layers: {
      base: { bbox: [0, 0, W2, H], svg: base.join("") },
      glint: { bbox: [sAt[0] - 120, HZ, 240, H - HZ + 10], svg: glintL.join(""), key: night ? "m" + moon.bucket : "" },
      sun: { bbox: [sAt[0] - R * 1.6, sAt[1] - R * 1.6, R * 3.2, R * 3.2], svg: sunL.join(""), key: night ? "m" + moon.bucket + (south ? "s" : "") : "" },
      clouds: { bbox: [CX0, -60, CP, 640], svg: cloudsL.join(""), res: 0.6, loop: Math.round(CP / 3.5) },
      mist: { bbox: [MX0, HZ - 160, MP, 220], svg: mistL.join(""), res: 0.5, loop: Math.round(MP / 6) },
      near: { bbox: [-80, 60, 520, H - 60], svg: nearL.join("") },
      near2: { bbox: [RX - 120, 380, W2 - RX + 240, H - 380], svg: near2L.join("") },
      boat: { bbox: [BX - 100, BY - 64, 200, 140], svg: boatL.join(""), pivot: [BX, BY] },
      rod: { bbox: [BX - 100, BY - 80, 90, 140], svg: rodL.join("") },
      mist2: { bbox: [MX0, HZ - 20, MP, 160], svg: mist2L.join(""), res: 0.5, loop: Math.round(MP / 4), dir: -1 },
      branch: { bbox: [-100 * BS, -20 * BS + BT, 820 * BS, 360 * BS], svg: branchL.join(""), pivot: bt([-60, 40]) }
    },
    anchors: {
      water: [440, HZ + 14, Math.min(W2 - 600, 1e3 + cx), 880],
      line: null,
      lantern: lantern ? [BX + 52, BY - 14] : null,
      tips: bloomAt.map(bt),
      birds: [640 + cx, 300],
      lights: night ? [[PX, PY - 60]] : [],
      stars: stars.slice(0, 40),
      fireflies: [380, 600, W2 - 900, 220]
    },
    // a drop of the season's pigment blooms where you click; rings follow the pointer over the lake; cranes cross; the
    // waterfall falls; the boatman poles his boat slowly along
    magic: {
      drop: { winter: ["#3b5b86", "#5a6a86"], plum: ["#b8436a", "#3b6b66"], sakura: ["#d0607e", "#5a8f80"], summer: ["#3f8a6a", "#2e6e80"], autumn: ["#c0602a", "#b8862a"], cool: ["#5a6a86", "#c8a03a"], spring: ["#e0662a", "#c8a83a"], hot: ["#d8a02c", "#3f8a6a"], monsoon: ["#2e7a5a", "#3a6a9a"], postmonsoon: ["#e88a1a", "#3b6b66"] }[season2] || ["#3b6b66"],
      strength: 0.7,
      ripples: true,
      cranes: true,
      glitter: !covered,
      falls: [[FALL[0], FALL[1] + 4, FALL[2] - 2, FALL[3] * 1.4]],
      angler: { pivot: [BX, BY], hands: HANDS, tip: POLE_END, water: [BX - 60, BY + 6], drift: 60, period: 210, line: false, col: ink }
    },
    puppets: ["boat", "rod"],
    sun: { at: sAt, path, glow, glintFade: { dawn: (u) => Math.min(1, Math.max(0, (u - 0.42) / 0.25)), dusk: (u) => Math.min(1, Math.max(0, (0.82 - u) / 0.25)) }[time] },
    light: { golden: { max: 0.5 } },
    palette: {
      rain: night ? "#b9c3dc" : "#59606e",
      snow: "#fdfdfb",
      ripple: night ? "#8a96bb" : mix(C("paper"), C("deep"), 0.35),
      bird: C("ink"),
      lantern: C("light"),
      flash: "#f3f4f6",
      fall: night ? "#c8d0e6" : "#ffffff",
      crane: "#fbfaf5",
      petals: (BLOOM.c || BLOOM.leaf || []).map(S),
      petalKind: BLOOM.maple ? "leaf" : BLOOM.c && !BLOOM.chain ? "petal" : "none"
    }
  };
}

// ../out/kit/app/src/themes/wash/theme.js
var theme_default3 = {
  id: "wash",
  name: "Watercolour lake",
  line: "Jade peaks in mist, a waterfall, a pavilion and a boatman",
  kind: "painted",
  sounds: { water: true, falls: true, wild: true, voices: ["bell"] },
  // the waterfall, the lake, birds, a bell from the pavilion
  clock: { font: "Clock Cormorant", weight: 500, track: "0em", size: 1.05 },
  paint: paint3,
  thumb: new URL("./thumb.jpg", new URL("src/themes/wash/theme.js", document.baseURI)).href,
  preview: { query: "time=day&wx=clear&season=summer&u=0.4" }
};

// ../out/kit/app/src/themes/ferroclock/theme.js
var ROOM = { dawn: "#e9d8de", day: "#dce8ec", dusk: "#ecd5c0", night: "#b9c1d3" };
var theme_default4 = {
  id: "ferroclock",
  name: "Ferrofluid clock",
  line: "The time in magnetic liquid; rain falls as drops of it",
  kind: "live",
  tone: () => "dark",
  // the chamber is lit even at night
  sounds: { hum: true, indoor: true, voices: ["drips"] },
  // the magnet's hum, a drip now and then
  paint: ({ time, wx, season: season2 }) => ({
    live: true,
    ownClock: true,
    // the fluid digits stand in for the page's clock
    room: "light",
    // light menus and cards; no fade along the bottom: the shortcuts sit on the black pool, in light lettering
    floor: false,
    floorTone: "light",
    look: { time, wx, season: season2 },
    bg: ROOM[time] || ROOM.day
  }),
  engine: () => import("./engine.js").then((m) => m.FerroClock),
  thumb: new URL("./thumb.jpg", new URL("src/themes/ferroclock/theme.js", document.baseURI)).href,
  still: new URL("./still.jpg", new URL("src/themes/ferroclock/theme.js", document.baseURI)).href,
  // shown instead when WebGL is missing, with the ordinary clock
  preview: { query: "time=dusk&wx=rain&season=autumn&u=0.4&at=2026-10-19T19:42", keepClock: true },
  stillPreview: { query: "time=night&wx=clear&season=autumn&u=0.5" }
};

// ../out/kit/app/src/themes/koi/theme.js
var POND = { dawn: "#34505f", day: "#1a5650", dusk: "#1c3a4c", night: "#081422" };
var theme_default5 = {
  id: "koi",
  name: "Koi pond",
  line: "Koi in rippling water; click to feed them, or click a koi to make it leap",
  kind: "live",
  tone: () => "light",
  sounds: { water: true, voices: ["bubbles", "bamboo"] },
  // a brook bubbling in, a bamboo knocker; animals only when clicked
  clock: { font: "Clock Mincho", weight: 500, track: "0em", size: 0.92 },
  paint: ({ time, wx, season: season2, moon }) => ({
    live: true,
    look: { time, wx, season: season2, moon: { lit: moon?.lit ?? 1, waxing: moon?.waxing ?? true } },
    bg: POND[time] || POND.day
  }),
  engine: () => import("./engine.js").then((m) => m.KoiPond),
  thumb: new URL("./thumb.jpg", new URL("src/themes/koi/theme.js", document.baseURI)).href,
  still: new URL("./still.jpg", new URL("src/themes/koi/theme.js", document.baseURI)).href,
  preview: { query: "time=day&wx=clear&season=summer&u=0.5", scale: 1, clip: { x: 120, y: 75, width: 720, height: 450 } },
  stillPreview: { query: "time=day&wx=clear&season=summer&u=0.5" }
};

// ../out/kit/app/src/themes/sand/theme.js
var BACK = { dawn: "#f8dfd4", day: "#f4f4f0", dusk: "#f0c3ad", night: "#0a1a38" };
var theme_default6 = {
  id: "sand",
  name: "Falling sand",
  line: "Sand falls onto great coloured dunes; each minute crumbles to dust and the next one gathers",
  kind: "live",
  tone: (time) => time === "night" ? "light" : "dark",
  sounds: { hiss: true },
  // sand hissing as it falls; the pouring comes from the engine
  paint: ({ time, wx, season: season2 }) => ({
    live: true,
    ownClock: true,
    // the sand figures stand in for the page's clock
    room: time === "night" ? "dark" : "light",
    floor: false,
    // the bottom row sits on the nearest dune, which is deep enough for light lettering
    floorTone: "light",
    look: { time, wx, season: season2 },
    bg: BACK[time] || BACK.day
  }),
  engine: () => import("./engine.js").then((m) => m.FallingSand),
  thumb: new URL("./thumb.jpg", new URL("src/themes/sand/theme.js", document.baseURI)).href,
  still: new URL("./still.jpg", new URL("src/themes/sand/theme.js", document.baseURI)).href,
  // shown instead when WebGL is missing, with the ordinary clock
  preview: { query: "time=day&wx=clear&season=hot&u=0.4", keepClock: true },
  stillPreview: { query: "time=day&wx=clear&season=hot&u=0.4" }
};

// ../out/kit/app/src/themes/paper/theme.js
var FRAME = { dawn: "#f4e9e4", day: "#f5f0e6", dusk: "#f6e6da", night: "#1c2646" };
var theme_default7 = {
  id: "paper",
  name: "Paper lighthouse",
  line: "A cut-paper coast; the lighthouse sweeps its beam at night",
  kind: "live",
  tone: (time) => time === "night" ? "light" : "dark",
  sounds: { sea: true, wild: true, voices: ["gulls", "foghorn"] },
  // surf, gulls, and the foghorn in fog
  clock: { font: "Clock Jost", weight: 300, track: "0em" },
  // the frame of the shadow box carries the top bar and the shortcuts, so they need no fade behind them
  paint: ({ time, wx, season: season2 }) => ({ live: true, room: time === "night" ? "dark" : "light", floor: false, look: { time, wx, season: season2 }, bg: FRAME[time] || FRAME.day }),
  engine: () => import("./engine.js").then((m) => m.PaperCoast),
  thumb: new URL("./thumb.jpg", new URL("src/themes/paper/theme.js", document.baseURI)).href,
  preview: { query: "time=dusk&wx=clear&season=summer&u=0.5" }
};

// ../out/kit/app/src/themes/plush/theme.js
var SKY = { dawn: "#f1c9b4", day: "#97cae5", dusk: "#e7a889", night: "#222d51" };
var WATER = /* @__PURE__ */ new Set(["winter", "hot", "monsoon"]);
var theme_default8 = {
  id: "plush",
  name: "Knitted world",
  line: "Woolly animals in a land knitted stitch by stitch, new each season; click one and it answers",
  kind: "live",
  tone: (time) => time === "night" ? "light" : "dark",
  // a music box now and then, over the land's own air; the animals are heard when they are clicked (engine.js), not before
  sounds: { leaves: true, voices: ["musicbox"] },
  soundsFor: ({ season: season2 }) => WATER.has(season2) ? { water: true, voices: ["musicbox"] } : { leaves: true, voices: ["musicbox"] },
  clock: { font: "Clock Fredoka", weight: 500, track: "0em", size: 0.95 },
  paint: ({ time, wx, season: season2 }) => ({
    live: true,
    look: { time, wx, season: season2 },
    bg: SKY[time] || SKY.day,
    floor: false
    // the ground is quiet enough under the bottom row
  }),
  engine: () => import("./engine.js").then((m) => m.KnittedWorld),
  thumb: new URL("./thumb.jpg", new URL("src/themes/plush/theme.js", document.baseURI)).href,
  preview: { query: "time=day&wx=clear&season=autumn&u=0.5" }
};

// ../out/kit/app/src/themes/dotcity/theme.js
var BG = { dawn: "#f3ede7", day: "#f4f3ef", dusk: "#f1e5de", night: "#0b0d13" };
var theme_default9 = {
  id: "dotcity",
  name: "Dot city",
  line: "A city of dots rolls by as a little car drives through; click the road to hop, the sky for fireworks",
  kind: "live",
  tone: (time) => time === "night" ? "light" : "dark",
  sounds: { city: true },
  // traffic far off, a horn now and then
  clock: { font: "Clock Doto", weight: 800, track: ".02em", size: 0.92 },
  paint: ({ time, wx, season: season2, moon, south }) => ({
    live: true,
    look: { time, wx, season: season2, moon, south },
    bg: BG[time] || BG.day,
    floor: false
    // the road's loose dots are quiet enough under the bottom row
  }),
  engine: () => import("./engine.js").then((m) => m.DotCity),
  thumb: new URL("./thumb.jpg", new URL("src/themes/dotcity/theme.js", document.baseURI)).href,
  preview: { query: "time=night&wx=clear&season=autumn&u=0.55" }
};

// ../out/kit/app/src/themes/tinycity/theme.js
var BG2 = { dawn: "#e9dfe6", day: "#eceef2", dusk: "#e2ccd2", night: "#0b0c10" };
var theme_default10 = {
  id: "tinycity",
  name: "Tiny city",
  line: "A model town with the time in its swimming pools; click a building to pour colour over it",
  kind: "live",
  tone: (time) => time === "night" ? "light" : "dark",
  sounds: { city: true, water: true },
  // traffic far off and the pools lapping; whatever you click answers
  clock: { font: "Clock Fredoka", weight: 500, track: ".02em", size: 0.9 },
  paint: ({ time, wx, season: season2, moon }) => ({
    live: true,
    ownClock: true,
    look: { time, wx, season: season2, moon },
    bg: BG2[time] || BG2.day
  }),
  engine: () => import("./engine.js").then((m) => m.TinyCity),
  thumb: new URL("./thumb.jpg", new URL("src/themes/tinycity/theme.js", document.baseURI)).href,
  still: new URL("./still.jpg", new URL("src/themes/tinycity/theme.js", document.baseURI)).href,
  preview: { query: "time=day&wx=clear&season=summer&u=0.7&at=2026-07-10T10:08", keepClock: true },
  stillPreview: { query: "time=day&wx=clear&season=summer&u=0.7" }
};

// ../out/kit/app/src/themes/silhouette/palettes.js
var LAND_OF = { summer: "savanna", hot: "savanna", monsoon: "jungle", postmonsoon: "forest", autumn: "forest", winter: "alpine", cool: "alpine", plum: "blossom", sakura: "blossom", spring: "blossom" };
var p = (sky, hills, ink, sun2, leaf) => ({ sky: sky.split(" "), hills: hills.split(" "), ink, sun: sun2, leaf });
var PALETTES2 = {
  // summer: dry gold grass and red earth
  summer: {
    dawn: p("#e58f86 #f6b48c #ffe2b0", "#eda588 #d9807a #a9586b", "#341b33", "#fff1d0", "#b9606a"),
    day: p("#f0a63f #f7c766 #fdeab0", "#eeb35f #dc8644 #a9552f", "#3d1c17", "#fffae2", "#b9622f"),
    dusk: p("#5b2a63 #c8415a #ff9a4d", "#d9604f #a13553 #5f2149", "#1f0c22", "#ffdf9a", "#7d2549"),
    night: p("#0c1a3a #1d3c66 #4a7d92", "#3c6a86 #274c6d #172f4e", "#070f20", "#f6e6bd", "#1c3a5a")
  },
  // the hot months: scorched, the sky white with heat above a red land
  hot: {
    dawn: p("#dd7469 #f3a07a #ffdba8", "#e8947a #cc6a62 #934350", "#311526", "#fff0cf", "#a04d52"),
    day: p("#e9793f #f4a658 #fde0a2", "#ea9a58 #cf6538 #953a2a", "#381413", "#fff8df", "#a6452b"),
    dusk: p("#4f1f4d #b92e45 #ff8440", "#ce4a40 #922844 #54183a", "#1c081a", "#ffd588", "#701c3b"),
    night: p("#141737 #34315f #7a6284", "#635579 #423c65 #272649", "#0a0a1c", "#f7dfb4", "#33305a")
  },
  // the monsoon: washed greens, wet and layered
  monsoon: {
    dawn: p("#86b7a8 #b9d5b4 #f3ebc6", "#9cc4ad #68a08e #38736c", "#0f3034", "#fff7dc", "#4b8a74"),
    day: p("#79bfa6 #a9d9b0 #eef5cb", "#8fcaa6 #55a285 #2a7362", "#0c3230", "#fffde6", "#3c8a68"),
    dusk: p("#1d4a5e #3f8581 #e9c98c", "#5f988a #336f70 #1c4a53", "#081f28", "#fff0bd", "#2a6262"),
    night: p("#061d29 #104048 #2f7a70", "#276a66 #17484d #0d3039", "#041218", "#e9efc9", "#143f43")
  },
  // after the rains: ripe gold-green
  postmonsoon: {
    dawn: p("#d99b80 #efc38f #fdebc0", "#d9b083 #ae8766 #75594f", "#2c211f", "#fff5d8", "#a36a45"),
    day: p("#c9b54e #e5cf73 #faf2be", "#cfc067 #98994a #5e6b36", "#1f2a1a", "#fffce0", "#b98b34"),
    dusk: p("#48355f #b4536a #f9b05e", "#c26f5e #854a5b #4c2f48", "#1a1022", "#ffe5a4", "#8f4a41"),
    night: p("#0b1d30 #1b4252 #4b8078", "#3c6d6c #264c55 #15303d", "#07131b", "#f3eac2", "#234a4c")
  },
  // autumn: rust and ember
  autumn: {
    dawn: p("#c9788c #ec9f8b #ffd9ac", "#da8f86 #b2606f #773a58", "#2a142c", "#fff0d2", "#c4584f"),
    day: p("#e08a45 #f2b264 #fde6b4", "#e3a161 #c06c41 #7f3f30", "#2f1719", "#fff8de", "#c94f2c"),
    dusk: p("#4a1f4f #c4324f #ff8f5a", "#d54a55 #962b4d #561c40", "#1d0a1e", "#ffd9a0", "#b02d3f"),
    night: p("#141a35 #2f3b63 #6b6f91", "#565d84 #3a4168 #232949", "#0a0d1d", "#f4e3bd", "#4c3a5f")
  },
  // winter: ice blue, snow on the peaks and the trees
  winter: {
    dawn: p("#a08fc4 #e0a9c2 #ffe0cf", "#c9a3c6 #9a83b4 #60598f", "#201d3f", "#fff5ea", "#7d6fa4"),
    day: p("#5fa8dc #9dd0ee #eaf7fb", "#a2cde6 #669fcb #366b9f", "#0f2547", "#ffffff", "#4a82b4"),
    dusk: p("#33306b #875a9b #f8a998", "#a271a3 #6a4c8c #3c3167", "#13112e", "#ffe4c4", "#524079"),
    night: p("#081531 #17345f #4a7ba6", "#3f6c98 #264a77 #152e54", "#060d20", "#f1f3f5", "#1f3f6a")
  },
  // India's cool months: violet hills in the morning haze, the snows behind them
  cool: {
    dawn: p("#b48ab0 #eaa9a6 #ffe3c2", "#d2a1ae #a37c9c #68557d", "#251b38", "#fff4dc", "#856489"),
    day: p("#7da7c9 #b6cfd8 #f7eed8", "#a9c3cf #7696ad #456681", "#172a40", "#fffdf0", "#567d92"),
    dusk: p("#3a2f66 #a2517f #ffa877", "#b9637f #794272 #432b57", "#160f2a", "#ffe0ad", "#613363"),
    night: p("#0b1533 #22365f #5d7a9c", "#4c698f #31496f #1c2d4d", "#080d1e", "#f4ebd2", "#293f65")
  },
  // plum blossom: the last of the cold, mauve
  plum: {
    dawn: p("#b77ea6 #e9a3b4 #ffe1d3", "#d295b2 #a56a98 #6b4275", "#271433", "#fff3e6", "#d5608f"),
    day: p("#c58bc0 #e9b5cd #fdebe6", "#d5a0c6 #a870aa #6c4384", "#29163c", "#fffaf2", "#cf5b93"),
    dusk: p("#432461 #a83d81 #ff9a8b", "#bd5086 #7e3275 #47205a", "#190b29", "#ffddb8", "#b23a78"),
    night: p("#120f36 #302860 #786198", "#5d4c84 #40336b #261f4b", "#0b081e", "#f7e6df", "#6c3f7c")
  },
  // cherry blossom: pink over pink
  sakura: {
    dawn: p("#e58aa5 #f9b3b4 #ffe8d2", "#ee9eb0 #cb6f97 #8b4279", "#331639", "#fff6e4", "#f0769f"),
    day: p("#f08bb0 #f9b7c8 #fff0ea", "#f2a4be #cd6b9f #873f84", "#30143d", "#fffaf2", "#ee6c9c"),
    dusk: p("#54256b #c43c80 #ff9d85", "#d65384 #933177 #51205d", "#1c0b2b", "#ffe0b4", "#d43f7d"),
    night: p("#160f3c #3d2769 #93639f", "#74488b #4d3272 #2d2050", "#0d0820", "#fbe7df", "#8b4286")
  },
  // spring: new leaf, lime against the light
  spring: {
    dawn: p("#e3a07f #f3cc8e #fdf3c4", "#cfc487 #8fa968 #4d7750", "#13302b", "#fffadb", "#e09a5a"),
    day: p("#93c83f #c0dd62 #f5f8c0", "#a9d05c #66a848 #2f7241", "#0f3029", "#feffe2", "#e3a63a"),
    dusk: p("#3b3a63 #b65b62 #fbb967", "#a77b58 #5f6550 #2f4643", "#0e1f23", "#ffeaab", "#b5653f"),
    night: p("#07202b #13474a #46866d", "#357163 #1e4f4e #113439", "#05141a", "#f0f2c8", "#2c5c50")
  }
};
var paletteOf = (season2, time) => (PALETTES2[season2] || PALETTES2.summer)[time] || PALETTES2.summer.day;

// ../out/kit/app/src/themes/silhouette/theme.js
var SOUNDS = {
  savanna: { grass: true },
  jungle: { leaves: true, water: true, voices: ["drips"] },
  forest: { leaves: true, water: true },
  alpine: { water: true },
  blossom: { leaves: true, water: true }
};
var theme_default11 = {
  id: "silhouette",
  name: "Silhouettes",
  line: "Animals in silhouette under a big sun, in a land that changes with the season; click one and it answers",
  kind: "live",
  tone: (time) => time === "night" || time === "dusk" ? "light" : "dark",
  sounds: SOUNDS.savanna,
  soundsFor: ({ season: season2 }) => SOUNDS[LAND_OF[season2]] || SOUNDS.savanna,
  clock: { font: "Clock Jost", weight: 300, track: "0em" },
  paint: ({ time, wx, season: season2, moon, south }) => ({
    live: true,
    look: { time, wx, season: season2, moon, south },
    bg: paletteOf(season2, time).sky[1],
    floor: false,
    floorTone: "light"
    // the bottom row stands on the dark ground
  }),
  engine: () => import("./engine.js").then((m) => m.Silhouettes),
  thumb: new URL("./thumb.jpg", new URL("src/themes/silhouette/theme.js", document.baseURI)).href,
  preview: { query: "time=dusk&wx=clear&season=autumn&u=0.4" }
};

// ../out/kit/app/src/themes/shadow/theme.js
var BG3 = { dawn: "#cbbcb8", day: "#d1cabf", dusk: "#bfa89c", night: "#30333f" };
var theme_default12 = {
  id: "shadow",
  name: "Shadow wall",
  line: "Sunlight through a window on a plaster wall, a branch's shadow swaying in it; click for a gust",
  kind: "live",
  tone: (time) => time === "night" ? "light" : "dark",
  sounds: { wild: true, muffled: true, voices: ["tick"] },
  // a quiet room: birds through the window, a clock ticking
  clock: { font: "Clock Cormorant", weight: 500, track: "0em", size: 1.05 },
  paint: ({ time, wx, season: season2, moon }) => ({
    live: true,
    look: { time, wx, season: season2, moon },
    bg: BG3[time] || BG3.day,
    floor: false
  }),
  engine: () => import("./engine.js").then((m) => m.ShadowWall),
  thumb: new URL("./thumb.jpg", new URL("src/themes/shadow/theme.js", document.baseURI)).href,
  preview: { query: "time=day&wx=clear&season=summer&u=0.35" }
};

// ../out/kit/app/src/themes/glass/theme.js
var BG4 = { dawn: "#f6d3cb", day: "#d6e6f1", dusk: "#b9688f", night: "#18204f" };
var theme_default13 = {
  id: "glass",
  name: "Glass garden",
  line: "Flowers, fruit and birds blown from molten glass, new each season; click a fruit and see what it does",
  kind: "live",
  tone: (time) => time === "night" || time === "dusk" ? "light" : "dark",
  sounds: { indoor: true, voices: ["chimes"] },
  // the weather, and glass chimes, more when it blows; its creatures are heard when clicked
  clock: { font: "Clock Jost", weight: 300, track: "-.01em" },
  paint: ({ time, wx, season: season2, moon, south }) => ({
    live: true,
    look: { time, wx, season: season2, moon, south },
    bg: BG4[time] || BG4.day,
    floor: false
  }),
  engine: () => import("./engine.js").then((m) => m.GlassGarden),
  thumb: new URL("./thumb.jpg", new URL("src/themes/glass/theme.js", document.baseURI)).href,
  preview: { query: "time=day&wx=clear&season=summer&u=0.4" }
};

// ../out/kit/app/src/themes/clay/theme.js
var BG5 = { dawn: "#4a4078", day: "#1f6098", dusk: "#3a2a62", night: "#071026" };
var theme_default14 = {
  id: "clay",
  name: "Ocean of light",
  line: "Whales, jellyfish and a paper boat painted in light; click a whale and it leaps",
  kind: "live",
  tone: () => "light",
  sounds: { sea: true, drone: true },
  // the surf, and a slow hum at night; its animals are heard when clicked
  clock: { font: "Clock Jost", weight: 200, track: ".01em", size: 0.92 },
  paint: ({ time, wx, season: season2, moon, south }) => ({
    live: true,
    look: { time, wx, season: season2, moon, south },
    bg: BG5[time] || BG5.night,
    room: "dark",
    floor: false
  }),
  engine: () => import("./engine.js").then((m) => m.LightOcean),
  thumb: new URL("./thumb.jpg", new URL("src/themes/clay/theme.js", document.baseURI)).href,
  still: new URL("./still.jpg", new URL("src/themes/clay/theme.js", document.baseURI)).href,
  preview: { query: "time=night&wx=clear&season=summer&u=0.4" },
  stillPreview: { query: "time=night&wx=clear&season=summer&u=0.4" }
};

// ../out/kit/app/src/themes/lowpoly/theme.js
var BG6 = { dawn: "#e2a2b6", day: "#7cbcec", dusk: "#c0567c", night: "#152150" };
var theme_default15 = {
  id: "lowpoly",
  name: "Poly forest",
  line: "A forest cut into polygons, its animals going about their lives; click one and it answers",
  kind: "live",
  tone: (time) => time === "night" || time === "dusk" ? "light" : "dark",
  sounds: { wild: true, leaves: true, voices: ["woodpecker"] },
  // the forest: leaves rustling, a woodpecker, birds by day, an owl at night
  clock: { font: "Clock Chakra Petch", weight: 500, track: "0em", size: 0.95 },
  paint: ({ time, wx, season: season2, moon, south }) => ({
    live: true,
    look: { time, wx, season: season2, moon, south },
    bg: BG6[time] || BG6.day,
    floor: false
  }),
  engine: () => import("./engine.js").then((m) => m.LowPoly),
  thumb: new URL("./thumb.jpg", new URL("src/themes/lowpoly/theme.js", document.baseURI)).href,
  preview: { query: "time=dusk&wx=clear&season=autumn&u=0.4" }
};

// ../out/kit/app/src/themes/rangoli/theme.js
var BG7 = { dawn: "#74303f", day: "#8c3923", dusk: "#4f2140", night: "#1d1b35" };
var theme_default16 = {
  id: "rangoli",
  name: "Rangoli village",
  line: "An old Indian village in rangoli powders: the well, the fields, bullock carts, a peacock; lamps and a dance by night",
  kind: "live",
  tone: () => "light",
  // bright powders on a dark floor, at every hour
  sounds: { wild: true, voices: ["rooster", "cowbell", "peacock", "drum", "flute"] },
  // a rooster at dawn, cowbells and a peacock by day, the dance's drum and flute at night
  clock: { font: "Clock Amatic", weight: 700, track: ".02em", size: 1.22 },
  paint: ({ time, wx, season: season2, moon, south }) => ({
    live: true,
    look: { time, wx, season: season2, moon, south },
    bg: BG7[time] || BG7.day,
    floor: false
  }),
  engine: () => import("./engine.js").then((m) => m.Rangoli),
  thumb: new URL("./thumb.jpg", new URL("src/themes/rangoli/theme.js", document.baseURI)).href,
  preview: { query: "time=day&wx=clear&season=autumn&u=0.4" }
};

// ../out/kit/app/src/themes/cozy/theme.js
var BG8 = { dawn: "#e2cbbd", day: "#e6d3bf", dusk: "#cfa08c", night: "#3a3346" };
var theme_default17 = {
  id: "cozy",
  name: "Cozy room",
  line: "A desk by a window onto the real weather, a lamp, a steaming mug and a sleeping cat; click them",
  kind: "live",
  tone: (time) => time === "night" ? "light" : "dark",
  sounds: { indoor: true, vinyl: true, voices: ["tick", "keys"] },
  // a record's crackle, a clock ticking, a few soft chords; the weather muffled through the glass
  clock: { font: "Clock Fraunces", weight: 400, track: "-.01em", size: 0.95 },
  paint: ({ time, wx, season: season2, moon, south }) => ({
    live: true,
    look: { time, wx, season: season2, moon, south },
    bg: BG8[time] || BG8.day,
    floor: false,
    room: time === "night" ? "dark" : "light"
  }),
  engine: () => import("./engine.js").then((m) => m.CozyRoom),
  thumb: new URL("./thumb.jpg", new URL("src/themes/cozy/theme.js", document.baseURI)).href,
  preview: { query: "time=dusk&wx=rain&season=autumn&u=0.4" }
};

// ../out/kit/app/src/themes/sky/theme.js
var BG9 = { dawn: "#2a2f5e", day: "#79b2e8", dusk: "#262a5a", night: "#060a1a" };
var theme_default18 = {
  id: "sky",
  name: "Night sky",
  line: "The real sky over you, now: stars, planets, the moon, meteors in shower nights; click a star to name it",
  kind: "live",
  tone: (time) => time === "day" ? "dark" : "light",
  sounds: { wild: true, drone: true },
  // a hillside: crickets and an owl, and a slow hum of the night
  clock: { font: "Clock Jost", weight: 200, track: ".01em", size: 1.02 },
  paint: ({ time, wx, season: season2, moon, south, lat, lon, at: at2 }) => ({
    live: true,
    look: { time, wx, season: season2, moon, south, lat, lon, at: at2 },
    bg: BG9[time] || BG9.night,
    floor: false
  }),
  engine: () => import("./engine.js").then((m) => m.NightSky),
  thumb: new URL("./thumb.jpg", new URL("src/themes/sky/theme.js", document.baseURI)).href,
  preview: { query: "time=night&wx=clear&season=autumn&u=0.4" }
};

// ../out/kit/app/src/themes/index.js
var THEMES = [theme_default, theme_default2, theme_default3, theme_default5, theme_default7, theme_default6, theme_default4, theme_default8, theme_default9, theme_default10, theme_default11, theme_default12, theme_default13, theme_default14, theme_default15, theme_default16, theme_default17, theme_default18];
var DEFAULT_THEME = THEMES[0].id;

// ../out/js/score.js
var LOUD = 0.8;
var mood = (id, time, season2, wx = "clear") => {
  const t = THEMES.find((q) => q.id === id);
  return { wx, time, season: season2, sounds: t.soundsFor?.({ season: season2 }) || t.sounds };
};
var Score = class {
  constructor({ time, season: season2 }) {
    this.on = false;
    this.part = "hero";
    this.engine = null;
    this.scene = null;
    this.timers = [];
    this.PARTS = {
      hero: { mood: mood("clay", time, season2) },
      stag: { mood: mood("silhouette", "dusk", "autumn"), cues: [[0.2, "ting", 0.5], [1.6, "stag", 0.45, 0.8]] },
      dragon: { mood: mood("plush", "day", "autumn"), cues: [[0.2, "ting", 0.4], [1, "gust", 0.5], [3.4, "flutter", 0.6]] },
      koidragon: { mood: mood("koi", "night", "summer"), cues: [[0.2, "ting", 0.5], [1.2, "wash", 0.4], [3.4, "plop", 0.6]] },
      tornado: { mood: mood("sand", "day", "summer", "dust"), cues: [[0, "gust", 0.7], [1.8, "gust", 0.6], [3.8, "gust", 0.75]] },
      skywhale: { mood: mood("plush", "night", "winter"), cues: [[0.2, "ting", 0.5], [1.2, "whale", 0.5, 0.9]] },
      tonight: { mood: mood("silhouette", time, season2) },
      blank: { quiet: true },
      tab: {},
      // whatever the tab itself asks for
      golden: { mood: mood("clay", "night", "summer"), cues: [[0.6, "whale", 0.4, 1], [6, "calf", 0.65, 0.8]] }
    };
  }
  /** Must first be called from a click: browsers keep a page silent until then. */
  turn(on) {
    this.on = on;
    if (on && !this.engine) this.engine = new Ambience();
    this.play(on);
  }
  /** The part of the page now on screen. */
  at(part) {
    if (part === this.part) return;
    this.part = part;
    if (this.on) this.play(true);
  }
  play(arriving) {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    if (!this.engine) return;
    const p2 = this.PARTS[this.part], now = this.part === "tab" ? this.scene : p2.mood;
    this.engine.set(this.on, p2.quiet ? 0 : LOUD);
    if (!this.on) return;
    if (now) this.engine.update(now);
    if (arriving) for (const [s, ...cue] of p2.cues || []) this.timers.push(setTimeout(() => this.engine.cue(...cue), s * 1e3 + 250));
  }
  /** The running tab's own mood, heard while it is on screen. */
  tab(m) {
    this.scene = m;
    if (this.on && this.part === "tab") this.engine.update(m);
  }
  cue(name, pan, level, from = "hero") {
    if (this.on && this.part === from) this.engine.cue(name, pan, level);
  }
  thunder(from) {
    if (this.on && this.part === from) this.engine.thunder();
  }
};

// ../out/kit/app/src/sun.js
var RAD = Math.PI / 180;
var J1970 = 24405875e-1;
var J2000 = 2451545;
var DAY_MS = 864e5;
var toJulian = (date) => date.getTime() / DAY_MS + J1970;
var fromJulian = (j) => new Date((j - J1970) * DAY_MS);
function sunTimes(date, lat, lon) {
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const n = Math.round(toJulian(noon) - J2000 - 9e-4 + lon / 360);
  const jStar = n - lon / 360;
  const M = (357.5291 + 0.98560028 * jStar) % 360;
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 3e-4 * Math.sin(3 * M * RAD);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const jTransit = J2000 + jStar + 53e-4 * Math.sin(M * RAD) - 69e-4 * Math.sin(2 * lambda * RAD);
  const sinDec = Math.sin(lambda * RAD) * Math.sin(23.4397 * RAD);
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosW = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinDec) / (Math.cos(lat * RAD) * cosDec);
  if (cosW < -1) return { sunrise: null, sunset: null, polar: "day" };
  if (cosW > 1) return { sunrise: null, sunset: null, polar: "night" };
  const w = Math.acos(cosW) / RAD;
  return { sunrise: fromJulian(jTransit - w / 360), sunset: fromJulian(jTransit + w / 360), polar: null };
}
function sunNear(now, lat, lon) {
  const today2 = sunTimes(now, lat, lon);
  if (today2.polar) return today2;
  let best = today2, gap = Infinity;
  for (const k of [-1, 0, 1]) {
    const s = k ? sunTimes(new Date(now.getTime() + k * DAY_MS), lat, lon) : today2;
    if (s.polar) continue;
    const d = Math.abs((s.sunrise.getTime() + s.sunset.getTime()) / 2 - now.getTime());
    if (d < gap) {
      gap = d;
      best = s;
    }
  }
  return best;
}
var SOUTH = /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Noumea|Apia|Efate|Tahiti)$|^America\/(Argentina|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Lima|Punta_Arenas|Campo_Grande|Cuiaba|Recife|Bahia|Fortaleza|Maceio|Belem)|^Africa\/(Johannesburg|Maputo|Harare|Windhoek|Lusaka|Gaborone|Maseru|Mbabane|Blantyre|Lubumbashi|Luanda)$|^Indian\/(Mauritius|Reunion|Antananarivo|Mayotte)$/;
function guessLocation(date = /* @__PURE__ */ new Date(), zone2 = Intl.DateTimeFormat().resolvedOptions().timeZone || "") {
  return { lat: SOUTH.test(zone2) ? -33 : 35, lon: -date.getTimezoneOffset() / 4, guessed: true };
}

// ../out/kit/app/src/phase.js
var HALF_HOUR = 30 * 6e4;
function phaseAt(now, sun2) {
  if (sun2.polar) return sun2.polar;
  const t = now.getTime(), rise = sun2.sunrise.getTime(), set = sun2.sunset.getTime();
  if (Math.abs(t - rise) <= HALF_HOUR * 1.5) return "dawn";
  if (Math.abs(t - set) <= HALF_HOUR * 1.5) return "dusk";
  return t > rise && t < set ? "day" : "night";
}

// ../out/kit/app/src/season.js
var TEMPERATE = ["winter", "plum", "sakura", "summer", "autumn"];
var INDIAN = ["cool", "spring", "hot", "monsoon", "postmonsoon"];
var SEASONS2 = [...TEMPERATE, ...INDIAN];
var STARTS = {
  temperate: [[1, 26, "plum"], [3, 21, "sakura"], [5, 11, "summer"], [9, 11, "autumn"], [12, 6, "winter"]],
  indian: [[2, 15, "spring"], [4, 1, "hot"], [6, 11, "monsoon"], [10, 1, "postmonsoon"], [12, 1, "cool"]]
};
var DAY_MS2 = 864e5;
var MONSOON_ZONES = /^Asia\/(Kolkata|Calcutta|Dhaka|Karachi|Kathmandu|Katmandu|Colombo|Thimphu)$|^Indian\/Maldives$/;
function calendarFor(loc2, zone2 = "") {
  if (loc2 && !loc2.guessed) return loc2.lat > 5 && loc2.lat < 37 && loc2.lon > 60 && loc2.lon < 98 ? "indian" : "temperate";
  return MONSOON_ZONES.test(zone2) ? "indian" : "temperate";
}
function seasonalDate(date, lat = 0) {
  return lat < 0 ? new Date(date.getTime() + 182.6 * DAY_MS2) : date;
}
function seasonFor(date, calendar2 = "temperate") {
  const md = (date.getMonth() + 1) * 100 + date.getDate(), starts = STARTS[calendar2] || STARTS.temperate;
  let season2 = starts[starts.length - 1][2];
  for (const [m, d, name] of starts) if (md >= m * 100 + d) season2 = name;
  return season2;
}
var SYNODIC = 29.530588853;
var NEW_MOON_2000 = Date.UTC(2e3, 0, 6, 18, 14);
var NAMES2 = [[1, "New moon"], [6.4, "Waxing crescent"], [8.4, "First quarter"], [13.8, "Waxing gibbous"], [15.8, "Full moon"], [21.1, "Waning gibbous"], [23.1, "Last quarter"], [28.5, "Waning crescent"], [99, "New moon"]];
function moonPhase(date) {
  const age = ((date.getTime() - NEW_MOON_2000) / DAY_MS2 % SYNODIC + SYNODIC) % SYNODIC;
  const lit2 = (1 - Math.cos(2 * Math.PI * age / SYNODIC)) / 2;
  return { age, lit: lit2, waxing: age < SYNODIC / 2, name: NAMES2.find(([a]) => age < a)[1], bucket: Math.floor(age) };
}

// ../out/js/main.js
var $ = (s) => document.querySelector(s);
var $$ = (s) => [...document.querySelectorAll(s)];
var body = document.body;
var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
var DAY = 864e5;
var now0 = /* @__PURE__ */ new Date();
var clamp = (v) => Math.min(1, Math.max(0, v));
var browser = detectBrowser();
var sheet = $("#sheet");
var back = null;
function say(title, note, copy) {
  $("#sheet-title").textContent = title;
  $("#sheet-note").textContent = note;
  $("#sheet-copy").textContent = "Copy the link";
  sheet.hidden = false;
  $("#sheet-copy").hidden = !copy;
  $("#sheet-mail").hidden = !(copy && browser === "mobile");
  $("#sheet-share").hidden = !(copy && browser === "mobile" && navigator.share);
  ask();
}
var mac = /Mac/.test(navigator.platform || navigator.userAgent);
for (const a of $$("[data-cta]")) {
  const i = installFor(browser, a.dataset.cta);
  a.textContent = a.classList.contains("small") ? i.short : i.label;
  if (i.href) {
    a.href = i.href;
    a.target = "_blank";
    a.rel = "noopener";
    a.addEventListener("click", () => {
      back = true;
    });
  } else a.addEventListener("click", (e) => {
    e.preventDefault();
    back = null;
    say(i.title, i.note, i.copy);
    $("#sheet-close").focus({ preventScroll: true });
  });
}
addEventListener("focus", () => {
  if (back) {
    back = null;
    say("Now open a new tab", `Press ${mac ? "Command" : "Ctrl"} and T. If your browser asks whether to keep the new page, keep it.`);
  }
});
var shut = () => {
  sheet.hidden = true;
  ask();
};
$("#sheet-close").addEventListener("click", shut);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") shut();
});
$("#sheet-mail").href = `mailto:?subject=${encodeURIComponent("Open this on your computer")}&body=${encodeURIComponent(`Just Another Tab: every new tab opens on a living scene. Open this on your computer to add it to your browser.

${HOME}`)}`;
$("#sheet-share").addEventListener("click", async (e) => {
  try {
    await navigator.share({ title: "Just Another Tab", url: HOME });
  } catch (x) {
    if (x.name !== "AbortError") {
      e.target.hidden = true;
      $("#sheet-copy").click();
    }
  }
});
$("#sheet-copy").addEventListener("click", async (e) => {
  try {
    await navigator.clipboard.writeText(HOME);
    e.target.textContent = "Copied";
  } catch {
    e.target.textContent = HOME.replace("https://", "");
  }
});
if (browser === "mobile") $("#final-note").textContent = "For Chrome, Edge, Brave, Arc and Firefox, on a computer.";
var standard = Math.max(...[0, 6].map((m) => new Date(now0.getFullYear(), m, 1).getTimezoneOffset()));
var zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
var loc = { ...guessLocation(now0, zone), lon: -standard / 4 };
var calendar = calendarFor(loc, zone);
var clock = (d) => d ? d.toLocaleTimeString(void 0, { hour: "numeric", minute: "2-digit" }) : "";
var HOURS = ["dawn", "day", "dusk", "night"];
var NAME = { dawn: "Dawn", day: "Day", dusk: "Dusk", night: "Night" };
var sun = sunNear(now0, loc.lat, loc.lon);
var phase = phaseAt(now0, sun);
var seasonOn = (d) => seasonFor(calendar === "indian" ? d : seasonalDate(d, loc.lat), calendar);
var season = seasonOn(now0);
var film = $("#hero-film");
var take = `film/sky/${season}-${phase === "dawn" ? "dusk" : phase}`;
film.poster = take + ".jpg";
film.src = take + ".mp4";
var TIMEOF = { winter: "a winter", plum: "a late winter", sakura: "a spring", summer: "a summer", autumn: "an autumn", cool: "a winter", spring: "a spring", hot: "a summer", monsoon: "a monsoon", postmonsoon: "a post-monsoon" };
$("#hero-line").textContent = `It was in a new tab, under the sky you have right now: ${TIMEOF[season]} ${phase}, ${clock(now0)}. Yours are still\xA0blank.`;
window.__jat = true;
var line = $("#sub-line");
var score = new Score({ time: phase, season });
var timers = [];
var opened = false;
var at = (ms, f) => timers.push(setTimeout(f, ms));
var speak = (t) => {
  line.classList.toggle("on", !!t);
  if (t) line.textContent = t;
};
function settle() {
  if (opened) return;
  opened = true;
  timers.forEach(clearTimeout);
  speak("");
  body.classList.remove("opening", "cut");
  film.loop = !calm;
}
function open(blank) {
  opened = false;
  timers.forEach(clearTimeout);
  timers = [];
  body.classList.remove("cut");
  body.classList.add("opening");
  film.loop = false;
  film.pause();
  const t0 = blank ? 1700 : 0;
  if (blank) at(150, () => speak(`It's ${clock(now0)}. You open another new tab.`));
  at(t0, () => {
    try {
      film.currentTime = 0;
    } catch {
    }
    film.play().catch(settle);
    body.classList.add("cut");
    speak(blank ? "Meanwhile, in someone else's" : "");
  });
  at(t0 + 1500, () => speak(""));
  at(t0 + 4300, settle);
}
var seen = false;
try {
  seen = sessionStorage.getItem("jat-seen");
  sessionStorage.setItem("jat-seen", "1");
} catch {
}
if (calm) opened = true;
else if (seen || scrollY > 40 || location.hash.length > 1) {
  opened = true;
  body.classList.remove("opening");
  film.loop = true;
  film.play().catch(() => {
  });
} else {
  open(true);
  for (const e of ["wheel", "touchmove", "keydown"]) addEventListener(e, settle, { once: true, passive: true });
}
$("#again").addEventListener("click", () => {
  hear(true);
  open(false);
});
function hear(on) {
  score.turn(on);
  const e = $("#ear");
  e.setAttribute("aria-pressed", on);
  e.setAttribute("aria-label", on ? "Sound on. Turn it off" : "Sound off. Turn it on");
  e.querySelector("span").textContent = on ? "Sound on" : "Sound off";
  $("#again").textContent = on ? "Watch it again" : "Watch it again, with sound";
  post({ sound: on });
  roll();
}
$("#ear").addEventListener("click", () => hear(!score.on));
var head = 0;
setInterval(() => {
  const t = film.currentTime;
  if (!film.paused && scrollY < innerHeight * 0.6 && head < 1.2 && t >= 1.2 && t < 2) {
    score.cue("whale", 0.7, 0.9);
    setTimeout(() => score.cue("wash", 0.7), 1900);
  }
  head = t;
}, 100);
var SHOTS = [
  { film: "stag", title: "A white stag stopped and looked.", where: "Silhouettes, at dusk", fact: "Looks up, then walks on", focus: "47%" },
  { film: "dragon", title: "A dragon made of wool went over.", where: "Knitted world, by day", stay: 34, focus: "52%" },
  { film: "koidragon", title: "Something gold rose in the pond.", where: "Koi pond, at night", stay: 30, focus: "40%" },
  { film: "tornado", title: "A tornado picked up the desert.", where: "Falling sand", fact: "Only ever comes by day", focus: "70%" },
  { film: "skywhale", title: "A whale swam up to the moon.", where: "Knitted world, at night", stay: 46, focus: "48%" }
];
$("#reel").innerHTML = SHOTS.map((s) => `<article class="shot" style="--focus:${s.focus}"><video class="film" muted loop playsinline preload="none" poster="film/${s.film}.jpg" data-src="film/${s.film}.mp4" aria-hidden="true"></video><div class="shade"></div>
<div class="shot-copy"><h3>${s.title}</h3><div class="shot-side"><b>${s.stay ? `Gone in ${s.stay} seconds` : s.fact}</b>${s.stay ? '<span class="left"><i></i></span>' : ""}<span>${s.where}</span></div></div></article>`).join("");
var shots = $$(".shot").map((el, i) => ({ el, ...SHOTS[i], label: el.querySelector("b"), bar: el.querySelector(".left i"), from: 0 }));
var films = $$("video[data-src]").map((v) => ({ v, box: v.parentElement }));
function roll() {
  const H = innerHeight;
  $(".bar").classList.toggle("solid", scrollY > H * 0.6);
  for (const f of films) {
    const r = f.box.getBoundingClientRect(), next = f.box.classList.contains("shot") && f.box.nextElementSibling?.getBoundingClientRect().top;
    const near = r.top < H * 2 && r.bottom > -H, on = r.top < H * 0.75 && r.bottom > H * 0.2 && !(next !== false && next != null && next < H * 0.15);
    if (near && !f.v.src && !calm) {
      f.v.src = f.v.dataset.src;
      f.v.preload = "auto";
    }
    if (on !== f.on) {
      f.on = on;
      if (on && !calm) f.v.play().catch(() => {
      });
      else f.v.pause();
      const s = shots.find((q) => q.el === f.box);
      if (s) s.from = on ? performance.now() : 0;
    }
  }
  if (opened && !calm) {
    const vis = scrollY < H;
    if (vis && film.paused) film.play().catch(() => {
    });
    else if (!vis && !film.paused) film.pause();
  }
  listen();
  dock();
  wave();
}
var PARTS = [[".hero", "hero"], ...SHOTS.map((s, i) => [`.shot:nth-child(${i + 1})`, s.film]), [".tonight", "tonight"], [".year", "blank"], [".try", "tab"], [".cert", "blank"], [".end", "golden"]].map(([q, k]) => [$(q), k]);
function listen() {
  const mid = innerHeight * 0.5;
  let at2 = null;
  for (const [el, k] of PARTS) {
    const r = el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) at2 = k;
  }
  if (at2) score.at(at2);
}
var others = $$(".cta[data-cta]").filter((a) => !a.closest(".bar, .dock"));
function dock() {
  const up = opened && sheet.hidden && !others.some((a) => {
    const r = a.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  });
  $("#dock").classList.toggle("up", up);
  $("#dock").inert = !up;
}
var due = false;
var ask = () => {
  if (!due) {
    due = true;
    requestAnimationFrame(() => {
      due = false;
      roll();
    });
  }
};
addEventListener("scroll", ask, { passive: true });
if (!calm) setInterval(() => {
  for (const s of shots) if (s.stay && s.from) {
    const left = Math.max(0, s.stay - (performance.now() - s.from) / 1e3), n = Math.ceil(left);
    s.label.textContent = n ? `Gone in ${n} second${n > 1 ? "s" : ""}` : "Gone.";
    s.bar.style.transform = `scaleX(${left / s.stay})`;
  }
}, 200);
$("#strips").innerHTML = HOURS.map((h) => `<button type="button" data-h="${h}" aria-pressed="false"><img src="img/hour-${h}.webp" alt="" loading="lazy"><span>${NAME[h]}<small>${h === phase ? "Now" : h === "dawn" ? "Around " + clock(sun.sunrise) : h === "dusk" ? "Around " + clock(sun.sunset) : ""}</small></span></button>`).join("");
var pickHour = (h) => $$("#strips button").forEach((b) => {
  const on = b.dataset.h === h;
  b.classList.toggle("on", on);
  b.setAttribute("aria-pressed", on);
});
pickHour(phase);
for (const b of $$("#strips button")) for (const e of ["pointerenter", "focus", "click"]) b.addEventListener(e, () => pickHour(b.dataset.h));
function tick() {
  const now = /* @__PURE__ */ new Date(), marks = [];
  for (const k of [0, 1]) {
    const s2 = sunTimes(new Date(now.getTime() + k * DAY), loc.lat, loc.lon);
    marks.push(["Sunrise", s2.sunrise], ["Sunset", s2.sunset]);
  }
  const next = marks.filter((m) => m[1] > now).sort((a, b) => a[1] - b[1])[0];
  if (!next) return;
  const s = Math.floor((next[1] - now) / 1e3), t = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  $("#next-what").textContent = `${next[0]} reaches you in`;
  $("#count").innerHTML = [...t].map((c) => c === ":" ? ":" : `<i>${c}</i>`).join("");
  $("#next-note").textContent = `About ${clock(next[1])}, going by your time zone. A new tab could turn with it. A blank one won't notice.`;
}
tick();
setInterval(tick, 1e3);
var SEASONS3 = {
  winter: ["The first snow light", "Winter settles on every scene"],
  plum: ["Plum blossom", "The first trees flower"],
  sakura: ["Cherry blossom", "Petals cross the whole screen"],
  summer: ["High summer", "The land goes green"],
  autumn: ["Autumn leaves", "Every tree turns"],
  cool: ["The cool season", "Clear air and long shadows"],
  spring: ["Spring in flower", "The trees come into blossom"],
  hot: ["The great heat", "Lions, dust and a white sun"],
  monsoon: ["The monsoon", "The rains arrive"],
  postmonsoon: ["After the rains", "Clear skies and green land"]
};
var SHOWERS = [["Quadrantids", 1, 3], ["Lyrids", 4, 22], ["Eta Aquariids", 5, 6], ["Perseids", 8, 12], ["Orionids", 10, 21], ["Leonids", 11, 17], ["Geminids", 12, 14]];
var midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
var dates = [];
var today = midnight(now0);
var plus = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
var last = seasonOn(plus(0));
var turns = 0;
var moons = 0;
var was = moonPhase(new Date(plus(0).getTime() + DAY * 0.9)).age;
for (let n = 1; n < 300; n++) {
  const d = plus(n), s = seasonOn(d), age = moonPhase(new Date(d.getTime() + DAY * 0.9)).age;
  if (s !== last && turns < 2) {
    turns++;
    dates.push({ d, title: SEASONS3[s][0], note: SEASONS3[s][1], img: `season-${s}` });
  }
  if (was < 14.765 && age >= 14.765 && moons < 1) {
    moons++;
    dates.push({ d, title: "The full moon", note: "In your tab the same night", img: "moon" });
  }
  last = s;
  was = age;
}
var showers = 0;
for (let n = 1; n < 366 && showers < 2; n++) {
  const d = plus(n), m = SHOWERS.find((q) => q[1] === d.getMonth() + 1 && q[2] === d.getDate());
  if (m) {
    showers++;
    dates.push({ d, title: `The ${m[0]}`, note: "Shooting stars in the Night sky scene", img: showers > 1 ? "meteors-2" : "meteors" });
  }
}
dates.sort((a, b) => a.d - b.d);
$("#posters").innerHTML = dates.map((e) => {
  const n = Math.round((e.d - today) / DAY);
  return `<li><img src="img/${e.img}.webp" alt="" loading="lazy"><div><h3>${e.title}</h3><p><b>${e.d.toLocaleDateString(void 0, { day: "numeric", month: "long" })}</b>${n === 1 ? "Tomorrow" : `In ${n} days`}. ${e.note}.</p></div></li>`;
}).join("");
var per = $("#per-day");
var wall = $("#wall");
var g = wall.getContext("2d");
var sprite = new Image();
var count = () => {
  $("#per-out").textContent = per.value;
  $("#sum").textContent = (per.value * 365).toLocaleString();
};
per.addEventListener("input", count);
count();
$("#next-month").textContent = now0.toLocaleDateString(void 0, { month: "long" });
var days = [];
for (let m = 0; m < 12; m++) {
  const first = new Date(now0.getFullYear(), now0.getMonth() + m, 1), len = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  for (let d = 1; d <= len; d++) days.push({ m, d: d - 1, past: m === 0 && d < now0.getDate(), today: m === 0 && d === now0.getDate(), pic: (d * 7 + m * 11 + d * m % 5) % 18, hour: (d * 5 + m * 3) % 4 });
}
var lit = -1;
var W = 0;
var tall = false;
function sizeWall() {
  W = wall.clientWidth;
  tall = W < 700;
  const dpr = Math.min(2, devicePixelRatio || 1), cols = tall ? 12 : 31, rows = tall ? 31 : 12, cw = W / cols, h = Math.round(cw * 0.66 * rows);
  wall.width = W * dpr;
  wall.height = h * dpr;
  wall.style.height = h + "px";
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  lit = -1;
  wave();
}
function wave() {
  if (!W) return;
  const r = wall.getBoundingClientRect(), p2 = calm ? 1 : clamp((innerHeight * 0.72 - r.top) / Math.max(r.height * 0.9, innerHeight * 0.5));
  if (Math.abs(p2 - lit) < 2e-3) return;
  lit = p2;
  const cols = tall ? 12 : 31, cw = W / cols, ch = cw * 0.66, gap = Math.max(2, cw * 0.07);
  g.clearRect(0, 0, W, 9999);
  for (const t of days) {
    const x = (tall ? t.m : t.d) * cw + gap / 2, y = (tall ? t.d : t.m) * ch + gap / 2, w = cw - gap, h = ch - gap, q = t.past ? 0 : clamp(p2 * 1.35 * 6 - (t.m / 12 + t.d / 62) * 4.6);
    g.fillStyle = t.past ? "#dcdfe4" : "#fff";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#c9cdd4";
    g.fillRect(x + w * 0.2, y + h * 0.45, w * 0.6, Math.max(1, h * 0.1));
    if (q > 0 && sprite.complete && sprite.naturalWidth) {
      g.globalAlpha = q;
      g.drawImage(sprite, t.hour * 128, t.pic * 80, 128, 80, x, y, w, h);
      g.globalAlpha = 1;
    }
    if (t.today) {
      g.strokeStyle = "#d63c2f";
      g.lineWidth = 3;
      g.strokeRect(x, y, w, h);
    }
  }
}
sprite.onload = () => {
  lit = -1;
  wave();
};
sprite.src = "img/year.webp";
new ResizeObserver(() => {
  if (wall.clientWidth !== W) sizeWall();
}).observe(wall);
var HINT = {
  mountains: "Watch the snow stream off the summits.",
  ink: "Click the paper for a drop of ink.",
  wash: "Click for a bloom of colour.",
  koi: "Click the water to feed the koi. Click a koi and it leaps.",
  paper: "Click the sea for a swell.",
  sand: "Hold on a dune to raise a peak.",
  ferroclock: "Press and hold near the pool.",
  clockwork: "Click a creature to open it up.",
  plush: "Click an animal and it answers.",
  dotcity: "Click the road to hop, the sky for fireworks.",
  tinycity: "Click a building to pour colour over it.",
  silhouette: "Click an animal and it answers.",
  shadow: "Click for a gust.",
  glass: "Click a fruit and see what it does.",
  clay: "Click a whale and it leaps.",
  lowpoly: "Click an animal and it answers.",
  rangoli: "Click someone in the village.",
  cozy: "Click the lamp, the mug or the cat.",
  sky: "Click a star to have it named."
};
var HAS_RARE = ["koi", "sand", "plush", "tinycity", "silhouette", "glass", "clay"];
var FIRST = ["clay", "koi", "silhouette", "plush", "glass", "sand", "tinycity"];
var order = [...FIRST.map((id) => THEMES.find((t) => t.id === id)).filter(Boolean), ...THEMES.filter((t) => !FIRST.includes(t.id))];
var stageEl = $("#stage");
var frame = null;
var scene = order[0].id;
var hour = phase;
var ready = false;
$(".n").textContent = THEMES.length;
$(".alive").textContent = THEMES.filter((t) => t.kind === "live").length;
$("#picker").innerHTML = order.map((t) => `<button type="button" data-id="${t.id}" aria-pressed="false"><img src="img/scenes/${t.id}.webp" alt="" loading="lazy">${t.name}</button>`).join("");
$("#hours").innerHTML = HOURS.map((h) => `<button type="button" role="radio" data-h="${h}" aria-checked="false">${NAME[h]}</button>`).join("");
var post = (m) => frame?.contentWindow?.postMessage({ jat: m }, "*");
function mark() {
  for (const b of $$("#picker button")) b.setAttribute("aria-pressed", b.dataset.id === scene);
  for (const b of $$("#hours button")) b.setAttribute("aria-checked", b.dataset.h === hour);
  $("#hint").textContent = HINT[scene] || "";
  $("#rare").disabled = false;
  $("#rare").hidden = !HAS_RARE.includes(scene);
  if (!ready) $("#stage-pic").src = `img/scenes/${scene}.webp`;
}
function fit() {
  if (!frame) return;
  const w = stageEl.clientWidth, h = stageEl.clientHeight, k = Math.max(1, 1e3 / w);
  Object.assign(frame.style, { width: w * k + "px", height: h * k + "px", transform: `scale(${1 / k})` });
}
function begin() {
  if (frame) return;
  stageEl.classList.add("live");
  frame = document.createElement("iframe");
  frame.title = "The Just Another Tab new tab, running";
  frame.src = `kit/app/tab.html?theme=${scene}&time=${hour}`;
  stageEl.append(frame);
  fit();
}
addEventListener("message", (e) => {
  if (!frame || e.source !== frame.contentWindow) return;
  if (e.data?.tab === "mood") score.tab(e.data.mood);
  if (e.data?.tab === "cue") score.cue(...e.data.cue, "tab");
  if (e.data?.tab === "thunder") score.thunder("tab");
  if (e.data?.tab === "sound") hear(!!e.data.on);
  if (e.data?.tab === "ready") {
    ready = true;
    frame.classList.add("on");
    post({ show: { theme: scene, time: hour } });
    post({ sound: score.on });
  }
  if (e.data?.tab === "away") say("That works in your browser", "In your own new tab, searches go to your own search engine and shortcuts open their pages.");
});
$("#picker").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  scene = b.dataset.id;
  mark();
  begin();
  post({ show: { theme: scene, time: hour } });
  stageEl.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
});
$("#hours").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  hour = b.dataset.h;
  mark();
  begin();
  post({ show: { theme: scene, time: hour } });
});
$("#hours").addEventListener("keydown", (e) => {
  const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!k) return;
  e.preventDefault();
  const b = $$("#hours button")[(HOURS.indexOf(hour) + k + 4) % 4];
  b.focus();
  b.click();
});
$("#rare").addEventListener("click", () => {
  begin();
  post({ sight: 1 });
});
$("#start").addEventListener("click", begin);
mark();
new IntersectionObserver(([e]) => {
  if (e.isIntersecting && browser !== "mobile" && !calm) begin();
  post({ run: e.isIntersecting });
}, { rootMargin: "10% 0px" }).observe(stageEl);
addEventListener("resize", () => {
  fit();
  ask();
});
$("#yr").textContent = now0.getFullYear();
roll();
