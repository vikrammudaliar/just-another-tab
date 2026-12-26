// The mountains and their glaciers. land.webp holds the land as light and matter rather than as a picture: a strip of grey
// tiles, rendered once from a model of the range (carved by water, then by ice flowing down it). Here they are coloured
// for the hour, the weather and the season: the sun low or high, how far down the snow comes, blue in the crevasses,
// rubble riding on the ice, and air between us and the far peaks.

const TW = 3600, TH = 870, FULL = ['edge', 'high', 'low', 'open', 'bare', 'crevasse'];   // the tiles, top to bottom; then ice and rubble, and nearness, at half size
export const WIDE = 2400, TOP = 200, FOOT = 780;   // the land's width, and where it begins and ends down a picture 900 tall

/** Where the land stands in a picture W wide: scale, and its left edge. It is scaled about its foot. */
export const place = W => { const k = Math.max(0.72, Math.min(1, W / 1600), W / WIDE); return { k, x: W / 2 - WIDE / 2 * k, at: (lx, ly) => [W / 2 + (lx - WIDE / 2) * k, FOOT + (ly - FOOT) * k] }; };

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let sheet = null;
// fetched, not just shown, so its pixels may be read wherever the page is served from
async function load() {
  const blob = await (await fetch(new URL('./land.webp', import.meta.url))).blob();
  return createImageBitmap(blob, { colorSpaceConversion: 'none' });
}

/**
 * Colours the land and draws it into a picture W wide.
 * @param look sun, sky: the light from each, 0 to 1 and up per channel; low: the sun is near the horizon; snow: how far
 *   down it lies, 0 to 1; rock, ice, rubble, haze, mist: colours; air: how much haze stands between us and the far peaks
 */
export async function drawLand(ctx, W, look) {
  const img = await (sheet ??= load().catch(e => { sheet = null; throw e; })), P = place(W), a = Math.max(0, Math.floor(-P.x / P.k / WIDE * TW)), b = Math.min(TW, Math.ceil((W - P.x) / P.k / WIDE * TW)), w = b - a;
  const c = document.createElement('canvas'); c.width = w; c.height = TH;
  const g = c.getContext('2d', { willReadFrequently: true });
  const tile = (sx, sy, sw, sh) => { g.clearRect(0, 0, w, TH); g.drawImage(img, sx, sy, sw, sh, 0, 0, w, TH); const d = g.getImageData(0, 0, w, TH).data, out = new Uint8Array(w * TH); for (let i = 0; i < out.length; i++) out[i] = d[i * 4]; return out; };
  const T = Object.fromEntries(FULL.map((n, i) => [n, n === (look.low ? 'high' : 'low') ? null : tile(a, i * TH, w, TH)]));
  const h = TH / 2, ice = tile(a / 2, 6 * TH, w / 2, h), rubble = tile(TW / 2 + a / 2, 6 * TH, w / 2, h), near = tile(a / 2, 6 * TH + h, w / 2, h);
  const sunlit = look.low ? T.low : T.high, { sun, sky, snow } = look;
  const [white, rock, blue, stone, haze, mist] = ['white', 'rock', 'ice', 'rubble', 'haze', 'mist'].map(n => rgb(look[n]));
  const air = Uint8Array.from({ length: 256 }, (_, i) => 255 * Math.min(1, look.air * (1 - i / 255) ** 1.25)), bareAt = Float32Array.from({ length: 256 }, (_, i) => smooth(-0.09, 0.09, snow - i / 255));
  const out = g.createImageData(w, TH), o = out.data;
  for (let y = 0, i = 0; y < TH; y++) {
    const low = 0.94 * smooth(0.7, 1, y / TH) ** 1.2;   // the foot of it goes into the mist
    for (let x = 0; x < w; x++, i++) {
      const e = T.edge[i]; if (!e) continue;
      const s = sunlit[i] / 255, n = T.open[i] / 255, on = ice[i] / 255, white1 = Math.max(bareAt[T.bare[i]], on), cut = on * T.crevasse[i] / 255, grit = rubble[i] / 255 * 0.72, far = air[near[i]] / 255;
      for (let q = 0; q < 3; q++) {
        let v = rock[q] + (white[q] - rock[q]) * white1;
        v += (blue[q] - v) * cut; v += (stone[q] - v) * grit;
        v *= sun[q] * s + sky[q] * n;
        v += (haze[q] - v) * far; v += (mist[q] - v) * low;
        o[i * 4 + q] = v;
      }
      o[i * 4 + 3] = e;
    }
  }
  g.putImageData(out, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  const u = P.k * WIDE / TW; ctx.drawImage(c, P.x + a * u, FOOT + (TOP - FOOT) * P.k, w * u, TH * u);
}
