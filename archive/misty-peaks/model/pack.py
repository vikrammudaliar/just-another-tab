"""Packs view.npz into land.webp (grey tiles, stacked) and ridge.js (the skyline and what stands where)."""
import numpy as np, os, sys
from PIL import Image
d = np.load('view.npz'); O, A = d['O'].astype(np.float32), d['A'].astype(np.float32); _, H, W = O.shape
full = lambda a: (np.clip(a, 0, 1)*255+.5).astype('u1')
half = lambda a: np.asarray(Image.fromarray(full(a)).resize((W//2, H//2), Image.BOX))
def spread(a):     # carry the land's values up into the sky, so nothing bleeds in along the ridges
    a = a.copy(); top = (A > .5).argmax(0)
    for c in range(W): a[:top[c], c] = a[min(top[c]+1, H-1), c]
    return a
low, high, sky, bare, ice, crev, deb, near = [spread(o) for o in O]
# full size: the land's edge, sun high, sun low, open sky, bare rock, crevasses; half size, side by side: ice, rubble, nearness
half2 = np.concatenate([half(ice), half(deb)], 1); half3 = np.concatenate([half(near), half(near)*0], 1)
sheet = np.concatenate([full(A), full(high), full(low), full(sky), full(bare), full(crev), half2, half3])
out = sys.argv[1]; q = int(sys.argv[2]) if len(sys.argv) > 2 else 70
Image.fromarray(sheet).save(out+'/land.webp', quality=q, method=6); print(sheet.shape, os.path.getsize(out+'/land.webp')//1024, 'KB')
S = W/2400; sk = [200+float((A[:, min(W-1, int(x*S))] > .5).argmax())/S for x in range(0, 2401, 10)]
open(out+'/ridge.js', 'w').write('// The skyline of land.webp: its height every 10 units across the 2400 (made by pack.py)\nexport const RIDGE = '+str([round(v) for v in sk]).replace(' ', '')+';\n')
