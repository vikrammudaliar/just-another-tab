# What the window looks onto: an old town's roofs, and the tree by the house. Rendered in white-ish daylight as separate
# lights and masks, which the page then colours for the hour, the season and the weather. python outside.py town | tree
from kit import *
R = random.Random(11)

def town():
    roofs = [mat(c, .85, noise2=(d, 3, (1, 1, 1))) for c, d in (('#a9553a', '#8c412c'), ('#b5684a', '#9a5238'), ('#7d6f73', '#655a61'), ('#94483a', '#7a382d'), ('#5f6773', '#4d5560'))]
    walls = [mat(c, .9, noise2=(d, 2, (1, 1, 1))) for c, d in (('#e9d9bd', '#dcc8a8'), ('#e3b896', '#d6a681'), ('#d9c9c0', '#c9b7ad'), ('#e8cf9a', '#dabd84'), ('#c9d2cc', '#b7c2bb'), ('#dca08a', '#cc8d77'))]
    trim = mat('#f3ede0', .8); glass = mat('#3b4a58', .15); stone = mat('#b9a58f', .9); leafy = [mat(c, .9, bump=(4, 1)) for c in ('#5f7f4d', '#4e7050', '#6f8a55')]
    wins = []
    def window(x, y, z, w, h):
        box(x - w / 2 - .1, x + w / 2 + .1, y - .06, y + .02, z - .1, z + h + .1, trim, 0); m = bpy.data.materials.new('win'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.035, .055, .08, 1); b.inputs['Roughness'].default_value = .2; b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = 0; wins.append((b, R.uniform(.25, 1)))
        box(x - w / 2, x + w / 2, y - .09, y - .05, z, z + h, m, 0); box(x - .03, x + .03, y - .11, y - .08, z, z + h, trim, 0); box(x - w / 2, x + w / 2, y - .11, y - .08, z + h * .6, z + h * .6 + .06, trim, 0)
    def house(x, y, w, d, h, rh, front, big=1):
        W = R.choice(walls); F = R.choice(roofs); box(x - w / 2, x + w / 2, y, y + d, -6, h, W, 0); e = .35
        if front:   # gable toward us
            add('g', [(x - w / 2, y, h), (x + w / 2, y, h), (x, y, h + rh), (x - w / 2, y + d, h), (x + w / 2, y + d, h), (x, y + d, h + rh)], [(0, 1, 2), (3, 5, 4)], W, False)
            for s in (-1, 1): v = [(x + s * (w / 2 + e), y - e, h - e * rh / (w / 2)), (x, y - e, h + rh), (x, y + d, h + rh), (x + s * (w / 2 + e), y + d, h - e * rh / (w / 2))]; add('r', v, [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], F, False, solid=.22)
            if rh > 1.6: window(x, y, h + rh * .22, .8, 1.0)
        else:
            for s in (0, 1): yy = y - e if s == 0 else y + d + e; v = [(x - w / 2 - .2, yy, h - .2), (x + w / 2 + .2, yy, h - .2), (x + w / 2 + .2, y + d / 2, h + rh), (x - w / 2 - .2, y + d / 2, h + rh)]; add('r', v, [(0, 1, 2, 3) if s == 0 else (3, 2, 1, 0)], F, False, solid=.22)
            add('g', [(x + s * w / 2, yy, zz) for s in (-1, 1) for yy, zz in ((y, h), (y + d, h), (y + d / 2, h + rh))], [(0, 1, 2), (3, 5, 4)], W, False)
            for k in range(int(w / 3.4)):   # dormers
                if R.random() < .6: dx = x - w / 2 + 1.7 + k * 3.4; dz = h + rh * .22; dy = y + d * .10; box(dx - .65, dx + .65, dy, dy + 2, dz - .3, dz + 1.1, W, 0); window(dx, dy, dz, .7, .85); [add('dr', [(dx + s * .9, dy - .2, dz + 1.0), (dx, dy - .2, dz + 1.75), (dx, dy + 2.2, dz + 1.75), (dx + s * .9, dy + 2.2, dz + 1.0)], [(0, 1, 2, 3)], F, False, solid=.14) for s in (-1, 1)]
        n = max(1, int(w / 2.1)); 
        for fl in range(3):
            z = h - 2.1 - fl * 2.6
            for k in range(n): window(x - w / 2 + w * (k + .5) / n, y, z, .85, 1.35)
        cx = x + w * R.uniform(-.3, .3); cy = y + d * (.5 if not front else .4); box(cx - .4, cx + .4, cy - .35, cy + .35, h + rh * .3, h + rh + .9, roofs[3], 0); box(cx - .48, cx + .48, cy - .43, cy + .43, h + rh + .8, h + rh + 1.0, trim, 0); [lathe([(.0001, 0), (.14, 0), (.12, .5), (.0001, .5)], roofs[0], (cx + s * .2, cy, h + rh + 1), n=12) for s in (-1, 1)]
    for row, (y, z0, sp, n) in enumerate(((24, .0, 24, 5), (36, 1.6, 34, 6), (52, 3.2, 46, 8), (74, 5.0, 64, 11), (104, 7.0, 90, 14))):
        x = -sp / 2 - R.uniform(0, 4)
        while x < sp / 2 + 4:
            w = R.uniform(4.6, 8.2); house(x + w / 2, y + R.uniform(-1.5, 1.5), w, R.uniform(7, 9), z0 + R.uniform(-1.2, 1.3), R.uniform(2.2, 3.9), R.random() < .5); x += w + R.uniform(.1, 1.2)
        for _ in range(n): tx = R.uniform(-sp / 2, sp / 2); [ball((tx + R.uniform(-1, 1), y - 3.4 + R.uniform(-.6, .6), z0 - 1.6 + R.uniform(-.8, 1.2)), R.uniform(1.0, 1.9), R.choice(leafy), n=10) for _ in range(4)]
    # the church: a tower with a spire
    tx, ty = 20, 66; box(tx - 2, tx + 2, ty, ty + 4, -4, 12.4, stone, 0); box(tx - 2.2, tx + 2.2, ty - .2, ty + 4.2, 12.3, 12.8, trim, 0); lathe([(2.7, 12.8), (1.2, 15.6), (.5, 18), (.0001, 21)], mat('#5d7d78', .7), (tx, ty + 2, 0), (0, 0, pi / 4), n=8).data.shade_flat(); window(tx, ty, 9.3, 1.1, 2.0)
    lathe([(.0001, -.02), (.95, 0), (.95, .1), (.0001, .1)], trim, (tx, ty - .1, 7.6), (pi / 2, 0, 0), 32); [tube([(tx, ty - .25, 7.6), (tx + .7 * cos(a), ty - .25, 7.6 + .7 * sin(a))], .06, glass, 6, smooth=0) for a in (1.2, 2.6)]
    return wins

def view(s, w, h, x, z, fov, pitch):
    d = bpy.data.cameras.new('v'); o = bpy.data.objects.new('v', d); s.collection.objects.link(o); s.camera = o; o.location = (x, 0, z); o.rotation_euler = (pi / 2 + pitch, 0, 0); d.angle = fov; d.clip_end = 900; s.render.resolution_x = w; s.render.resolution_y = h

def world(v): bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = v; bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)

def tree():
    """returns bark and leaf objects, separately"""
    bark = mat('#7a5f4d', .95, bump=(30, 1), noise2=('#5a4438', 12, (1, 1, 1))); tips, N = [], []
    def grow(p, d, L, r, depth):
        pts = [p]; q = p.copy(); dd = d.copy()
        for i in range(4): dd = (dd + Vector((R.uniform(-.2, .2), R.uniform(-.2, .2), R.uniform(-.06, .16)))).normalized(); q = q + dd * L / 4; pts.append(q.copy())
        N.append(tube(pts, [r, r * .68], bark, 9, smooth=1))
        if depth == 0: tips.extend((a, dd) for a in pts[1:]); return
        if depth < 3: tips.extend((a, dd) for a in pts[2:])
        for k in range(3 if depth > 1 else 4):
            a = R.uniform(0, tau); s = R.uniform(.5, .95); u = dd.orthogonal().normalized(); w = dd.cross(u); nd = (dd * cos(s) + (u * cos(a) + w * sin(a)) * sin(s)).normalized(); nd.z = max(nd.z, -.15); grow(pts[R.choice((2, 3, 4))] if k else pts[4], nd, L * R.uniform(.62, .8), r * .55, depth - 1)
    grow(Vector((0, 0, 0)), Vector((.0, 0, 1)), 2.35, .19, 4)
    V, F, col = [], [], []
    for p, d in tips:
        for _ in range(15):
            c = p + Vector((R.gauss(0, .21), R.gauss(0, .21), R.gauss(0, .18))); a = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.9, .5))).normalized(); s = a.orthogonal().normalized(); s = (s * cos(9 * R.random()) + a.cross(s) * R.random()).normalized(); L = R.uniform(.13, .21); w = L * .40; i = len(V)
            V += [c, c + a * L * .5 + s * w, c + a * L, c + a * L * .5 - s * w]; F.append((i, i + 1, i + 2, i + 3)); col.append(R.random())
    lm = bpy.data.materials.new('leaf'); lm.use_nodes = True; nt = lm.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); D, T = nt.nodes.new('ShaderNodeBsdfDiffuse'), nt.nodes.new('ShaderNodeBsdfTranslucent'); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .45
    for q in (D, T): q.inputs[0].default_value = (.8, .8, .8, 1)
    nt.links.new(D.outputs[0], mx.inputs[1]); nt.links.new(T.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0])
    em = bpy.data.materials.new('var'); em.use_nodes = True; nt = em.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'v'; nt.links.new(at.outputs['Fac'], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0])
    lo = add('leaves', V, F, lm, False); a = lo.data.attributes.new('v', 'FLOAT', 'FACE'); a.data.foreach_set('value', col); return N, lo, lm, em

def save(name, a, q):
    from PIL import Image
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')); im.save(f'{OUT}/{name}.webp', quality=q, method=6, exact=True, alpha_quality=85); print(name, os.path.getsize(f'{OUT}/{name}.webp'))
enc = lambda x: np.sqrt(np.clip(x, 0, 1))   # the page squares it again

if __name__ == '__main__':
    what = sys.argv[1]; pct = int(os.environ.get('PCT', 100)); s = reset(int(os.environ.get('SPP', 48))); s.cycles.max_bounces = 3; s.render.resolution_percentage = pct
    if what == 'town':
        W, H = 1280, 512; wins = town(); view(s, W, H, 0, 9.2, 2 * math.atan(.50), -.035); L = light('sun', 'SUN', (60, 12, 38), 3.2, .03, to=(0, 45, 0)); L.visible_camera = False
        world(1); L.hide_render = True; sky = shoot(f'{OUT}/t{os.getpid()}.exr'); world(0); L.hide_render = False; sun = shoot(f'{OUT}/t{os.getpid()}.exr'); L.hide_render = True
        for b, v in wins: b.inputs['Emission Strength'].default_value = v
        s.cycles.max_bounces = 0; em = shoot(f'{OUT}/t{os.getpid()}.exr')
        for b, v in wins: b.inputs['Emission Strength'].default_value = 0
        w = bpy.data.materials.new('white'); w.use_nodes = True; w.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, 1, 1, 1); w.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0; bpy.context.view_layer.material_override = w; L.hide_render = False; L.data.energy = pi; L.rotation_euler = (0, 0, 0); up = shoot(f'{OUT}/t{os.getpid()}.exr')
        a = sky[..., 3:]; save('town_sky', np.concatenate([enc(sky[..., :3] * .9), a], 2), 80); save('town_sun', enc(sun[..., :3] * .8), 76); save('town_mask', np.concatenate([em[..., :1], up[..., :1], a], 2), 80)
    else:
        W, H = 640, 800; N, lo, lm, em = tree(); view(s, W, H, 0, 3.9, 2 * math.atan(.335), 0); s.camera.location.y = -10; L = light('sun', 'SUN', (8, 3, 7), 3.2, .03, to=(0, 0, 3))
        out = {}
        for part in ('bark', 'leaf'):
            for o in N: o.hide_render = part != 'bark'
            lo.hide_render = part != 'leaf'; world(1); L.hide_render = True; a = shoot(f'{OUT}/t{os.getpid()}.exr'); world(0); L.hide_render = False; b = shoot(f'{OUT}/t{os.getpid()}.exr'); L.hide_render = True; out[part] = (a, b)
        bpy.context.view_layer.material_override = em; v = shoot(f'{OUT}/t{os.getpid()}.exr'); lum = lambda x: x[..., :3].mean(2, keepdims=True)
        (a, b), (c, d) = out['leaf'], out['bark']; un = lambda x, al: x / np.maximum(al, .02)
        save('leaf', np.concatenate([enc(un(lum(a), a[..., 3:])), enc(un(lum(b), a[..., 3:]) * .7), un(v[..., :1], v[..., 3:]), a[..., 3:]], 2), 72); save('bark', np.concatenate([enc(un(lum(c), c[..., 3:]) * 2), enc(un(lum(d), c[..., 3:])), 0 * d[..., :1], c[..., 3:]], 2), 72)
