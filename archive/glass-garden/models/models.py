# The garden's fruit and vegetables, whole and in parts. 100 garden units are one unit here; things stand on z = 0, and
# what hangs does so from oz. Each function renders one or more pictures.
from kit import *
R = np.random.default_rng(11)
GREEN = '#28a85a'; M = {}
def model(f): M[f.__name__] = f; return f
def circle(r, n=64, cx=0, cz=0, sx=1): return [(cx + r * sx * cos(tau * i / n), cz + r * sin(tau * i / n)) for i in range(n)]
def ell(o): o.location = Vector(o.location); return o
def stem(z, h, r=0.03, lean=0.05, mat=None): tube([(0, 0, z), (lean * 0.3, 0, z + h * 0.5), (lean, 0, z + h)], [r * 1.25, r * 0.85, r * 1.2], mat or tint('#3f9a4c', 0.08))
def calyx(z, n, l, w, mat=None, rise=0.2, arch=0.7, r=0.0):
    for i in range(n): a = tau * (i + 0.3) / n; leaf((r * cos(a), r * sin(a), z), (cos(a), sin(a), rise), (0, 0, 1), l, w, mat or tint('#3cb866', 0.09), arch=arch, cup=0.15, belly=0.4, thick=0.03, nu=14, nv=6)

# ---- hanging ----
ORP = [(0, 0.03), (0.16, 0), (0.36, 0.1), (0.46, 0.34), (0.43, 0.62), (0.28, 0.8), (0.1, 0.85), (0.03, 0.835), (0, 0.83)]
def segments(col, n=10, a=(0, tau), path=0.35):
    for i in range(n):
        a0 = tau * i / n + 0.04
        if a[0] <= a0 < a[1]: lathe([(0.02, 0.1), (0.25, 0.12), (0.385, 0.3), (0.39, 0.52), (0.26, 0.72), (0.02, 0.75)], tint(col, path, rough=0.06), n=10, m=24, a0=a0, a1=a0 + tau / n - 0.08)
@model
def orange():
    reset(); lathe(ORP, tint('#ffae3c', 1.0, rough=0.05), shape=lambda a, u: 1 + 0.006 * sin(a * 23) * sin(u * 60)); segments('#ffc470', path=0.7); calyx(0.835, 5, 0.13, 0.08); stem(0.83, 0.12); shoot('orange', 104, 108, cz=0.48, tilt=6, oz=0.95)
    reset(); segments('#ffa836', path=0.42)
    for i in range(10): a = tau * i / 10; tube([(0.03 * cos(a), 0.03 * sin(a), 0.76), (0.3 * cos(a), 0.3 * sin(a), 0.68), (0.4 * cos(a), 0.4 * sin(a), 0.42), (0.3 * cos(a), 0.3 * sin(a), 0.14), (0, 0, 0.09)], 0.011, milk('#fff4dc', 0.5))
    stem(0.76, 0.18); shoot('orange_core', 104, 108, cz=0.48, tilt=6, oz=0.95)
    reset(); lathe([(0.02, 0.1), (0.25, 0.12), (0.385, 0.3), (0.39, 0.52), (0.26, 0.72), (0.02, 0.75)], tint('#ffa030', 0.36, rough=0.05), n=14, m=30, a0=-0.42, a1=0.42)
    tube([(0.0, -0.02, 0.09), (-0.01, -0.02, 0.42), (0.0, -0.02, 0.76)], 0.022, milk('#fff0d0', 0.4)); shoot('orange_seg', 60, 84, cx=0.2, cz=0.42, tilt=4, oz=0.42)
@model
def orange_peel():   # one long spiral, five times round, each turn's near and far half by itself
    r0 = 0.47; n = 26
    for k in range(5):
        for half in 'fb':
            reset()
            for r, mat, th in ((r0, tint('#ffa032', 0.17, rough=0.03), 0.04), (r0 - 0.035, milk('#fff0d4', 0.45), 0.022)):
                V = []; F = []
                for i in range(n + 1):
                    u = i / n; a = (pi if half == 'f' else 0) + pi * u * 1.0; q = (k + (0 if half == 'f' else 0.5) + u * 0.5) / 5.5   # how far down the ball
                    for j in range(7):
                        la = pi * (0.05 + 0.9 * (q + (j / 6) * 0.172)); V.append((r * sin(la) * cos(a), r * sin(la) * sin(a), 0.42 + r * 0.93 * cos(la)))
                for i in range(n):
                    for j in range(6): F.append((i * 7 + j, i * 7 + j + 1, (i + 1) * 7 + j + 1, (i + 1) * 7 + j))
                mesh(V, F, mat, solid=th, offset=0, sub=1)
            shoot(f'orange_p{k}{half}', 104, 108, cz=0.48, tilt=6, oz=0.95)
LEM = [(0, 0.0), (0.05, 0.01), (0.09, 0.06), (0.24, 0.14), (0.35, 0.36), (0.33, 0.58), (0.2, 0.77), (0.07, 0.83), (0.035, 0.87), (0, 0.88)]
def wheel(name, rind, flesh, r, n, pith='#fffbe8', tilt=2, seeds=0):
    reset(); lathe([(r * 0.9, -0.05), (r, -0.04), (r * 1.03, 0), (r, 0.04), (r * 0.9, 0.05), (r * 0.88, 0), (r * 0.9, -0.05)], tint(rind, 0.12), m=30).rotation_euler = (pi / 2, 0, 0)
    disc(circle(r * 0.92), milk(pith, 0.75, 0.15), y=0.0, depth=0.045)
    for i in range(n):
        a0 = tau * i / n + 0.05; a1 = a0 + tau / n - 0.1; rr = r * 0.86; pts = [(0.05 * r * cos((a0 + a1) / 2) * 2, 0.05 * r * sin((a0 + a1) / 2) * 2)] + [(rr * cos(a0 + (a1 - a0) * j / 8), rr * sin(a0 + (a1 - a0) * j / 8)) for j in range(9)]
        disc(pts, tint(flesh, 0.13, rough=0.08), y=-0.05, depth=0.1, bevel=0.025)
    shoot(name, r * 230, r * 230, cz=0, tilt=tilt, oz=0)
@model
def lemon():
    reset(); lathe(LEM, tint('#ffd91a', 0.85, rough=0.05), shape=lambda a, u: 1 + 0.008 * sin(a * 19 + u * 40) * sin(u * 70))
    for i in range(8): lathe([(0.02, 0.14), (0.2, 0.2), (0.27, 0.42), (0.2, 0.66), (0.02, 0.74)], tint('#fff08a', 0.5, rough=0.06), n=6, m=16, a0=tau * i / 8 + 0.06, a1=tau * (i + 1) / 8 - 0.06)
    calyx(0.86, 5, 0.09, 0.07); stem(0.86, 0.1); shoot('lemon', 86, 108, cz=0.48, tilt=5, oz=0.96); wheel('lemon_slice', '#ffd21a', '#ffe23a', 0.33, 9)
def bumps(places, c, r, mat, h=0.07, w=0.075, k=(1, 1, 1)):   # little cut cones all over a ball
    src = mesh(*cone(w, h), mat, smooth=False, bevel=0.008); src.location = (0, 0, -9)
    clones(src, [((c[0] + d[0] * r * k[0], c[1] + d[1] * r * k[1], c[2] + d[2] * r * k[2]), 1, face(d)) for d in places])
def cone(w, h, n=6): V = [(w * cos(tau * i / n), w * sin(tau * i / n), -0.03) for i in range(n)] + [(w * 0.72 * cos(tau * i / n), w * 0.72 * sin(tau * i / n), h * 0.55) for i in range(n)] + [(0, 0, h)]; return V, [tuple(range(n))[::-1]] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)]
@model
def lychee():
    c = (0, 0, 0.42); sh = tint('#ff5a62', 0.16)
    def shell(lo, hi, name, pearl):
        reset(); sh = tint('#ff6e74', 0.24 if pearl else 0.45); bumps(fib(150, lo, hi), c, 0.37, sh, h=0.06, w=0.078)
        if pearl: ball(c, 0.36, tint('#ff9a94', 0.7), 48)
        else: lathe([(0.37 * sin(acos_(lo + (hi - lo) * i / 12)), 0.42 + 0.37 * (lo + (hi - lo) * i / 12)) for i in range(13)], milk('#ffb4b4', 0.35), solid=0.02)
        if hi > 0.5: tube([(0, 0, 0.78), (0.01, 0, 0.88), (0.03, 0, 0.98)], [0.05, 0.026, 0.03], tint('#a8703a', 0.08))
        shoot(name, 100, 112, cz=0.48, tilt=6, oz=0.98)
    shell(-1, 1, 'lychee', True); shell(0.05, 1, 'lychee_cap', False); shell(-1, 0.05, 'lychee_cup', False)
    reset(); ball(c, 0.31, milk('#f8f2f4', 0.72, 0.08), 48); ball((0.02, 0, 0.42), 0.13, tint('#6a2a14', 0.2), 32, (0.8, 0.8, 1.25)); shoot('lychee_pearl', 100, 112, cz=0.48, tilt=6, oz=0.98)
def acos_(v): return math.acos(max(-1, min(1, v)))
@model
def cherry(): reset(); lathe([(0, 0.02), (0.12, 0), (0.27, 0.12), (0.3, 0.3), (0.22, 0.49), (0.1, 0.53), (0.03, 0.49), (0, 0.48)], tint('#e8203c', 0.75, rough=0.02)); shoot('cherry', 68, 64, cz=0.27, tilt=8, oz=0.5)
MAN = [(0, 0), (0.16, 0.02), (0.33, 0.2), (0.36, 0.45), (0.27, 0.74), (0.12, 0.88), (0, 0.9)]
@model
def mango():
    sh = lambda a, u: 1 + 0.12 * cos(a) * (1 - u) * 1.2
    reset(); lathe(MAN, tint('#ffb42a', 0.8, rough=0.04), shape=sh); o = lathe([(r * 1.012, z * 1.004) for r, z in MAN], graded([(0, '#ffe08a'), (0.45, '#ffd070'), (0.75, '#ff7a5a'), (1, '#e8483a')], lo=0, hi=0.9, trans=1), shape=sh); lathe([(0, 0.2), (0.12, 0.25), (0.15, 0.45), (0.1, 0.65), (0, 0.72)], milk('#ffdf9a', 0.8)); stem(0.88, 0.1, 0.03, 0.03, tint('#8a5a2a', 0.08)); shoot('mango', 92, 112, cz=0.49, tilt=5, oz=0.98)
    out = [(r * (1.1 if s > 0 else 0.95) * s, z) for s in (1, -1) for r, z in (spline(MAN, 30) if s > 0 else spline(MAN, 30)[::-1])]
    reset(); disc(out, tint('#ff9a3a', 0.2), y=0.04, depth=0.16, bevel=0.05); dome([(x * 0.93, 0.45 + (z - 0.45) * 0.93) for x, z in out], tint('#ffc42e', 0.22, rough=0.04), y=0.03, bulge=0.1); ball((0, -0.06, 0.45), 0.2, milk('#ffeab0', 0.5), 32, (0.72, 0.35, 1.4)); shoot('mango_half', 92, 112, cz=0.49, tilt=3, oz=0.98)
    reset(); q = tint('#ffb81e', 0.16, rough=0.05); skin = tint('#ff7a4a', 0.1); disc(out, skin, y=0.12, depth=0.05, bevel=0.02)   # scored and turned out, a hedgehog of cubes
    bpy.ops.mesh.primitive_cube_add(size=0.118); cu = bpy.context.object; cu.data.materials.append(q); b = cu.modifiers.new('b', 'BEVEL'); b.width = 0.02; b.segments = 3; cu.location = (0, 0, -9); pl = []
    for i in range(-3, 4):
        for j in range(8):
            x = i * 0.118; z = 0.06 + j * 0.118; lim = np.interp(z, [p[1] for p in MAN], [p[0] for p in MAN]) * 1.02
            if abs(x) < lim - 0.02: d = ((x / 0.4) ** 2 + ((z - 0.45) / 0.5) ** 2); pl.append(((x * 1.1, -0.12 + d * 0.16, 0.45 + (z - 0.45) * 1.08), (1, 1.5, 1), ((z - 0.45) * 0.8, 0, x * 0.9)))
    clones(cu, pl); shoot('mango_hog', 104, 118, cz=0.45, tilt=4, oz=0.45)
@model
def grapes():
    reset(); ball((0, 0, 0), 0.115, tint('#7a2ac8', 0.22, rough=0.05), 40, (1, 1, 1.08)); shoot('grapes_one', 28, 30, cz=0, tilt=4, px=4)
    reset(); g = tint(GREEN, 0.05)
    for a, l, w in ((2.2, 0.3, 0.2), (2.9, 0.28, 0.2), (3.7, 0.24, 0.16), (1.5, 0.24, 0.16)): leaf((0.1, 0.05, -0.12), (sin(a) * 1, -0.3, cos(a)), (0, -1, 0.3), l, w, g, arch=0.3, wave=0.12)
    tube([(0, 0, 0), (0.01, 0, -0.08), (0, 0, -0.2)], [0.028, 0.02, 0.018], tint('#8aa84a', 0.07)); tube([(-0.02, 0, -0.06), (-0.12, -0.05, -0.02), (-0.2, 0, -0.1), (-0.16, 0, -0.17), (-0.12, 0, -0.12)], [0.012, 0.009, 0.005], tint('#8ac04a', 0.04)); shoot('grapes_top', 84, 60, cx=0.03, cz=-0.18, tilt=4)
PER = [(0, 0.03), (0.2, 0), (0.42, 0.14), (0.47, 0.32), (0.38, 0.52), (0.18, 0.6), (0.05, 0.57), (0, 0.565)]
@model
def persimmon():
    sq = lambda a, u: 1 + 0.035 * cos(a * 4); cx = lambda z: calyx(z, 4, 0.27, 0.24, tint('#a8a03a', 0.07), rise=0.1, arch=0.6)
    reset(); lathe(PER, tint('#ff8a30', 0.75, rough=0.03), shape=sq); cx(0.575); stem(0.57, 0.12, 0.035, 0.02, tint('#8a6a2a', 0.08)); shoot('persimmon', 108, 84, cz=0.36, tilt=12, oz=0.69)
    reset(); lathe([(0, 0.3), (0.44, 0.3), (0.47, 0.32), (0.38, 0.52), (0.18, 0.6), (0.05, 0.57), (0, 0.565)], tint('#ff7a1e', 0.4), shape=sq); cx(0.575); stem(0.57, 0.12, 0.035, 0.02, tint('#8a6a2a', 0.08)); shoot('persimmon_top', 108, 84, cz=0.36, tilt=12, oz=0.69)
    reset(); lathe([(0, 0.03), (0.2, 0), (0.42, 0.14), (0.47, 0.3), (0.44, 0.31), (0, 0.31)], milk('#ff8a30', 0.55, 0.04), shape=sq, m=80); lathe([(0, 0.312), (0.41, 0.312), (0.42, 0.325), (0, 0.33)], tint('#ffb04a', 0.03), shape=sq, m=30)
    for i in range(8): a = tau * i / 8; leaf((0.05 * cos(a), 0.05 * sin(a), 0.345), (cos(a), sin(a), 0), (0, 0, 1), 0.24, 0.1, milk('#ffe6b0', 0.4, emit=0.15), arch=0.05, cup=0, thick=0.03)
    shoot('persimmon_bot', 108, 84, cz=0.36, tilt=26, oz=0.69)

# ---- standing ----
CAR = [(0, 0), (0.05, 0.01), (0.12, 0.13), (0.22, 0.42), (0.3, 0.78), (0.31, 1.02), (0.22, 1.16), (0.1, 1.18), (0, 1.16)]
@model
def carrot():
    reset(); lathe(CAR, tint('#ff9a2a', 0.62, rough=0.03), shape=lambda a, u: 1 + 0.012 * sin(u * 64 + 0.6 * sin(a)))
    for i in range(12):   # the pale threads that wind through it
        z = 0.12 + i * 0.086; r = np.interp(z, [p[1] for p in CAR[:7]], [p[0] for p in CAR[:7]]) * 0.93; tube([(r * cos(a), r * sin(a), z + 0.03 * sin(a) + 0.03 * a / tau) for a in np.linspace(0, tau * 0.98, 24)], 0.009, milk('#fff2c4', 0.3, emit=0.12), n=8, m=60)
    lathe([(0, 1.13), (0.12, 1.14), (0.13, 1.19), (0.06, 1.21), (0, 1.2)], tint('#e8641a', 0.12)); shoot('carrot_body', 76, 132, cz=0.6, tilt=8)
    reset(); g = graded([(0, '#0f8a48'), (0.35, '#6ad08a'), (0.75, '#d2f6e0'), (1, '#4ac088')], lo=1.15, hi=2.0)
    for a, l, w, y in ((-0.85, 0.55, 0.2, -0.05), (0.88, 0.58, 0.2, -0.03), (-0.45, 0.76, 0.21, 0.04), (0.5, 0.74, 0.21, 0.05), (0.02, 0.94, 0.23, 0), (-0.2, 0.5, 0.17, -0.1), (0.3, 0.44, 0.16, -0.12)):
        leaf((sin(a) * 0.05, y, 1.14), (sin(a), y * 1.5, cos(a)), (-sin(a) * 0.1, -1, 0.1), l, w, g, arch=0.25, cup=0.45, belly=0.62, thick=0.055, lobes=3)
    shoot('carrot_top', 130, 104, cz=1.6, tilt=8)
    reset(); dome(circle(0.28), tint('#ff9a30', 0.17), y=0, bulge=0.075, back=0.05, p=5)
    disc([((0.11 + 0.03 * cos(8 * a)) * cos(a), (0.11 + 0.03 * cos(8 * a)) * sin(a)) for a in np.linspace(0, tau, 80, endpoint=False)], milk('#ffd98a', 0.4, emit=0.1), y=-0.085, depth=0.03)
    for i in range(16): a = tau * i / 16; tube([(0.14 * cos(a), -0.076, 0.14 * sin(a)), (0.23 * cos(a), -0.05, 0.23 * sin(a))], 0.006, milk('#ffe6b0', 0.4), n=6, m=4)
    shoot('carrot_coin', 64, 64, cz=0, tilt=2)
@model
def corn():
    reset(); y, y2, w = tint('#ffd048', 0.16, rough=0.03), tint('#ffb830', 0.16, rough=0.03), tint('#fff0cc', 0.2); srcs = []
    for m in (y, y2, w): s = ball((0, 0, -9), 0.05, m, 20, (1, 0.85, 0.86)); srcs.append(s)
    lathe([(0, 0.02), (0.2, 0.04), (0.23, 0.5), (0.19, 1.1), (0.08, 1.42), (0, 1.46)], milk('#ffdc70', 0.3)); P = [[], [], []]
    for r in range(20):
        z = 0.07 + r * 0.074; rad = np.interp(z, [0, 0.1, 0.6, 1.1, 1.35, 1.52], [0.21, 0.25, 0.26, 0.225, 0.15, 0.05]); n = 16
        for i in range(n): a = tau * (i + 0.5 * (r % 2) * 0) / n; k = 2 if r > 17 else (1 if (i * 7 + r * 3) % 5 == 0 else 0); q = rad / 0.26; P[k].append(((rad * cos(a), rad * sin(a), z), (max(q, 0.45) * 1.02, 0.95, 0.86), (0, 0, a + pi / 2)))
    for s, p in zip(srcs, P): clones(s, p)
    shoot('corn_cob', 64, 166, cz=0.76, tilt=8)
    hs = lambda: graded([(0, '#f2fff0'), (0.35, '#d2f4cc'), (0.8, '#6cc878'), (1, '#1f9a4a')], lo=0, hi=1.25)
    reset(); leaf((0, 0, 0), (0.24, 0, 1), (-0.7, -1, 0.25), 1.3, 0.62, hs(), arch=-0.5, cup=0.8, belly=0.42, thick=0.03); shoot('corn_husk', 120, 140, cx=0.14, cz=0.62, tilt=8)
    reset(); leaf((0, 0, 0), (0.0, -0.2, 1), (0, 1, 0.2), 0.95, 0.6, hs(), arch=-0.4, cup=0.8, belly=0.45, thick=0.03); lathe([(0, -0.06), (0.13, -0.05), (0.15, 0.03), (0.08, 0.07), (0, 0.06)], tint('#d8f0d0', 0.2)); shoot('corn_front', 90, 120, cz=0.45, tilt=8)
    reset(); pm = milk('#fffaf0', 0.45, 0.1)
    for x, yy, z, r in ((-0.1, 0, 0.02, 0.12), (0.1, 0.02, 0.05, 0.13), (0, -0.05, 0.13, 0.12), (0.02, 0, -0.08, 0.11), (-0.06, -0.1, -0.02, 0.09), (0.09, -0.1, -0.03, 0.08)): ball((x, yy, z), r, pm, 28)
    ball((0, -0.13, 0.0), 0.05, tint('#ffb020', 0.08), 20); shoot('corn_pop', 56, 56, cz=0.03, tilt=0, px=3)
PIN = [(0, 0), (0.22, 0.01), (0.42, 0.18), (0.49, 0.5), (0.45, 0.84), (0.3, 1.06), (0.14, 1.13), (0, 1.13)]
@model
def pineapple():
    reset(); lathe(PIN, tint('#ffd034', 1.2)); prof = spline(PIN, 200); s = graded([(0, '#ffb01e'), (0.6, '#ffd84a'), (0.85, '#e0dc50'), (1, '#9ac84a')], lo=0, hi=1.13, rough=0.03); src = []; rows = 9
    dv = [(0, 0, -0.03), (0.105, 0, -0.01), (0, 0.095, -0.01), (-0.105, 0, -0.01), (0, -0.095, -0.01), (0.05, 0, 0.055), (0, 0.045, 0.055), (-0.05, 0, 0.055), (0, -0.045, 0.055), (0, 0.02, 0.075)]
    df = [(1, 2, 6, 5), (2, 3, 7, 6), (3, 4, 8, 7), (4, 1, 5, 8), (5, 6, 9), (6, 7, 9), (7, 8, 9), (8, 5, 9), (0, 2, 1), (0, 3, 2), (0, 4, 3), (0, 1, 4)]
    for r in range(rows):
        z = 0.08 + r * 0.118; k = int(np.argmin(abs(prof[:, 1] - z) + (prof[:, 0] < 0.1) * 5)); rad = prof[k, 0]; n = 14
        for i in range(n):
            a = tau * (i + 0.5 * (r % 2)) / n; t = prof[min(k + 3, 200)] - prof[max(k - 3, 0)]; nn = Vector((cos(a) * t[1], sin(a) * t[1], -t[0])).normalized(); tz = Vector((cos(a) * t[0], sin(a) * t[0], t[1])).normalized(); tx = tz.cross(nn); f = 2.12 * rad / 0.49; c = Vector((rad * cos(a), rad * sin(a), prof[k, 1]))
            V = [c + tx * v[0] * f * 0.5 * 2 * 0.98 / 1.05 * 0.52 * 1.9 / 1.9 * 1.0 + tz * v[1] * 1.12 + nn * v[2] for v in dv]; o = mesh(V, df, s, smooth=False, bevel=0.012)
            tip = c + nn * 0.07 + tz * 0.02; tube([tip, tip + nn * 0.02 + tz * 0.02, tip + nn * 0.03 + tz * 0.055], [0.013, 0.009, 0.002], tint('#b8641c', 0.03), n=6, m=5)
    shoot('pineapple_body', 114, 126, cz=0.56, tilt=8)
    reset(); g = graded([(0, '#0f7a3c'), (0.3, '#5cc070'), (0.7, '#dcf6cc'), (1, '#8ad8a0')], lo=1.05, hi=1.95)
    for ring, (n, l, w, ri) in enumerate(((7, 0.36, 0.17, 0.25), (8, 0.52, 0.18, 0.7), (7, 0.7, 0.19, 1.35), (5, 0.86, 0.19, 2.6))):
        for i in range(n): a = tau * (i + ring * 0.4) / n - 0.4; leaf((0.06 * cos(a), 0.06 * sin(a), 1.1 + ring * 0.03), (cos(a), sin(a), ri), (-cos(a) * 0.5, -sin(a) * 0.5, 1), l, w, g, arch=0.7 - ring * 0.12, cup=0.5, belly=0.38, thick=0.035, nu=14, nv=6)
    shoot('pineapple_crown', 130, 104, cz=1.5, tilt=8)
    reset(); lathe([(0.12, -0.06), (0.4, -0.06), (0.45, 0), (0.4, 0.06), (0.12, 0.06), (0.1, 0), (0.12, -0.06)], tint('#ffd83a', 0.14, rough=0.06), shape=lambda a, u: 1 + 0.03 * cos(a * 12), m=60, n=144).rotation_euler = (pi / 2 - 0.5, 0, 0)
    e = bpy.context.scene.collection.objects[-1].rotation_euler
    for i in range(12): a = tau * i / 12; o = tube([(0.16 * cos(a), 0.16 * sin(a), 0.062), (0.38 * cos(a), 0.38 * sin(a), 0.062)], [0.006, 0.01], milk('#fff6c4', 0.3, emit=0.1), n=6, m=4); o.rotation_euler = e
    shoot('pineapple_ring', 100, 92, cz=0, tilt=0)
DRA = [(0, 0), (0.18, 0.02), (0.42, 0.2), (0.48, 0.5), (0.4, 0.8), (0.24, 0.96), (0.1, 1.0), (0, 1.0)]
def scales(half=None):
    g = graded([(0, '#ff3a6a'), (0.35, '#ff7a90'), (0.7, '#d8ecb0'), (1, '#8ab83a')], lo=0, hi=1.0)   # tint runs along each scale
    pr = spline(DRA, 100)
    for r, (z, n, l) in enumerate(((0.16, 5, 0.3), (0.38, 6, 0.32), (0.6, 6, 0.34), (0.8, 5, 0.38), (0.95, 5, 0.6))):
        k = int(np.argmin(abs(pr[:, 1] - z))); rad = pr[k, 0]
        for i in range(n):
            a = tau * (i + 0.5 * (r % 2)) / n + 0.35; c = np.array((rad * cos(a) * 0.96, rad * sin(a) * 0.96, z))
            if half and (c[0] * half < 0.02 or c[1] < -0.12): continue
            m = graded([(0, '#ff2f62'), (0.4, '#ff7088'), (0.72, '#e6f0b8'), (1, '#8ab83a')], lo=z, hi=z + l * (0.9 if r > 2 else 0.6)); leaf(c - np.array((0, 0, 0.05)), (cos(a) * (0.75 if r < 4 else 0.35), sin(a) * (0.75 if r < 4 else 0.35), 0.85), (-cos(a) * 0.6, -sin(a) * 0.6, 1), l, 0.24, m, arch=-0.35 if r < 4 else 0.45, cup=0.5, belly=0.25, thick=0.04, nu=16, nv=6)
@model
def dragonfruit():
    reset(); lathe(DRA, tint('#f0285e', 0.9, rough=0.05)); s = ball((0, 0, -9), 0.009, milk('#ffc8d8', 0.4), 8); clones(s, [((x * 0.4 * 0.95, y * 0.4 * 0.95, 0.5 + z * 0.42), 1, (0, 0, 0)) for x, y, z in fib(170)]); scales(); shoot('dragonfruit', 144, 170, cz=0.74, tilt=8)
    reset(); out = [(s * r, z) for s in (1, -1) for r, z in (spline(DRA, 30) if s > 0 else spline(DRA, 30)[::-1])]
    dome(out, tint('#ff3f74', 0.2), y=0.02, bulge=0.06, back=0.2); dome([(x * 0.88, 0.5 + (z - 0.5) * 0.89) for x, z in out], milk('#fffafc', 0.3, 0.05), y=0.0, bulge=0.1); k = ball((0, 0, -9), 0.0125, glass('#1a1016', rough=0.2), 10, (1, 0.6, 1.4)); k.data.materials.clear(); k.data.materials.append(milk('#1a1018', 0.0, 0.15)); pl = []
    while len(pl) < 130:
        x, z = R.uniform(-0.42, 0.42), R.uniform(0.05, 0.95)
        if (x / 0.4) ** 2 + ((z - 0.5) / 0.43) ** 2 < 1: pl.append(((x, -0.1 * sqrt(max(0, 1 - ((x / 0.42) ** 2 + ((z - 0.5) / 0.445) ** 2) ** 1.5)) - 0.002, z), 1, (0, R.uniform(0, 3), 0)))
    clones(k, pl); scales(1); scales(-1); shoot('dragonfruit_half', 144, 170, cz=0.74, tilt=3)
POM = [(0, 0), (0.2, 0.015), (0.42, 0.16), (0.51, 0.45), (0.44, 0.73), (0.26, 0.89), (0.12, 0.93), (0.1, 0.96), (0, 0.95)]
def crown(z=0.92, col=None):
    for i in range(6): a = tau * i / 6 + 0.25; leaf((0.09 * cos(a), 0.09 * sin(a), z), (cos(a) * 0.5, sin(a) * 0.5, 1), (-cos(a), -sin(a), 0.4), 0.27, 0.14, col or graded([(0, '#c8202c'), (0.45, '#e8842a'), (1, '#ffd86a')], lo=z, hi=z + 0.25), arch=-0.8, cup=0.4, belly=0.25, thick=0.03, nu=14, nv=6)
def arils(test, mat, step=0.105, jig=0.012, r=0.05):
    s = [ball((0, 0, -9), r, m, 20, (1, 1, 1.18)) for m in mat]; P = [[] for _ in mat]; k = 0
    for iz in range(-6, 7):
        for iy in range(-6, 7):
            for ix in range(-6, 7):
                p = np.array(((ix + 0.5 * ((iy + iz) % 2)) * step, (iy + iz % 2 * 0.33) * step * 0.87, iz * step * 0.86)) + R.uniform(-jig, jig, 3)
                if test(p): P[k % len(mat)].append((p, 1, tuple(R.uniform(-0.6, 0.6, 3)))); k += 1
    for a, b in zip(s, P): clones(a, [((p[0], p[1], p[2] + 0.47), c, e) for p, c, e in b])
RUBY = ('#e80c34', '#ff2a50', '#d00428')
@model
def pomegranate():
    reset(); o = lathe(POM, tint('#ff9aa6', 1.1, rough=0.0, ior=1.3), n=16, m=9, smooth=False, bevel=0.012); arils(lambda p: p[0] ** 2 + p[1] ** 2 + (p[2] * 1.02) ** 2 < 0.335 ** 2 and abs(p[0] - 0.02) > 0.012, [tint(c, 0.13, rough=0.02) for c in RUBY]); crown(); shoot('pomegranate', 118, 134, cz=0.61, tilt=9)
    bpy.context.view_layer.update(); f = Matrix.Rotation(pi, 4, 'X')   # and head down, as it hangs
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH': o.matrix_world = f @ o.matrix_world
    stem(-0.02, 0.1, 0.035, 0.02, tint('#8a7a3a', 0.08)); shoot('pomegranate_hung', 118, 136, cz=-0.55, tilt=6, oz=0.04)
    reset(); arils(lambda p: p[0] ** 2 + p[1] ** 2 + p[2] ** 2 < 0.37 ** 2 and p[2] < 0.12 + 0.1 * cos(p[0] * 9), [tint(c, 0.13, rough=0.02) for c in RUBY]); lathe([(0, 0), (0.2, 0.015), (0.42, 0.16), (0.47, 0.27)], tint('#ff8a98', 0.08), n=60, solid=0.03); shoot('pomegranate_heap', 118, 80, cz=0.36, tilt=12)
    reset(); a0, a1 = pi / 2 - 0.62, pi / 2 + 0.62; tp = lambda a, u: 1; pr = POM[:7]; lathe(pr, tint('#ff5a70', 0.09), n=20, a0=a0, a1=a1, solid=0.045); lathe([(r * 0.93, 0.02 + z * 0.96) for r, z in pr], milk('#ffe2dc', 0.6), n=20, a0=a0 + 0.05, a1=a1 - 0.05, solid=0.015); s = ball((0, 0, -9), 0.05, tint(RUBY[0], 0.13, rough=0.02), 20, (1, 1, 1.18)); clones(s, [((x, 0.36 - abs(x) * 0.25 - abs(z - 0.45) * 0.3, z), 1, (0, 0, 0)) for x, z in ((-0.12, 0.5), (0, 0.56), (0.11, 0.48), (-0.05, 0.4), (0.06, 0.37), (-0.1, 0.3), (0.0, 0.28), (0.1, 0.27))]); shoot('pomegranate_petal', 76, 110, cz=0.46, tilt=6)
    reset(); ball((0, 0, 0), 0.05, tint(RUBY[1], 0.14, rough=0.02), 32, (1, 1, 1.2)); ball((0, 0, 0), 0.018, milk('#ffd8c8', 0.3), 16, (0.8, 0.8, 1.6)); shoot('pomegranate_aril', 14, 15, cz=0, tilt=0, px=6)
def ribs(a, u): return 1 - 0.13 * (0.5 - 0.5 * cos(a * 10)) ** 0.6 * sin(pi * min(1, max(0, u))) ** 0.7 if False else 1 - 0.14 * (1 - abs(sin(a * 5))) ** 1.6 * sin(pi * u) ** 0.5
PUM = [(0, 0.05), (0.2, 0), (0.52, 0.12), (0.68, 0.4), (0.56, 0.7), (0.3, 0.84), (0.1, 0.8), (0, 0.76)]
@model
def pumpkin():
    def lid(): stem(0.76, 0.26, 0.055, 0.1, tint('#4a9a4a', 0.12)); leaf((0.05, -0.05, 0.86), (1, -0.4, 0.35), (0, -0.3, 1), 0.42, 0.34, tint(GREEN, 0.06), arch=0.6, wave=0.12); tube([(0, -0.04, 0.84), (-0.2, -0.1, 0.98), (-0.34, -0.1, 0.9), (-0.3, -0.1, 0.8), (-0.24, -0.1, 0.86)], [0.018, 0.012, 0.006], tint('#5ab862', 0.04))
    reset(); lathe(PUM, tint('#ff8a1e', 0.95, rough=0.04), n=180, shape=ribs); lid(); shoot('pumpkin', 154, 126, cz=0.52, tilt=11)
    P2 = [(0, 0.05), (0.2, 0), (0.52, 0.12), (0.68, 0.4), (0.56, 0.7), (0.38, 0.81)]
    reset(); lathe(P2, tint('#ff8a1e', 0.12, rough=0.05), n=180, shape=ribs, solid=0.07); E = milk('#ffcf3a', 0.0, emit=0.9); y = -0.7
    for d in (-1, 1): disc([(d * 0.13, 0.46), (d * 0.36, 0.46), (d * 0.25, 0.62)], E, y=y, depth=0.05)
    disc([(-0.045, 0.37), (0.045, 0.37), (0, 0.45)], E, y=y - 0.02, depth=0.05); up = [(x, 0.31 - 0.05 * (1 - (x / 0.4) ** 2) + (0.05 if i % 4 == 2 else 0) * -1) for i, x in enumerate(np.linspace(-0.4, 0.4, 13))]; lo = [(x, 0.31 - 0.17 * (1 - (x / 0.4) ** 2) + (0.045 if i % 4 == 1 else 0)) for i, x in enumerate(np.linspace(0.4, -0.4, 13))]; disc(up + lo[1:-1], E, y=y, depth=0.05)
    lathe([(0, 0.09), (0.3, 0.1), (0.42, 0.14)], milk('#ffb040', 0, emit=1.6), m=6); shoot('pumpkin_jack', 154, 126, cz=0.52, tilt=11)
    reset(); lathe([(0, 0.74), (0.2, 0.78), (0.37, 0.8), (0.3, 0.845), (0.1, 0.815), (0, 0.78)], tint('#ff8a1e', 0.14), n=120, shape=lambda a, u: 1 - 0.1 * (1 - abs(sin(a * 5))) ** 1.6); lid(); shoot('pumpkin_lid', 100, 60, cz=0.9, tilt=11, oz=0.8)
AUB = [(0, 0), (0.18, 0.02), (0.34, 0.2), (0.35, 0.44), (0.24, 0.76), (0.17, 0.98), (0.1, 1.08), (0, 1.1)]
def aubcap(): calyx(1.07, 6, 0.3, 0.13, rise=-0.35, arch=0.5, r=0.05); stem(1.06, 0.22, 0.045, 0.08)
@model
def aubergine():
    reset(); lathe(AUB, tint('#7a2ad0', 0.55, rough=0.02)); aubcap(); shoot('aubergine', 84, 140, cz=0.64, tilt=8, oz=0); reset(); aubcap(); shoot('aubergine_cap', 70, 60, cz=1.1, tilt=8, oz=1.1)
    out = [(s * r * 0.95, z) for s in (1, -1) for r, z in (spline(AUB, 30) if s > 0 else spline(AUB, 30)[::-1])]; reset(); dome(out, tint('#8a3ae0', 0.14), y=0.02, bulge=0.04, back=0.06); dome([(x * 0.9, 0.54 + (z - 0.54) * 0.94) for x, z in out], milk('#fbf6dc', 0.45, 0.05), y=0.0, bulge=0.07); k = ball((0, 0, -9), 0.014, tint('#c8a05a', 0.02), 10, (0.8, 0.5, 1.5)); clones(k, [((sgn * (0.1 + 0.05 * sin(i)), -0.068, 0.2 + i * 0.065), 1, (0, sgn * 0.2, 0)) for sgn in (-1, 1) for i in range(10)]); shoot('aubergine_slice', 76, 118, cz=0.55, tilt=2, oz=1.1)
def floret(c, r, n=120, mat=None, seed=0):
    m = mat or milk('#fffcf0', 0.72, 0.05, emit=0.035); ball(c, r * 0.86, milk('#eef0d8', 0.5), 24); s = ball((0, 0, -9), r * 0.17, m, 14); rr = np.random.default_rng(seed); clones(s, [((c[0] + x * r * 0.92, c[1] + y * r * 0.92, c[2] + z * r * 0.86), float(rr.uniform(0.7, 1.35)), (0, 0, 0)) for x, y, z in fib(n, -0.35, 1)])
FL = [(0, 0.05, 0.72, 0.27), (-0.28, 0.05, 0.62, 0.24), (0.29, 0.05, 0.62, 0.24), (-0.16, -0.2, 0.55, 0.24), (0.17, -0.22, 0.53, 0.24), (-0.42, -0.08, 0.42, 0.2), (0.43, -0.08, 0.42, 0.2), (0, -0.36, 0.36, 0.22), (-0.27, -0.32, 0.33, 0.19), (0.28, -0.33, 0.32, 0.19), (0, 0.3, 0.55, 0.24)]
def bowl(front=True, back=True):
    m = graded([(0, '#f8fff0'), (0.3, '#e4f8c4'), (0.7, '#a8de70'), (1, '#5cb448')], lo=0, hi=0.95, trans=1)
    for i, (a, l, w, t) in enumerate(((0.35, 0.95, 0.72, 0.7), (pi - 0.35, 0.95, 0.72, 0.7), (pi / 2, 1.05, 0.8, 1.6), (1.1, 0.95, 0.66, 1.2), (pi - 1.1, 0.95, 0.66, 1.2), (-0.4, 0.72, 0.62, 0.45), (pi + 0.4, 0.72, 0.62, 0.45), (-pi / 2, 0.46, 0.66, 0.6), (-1.05, 0.56, 0.5, 0.42), (pi + 1.05, 0.56, 0.5, 0.42))):
        if (i > 4 and not front) or (i <= 4 and not back): continue
        c, s = cos(a), sin(a); b = np.array((0.16 * c, 0.16 * s, 0.02)); d = np.array((c, s, t)); d = d / np.linalg.norm(d); u = np.array((-c * t, -s * t, 1)); leaf(b, d, u, l, w, m, arch=-0.75, cup=0.45, wave=0.13, tip=0, belly=0.62, thick=0.022, nu=24, nv=12)
        for v in (0,): tube([tuple(b + d * l * (sin(0.75 * q) / 0.75) + u / np.linalg.norm(u) * (l * (1 - cos(0.75 * q)) / 0.75 + 0.025)) for q in np.linspace(0, 0.85, 8)], [0.045, 0.02, 0.006], milk('#fbfff0', 0.5), n=8, m=16)
@model
def cauliflower():
    reset(); bowl()
    for i, (x, y, z, r) in enumerate(FL): floret((x, y, z), r, seed=i)
    shoot('cauliflower', 176, 130, cz=0.5, tilt=14); reset(); bowl(); shoot('cauliflower_bowl', 176, 130, cz=0.5, tilt=14)
    reset(); floret((0, 0, 0.32), 0.24, 130, seed=4); tube([(0, 0, 0), (0, 0, 0.12), (0, 0, 0.26)], [0.06, 0.07, 0.15], milk('#eef6d0', 0.7)); shoot('cauliflower_floret', 60, 64, cz=0.29, tilt=8, oz=0.28)
def cableaf(a, rad, h, w, t, col, arch=-1.0):
    c, s = cos(a), sin(a); b = np.array((0.1 * c, 0.1 * s, 0.02)); d = np.array((c, s, t)); d = d / np.linalg.norm(d); u = np.array((-c * t, -s * t, 1.0)); leaf(b, d, u, h, w, col, arch=arch, cup=0.55, wave=0.1, tip=0, belly=0.6, thick=0.022, nu=24, nv=12); un = u / np.linalg.norm(u)
    for k in range(-2, 3):
        pts = []
        for q in np.linspace(0, 0.86, 9): aa = -arch * q; side = np.cross(d, un) * k * w * 0.17 * sin(q * 2); pts.append(tuple(b + d * h * sin(aa) / -arch + un * (h * (1 - cos(aa)) / -arch + 0.012 + 0.55 * w / 2 * (k * 0.34 * sin(q * 2)) ** 2) + side))
        tube(pts, [0.028 if k == 0 else 0.014, 0.004], milk('#f4ffe4', 0.5), n=6, m=16)
@model
def cabbage():
    gc = lambda: graded([(0, '#fcfff4'), (0.35, '#e8fad0'), (0.75, '#b0e48c'), (1, '#58be66')], lo=0, hi=0.95); heart = lambda: (ball((0, 0, 0.45), 0.36, tint('#bfe88a', 0.6), 48, (1, 1, 0.95)), [leaf((0.0, -0.05, 0.1), (sin(q) * 0.7, -0.75, 0.55), (0, 0.6, 1), 0.72, 0.5, tint('#c4ec94', 0.05), arch=-1.5, cup=0.6, tip=0, belly=0.6, thick=0.02) for q in (-0.7, 0.75, 0)])
    reset(); heart(); g = gc()
    for a, h, w, t in ((pi / 2, 1.0, 0.85, 1.5), (0.6, 0.95, 0.8, 1.0), (pi - 0.6, 0.95, 0.8, 1.0), (-0.15, 0.85, 0.72, 0.55), (pi + 0.15, 0.85, 0.72, 0.55), (-0.85, 0.72, 0.66, 0.5), (pi + 0.85, 0.72, 0.66, 0.5), (-pi / 2, 0.58, 0.68, 0.5)): cableaf(a, 0, h, w, t, g)
    shoot('cabbage', 172, 128, cz=0.5, tilt=14)
    reset(); heart(); shoot('cabbage_heart', 90, 92, cz=0.42, tilt=14)
    reset(); cableaf(-0.6, 0, 0.95, 0.8, 1.0, gc()); shoot('cabbage_leaf', 110, 104, cx=0.34, cz=0.42, tilt=14)
@model
def tomato():
    reset(); lathe([(0, 0.02), (0.2, 0), (0.4, 0.14), (0.44, 0.34), (0.34, 0.56), (0.16, 0.63), (0.05, 0.59), (0, 0.58)], tint('#ff4a34', 1.0, rough=0.02), n=120, shape=lambda a, u: 1 - 0.035 * (1 - abs(sin(a * 2.5))) ** 2 * sin(pi * u) * (0.4 + u)); calyx(0.6, 6, 0.28, 0.1, rise=0.25, arch=0.9); stem(0.58, 0.16, 0.03, 0.04); shoot('tomato', 98, 86, cz=0.38, tilt=10, oz=0.74)
STR = [(0, 0), (0.07, 0.01), (0.18, 0.16), (0.3, 0.4), (0.31, 0.58), (0.2, 0.7), (0.07, 0.7), (0, 0.69)]
@model
def strawberry():
    top = lambda: (calyx(0.7, 8, 0.27, 0.12, rise=0.35, arch=1.0), stem(0.69, 0.14, 0.022, 0.05))
    reset(); lathe(STR, tint('#f42a48', 0.55, rough=0.03)); s = ball((0, 0, -9), 0.02, tint('#ffd84a', 0.03), 12, (0.8, 0.5, 1.3)); pr = spline(STR, 100); pl = []
    for r in range(8):
        z = 0.08 + r * 0.074; rad = np.interp(z, pr[:62, 1], pr[:62, 0]) + 0.004; n = max(4, int(rad * 34))
        for i in range(n): a = tau * (i + 0.5 * (r % 2)) / n; pl.append(((rad * cos(a), rad * sin(a), z), 1, (0, 0, a + pi / 2)))
    clones(s, pl); top(); shoot('strawberry', 80, 94, cz=0.41, tilt=7, oz=0)
    out = [(s * r, z) for s in (1, -1) for r, z in (spline(STR, 30) if s > 0 else spline(STR, 30)[::-1])]; k = lambda f: [(x * f, 0.4 + (z - 0.4) * f) for x, z in out]; reset(); dome(k(1), tint('#f43a54', 0.16), y=0.02, bulge=0.05, back=0.12); dome(k(0.87), tint('#ff8a96', 0.16), y=0, bulge=0.09); dome(k(0.42), milk('#fff0ee', 0.3, emit=0.1), y=-0.05, bulge=0.06); top(); shoot('strawberry_half', 80, 94, cz=0.41, tilt=3, oz=0)
    reset(); h = [(0.16 * 1.0 * sin(t) ** 3, (0.13 * cos(t) - 0.05 * cos(2 * t) - 0.02 * cos(3 * t) - 0.01 * cos(4 * t))) for t in np.linspace(0, tau, 60, endpoint=False)]; dome(h, tint('#ff5a80', 0.16), y=0, bulge=0.11, back=0.08, p=2); shoot('heart', 40, 38, cz=-0.01, tilt=0, px=4)
def striped():
    m = bpy.data.materials.new('stripe'); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; l = nt.links; b = n['Principled BSDF']; tc = n.new('ShaderNodeTexCoord'); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 5; l.new(tc.outputs['Object'], no.inputs['Vector']); add = n.new('ShaderNodeVectorMath'); add.operation = 'MULTIPLY_ADD'; l.new(no.outputs['Color'], add.inputs[0]); add.inputs[1].default_value = (0.16, 0.16, 0); l.new(tc.outputs['Object'], add.inputs[2])
    sep = n.new('ShaderNodeSeparateXYZ'); l.new(add.outputs[0], sep.inputs[0]); at = n.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; l.new(sep.outputs[0], at.inputs[0]); l.new(sep.outputs[1], at.inputs[1]); mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(at.outputs[0], mu.inputs[0]); mu.inputs[1].default_value = 11; si = n.new('ShaderNodeMath'); si.operation = 'SINE'; l.new(mu.outputs[0], si.inputs[0]); r = n.new('ShaderNodeValToRGB'); l.new(si.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].position = 0.1; e[0].color = (*hexc('#c8f2a0'), 1); e[1].position = 0.45; e[1].color = (*hexc('#1a7a3a'), 1); l.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.03; b.inputs['Transmission Weight'].default_value = 0.9; b.inputs['IOR'].default_value = 1.45; return m
@model
def melon():
    P = [(0, 0), (0.3, 0.02), (0.6, 0.24), (0.66, 0.5), (0.56, 0.78), (0.28, 0.96), (0, 0.98)]
    reset(); lathe(P, striped(), n=120); stem(0.96, 0.14, 0.035, 0.08); tube([(0, 0, 1.0), (-0.12, -0.05, 1.08), (-0.2, -0.05, 1.0), (-0.15, -0.05, 0.96)], [0.014, 0.006], tint('#5ab862', 0.04)); shoot('melon', 142, 122, cz=0.52, tilt=10)
    reset(); disc(circle(0.52, 80, 0, 0.5, 0.62), tint('#2a9a48', 0.1), y=0.03, depth=0.1, bevel=0.04); disc(circle(0.475, 80, 0, 0.5, 0.62), milk('#f2ffe0', 0.5), y=0, depth=0.06); dome(circle(0.44, 80, 0, 0.5, 0.6), milk('#ff4a5c', 0.4, 0.04, emit=0.12), y=-0.0, bulge=0.09); k = ball((0, 0, -9), 0.028, milk('#22141a', 0.0, 0.1), 14, (0.75, 0.5, 1.3)); clones(k, [((0.62 * r * cos(a), -0.09, 0.5 + r * sin(a)), 1, (0, pi / 2 - a, 0)) for r, n in ((0.17, 6), (0.31, 11)) for a in [tau * (i + r) / n for i in range(n)]]); shoot('melon_half', 80, 122, cz=0.52, tilt=3)
    reset(); th = np.linspace(-0.62, 0.62, 16); arc = lambda r: [(r * sin(t), 0.8 - r * cos(t)) for t in th]
    disc([(0, 0.8)] + arc(0.78), tint('#2a9a48', 0.08), y=0.02, depth=0.09, bevel=0.02); disc([(0, 0.8)] + arc(0.72), milk('#f2ffe0', 0.5), y=0, depth=0.05); disc([(0, 0.79)] + arc(0.68), milk('#ff4a5c', 0.4, 0.04, emit=0.12), y=-0.05, depth=0.09, bevel=0.03); k = ball((0, 0, -9), 0.026, milk('#22141a', 0, 0.1), 14, (0.75, 0.5, 1.3)); clones(k, [((x, -0.055, z), 1, (0, x * 1.2, 0)) for x, z in ((0, 0.55), (-0.1, 0.4), (0.1, 0.4), (0, 0.26), (-0.2, 0.28), (0.2, 0.28))]); shoot('melon_slice', 100, 88, cz=0.4, tilt=3)
    reset(); ball((0, 0, 0), 0.05, milk('#22141a', 0, 0.08), 20, (0.72, 0.5, 1.2)); shoot('seed', 12, 15, cz=0, tilt=0, px=6)
def pot():
    lathe([(0, 0), (0.27, 0), (0.31, 0.05), (0.34, 0.36), (0.35, 0.4), (0.3, 0.41), (0.29, 0.34), (0, 0.34)], milk('#ffffff', 0.25, 0.08), shape=lambda a, u: 1 + 0.05 * abs(cos(2 * a)) ** 0.5 * 0, m=60); s = ball((0, 0, -9), 0.035, milk('#f0d2b4', 0.5), 10); rr = np.random.default_rng(2); clones(s, [((r * cos(a), r * sin(a), 0.36 + rr.uniform(-0.01, 0.02)), float(rr.uniform(0.6, 1.2)), (0, 0, 0)) for r, a in [(0.28 * sqrt(i / 90), i * 2.4) for i in range(90)]])
@model
def cactus():
    reset(); pot(); g = tint('#26a848', 0.32); s = ball((0, 0, -9), 0.02, tint('#7ae08a', 0.05), 10)
    for x, z, r in ((0.05, 0.6, 0.25), (-0.17, 0.96, 0.22), (0.12, 1.27, 0.2)): ball((x, 0, z), r, g, 48, (1, 0.62, 1)); clones(s, [((x + a * r, b * r * 0.62, z + c * r), 1, (0, 0, 0)) for a, b, c in fib(60)])
    for i in range(5): a = tau * i / 5; leaf((0.24, -0.02, 1.43), (cos(a), -0.4, sin(a) + 0.4), (0, -1, 0), 0.1, 0.075, tint('#ffb020', 0.04), arch=-0.5, thick=0.025, nu=10, nv=4)
    shoot('cactus', 100, 166, cz=0.74, tilt=10)
@model
def saguaro():
    reset(); pot(); g = tint('#4aa820', 0.22); tube([(0, 0, 0.32), (0.0, 0, 0.9), (0, 0, 1.42), (0, 0, 1.47)], [0.1, 0.11, 0.105, 0.04], g, n=28); tube([(0, 0, 0.72), (-0.18, 0, 0.74), (-0.28, 0, 0.86), (-0.28, 0, 1.1), (-0.28, 0, 1.13)], [0.06, 0.075, 0.075, 0.03], g, n=24); tube([(0, 0, 0.86), (0.18, 0, 0.87), (0.29, 0, 1.0), (0.29, 0, 1.28), (0.29, 0, 1.31)], [0.06, 0.075, 0.075, 0.03], g, n=24); s = ball((0, 0, -9), 0.008, tint('#b8e890', 0.02), 8); rr = np.random.default_rng(5); clones(s, [((0.108 * cos(a), 0.108 * sin(a), z), 1, (0, 0, 0)) for a, z in zip(rr.uniform(0, tau, 70), rr.uniform(0.42, 1.42, 70))]); shoot('saguaro', 100, 166, cz=0.74, tilt=10)
@model
def mushroom():
    reset(); lathe([(0, 0), (0.13, 0.01), (0.14, 0.12), (0.09, 0.34), (0.09, 0.52), (0, 0.53)], milk('#fbf4e6', 0.7)); C = [(0, 0.44), (0.2, 0.46), (0.36, 0.43), (0.41, 0.5), (0.34, 0.7), (0.17, 0.83), (0, 0.86)]; lathe(C, tint('#ee3422', 0.42, rough=0.03)); pr = spline(C, 100)
    for i in range(24): a = tau * i / 24; tube([(0.1 * cos(a), 0.1 * sin(a), 0.445), (0.33 * cos(a), 0.33 * sin(a), 0.425)], 0.008, milk('#fff2e6', 0.4), n=6, m=3)
    for x, y, z, r in ((-0.16, -0.27, 0.67, 0.06), (0.06, -0.2, 0.76, 0.066), (0.22, -0.26, 0.62, 0.05), (0.0, -0.37, 0.56, 0.045), (-0.32, -0.14, 0.58, 0.04), (0.33, 0.0, 0.66, 0.045), (-0.08, 0.05, 0.85, 0.05)): ball((x, y, z), r, milk('#ffffff', 0.4), 20, (1, 1, 0.8))
    shoot('mushroom', 92, 98, cz=0.43, tilt=7)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in (sys.argv[1:] or M): 
        try: M[n]()
        except Exception as e:
            import traceback; traceback.print_exc(); print('FAILED', n, e, flush=True)
