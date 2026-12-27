// Renders each installed theme's thumbnail for the Scenes drawer into its own folder (thumb.jpg), and a live theme's
// still picture (still.jpg, shown when its engine cannot start), as its theme.js asks in `preview`, `stillPreview` and `stillNightPreview`.
// Needs the browser from npm run setup -- --browser.
// npm run thumb                       (every theme)
// npm run thumb -- koi ferroclock     (only these)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, root } from './serve.mjs';
import { launch } from './browser.mjs';
import { THEMES } from '../src/themes/index.js';

// one characteristic moment each (in use, every scene follows the live time, weather and season); a still picture
// fills the screen, so it is larger
const only = process.argv.slice(2), shots = [];
for (const t of THEMES) {
  if (only.length && !only.includes(t.id)) continue;
  shots.push({ id: t.id, file: fileURLToPath(t.thumb), scale: 0.5, ...t.preview });
  if (t.still && t.stillPreview) shots.push({ id: t.id, file: fileURLToPath(t.still), scale: 1600 / 960, ...t.stillPreview, keepClock: false });
  if (t.stillNight) shots.push({ id: t.id, file: fileURLToPath(t.stillNight), scale: 1600 / 960, ...t.stillNightPreview, keepClock: false });
}
const { url, close } = await serve(), browser = await launch();
for (const s of shots) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: s.scale });
  await page.goto(`${url}/newtab.html?theme=${s.id}&${s.query}&${s.keepClock ? '' : 'clear=1&'}still=1`);
  await page.waitForFunction(() => document.body.dataset.painted && window.__tabReady, null, { timeout: 90000 });
  await page.addStyleTag({ content: '#app, #floor { display: none !important; }' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: s.file, type: 'jpeg', quality: 82, clip: s.clip });
  console.log(path.relative(root, s.file));
  await page.close();
}
await browser.close(); close();
