"""Offline model conversion in Blender 4.3: blender -b --python ... -- SOURCE OUTPUT.
SOURCE contains Poly Haven glTF files, textures and source.json metadata.
Original JPEG maps are resized to 512px for mobile, table maps stay 1024px.
"""
import bpy,sys,math,pathlib,shutil,tempfile,json
from mathutils import Matrix,Vector
source,out=map(pathlib.Path,sys.argv[sys.argv.index('--')+1:]);out.mkdir(parents=True,exist_ok=True)
models={
'wooden_table_02':('field-table-a',250,1024),
'small_wooden_table_01':('field-table-b',1100,512),
'wooden_crate_01':('crate-a',1250,512),
'wooden_crate_02':('crate-b',1250,512),
'folding_wooden_stool':('folding-stool',1250,512),
'Lantern_01':('hurricane-lantern',1800,512),
'metal_toolbox':('open-toolbox',1800,512),
'pot_enamel_01':('enamel-pot',1000,512),
'modified_thermos':('field-thermos',750,512),
}
manifest={}
for name,(target,budget,size) in models.items():
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(source/name/(name+'.gltf')))
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 total=sum(len(o.data.polygons) for o in meshes)
 # Snapshot every world transform before detaching parent nodes (e.g. toolbox lid/latches).
 matrices={o.name:o.matrix_world.copy() for o in meshes}
 for o in meshes:
  m=matrices[o.name];o.parent=None;o.matrix_world=Matrix.Identity(4)
  o.data.transform((Matrix.Rotation(math.pi/2,4,'Z') if name=='wooden_crate_02' else Matrix.Identity(4))@m)
  if len(o.data.polygons)>80 and total>budget:
   bpy.context.view_layer.objects.active=o
   mod=o.modifiers.new('Mobile silhouette','DECIMATE');mod.ratio=min(1,max(70,budget*len(o.data.polygons)/total)/len(o.data.polygons))
   bpy.ops.object.modifier_apply(modifier=mod.name)
 corners=[v.co.copy() for o in meshes for v in o.data.vertices]
 low=Vector(tuple(min(v[i] for v in corners) for i in range(3)));high=Vector(tuple(max(v[i] for v in corners) for i in range(3)))
 shift=Vector(((low.x+high.x)/2,(low.y+high.y)/2,low.z))
 for o in meshes:o.data.transform(Matrix.Translation(-shift))
 for o in list(bpy.context.scene.objects):
  if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
 for img in bpy.data.images:
  if img.size[0]>size:
   img.scale(size,size);img.file_format='JPEG';img.pack()
 bpy.ops.export_scene.gltf(filepath=str(out/(target+'.glb')),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_yup=True)
 tris=sum(len(o.data.polygons) for o in meshes)
 manifest[target]={'asset':name,'page':'https://polyhaven.com/a/'+name,'license':'CC0-1.0','source':json.loads((source/name/'source.json').read_text()),'triangles':tris,'dimensions_m':list(high-low),'bytes':(out/(target+'.glb')).stat().st_size}
 print('DONE',target,tris,flush=True)
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
