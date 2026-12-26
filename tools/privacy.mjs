// Turns PRIVACY.md into store/privacy.html, a page to host: the stores ask for a public privacy-policy URL.
// node tools/privacy.mjs
import fs from 'node:fs';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = t => esc(t)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`(.+?)`/g, '<code>$1</code>')
  .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>').replace(/&lt;(https?:\/\/[^&]+)&gt;/g, '<a href="$1">$1</a>');
const out = []; let list = false;
for (const line of fs.readFileSync('PRIVACY.md', 'utf8').split('\n')) {
  if (line.startsWith('- ')) { if (!list) { out.push('<ul>'); list = true; } out.push('<li>' + inline(line.slice(2)) + '</li>'); continue; }
  if (list) { out.push('</ul>'); list = false; }
  if (line.startsWith('# ')) out.push('<h1>' + inline(line.slice(2)) + '</h1>');
  else if (line.startsWith('## ')) out.push('<h2>' + inline(line.slice(3)) + '</h2>');
  else if (line.trim()) out.push('<p>' + inline(line) + '</p>');
}
if (list) out.push('</ul>');
fs.mkdirSync('store', { recursive: true });
fs.writeFileSync('store/privacy.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Just Another Tab privacy policy</title>
<style>
  :root { --paper: #f4f1ea; --ink: #232227; --soft: #5d5b62; --line: rgba(35,34,39,.14); --accent: #c2382a; }
  @media (prefers-color-scheme: dark) { :root { --paper: #1c1f28; --ink: #ece8de; --soft: #b6b2a8; --line: rgba(236,232,222,.16); --accent: #e0644f; } }
  html { background: var(--paper); }
  body { margin: 0 auto; max-width: 680px; padding: 56px 20px 80px; color: var(--ink); font: 17px/1.6 Georgia, 'Iowan Old Style', serif; }
  h1 { font-weight: 500; font-size: 34px; line-height: 1.15; margin: 0 0 8px; }
  h2 { font: 600 13px/1.4 system-ui, sans-serif; letter-spacing: .12em; text-transform: uppercase; color: var(--soft); margin: 36px 0 8px; padding-top: 18px; border-top: 1px solid var(--line); }
  p, li { margin: 0 0 12px; }
  ul { padding-left: 22px; }
  a { color: var(--accent); }
  code { font: 14px ui-monospace, Menlo, monospace; background: var(--line); padding: 1px 5px; border-radius: 4px; overflow-wrap: anywhere; }
  em { color: var(--soft); }
</style>
</head>
<body>
${out.join('\n')}
</body>
</html>
`);
console.log('wrote store/privacy.html');
