// puts the fitted poses into cat.js
import fs from 'node:fs'; const f = new URL('../theme/cat.js', import.meta.url); let s = fs.readFileSync(f, 'utf8');
const tails = { stretch: '[0, i < 1 ? 0.35 : 0.26, 0]' };
for (const l of fs.readFileSync('/tmp/fit.txt', 'utf8').trim().split('\n')) { const [n, , j] = l.split(/ (?=[\d{])/), o = JSON.parse(j), out = {}; const LR = Object.keys(o).some(k => /^(arm|thigh)R$/.test(k)); for (const [k, v] of Object.entries(o)) out[!LR && k.endsWith('L') ? k.slice(0, -1) : k] = v;
  const re = new RegExp(`  ${n}: \\{.*\\n`); s = s.replace(re, `  ${n}: { ...both(${JSON.stringify(out).replace(/"/g, '').replace(/,(?=[a-z])/g, ', ').replace(/:/g, ': ')})${tails[n] ? `, ...tail(i => ${tails[n]})` : ''} },\n`); }
s = s.replace("  stand: { at: [0, 0, 0], ...both({}) },\n", "  stand: {},\n"); fs.writeFileSync(f, s);
