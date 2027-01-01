"""Everything bolted to the Şahin's body: lamps, grille, bumpers, mouldings, handles, mirrors, wheels."""
import json, math, os
import bpy
import numpy as np
from mathutils import Vector
from sahin_kit import *
from sahin_surface import *
from sahin_shape import *
from sahin_shape import _along, _Turn
from sahin_parts import emblem, wheel
from sahin_body import smoothed, span

BLACK, RUBBER, GAP, CHROME, WELL = 'bumper', 'rubber', 'gap', 'chrome', 'well'
nose = lambda u, z: front(-u, z)            # u runs to the right for someone who looks at the car
rect = lambda a, b, c, d, r=.008, n=4: rounded([(a, c), (b, c), (b, d), (a, d)], r, n)
ROUND = [(-.0055, -.002), (-.005, .002), (-.003, .004), (.003, .004), (.005, .002), (.0055, -.002)]

def lens_maps():
    """Prism pattern of the coloured lenses: a colour tile for each and one shared relief."""
    n = 64
    y, x = np.mgrid[:n, :n]/n
    u, v = (x*4) % 1-.5, (y*4) % 1-.5
    h = np.sqrt(np.maximum(0, 1-1.6*(u*u+v*v)))
    gx, gy = -np.gradient(h, axis=1)*8, np.gradient(h, axis=0)*8
    nz = 1/np.sqrt(gx*gx+gy*gy+1)
    relief = np.stack((gx*nz*.5+.5, gy*nz*.5+.5, nz*.5+.5), -1)
    edge = np.clip(np.maximum(abs(u), abs(v))*2, 0, 1)**6
    shade = (.62+.38*h)*(1-.35*edge)+.25*np.exp(-((u+.18)**2+(v+.18)**2)*40)
    def save(name, rgb):
        im = bpy.data.images.new(name, n, n)
        im.pixels = np.concatenate((np.clip(rgb, 0, 1), np.ones((n, n, 1))), -1).ravel().tolist()
        path = os.path.join(bpy.app.tempdir, name+'.png')
        im.filepath_raw, im.file_format = path, 'PNG'
        im.save(); bpy.data.images.remove(im)
        return path
    r = save('lens_relief', relief)
    for name, c in (('amber', (.97, .47, .05)), ('lens_red', (.66, .03, .03)), ('lens_bright', (.86, .07, .05)), ('lens_white', (.86, .85, .84))):
        material(name, (1, 1, 1), .16, image=save(name, shade[..., None]*np.array(c)), relief=r)
tile = lambda u, v: (u/.030, v/.030)

def raised(mat, P, outline, lift, r=.0022, step=.03, out=1, uv=None, mirror=False, holes=()):
    """Plate that stands proud of a surface."""
    panel(mat, P, outline, holes, step=step, out=out, lift=lift, uv=uv, mirror=mirror, hem=False)
    for l in (outline, *holes): roll(mat, P, l, out=out, r=r, depth=lift+.004, lift=lift, mirror=mirror, hole=l is not outline)

def badge(P, u, z, width, lift=.0035, out=1):
    """The "Şahin" lettering, traced from the user's drawing."""
    d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sahin_badge.json')))
    put = lambda l: [Vector((u+x*width, z+y*width/TALL)) for x, y in l]
    holes = [put(h) for h in d['holes']]
    raised(RUBBER, P, put(d['outer'][0]), lift, .0008, .02, out, holes=holes)
    for h in holes: panel(CHROME, P, h, out=out, lift=lift-.0008, hem=False, step=.02)

def face():
    """Lamps and grille."""
    t0, mid = 1.7795, NOSE.find(0)
    deep = lambda t, z: wall(t, z)-normal(wall, t, z)*.022
    panel(BLACK, deep, [(1.772, .47), (mid, .47), (mid, .684), (1.772, .684)], hem=False, mirror=True)
    roll('paint', wall, [(t, .686) for t in span(1.775, mid, 50)], closed=False, side=1, depth=.024, mirror=True)
    roll('paint', wall, [(1.775, .47), (1.775, .58), (1.775, .686)], closed=False, side=1, depth=.024, mirror=True)
    raised(BLACK, wall, [(t0, .486), *[(t, .486) for t in span(t0, mid, 30)[1:]], *[(t, .511) for t in span(mid, t0, 30)]], .002, mirror=True)
    edge = NOSE.find(.686)
    lamp = [*[(t, .516) for t in span(t0+.002, edge, 8)], *[(t, .668) for t in span(edge, t0+.002, 8)]]
    raised('amber', wall, lamp, .003, .004, .012, uv=tile, mirror=True)
    for s in (-1, 1):
        a, b = sorted((s*.386, s*.674))
        o = rect(a, b, .514, .668, .010)
        bead(BLACK, nose, dense(o, .03), [(-.003, -.02), (-.002, .003), (.002, .006), (.006, .004), (.008, -.012)], closed=True)
        i = inset(o, .007)
        bead(CHROME, nose, dense(i, .03), [(0, -.010), (.0005, .0015), (.003, .0025), (.0055, .0005), (.007, -.008)], closed=True)
        a, b, c, d = a+.0125, b-.0125, .5265, .6555
        swell = lambda u, z: nose(u, z)+normal(nose, u, z)*(-.004+.011*max(0, 1-abs((2*u-a-b)/(b-a))**3)*max(0, 1-abs((2*z-c-d)/(d-c))**3))
        panel('headlamp', swell, rect(a, b, c, d, .006), hem=False, step=.012, uv=lambda u, z: ((u-a)/(b-a), (z-c)/(d-c)))
    # grille
    frame, hole = rect(-.379, .379, .515, .668, .006), rect(-.362, .362, .5275, .624, .010)
    raised(BLACK, nose, frame, .004, holes=[hole])
    panel(WELL, nose, inset(hole, .001), hem=False, lift=-.0185)
    bead(BLACK, nose, [(-.379, .636), (.379, .636)], [(-.0035, .003), (-.002, .0065), (.002, .0065), (.0035, .003)], caps=False)
    for k in range(4):
        z = .5475+k*.0188
        bead(BLACK, nose, [(u, z) for u in span(-.362, .362, 24)], [(-.0042, -.016), (-.0042, .001), (-.002, .004), (.002, .004), (.0042, .001), (.0042, -.016)], caps=False)
    for k in range(-4, 5):
        bead(BLACK, nose, [(k*.0745, .527), (k*.0745, .625)], [(-.0018, -.018), (-.0018, -.006), (.0018, -.006), (.0018, -.018)], caps=False)
    emblem(CHROME, lambda u, z, o: nose(u, .577+z/TALL)+normal(nose, u, .577)*(.006+o*1.4), .094)

class _Belt(_Turn):
    """Plan path of a bumper."""
    def __init__(self, end, flank, start, x1, y1, bow, pull=.5):
        self.end, self.start, self.flank = end, start, flank
        f = lambda x: y1+end*bow*(1-(x/x1)**2)
        p0, p3 = Vector((flank(start), start)), Vector((x1, y1))
        d0 = Vector((flank(start+end*.01)-flank(start-end*.01), end*.02)).normalized()
        d1 = Vector((.01, f(x1)-f(x1-.01))).normalized()
        l = (p3-p0).length*pull; p1, p2 = p0+d0*l, p3+d1*l
        pts = [p0*(1-t)**3+p1*3*t*(1-t)**2+p2*3*t*t*(1-t)+p3*t**3 for t in (k/60 for k in range(61))]
        pts += [Vector((x1*(1-k/200), f(x1*(1-k/200)))) for k in range(1, 201)]
        pts += [Vector((-p.x, p.y)) for p in pts[-2:-30:-1]]
        a = np.array([p[:] for p in pts]); d = np.gradient(a, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]
        self.n = np.stack((d[:, 1], -d[:, 0]), 1)*end
        self.s = np.concatenate(([0], np.cumsum(np.linalg.norm(np.diff(a, axis=0), axis=1)))); self.a = a; self.corner = self.s[60]
    def surface(self, inward):
        def P(t, z):
            s = (t-self.start)*self.end
            if s <= 0:
                i = inward(z); d = (self.flank(t+.002)-self.flank(t-.002))/.004
                return world(self.flank(t)-i, t+i*d, z)
            x, y, nx, ny = self.at(s); i = inward(z)
            return world(x-nx*i, y-ny*i, z)
        return P

def bumpers():
    upper = curve([(.338, .0015), (.345, 0), (.452, 0), (.457, .0012), (.462, .005), (.486, .0245), (.492, .030), (.496, .037)])
    low_f = curve([(.190, .078), (.197, .062), (.206, .054), (.225, .048), (.28, .032), (.334, .014)])
    low_r = curve([(.200, .072), (.262, .056), (.272, .048), (.30, .034), (.350, .013)])
    f = _Belt(1, curve([(1.3, .802), (1.55, .800), (1.80, .792), (2.0, .788)]), 1.795, .665, 1.905, .035)
    r = _Belt(-1, curve([(-2.3, .790), (-2.1, .795), (-1.5, .806), (-1.3, .808)]), -2.165, .665, -2.272, .025)
    for e, belt, low, split in ((1, f, low_f, .336), (-1, r, low_r, .352)):
        U, L = belt.surface(upper if e > 0 else lambda z: upper(z) if z > .36 else .0015), belt.surface(low)
        mid = belt.find(0)
        c, a, b = ARCHES[0 if e > 0 else 1]
        def start(z):                                          # the ends follow the wheel opening
            k = max(0, z-.255)/(b+.012)
            return c+e*(a+.012)*math.sqrt(max(0, 1-k*k))
        o = [*[(start(z), z) for z in span(split, .496, 10)], *[(t, .496) for t in span(start(.496), mid, 60)[1:]], *[(t, split) for t in span(mid, start(split), 60)[:-1]]]
        panel(BLACK, U, o, mirror=True, hem=False, lines_v=(.448, .452, .455, .458, .461, .464, .486, .489, .492), step=.03)
        roll(BLACK, U, [(t, split) for t in span(start(split), mid, 60)], closed=False, side=e, depth=.02, mirror=True)
        roll(BLACK, U, [(t, .496) for t in span(start(.496), mid, 60)], closed=False, side=-e, depth=.07, mirror=True)
        roll(BLACK, U, [(start(z), z) for z in span(split, .496, 12)], closed=False, side=-e, depth=.03, mirror=True)
        foot = (lambda t: .196) if e > 0 else (lambda t: mix(.208, .266, smooth(-t, 1.58, 2.16)))
        z1 = split-.0035
        edge = [(start(z), z) for z in span(foot(start(.21)), z1, 10)]
        run_ = span(start(.21), mid, 60)
        o = [*edge, *[(t, z1) for t in span(start(z1), mid, 60)[1:]], *[(t, foot(t)) for t in reversed(run_[1:])]]
        holes = []
        if e > 0:
            x0, x1 = belt.find(.645), belt.find(.452)
            holes = [rounded([(x0, .227), (x1, .227), (x1, .322), (x0, .322)], .014, 5)]
            g0 = belt.find(.404)
        panel(BLACK, L, o, holes, mirror=True, hem=False, step=.022, lines_v=(.206, .215))
        roll(BLACK, L, edge, closed=False, side=-e, depth=.03, mirror=True)
        roll(BLACK, L, [(t, foot(t)) for t in run_], closed=False, side=e, depth=.035, r=.005, mirror=True)
        if e > 0: front_details(belt, L, holes[0])
    tube(CHROME, [world(.49, -1.75, .215), world(.49, -2.215, .212)], .024, sides=24)
    lathe(WELL, [(-.002, .021), (-.002, 0)], world(.49, -2.215, .212), 'Y', 24)
    tube(WELL, [world(.49, -1.75, .215), world(.40, -1.55, .23), world(.10, -1.0, .2)], .024, sides=12)

def front_details(belt, L, hole):
    roll(BLACK, L, hole, hole=True, r=.004, depth=.030, mirror=True)
    bead(RUBBER, L, dense(hole, .03), [(-.002, .0005), (0, .003), (.006, .003), (.010, -.002), (.011, -.02)], closed=True, mirror=True)
    i = inset(hole, .015)
    a, b = min(p.x for p in i), max(p.x for p in i); c, d = min(p.y for p in i), max(p.y for p in i)
    lens = lambda t, z: L(t, z)+normal(L, t, z)*(-.006+.008*max(0, 1-abs((2*t-a-b)/(b-a))**3)*max(0, 1-abs((2*z-c-d)/(d-c))**3))
    bead(CHROME, L, dense(inset(hole, .011), .03), [(0, -.012), (.001, -.004), (.003, -.0035), (.005, -.010)], closed=True, mirror=True)
    panel('foglamp', lens, i, hem=False, step=.012, mirror=True, uv=lambda t, z: ((t-a)/(b-a), (z-c)/(d-c)))
    panel(WELL, lambda t, z: L(t, z)-normal(L, t, z)*.02, inset(hole, .004), hem=False, mirror=True)
    low = lambda u, z: (lambda p: Vector((-p.x if u > 0 else p.x, p.y, p.z)))(L(belt.find(abs(u)), z))
    o = rect(-.406, .406, .250, .321, .010)
    panel(GAP, low, o, hem=False, lift=.0006)
    bead(BLACK, low, dense(o, .03), [(-.004, 0), (-.003, .004), (.003, .004), (.005, 0)], closed=True)
    for k in range(3): bead(BLACK, low, [(u, .2675+k*.0178) for u in span(-.404, .404, 24)], [(-.0042, 0), (-.003, .005), (.003, .005), (.0042, 0)], caps=False)
    for k in range(-3, 4): bead(BLACK, low, [(k*.1015, .252), (k*.1015, .319)], [(-.0018, 0), (-.0015, .0025), (.0015, .0025), (.0018, 0)], caps=False)

def tail():
    """Lamps, lock and lettering at the back."""
    a, b, c = -2.1335, TAIL.find(.668), TAIL.find(.316)
    z0, z1, zm = .498, .6455, .5675
    raised(RUBBER, wall, [*[(t, z0) for t in span(c, a, 26)], *[(t, z1) for t in span(a, c, 26)]], .004, .003, mirror=True)
    cells = [(a+.0055*-1, b+.003, 'amber', 'amber')]
    xs = [(.6605, .5535, 'lens_red', 'lens_red'), (.5485, .4415, 'lens_bright', 'lens_white'), (.4365, .3225, 'lens_red', 'lens_red')]
    cells += [(TAIL.find(p), TAIL.find(q), h, l) for p, q, h, l in xs]
    for p, q, high, low in cells:
        for m, zz in ((high, (zm+.0025, z1-.0055)), (low, (z0+.0055, zm-.0025))):
            raised(m, wall, [*[(t, zz[0]) for t in span(min(p, q), max(p, q), 8)], *[(t, zz[1]) for t in span(max(p, q), min(p, q), 8)]], .0085, .0022, .012, uv=tile, mirror=True)
    y = rear(0, .742).y
    lathe(RUBBER, [(.004, .027), (-.003, .026), (-.005, .019), (-.005, .014)], (0, y, .742*TALL), 'Y', 32)
    lathe(CHROME, [(-.004, .014), (-.0065, .012), (-.0065, .004), (-.004, .003), (-.004, 0)], (0, y, .742*TALL), 'Y', 24)
    badge(rear, .515, .712, .175)
    m = lambda x, z: Matrix.Translation(rear(x, z)+Vector((0, -.003, 0))) @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    text(RUBBER, 'TOFAŞ', .050, m(-.5288, .7108), 'C:/Windows/Fonts/ariblk.ttf', .0012, .25)
    text(CHROME, 'TOFAŞ', .050, m(-.530, .712) @ Matrix.Translation((0, 0, .0014)), 'C:/Windows/Fonts/ariblk.ttf', .0008, .25)

def flanks():
    sill = lambda y, z: wall(y, z)+Vector((.0124, 0, 0))
    o = [(-.915, .176), (.908, .176), (.910, .2635), (-.912, .2635)]
    panel(BLACK, sill, o, hem=False, mirror=True)
    for line, s in (([(y, .2635) for y in span(-.912, .910, 30)], -1), ([(y, .176) for y in span(-.915, .908, 30)], 1)):
        roll(BLACK, sill, line, closed=False, side=s, r=.005, depth=.05, mirror=True)
    for y0, y1 in ((.772, .926), (-.1885, .7605), (-.948, -.1985)):
        bead(RUBBER, wall, [(y, .449) for y in span(y0, y1, max(4, int((y1-y0)/.04)))], [(-.0305, -.002), (-.0305, .005), (-.028, .0095), (-.021, .0125), (.021, .0125), (.028, .0095), (.0305, .005), (.0305, -.002)], mirror=True)
    for y in (-.066, -1.040):                                  # door handles
        raised(BLACK, wall, rect(y-.100, y+.100, .7155, .7705, .016, 5), .008, .003, mirror=True)
        raised(GAP, wall, rect(y-.072, y+.072, .7205, .7540, .010, 5), .0085, .0008, mirror=True)
        raised(BLACK, wall, rect(y-.078, y+.078, .7440, .7655, .008, 5), .017, .004, .02, mirror=True)
        raised(BLACK, wall, rect(y-.056, y+.056, .7075, .7210, .006, 5), .011, .003, .02, mirror=True)
    lathe(CHROME, [(0, .0075), (.0035, .007), (.004, 0)], wall(-.155, .743)+Vector((.008, 0, 0)), segments=18)
    lathe(CHROME, [(0, .0075), (-.0035, .007), (-.004, 0)], side(-1)(-.155, .743)-Vector((.008, 0, 0)), segments=18)
    left = lambda u, z: side(-1)(-u, z)                        # u to the right for someone beside the car
    c = Vector((1.570, .597))
    ring = [c+Vector((math.cos(a)*.056, math.sin(a)*.056/TALL)) for a in (2*math.pi*k/48 for k in range(48))]
    ribbon(GAP, left, ring, .0045, closed=True)
    lathe(RUBBER, [(0, .0085), (-.002, .008), (-.002, 0)], left(1.598, .597), segments=18)
    badge(left, -.868, .574, .168)
    badge(side(1), .868, .574, .168)

def mirrors():
    for s, glass in ((-1, 'mirrorLeft'), (1, 'mirrorRight')):
        c, a = world(s*.765, .628, .944), Vector((.088, .052, .060))
        pw = lambda v, e: math.copysign(abs(v)**e, v)
        rows = []
        for i in range(21):
            p = math.pi*i/20-math.pi/2
            row = []
            for j in range(40):
                q = 2*math.pi*j/40
                x, y, z = pw(math.cos(p), .38)*pw(math.cos(q), .42), pw(math.cos(p), .38)*pw(math.sin(q), .55), pw(math.sin(p), .42)
                grow = 1-.10*max(0, x*s)-.07*max(0, y)*(1+z)*.5
                row.append(c+Vector((x*a.x, max(-.62, y)*a.y+x*s*-.010, z*a.z*grow)))
            rows.append(row)
        grid(BLACK, rows, closed=True)
        back = lambda x, z: c+Vector((x, -.62*a.y-.0012+x*s*-.010/a.x*1.0, z))
        o = rounded([(-.078, -.050), (.078, -.050), (.076, .050), (-.076, .050)], .014, 5)
        band(RUBBER, o, inset(o, .005), back, lambda x, z: back(x, z)-Vector((0, .002, 0)))
        plate(glass, inset(o, .005), [], lambda x, z: back(x, z)-Vector((0, .0015, 0)))
        foot = [world(s*.690, .700, .862), world(s*.668, .610, .905), world(s*.672, .690, .905)]
        box(BLACK, world(s*.690, .640, .898), (.060, .060, .046), .012, (0, 0, s*.15), segments=3)
        tri = [(.690, .847), (.585, .847), (.585, .965)]
        P = side(s)
        raised(BLACK, P if s > 0 else (lambda u, z: side(-1)(-u, z)), rounded([(s*y, z) for y, z in tri], .008, 4), .004, .0015)

def under():
    """Wheel housings, floor and what closes the view from below."""
    for i in (0, 1):
        c, a, b = ARCHES[i]
        line = [(c+(a+.004)*math.cos(t), .255+(b+.004)*math.sin(t)) for t in (math.pi*(k/40*1.02-.01) for k in range(41))]
        for s in (-1, 1):
            P = side(s)
            edge = [P(y, z)-Vector((s*mix(.10, .018, smooth(z, .26, .40)), 0, 0)) for y, z in line]
            inner = [Vector((s*.47, p.y, p.z)) for p in edge]
            grid(WELL, [edge, inner])
            mesh(WELL, inner, [list(range(len(inner)))])
    f, r = _along(AXLE), _along(-AXLE)
    box(WELL, (0, 0, .205), (1.53, 1.78, .03), 0)
    box(WELL, (0, f, .40), (.92, 1.0, .03), 0); box(WELL, (0, f+.38, .30), (1.20, .30, .03), 0)
    box(WELL, (0, r-.35, .36), (.92, 1.2, .03), 0)
    box(WELL, (0, f+.50, .50), (1.34, .03, .40), 0); box(WELL, (0, r-.80, .50), (1.34, .03, .40), 0)
    box(WELL, (0, f, .74), (1.25, 1.1, .02), 0); box(WELL, (0, r-.42, .72), (1.30, 1.0, .02), 0)

def build():
    lens_maps()
    face(); bumpers(); tail(); flanks(); mirrors(); under()
    p = roof(0, .235)
    lathe(RUBBER, [(-.002, .018), (.006, .015), (.014, .006), (.016, 0)], p, 'Z', 18)
    tube(RUBBER, [p+Vector((0, 0, .010)), p+Vector((0, -.36, .085))], [.0028, .0011], sides=8)
    origins = {}
    for name, s, y in (('Wheel_FL', -1, AXLE), ('Wheel_FR', 1, AXLE), ('Wheel_RL', -1, -AXLE), ('Wheel_RR', 1, -AXLE)):
        origins[name] = (s*.7125, _along(y), .2975), 0
        wheel(name, s)
    return origins
