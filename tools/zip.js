// Packs the extension into dist/just-another-tab-<version>.zip for the Chrome Web Store, Edge Add-ons or Firefox Add-ons.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
const { version } = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
fs.mkdirSync('dist', { recursive: true });
const out = `dist/just-another-tab-${version}.zip`;
fs.rmSync(out, { force: true });
execSync(`zip -qr ${out} manifest.json newtab.html src styles fonts icons -x '*.DS_Store' '*.test.js' '*.md'`, { stdio: 'inherit' });
console.log('wrote', out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
