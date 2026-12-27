// Starts a new theme from a working example and lists it in src/themes/index.js:
//   npm run new-theme -- paper-boats "Paper boats"             a live one, drawn on a canvas every frame
//   npm run new-theme -- paper-boats "Paper boats" --painted   a painted one, drawn once as SVG
import fs from 'node:fs';
import path from 'node:path';
import { root } from './serve.mjs';
import { THEMES } from '../src/themes/index.js';

const args = process.argv.slice(2), painted = args.includes('--painted'), [id, ...words] = args.filter(a => !a.startsWith('--'));
const fail = text => { console.error(text); process.exit(1); };
if (!id) fail('Give it an id and a name: npm run new-theme -- paper-boats "Paper boats"');
if (!/^[a-z][a-z0-9-]*$/.test(id)) fail(`"${id}" can't be an id: use small letters, digits and dashes, starting with a letter.`);
const to = path.join(root, 'src/themes', id), index = path.join(root, 'src/themes/index.js');
if (fs.existsSync(to) || THEMES.some(t => t.id === id)) fail(`There is already a theme called ${id}.`);
const name = words.join(' ') || id[0].toUpperCase() + id.slice(1).replaceAll('-', ' ');
const camel = id.replace(/-+(.)?/g, (_, c = '') => c.toUpperCase()), cls = camel[0].toUpperCase() + camel.slice(1), ref = camel + 'Theme';

// no two scenes may sound alike, so the example starts with a voice that no other has by itself
const taken = new Set(THEMES.map(t => JSON.stringify(t.sounds)));
const voice = ['chimes', 'doves', 'bees', 'musicbox', 'cowbell', 'woodpecker', 'sheep', 'drips', 'gulls', 'creak'].find(v => !taken.has(JSON.stringify({ wild: true, voices: [v] })));
if (!voice) fail('Every simple sound is taken: add one to the list in tools/new-theme.mjs.');

const from = path.join(root, 'tools/new-theme', painted ? 'painted' : 'live');
fs.mkdirSync(to);
for (const f of fs.readdirSync(from)) {
  if (f.endsWith('.jpg')) { fs.copyFileSync(path.join(from, f), path.join(to, f)); continue; }
  const text = fs.readFileSync(path.join(from, f), 'utf8').replaceAll('__ID__', id).replaceAll('__NAME__', () => name.replace(/[\\']/g, '\\$&')).replaceAll('__CLASS__', cls).replaceAll('__VOICE__', voice);
  fs.writeFileSync(path.join(to, f.replace(/\.txt$/, '')), text);
}
const list = fs.readFileSync(index, 'utf8'), last = list.lastIndexOf('\nimport '), end = list.indexOf('\n', last + 1);
fs.writeFileSync(index, (list.slice(0, end) + `\nimport ${ref} from './${id}/theme.js';` + list.slice(end)).replace(/(export const THEMES = \[[^\]]*)\]/, `$1, ${ref}]`));

console.log(`Made src/themes/${id} and listed it in src/themes/index.js. It works already:
  npm run dev -- ${id}     look at it in your browser
  npm run look -- ${id}    pictures of it in every hour, weather and season
  npm test${' '.repeat(id.length + 12)}check it keeps the rules
What a theme can do is written up in src/themes/README.md.`);
