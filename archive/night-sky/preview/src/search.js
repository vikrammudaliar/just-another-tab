// "Search or wander": an address goes straight there; anything else is searched with the browser's own default
// search engine (the stores require new-tab pages to leave that choice to the browser).

const ext = globalThis.browser?.search ? globalThis.browser : globalThis.chrome?.search ? globalThis.chrome : null;

// Endings that look like domains but are usually file names or code: "node.js" is a search, "nodejs.org" an address.
const NOT_TLD = new Set(['js', 'ts', 'md', 'txt', 'py', 'rb', 'pdf', 'png', 'jpg', 'jpeg', 'gif', 'svg', 'json', 'css', 'html', 'htm', 'xml', 'zip', 'exe', 'dll', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'mp3', 'mp4', 'mov', 'java', 'cpp', 'go', 'rs']);

/** @returns {{kind: 'url', url: string} | {kind: 'search', text: string} | null} */
export function classify(input) {
  const text = String(input || '').trim();
  if (!text) return null;
  if (/^https?:\/\/\S+$/i.test(text)) return { kind: 'url', url: text };
  const m = /^(localhost|\d{1,3}(?:\.\d{1,3}){3}|(?:[a-z\d-]+\.)+([a-z]{2,24}))(:\d{1,5})?([/?#]\S*)?$/i.exec(text);
  if (m && (!m[2] || !NOT_TLD.has(m[2].toLowerCase()))) return { kind: 'url', url: (m[2] ? 'https://' : 'http://') + text };
  return { kind: 'search', text };
}

/** Go: open the address, or hand the words to the default search engine in this tab. */
export function go(input) {
  const q = classify(input);
  if (!q) return;
  if (q.kind === 'url') { location.assign(q.url); return; }
  if (ext?.search?.query) ext.search.query({ text: q.text, disposition: 'CURRENT_TAB' });
  else if (ext?.search?.search) ext.search.search({ query: q.text });
  else location.assign('https://www.google.com/search?q=' + encodeURIComponent(q.text));   // a plain page, during development
}
