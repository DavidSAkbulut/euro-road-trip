"""Blender background renderer for Euro Road Trip. Run with --background --factory-startup --python."""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
base=Path(__file__).resolve().parent
assets=base/'assets'
random.seed(64)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.max_bounces=5
scene.cycles.use_denoising=True
scene.render.resolution_x=1600
scene.render.resolution_y=900
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(base/'alpine-drive.png')
scene.view_settings.view_transform='AgX'
scene.view_settings.exposure=-.25
world=scene.world=bpy.data.worlds.new('Dolomites')
world.use_nodes=True
nodes=world.node_tree.nodes
env=nodes.new('ShaderNodeTexEnvironment')
env.image=bpy.data.images.load(str(assets/'alps4.hdr'))
world.node_tree.links.new(env.outputs[0],nodes.get('Background').inputs[0])
bpy.ops.import_scene.gltf(filepath=str(assets/'911/scene.gltf'))
for obj in list(scene.objects):
 if not obj.parent:
  obj.location.z+=.038
for m in bpy.data.materials:
 if not m.use_nodes:continue
 for n in m.node_tree.nodes:
  if n.type!='BSDF_PRINCIPLED':continue
  if m.name=='paint':
   n.inputs['Base Color'].default_value=(.24,.037,.012,1)
   n.inputs['Metallic'].default_value=.62
   n.inputs['Coat Weight'].default_value=.95
   n.inputs['Coat Roughness'].default_value=.11
  if m.name=='glass':
   n.inputs['Transmission Weight'].default_value=.8
   n.inputs['Roughness'].default_value=.065
def make(name,color,rough=.52,metal=0,maps=False):
 m=bpy.data.materials.new(name);m.use_nodes=True
 tree=m.node_tree
 b=tree.nodes.get('Principled BSDF')
 b.inputs['Base Color'].default_value=(*color,1)
 b.inputs['Roughness'].default_value=rough
 b.inputs['Metallic'].default_value=metal
 if maps:
  for suffix,socket in [('Diffuse','Base Color'),('Rough','Roughness'),('nor_gl','Normal'),('Displacement','Height')]:
   tex=tree.nodes.new('ShaderNodeTexImage')
   tex.image=bpy.data.images.load(str(assets/(name+'_'+suffix+'.jpg')))
   if suffix!='Diffuse':tex.image.colorspace_settings.name='Non-Color'
   out=tex.outputs[0]
   if suffix=='nor_gl':
    norm=tree.nodes.new('ShaderNodeNormalMap')
    tree.links.new(out,norm.inputs['Color']);out=norm.outputs[0]
   if suffix=='Displacement':
    bump=tree.nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value=.016
    tree.links.new(out,bump.inputs['Height'])
    tree.links.new(norm.outputs[0],bump.inputs['Normal'])
    out=bump.outputs[0];socket='Normal'
   tree.links.new(out,b.inputs[socket])
 return m
def box(pos,dim,m,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
 o=bpy.context.object;o.dimensions=dim
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(m)
 if bevel:
  mod=o.modifiers.new('Edges','BEVEL');mod.width=bevel;mod.segments=3
 return o
def plane(x,w,z,m):
 bpy.ops.mesh.primitive_plane_add(size=1,location=(x,20,z))
 o=bpy.context.object;o.scale=(w,260,1);o.data.materials.append(m)
 for vertex in o.data.uv_layers.active.data:
  vertex.uv.x*=w/6;vertex.uv.y*=260/6
road=make('road_damaged_clean',(.1,.1,.1),maps=True)
grass=make('aerial_grass_rock',(.2,.3,.1),maps=True)
plane(1.7,8,0,road)
plane(0,200,-.045,grass)
white=make('Thermoplastic',(.57,.53,.42))
steel=make('Galvanised steel',(.38,.4,.42),.34,.83)
black=make('Graphite',(.009,.009,.009))
for x in [-2,5.4]:box((x,20,.001),(.105,250,.002),white)
for i in range(-10,16):box((1.7,i*10,.001),(.11,3.8,.002),white)
for y in range(-20,101,4):
 box((6,y,.38),(.1,.14,.8),steel,.009)
 for z in [.49,.65]:box((6,y,z),(.11,4,.145),steel,.032)
 if y%12==0:
  box((-2.84,y,.39),(.12,.1,.82),white,.012)
  box((-2.84,y,.62),(.13,.11,.14),black)
bpy.ops.object.camera_add(location=(-4.4,-7.65,1.34))
camera=scene.camera=bpy.context.object
camera.data.lens=51
camera.rotation_euler=(Vector((0,.18,.77))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.dof.use_dof=True
camera.data.dof.focus_distance=8.5
camera.data.dof.aperture_fstop=8
scene.render.filepath=str(base/'alpine-drive.png')
bpy.ops.wm.save_as_mainfile(filepath=str(base/'alpine-drive.blend'),relative_remap=True)
bpy.ops.render.render(write_still=True)
