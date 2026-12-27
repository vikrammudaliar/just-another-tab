// A small web server for working on the page without installing it: npm run dev
// Other tools borrow it: serve() starts it on any free port and gives back the address.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

/** Serves this folder to this computer only. @returns {Promise<{url: string, close: () => void}>} */
export function serve(port = 0) {
  const server = http.createServer((req, res) => {
    let file;
    try { file = path.join(root, decodeURIComponent(req.url.split('?')[0])); } catch { res.writeHead(400); return res.end(); }
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve({ url: `http://localhost:${server.address().port}`, close: () => { server.close(); server.closeAllConnections?.(); } }));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { url } = await serve(+(process.env.PORT || 8790)).catch(e => { console.error(e.code === 'EADDRINUSE' ? 'That port is taken. Try another: PORT=8791 npm run dev' : e.message); process.exit(1); });
  const id = process.argv[2] || 'mountains';
  console.log(`Open ${url}/newtab.html?theme=${id}
Reload the page after a change. Add any of these to the address:
  &time=dawn|day|dusk|night   &wx=clear|cloudy|fog|haze|dust|rain|snow|storm
  &season=winter|plum|sakura|summer|autumn|cool|spring|hot|monsoon|postmonsoon
  &u=0.8 (how far through that part of the day)   &clear=1 (only the scene)
Ctrl+C stops it.`);
}
