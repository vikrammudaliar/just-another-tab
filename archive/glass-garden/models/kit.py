# The workshop: a small kit for modelling and rendering the garden's fruit and vegetables in real glass with Blender's
# Cycles. models.py holds the pieces; `python models.py <name…>` renders them to out/<name>.png.
import bpy, math, os, sys, numpy as np
from mathutils import Vector, Matrix
from math import sin, cos, pi, tau, sqrt
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')

def hexc(h):   # sRGB hex to linear
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.use_denoising = True; c.samples = int(os.environ.get('SPP', 96)); c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03
    c.max_bounces = 18; c.transmission_bounces = 16; c.glossy_bounces = 6; c.diffuse_bounces = 3; c.volume_bounces = 0; c.transparent_max_bounces = 12
    c.caustics_refractive = True; c.caustics_reflective = False; c.blur_glossy = 0.4; c.sample_clamp_indirect = 6
    s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('THREADS', 4))
    studio(s); MATS.clear(); return s

def studio(s):
    # a pale room: bright behind, dim at the sides so that glass has edges, a window high on the left in front, a strip on the right
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n = w.node_tree.nodes; l = w.node_tree.links; n.clear()
    out = n.new('ShaderNodeOutputWorld'); bg = n.new('ShaderNodeBackground'); l.new(bg.outputs[0], out.inputs[0])
    tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], sep.inputs[0])
    def m(op, a, b=None, c=None):
        k = n.new('ShaderNodeMath'); k.operation = op
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): k.inputs[i].default_value = v
            else: l.new(v, k.inputs[i])
        return k.outputs[0]
    x, y, z = sep.outputs
    def band(v, c, h, soft): return m('SUBTRACT', 1.0, m('SMOOTHSTEP', h, h + soft, m('ABSOLUTE', m('SUBTRACT', v, c)))) if False else m('MULTIPLY', 1.0, m('MINIMUM', 1.0, m('MAXIMUM', 0.0, m('DIVIDE', m('SUBTRACT', h + soft, m('ABSOLUTE', m('SUBTRACT', v, c))), soft))))
    side = m('POWER', m('ABSOLUTE', x), 2.2)
    base = m('SUBTRACT', m('ADD', 1.12, m('MULTIPLY', z, 0.12)), m('MULTIPLY', side, 0.72))
    # below is the bright floor, near the horizon in front it is dim
    front = m('LESS_THAN', y, -0.05)
    win = m('MULTIPLY', m('MULTIPLY', band(x, -0.5, 0.17, 0.02), band(z, 0.55, 0.2, 0.02)), front)
    bar = m('SUBTRACT', 1.0, m('MAXIMUM', band(x, -0.5, 0.008, 0.008), band(z, 0.55, 0.008, 0.008)))
    strip = m('MULTIPLY', m('MULTIPLY', band(x, 0.72, 0.045, 0.04), band(z, 0.15, 0.42, 0.2)), front)
    lum = m('ADD', m('ADD', m('MAXIMUM', base, 0.16), m('MULTIPLY', m('MULTIPLY', win, bar), 9.0)), m('MULTIPLY', strip, 2.6))
    l.new(lum, bg.inputs['Strength']); bg.inputs['Color'].default_value = (0.965, 0.985, 1, 1)
    def area(name, loc, size, power, col=(1, 1, 1)):
        d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.size = size; d.color = col; o = bpy.data.objects.new(name, d); s.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_transmission = True; o.visible_glossy = False
    area('key', (-3.4, -2.2, 5.2), 1.2, 420); area('back', (2.6, 3.6, 3.2), 1.6, 380, (1, 0.97, 0.92))

MATS = {}
def glass(col='#ffffff', deep=None, density=1.0, rough=0.03, ior=1.45, coat=0.0, emit=0.0):
    """Clear glass whose colour comes from what the light crosses (deep, density per unit), lightly tinted at the surface (col)."""
    key = ('g', col, deep, density, rough, ior, emit)
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new('glass'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*hexc(col), 1); b.inputs['Roughness'].default_value = rough; b.inputs['IOR'].default_value = ior; b.inputs['Transmission Weight'].default_value = 1
    if emit: b.inputs['Emission Color'].default_value = (*hexc(deep or col), 1); b.inputs['Emission Strength'].default_value = emit
    if deep:
        v = nt.nodes.new('ShaderNodeVolumeAbsorption'); v.inputs['Color'].default_value = (*hexc(deep), 1); v.inputs['Density'].default_value = density; nt.links.new(v.outputs[0], nt.nodes['Material Output'].inputs['Volume'])
    MATS[key] = m; return m
def tint(h, path=0.8, **kw):
    """Glass that shows colour h after light has crossed `path` units of it."""
    k = [-math.log(max(v, 0.004)) / path for v in hexc(h)]; d = max(k) or 1e-3; c = [1 - v / d for v in k]; key = ('t', h, path, *kw.items())
    if key in MATS: return MATS[key]
    m = glass('#ffffff', '#ffffff', d, **{**kw, 'ior': kw.get('ior', 1.45) + len(MATS) * 1e-7}); m.node_tree.nodes['Volume Absorption'].inputs['Color'].default_value = (*c, 1); MATS[key] = m; return m
def graded(stops, axis=2, lo=0.0, hi=1.0, rough=0.04, trans=1.0, ior=1.45, sss=0.0, emit=0.0, noise=0.0):
    """Glass whose tint runs along an axis of the object: stops [(position 0..1, hex)]."""
    m = bpy.data.materials.new('graded'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; n = nt.nodes; l = nt.links
    tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'], sep.inputs[0]); mr = n.new('ShaderNodeMapRange'); l.new(sep.outputs[axis], mr.inputs[0]); mr.inputs[1].default_value = lo; mr.inputs[2].default_value = hi
    r = n.new('ShaderNodeValToRGB'); l.new(mr.outputs[0], r.inputs[0]); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(0.5)
    for el, (p, c) in zip(e, stops): el.position = p; el.color = (*hexc(c), 1)
    l.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rough; b.inputs['IOR'].default_value = ior; b.inputs['Transmission Weight'].default_value = trans
    if emit: l.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (0.2, 0.15, 0.1)
    return m
def milk(col, trans=0.5, rough=0.12, emit=0.0):
    """Opal glass: half see-through, half milky."""
    key = ('m', col, trans, rough, emit)
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new('milk'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*hexc(col), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = 1.45
    if emit: b.inputs['Emission Color'].default_value = (*hexc(col), 1); b.inputs['Emission Strength'].default_value = emit
    MATS[key] = m; return m

def mesh(verts, faces, mat, name='m', smooth=True, sub=0, solid=0, offset=-1, bevel=0):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(int(i) for i in f) for f in faces]); me.validate(); me.update(); me.materials.append(mat)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth()
    if solid: k = o.modifiers.new('s', 'SOLIDIFY'); k.thickness = solid; k.offset = offset; k.use_even_offset = False
    if bevel: k = o.modifiers.new('b', 'BEVEL'); k.width = bevel; k.segments = 3; k.limit_method = 'ANGLE'
    if sub: k = o.modifiers.new('u', 'SUBSURF'); k.levels = k.render_levels = sub
    return o
def spline(pts, n):   # Catmull-Rom through the points
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []; m = len(P) - 3
    for i in range(n + 1):
        t = i / n * m; k = min(int(t), m - 1); f = t - k; a, b, c, d = P[k:k + 4]; out.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)
def lathe(profile, mat, n=96, m=64, shape=None, a0=0, a1=tau, **kw):
    """Turns a profile [(radius, z)] round z. shape(theta, u) scales the radius, or returns (scale, dz)."""
    P = spline(profile, m) if m else np.array(profile, float); full = abs(a1 - a0 - tau) < 1e-6; cols = n if full else n + 1; V = []; F = []
    for j, (r, z) in enumerate(P):
        for i in range(cols):
            a = a0 + (a1 - a0) * i / n; k = shape(a, j / (len(P) - 1)) if shape else 1; k, dz = k if isinstance(k, tuple) else (k, 0); R = max(r, 1e-6) * k; V.append((R * cos(a), R * sin(a), z + dz))
    for j in range(len(P) - 1):
        for i in range(n if not full else cols):
            i2 = (i + 1) % cols if full else i + 1; F.append((j * cols + i, j * cols + i2, (j + 1) * cols + i2, (j + 1) * cols + i))
    if not full and not kw.get('solid'):   # a wedge: close its two sides and the edge along the axis
        k = len(P); F += [[j * cols for j in range(k)][::-1], [j * cols + n for j in range(k)]] + [(i + 1, i, (k - 1) * cols + i, (k - 1) * cols + i + 1) for i in range(n)]
    return mesh(V, F, mat, 'lathe', **kw)
def ball(c, r, mat, seg=40, scale=(1, 1, 1), rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=c); o = bpy.context.object; o.scale = scale
    if rot: o.rotation_euler = rot
    o.data.materials.append(mat); o.data.shade_smooth(); return o
def clones(src, places):
    """Copies of one object that share its mesh: places [(location, scale, euler)]."""
    out = []
    for loc, sc, rot in places:
        o = bpy.data.objects.new('c', src.data); bpy.context.scene.collection.objects.link(o); o.location = loc; o.scale = (sc,) * 3 if isinstance(sc, (int, float)) else sc; o.rotation_euler = rot
        for k in src.modifiers:
            q = o.modifiers.new(k.name, k.type)
            for a in ('levels', 'render_levels', 'thickness', 'offset', 'width', 'segments', 'limit_method'):
                if hasattr(k, a): setattr(q, a, getattr(k, a))
        out.append(o)
    return out
def tube(pts, rad, mat, n=16, m=40, flat=1):
    P = spline(pts, m); R = np.interp(np.linspace(0, 1, m + 1), np.linspace(0, 1, len(rad)), rad) if hasattr(rad, '__len__') else np.full(m + 1, rad); V = []; F = []
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; ref = np.array([0, -1, 0.01]); 
    for p, t, r in zip(P, T, R):
        s = np.cross(t, ref); s /= np.linalg.norm(s) + 1e-9; q = np.cross(s, t)
        for i in range(n): a = tau * i / n; V.append(p + s * cos(a) * r + q * sin(a) * r * flat)
    for j in range(m):
        for i in range(n): F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    F.append(tuple(range(n))[::-1]); F.append(tuple(m * n + i for i in range(n))); return mesh(V, F, mat, 'tube')
def leaf(base, d, up, length, width, mat, arch=0.4, cup=0.25, wave=0.0, tip=1.0, belly=0.45, thick=0.03, nu=22, nv=10, twist=0, lobes=0, serr=0.0):
    """A blade from base along d, its face toward up. arch bends it away from up toward the tip, cup curls its sides up."""
    d = np.array(d, float); d /= np.linalg.norm(d); up = np.array(up, float); up -= d * up.dot(d); up /= np.linalg.norm(up); s = np.cross(d, up); V = []; F = []; base = np.array(base, float)
    for i in range(nu + 1):
        u = i / nu; prof = (sin(pi * u ** (math.log(0.5) / math.log(belly)))) ** (0.75) if 0 < u < 1 else 0; prof = max(prof, 0.10 * (1 - u)) if u < 0.5 else (prof if tip else max(prof, (1 - ((u - 0.5) * 2) ** 4) ** 0.5)); prof = max(prof, 0.012)
        if lobes: prof *= 1 + 0.16 * sin(u * tau * lobes)
        a = arch * u; c = base + d * length * (sin(a) / arch * 1 if abs(arch) > 1e-3 else u) - up * length * ((1 - cos(a)) / arch if abs(arch) > 1e-3 else 0); un = up * cos(a) + d * sin(a); th = twist * u; sn = s * cos(th) + un * sin(th); un2 = un * cos(th) - s * sin(th)
        for j in range(nv + 1):
            v = j / nv * 2 - 1; w = prof * width / 2; V.append(c + sn * v * w + un2 * (cup * w * v * v + wave * w * sin(u * 14 + (0 if v < 0 else 2)) * abs(v) ** 2))
    for i in range(nu):
        for j in range(nv): F.append((i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j))
    return mesh(V, F, mat, 'leaf', solid=thick, offset=0, sub=1)

def shoot(name, w, h, cx=0, cz=None, px=2.4, tilt=10, oz=0.0):
    """Renders w×h units (100 = one Blender unit) centred across on cx, standing on z = 0 (or hung from z = 0) with its middle at cz."""
    if os.environ.get('ONLY') and name not in os.environ['ONLY'].split(','): return   # ONLY=a,b renders just those
    s = bpy.context.scene; cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = max(w, h) / 100; o = bpy.data.objects.new('cam', cam); s.collection.objects.link(o); s.camera = o
    a = math.radians(tilt); c = Vector((cx, 0, (h / 200 - 0.06 if cz is None else cz))); o.location = c + Vector((0, -10 * cos(a), 10 * sin(a))); o.rotation_euler = (pi / 2 - a, 0, 0)
    s.render.resolution_x = int(w * px); s.render.resolution_y = int(h * px); s.render.filepath = os.path.join(OUT, name + '.png')
    meta = os.path.join(OUT, name + '.json'); import json; json.dump([w, h, round(w / 2 - cx * 100, 1), round(h / 2 + (c.z - oz) * cos(a) * 100, 1)], open(meta, 'w'))
    import time; t = time.time(); bpy.ops.render.render(write_still=True); print('RENDERED', name, round(time.time() - t, 1), flush=True)

def fib(n, lo=-1, hi=1):
    out = []
    for i in range(n): z = lo + (hi - lo) * (i + 0.5) / n; r = sqrt(max(0, 1 - z * z)); a = i * 2.399963; out.append((r * cos(a), r * sin(a), z))
    return out
def face(d): return Vector(d).to_track_quat('Z', 'Y').to_euler()   # turns z toward d
def disc(outline, mat, y=0.0, depth=0.05, bevel=0.012):
    """A flat plate facing the camera: outline [(x, z)]."""
    n = len(outline); V = [(x, y, z) for x, z in outline] + [(x, y + depth, z) for x, z in outline]; F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = mesh(V, F, mat, 'disc', smooth=False, bevel=bevel); return o
def dome(outline, mat, y=0.0, bulge=0.07, back=0.04, rings=12, p=3.0):
    """A plump plate facing the camera, so that light slides over its cut face."""
    O = np.array(outline, float); c = (O.max(0) + O.min(0)) / 2; n = len(O); V = []; F = []; ks = [sin(pi / 2 * (i + 1) / rings) for i in range(rings)]
    for sg, b in ((-1, bulge), (1, back)):
        for k in (ks if sg < 0 else ks[-2::-1]): V += [(c[0] + (x - c[0]) * k, y + sg * b * max(0.0, 1 - k ** p) ** (1 / 2), c[1] + (z - c[1]) * k) for x, z in O]
    m = 2 * rings - 1
    for j in range(m - 1):
        for i in range(n): F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    F += [tuple(range(n))[::-1], tuple((m - 1) * n + i for i in range(n))]; return mesh(V, F, mat, 'dome')
