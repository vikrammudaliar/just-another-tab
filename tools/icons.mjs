// Renders icons/icon-*.png from one SVG: the mark (a line of two peaks) and a small red sun on pale paper.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import fs from 'node:fs';
const require = createRequire(import.meta.url); const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const svg = size => {
  const w = size <= 16 ? 15 : size <= 32 ? 11 : size <= 48 ? 8.5 : 6.5;   // thicker lines at small sizes
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">
  <rect x="4" y="4" width="120" height="120" rx="28" fill="#f4f7f9"/>
  ${size >= 48 ? '<path d="M18 102 L46 92 L66 98 L92 88 L112 100" fill="none" stroke="#a9b6c5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
  <circle cx="${size <= 16 ? 98 : 100}" cy="${size <= 16 ? 32 : 32}" r="${size <= 16 ? 15 : 11}" fill="#d8453b"/>
  <path d="M${size <= 16 ? 12 : 16} 88 L40 ${size <= 16 ? 60 : 62} L54 74 L76 ${size <= 16 ? 44 : 46} L${size <= 16 ? 116 : 112} 88" fill="none" stroke="#13213a" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
};
const b = await chromium.launch(); const p = await b.newPage();
for (const s of [16, 32, 48, 128]) {
  await p.setViewportSize({ width: s, height: s });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg(s)}</body></html>`);
  await p.screenshot({ path: `icons/icon-${s}.png`, omitBackground: true, clip: { x: 0, y: 0, width: s, height: s } });
}
fs.writeFileSync('icons/icon.svg', svg(128));
await b.close(); console.log('icons ok');
