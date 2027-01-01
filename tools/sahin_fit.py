"""Puts the cabin (sahin_cabin.py, drawn about its own origin) into the body."""
from mathutils import Vector
from sahin_kit import parts
from sahin_shape import TALL, _along, roof, screen, backlight, wall
from sahin_body import WINDOW_F, WINDOW_R, span
from sahin_surface import panel, ribbon, normal, dense
from sahin_kit import inset, grid
import sahin_cabin

MOVE = Vector((0, -.1775, .020))

def linings():
    """Inside of the flanks: trim around the windows, and dark panels behind the door cards."""
    at = lambda d: (lambda y, z: wall(y, z)-normal(wall, y, z)*d)
    upper = [(.735, .848), (.540, 1.022), (.330, 1.196), (.275, 1.244), (-.900, 1.244), (-.985, 1.238), (-1.130, 1.150), (-1.440, .905), (-1.400, .848)]
    panel('headliner', at(.030), upper, [inset(WINDOW_F, -.020), inset(WINDOW_R, -.020)], out=-1, hem=False, mirror=True)
    panel('plastic', at(.048), [(.90, .19), (.90, .84), (.735, .858), (-1.42, .858), (-1.42, .55), (-.90, .50), (-.90, .19)], out=-1, hem=False, mirror=True)
    for hole in (WINDOW_F, WINDOW_R):
        loop = dense(hole, .03)
        for off, width, deep in ((-.012, .030, .012), (-.022, .012, .029)):
            ribbon('plastic_dark', at(deep), inset(loop, off), width, 0, -1, closed=True, mirror=True)

def cabin():
    def inwards(y, z):                       # half width of the body at a point of the cabin
        return wall((y+MOVE.y)*1.006, (z+MOVE.z)/TALL).x
    near = lambda y, z: Vector((_along(y)-MOVE.y, z*TALL-MOVE.z))
    sheet = lambda G: [[G(a, b)-MOVE for a in span(-.58, .58, 88)] for b in span(0, .6, 46)]
    def ceiling(drop, shrink):
        rows = [[roof(x, y) for x in span(-.525, .525, 88)] for y in span(.318, -1.0, 40)]
        return [[Vector((p.x*shrink, p.y, p.z-drop))-MOVE for p in r] for r in rows]
    frame = dict(lean=inwards, side=inwards, roof=ceiling, front=sheet(screen), rear=sheet(backlight),
                 DOOR=[near(*p) for p in WINDOW_F], BACK=[near(*p) for p in WINDOW_R],
                 PILLAR=[near(*p) for p in ((.752, .862), (.540, 1.045), (.310, 1.235))],
                 RUBBER='rubber', CHROME='chrome', BLACK='bumper', script='C:/Windows/Fonts/segoescb.ttf')
    before = {k: len(v[0]) for k, v in parts.items()}
    origins = sahin_cabin.build(frame)
    for k, (verts, _, _) in parts.items():
        if k[0] == 'Body':
            for i in range(before.get(k, 0), len(verts)): verts[i] = verts[i]+MOVE
    linings()
    for s in (-1, 1):                        # closes the corners beside the dashboard
        grid('plastic_dark', [[(s*.60, y, .917), (s*(wall(y, .845).x-.004), y, .921)] for y in span(.69, .90, 12)])
    return {n: (Vector(at)+MOVE, lean) for n, (at, lean) in origins.items()}
