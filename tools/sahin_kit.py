"""Small modelling kit for build_sahin.py. Metres; +Y is forward, +X the right-hand side, +Z up."""
import bpy, bmesh, math
from mathutils import Vector, Matrix
from mathutils.geometry import tessellate_polygon

parts, materials = {}, {}

def material(name, color, rough=.5, metal=0., alpha=1., coat=0., image=None, relief=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = False
    s = m.node_tree.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value = (*[((c/12.92) if c <= .04045 else ((c+.055)/1.055)**2.4) for c in color], 1)
    s.inputs['Roughness'].default_value = rough
    s.inputs['Metallic'].default_value = metal
    s.inputs['Coat Weight'].default_value = coat
    if alpha < 1:
        s.inputs['Alpha'].default_value = alpha
        m.surface_render_method = 'BLENDED'
    if image:
        t = m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(image)
        m.node_tree.links.new(t.outputs['Color'], s.inputs['Base Color'])
    if relief:                 # normal map
        t, n = m.node_tree.nodes.new('ShaderNodeTexImage'), m.node_tree.nodes.new('ShaderNodeNormalMap')
        t.image = bpy.data.images.load(relief)
        t.image.colorspace_settings.name = 'Non-Color'
        m.node_tree.links.new(t.outputs['Color'], n.inputs['Color'])
        m.node_tree.links.new(n.outputs['Normal'], s.inputs['Normal'])
    materials[name] = m
    return name

def mesh(mat, verts, faces, uvs=None, node='Body'):
    v, f, u = parts.setdefault((node, mat), ([], [], []))
    base = len(v)
    v.extend(Vector(p) for p in verts)
    for face in faces:
        f.append([base+i for i in face])
        u.append([uvs[i] for i in face] if uvs else None)

def grid(mat, rows, node='Body', closed=False, uv=False, pick=None):
    """Skin over rows of points. `pick(i,j)` may name another material, or None for a hole."""
    n, m = len(rows), len(rows[0])
    verts = [p for r in rows for p in r]
    uvs = [(j/(m-1), i/(n-1)) for i in range(n) for j in range(m)] if uv else None
    groups = {}
    for i in range(n-1):
        for j in range(m if closed else m-1):
            k = (j+1) % m
            name = pick(i, j) if pick else mat
            if name:
                groups.setdefault(name, []).append((i*m+j, i*m+k, (i+1)*m+k, (i+1)*m+j))
    for name, faces in groups.items():
        mesh(name, verts, faces, uvs, node)

def both(fn):
    for s in (-1, 1):
        fn(s)

def from_bmesh(mat, bm, matrix=None, node='Body'):
    if matrix:
        bm.transform(matrix)
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    mesh(mat, [v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], None, node)
    bm.free()

def place(centre, rot=(0, 0, 0)):
    from mathutils import Euler
    return Matrix.Translation(centre) @ Euler(rot).to_matrix().to_4x4()

def box(mat, centre, size, round_=.006, rot=(0, 0, 0), node='Body', segments=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if round_:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(round_, min(size)*.49), segments=segments, profile=.5, affect='EDGES')
    from_bmesh(mat, bm, place(centre, rot), node)

def lathe(mat, profile, centre, axis='X', segments=40, node='Body', arc=1.):
    """Turn (along, radius) pairs around an axis."""
    rows = []
    for k in range(segments+1):
        a = 2*math.pi*arc*k/segments
        c, s = math.cos(a), math.sin(a)
        rows.append([Vector(centre)+Vector({'X': (h, r*c, r*s), 'Y': (r*c, h, r*s), 'Z': (r*c, r*s, h)}[axis]) for h, r in profile])
    grid(mat, rows, node)

def tube(mat, points, radius, node='Body', sides=10):
    pts, rows = [Vector(p) for p in points], []
    for i, p in enumerate(pts):
        d = (pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]).normalized()
        a = d.orthogonal().normalized() if i == 0 else (a-d*a.dot(d)).normalized()
        b = d.cross(a)
        r = radius[i] if isinstance(radius, (list, tuple)) else radius
        rows.append([p+(a*math.cos(t)+b*math.sin(t))*r for t in (2*math.pi*k/sides for k in range(sides))])
    grid(mat, rows, node, closed=True)
    for end in (0, -1):
        mesh(mat, rows[end], [list(range(sides))], None, node)

def rounded(points, radius, steps=5):
    """Round the corners of a closed 2D outline; radius may be one per corner."""
    out, n = [], len(points)
    for i, p in enumerate(points):
        p = Vector(p)
        a, b = (Vector(points[i-1])-p), (Vector(points[(i+1) % n])-p)
        r = radius[i] if isinstance(radius, (list, tuple)) else radius
        if r <= 0:
            out.append(p)
            continue
        r = min(r, a.length*.49, b.length*.49)
        q0, q2 = p+a.normalized()*r, p+b.normalized()*r
        for k in range(steps+1):
            t = k/steps
            out.append(q0*(1-t)**2+p*2*t*(1-t)+q2*t*t)
    return out

def inset(points, d):
    """Move a closed 2D outline inwards by d (negative: outwards)."""
    n, area = len(points), 0
    pts = [Vector(p) for p in points]
    for i in range(n):
        q = pts[(i+1) % n]
        area += pts[i].x*q.y-q.x*pts[i].y
    sign, out = (1 if area > 0 else -1), []
    for i in range(n):
        e0, e1 = (pts[i]-pts[i-1]), (pts[(i+1) % n]-pts[i])
        if e0.length < 1e-7: e0 = pts[i]-pts[i-2]
        if e1.length < 1e-7: e1 = pts[(i+2) % n]-pts[i]
        e0.normalize(); e1.normalize()
        n0, n1 = Vector((-e0.y, e0.x))*sign, Vector((-e1.y, e1.x))*sign
        m = n0+n1
        out.append(pts[i]+m*(d/max(.35, m.length_squared/2)))
    return out

def plate(mat, outline, holes, lift, node='Body'):
    """Flat 2D outline with holes, put into space by lift(x, y)."""
    loops = [[Vector((p[0], p[1], 0)) for p in l] for l in [outline, *holes]]
    if len(holes) > 2:      # the tessellator gets lost among many holes
        bm, edges = bmesh.new(), []
        for l in loops:
            vs = [bm.verts.new(p) for p in l]
            edges += [bm.edges.new((vs[i-1], vs[i])) for i in range(len(vs))]
        bmesh.ops.triangle_fill(bm, edges=edges, use_beauty=True, use_dissolve=False, normal=(0, 0, 1))
        bm.verts.index_update()
        mesh(mat, [lift(v.co.x, v.co.y) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], None, node)
        bm.free()
        return
    flat = [p for l in loops for p in l]
    mesh(mat, [lift(p.x, p.y) for p in flat], [list(t) for t in tessellate_polygon(loops)], None, node)

def band(mat, a, b, lift, lift2=None, node='Body'):
    """Strip between two closed outlines with the same number of points."""
    lift2 = lift2 or lift
    grid(mat, [[lift(p.x, p.y) for p in a], [lift2(p.x, p.y) for p in b]], node, closed=True)

def sweep(mat, path, profile, node='Body', pick=None, caps=True):
    """Carry (outwards, z) pairs along a plan path [(x, y)]."""
    pts, rows = [Vector(p) for p in path], []
    for i, p in enumerate(pts):
        d = (pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]).normalized()
        out = Vector((-d.y, d.x))
        rows.append([Vector((p.x+out.x*o, p.y+out.y*o, z)) for o, z in profile])
    grid(mat, rows, node, pick=pick)
    if caps and mat:
        for end in (0, -1):
            mesh(mat, rows[end], [list(range(len(profile)))], None, node)
    return rows

def text(mat, body, size, matrix, font=None, depth=.0015, shear=0., node='Body'):
    c = bpy.data.curves.new('text', 'FONT')
    c.body, c.size, c.extrude, c.shear = body, size, depth, shear
    c.align_x, c.align_y, c.resolution_u = 'CENTER', 'CENTER', 3
    if font:
        c.font = bpy.data.fonts.load(font)
    o = bpy.data.objects.new('text', c)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    m = o.to_mesh()
    mesh(mat, [matrix @ v.co for v in m.vertices], [list(p.vertices) for p in m.polygons], None, node)
    bpy.data.objects.remove(o)

def finish(origins, angle=33):
    """One object per node and material, welded, with sharp edges kept."""
    empties = {}
    for (node, mat), (verts, faces, uvs) in parts.items():
        if node != 'Body' and node not in empties:
            e = bpy.data.objects.new(node, None)
            at, lean = origins[node]
            e.location, e.rotation_euler = at, (lean, 0, 0)
            bpy.context.scene.collection.objects.link(e)
            empties[node] = e
        bm = bmesh.new()
        layer = bm.loops.layers.uv.new('UV')
        bv = [bm.verts.new(v) for v in verts]
        for face, uv in zip(faces, uvs):
            ids = list(dict.fromkeys(face))
            if len(ids) < 3:
                continue
            try:
                f = bm.faces.new([bv[i] for i in ids])
            except ValueError:
                continue
            f.smooth = True
            f.normal_update()
            n = f.normal
            k = max(range(3), key=lambda a: abs(n[a]))
            for loop in f.loops:
                p = loop.vert.co
                loop[layer].uv = (p[(k+1) % 3]*4, p[(k+2) % 3]*4)
            if uv:
                for i, loop in zip(ids, f.loops):
                    loop[layer].uv = uv[face.index(i)]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
        me = bpy.data.meshes.new(f'{node}_{mat}')
        bm.to_mesh(me)
        bm.free()
        me.materials.append(materials[mat])
        me.set_sharp_from_angle(angle=math.radians(angle))
        o = bpy.data.objects.new(me.name, me)
        bpy.context.scene.collection.objects.link(o)
        if node in empties:
            o.parent = empties[node]
    return empties
