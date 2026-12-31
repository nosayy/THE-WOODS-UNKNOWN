"""Blender 4.3 offline: blender -b --python tools/build-viewmodel-torch.py -- SOURCE ROOT.
SOURCE is original verified 1k Poly Haven small_plastic_torch glTF directory.
"""
import bpy,sys,struct,base64,json
from mathutils import Vector
from pathlib import Path
src,root=map(Path,sys.argv[sys.argv.index('--')+1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src/'small_plastic_torch.gltf'))
obj=next(o for o in bpy.context.scene.objects if o.type=='MESH')
bpy.context.view_layer.objects.active=obj
mod=obj.modifiers.new('Mobile silhouette','DECIMATE');mod.ratio=.08
bpy.ops.object.modifier_apply(modifier=mod.name)
mesh=obj.data;mesh.calc_loop_triangles()
# Keep preserved UV island layout, original body and lens surfaces. Source +Y
# Blender forward becomes -Z game forward; glTF +Z is the lens end.
uv=mesh.uv_layers.active.data
packed=[]
for tri in mesh.loop_triangles:
 for li in tri.loops:
  loop=mesh.loops[li];p=obj.matrix_world@mesh.vertices[loop.vertex_index].co;n=obj.matrix_world.to_3x3()@mesh.corner_normals[li].vector
  # Blender coords x,-z,y equivalent to glTF. Flip around game Y.
  x,y,z=-p.x*1.25,p.z*1.25+.036,p.y*1.18-.043
  nx,ny,nz=-n.x/1.25,n.z/1.25,n.y/1.18
  norm=Vector((nx,ny,nz)).normalized()
  u,v=uv[li].uv
  packed.extend((x,y,z,*norm,.004+u*.492,.004+v*.492))
raw=struct.pack('<%sf'%len(packed),*packed)
target=root/'src/player/scanned-torch-data.js'
target.write_text('// Derived CC0 asset: see assets/models/viewmodel/TORCH-SOURCE.json.\nexport const torchVertexData="'+base64.b64encode(raw).decode()+'";\n')
info=json.loads((src/'source.json').read_text());info.update({'page':'https://polyhaven.com/a/small_plastic_torch','license':'CC0-1.0','triangles':len(mesh.loop_triangles),'derived':'decimated UV-preserving vertex stream and PBR atlas'})
(root/'assets/models/viewmodel/TORCH-SOURCE.json').write_text(json.dumps(info,indent=2))
print('TORCH TRIANGLES',len(mesh.loop_triangles),'BBOX',tuple(round(min(packed[i::8]),4) for i in range(3)),tuple(round(max(packed[i::8]),4) for i in range(3)),flush=True)
