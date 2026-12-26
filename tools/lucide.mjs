// Builds src/icons.js from the Lucide icon set (lucide.dev, ISC licence): the page's own icons and the ones a shortcut
// can wear. npm install lucide-static somewhere, then: node tools/lucide.mjs <path to node_modules/lucide-static>
import fs from 'node:fs';
import path from 'node:path';

const [dir] = process.argv.slice(2);
// the page's own: the corner, the search box, the views, the drawer and the settings
const UI = ['settings', 'volume-2', 'volume-x', 'search', 'arrow-up-right', 'x', 'map-pin', 'navigation', 'locate-fixed', 'shuffle', 'mouse-pointer-click', 'pencil', 'plus', 'check',
  'sun', 'moon', 'cloud-sun', 'thermometer', 'clock', 'eye', 'eye-off', 'image', 'layers', 'calendar-days', 'sparkles', 'music', 'leaf', 'rotate-ccw', 'trash-2', 'chevron-down', 'chevron-right', 'wind', 'layout-grid', 'sun-moon', 'cloud-sun-rain', 'ruler', 'battery'];
// what a shortcut can wear, in the order the picker shows them
const PICK = [
  ['mail', 'Mail'], ['calendar', 'Calendar'], ['notebook-pen', 'Notes'], ['list-todo', 'To-do'], ['square-kanban', 'Board'], ['sticky-note', 'Sticky note'], ['file-text', 'Document'], ['folder', 'Folder'], ['cloud', 'Cloud'],
  ['book-open', 'Reading'], ['newspaper', 'News'], ['rss', 'Feed'], ['music', 'Music'], ['headphones', 'Podcasts'], ['clapperboard', 'Films'], ['tv', 'TV'], ['youtube', 'YouTube'], ['image', 'Photos'], ['camera', 'Camera'],
  ['map', 'Map'], ['compass', 'Explore'], ['plane', 'Travel'], ['train-front', 'Trains'], ['car', 'Car'], ['shopping-cart', 'Shopping'], ['shopping-bag', 'Store'], ['credit-card', 'Card'], ['wallet', 'Wallet'], ['landmark', 'Bank'],
  ['chart-line', 'Markets'], ['briefcase', 'Work'], ['building-2', 'Office'], ['graduation-cap', 'Learning'], ['code', 'Code'], ['terminal', 'Terminal'], ['github', 'GitHub'], ['gitlab', 'GitLab'], ['figma', 'Figma'], ['pen-tool', 'Design'],
  ['palette', 'Art'], ['database', 'Data'], ['server', 'Server'], ['cpu', 'Computer'], ['bot', 'Assistant'], ['sparkles', 'AI'], ['message-circle', 'Chat'], ['messages-square', 'Messages'], ['phone', 'Phone'], ['video', 'Video call'],
  ['users', 'People'], ['linkedin', 'LinkedIn'], ['twitter', 'Twitter'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['slack', 'Slack'], ['twitch', 'Twitch'], ['chrome', 'Chrome'], ['globe', 'Web'], ['link', 'Link'],
  ['bookmark', 'Bookmark'], ['heart', 'Favourite'], ['star', 'Star'], ['gamepad-2', 'Games'], ['utensils', 'Food'], ['coffee', 'Coffee'], ['dumbbell', 'Fitness'], ['flask-conical', 'Science'], ['house', 'Home'], ['lock', 'Passwords'],
];
const inner = name => {
  const f = path.join(dir, 'icons', name + '.svg');
  const s = fs.readFileSync(f, 'utf8');
  return s.slice(s.indexOf('>', s.indexOf('<svg')) + 1, s.lastIndexOf('</svg>')).replace(/\s*\n\s*/g, '').replace(/\s+\/>/g, '/>').trim();
};
const all = [...new Set([...UI, ...PICK.map(p => p[0])])];
const body = all.map(n => '  ' + JSON.stringify(n) + ': ' + JSON.stringify(inner(n)) + ',').join('\n');
const version = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
fs.writeFileSync(new URL('../src/icons.js', import.meta.url), `// Icons from Lucide ${version} (lucide.dev), ISC licence: Copyright (c) Lucide Contributors 2022, portions Copyright (c)
// Cole Bemis 2013-2022 as part of Feather (MIT). Each is the inside of a 24-unit square SVG drawn in 2-unit strokes of
// currentColor. Built by tools/lucide.mjs.

export const LUCIDE = {
${body}
};

/** The icons a shortcut can wear, in the picker's order: [name, label]. */
export const PICKABLE = ${JSON.stringify(PICK)};

/** An icon as inline SVG. */
export const icon = (name, cls = 'ic') => '<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (LUCIDE[name] || '') + '</svg>';
`);
console.log('wrote src/icons.js:', all.length, 'icons');
