"""Smooth sheet metal for build_sahin.py.

A panel is an outline in the (u, v) plane of a surface function P(u, v) -> point. It is filled with
triangles, but its normals come from the function itself, so reflections run over it without facets.
"""
import bpy, math
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from sahin_kit import materials, rounded, inset

sheets = {}          # (node, material) -> vertices, normals, faces, texture coordinates

def curve(table):
    """Monotone cubic through (x, y) points, constant beyond the ends."""
    table = sorted(table)
    xs, ys = [p[0] for p in table], [p[1] for p in table]
    n = len(xs)
    h = [xs[i+1]-xs[i] for i in range(n-1)]
    d = [(ys[i+1]-ys[i])/h[i] for i in range(n-1)]
    m = [d[0]]+[0 if d[i-1]*d[i] <= 0 else 3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]) for i in range(1, n-1)]+[d[-1]]
    def f(x):
        if x <= xs[0]: return ys[0]
        if x >= xs[-1]: return ys[-1]
        i = 0
        while x > xs[i+1]: i += 1
        t, k = (x-xs[i])/h[i], h[i]
        a, b = t*t*(3-2*t), t*(1-t)
        return ys[i]*(1-a)+ys[i+1]*a+k*b*((1-t)*m[i]-t*m[i+1])
    return f

mix = lambda a, b, t: a+(b-a)*t
def smooth(x, a, b):
    t = min(1, max(0, (x-a)/(b-a)))
    return t*t*(3-2*t)

def normal(P, u, v, h=4e-4):
    a, b = P(u+h, v)-P(u-h, v), P(u, v+h)-P(u, v-h)
    return a.cross(b).normalized()

def add(mat, verts, normals, faces, node='Body', mirror=False, uv=None):
    """Store a mesh whose winding follows its normals; mirror adds the twin on the other side."""
    V, N, F, T = sheets.setdefault((node, mat), ([], [], [], []))
    def put(vs, ns):
        base = len(V)
        V.extend(vs); N.extend(ns); T.extend(uv or [(0., 0.)]*len(vs))
        for f in faces:
            a, b, c = (vs[i] for i in f[:3])
            g = (b-a).cross(c-a)
            if g.length_squared < 1e-18 and len(f) > 3: g = (c-a).cross(vs[f[3]]-a)
            ok = g.dot(ns[f[0]]+ns[f[1]]+ns[f[2]]) >= 0
            F.append([base+i for i in (f if ok else f[::-1])])
    put(verts, normals)
    if mirror:
        flip = lambda l: [Vector((-p.x, p.y, p.z)) for p in l]
        put(flip(verts), flip(normals))

def dense(points, step, closed=True):
    pts, out = [Vector(p) for p in points], []
    for i, p in enumerate(pts if closed else pts[:-1]):
        q = pts[(i+1) % len(pts)]
        n = max(1, math.ceil((q-p).length/step))
        out += [p.lerp(q, k/n) for k in range(n)]
    return out if closed else out+[pts[-1]]

def _inside(pts, loop):
    a = np.array([p[:] for p in loop]); b = np.roll(a, -1, 0)
    x, y = pts[:, 0:1], pts[:, 1:2]
    with np.errstate(divide='ignore', invalid='ignore'):
        cut = ((a[:, 1] > y) != (b[:, 1] > y)) & (x < (b[:, 0]-a[:, 0])*(y-a[:, 1])/(b[:, 1]-a[:, 1])+a[:, 0])
    return cut.sum(1) % 2 == 1

def _far(pts, loop, d):
    a = np.array([p[:] for p in loop]); e = np.roll(a, -1, 0)-a
    w = pts[:, None]-a[None]
    t = np.clip((w*e).sum(2)/np.maximum((e*e).sum(1), 1e-12), 0, 1)
    return (((w-t[..., None]*e)**2).sum(2).min(1)) > d*d

def panel(mat, P, outline, holes=(), step=.035, out=1, lines_u=(), lines_v=(), node='Body', mirror=False, hem=True, lift=0., uv=None, extra=()):
    """Fill an outline. `out` flips the normals; lines_u/lines_v add rows of points along creases."""
    loops = [dense(l, step*.7) for l in (outline, *holes)]
    flat = np.array([p[:] for l in loops for p in l])
    lo, hi = flat.min(0), flat.max(0)
    us = sorted({*np.arange(lo[0]+step/2, hi[0], step), *lines_u}); vs = sorted({*np.arange(lo[1]+step/2, hi[1], step), *lines_v})
    g = np.array([(a, b) for a in us for b in vs], float).reshape(-1, 2)
    if len(extra):              # rows along a feature replace the plain points around it
        e = np.array(extra, float)
        near = np.array([((e-p)**2).sum(1).min() for p in g]) < (step*.3)**2 if len(g) else []
        g = np.concatenate((g[~near], e)) if len(g) else e
    keep = _inside(g, loops[0]) & _far(g, loops[0], min(step*.16, .0025))
    for h in loops[1:]: keep &= ~_inside(g, h) & _far(g, h, step*.16)
    edges, base = [], 0
    for l in loops:
        edges += [(base+i, base+(i+1) % len(l)) for i in range(len(l))]; base += len(l)
    pts = [Vector(p) for p in flat]+[Vector(p) for p in g[keep]]
    co, _, tri, *_ = delaunay_2d_cdt(pts, edges, [], 0, 1e-7)
    c = np.array([((co[a]+co[b]+co[d])/3)[:] for a, b, d in tri])
    good = _inside(c, loops[0])
    for h in loops[1:]: good &= ~_inside(c, h)
    ns = [normal(P, p.x, p.y)*out for p in co]
    add(mat, [P(p.x, p.y)+n*lift for p, n in zip(co, ns)], ns, [t for t, k in zip(tri, good) if k], node, mirror, [uv(p.x, p.y) for p in co] if uv else None)
    if hem:
        for l in loops: roll(mat, P, l, out=out, node=node, mirror=mirror, lift=lift, hole=l is not loops[0])

def roll(mat, P, line, closed=True, out=1, r=.0022, depth=.011, node='Body', mirror=False, lift=0., hole=False, side=None):
    """Rolled edge of a panel: a small round and a flange that goes inwards."""
    pts = [Vector(p) for p in line]
    n = len(pts)
    area = sum(pts[i-1].x*pts[i].y-pts[i].x*pts[i-1].y for i in range(n))
    s = side if side is not None else (1 if area > 0 else -1)*(-1 if hole else 1)
    rows = []
    for i, p in enumerate(pts):
        a, b = (pts[i-1], pts[(i+1) % n]) if closed else (pts[max(i-1, 0)], pts[min(i+1, n-1)])
        m = normal(P, p.x, p.y)*out
        t = P(b.x, b.y)-P(a.x, a.y)
        q = Vector((b.y-a.y, a.x-b.x))*s                       # away from the panel, in the plane
        q = P(p.x+q.x*.01/max(q.length, 1e-9), p.y+q.y*.01/max(q.length, 1e-9))-P(p.x, p.y)
        o = m.cross(t).normalized()
        if o.dot(q) < 0: o = -o
        base = P(p.x, p.y)+m*lift
        ring = [(base+o*r*math.sin(k)-m*r*(1-math.cos(k)), m*math.cos(k)+o*math.sin(k)) for k in (0, .55, 1.1, math.pi/2)]
        rows.append(ring+[(base+o*r-m*depth, o)])
    lattice(mat, rows, closed, node, mirror)

def lattice(mat, rows, closed=False, node='Body', mirror=False):
    """Skin over rows of (point, normal)."""
    m = len(rows[0])
    faces = [(i*m+j, i*m+j+1, ((i+1) % len(rows))*m+j+1, ((i+1) % len(rows))*m+j) for i in range(len(rows) if closed else len(rows)-1) for j in range(m-1)]
    add(mat, [p for r in rows for p, _ in r], [q for r in rows for _, q in r], faces, node, mirror)

def strip(mat, A, dA, B, dB, k=.6, nv=8, closed=False, node='Body', mirror=False, towards=None):
    """Round over from one surface to another. A, B: matching points; dA, dB: unit directions in which
    each surface would carry on past its edge. Returns the rows."""
    rows = []
    for a, da, b, db in zip(A, dA, B, dB):
        l = (b-a).length*k
        p, q = a+da*l, b+db*l
        rows.append([(a*(1-t)**3+p*3*t*(1-t)**2+q*3*t*t*(1-t)+b*t**3, (p-a)*3*(1-t)**2+(q-p)*6*t*(1-t)+(b-q)*3*t*t) for t in (i/nv for i in range(nv+1))])
    n, out = len(rows), []
    for i, r in enumerate(rows):
        lo, hi = (rows[i-1], rows[(i+1) % n]) if closed else (rows[max(i-1, 0)], rows[min(i+1, n-1)])
        line = []
        for j, (p, d) in enumerate(r):
            m = (hi[j][0]-lo[j][0]).cross(d)
            if m.length < 1e-10: m = (hi[0][0]-lo[0][0]).cross(d)
            line.append((p, m.normalized()))
        out.append(line)
    mid = out[n//2][nv//2]
    if towards is not None and mid[1].dot(towards) < 0:
        out = [[(p, -q) for p, q in r] for r in out]
    lattice(mat, out, closed, node, mirror)
    return out

def onward(P, u, v, du, dv, h=5e-4):
    """Unit direction on the surface when moving by (du, dv)."""
    return (P(u+du*h, v+dv*h)-P(u-du*h, v-dv*h)).normalized()

def ribbon(mat, P, line, width, lift=.0006, out=1, closed=False, node='Body', mirror=False):
    """Flat band along a line in the (u, v) plane."""
    pts, rows = [Vector(p) for p in line], []
    n = len(pts)
    for i, p in enumerate(pts):
        a, b = (pts[i-1], pts[(i+1) % n]) if closed else (pts[max(i-1, 0)], pts[min(i+1, n-1)])
        q = Vector((a.y-b.y, b.x-a.x)).normalized()*width/2
        row = []
        for s in (-1, 1):
            c = p+q*s
            m = normal(P, c.x, c.y)*out
            row.append((P(c.x, c.y)+m*lift, m))
        rows.append(row)
    lattice(mat, rows, closed, node, mirror)

def bead(mat, P, line, profile, out=1, closed=False, node='Body', mirror=False, caps=True):
    """Moulding along a line: profile of (across, up) pairs, across to the left of the line."""
    pts, rows = [Vector(p) for p in line], []
    n = len(pts)
    for i, p in enumerate(pts):
        a, b = (pts[i-1], pts[(i+1) % n]) if closed else (pts[max(i-1, 0)], pts[min(i+1, n-1)])
        m = normal(P, p.x, p.y)*out
        q = Vector((a.y-b.y, b.x-a.x)).normalized()
        if closed:                                             # keep the width around corners
            e0, e1 = (p-a).normalized(), (b-p).normalized()
            q = q/max(.5, math.sqrt(max(0., (1+e0.dot(e1))/2)))
        rows.append([(P(p.x+q.x*o, p.y+q.y*o)+m*up) for o, up in profile])
    out_rows = []
    for i, r in enumerate(rows):
        lo, hi = (rows[i-1], rows[(i+1) % n]) if closed else (rows[max(i-1, 0)], rows[min(i+1, n-1)])
        m = normal(P, pts[i].x, pts[i].y)*out
        line_ = []
        for j, p in enumerate(r):
            d = r[min(j+1, len(r)-1)]-r[max(j-1, 0)]
            g = (hi[j]-lo[j]).cross(d).normalized()
            line_.append((p, g))
        k = len(r)//2
        if line_[k][1].dot(m) < 0: line_ = [(p, -g) for p, g in line_]
        out_rows.append(line_)
    lattice(mat, out_rows, closed, node, mirror)
    if caps and not closed:
        for r, e in ((rows[0], rows[0][0]-rows[1][0]), (rows[-1], rows[-1][0]-rows[-2][0])):
            add(mat, r, [e.normalized()]*len(r), [list(range(len(r)))], node, mirror)

def flush(empties, skip_uv=True):
    """Turn the collected sheets into objects with their own normals."""
    for (node, mat), (verts, normals, faces, uvs) in sheets.items():
        me = bpy.data.meshes.new(f'{node}_{mat}_sheet')
        me.from_pydata([v[:] for v in verts], [], faces)
        me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
        me.materials.append(materials[mat])
        me.normals_split_custom_set_from_vertices([n[:] for n in normals])
        if any(u != (0., 0.) for u in uvs):
            layer = me.uv_layers.new(name='UV')
            for l in me.loops: layer.data[l.index].uv = uvs[l.vertex_index]
        o = bpy.data.objects.new(me.name, me)
        bpy.context.scene.collection.objects.link(o)
        if node in empties: o.parent = empties[node]
