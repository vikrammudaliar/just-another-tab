# What stands on the sill in each season, and the rare visitors. Each is rendered three times (lit from the window, by the
# lamp, by the room) into a cell of art/things.webp, side by side. python things.py [name…] renders; python things.py pack
from kit import *
R = random.Random(8)
def stem(p, r=.0022, c='#4f7a3c'): return tube(p, r, mat(c, .6), 7)
def vase(prof, c, **k): return lathe(prof, mat(c, k.pop('rough', .3), coat=k.pop('coat', .5), **k), (0, 0, 0), sub=2)
def petals(c, at, n, L, W, up, m, curl=.3, axis=(0, -.6, .8), start=0, fold=.1):
    ax = Vector(axis).normalized(); u = ax.orthogonal().normalized(); w = ax.cross(u)
    for i in range(n): a = tau * i / n + start; d = (u * cos(a) + w * sin(a)); leaf(m, L, W, Vector(at) + d * L * .08, d + ax * up, ax, curl, fold)
def flower5(at, r, m, axis): petals(None, at, 5, r, r * .42, .35, m, .1, axis, R.random() * 6); ball(Vector(at) + Vector(axis).normalized() * r * .16, r * .16, mat('#e8b23a', .7))

def spruce():
    vase([(.0001, 0), (.034, 0), (.042, .05), (.045, .052), (.045, .064), (.0001, .06)], '#b9492f', rough=.6, coat=0); g = [mat(c, .75, trans=.1) for c in ('#2f6243', '#3b7450', '#27543a')]; stem([(0, 0, .05), (0, 0, .30)], .005, '#6a4a32')
    for k in range(9):
        z = .085 + k * .024; r = .088 * (1 - k / 9.5) + .008
        for i in range(int(19 - k)):
            a = tau * i / int(19 - k) + k; d = Vector((cos(a), sin(a), -.18 + k * .05))
            for j in range(11): q = .12 + j * .085; b = Vector((0, 0, z)) + d * r * q; [leaf(R.choice(g), .026, .0052, b, d + Vector((-sin(a), cos(a), 0)) * s * .8 + Vector((0, 0, .25)), (0, 0, 1), .1, 0, nu=3, nv=2) for s in (-1, 0, 1)]
    for i in range(16): a = i * 2.4; k = i / 16; r = .086 * (1 - k * .9); ball((r * cos(a), -abs(r * sin(a)) if i % 3 else r * sin(a), .092 + k * .185), .0082, mat(('#c8372d', '#d9a441', '#e9e2d2')[i % 3], .2, metal=.4, coat=.6))
    st = [((.021 if i % 2 == 0 else .009) * sin(tau * i / 10), -.004 * (i % 1 == 0), .322 + (.021 if i % 2 == 0 else .009) * cos(tau * i / 10)) for i in range(10)]; add('star', st + [(0, -.009, .322), (0, .006, .322)], [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)], mat('#e5b545', .3, metal=.8), False)
def branch(c1, c2, vc, buds):
    vase([(.0001, 0), (.026, 0), (.036, .03), (.034, .065), (.016, .10), (.014, .12), (.019, .13), (.016, .13), (.011, .115)], vc); bark = '#5a4236'
    P = [[(0, 0, .06), (-.015, 0, .16), (-.05, -.01, .24), (-.06, 0, .32), (-.10, -.01, .37)], [(0, 0, .06), (.01, 0, .17), (.05, 0, .23), (.10, -.01, .27)], [(-.05, -.01, .24), (0, -.01, .29), (.03, 0, .36)], [(-.015, 0, .16), (-.07, -.01, .19), (-.10, 0, .235)]]
    m = [mat(c, .7, trans=.35) for c in (c1, c2)]
    for p in P:
        stem(p, [.0042, .0022], bark)
        for q in np.linspace(.35, 1, buds): i = min(len(p) - 2, int(q * (len(p) - 1))); f = q * (len(p) - 1) - i; at = Vector(p[i]).lerp(Vector(p[i + 1]), f) + Vector((R.gauss(0, .008), -.006, R.gauss(0, .008))); flower5(at, R.uniform(.013, .019), R.choice(m), (R.gauss(0, .5), -1, R.gauss(.2, .4)))
def tulips():
    vase([(.0001, 0), (.034, 0), (.038, .05), (.032, .10), (.036, .118), (.033, .117), (.028, .10)], '#e8e2d6'); lf = mat('#5c9250', .5, trans=.25)
    for i, (x, h, c) in enumerate(((-.06, .235, '#e4573d'), (-.022, .285, '#f2b53c'), (.022, .25, '#e4573d'), (.062, .27, '#ea7f93'), (.0, .215, '#f2b53c'))):
        stem([(x * .2, 0, .06), (x * .5, 0, .16), (x, -.01, h)], .003); t = Vector((x, -.01, h)); m = mat(c, .5, trans=.3)
        for ring in (0, 1): petals(None, t, 3, .044, .019, 2.6, m, -.55, (x * 2, -.12, 1), ring * 1.05, .35)
        ball(t + Vector((0, 0, .012)), .013, m, (1, 1, 1.2))
    for i in range(6): a = i * 1.05 + .3; leaf(lf, .15, .015, (0, 0, .10), (cos(a) * .55, sin(a) * .4 - .1, 1), (0, -1, .2), .35, .3)
def sunflowers():
    vase([(.0001, 0), (.034, 0), (.044, .05), (.038, .09), (.028, .105), (.032, .12), (.028, .119), (.024, .1)], '#4f7f8c'); y = [mat(c, .6, trans=.3) for c in ('#f2b01e', '#e99a17')]; lf = mat('#5a8a40', .6, trans=.2)
    for x, h, r in ((-.055, .235, .046), (.05, .215, .042), (.0, .31, .052)):
        ax = Vector((x * 1.5, -1, .25)).normalized(); stem([(x * .2, 0, .06), (x * .6, .01, .17), (x, 0, h)], .0036); c = Vector((x, -.006, h))
        for k in range(2): petals(None, c - ax * .003 * k, 17, r, r * .20, .25 - k * .15, y[k], .15, ax, k * .2)
        ball(c + ax * .004, r * .48, mat('#4a2c17', .95, bump=(300, 1), noise2=('#6e431f', 60, (1, 1, 1))), (1, .45, 1)); leaf(lf, .06, .02, (x * .55, 0, .165), (x * 9, -.3, .5), (0, -.3, 1), .4, .2, 1)
def mangoes():
    lathe([(.0001, 0), (.034, 0), (.036, .008), (.07, .034), (.093, .058), (.095, .060), (.089, .057), (.03, .014), (.0001, .012)], mat('#3f7f86', .28, coat=.6), (0, 0, 0)); 
    for x, y, z, r, c, d in ((-.043, -.005, .062, .6, '#f0a52a', '#df5c2b'), (.040, -.012, .060, -.5, '#f3b437', '#e27a2c'), (.002, .02, .070, .1, '#e9a02c', '#8a9a3a'), (.0, -.012, .102, -.9, '#f4b63c', '#e0562c')): ball((x, y, z), .034, mat(c, .38, coat=.25, noise2=(d, 9, (1, 1, 1))), (1.28, .92, .95), (0, r, 0))
    for s in (-1, 1): leaf(mat('#4d8a45', .45, trans=.2), .07, .013, (.012, -.02, .128), (s, -.4, .35), (0, -.3, 1), .5, .2)
    stem([(-.0, -.012, .133), (.012, -.018, .15)], .002, '#5a4a2c')
def hydrangea():
    vase([(.0001, 0), (.036, 0), (.043, .04), (.04, .09), (.036, .105), (.041, .118), (.037, .117), (.032, .10)], '#efe7d8'); tube([(.04, 0, .10), (.068, 0, .095), (.066, 0, .05), (.043, 0, .038)], .0048, mat('#efe7d8', .3, coat=.5)); lf = [mat(c, .5, trans=.2) for c in ('#4c8449', '#3f7542')]; bl = [mat(c, .65, trans=.3) for c in ('#6f86cf', '#8f9fe0', '#7c74c4', '#a7b7ea')]
    for x, y, z, r in ((-.055, 0, .195, .050), (.052, -.01, .185, .047), (.0, .0, .255, .054)):
        stem([(x * .2, 0, .08), (x, y, z)], .003)
        for i in range(85):
            g = i / 85; el = math.acos(1 - 1.55 * g); a = i * 2.39996; n = Vector((sin(el) * cos(a), sin(el) * sin(a), cos(el))); c = Vector((x, y, z)) + n * r
            if n.y < .45: petals(None, c, 4, .0125, .0055, .15, R.choice(bl), .1, n, R.random() * 3, 0)
    for i in range(7): a = i * .9 + .2; leaf(R.choice(lf), .085, .026, (0, 0, .11), (cos(a), sin(a) * .5 - .25, .35), (0, -.3, 1), .55, .2)
def pumpkins():
    def pump(x, y, r, c, d, h=.78):
        lathe([(max(1e-5, sin(pi * i / 24)) * r, r * h - cos(pi * i / 24) * r * h * (1 - .16 * math.exp(-((i - 24) / 3) ** 2) - .1 * math.exp(-(i / 3) ** 2))) for i in range(25)], mat(c, .45, coat=.2, noise2=(d, 5, (1, 1, 1))), (x, y, 0), n=120, wob=lambda a, z: 1 - .085 * abs(cos(a * 5)) ** 8 - .02 * abs(cos(a * 5))); z = 2 * r * h * .93; tube([(x, y, z - .008), (x + .004, y, z + .012), (x + .016, y - .004, z + .024)], [.0085, .0045], mat('#6d7a45', .8, bump=(90, .6)), 9)
    pump(-.03, .01, .062, '#dd7a24', '#c9601b'); pump(.058, -.015, .038, '#eedfc0', '#dcc89c', .85); pump(-.10, -.03, .026, '#c9882f', '#6f8a4a', 1.05)
def marigolds(bowl=False):
    br = mat('#c8923c', .28, metal=1); lathe([(.0001, 0), (.03, 0), (.028, .008), (.045, .03), (.052, .055), (.043, .078), (.05, .09), (.045, .089), (.038, .078)], br, (0, 0, 0)); og = [mat(c, .75, trans=.2) for c in ('#ee8a1c', '#f3a928', '#e86f17')]; lf = mat('#4d7f3d', .6, trans=.2)
    for x, y, z, r in ((-.055, 0, .125, .028), (.0, -.02, .115, .029), (.056, 0, .13, .028), (-.028, 0, .168, .030), (.030, 0, .172, .029), (.0, .01, .212, .028)):
        stem([(x * .3, 0, .07), (x, y, z)], .0026); m = R.choice(og)
        for k in range(5): petals(None, Vector((x, y, z)) + Vector((0, -.2, .8)) * k * .003, 13 - k * 2, r * (1 - k * .15), r * .22, .2 + k * .35, m, .25, (x * 3, -.55, .85), k * .4, .3)
    for i in range(12): a = i * .55; leaf(lf, .055, .009, (0, 0, .08), (cos(a), sin(a) * .5 - .2, R.uniform(.1, .9)), (0, -.3, 1), .5, .1)
def diyas():
    cl = mat('#b8562f', .8, bump=(70, .2)); fl = mat('#ffd27a', .5, key='flame'); og = [mat(c, .75, trans=.2) for c in ('#ee8a1c', '#f3a928')]
    for x, y, s in ((-.075, -.02, 1), (.0, -.035, 1.05), (.075, -.02, 1), (-.038, .03, .95), (.04, .03, .95)):
        lathe([(.0001, 0), (.015, 0), (.029, .012), (.033, .02), (.03, .0195), (.018, .009), (.0001, .008)], cl, (x, y, 0), n=48, wob=lambda a, z: 1 + .24 * math.exp(-((a - 4.712) / .32) ** 2) * (z > .008)); lathe([(.0001, .0155), (.027, .0155)], mat('#c98a2a', .15), (x, y, 0)); lathe([(.0001, 0), (.0042, .004), (.0052, .010), (.003, .019), (.0001, .028)], fl, (x, y - .030, .018), n=16)
    lathe([(.0001, 0), (.030, 0), (.026, .008), (.008, .02), (.007, .10), (.013, .108), (.008, .116), (.0075, .17), (.03, .18), (.033, .188), (.02, .184), (.0001, .183)], mat('#d9a648', .3, metal=.55), (0, .05, 0)); [lathe([(.0001, 0), (.0045, .005), (.0055, .012), (.003, .022), (.0001, .032)], fl, (.026 * cos(a), .05 + .026 * sin(a), .186), n=16) for a in (3.6, 4.7, 5.8)]
    for i in range(23): a = pi + pi * i / 22; petals(None, (.115 * cos(a), -.055 + .028 * sin(a) * -1 * -1, .010), 9, .0125, .0045, .7, og[i % 2], .2, (0, -.4, 1), i, .3)

def bird(kind, look=0, blink=0, peck=0, wing=0):
    """an owl or a robin, facing us, its head turned by look"""
    owl = kind == 'owl'; s = 1 if owl else .62
    if owl: body, belly, dark, face = '#8a6a4c', '#e6d5b8', '#5d4430', '#efe2c8'
    else: body, belly, dark, face = '#7d6a54', '#efe6d6', '#54463a', '#d9612b'
    B = mat(body, .9, sheen=.4, bump=(130, .8), noise2=(dark, 26, (1, 1, .35))); E = mat(belly, .9, sheen=.4, bump=(130, .7), noise2=('#c9ae86', 34, (1, 1, .4)) if owl else None); F = mat(face, .9, sheen=.4, bump=(160, .6)); D = mat(dark, .8, sheen=.3, bump=(120, .7))
    T = Matrix.Rotation(peck, 4, 'X'); objs = []
    A = lambda o: objs.append(o) or o
    A(ball((0, 0, .072 * s), .058 * s, B, (1, .92, 1.25))); A(ball((0, -.013 * s, .066 * s), .051 * s, E, (.92, .92, 1.15)))
    if not owl: A(ball((0, -.019 * s, .098 * s), .046 * s, F, (.98, .85, .95)))
    for q in (-1, 1): A(ball((q * .050 * s, .006 * s, .072 * s), .036 * s, D, (.42, .85, 1.5), (0, q * -.16 - q * wing, 0))); [A(tube([(q * .020 * s + k * .007 * s, -.030 * s, .006), (q * .020 * s + k * .010 * s, -.052 * s, .003)], .0036 * s, mat('#d9a441' if owl else '#6b4a35', .6), 7)) for k in (-1, 0, 1)]
    A(ball((0, .04 * s, .03 * s), .03 * s, D, (.7, .5, 1.5), (.5, 0, 0)))
    H = Matrix.Translation((0, -.004 * s, .148 * s)) @ Matrix.Rotation(look, 4, 'Z'); hs = []
    Hh = lambda o: hs.append(o) or o
    Hh(ball((0, 0, 0), .050 * s, B, (1.08, .95, .92)))
    if owl:
        for q in (-1, 1): Hh(ball((q * .021, -.022, -.001), .0285, F, (1, .75, 1.1))); Hh(ball((q * .021, -.0415, .003), .0135, mat('#f0a92c', .15, coat=1), (1, .5, 1))) if not blink else Hh(ball((q * .021, -.0405, .003), .0135, E, (1.05, .5, .95))); Hh(ball((q * .021, -.0465, .003), .0082, mat('#0d0a08', .05, coat=1), (1, .5, 1))) if not blink else None; Hh(ball((q * .021 - .003, -.0503, .0075), .0022, mat('#ffffff', .3, emit='#ffffff', power=.8, key='glint'))) if not blink else None; Hh(tube([(q * .024, .0, .036), (q * .031, -.004, .047), (q * .036, -.005, .058)], [.017, .003], D, 9))
        Hh(tube([(0, -.044, -.004), (0, -.054, -.010), (0, -.052, -.020)], [.0062, .0015], mat('#c98d35', .4), 9))
    else:
        Hh(ball((0, -.014 * s, -.010 * s), .043 * s, F, (.92, .88, .85)))
        for q in (-1, 1): Hh(ball((q * .026 * s, -.036 * s, .008 * s), .0078 * s, mat('#0d0a08', .05, coat=1))) if not blink else Hh(ball((q * .026 * s, -.035 * s, .008 * s), .0078 * s, F)); Hh(ball((q * .026 * s - .002 * s, -.0432 * s, .011 * s), .0018 * s, mat('#ffffff', .3, emit='#ffffff', power=.8, key='glint'))) if not blink else None
        Hh(tube([(0, -.050 * s, -.002 * s), (0, -.072 * s, -.005 * s)], [.0062 * s, .0008], mat('#4a3c33', .4), 9))
    bpy.context.view_layer.update()
    for o in hs: o.matrix_world = T @ H @ o.matrix_world
    for o in objs: o.matrix_world = T @ o.matrix_world
def mouse(k):
    """in profile, running to the right: k 0, 1 are its strides, 2 it sits up with a crumb"""
    m = mat('#9a8574', .9, sheen=.5, bump=(190, .7), noise2=('#85705f', 20, (1, 1, 1))); pk = mat('#dc9c92', .6, sub=.2); wh = mat('#ddcfbd', .9, sheen=.4); bk = mat('#0d0a08', .06, coat=1); up = k == 2; c = Vector((0, 0, .026))
    if up: ball((-.004, 0, .032), .025, m, (1, .95, 1.25), (0, .25, 0)); ball((.006, -.002, .030), .019, wh, (.9, .95, 1.25)); hd = Vector((.012, -.004, .070))
    else: ball((0, 0, .027), .024, m, (1.5, .95, .98), (0, -.05, 0)); ball((.0, 0, .019), .019, wh, (1.5, .9, .8)); hd = Vector((.040, -.004, .038))
    ball(hd, .0185, m, (1.18, .95, .95), (0, .15, 0)); ball(hd + Vector((.017, 0, -.003)), .0095, m, (1.3, .85, .8)); ball(hd + Vector((.030, 0, -.002)), .0032, pk); [ball(hd + Vector((-.010, y, .017)), .0128, a, (.95, .35, 1), (0, 0, .35)) for y, a in ((.009, m), (-.013, m))]; ball(hd + Vector((-.009, -.0168, .0165)), .0095, pk, (.95, .25, 1), (0, 0, .35)); ball(hd + Vector((.008, -.0165, .004)), .0036, bk); ball(hd + Vector((.009, -.0197, .0055)), .0010, mat('#ffffff', .3, emit='#ffffff', power=.8, key='glint'))
    s = (1, -1, 0)[k]; tube([(-.030, 0, .018), (-.060, 0, .010 + .006 * s), (-.085, 0, .020 - .008 * s), (-.112, 0, .014 + .010 * s)], [.0028, .0009], pk)
    if up: [tube([(.012, -.012 + y, .046), (.028, -.012 + y, .046)], .0032, m, 7) for y in (0, .012)]; ball((.031, -.009, .048), .0085, mat('#c08546', .9, bump=(120, .8))); [ball((.008, y, .004), .0062, pk, (1.7, .8, .6)) for y in (-.014, .012)]
    else: [tube([(x, y, .016), (x + .012 * q * s, y, .004)], [.0052, .0032], m, 8) and ball((x + .014 * q * s + .002, y, .0032), .0036, pk, (1.5, .9, .7)) for x, y, q in ((.022, -.012, 1), (.026, .010, -1), (-.020, -.014, -1), (-.016, .012, 1))]
    for q in (-1, 0, 1): tube([hd + Vector((.024, -.006, -.002)), hd + Vector((.026, -.024, .002 + q * .007))], .0003, wh, 4, smooth=0)
def train():
    red, gr, bk, br, cr = mat('#c23b2c', .35, coat=.5), mat('#2f6a55', .35, coat=.5), mat('#26262a', .4), mat('#d2a04c', .25, metal=1), mat('#f1e3c6', .4, coat=.3)
    wheel = lambda x, r, y=-.030, m=red: (lathe([(.0001, -.004), (r, -.004), (r, .003), (r * 1.12, .003), (r * 1.12, .006), (.0001, .006)], m, (x, y, r * 1.02), (-pi / 2, 0, 0), 40), lathe([(.0001, -.0062), (r * .3, -.0055), (r * .32, -.003)], br, (x, y, r * 1.02), (-pi / 2, 0, 0) if False else (pi / 2 + pi, 0, 0), 24), [tube([(x, y - .0045, r * 1.02), (x + r * .85 * cos(a), y - .0045, r * (1.02 + .85 * sin(a)))], .0016, cr, 6, smooth=0) for a in np.arange(6) * tau / 6])
    # the engine at the right end, heading right
    x = .17; box(x - .075, x + .07, -.024, .024, .020, .032, bk, .003); lathe([(.0001, -.05), (.023, -.05), (.0235, .055), (.0001, .056)], gr, (x + .012, 0, .057), (0, pi / 2, 0)); [lathe([(.0238, -.002), (.0246, 0), (.0238, .002)], br, (x + .012 + d, 0, .057), (0, pi / 2, 0)) for d in (-.03, .0, .03)]; lathe([(.0001, 0), (.019, 0), (.017, .004), (.0001, .005)], bk, (x + .068, 0, .057), (0, pi / 2, 0)); lathe([(.007, 0), (.0075, .022), (.013, .034), (.0135, .040), (.009, .040)], bk, (x + .046, 0, .076)); lathe([(.0001, .018), (.008, .012), (.010, 0), (.010, -.005)], br, (x + .008, 0, .081)); box(x - .075, x - .032, -.027, .027, .030, .092, red, .003); box(x - .082, x - .026, -.032, .032, .092, .098, bk, .003); box(x - .067, x - .041, -.0285, -.026, .062, .085, mat('#ffdf9a', .3, key='cab'), .001); ball((x + .072, 0, .075), .006, mat('#fff0c8', .2, key='head')); add('cow', [(x + .07, -.022, .008), (x + .07, .022, .008), (x + .092, 0, .008), (x + .07, -.018, .026), (x + .07, .018, .026)], [(0, 2, 3), (2, 1, 4), (2, 4, 3), (0, 1, 2)], br, False)
    [wheel(x + a, r) for a, r in ((-.052, .021), (-.008, .021), (.04, .015))]; tube([(x - .052, -.038, .017), (x - .008, -.038, .017), (x + .03, -.038, .024)], .0026, br, 7, smooth=0)
    for i, (c, load) in enumerate(((mat('#e0a83a', .4, coat=.4), 'balls'), (mat('#3f7fa0', .4, coat=.4), 'logs'))):
        cx = .035 - i * .125; box(cx - .05, cx + .05, -.024, .024, .022, .030, bk, .002); box(cx - .05, cx + .05, -.027, .027, .030, .058, c, .003); [wheel(cx + a, .0145) for a in (-.03, .03)]; tube([(cx + .05, 0, .026), (cx + .075, 0, .026)], .002, br, 6, smooth=0)
        if load == 'balls': [ball((cx - .034 + .023 * k, (-.008, .008)[k % 2], .064 + .004 * (k % 2)), .0135, mat(('#c8372d', '#f1e3c6', '#2f6a55', '#d9774a')[k % 4], .3, coat=.5)) for k in range(4)]
        else: [lathe([(.0001, -.045), (.0095, -.045), (.0095, .045), (.0001, .045)], wood('#b98552', '#96663a', 'z'), (cx, y, z), (0, pi / 2, 0), 20) for y, z in ((-.016, .062), (.004, .062), (-.006, .078))]
def plane():
    p = mat('#f7f2e6', .85, trans=.25); n = (.075, 0, 0); add('pl', [n, (-.06, -.052, .020), (-.06, -.006, .012), (-.06, 0, -.022), (-.06, .006, .012), (-.06, .052, .020)], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5)], p, False).rotation_euler = (.55, .1, .35)

# name: (build, cell width and height in metres, pixels across)
CELLS = {'sill_winter': (spruce, .23, .36, 230), 'sill_plum': (lambda: branch('#d8557f', '#f0a0ba', '#ece6da', 6), .27, .41, 260), 'sill_sakura': (lambda: branch('#f7c9d6', '#fdeaf0', '#5f7f94', 11), .27, .41, 260), 'sill_spring': (tulips, .24, .35, 230), 'sill_summer': (sunflowers, .25, .39, 240), 'sill_hot': (mangoes, .21, .17, 210), 'sill_monsoon': (hydrangea, .24, .34, 240), 'sill_autumn': (pumpkins, .27, .15, 260), 'sill_cool': (marigolds, .20, .25, 210), 'sill_postmonsoon': (diyas, .26, .24, 250),
  **{f'owl{i}': (lambda a=a: bird('owl', *a), .15, .24, 230) for i, a in enumerate(((-.75,), (0,), (.75,), (0, 1)))}, **{f'robin{i}': (lambda a=a: bird('robin', *a), .10, .15, 170) for i, a in enumerate(((-.6,), (.6,), (0, 0, .55)))}, **{f'mouse{i}': (lambda i=i: mouse(i), .20, .115, 230) for i in range(3)}, 'train': (train, .42, .13, 480), 'plane': (plane, .17, .10, 190)}
if __name__ == '__main__':
    import json
    if sys.argv[1:] != ['pack']:
        for name in sys.argv[1:] or CELLS:
            fn, w, h, px = CELLS[name]; s = reset(int(os.environ.get('SPP', 40))); R.seed(8); GROUPS.clear(); fn(); shift = {'train': (-.06, 0, 0), 'plane': (0, 0, .045)}.get(name, (0, 0, 0))
            for q in s.collection.objects: q.location = Vector(q.location) + Vector(shift)
            d = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', d); s.collection.objects.link(o); s.camera = o; D = 3.0; up = .42; o.location = (0, -D, up + h / 2 - .012); o.rotation_euler = (pi / 2, 0, 0); H = int(px * h / w); d.sensor_fit = 'HORIZONTAL'; d.sensor_width = 36; d.lens = 36 * D / w; d.shift_y = -up / w; s.render.resolution_x = px; s.render.resolution_y = H
            g = light('win', 'AREA', (-.2, .75, .55), 8, 1.2, .9, to=(0, 0, .1)); light('win', 'AREA', (.3, -1.2, 1.2), 2.6, 1.5, to=(0, 0, .1)); light('lamp', 'AREA', (-1.0, -.35, .55), 9, .16, to=(0, 0, .08)); light('fill', 'AREA', (0, -1.6, 1.1), 26, 2, to=(0, 0, .1))
            P = []
            for k in ('win', 'lamp', 'fill'): only(k); P.append(shoot(f'{OUT}/thing{os.getpid()}.exr').copy())
            np.save(f'{OUT}/thing_{name}.npy', np.concatenate(P, 1).astype(np.float16)); print('made', name, flush=True)
    else:
        from PIL import Image
        W = 1536; x = y = row = 0; at = {}; todo = sorted(CELLS, key=lambda n: -np.load(f'{OUT}/thing_{n}.npy', mmap_mode='r').shape[0]); sheet = np.zeros((4096, W, 4), np.float32)
        for n in todo:
            a = np.load(f'{OUT}/thing_{n}.npy').astype(np.float32); h, w = a.shape[:2]
            if x + w + 4 > W: x = 0; y += row + 4; row = 0
            al = a[..., 3:]; c = np.maximum(a[..., :3], 0) / np.maximum(al, .02); c = np.sqrt(c / (1 + c)); c = np.where(al > .02, c, 0)
            for _ in range(5): k = (c.sum(2, keepdims=True) > 0); m = sum(np.roll(c, s, ax) for s, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1))); q = sum(np.roll(k, s, ax) for s, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1))); c = np.where(k, c, m / np.maximum(q, 1))
            sheet[y:y + h, x:x + w] = np.concatenate([c, al], 2); at[n] = dict(x=x, y=y, pw=w // 3, ph=h, w=CELLS[n][1]); x += w + 4; row = max(row, h)
        H = y + row; f = f'{OUT}/../theme/art/things.webp'; Image.fromarray((np.clip(sheet[:H], 0, 1) * 255 + .5).astype('uint8')).save(f, quality=80, method=6, exact=True, alpha_quality=88); print(W, H, os.path.getsize(f) // 1000, 'KB'); open(f'{OUT}/../theme/things.js', 'w').write('// Made by models/things.py with art/things.webp: where each thing is in that sheet (x, y, pw by ph pixels, three times side\n// by side) and how wide it really is (w, metres).\nexport const SIZE = ' + json.dumps([W, H]) + ';\nexport const CELLS = {\n' + ''.join(f'  {k}: ' + json.dumps(v).replace('"', '') + ',\n' for k, v in sorted(at.items())) + '};\n')
