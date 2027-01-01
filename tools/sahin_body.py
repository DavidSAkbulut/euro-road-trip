"""Sheet metal and glass of the Şahin: panels cut out of the surfaces in sahin_shape.py."""
import math
from mathutils import Vector
from sahin_kit import rounded, inset
from sahin_surface import *
from sahin_shape import *

PAINT, RUBBER, GAP, GLASS = 'paint', 'rubber', 'gap', 'glass'
GAPW = .0047                       # half a shut line plus the rolled edge
CREASES = [CREASE+d for d in (-.016, -.008, -.003, 0, .003, .008, .016, .03)]+[BELT+d for d in (-.02, 0, .02)]

def smoothed(points, n=6):
    """Spline through points, evenly filled."""
    p = [Vector(q) for q in points]
    p = [p[0]*2-p[1]]+p+[p[-1]*2-p[-2]]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        out += [(b*2+(c-a)*t+(a*2-b*5+c*4-d)*t*t+(b*3-a-c*3+d)*t**3)*.5 for t in (k/n for k in range(n))]
    return out+[p[-2]]
def shift(line, d):
    """Move an open line sideways, to its left."""
    pts, out = [Vector(p) for p in line], []
    for i, p in enumerate(pts):
        e = pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]
        out.append(p+Vector((-e.y, e.x)).normalized()*d)
    return out
span = lambda a, b, n: [a+(b-a)*i/n for i in range(n+1)]

TOPZ, SILL = 1.2435, .262
DOOR_A = smoothed([(.752, SILL), (.765, .45), (.768, .60), (.759, .73), (.738, .815), (.700, .868), (.600, .957), (.440, 1.099), (.330, 1.196), (.272, TOPZ)])
DOOR_B = smoothed([(-.195, SILL), (-.192, .55), (-.192, .842), (-.204, 1.05), (-.215, TOPZ)])
DOOR_C = smoothed([(-.876, SILL), (-.898, .36), (-.945, .445), (-1.005, .505), (-1.095, .553), (-1.142, .592), (-1.158, .65), (-1.184, .78), (-1.196, .850), (-1.182, .886), (-1.120, .952), (-.960, 1.116), (-.836, TOPZ)])
WINDOW_F = rounded([(.668, .846), (.290, 1.196), (.235, 1.229), (-.176, 1.229), (-.146, .846)], [.012, .05, .04, .018, .014], 6)
WINDOW_R = rounded([(-.243, .846), (-.252, 1.229), (-.790, 1.229), (-.845, 1.196), (-1.168, .874), (-1.148, .846)], [.014, .018, .05, .05, .022, .012], 6)

# ---- edges between the sides and the top
side_edge = lambda y: shoulder(y)-(mix(.009, .065, smooth(y, .765, 1.06)) if y > 0 else mix(.009, .065, smooth(-y, 1.505, 1.80)))
lid_edge = lambda y: mix(.698, .672, smooth(y, .765, .852)) if y > 0 else mix(.676, .668, smooth(-y, 1.505, 1.60))
nose_y = lambda x: 1.842+.046*(1-(x/.672)**2)
tail_y = lambda x: -2.224-.020*(1-(x/.690)**2)
LIP_F, LIP_R, NOSE_Z, TAIL_Z = .050, .052, .686, .80
PILLAR_A = smoothed([(.765, .862), (.700, .9185), (.540, 1.0555), (.400, 1.1715), (.296, 1.250)], 8)
PILLAR_C = smoothed([(-.990, 1.250), (-1.130, 1.1735), (-1.300, 1.059), (-1.430, .9715), (-1.505, .925)], 8)

def flares(i):
    """Points around a wheel opening, close together where the metal turns out."""
    c, a, b = ARCHES[i]
    return [(c+(a+d*a/b)*math.cos(t), .255+(b+d)*math.sin(t)) if t is not None else None for d in (.004, .009, .015, .021, .027, .033, .039, .045, .050, .056) for t in (math.pi*k/72 for k in range(73))]+[(c+s*(a+d*a/b), z) for s in (-1, 1) for d in (.004, .009, .015, .021, .027, .033, .039, .045, .050, .056) for z in (.262, .2585)]

def shells():
    d = GAPW
    # ---- front wing with the windscreen pillar
    gap = shift(DOOR_A, -d)                                   # forward of the door
    arch = [p for p in arch_line(0) if p[1] >= SILL and not (p[0] > AXLE and p[1] < .482)]
    top_line = [(y, side_edge(y)) for y in span(1.775, .765, 34)]
    outline = [*gap, (gap[-1].x+.02, 1.2505), *reversed(PILLAR_A), *reversed(top_line[:-1]), (1.775, .482), *arch, (arch[-1][0], SILL)]
    panel(PAINT, wall, outline, mirror=True, hem=False, lines_v=CREASES, extra=flares(0))
    roll(PAINT, wall, gap, closed=False, mirror=True, side=side_of(gap, (.4, .6)))
    lip(arch)
    # ---- quarter with the rear pillar, around the corner to the boot lid
    gap = shift(DOOR_C, d)
    arch = [p for p in arch_line(1) if p[1] >= SILL and not (p[0] < -AXLE and p[1] < .482)]
    end = TAIL.find(.6705)
    corner = [(t, tail_edge(t)) for t in span(-2.15, end, 14)]
    top_line = [(y, side_edge(y)) for y in span(-1.505, -2.15, 22)]
    outline = [*reversed(gap), *arch, (-2.15, .482), (-2.15, .45), (end, .45), *reversed(corner), *reversed(top_line[:-1]), *reversed(PILLAR_C[:-1]), (gap[-1].x-.02, 1.2505)]
    panel(PAINT, wall, outline, mirror=True, hem=False, lines_v=CREASES, extra=flares(1))
    roll(PAINT, wall, gap, closed=False, mirror=True, side=side_of(gap, (-.5, .6)))
    roll(PAINT, wall, [(end, .45), (end, TAIL_Z)], closed=False, mirror=True, side=side_of([Vector((end, .45)), Vector((end, .8))], (end-.1, .6)))
    lip(arch)
    # ---- doors
    front_door = [*reversed(DOOR_A), *DOOR_B]
    rear_door = [*reversed(DOOR_B), *DOOR_C]
    for o, hole in ((front_door, WINDOW_F), (rear_door, WINDOW_R)):
        panel(PAINT, wall, inset(o, d), [hole], mirror=True, lines_v=CREASES, extra=flares(0 if o is front_door else 1))
    for line in (DOOR_A, DOOR_B, DOOR_C): ribbon(GAP, wall, line, .024, -.0115, mirror=True)
    ribbon(PAINT, wall, [(y, 1.2535) for y in span(.300, -.995, 40)], .012, 0, mirror=True)
    ribbon(GAP, wall, [(y, 1.244) for y in span(.285, -.85, 40)], .016, -.0115, mirror=True)
    # ---- bonnet, cowl, boot lid
    hinge = lambda x: .886-.032*(x/.67)**2
    e = .672-d
    xs = span(-e, e, 44)
    front_line = [(x, nose_y(x)-LIP_F) for x in xs]
    panel(PAINT, top, [*front_line, *[(x, hinge(x)) for x in reversed(xs)]], hem=False, lines_u=[s*k for s in (-1, 1) for k in (.33, .345, .36, .375, .39, .405, .42)])
    for s in (-1, 1): roll(PAINT, top, [(s*e, y) for y in span(hinge(e), nose_y(e)-LIP_F, 24)], closed=False, side=s)
    roll(PAINT, top, [(x, hinge(x)) for x in xs], closed=False, side=1)
    ribbon(GAP, top, [(x, hinge(x)-.004) for x in xs], .022, -.0115)
    for s in (-1, 1): ribbon(GAP, top, [(s*.6725, y) for y in span(.85, 1.80, 24)], .022, -.0115)
    back = [(x, hinge(x)-.0062) for x in span(-.680, .680, 44)]
    panel(PAINT, top, [*back, *[(x, cowl_y(x)) for x in span(.698, -.698, 44)]], hem=False, step=.02)
    for i in range(44):                                       # air intake in the cowl
        x = -.345+i*.0155
        if abs(x) > .018: ribbon(GAP, top, [(x, hinge(x)-.016), (x, hinge(x)-.044)], .0075, .0006)
    joint = lambda x: -1.572+.03*(x/.66)**2
    e = .668-d
    xs = span(-e, e, 44)
    tail_line = [(x, tail_y(x)+LIP_R) for x in xs]
    panel(PAINT, top, [*tail_line, *[(x, joint(x)) for x in reversed(xs)]], hem=False)
    for s in (-1, 1): roll(PAINT, top, [(s*e, y) for y in span(joint(e), tail_y(e)+LIP_R, 20)], closed=False, side=-s)
    roll(PAINT, top, [(x, joint(x)) for x in xs], closed=False, side=-1)
    ribbon(GAP, top, [(x, joint(x)+.004) for x in xs], .022, -.0115)
    for s in (-1, 1): ribbon(GAP, top, [(s*.6685, y) for y in span(-1.54, -2.16, 20)], .022, -.0115)
    panel(PAINT, top, [*[(x, joint(x)+.0062) for x in span(-.672, .672, 44)], *[(x, shelf_y(x)) for x in span(.676, -.676, 44)]], hem=False, step=.02)
    shoulders()
    roof_and_glass()

def side_of(line, towards):
    """+1/-1 for roll(): which side of an open line is away from a point."""
    a, b = Vector(line[len(line)//2]), Vector(line[len(line)//2+1]) if len(line) > 2 else Vector(line[1])
    if len(line) == 2: a = Vector(line[0])
    q = Vector((b.y-a.y, a.x-b.x))
    return 1 if q.dot(Vector(towards)-a) > 0 else -1

def lip(arch):
    """Folded edge of a wheel opening."""
    line = [Vector(p) for p in arch]
    c = (sum(p.x for p in line)/len(line), .2)
    roll(PAINT, wall, line, closed=False, r=.004, depth=.022, mirror=True, side=side_of(line, c))

cowl_y = lambda x: .846-.082*abs(x/.698)**2.3
shelf_y = lambda x: -1.543+.038*abs(x/.676)**2.3
def tail_edge(t):
    w = smooth(abs(t-TAIL.start), 0, TAIL.corner)
    return mix(side_edge(-2.15), TAIL_Z, w)
def nose_edge(t):
    w = smooth(abs(t-NOSE.start), 0, NOSE.corner)
    return mix(side_edge(1.775), NOSE_Z, w)

def shoulders():
    """The round between the flanks and the top, with the noses of bonnet and boot lid."""
    up = Vector((0, 0, 1))
    def run(points, towards, k=.62, **kw):
        A, dA, B, dB = [], [], [], []
        for (t, z), (x, y), (dx, dy) in points:
            A.append(wall(t, z)); dA.append(onward(wall, t, z, 0, 1))
            B.append(top(x, y)); dB.append(onward(top, x, y, dx, dy))
        rows = strip(PAINT, A, dA, B, dB, k, 10, towards=towards, **kw)
        return rows
    d = GAPW
    def corner(turn, edge, x1, y0, y1, n=12):
        reach = (turn.find(x1)-turn.start)*turn.end
        pts = []
        for i in range(n+1):
            f = i/n; s = reach*f
            _, _, nx, ny = turn.at(s)
            pts.append(((turn.start+turn.end*s, edge(turn.start+turn.end*s)), (x1, mix(y0, y1, f)), (nx, ny)))
        return pts
    wing = [((y, side_edge(y)), (lid_edge(y)+d*smooth(y, .80, .85), y), (1, 0)) for y in span(.765, 1.775, 50)]
    rows = run(wing+corner(NOSE, nose_edge, .672+d, 1.775, nose_y(.672)-LIP_F)[1:], Vector((1, 0, 1)), mirror=True)
    flange(rows[-1], Vector((-1, 0, 0)), True)
    e = .672-d
    hood = [((NOSE.find(x), NOSE_Z), (x, nose_y(x)-LIP_F), (0, 1)) for x in span(e, 0, 24)]
    rows = run(hood, Vector((0, 1, 1)), mirror=True)
    flange(rows[0], Vector((1, 0, 0)), True)
    rear_ = [((y, side_edge(y)), (lid_edge(y)+d*smooth(-y, 1.53, 1.58), y), (1, 0)) for y in span(-1.505, -2.15, 32)]
    rows = run(rear_+corner(TAIL, tail_edge, .668+d, -2.15, tail_y(.668)+LIP_R)[1:], Vector((1, 0, 1)), mirror=True)
    flange(rows[-1], Vector((-1, 0, 0)), True)
    e = .668-d
    lid = [((TAIL.find(x), TAIL_Z), (x, tail_y(x)+LIP_R), (0, -1)) for x in span(e, 0, 24)]
    rows = run(lid, Vector((0, -1, 1)), .55, mirror=True)
    flange(rows[0], Vector((1, 0, 0)), True)
    # upright part of the boot lid, with the recess for the number plate
    hole = rounded([(-.306, .468), (.306, .468), (.306, .648), (-.306, .648)], .012, 4)
    panel(PAINT, rear, [(-e, .452), (e, .452), (e, TAIL_Z), (-e, TAIL_Z)], [hole], hem=False)
    roll(PAINT, rear, hole, hole=True, r=.006, depth=.014)
    panel(PAINT, rear, inset(hole, -.004), hem=False, lift=-.015)
    for s in (-1, 1):
        roll(PAINT, rear, [(s*e, .452), (s*e, .6), (s*e, TAIL_Z)], closed=False, side=s)
        ribbon(GAP, rear, [(s*.6685, .45), (s*.6685, .6), (s*.6685, TAIL_Z)], .022, -.0115)

def flange(row, out, mirror):
    lattice(GAP, [[(p+out*q-m*.0118, m) for q in (-.006, .016)] for p, m in row], mirror=mirror)
    lattice(PAINT, [[(p, (m+out).normalized()), (p+out*.0022-m*.0022, out), (p+out*.0022-m*.012, out)] for p, m in row], mirror=mirror)

def roof_and_glass():
    front_y = lambda x: .322-.026*abs(x/.5285)**2.3
    rear_y = lambda x: -1.010+.020*abs(x/.5285)**2.3
    xs = [s*k for s, r in ((-1, (.5285, .526, .52, .51, .495, .47, .43, .37, .30, .2, .1)), (1, (0, .1, .2, .30, .37, .43, .47, .495, .51, .52, .526, .5285))) for k in r]
    lattice(PAINT, [[(roof(x, y), normal(roof, min(.5280, max(-.5280, x)), y)) for y in (mix(front_y(x), rear_y(x), i/40) for i in range(41))] for x in xs])
    bead(RUBBER, wall, [(y, 1.2515) for y in span(.292, -.985, 50)], [(-.007, 0), (-.0065, .005), (-.003, .0085), (.003, .0085), (.0065, .005), (.007, 0)], mirror=True)
    frame(screen, -1, PILLAR_A, lambda u: (u*.698, cowl_y(u*.698)), lambda u: (u*.5285, front_y(u*.5285)), 1)
    frame(backlight, 1, PILLAR_C[::-1], lambda u: (u*.676, shelf_y(u*.676)), lambda u: (u*.5285, rear_y(u*.5285)), -1)
    for hole in (WINDOW_F, WINDOW_R): window(hole)
    for s in (1,):                                            # fixed rear quarter light
        bar = [(-.842, .848), (-.8365, 1.0), (-.829, 1.222)]
        bead(RUBBER, lambda y, z: wall(y, z)-normal(wall, y, z)*.009, bar, [(-.013, 0), (-.012, .008), (-.006, .0105), (.006, .0105), (.012, .008), (.013, 0)], mirror=True, caps=False)

def frame(G, out, pillar, low, high, ahead):
    """Metal around a windscreen, its rubber seal and the pane. ahead = +1 front, -1 rear."""
    R, W, H, n = .055, .58, .60, 8
    O, A, dA = [], [], []
    def put(a, b, kind, f):
        O.append(Vector((a, b)))
        s = 1 if a > 0 else -1
        if kind == 'side':
            i = f*(len(pillar)-1); k = min(int(i), len(pillar)-2); q = pillar[k].lerp(pillar[k+1], i-k)
            P = side(s); A.append(P(q.x, q.y)); dA.append(onward(P, q.x, q.y, .65*ahead, .76))
        else:
            S, q, d = (top, low(f), -ahead) if kind == 'low' else (roof, high(f), ahead)
            if kind == 'high': q = (max(-.528, min(.528, q[0])), q[1])
            A.append(S(*q)); dA.append(onward(S, *q, 0, d))
    def arc(cx, cy, a0, first, f0, mid, second, f1):
        for i in range(1, 2*n):
            t = a0+math.pi/2*i/(2*n); p = (cx+R*math.cos(t), cy+R*math.sin(t))
            if i < n: put(*p, first, mix(f0, mid[0], i/(n-.5)))
            else: put(*p, second, mix(mid[1], f1, (i-n+.5)/(n-.5)))
    e, g = 1-R/W, R/H
    for i in range(41): put(mix(-W+R, W-R, i/40), 0, 'low', mix(-e, e, i/40))
    arc(W-R, R, -math.pi/2, 'low', e, (1, 0), 'side', g)
    for i in range(25): put(W, mix(R, H-R, i/24), 'side', mix(g, 1-g, i/24))
    arc(W-R, H-R, 0, 'side', 1-g, (1, 1), 'high', e)
    for i in range(41): put(mix(W-R, -W+R, i/40), H, 'high', mix(e, -e, i/40))
    arc(-W+R, H-R, math.pi/2, 'high', -e, (-1, 1), 'side', 1-g)
    for i in range(25): put(-W, mix(H-R, R, i/24), 'side', mix(1-g, g, i/24))
    arc(-W+R, R, math.pi, 'side', g, (0, -1), 'low', -e)
    dB = []
    for i, p in enumerate(O):
        t = O[(i+1) % len(O)]-O[i-1]
        dB.append(onward(G, p.x, p.y, *Vector((t.y, -t.x)).normalized()))
    strip(PAINT, A, dA, [G(p.x, p.y) for p in O], dB, .42, 6, closed=True, towards=Vector((0, -ahead, 1)) if False else Vector((0, ahead, 1)))
    bead(RUBBER, G, O, [(-.006, -.002), (-.005, .003), (0, .006), (.010, .0068), (.021, .0045), (.025, .001), (.0255, -.004)], out=out, closed=True)
    panel(GLASS, G, inset(O, .020), out=out, hem=False, step=.05)

def window(hole):
    deep = lambda y, z: wall(y, z)-normal(wall, y, z)*.010
    flat = [Vector(p) for p in hole]
    area = sum(flat[i-1].x*flat[i].y-flat[i].x*flat[i-1].y for i in range(len(flat)))
    loop = dense(flat if area > 0 else flat[::-1], .03)
    bead(RUBBER, wall, loop, [(-.006, .0005), (-.005, .004), (0, .0055), (.006, .004), (.010, -.002), (.0125, -.010)], closed=True, mirror=True)
    panel(GLASS, deep, inset(loop, .009), hem=False, mirror=True, step=.06)
