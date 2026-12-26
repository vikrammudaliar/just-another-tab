// A seamless tile of paper grain, laid over the whole painting (and the falling rain) with a multiply blend.

import { getLayer, putLayer } from './cache.js';

export async function paperTile() {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1), size = 360, px = Math.round(size * dpr);
  const key = 'paper|v1|' + dpr;
  const cached = await getLayer(key);
  if (cached) return URL.createObjectURL(cached);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 ' + size + ' ' + size + '">' +
    '<filter id="p" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="4" seed="3" stitchTiles="stitch" result="t"/>' +
    '<feDiffuseLighting in="t" lighting-color="#fbf9f3" surfaceScale="2.2"><feDistantLight azimuth="50" elevation="55"/></feDiffuseLighting></filter>' +
    '<rect width="' + size + '" height="' + size + '" filter="url(#p)"/></svg>';
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = px; c.height = px;
    c.getContext('2d').drawImage(img, 0, 0, px, px);
    const blob = await new Promise(r => { try { c.toBlob(r, 'image/png'); } catch { r(null); } });
    if (!blob) return url;
    putLayer(key, blob);
    URL.revokeObjectURL(url);
    return URL.createObjectURL(blob);
  } catch { return url; }
}
