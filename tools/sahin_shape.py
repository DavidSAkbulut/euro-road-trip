"""The form of the 1991 Şahin as functions, read from the user's four-view drawing.

Drawing space: y forward from the middle of the wheelbase, z up, both in metres of the drawing. Its
proportions do not quite match the lengths written on it, so world() stretches every point to those.
"""
import math
import numpy as np
from mathutils import Vector
from sahin_surface import curve, mix, smooth

TALL, WIDE = 1.085, 1.035                   # 1420 mm high, 1700 mm wide
# overhangs of 830 and 1010 mm and a wheelbase of 2475 mm, as written on the drawing
_along = curve([(-3.5, -3.45), (-2.297, -2.2475), (-2.05, -2.0005), (-1.60, -1.585), (-1.245, -1.2375), (0, 0), (1.245, 1.2375), (1.58, 1.5725), (1.77, 1.8975), (1.94, 2.0675), (3.5, 3.6275)])
def world(x, y, z):
    """Drawing space to metres."""
    return Vector((x*WIDE, _along(y), z*TALL))
AXLE, HUB = 1.245, .274                     # wheel centres in drawing space
CREASE, BELT, RAIL = .675, .842, 1.256

half = curve([(-2.30, .754), (-2.10, .756), (-1.8, .764), (-1.3, .769), (-.6, .771), (.5, .771), (1.0, .767), (1.4, .758), (1.7, .746), (1.79, .742), (1.95, .741)])
bonnet = curve([(.60, .898), (.75, .893), (.90, .884), (1.1, .866), (1.3, .845), (1.5, .822), (1.65, .799), (1.75, .780), (1.82, .765), (1.95, .738)])
boot = curve([(-1.35, .955), (-1.50, .949), (-1.8, .932), (-2.1, .909), (-2.18, .901), (-2.30, .886)])

def top(x, y):
    """Bonnet, cowl and boot lid."""
    a = abs(x)
    if y < -.3:
        return world(x, y, boot(y)-.017*(a/.69)**2.2)
    z = bonnet(y)-.021*(a/.69)**2.2
    line = mix(.400, .345, smooth(y, .9, 1.85))               # pressed lines towards the windscreen
    z += .0055*(1-smooth(a, line-.016, line+.016))*smooth(y, .88, 1.05)*(1-smooth(y, 1.72, 1.84))
    return world(x, y, z)
shoulder = lambda y: top(.69, y).z/TALL

# ---- plan outline at the height of the crease: flank, rounded corner, end face
def _path(end):
    """Points (x, y) from the flank round to the middle; end = +1 nose, -1 tail."""
    if end > 0: start, x1, y1, bow = 1.775, .672, 1.842, .046
    else: start, x1, y1, bow = -2.150, .690, -2.224, .020
    face = lambda x: y1+end*bow*(1-(x/x1)**2)
    p0, p3 = Vector((half(start), start)), Vector((x1, y1))
    d0 = Vector((half(start+end*.01)-half(start-end*.01), end*.02)).normalized()
    d1 = Vector((x1-(x1-.01), face(x1)-face(x1-.01))).normalized()
    l = (p3-p0).length*.50
    p1, p2 = p0+d0*l, p3+d1*l
    pts = [p0*(1-t)**3+p1*3*t*(1-t)**2+p2*3*t*t*(1-t)+p3*t**3 for t in (k/60 for k in range(61))]
    pts += [Vector((x1*(1-k/200), face(x1*(1-k/200)))) for k in range(1, 201)]
    pts += [Vector((-p.x, p.y)) for p in pts[-2:-30:-1]]
    return start, pts
class _Turn:
    def __init__(self, end):
        self.end, (self.start, pts) = end, _path(end)
        a = np.array([p[:] for p in pts])
        d = np.gradient(a, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]
        self.n = np.stack((d[:, 1], -d[:, 0]), 1)*end
        self.s = np.concatenate(([0], np.cumsum(np.linalg.norm(np.diff(a, axis=0), axis=1))))
        self.a = a
        self.corner = self.s[60]
    def at(self, s):
        return (np.interp(s, self.s, self.a[:, 0]), np.interp(s, self.s, self.a[:, 1]), np.interp(s, self.s, self.n[:, 0]), np.interp(s, self.s, self.n[:, 1]))
    def find(self, x):
        """Parameter t of the wall at a distance x from the middle."""
        return self.start+self.end*float(np.interp(-x, -self.a[:, 0], self.s))
NOSE, TAIL = _Turn(1), _Turn(-1)

# ---- how far the wall leans in at a given height
_flank = curve([(.15, .052), (.27, .027), (.36, .016), (.48, .007), (.60, .0015), (.667, 0), (.683, .0025), (.72, .0125), (.78, .031), (.842, .052), (.90, .077), (1.0, .124), (1.1, .171), (1.2, .218), (1.256, .245), (1.30, .270)])
_back = curve([(.40, 0), (.66, 0), (.72, .004), (.78, .014), (.82, .024), (.88, .044), (.95, .075)])
_face = lambda z: .205*(z-CREASE)
ARCHES = ((AXLE, .335, .330), (-AXLE-.005, .338, .275))      # centre, half width, height above the hub
def arch_gap(y, z):
    """Distance outside the wheel opening (roughly metres)."""
    best = 9
    for c, a, b in ARCHES:
        r = math.hypot((y-c)/a, max(0, z-.255)/b)
        best = min(best, (r-1)*b)
    return best
def arch_line(i, n=48, low=.16):
    """The opening as points from front to rear."""
    c, a, b = ARCHES[i]
    return [(c+a, low)]+[(c+a*math.cos(t), .255+b*math.sin(t)) for t in (math.pi*k/n for k in range(n+1))]+[(c-a, low)]

def wall(t, z):
    """Everything upright: flanks with t = y, then around the corners to the middle of each end."""
    if -2.150 <= t <= 1.775:
        g = arch_gap(t, z)
        flare = .027*(1-smooth(g, .004, .050)) if z < .70 else 0
        i = _flank(z)-flare
        d = (half(t+.002)-half(t-.002))/.004
        return world(half(t)-i, t+i*d, z)
    turn = NOSE if t > 0 else TAIL
    s = abs(t-turn.start)
    x, y, nx, ny = turn.at(s)
    w = smooth(s, 0, turn.corner)
    i = mix(_flank(z), _face(z) if t > 0 else _back(z), w)
    return world(x-nx*i, y-ny*i, z)
def side(s):
    return lambda y, z: (lambda p: Vector((s*p.x, p.y, p.z)))(wall(y, z))
def front(x, z):
    """Nose, by distance from the middle."""
    p = wall(NOSE.find(abs(x)), z)
    return p if x >= 0 else Vector((-p.x, p.y, p.z))
def rear(x, z):
    p = wall(TAIL.find(abs(x)), z)
    return p if x >= 0 else Vector((-p.x, p.y, p.z))

# ---- roof and glass
_roof = curve([(.45, 1.262), (.30, 1.281), (.20, 1.291), (.05, 1.301), (-.25, 1.309), (-.60, 1.309), (-.85, 1.302), (-1.0, 1.290), (-1.10, 1.272)])
def roof(x, y):
    a = min(1, abs(x)/.529)
    zc = _roof(y)
    return world(x, y, 1.258+(zc-1.258)*max(0, 1-a**3.3)**.5)
def screen(a, b):
    """Windscreen; a = across (half width .58), b = up the glass (0 to .6)."""
    u, v = a/.58, b/.6
    w = abs(u)**2.3
    lo = Vector((.648*u, .822-.080*w, .889-.010*u*u)); hi = Vector((.503*u, .338-.034*w, 1.264-.016*u*u))
    p = lo.lerp(hi, v)
    k = .010*4*v*(1-v)*(1-.5*u*u)
    return world(p.x, p.y+k*.6, p.z+k*.8)
def backlight(a, b):
    u, v = a/.58, b/.6
    w = abs(u)**2.3
    lo = Vector((.648*u, -1.513+.070*w, .958-.014*u*u)); hi = Vector((.503*u, -1.030+.022*w, 1.268-.019*u*u))
    p = lo.lerp(hi, v)
    k = .010*4*v*(1-v)*(1-.5*u*u)
    return world(p.x, p.y-k*.5, p.z+k*.85)
