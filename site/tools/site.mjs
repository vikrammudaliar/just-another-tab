// Builds justanothertab.com into dist/site/: a static folder for any host, no build step on the server.
//   site/web/*           the pages, styles, script and fonts
//   kit/scenes.js        the scenes API (site/kit/scenes.js)
//   kit/app/             the extension's new tab and its code, unchanged, plus tab.html: the same new tab for the
//                        "Still a very good new tab" frame, which keeps searches and links on the page
//   img/posters, img/day the posters and the day's frames, from the website kit (rendered by site/tools/kit.mjs;
//                        unpacked from site/justanothertab-site-kit.zip when they aren't there)
//   privacy.html         the privacy policy (store/privacy.html)
// node site/tools/site.mjs            build
// node site/tools/site.mjs --serve    build, then serve it on http://localhost:8800
import { execSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ext = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), site = path.join(ext, 'site');
const out = path.join(ext, 'dist', 'site'), kit = path.join(ext, 'dist', 'justanothertab-site-kit');
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(from, to, { recursive: true }); };

if (!fs.existsSync(path.join(kit, 'assets/posters')) || !fs.existsSync(path.join(kit, 'assets/day'))) {
  fs.mkdirSync(path.dirname(kit), { recursive: true });
  execSync(`unzip -qo ${JSON.stringify(path.join(site, 'justanothertab-site-kit.zip'))} -d ${JSON.stringify(path.dirname(kit))}`);
}

fs.rmSync(out, { recursive: true, force: true });
copy(path.join(site, 'web'), out);
copy(path.join(site, 'kit/scenes.js'), path.join(out, 'kit/scenes.js'));
for (const f of ['newtab.html', 'src', 'styles', 'fonts', 'icons']) copy(path.join(ext, f), path.join(out, 'kit/app', f));
for (const f of fs.readdirSync(path.join(out, 'kit/app'), { recursive: true })) if (/\.test\.js$|\.md$|\.txt$/.test(f) && !/OFL/.test(f)) fs.rmSync(path.join(out, 'kit/app', f));

// tab.html: the new tab for the page's frame. Searches can't go to the visitor's search engine from a web page, so it
// tells the page instead; and it starts on the Watercolour lake (light to start), unless the visitor has chosen.
const shim = `<script>
  window.chrome = { search: { query: q => parent.postMessage({ tab: 'search', text: q.text }, location.origin) } };
  try { if (!localStorage.getItem('just-another-tab:settings')) localStorage.setItem('just-another-tab:settings', JSON.stringify({ theme: 'wash' })); } catch (e) {}
</script>`;
const newtab = fs.readFileSync(path.join(ext, 'newtab.html'), 'utf8');
if (!/<\/title>/.test(newtab)) throw new Error('newtab.html has no <title> to put the shim after');
fs.writeFileSync(path.join(out, 'kit/app/tab.html'), newtab.replace(/<\/title>/, m => `${m}\n${shim}`));

copy(path.join(kit, 'assets/posters'), path.join(out, 'img/posters'));
copy(path.join(kit, 'assets/day'), path.join(out, 'img/day'));
copy(path.join(ext, 'store/privacy.html'), path.join(out, 'privacy.html'));

const size = dir => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(d => d.isFile()).reduce((n, d) => n + fs.statSync(path.join(d.parentPath ?? d.path, d.name)).size, 0);
const files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(d => d.isFile()).length;
console.log(`wrote ${path.relative(ext, out)}: ${files} files, ${(size(out) / 1048576).toFixed(1)} MB`);

if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
  http.createServer((q, s) => {
    let f = path.join(out, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(out)) { s.writeHead(403); return s.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    fs.readFile(f, (e, d) => {
      if (e) { s.writeHead(404, { 'content-type': types['.html'] }); return s.end(fs.readFileSync(path.join(out, '404.html'))); }
      s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d);
    });
  }).listen(8800, () => console.log('serving http://localhost:8800'));
}
