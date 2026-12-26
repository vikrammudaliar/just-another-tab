# The room: walls, window, curtains, desk and everything on it. python room.py [group…]  renders one picture per light.
from kit import *
R = random.Random(4)

SOFT = []   # what can move: curtains, their ties, the plants' stems and leaves; made of rows x columns of points (soft.py)
def soft(kind, o, rows, cols, **k): SOFT.append(dict(kind=kind, o=o, rows=rows or len(o.data.vertices) // cols, cols=cols, **k)); return o

def build():
    SOFT.clear()
    wall = mat('#ead9c4', .9, bump=(90, .25), noise2=('#e4d0b8', 2.2, (1, 1, 1)))
    white = mat('#f3ece0', .45, coat=.1, bump=(40, .04)); walnut = wood('#5d3a26', '#3d2417', 'x', .56, 0, 2.6); oak = wood('#b98552', '#96663a', 'x'); oakz = wood('#a8743f', '#8a5a30', 'z')
    brass = mat('#d2a04c', .28, metal=1); black = mat('#1c1b1d', .4)
    WX, Z0, Z1 = .73, .12, 1.06   # the window
    # shell of the room
    T = .12
    box(-2.4, -WX - .05, 1, 1 + T, -.8, 1.9, wall, 0); box(WX + .05, 2.4, 1, 1 + T, -.8, 1.9, wall, 0); box(-WX - .05, WX + .05, 1, 1 + T, Z1 + .05, 1.9, wall, 0); box(-WX - .05, WX + .05, 1, 1 + T, -.8, Z0 - .02, wall, 0)
    for b in ((-2.5, -2.4, -2.8, 1.1, -.8, 1.9), (2.4, 2.5, -2.8, 1.1, -.8, 1.9), (-2.5, 2.5, -2.9, -2.8, -.8, 1.9), (-2.5, 2.5, -2.9, 1.1, 1.9, 2)): box(*b, wall, 0)
    box(-2.5, 2.5, -2.9, 1.1, -.9, -.8, mat('#8a6040', .6), 0)
    # window: frame, transom, two mullions, the casing round it, the sill
    fw = .034
    for x0, x1, z0, z1 in ((-WX - .05, -WX, Z0, Z1 + .05), (WX, WX + .05, Z0, Z1 + .05), (-WX, WX, Z1, Z1 + .05), (-WX, WX, Z0 - .02, Z0 + .03)): box(x0, x1, 1.0, 1.1, z0, z1, white, .004)
    zt = Z1 - .19; box(-WX, WX, 1.035, 1.075, zt - .013, zt + .013, white, .004)
    for x in (-WX / 3, WX / 3): box(x - .011, x + .011, 1.035, 1.075, zt, Z1, white, .004)
    for x0, x1, z0, z1 in ((-WX - .115, -WX - .04, Z0 - .02, Z1 + .115), (WX + .04, WX + .115, Z0 - .02, Z1 + .115), (-WX - .13, WX + .13, Z1 + .04, Z1 + .12)): box(x0, x1, .975, 1.0, z0, z1, white, .006)
    box(-WX - .15, WX + .15, .80, 1.03, Z0 - .03, Z0, white, .008); box(-WX - .12, WX + .12, .955, 1.0, Z0 - .09, Z0 - .03, white, .006)
    # curtains: soft linen, hanging in folds from a rod
    linen = mat('#f1e4cf', .9, sheen=.3, trans=.42, bump=(220, .12))
    zr = 1.155; tube([(-1.12, .9, zr), (1.12, .9, zr)], .0095, brass, smooth=0)
    for s in (-1, 1):
        ball((s * 1.13, .9, zr), .02, brass); box(s * 1.07 - .006, s * 1.07 + .006, .9, 1, zr - .006, zr + .006, brass, .002)
        v, f = [], []; nu, nv = 150, 60
        for j in range(nv + 1):
            q = j / nv; z = zr - .012 - q * (zr + .0 - .015); g = math.exp(-((q - .66) / .24) ** 2) * .5   # gathered by the tie
            for i in range(nu + 1):
                u = i / nu; wid = .30 * (1 - g * .75); x = s * (1.045 - wid * u - g * .02); ph = u * tau * 5.5
                y = .9 + (.021 + .014 * q) * (1 - g * .35) * sin(ph + .5 * sin(q * 3 + u * 5)) + .006 * sin(ph * 2.3 + q * 4) + .012 * g
                v.append((x + s * .006 * sin(ph * 1.3 + q * 5), y - .015 * q, z))
        for j in range(nv):
            for i in range(nu): a = j * (nu + 1) + i; f.append((a, a + 1, a + nu + 2, a + nu + 1))
        soft('curtain', add('curtain', v, f, linen), nv + 1, nu + 1, side=s)
        tz = zr - .66 * zr; band = [(s * 1.05, .96, tz + .03), (s * 1.045, .872, tz + .012), (s * .96, .856, tz - .004), (s * .872, .868, tz + .004), (s * .866, .93, tz + .01), (s * .93, .97, tz + .02)]; [soft('tie', tube([(a, b, c + k * .009) for a, b, c in band], .0062, mat('#b9693d', .85, sheen=.3, bump=(200, .4))), None, 12, side=s) for k in (-1, 0, 1)]
        for k in range(7): x = s * (1.03 - k * .046); lathe([(.0135, -.003), (.0165, 0), (.0135, .003), (.0115, 0), (.0135, -.003)], brass, (x, .9, zr - .004), (0, pi / 2, 0), 24)
    # fairy lights looped over the rod and down the casing: a wire and little bulbs
    pts = []
    for i in range(61): u = i / 60; x = lerp(-1.08, 1.08, u); pts.append((x, .865 - .012 * sin(u * 40), zr - .012 - .062 * abs(sin(u * pi * 5)) ** .8))
    tube(pts, .0016, mat('#4d5a3c', .6), 6, smooth=1)
    bulbs = [pts[i] for i in range(1, 60, 3)]; BULBS[:] = [(x, y, z - .012) for x, y, z in bulbs]
    for b in BULBS: lathe([(.0001, -.011), (.005, -.007), (.0062, 0), (.0045, .008), (.003, .012)], mat('#fff2d8', .3, emit='#ffc270', power=0, key='bulb'), b, n=16)
    # the desk: a wide walnut top
    box(-2.3, 2.3, -.9, .955, -.045, 0, walnut, .006)
    # ---- on the wall
    def frame(x, z, w, h, art, fr):
        box(x - w / 2, x + w / 2, .978, 1, z - h / 2, z + h / 2, fr, .004); box(x - w / 2 + .014, x + w / 2 - .014, .974, .98, z - h / 2 + .014, z + h / 2 - .014, mat('#f7f0e2', .8), 0); art(x, z, w - .07, h - .08)
    disc = lambda x, z, r, c, y=.972, sx=1, sz=1: add('d', [(x + sx * r * cos(tau * i / 48), y, z + sz * r * sin(tau * i / 48)) for i in range(48)], [tuple(range(48))], mat(c, .85), False)
    def hills(x, z, w, h):
        add('p', [(x - w / 2, .9735, z - h / 2), (x + w / 2, .9735, z - h / 2), (x + w / 2, .9735, z + h / 2), (x - w / 2, .9735, z + h / 2)], [(0, 1, 2, 3)], mat('#f0c9a0', .85), False); disc(x + w * .16, z + h * .14, w * .17, '#d9663f')
        for k, (c, b) in enumerate((('#c98f6b', .05), ('#7f8f7a', -.12), ('#3f5f5c', -.28))):
            top = [(x - w / 2 + w * i / 24, .9715 - k * .0005, z + h * (b + .07 * sin(i * .42 + k * 2.1) + .03 * sin(i * .9 + k))) for i in range(25)]; add('h', top + [(x + w / 2, .9715 - k * .0005, z - h / 2), (x - w / 2, .9715 - k * .0005, z - h / 2)], [tuple(range(27))], mat(c, .85), False)
    def fern(x, z, w, h):
        tube([(x, .972, z - h * .46), (x + w * .04, .972, z), (x - w * .02, .972, z + h * .42)], .002, mat('#4f6b4a', .8), 6)
        for i in range(9):
            for s in (-1, 1): q = i / 9; leaf(mat('#5d7d56', .8), w * .42 * (1 - q * .72), .011 * (1 - q * .5), (x + w * .03 * sin(q * 3), .972, z - h * .34 + q * h * .72), (s, 0, .55), (0, -1, 0), .0, 0)
    frame(-1.36, .80, .27, .35, hills, wood('#6d4629', '#54331c', 'z')); frame(-1.13, .52, .165, .21, fern, brass)
    # a shelf at the right with books, a trailing plant and a little clock
    box(1.13, 1.72, .80, 1, .66, .682, oak, .004)
    for x in (1.22, 1.62): box(x - .008, x + .008, .84, 1, .60, .66, brass, .003)
    def book(x, y, z, t, h, d, c, rot=0, flat=False, lean=0):
        """standing (spine to us) or lying: t thick, h tall, d deep"""
        cov = mat(c, .6, bump=(150, .1)); pg = mat('#efe3cb', .9)
        parts = [((-t / 2, t / 2, 0, .004, 0, h), cov, .002), ((-t / 2, -t / 2 + .003, 0, d, 0, h), cov, .001), ((t / 2 - .003, t / 2, 0, d, 0, h), cov, .001), ((-t / 2 + .003, t / 2 - .003, .003, d - .005, .004, h - .004), pg, 0)]
        gold = mat('#e5c07a', .4, metal=.6); parts += [((-t / 2 + .003, t / 2 - .003, -.0006, 0, h * k, h * k + .004), gold, 0) for k in (.14, .8)]
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z') @ (Matrix.Rotation(pi / 2, 4, 'Y') if flat else Matrix.Rotation(lean, 4, 'Y'))
        for p, m, b in parts: box(*p, m, b).matrix_world = M
    x = 1.17
    for t, h, c in ((.026, .19, '#a8452f'), (.02, .17, '#2f5d62'), (.032, .2, '#d39a3d'), (.018, .165, '#e8d8bd'), (.026, .185, '#6b7f59'), (.022, .175, '#8c3f4a')): book(x + t / 2, .84, .682, t, h, .13, c); x += t + .002
    book(x + .035, .84, .683, .024, .178, .13, '#3d4f7a', lean=-.2)
    terracotta = mat('#b9623c', .8, bump=(60, .15), noise2=('#a85331', 5, (1, 1, 1)))
    px, py, pz = 1.50, .88, .682
    lathe([(.0001, 0), (.034, 0), (.045, .07), (.049, .072), (.049, .088), (.044, .088), (.042, .078), (.0001, .078)], mat('#e9e0d0', .35, coat=.4), (px, py, pz)); 
    greens = [mat(c, .42, trans=.25, coat=.15) for c in ('#5f8f4a', '#4c7d42', '#7aa556')]
    for k in range(9):   # trailing vines with heart leaves
        a = -pi / 2 + (k - 4) * .42; L = R.uniform(.14, .40) if 1 < k < 8 else .1; rr = .058; p = [(px, py, pz + .08), (px + cos(a) * rr * .8, py + sin(a) * rr * .8, pz + .125), (px + cos(a) * rr * 1.35, py + sin(a) * rr * 1.35 - .03, pz + .05), (px + cos(a) * rr * 1.5 + R.uniform(-.02, .02), py + sin(a) * rr * 1.3 - .05, pz - L * .5), (px + cos(a) * rr * 1.7 + R.uniform(-.03, .03), py + sin(a) * rr * 1.3 - .05, pz - L)]
        soft('vine', tube(p, .0018, greens[1], 6, smooth=2), None, 6, plant=20 + k)
        for q in np.linspace(.12, 1, int(5 + L * 22)):
            i = min(3, int(q * 4)); f_ = q * 4 - i; b = Vector(p[i]).lerp(Vector(p[i + 1]), f_); s = 1 if R.random() < .5 else -1; g_, l_, w_, d_ = R.choice(greens), R.uniform(.034, .05), R.uniform(.015, .021), (s * R.uniform(.5, 1), -.5, R.uniform(-.7, .15)); soft('small', leaf(g_, l_, w_, b, d_, (0, -.6, 1), .35, .15, 1), 11, 7, plant=20 + k, along=float(q), base=tuple(b), dir=d_, up=(0, -.6, 1), len=l_)
    # ---- on the sill, at the left: a broad-leaved plant and a small succulent
    sx, sy, sz = -.60, .90, Z0
    lathe([(.0001, 0), (.05, 0), (.062, .1), (.067, .102), (.067, .122), (.061, .122), (.058, .108), (.0001, .108)], terracotta, (sx, sy, sz)); lathe([(.0001, 0), (.072, 0), (.078, .012), (.072, .01), (.0001, .008)], terracotta, (sx, sy, sz - .001))
    big = [mat(c, .38, trans=.3, coat=.2) for c in ('#3f7a4c', '#4f8c50', '#356b48')]
    for k in range(13):
        a = k * 2.4 + .3; r = R.uniform(.05, .13); h = R.uniform(.16, .36); tip = Vector((sx + cos(a) * r, sy + sin(a) * r * .45, sz + h)); soft('stem', tube([(sx + cos(a) * .01, sy, sz + .1), (sx + cos(a) * r * .45, sy + sin(a) * r * .2, sz + .1 + h * .5), tip], .0026, big[2], 6), None, 6, plant=k)
        l_, w_, d_ = R.uniform(.10, .15), R.uniform(.035, .05), (cos(a), sin(a) * .5 - .25, R.uniform(.05, .5)); soft('leaf', leaf(big[k % 3], l_, w_, tip, d_, (0, -.35, 1), .5, .2, 1, 20, 10), 21, 11, plant=k, along=1., base=tuple(tip), dir=d_, up=(0, -.35, 1), len=l_)
    qx = -.40
    lathe([(.0001, 0), (.03, 0), (.036, .045), (.034, .05), (.03, .044), (.0001, .042)], mat('#4f7d86', .3, coat=.5), (qx, .885, Z0))
    for ring, (n, r, tilt) in enumerate(((9, .036, .35), (7, .028, .8), (5, .017, 1.2))):
        for i in range(n): a = tau * i / n + ring * .4; leaf(mat('#8fb08f', .5, sub=.1, noise2=('#b98f8f', 20, (1, 1, 1))), r, .009, (qx + cos(a) * .004, .885 + sin(a) * .004, Z0 + .046 + ring * .004), (cos(a), sin(a), tilt), (0, 0, 1), -.2, .3)
    # ---- on the desk
    # the lamp: a round base, two arms, a shade like a bell tipped toward the notebook
    lampc = mat('#2f6a6a', .32, coat=.5); lx, ly = -1.08, .50
    lathe([(.0001, 0), (.092, 0), (.096, .006), (.094, .016), (.05, .024), (.016, .03), (.012, .045), (.0001, .045)], lampc, (lx, ly, 0))
    j0, j1, j2 = Vector((lx, ly, .04)), Vector((lx - .10, ly + .02, .40)), Vector((-.80, ly - .08, .655))
    for a, b in ((j0, j1), (j1, j2)):
        for o in (-.009, .009): tube([a + Vector((0, o, 0)), b + Vector((0, o, 0))], .0052, brass, smooth=0)
    for j in (j0, j1, j2): ball(j, .0165, lampc)
    d = Vector((.30, -.16, -1)).normalized(); q = d.to_track_quat('-Z', 'Y').to_euler(); top = j2 + d * .012
    LAMP[:] = [tuple(top + d * .085), tuple(d), tuple(j2)]
    lathe([(.018, .0), (.024, -.012), (.03, -.03), (.055, -.052), (.083, -.09), (.096, -.128), (.098, -.132)], lampc, top, q, 72)
    o = lathe([(.098, -.132), (.0935, -.1295), (.0785, -.0915), (.0485, -.0575), (.016, -.036)], mat('#fff6e6', .7), top, q, 72); ball(top, .02, lampc)
    ball(top + d * .078, .0235, mat('#fff4e0', .3, emit='#ffd9a0', power=0, key='lampbulb')).visible_shadow = False
    # the record player
    tx, ty = -.60, .50; TT[:] = [tx - .028, ty, .083]
    box(tx - .20, tx + .20, ty - .15, ty + .15, .012, .066, oak, .008); [ball((tx + a * .16, ty + b * .11, .008), .014, black, (1, 1, .7)) for a in (-1, 1) for b in (-1, 1)]
    box(tx - .192, tx + .192, ty - .142, ty + .142, .064, .069, mat('#e9dfcd', .4, coat=.2), .002)
    lathe([(.0001, .069), (.14, .069), (.141, .073), (.14, .0785), (.0001, .0785)], mat('#b9b2a6', .3, metal=.9), (tx - .028, ty, 0), n=128)
    v = [(.0001, .0815), (.047, .0815)]; 
    for i in range(40): r = .05 + .086 * i / 39; v += [(r, .0813), (r + .001, .0820)]
    lathe(v + [(.1375, .081), (.1375, .0785)], mat('#131214', .26, coat=.3), (tx - .028, ty, 0), n=128); lathe([(.0001, .0828), (.0465, .0828), (.047, .081)], mat('#dd7a3c', .6), (tx - .028, ty, 0)); lathe([(.0001, .0832), (.017, .0832)], mat('#f3e4c4', .6), (tx - .028, ty, 0)); lathe([(.0001, .094), (.0028, .092), (.003, .08)], brass, (tx - .028, ty, 0))
    ax, ay = tx + .158, ty + .098; lathe([(.0001, .1), (.017, .1), (.019, .096), (.019, .069)], mat('#cfc8ba', .3, metal=.9), (ax, ay, 0)); tube([(ax, ay + .02, .105), (ax, ay - .04, .106), (ax - .004, ay - .15, .1), (ax - .05, ay - .205, .092)], .0036, mat('#d8d2c6', .25, metal=1)); box(-.009, .009, -.016, .012, -.004, .006, black, .002, (ax - .055, ay - .212, .09), (0, 0, -.8)); lathe([(.0001, .078), (.011, .078), (.012, .069)], brass, (tx + .16, ty - .11, 0))
    # an open notebook with a pencil
    nb = Matrix.Translation((-.27, .13, 0)) @ Matrix.Rotation(.16, 4, 'Z'); paper = mat('#f6eedd', .9)
    box(-.155, .155, -.105, .105, 0, .006, mat('#7c3b33', .6), .002).matrix_world = nb
    for s in (-1, 1):
        v, f = [], []
        for i in range(17):
            u = i / 16; z = .008 + .011 * math.exp(-((u - .16) / .22) ** 2) * (1 if u > .0 else .3) - (.006 if u == 0 else 0)
            for y in (-.099, .099): v.append((s * u * .149, y, z))
        for i in range(16): f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        add('page', v, f, paper, solid=-.005).matrix_world = nb
        for k in range(9):
            y = .076 - k * .0185; n = [.02 + .118 * t / 14 for t in range(15)]; end = 15 if k % 4 != 3 else 9
            if s > 0 and k > 4: break
            tube([(s * a if s > 0 else -.158 + a, y + .0012 * sin(a * 900 + k), .0088 + .011 * math.exp(-(((a if s > 0 else .158 - a) / .149 - .16) / .22) ** 2)) for a in n[:end]], .0007, mat('#5a6070', .8), 4, smooth=0).matrix_world = nb
    pm = Matrix.Translation((-.165, .085, .026)) @ Matrix.Rotation(.95, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'Y')
    lathe([(.0001, -.075), (.0042, -.075), (.0042, .055)], mat('#e0a83a', .4, coat=.4), n=6).matrix_world = pm; lathe([(.0042, .055), (.0012, .069)], mat('#e8c795', .7), n=12).matrix_world = pm; lathe([(.0012, .069), (.0001, .073)], black, n=8).matrix_world = pm; lathe([(.0001, -.088), (.0043, -.087), (.0043, -.075)], mat('#d8847a', .7), n=12).matrix_world = pm
    # the mug, on a coaster, with cocoa
    mx, my = .13, .27; MUG[:] = [mx, my, .092]
    lathe([(.0001, 0), (.055, 0), (.057, .003), (.055, .007), (.0001, .007)], mat('#a9784a', .9, bump=(200, .4)), (mx, my, 0))
    glaze = mat('#c9563c', .22, coat=.7, noise2=('#b84a33', 9, (1, 1, 1))); cream = mat('#f1e6d3', .25, coat=.6)
    lathe([(.0001, .008), (.034, .008), (.041, .016), (.043, .05), (.0435, .072)], glaze, (mx, my, 0)); lathe([(.0435, .072), (.0438, .1), (.0425, .1025), (.0405, .1), (.0395, .03), (.0001, .02)], cream, (mx, my, 0))
    tube([(mx + .038, my - .010, .085), (mx + .074, my - .018, .085), (mx + .078, my - .018, .045), (mx + .038, my - .010, .034)], .0068, glaze)
    lathe([(.0001, .0885), (.036, .0885), (.0402, .0895)], mat('#6b3a22', .35), (mx, my, 0)); [ball((mx + a, my + b, .0915), .0095, mat('#fbf3e6', .7, sub=.2), (1.1, 1, .75), (.2 * i, .3, i)) for i, (a, b) in enumerate(((-.012, .006), (.011, .012), (.004, -.012)))]
    plate = (.335, .10); lathe([(.0001, .004), (.04, .004), (.062, .012), (.064, .0135), (.06, .011), (.036, .008), (.0001, .008)], cream, (*plate, 0)); ck = mat('#c08546', .85, bump=(80, .8), noise2=('#a86a32', 14, (1, 1, 1)))
    for i, (a, b, z) in enumerate(((-.016, .004, .010), (.018, -.006, .017), (-.002, .012, .027))):
        lathe([(.0001, 0), (.026, .001), (.03, .005), (.027, .01), (.0001, .013)], ck, (plate[0] + a, plate[1] + b, z), (.08 * i, -.12 * i, i)); [ball((plate[0] + a + .018 * cos(c * 2.2) * (.4 + .2 * (c % 3)), plate[1] + b + .018 * sin(c * 2.2) * (.4 + .2 * (c % 3)), z + .0115), .0036, mat('#3a2013', .5)) for c in range(6)]
    # the cat's cushion
    cx, cy = CAT; cush = mat('#35605c', .95, sheen=.6, bump=(260, .35), noise2=('#3f6e68', 6, (1, 1, 1)))
    prof = [(.0001, .030), (.08, .030), (.135, .036), (.158, .058), (.185, .078), (.214, .076), (.234, .052), (.236, .026), (.222, .006), (.19, 0), (.0001, 0)]
    lathe(prof, cush, (cx, cy, 0), n=144, wob=lambda a, z: 1 + (.020 * (1 - abs(sin(a * 8)) ** .5) * -1 + .012 * sin(a * 3 + 1)) * (z > .02), sub=1).scale = (1.12, .84, 1)
    lathe([(.0001, .036), (.09, .036), (.142, .038)], mat('#e9d9bf', .95, sheen=.5, bump=(180, .8)), (cx, cy, 0)).scale = (1.12, .84, 1)
    # books at the right with a candle on them
    bx, by = 1.19, .46
    for i, (c, w, dd, t, r) in enumerate((('#2f4f6a', .24, .17, .034, .05), ('#b9713a', .215, .155, .026, -.08), ('#7d8f6b', .19, .14, .03, .1))):
        z = sum((.034, .026, .03)[:i]); M = Matrix.Translation((bx, by, z)) @ Matrix.Rotation(r, 4, 'Z'); cov = mat(c, .55, bump=(150, .1))
        for p, m_, b in (((-w / 2, w / 2, -dd / 2, dd / 2, 0, .003), cov, .001), ((-w / 2, w / 2, -dd / 2, dd / 2, t - .003, t), cov, .001), ((-w / 2, w / 2, -dd / 2, -dd / 2 + .004, 0, t), cov, .0015), ((-w / 2 + .005, w / 2 - .005, -dd / 2 + .004, dd / 2 - .004, .003, t - .003), mat('#efe3cb', .9), 0), ((-w * .3, w * .3, -dd / 2 - .0007, -dd / 2, t * .4, t * .6), mat('#e5c07a', .4, metal=.6), 0)): box(*p, m_, b).matrix_world = M
    zc = .09; CANDLE[:] = [bx, by, zc + .096]
    lathe([(.0001, 0), (.045, 0), (.05, .008), (.047, .009), (.03, .005), (.0001, .005)], brass, (bx, by, zc)); lathe([(.0001, .004), (.0285, .004), (.0295, .02), (.0285, .066), (.0265, .069), (.02, .064), (.0001, .063)], mat('#f4e6cc', .5, sub=.5), (bx, by, zc)); tube([(bx, by, zc + .062), (bx + .001, by, zc + .078)], .0013, black, 6, smooth=0)

lerp = lambda a, b, u: a + (b - a) * u
CAT = (.64, .36); BULBS, LAMP, TT, MUG, CANDLE = [], [], [], [], []

def lights():
    GROUPS.clear()
    light('sky', 'AREA', (0, 1.16, .60), 26, 1.46, .95, to=(0, -1, .35))
    for n, v in (('dawn', (.62, 1, .42)), ('day', (.42, 1, 1.05)), ('dusk', (-.62, 1, .40))): light(n, 'SUN', Vector(v) * 5, 7, .02, to=(0, 0, 0))   # where the sun stands outside: dawn right... the light falls the other way
    light('fill', 'AREA', (0, -1.3, 1.8), 34, 3.2, 1.6, to=(0, .3, .1), glossy=False)
    p, d, _ = LAMP; light('lamp', 'POINT', Vector(p), 26, .022)
    for b in BULBS: light('fairy', 'POINT', (b[0], b[1] - .012, b[2]), .11, .008, glossy=False)
    light('candle', 'POINT', (CANDLE[0], CANDLE[1] - .002, CANDLE[2] - .003), 1.0, .012)

ORDER = ['sky', 'dawn', 'day', 'dusk', 'fill', 'lamp', 'fairy', 'candle']
if __name__ == '__main__':
    pct = int(os.environ.get('PCT', 100)); s = reset(int(os.environ.get('SPP', 64))); camera(s); s.render.resolution_percentage = pct; build(); lights()
    import time
    for g in sys.argv[1:] or ORDER:
        t = time.time(); only(g); shoot(f'{OUT}/room_{g}_{pct}.exr'); print('done', g, round(time.time() - t), flush=True)
    import json; json.dump(dict(cam=CAM, cat=CAT, bulbs=BULBS, lamp=[list(x) for x in LAMP], tt=TT, mug=MUG, candle=CANDLE), open(f'{OUT}/room.json', 'w'))
