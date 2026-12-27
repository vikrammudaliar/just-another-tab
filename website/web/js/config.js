// The store listings. Leave one null until it is live: that browser's buttons then say so instead of leading nowhere.
export const STORES = {
  chrome: 'https://chromewebstore.google.com/detail/just-another-tab/gdmimaohelcflhmfhlnioiaaaidmdphf', // the Chrome Web Store listing (also serves Brave, Arc, Opera and Vivaldi)
  edge: null,      // Microsoft Edge Add-ons
  firefox: null,   // Firefox Add-ons (addons.mozilla.org)
};
export const HOME = 'https://justanothertab.com';

// <html data-preview>: a copy for looking at before launch. Its buttons read as they will on the day, and say what they
// will do when pressed.
export const PREVIEW = document.documentElement.hasAttribute('data-preview');

/** Which browser this is, as far as installing goes. */
export function detectBrowser(nav = navigator) {
  const ua = nav.userAgent || '', brands = (nav.userAgentData?.brands || []).map(b => b.brand).join(' ');
  if (nav.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)) return 'mobile';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Edg\//.test(ua) || /Microsoft Edge/.test(brands)) return 'edge';
  if (nav.brave) return 'brave';
  if (/Chrome\/|Chromium/.test(ua) || /Chrom/.test(brands)) return 'chrome';
  return /Safari\//.test(ua) ? 'safari' : 'other';
}

const NAMES = { chrome: 'Chrome', brave: 'Brave', edge: 'Edge', firefox: 'Firefox' };
const STORE_OF = { chrome: 'chrome', brave: 'chrome', edge: 'edge', firefox: 'firefox' };
const STORE_NAMES = { chrome: 'the Chrome Web Store', edge: 'Edge Add-ons', firefox: 'Firefox Add-ons' };

/** The install button for this browser: label, short label, href (null when there is nowhere to go), and what to say then. */
export function installFor(browser, placement = 'hero') {
  const store = STORE_OF[browser], url = store && STORES[store];
  if (store && (url || PREVIEW)) {
    let href = null;
    if (url) { const u = new URL(url); for (const [k, v] of [['source', 'justanothertab.com'], ['medium', 'site'], ['campaign', placement]]) u.searchParams.set('utm_' + k, v); href = u.href; }
    return { label: `Add to ${NAMES[browser]}, it's free`, short: `Add to ${NAMES[browser]}`, href, title: 'This is a preview', note: `Once your listing is live, this button opens ${STORE_NAMES[store]}.` };
  }
  if (store) return { label: `Coming soon to ${STORE_NAMES[store]}`, short: 'Coming soon', href: null, title: 'Almost here', note: `Just Another Tab isn't in ${STORE_NAMES[store]} yet. Keep the link and come back.`, copy: true };
  if (browser === 'mobile') return { label: 'Send it to your computer', short: 'Send to computer', href: null, title: 'It lives on your computer', note: 'Just Another Tab is for Chrome, Edge, Brave, Arc and Firefox on a computer. Send yourself the link and open it there.', copy: true };
  return { label: 'Get it for your other browser', short: 'Get it', href: null, title: browser === 'safari' ? 'Not on Safari yet' : 'Not on this browser yet', note: 'Open this page in Chrome, Edge, Brave, Arc or Firefox on a computer.', copy: true };
}
