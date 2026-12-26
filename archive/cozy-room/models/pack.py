# Turns the room's rendered light pictures into the theme's art: python pack.py [pct]. Values are stored as sqrt(x/(1+x)), so
# the bright parts keep their detail; the page undoes it (room.js dec).
import sys, os, numpy as np
from PIL import Image
from kit import OUT
pct = sys.argv[1] if len(sys.argv) > 1 else '100'; ART = os.path.join(OUT, '..', 'theme', 'art'); tot = 0
def put(name, a, q, mode='RGB'):
    global tot
    f = f'{ART}/{name}.webp'; Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8'), mode).save(f, quality=q, method=6); tot += os.path.getsize(f); print(name, os.path.getsize(f) // 1000, 'KB')
for g in ['sky', 'dawn', 'day', 'dusk', 'fill', 'lamp', 'fairy', 'candle']:
    a = np.load(f'{OUT}/plate_{g}.npy').astype(np.float32)   # the room without its soft things (soft.py plates)
    for x, d in ((564, 1), (1786, -1)): a[18:64, x:x + 50] = a[18:64, x + d * 54:x + d * 54 + 50]   # two pieces of the window's casing cross there, behind the curtains, and came out black
    x = np.maximum(a[..., :3], 0); h, w = x.shape[:2]; cx, cy = int(w * (.5 + .64 / 2.56)), int(h * (.243 + (.75 - .04) / 2.56 * 16 / 9)); print(g, 'on the bed', (x[cy - 2:cy + 2, cx - 4:cx + 4].mean((0, 1)) / np.array([.81, .70, .52])).round(3), 'max', x.max().round(1), end='  '); put('room_' + g, np.sqrt(x / (1 + x)), 90)
    if g == 'sky': put('room_glass', a[..., 3], 85, 'L')
print(tot // 1000, 'KB in all')
