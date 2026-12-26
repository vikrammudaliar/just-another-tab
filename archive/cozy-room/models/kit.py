# A small kit for modelling the room in Blender's Cycles: shapes, materials, lights in groups, and the camera.
import bpy, math, os, sys, random, numpy as np
from mathutils import Vector, Matrix, Euler, noise
from math import sin, cos, pi, tau
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True)
CAM = dict(y=-2.2, z=0.75, dist=3.2, width=3.2, horizon=0.243)   # wall at y=1; the engine projects with the same numbers

def hexc(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c)

def reset(spp=64):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'
    c.use_denoising = True; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.04
    c.max_bounces = 6; c.diffuse_bounces = 4; c.glossy_bounces = 3; c.transmission_bounces = 4; c.transparent_max_bounces = 8
    c.caustics_refractive = c.caustics_reflective = False; c.sample_clamp_indirect = 4; c.blur_glossy = 1
    s.render.film_transparent = True; s.view_settings.view_transform = 'Raw'
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0
    s.render.use_persistent_data = True
    return s

def camera(s, w=2400, h=1350):
    d = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', d); s.collection.objects.link(o); s.camera = o
    o.location = (0, CAM['y'], CAM['z']); o.rotation_euler = (pi / 2, 0, 0)
    d.sensor_width = 36; d.lens = 36 * CAM['dist'] / CAM['width']; d.shift_y = -(0.5 - CAM['horizon']) * h / w; d.clip_start = 0.02
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100

MATS = {}
def mat(col, rough=0.6, key=None, metal=0, coat=0, sheen=0, sub=0, emit=None, power=1, trans=0, bump=None, noise2=None, spec=0.5):
    """col: hex. noise2: (hex, scale, (sx,sy,sz)) mottles toward another colour. bump: (scale, strength)."""
    k = key or (col, rough, metal, coat, sheen, sub, emit, power, trans, bump, noise2, spec)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(str(k)[:50]); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = (*hexc(col), 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal
    I['Coat Weight'].default_value = coat; I['Sheen Weight'].default_value = sheen; I['Specular IOR Level'].default_value = spec
    if sub: I['Subsurface Weight'].default_value = sub; I['Subsurface Radius'].default_value = (.02, .01, .006); I['Subsurface Scale'].default_value = 1
    if emit: I['Emission Color'].default_value = (*hexc(emit), 1); I['Emission Strength'].default_value = power
    tc = nt.nodes.new('ShaderNodeTexCoord')
    if noise2:
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = noise2[2]; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = noise2[1]; n.inputs['Detail'].default_value = 6
        n.inputs['Distortion'].default_value = noise2[3] if len(noise2) > 3 else 0
        r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68
        r.color_ramp.elements[0].color = (*hexc(col), 1); r.color_ramp.elements[1].color = (*hexc(noise2[0]), 1)
        nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs['Vector']); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], I['Base Color'])
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bump[0]; n.inputs['Detail'].default_value = 4; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump[1]; bp.inputs['Distance'].default_value = .004
        nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], I['Normal'])
    if trans:   # thin cloth, petals and leaves: light comes through
        t = nt.nodes.new('ShaderNodeBsdfTranslucent'); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans; t.inputs[0].default_value = (*hexc(col), 1)
        nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(t.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
    MATS[k] = m; return m

def wood(a, b, axis='x', rough=.45, coat=.15, scale=3):
    st = {'x': (.35, 7, 7), 'y': (7, .35, 7), 'z': (7, 7, .35)}[axis]
    return mat(a, rough, coat=coat, noise2=(b, scale, st, .6), bump=(60, .08))

def add(name, verts, faces, m, smooth=True, loc=(0, 0, 0), rot=(0, 0, 0), sub=0, bevel=0, solid=0):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    for mm in (m if isinstance(m, (list, tuple)) else [m]): me.materials.append(mm)
    if solid: x = o.modifiers.new('s', 'SOLIDIFY'); x.thickness = solid
    if bevel: x = o.modifiers.new('b', 'BEVEL'); x.width = bevel; x.segments = 3; x.limit_method = 'ANGLE'
    if sub: x = o.modifiers.new('u', 'SUBSURF'); x.levels = x.render_levels = sub
    if smooth: me.shade_smooth()
    if bevel: x = o.modifiers.new('n', 'WEIGHTED_NORMAL'); x.keep_sharp = False
    return o

def box(x0, x1, y0, y1, z0, z1, m, bevel=.004, loc=(0, 0, 0), rot=(0, 0, 0), name='box'):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return add(name, v, f, m, smooth=bool(bevel), loc=loc, rot=rot, bevel=bevel)

def lathe(prof, m, loc=(0, 0, 0), rot=(0, 0, 0), n=64, wob=None, sub=0, solid=0, name='lathe'):
    v, f = [], []
    for r, z in prof:
        for i in range(n):
            a = tau * i / n; k = wob(a, z) if wob else 1; v.append((r * k * cos(a), r * k * sin(a), z))
    for j in range(len(prof) - 1):
        for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    return add(name, v, f, m, loc=loc, rot=rot, sub=sub, solid=solid)

def ball(loc, r, m, scale=(1, 1, 1), rot=(0, 0, 0), n=24):
    p = [(max(1e-5, sin(pi * i / n)) * r, -cos(pi * i / n) * r) for i in range(n + 1)]
    o = lathe(p, m, loc, rot, n=n * 2); o.scale = scale; return o

def tube(pts, r, m, n=12, cap=True, loc=(0, 0, 0), rot=(0, 0, 0), smooth=3):
    """r: a radius or a list along the path."""
    P = [Vector(p) for p in pts]
    for _ in range(smooth):
        if len(P) < 3: break
        Q = [P[0]]
        for a, b in zip(P, P[1:]): Q += [a.lerp(b, .25), a.lerp(b, .75)]
        P = Q + [P[-1]]
    N = len(P); R = (lambda u: r) if isinstance(r, (int, float)) else (lambda u: float(np.interp(u, np.linspace(0, 1, len(r)), r)))
    v, f = [], []; up = Vector((0, 0, 1)) if abs((P[1] - P[0]).normalized().z) < .9 else Vector((1, 0, 0)); x = None
    for i, p in enumerate(P):
        t = (P[min(N - 1, i + 1)] - P[max(0, i - 1)]).normalized(); x = (up.cross(t) if x is None else x - t * x.dot(t)).normalized(); y = t.cross(x)
        for k in range(n): a = tau * k / n; v.append(p + (x * cos(a) + y * sin(a)) * R(i / (N - 1)))
    for i in range(N - 1):
        for k in range(n): f.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    if cap: f += [tuple(range(n))[::-1], tuple((N - 1) * n + k for k in range(n))]
    return add('tube', v, f, m, loc=loc, rot=rot)

def leaf(m, L, W, base, dir_, up=(0, 0, 1), curl=.25, fold=.18, heart=0, nu=10, nv=6):
    """A leaf from base along dir_, arching down by curl, folded along its rib."""
    d = Vector(dir_).normalized(); s = d.cross(Vector(up)); s = (s if s.length > .01 else Vector((1, 0, 0))).normalized(); n = s.cross(d).normalized(); B = Vector(base); v, f = [], []
    for i in range(nu + 1):
        u = i / nu; w = W * (sin(pi * u ** (.62 if heart else .8)) ** .8 if 0 < u < 1 else .02); c = B + d * (L * u) - n * (curl * L * u * u)
        for j in range(nv + 1):
            q = j / nv * 2 - 1; back = heart * L * .22 * abs(q) * (1 - u) ** 3; v.append(c + s * (w * q / 1) + n * (fold * abs(q) * w) - d * back)
    for i in range(nu):
        for j in range(nv): a = i * (nv + 1) + j; f.append((a, a + 1, a + nv + 2, a + nv + 1))
    return add('leaf', v, f, m)

GROUPS = {}
def light(group, kind, loc, power, size=.1, sy=None, to=None, col=(1, 1, 1), glossy=True, spread=None):
    d = bpy.data.lights.new(group, kind); d.energy = power; d.color = col; o = bpy.data.objects.new(group, d); bpy.context.scene.collection.objects.link(o); o.location = loc; o.visible_camera = False; o.visible_glossy = glossy
    if kind == 'AREA':
        d.size = size
        if sy: d.shape = 'RECTANGLE'; d.size_y = sy
        if spread: d.spread = spread
    elif kind == 'SUN': d.angle = size
    else: d.shadow_soft_size = size
    if to is not None: o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    GROUPS.setdefault(group, []).append(o); return o

def only(group):
    for g, os_ in GROUPS.items():
        for o in os_: o.hide_render = g != group

def shoot(path, border=None):
    s = bpy.context.scene; r = s.render; r.use_border = bool(border); r.use_crop_to_border = bool(border)
    if border: r.border_min_x, r.border_max_x = border[0], border[1]; r.border_min_y, r.border_max_y = 1 - border[3], 1 - border[2]
    r.filepath = path; bpy.ops.render.render(write_still=True); return load(path)

def load(path):
    im = bpy.data.images.load(path, check_existing=False); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1]
