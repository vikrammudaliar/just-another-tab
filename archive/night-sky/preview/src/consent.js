// Firefox asks people before an add-on sends their location anywhere; other browsers have no such prompt, so they pass.

const perms = globalThis.browser?.permissions;

/** Ask to send the location to the weather service. Call it straight from a click, before any await. */
export function askToSendLocation() {
  if (!perms?.request) return Promise.resolve(true);
  try { return perms.request({ data_collection: ['locationInfo'] }).catch(() => true); } catch { return Promise.resolve(true); }
}

/** Whether the location may leave the device (false only when Firefox's data consent says no). */
export async function maySendLocation() {
  if (!perms?.getAll) return true;
  try { const all = await perms.getAll(); return !Array.isArray(all.data_collection) || all.data_collection.includes('locationInfo'); } catch { return true; }
}
