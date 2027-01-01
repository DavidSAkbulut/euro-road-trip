"""The cabin of the Şahin: dashboard, doors, seats, pedals and the four-spoke wheel."""
import math
from sahin_kit import *

WHEEL, RADIUS, TILT = (-.36, .500, .795), .188, .42   # steering wheel

def build(b, front_only=False):
    lean, side = b.get('lean'), b.get('side')
    PLASTIC = material('plastic', (.185, .19, .20), .72)
    SOFT = material('plastic_dark', (.085, .088, .093), .8)
    CLOTH = material('cloth', (.20, .205, .215), .95)
    STRIPE = material('cloth_light', (.29, .295, .305), .95)
    CARPET = material('carpet', (.075, .077, .08), 1)
    LINER = material('headliner', (.60, .62, .66), .95)
    HOLE = material('hole', (.012, .012, .013), .95)
    BLUE = material('heater_blue', (.18, .32, .78), .5)
    SIGN = material('print', (.86, .87, .88), .6)
    MIRROR = material('mirror', (.8, .82, .84), .05, 1)
    CHROME, RUBBER = b['CHROME'], b['RUBBER']
    mix = lambda p, q, t: p+(q-p)*t

    def extrude(mat, outline, x0, x1, round_=.01, steps=4):
        """(y, z) outline carried across the car."""
        o = rounded(outline, round_, steps)
        grid(mat, [[(x, p.x, p.y) for p in o] for x in (x0, x1)], closed=True)
        plate(mat, o, [], lambda y, z: (x0, y, z)); plate(mat, o, [], lambda y, z: (x1, y, z))

    def facing(y, slope=0., z0=0.):   # plane that looks at the driver
        return lambda x, z: (x, y+slope*(z-z0), z)
    def rect(x0, x1, z0, z1, r=.006, steps=4):
        return rounded([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], r, steps)
    def bezel(mat, outline, width, y, out, deep, back=HOLE):
        """Raised frame around a recess; smaller y is nearer to the driver."""
        i = inset(outline, width)
        band(mat, outline, i, facing(y-out)); band(mat, outline, outline, facing(y-out), facing(y+.004)); band(mat, i, i, facing(y-out), facing(y+deep))
        if back:
            plate(back, i, [], facing(y+deep))
        return i
    def vent(x0, x1, z0, z1, y, columns=5, rows=5):
        bezel(SOFT, rect(x0, x1, z0, z1, .008), .008, y, .006, .03)
        for k in range(rows):
            z = mix(z0+.012, z1-.012, k/(rows-1))
            box(SOFT, ((x0+x1)/2, y+.004, z), (x1-x0-.016, .016, .0035), 0, (.35, 0, 0))
        for k in range(1, columns):
            box(SOFT, (mix(x0+.008, x1-.008, k/columns), y+.014, (z0+z1)/2), (.0025, .012, z1-z0-.016), 0)
        box(PLASTIC, ((x0+x1)/2, y-.003, (z0+z1)/2), (.011, .012, .018), .003)

    # ---- dashboard body
    PAD = [(1.00, .905), (.80, .893), (.700, .872), (.682, .835), (.690, .742), (.715, .715), (1.00, .70)]
    extrude(PLASTIC, PAD, -.70, .70, [0, .08, .03, .015, .012, .01, 0], 5)
    LOWER = [(1.00, .72), (.735, .718), (.728, .59), (.775, .535), (1.00, .50)]
    extrude(SOFT, LOWER, -.70, .70, [0, .01, .03, .02, 0])
    # defroster slots on the top
    for x0, x1 in ((-.10, .08), (.14, .32), (.42, .62)):
        box(SOFT, ((x0+x1)/2, .865, .8985), (x1-x0, .030, .006), .002, (.06, 0, 0))
        for k in range(14):
            box(HOLE, (mix(x0+.01, x1-.01, k/13), .865, .902), (.005, .022, .002), 0, (.06, 0, 0))
    # binnacle: a hood with a deep, black instrument panel
    cx, y, panel = -.36, .600, .668
    hood = rounded([(cx-.245, .765), (cx+.235, .765), (cx+.225, .925), (cx+.19, .953), (cx-.20, .953), (cx-.235, .925)], [.012, .012, .03, .03, .03, .03], 5)
    window = rounded([(cx-.215, .785), (cx+.205, .785), (cx+.195, .935), (cx-.205, .935)], [.012, .012, .02, .02, ], 5)
    band(PLASTIC, hood, hood, facing(y), lambda x, z: (x, .93, min(z, .905)))
    plate(PLASTIC, hood, [window], facing(y))
    band(SOFT, window, window, facing(y), facing(panel))
    plate(HOLE, window, [], facing(panel))
    plate(SOFT, rect(cx-.205, cx-.168, .80, .92), [], facing(panel-.0015))       # switch strip, left
    plate(SOFT, rect(cx+.160, cx+.195, .80, .92), [], facing(panel-.0015))
    for k in range(3):
        bezel(SOFT, rect(cx-.203, cx-.170, .803+k*.040, .838+k*.040, .003), .002, panel-.003, .002, .0005, SOFT)
    # passenger side: glovebox lid, lower drawer with its handle, badge
    bezel(PLASTIC, rect(.20, .655, .737, .842, .006), .004, .687, .004, .0005, None)
    plate(PLASTIC, rect(.204, .651, .741, .838, .004), [], lambda x, z: (x, .682+(z-.74)*-.02, z))
    bezel(SOFT, rect(.20, .655, .575, .705, .008), .004, .727, .004, .0005, None)
    box(HOLE, (.43, .722, .675), (.085, .010, .034), .006)
    box(SOFT, (.43, .716, .682), (.082, .010, .016), .005)
    text(CHROME, 'Şahin', .046, Matrix.Translation((.565, .680, .772)) @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))), b['script'], depth=.001)
    vent(-.685, -.617, .745, .835, .684)
    vent(.662, .698, .745, .835, .684, 3)
    # centre stack
    STACK = [(.86, .845), (.668, .838), (.660, .705), (.690, .690), (.700, .555), (.86, .54)]
    extrude(PLASTIC, STACK, -.115, .175, [0, .012, .012, .006, .012, 0])
    inner = bezel(SOFT, rect(-.103, .163, .712, .832, .010), .006, .664, .005, .004, SOFT)
    bezel(SOFT, rect(-.096, -.046, .722, .824, .005), .003, .665, .008, .004, HOLE)
    for x, z, mat in ((-.083, .775, BLUE), (-.059, .755, BLUE)):
        box(HOLE, (x, .6665, .773), (.006, .003, .085), 0)
        box(mat, (x, .6650, z-.018), (.005, .003, .030), 0)
        box(SOFT, (x, .656, z+.006), (.017, .014, .010), .003)
    bezel(SOFT, rect(-.036, .157, .722, .824, .006), .004, .664, .006, .004, HOLE)
    for x0, x1 in ((-.100, .024), (.036, .160)):
        vent(x0, x1, .590, .668, .695, 6, 5)
    # tunnel, tray, lighter, gear lever, handbrake
    extrude(CARPET, [(1.0, .50), (.70, .46), (.30, .385), (-.85, .36), (-.85, .18), (1.0, .18)], -.10, .15, [0, .05, .05, 0, 0, 0])
    extrude(SOFT, [(.72, .56), (.66, .50), (.48, .435), (.20, .405), (.20, .36), (.72, .36)], -.085, .135, [0, .02, .03, .02, 0, 0])
    plate(HOLE, rect(-.065, .065, .487, .545, .006), [], lambda x, z: (x, .708-(z-.487)*.0, z))
    lathe(CHROME, [(0, .016), (-.006, .016), (-.007, .011)], (.105, .700, .52), 'Y', 24)
    lathe(SOFT, [(-.009, .012), (-.010, 0)], (.105, .700, .52), 'Y', 24)
    for k in range(9):        # leather gaiter in folds
        t = k/8
        r = mix(.062, .016, t)*(1+.07*(k % 2))
        if k:
            lathe(SOFT, [(prev[0], prev[1]), (.412+.095*t, r)], (.015, .345, 0), 'Z', 20)
        prev = (.412+.095*t, r)
    tube(CHROME, [(.015, .345, .49), (.015, .330, .575)], .006)
    lathe(SOFT, [(.560, .009), (.575, .020), (.592, .0265), (.608, .025), (.620, .017), (.624, 0)], (.015, .322, 0), 'Z', 24)
    text(SIGN, '1 3 5', .0125, Matrix.Translation((.015, .3255, .6225)) @ Matrix.Rotation(.12, 4, 'X'), depth=.0004)
    text(SIGN, '2 4 R', .0125, Matrix.Translation((.015, .312, .6225)) @ Matrix.Rotation(-.05, 4, 'X'), depth=.0004)
    tube(SOFT, [(.055, .02, .40), (.055, .15, .455)], .011); tube(CHROME, [(.055, .15, .455), (.055, .158, .4585)], .006)
    # column, stalks and pedals
    box(SOFT, (WHEEL[0], WHEEL[1]+.11, .742), (.115, .20, .085), .025, (TILT, 0, 0), segments=4)
    for s in (-1, 1):
        tube(SOFT, [(WHEEL[0]+s*.05, WHEEL[1]+.07, .772), (WHEEL[0]+s*.16, WHEEL[1]+.05, .800)], [.0055, .008])
    for x, w, l in ((-.47, .058, .060), (-.335, .058, .060), (-.235, .044, .115)):
        box(RUBBER, (x, .895, .345), (w, .014, l), .004, (-.55, 0, 0))
        for k in range(4):
            box(SOFT, (x, .886, .345+(k-1.5)*l*.2), (w*.84, .004, l*.07), 0, (-.55, 0, 0))
        tube(SOFT, [(x, .905, .36), (x, .99, .60)], .007)
    def furnish():
        # ---- floor and firewall
        grid(CARPET, [[(x, 1.01, .62), (x, .97, .30), (x, .86, .235), (x, -.45, .235), (x, -.52, .34), (x, -1.0, .34)] for x in (-.72, .72)])
        for s in (-1, 1):
            box(RUBBER, (s*.40, .62, .240), (.44, .50, .008), .003)
            for k in range(12):
                box(SOFT, (s*.40, .42+k*.036, .245), (.38, .010, .003), 0)
        # ---- doors: skin, armrest, pocket, handles
        def door(s, y0, y1, window_z=.905):
            x = lambda y, z: s*(side(y, z)-.085)
            ys = [mix(y0, y1, k/10) for k in range(11)]
            zs = [.26, .40, .415, .60, .615, .80, .875, .905]
            depth = [0, 0, .006, .006, 0, 0, -.004, -.004]
            grid(PLASTIC, [[(s*(.728-d), y, z) for z, d in zip(zs, depth)] for y in ys], pick=lambda i, j: CLOTH if 2 <= j <= 3 or j == 4 else PLASTIC)
            mid = (y0+y1)/2
            box(SOFT, (s*.672, mid-.02, .625), (.065, abs(y1-y0)*.50, .045), .016, segments=4)
            box(SOFT, (s*.692, mid+.05, .33), (.035, abs(y1-y0)*.60, .11), .012, segments=3)
            box(HOLE, (s*.700, y1-.16, .74), (.012, .10, .046), .008); box(CHROME, (s*.692, y1-.16, .745), (.006, .075, .016), .003)
            # window winder
            lathe(SOFT, [(-s*.000, .030), (-s*.014, .026), (-s*.016, 0)], (s*.704, mid-.10, .53), 'X', 20)
            tube(SOFT, [(s*.684, mid-.10, .53), (s*.680, mid-.01, .505)], .007); lathe(SOFT, [(0, .010), (-s*.022, .012), (-s*.024, 0)], (s*.680, mid-.01, .505), 'X', 14)
            grid(SOFT, [[(s*(lean(y, .905)-.012), y, .912), (s*.722, y, .905)] for y in ys])
        for s in (-1, 1):
            door(s, -.02, .96); door(s, -.98, -.04)
            for hole in (b['DOOR'], b['BACK']):
                o = inset(hole, -.030)
                band(SOFT, o, inset(hole, -.004), lambda y, z: (s*(lean(y, z)-.030), y, z), lambda y, z: (s*(lean(y, z)-.022), y, z))
            # seat belt
            tube(RUBBER, [(s*.60, -.055, 1.18), (s*.665, -.05, .60)], .010, sides=4)
            lathe(SOFT, [(0, .022), (-s*.010, .018), (-s*.011, 0)], (s*.598, -.055, 1.185), 'X', 18)
            # front pillar trim
            grid(LINER, [[(s*(lean(y, z)-.006), y-.01, z), (s*(lean(y, z)-.055), y-.035, z-.004)] for y, z in b['PILLAR']])
        # ---- headliner, sun visors, mirror
        # inner frame of both screens, and the shelf between the dashboard and the glass
        for name, sgn in (('front', -1), ('rear', 1)):
            rows = [[(x*.985, y+sgn*.014, z-.008) for x, y, z in r] for r in b[name]]
            n, m = len(rows)-1, len(rows[0])-1
            grid(None, rows, pick=lambda i, j: None if 2 <= i < n-2 and 2 <= j < m-2 else SOFT if i < 2 else PLASTIC)
            low = [(x*.985, y+sgn*.014, z-.008) for x, y, z in b[name][1]]
            grid(SOFT, [low, [(x, .93 if sgn < 0 else -1.30, .899 if sgn < 0 else .903) for x, y, z in low]])
        rows = b['roof'](.022, .955)
        grid(LINER, rows)
        grid(LINER, [[(x*.97, y-.004, z-.012) for x, y, z in b['front'][-3]], rows[0]])
        grid(LINER, [[(x*.97, y+.004, z-.012) for x, y, z in b['rear'][-3]], rows[-1]])
        for s in (-1, 1):
            box(LINER, (s*.33, .385, 1.338), (.40, .155, .014), .006, (-.16, 0, 0))
        box(SOFT, (0, .452, 1.232), (.215, .024, .062), .011, (.10, 0, 0), segments=4)
        plate(MIRROR, rect(-.100, .100, 1.206, 1.258, .010), [], lambda x, z: (x, .4385+(z-1.232)*-.10, z))
        tube(SOFT, [(0, .462, 1.245), (0, .455, 1.362)], .006)
        box(LINER, (0, .30, 1.362), (.10, .07, .012), .005); box(SIGN, (0, .30, 1.354), (.07, .045, .006), .003)
        # parcel shelf and rear bulkhead
        extrude(CARPET, [(-.94, .885), (-1.34, .905), (-1.34, .85), (-.96, .84)], -.66, .66, .006)
        grid(CARPET, [[(x, -1.0, .30), (x, -1.02, .90)] for x in (-.70, .70)])

        # ---- seats
        def cushion(mat, centre, size, rot, r, stripe=None, sections=5):
            box(mat, centre, size, r, rot, segments=6)
            m = place(centre, rot)
            if stripe:
                w, l, axis = stripe
                for k in range(sections):
                    u = (k-(sections-1)/2)*(w/sections)
                    pts = []
                    if axis == 'seat':
                        pts = [(u, mix(-l/2, l/2, t), size[2]/2+.0035+.006*math.sin(math.pi*t)) for t in (q/8 for q in range(9))]
                    else:
                        pts = [(u, size[1]/2+.0035+.006*math.sin(math.pi*t), mix(-l/2, l/2, t)) for t in (q/8 for q in range(9))]
                    half = w/sections*.44
                    rows = []
                    for p in pts:
                        off = (0, 0, .006) if axis == 'seat' else (0, .006, 0)
                        a, c, d = Vector((p[0]-half, p[1], p[2]-.006 if axis == 'seat' else p[2])), Vector(p)+Vector(off), Vector((p[0]+half, p[1], p[2]-.006 if axis == 'seat' else p[2]))
                        if axis != 'seat':
                            a.y -= .006; d.y -= .006
                        rows.append([m @ a, m @ a.lerp(c, .6)+Vector((0, 0, .001)), m @ c, m @ d.lerp(c, .6)+Vector((0, 0, .001)), m @ d])
                    grid(STRIPE, rows)
        for x in (-.36, .36):
            cushion(CLOTH, (x, .165, .440), (.50, .52, .15), (.10, 0, 0), .055, (.30, .42, 'seat'))
            cushion(CLOTH, (x, -.155, .735), (.48, .135, .60), (.24, 0, 0), .055, (.28, .46, 'back'))
            for s in (-1, 1):
                box(CLOTH, (x+s*.215, .18, .480), (.085, .44, .11), .038, (.10, 0, 0), segments=5)
                box(CLOTH, (x+s*.205, -.110, .71), (.075, .13, .46), .034, (.24, 0, 0), segments=5)
                tube(CHROME, [(x+s*.06, -.222, 1.02), (x+s*.06, -.238, 1.10)], .006)
            box(CLOTH, (x, -.240, 1.125), (.27, .085, .165), .038, (.18, 0, 0), segments=5)
            box(SOFT, (x, .16, .30), (.40, .44, .12), .01)
        cushion(CLOTH, (0, -.72, .445), (1.30, .50, .17), (.08, 0, 0), .06, (1.02, .38, 'seat'), 15)
        cushion(CLOTH, (0, -.975, .715), (1.28, .14, .50), (.30, 0, 0), .06, (1.00, .36, 'back'), 15)

    if not front_only:
        furnish()

    # ---- steering wheel in its own frame: the driver looks along +Y
    N = 'steering_wheel'
    ring = []
    for k in range(65):
        a = 2*math.pi*k/64
        ring.append([((RADIUS+.0145*math.cos(t))*math.cos(a), .0135*math.sin(t), (RADIUS+.0145*math.cos(t))*math.sin(a)) for t in (2*math.pi*q/12 for q in range(13))])
    grid(SOFT, ring, N)
    hub = rounded([(-.082, -.052), (.082, -.052), (.074, .052), (-.074, .052)], [.020, .020, .016, .016], 5)
    dome = lambda d: (lambda x, z: (x, d, z))
    i1, i2 = inset(hub, .006), inset(hub, .016)
    band(SOFT, hub, hub, dome(.025), dome(-.010), N); band(SOFT, hub, i1, dome(-.010), dome(-.018), N); band(SOFT, i1, i2, dome(-.018), dome(-.021), N)
    plate(SOFT, i2, [], dome(-.021), N)
    for s in (-1, 1):      # upper spokes level, lower spokes slanting down
        for path in ([(.070, .020, .042), (.120, .012, .030), (.182, .003, .020)], [(.055, -.040, .046), (.090, -.085, .036), (.128, -.134, .030)]):
            rows = []
            for n, (x, z, w) in enumerate(path):
                q = path[min(n+1, 2)]; p = path[max(n-1, 0)]
                d = Vector((q[0]-p[0], q[1]-p[1])).normalized(); e = Vector((-d.y, d.x))*w/2
                depth = (-.010, -.006, .0)[n]
                rows.append([(s*(x+e.x*u), depth+v, z+e.y*u) for u, v in ((-1, .008), (-.85, -.004), (0, -.007), (.85, -.004), (1, .008), (0, .012), (-1, .008))])
            grid(SOFT, rows, N)
    k = .036
    for x0, x1, z0, z1 in ((-.5, .5, .38, .5), (-.5, -.14, .18, .30), (.14, .42, .18, .30), (-.20, -.10, -.5, .30), (-.05, .05, -.5, .34), (.10, .20, -.5, .30)):
        o = [Vector(((x+z*.16)*k, z*k)) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]
        plate(CHROME, o, [], dome(-.0235), N); band(CHROME, o, o, dome(-.0235), dome(-.020), N)
    return {N: (WHEEL, -TILT)}
