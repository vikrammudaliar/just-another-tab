# models the cat and puts it in the theme
cd "$(dirname "$0")" && python cat.py && cp ../out/cat.bin ../theme/art/cat.bin && node -e "
const j=JSON.parse(require('fs').readFileSync('../out/cat.json'));
require('fs').writeFileSync('../theme/bones.js','// Made by models/cat.py with art/cat.bin: how many points and triangles the cat has, and its bones as it stands (name,\n// parent, where each begins and ends, how thick at either end).\nexport const MESH = { verts: '+j.verts+', index: '+j.index+' };\nexport const BONES = [\n'+j.bones.map(b=>'  '+JSON.stringify(b)).join(',\n')+',\n];\n')"
