// What the site needs to know that the code can't: the store listings. Leave a listing null until it is live and the
// buttons for that browser say "Coming soon" instead of linking somewhere that isn't there yet.

export const STORES = {
  chrome: null,    // the Chrome Web Store listing (also serves Brave, Arc, Opera, Vivaldi)
  edge: null,      // Microsoft Edge Add-ons
  firefox: null,   // Firefox Add-ons (addons.mozilla.org)
};

/** Which browser this is, as far as installing goes. */
export function detectBrowser(nav = navigator) {
  const ua = nav.userAgent || '', brands = (nav.userAgentData?.brands || []).map(b => b.brand).join(' ');
  if (nav.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)) return 'mobile';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Edg\//.test(ua) || /Microsoft Edge/.test(brands)) return 'edge';
  if (nav.brave) return 'brave';
  if (/Chrome\/|Chromium|CriOS/.test(ua) || /Chrom/.test(brands)) return 'chrome';
  if (/Safari\//.test(ua)) return 'safari';
  return 'other';
}

const NAMES = { chrome: 'Chrome', brave: 'Brave', edge: 'Edge', firefox: 'Firefox' };
const STORE_OF = { chrome: 'chrome', brave: 'chrome', edge: 'edge', firefox: 'firefox' };
const STORE_NAMES = { chrome: 'the Chrome Web Store', edge: 'Edge Add-ons', firefox: 'Firefox Add-ons' };

/**
 * The install button for this browser: its label, where it goes (null when there's nowhere to go yet) and a note.
 * @param {string} browser from detectBrowser()
 * @param {string} placement which button (hero, sticky, final), for the store's campaign tag
 */
export function installFor(browser, placement = 'hero') {
  const store = STORE_OF[browser], url = store && STORES[store];
  if (url) {
    const u = new URL(url);
    u.searchParams.set('utm_source', 'justanothertab.com'); u.searchParams.set('utm_medium', 'site'); u.searchParams.set('utm_campaign', placement);
    return { label: `Add to ${NAMES[browser]}, it's free`, short: `Add to ${NAMES[browser]}`, href: u.href, live: true, browser };
  }
  if (store) return { label: `Coming soon to ${STORE_NAMES[store]}`, short: 'Coming soon', href: null, live: false, browser };
  if (browser === 'safari') return { label: 'Not on Safari yet', short: 'Not on Safari yet', href: null, live: false, browser, note: 'Open justanothertab.com in Chrome, Edge, Brave, Arc or Firefox on your computer.' };
  if (browser === 'mobile') return { label: "It's for your computer", short: 'For your computer', href: null, live: false, browser, note: 'Just Another Tab lives in Chrome, Edge, Brave, Arc and Firefox on a computer. Send yourself the link for later.' };
  return { label: 'Get Just Another Tab', short: 'Get it', href: null, live: false, browser, note: 'For Chrome, Edge, Brave, Arc and Firefox on a computer.' };
}
