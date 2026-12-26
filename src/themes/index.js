// The installed themes. Each lives in its own folder with everything it needs (see README.md there); to add one, put its
// folder here and list it below, to remove one, delete both. Nothing else in the extension names a theme. The first is
// the default.
import mountains from './mountains/theme.js';
import ink from './ink/theme.js';
import wash from './wash/theme.js';
import ferroclock from './ferroclock/theme.js';
import clockwork from './clockwork/theme.js';
import koi from './koi/theme.js';
import sand from './sand/theme.js';
import paper from './paper/theme.js';
import plush from './plush/theme.js';
import dotcity from './dotcity/theme.js';
import tinycity from './tinycity/theme.js';
import silhouette from './silhouette/theme.js';
import shadow from './shadow/theme.js';
import glass from './glass/theme.js';
import clay from './clay/theme.js';
import lowpoly from './lowpoly/theme.js';
import rangoli from './rangoli/theme.js';
import cozy from './cozy/theme.js';
import sky from './sky/theme.js';

export const THEMES = [mountains, ink, wash, koi, paper, sand, ferroclock, clockwork, plush, dotcity, tinycity, silhouette, shadow, glass, clay, lowpoly, rangoli, cozy, sky];
export const DEFAULT_THEME = THEMES[0].id;

/** The theme with this id, or the default if it is not installed (say, a theme that was removed). */
export const themeOf = id => THEMES.find(t => t.id === id) || THEMES[0];

/** Light or dark text over the theme at this time of day: a theme can say; otherwise light only at night. */
export const toneFor = (id, time) => themeOf(id).tone?.(time) ?? (time === 'night' ? 'light' : 'dark');
