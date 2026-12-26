# The room's soft things (curtains, their ties, the plants' stems and leaves), so that they can move on the page.
# python soft.py plates light…   the room again without them (their shadows stay), only where they hung; into out/plate_*.npy
# python soft.py bake light…     how each light falls on them, on a flat sheet of their surfaces; into out/bake_*.npy
# python soft.py front           what stands before them (the lamp, the fairy lights), as a mask
# python soft.py mesh            their shapes: theme/art/soft.bin and theme/softs.js
# python soft.py pack            sheets and mask to theme/art (then run pack.py for the room)
import json, time
import room
from kit import *
from room import SOFT, ORDER
SW, SH = 640, 996; ART = os.path.join(OUT, '..', 'theme', 'art')
REG = [(.120, .410, 0, .70), (.700, .880, 0, .70), (.900, 1, .14, .60)]   # left, right, top, bottom of what is drawn again

def cells():
    """where each piece lies on the sheet: x, y, w, h, in pixels"""
    n = dict(curtain=0, tie=0, leaf=0, stem=0, vine=0, small=0); strips = 0
    for s in SOFT:
        k = s['kind']; i = n[k]; n[k] += 1
        if k == 'curtain': c = (i * 320, 0, 320, 512)
        elif k == 'tie': c = ((i % 3) * 213, 512 + (i // 3) * 14, 213, 14)
        elif k == 'leaf': c = ((i % 5) * 128, 540 + (i // 5) * 72, 128, 72)
        elif k == 'small': c = ((i % 16) * 40, 756 + (i // 16) * 32, 40, 32)
        else: c = ((strips % 4) * 160, 948 + (strips // 4) * 8, 160, 8); strips += 1
        s['cell'] = c
    assert n['small'] <= 96 and strips <= 24 and n['leaf'] <= 15, (n, strips)

def uv(s, r, c):
    x, y, w, h = s['cell']; pad = 3 if s['kind'] in ('curtain', 'leaf', 'small') else 1.5; closed = s['kind'] in ('tie', 'stem', 'vine')
    u, v = r / (s['rows'] - 1), c / (s['cols'] if closed else s['cols'] - 1)
    if s['kind'] == 'curtain': u, v = v, u   # across, then down
    return x + pad + u * (w - 2 * pad), y + pad + v * (h - 2 * pad)

def ready(spp):
    s = reset(spp); camera(s); room.build(); room.lights(); cells(); cam = Vector((0, CAM['y'], CAM['z']))
    for q in SOFT:   # every piece shows the camera its right side
        me = q['o'].data
        if q['kind'] in ('curtain', 'leaf', 'small'):
            if sum((p.normal.dot(cam - p.center)) * p.area for p in me.polygons) < 0: me.flip_normals()
        l = me.uv_layers.new(name='sheet'); n = q['cols']
        for p in me.polygons:
            cs = [me.loops[i].vertex_index % n for i in p.loop_indices]; wrap = q['kind'] in ('tie', 'stem', 'vine') and len(cs) == 4 and 0 in cs and n - 1 in cs
            for i, c in zip(p.loop_indices, cs): x, y = uv(q, me.loops[i].vertex_index // n, n if wrap and c == 0 else c); l.data[i].uv = (x / SW, 1 - y / SH)
    return s

def plates(names):
    s = ready(int(os.environ.get('SPP', 64)))
    for q in SOFT: q['o'].visible_camera = False
    for g in names:
        t = time.time(); only(g); old = load(f'{OUT}/room_{g}_100.exr').copy(); H, W = old.shape[:2]
        for x0, x1, y0, y1 in REG:
            new = shoot(f'{OUT}/tmp_{os.getpid()}.exr', (x0, x1, y0, y1)); h, w = new.shape[:2]; X, Y = round(x0 * W), round(y0 * H); X = min(X, W - w); Y = min(Y, H - h)
            f = np.ones((h, w), np.float32); e = np.linspace(0, 1, 14)[1:-1]
            if x0 > 0: f[:, :12] *= e
            if x1 < 1: f[:, -12:] *= e[::-1]
            if y0 > 0: f[:12] *= e[:, None]
            f[-12:] *= e[::-1][:, None]; f = f[..., None]; old[Y:Y + h, X:X + w] = old[Y:Y + h, X:X + w] * (1 - f) + new * f
        np.save(f'{OUT}/plate_{g}.npy', old.astype(np.float16)); print('plate', g, round(time.time() - t), flush=True)

def bake(names):
    s = ready(int(os.environ.get('SPP', 256))); im = bpy.data.images.new('sheet', SW, SH, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    for m in {q['o'].data.materials[0] for q in SOFT}: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT')
    for q in SOFT: q['o'].select_set(True)
    bpy.context.view_layer.objects.active = SOFT[0]['o']; s.render.bake.view_from = 'ACTIVE_CAMERA'
    for g in names:
        t = time.time(); only(g); bpy.ops.object.bake(type='COMBINED', margin=2, use_clear=True); a = np.empty(SW * SH * 4, np.float32); im.pixels.foreach_get(a); np.save(f'{OUT}/bake_{g}.npy', a.reshape(SH, SW, 4)[::-1].astype(np.float16)); print('bake', g, round(time.time() - t), flush=True)

def front():
    s = ready(8); s.cycles.use_denoising = False; soft = {q['o'].name for q in SOFT}
    for o in s.objects:
        if o.type != 'MESH': continue
        y = max((o.matrix_world @ Vector(c)).y for c in o.bound_box); o.hide_render = o.name in soft or y > .885
    a = shoot(f'{OUT}/front.exr')[..., 3]; np.save(f'{OUT}/front.npy', a)

def mesh():
    ready(1); bpy.context.view_layer.update(); out, tab, at = [], [], 0; r3 = lambda v: [round(float(x), 4) for x in v]
    KIND = dict(curtain=0, tie=1, stem=2, leaf=3, vine=4, small=5)
    for q in SOFT:
        me, k, C, Rw = q['o'].data, q['kind'], q['cols'], q['rows']; closed = k in ('tie', 'stem', 'vine')
        rows = list(range(0, Rw, 2 if k in ('curtain', 'small') else 1)); cols = list(range(0, C, 2 if k in ('curtain', 'small') else 1)) + ([C] if closed else [])
        if k == 'tie': rows = rows[::2] + ([Rw - 1] if (Rw - 1) % 2 else [])
        for r in rows:
            for c in cols:
                v = me.vertices[r * C + c % C]; x, y = uv(q, r, c); a, b = r / (Rw - 1), c / (C if closed else C - 1)
                if k == 'curtain': a, b = b, a
                out.append((v.co, v.normal, (x / SW, y / SH), (a, b), len(tab)))
        e = dict(k=KIND[k], rows=len(rows), cols=len(cols), at=at); at += len(rows) * len(cols)
        if 'side' in q: e['side'] = q['side']
        if 'plant' in q: e['plant'] = q['plant']
        if 'base' in q: d = Vector(q['dir']).normalized(); s = d.cross(Vector(q['up'])).normalized(); e.update(base=r3(q['base']), dir=r3(d), across=r3(s), len=round(q['len'], 4), along=round(q['along'], 3))
        if k in ('stem', 'vine'): P = [sum((me.vertices[r * C + c].co for c in range(C)), Vector()) / C for r in (0, Rw - 1)]; e.update(base=r3(P[0]), tip=r3(P[1]))
        tab.append(e)
    n = len(out); assert n < 65536; rec = np.zeros(n, dtype=[('p', '<i2', 4), ('n', 'i1', 4), ('uv', '<u2', 2), ('ab', '<u2', 2)])
    rec['p'][:, :3] = np.round(np.array([o[0] for o in out]) / 2 * 32767); rec['p'][:, 3] = [o[4] for o in out]; rec['n'][:, :3] = np.round(np.array([o[1] for o in out]) * 127); rec['uv'] = np.round(np.array([o[2] for o in out]) * 65535); rec['ab'] = np.round(np.array([o[3] for o in out]) * 65535)
    open(f'{ART}/soft.bin', 'wb').write(rec.tobytes()); js = json.dumps(tab, separators=(',', ':')).replace('"', '').replace('},{', '},\n  {')
    open(f'{ART}/../softs.js', 'w').write('// Made by models/soft.py with art/soft.bin: the soft things in the room. k: 0 curtain, 1 its tie, 2 stem, 3 leaf, 4 vine, 5 leaf on a vine;\n// rows x cols points from `at`; which plant; where a stem or leaf starts, which way it points, and how long it is.\nexport const SOFTS = [\n  ' + js[1:-1] + ',\n];\n'); print(n, 'points', rec.nbytes // 1000, 'KB', len(tab), 'pieces')

def pack():
    from PIL import Image
    from scipy import ndimage as nd
    sheet = np.zeros((SH * 2, SW * 4, 3), np.float32); room.SOFT.clear(); reset(1); room.build(); cells()
    lit = sum(np.load(f'{OUT}/bake_{g}.npy').astype(np.float32)[..., :3].sum(2) * k for g, k in zip(ORDER, (1, .1, .1, .1, 1, 1, 1, 1)))
    for i, g in enumerate(ORDER):
        a = np.load(f'{OUT}/bake_{g}.npy').astype(np.float32); x = np.maximum(a[..., :3], 0); x = np.sqrt(x / (1 + x)); o = np.zeros_like(x)
        for q in SOFT:   # smooth the grain, each piece by itself
            X, Y, w, h = q['cell']; c = x[Y:Y + h, X:X + w]; pad = 3 if q['kind'] in ('curtain', 'leaf', 'small') else 1; c = np.pad(c[pad:-pad, pad:-pad], ((pad, pad), (pad, pad), (0, 0)), 'edge')
            if q['kind'] in ('curtain', 'leaf', 'tie'):   # where it passes through the sill or its tie it came out black: take the cloth next to that
                d = lit[Y:Y + h, X:X + w]; bad = nd.binary_dilation((d < .30 * nd.median_filter(d, (61, 9))) | (d < (.5 if q['kind'] == 'tie' else .12) * np.percentile(d, 65)), iterations=3 if h > 20 else 1); near = nd.distance_transform_edt(bad, sampling=(1, 2.5), return_distances=False, return_indices=True); c = c[near[0], near[1]]
            if q['kind'] in ('curtain', 'leaf'): c = nd.median_filter(c, (3, 3, 1)); c = nd.gaussian_filter(c, (1.1 if q['kind'] == 'curtain' else .6, .6, 0))
            o[Y:Y + h, X:X + w] = c
        sheet[i // 4 * SH:i // 4 * SH + SH, i % 4 * SW:i % 4 * SW + SW] = o
    f = f'{ART}/soft.webp'; Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('uint8')).save(f, quality=88, method=6); print('soft', os.path.getsize(f) // 1000, 'KB')
    a = np.load(f'{OUT}/front.npy'); f = f'{ART}/room_front.webp'; Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'), 'L').resize((1600, 900), Image.LANCZOS).save(f, quality=80, method=6); print('front', os.path.getsize(f) // 1000, 'KB')

if __name__ == '__main__':
    w, a = sys.argv[1], sys.argv[2:]
    dict(plates=lambda: plates(a or ORDER), bake=lambda: bake(a or ORDER), front=front, mesh=mesh, pack=pack)[w]()
