# Trims the rendered parts, lays each kind's on one sheet and writes the table: python pack.py <renders> <theme folder>
import sys, os, json, glob
from PIL import Image, ImageEnhance
# a little more colour than the light left them with: [saturation, brightness]
RICH = {'orange': (1.45, 1.1), 'lychee': (1.45, 1.12), 'tomato': (1.2, 1), 'cherry': (1.15, 1)}
D, T = sys.argv[1:3]; os.makedirs(T + '/fruit', exist_ok=True); K = {}
for p in sorted(glob.glob(D + '/*.png')):
    n = os.path.basename(p)[:-4]; k, _, part = n.partition('_'); part = part or 'whole'
    for kind, name in ([('melon', 'seed'), ('lychee', 'seed'), ('dragonfruit', 'seed')] if n == 'seed' else [('strawberry', 'heart')] if n == 'heart' else [(k, part)]): K.setdefault(kind, []).append((name, p))
K['cherry'] = [('cherry', p) for _, p in K['cherry']]
tab = {}; total = 0
for k, L in K.items():
    im = []
    for n, p in L:
        a = Image.open(p).convert('RGBA'); al = a.getchannel('A'); a = ImageEnhance.Brightness(ImageEnhance.Color(a).enhance(RICH.get(k, (1, 1))[0])).enhance(RICH.get(k, (1, 1))[1]); a.putalpha(al); w, h, ox, oy = json.load(open(p[:-4] + '.json')); q = a.width / w; b = a.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox(); a = a.crop(b); im.append((n, a, [round(a.width / q, 1), round(a.height / q, 1), round(ox - b[0] / q, 1), round(oy - b[1] / q, 1)]))
    im.sort(key=lambda t: -t[1].height); W = max(620, im[0][1].width + 4); x = y = row = 0; at = {}
    for n, a, _ in im:
        if x + a.width > W: x = 0; y += row + 3; row = 0
        at[n] = (x, y); x += a.width + 3; row = max(row, a.height)
    S = Image.new('RGBA', (max(at[n][0] + a.width for n, a, _ in im), y + row)); tab[k] = {}
    for n, a, o in im: S.paste(a, at[n]); tab[k][n] = [*at[n], a.width, a.height, *o]
    f = f'{T}/fruit/{k}.webp'; S.save(f, quality=84, method=6, alpha_quality=90); total += os.path.getsize(f)
with open(T + '/parts.js', 'w') as f:
    f.write('// Made by glass-garden/models/pack.py. Where each part lies on its sheet (x, y, w, h in pixels), its size and its origin\n// in garden units: how large it is and where on it the point is that it stands on or hangs by.\nexport const PARTS = {\n')
    for k in sorted(tab): f.write(f'  {k}: {{ ' + ', '.join(f"{n}: [{', '.join(f'{v:g}' for v in t)}]" for n, t in sorted(tab[k].items())) + ' },\n')
    f.write('};\n')
print(len(tab), 'sheets', round(total / 1024), 'KB')
