"""Emblem and alloy wheel of the Şahin."""
import math
from sahin_kit import *

BLACK, CHROME, ALLOY, TYRE, WELL = 'bumper', 'chrome', 'alloy', 'tyre', 'well'

def emblem(mat, lift, k):
    """The T of three slanted strokes under a double bar."""
    lean = lambda x, z: (x+z*.16)
    def bar(x0, x1, z0, z1):
        o = [(lean(x0, z0), z0), (lean(x1, z0), z0), (lean(x1, z1), z1), (lean(x0, z1), z1)]
        o = [Vector(p)*k for p in o]
        plate(mat, o, [], lambda x, z: lift(x, z, .004))
        band(mat, o, o, lambda x, z: lift(x, z, .004), lambda x, z: lift(x, z, 0))
    bar(-.5, .5, .38, .5); bar(-.5, -.14, .18, .30); bar(.14, .42, .18, .30)
    bar(-.20, -.10, -.5, .30); bar(-.05, .05, -.5, .34); bar(.10, .20, -.5, .30)

def wheel(node, s, tyre=True):
    o = lambda h: s*h
    c = (0, 0, 0)
    if tyre:
        lathe(TYRE, [(o(-.088), .20), (o(-.094), .235), (o(-.090), .275), (o(-.078), .294), (o(-.06), .2985), (o(.06), .2985), (o(.078), .294), (o(.090), .275), (o(.094), .235), (o(.088), .196), (o(.07), .190)], c, node=node, segments=64)
        for h in (-.036, -.012, .012, .036):
            lathe(WELL, [(h-.0025, .2989), (h+.0025, .2989)], c, node=node, segments=64)
    lathe(ALLOY, [(o(.072), .188), (o(.086), .195), (o(.088), .190), (o(.080), .182), (o(.066), .176), (o(-.05), .170), (o(-.085), .186)], c, node=node, segments=64)
    lathe(WELL, [(o(.018), .174), (o(.018), 0)], c, node=node, segments=32)
    lathe(CHROME, [(o(.02), .128), (o(.024), .126), (o(.024), .07)], c, node=node, segments=40)   # brake disc
    circle = lambda r, n=80: [(r*math.cos(2*math.pi*k/n), r*math.sin(2*math.pi*k/n)) for k in range(n)]
    holes = []
    for k in range(6):
        a = 2*math.pi*(k+.5)/6
        outline = [(.085, -.022), (.158, -.049), (.166, 0), (.158, .049), (.085, .022)]
        turned = [(x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a)) for x, y in outline]
        holes.append(rounded(turned, [.013, .018, .06, .018, .013], 5))
    dish = lambda y, z: .060+.012*(1-min(1, math.hypot(y, z)/.17)**2)
    plate(ALLOY, circle(.177), [inset(h, -.006) for h in holes], lambda y, z: (o(dish(y, z)), y, z), node)
    for h in holes:
        out = inset(h, -.006)
        band(ALLOY, out, h, lambda y, z: (o(dish(y, z)), y, z), lambda y, z: (o(dish(y, z)-.006), y, z), node)
        band(ALLOY, h, h, lambda y, z: (o(dish(y, z)-.006), y, z), lambda y, z: (o(.045), y, z), node)
        band(WELL, h, h, lambda y, z: (o(.045), y, z), lambda y, z: (o(.019), y, z), node)
    lathe(BLACK, [(o(.070), .036), (o(.0775), .0345), (o(.080), .031), (o(.080), 0)], c, node=node, segments=32)
    for k in range(4):
        a = math.pi/2*k+math.pi/4
        at = (0, .054*math.cos(a), .054*math.sin(a))
        lathe(BLACK, [(o(.0722), .0125), (o(.0726), 0)], at, node=node, segments=20)
        lathe(CHROME, [(o(.066), .0082), (o(.0795), .0082), (o(.082), .0062), (o(.082), 0)], at, node=node, segments=6)
    def put(x, z, q): return (o(.0805+q*.3), s*x, z)
    k = .034
    for x0, x1, z0, z1 in ((-.5, .5, .36, .5), (-.5, -.14, .18, .30), (.14, .42, .18, .30), (-.20, -.10, -.5, .30), (-.05, .05, -.5, .34), (.10, .20, -.5, .30)):
        mesh(CHROME, [put((x+z*.16)*k, z*k, .002) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))], [(0, 1, 2, 3)], None, node)
