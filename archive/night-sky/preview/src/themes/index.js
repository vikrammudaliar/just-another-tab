// The installed themes. Each lives in its own folder with everything it needs (see README.md there); to add one, put its
// folder here and list it below, to remove one, delete both. Nothing else in the extension names a theme. The first is
// the default.
import sky from './sky/theme.js';

export const THEMES = [sky];
export const DEFAULT_THEME = THEMES[0].id;

/** The theme with this id, or the default if it is not installed (say, a theme that was removed). */
export const themeOf = id => THEMES.find(t => t.id === id) || THEMES[0];

/** Light or dark text over the theme at this time of day: a theme can say; otherwise light only at night. */
export const toneFor = (id, time) => themeOf(id).tone?.(time) ?? (time === 'night' ? 'light' : 'dark');
