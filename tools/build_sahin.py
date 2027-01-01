"""Builds assets/garage/tofas_sahin_1991.glb, our own model of a 1991 Tofaş Şahin.

blender -b --factory-startup -P tools/build_sahin.py -- OUT.glb HEADLAMP.png FOGLAMP.png

Drawn from the user's four-view pictures: 4.315 m long, 1.70 m wide, 1.42 m high, 2.475 m wheelbase.
"""
import bpy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sahin_kit import *
import sahin_surface

OUT, HEAD, FOG, *ONLY = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
material('paint', (.90, .905, .90), .26, .05, coat=1)
material('bumper', (.085, .087, .09), .55)
material('rubber', (.035, .035, .037), .6)
material('gap', (.03, .03, .032), .95)
material('glass', (.55, .6, .6), .05, 0, .2)
material('chrome', (.86, .87, .88), .14, 1)
material('alloy', (.74, .75, .76), .32, .85)
material('tyre', (.06, .06, .063), .88)
material('well', (.02, .02, .021), 1)
material('headlamp', (1, 1, 1), .1, image=HEAD)
material('foglamp', (1, 1, 1), .12, image=FOG)
material('mirrorLeft', (.8, .82, .84), .05, 1)
material('mirrorRight', (.8, .82, .84), .05, 1)

import sahin_body
sahin_body.shells()
origins = {}
if 'body' not in ONLY:
    import sahin_trim
    origins = sahin_trim.build()
    import sahin_fit
    origins.update(sahin_fit.cabin())
empties = finish(origins)
sahin_surface.flush(empties)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_image_format='WEBP', export_image_quality=85, export_animations=False)
