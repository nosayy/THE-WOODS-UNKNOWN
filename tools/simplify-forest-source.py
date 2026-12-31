"""Offline: blender -b --python tools/simplify-forest-source.py -- <verified-source-dir>."""
import bpy,bmesh,numpy as np,json,os,sys
from pathlib import Path
src=Path(sys.argv[sys.argv.index('--')+1]).resolve()
spec=[('fir_tree_01',2,14.52,1,[(5,900,260),(0,700,160),(3,150,60)]),('pine_tree_01',1,14.88,1,[(4,900,260),(0,700,160),(3,150,60)]),('tree_small_02',0,4.557,.48,[(2,950,260),(0,850,180)])]
for variant,(a,i,h,f,parts) in enumerate(spec):
 j=json.load(open(src/(a+'.gltf')));cache={}
 trunk=parts[0][0];pp=np.fromfile(src/f'{a}-{i}-{trunk}-POSITION.bin','<f4').reshape(-1,3)
 # Actual base location, centered on the old immovable collider.
 low=pp[pp[:,1]<max(0.05,pp[:,1].min()+.15*h)]
 c=np.median(low[:,[0,2]],axis=0)
 # Center based on actual root/trunk base, not overall dominant canopy.
 print('center',a,c,flush=True)
 for lod in range(2):
  verts=[]; tris=[]; raw=[]
  for mat,target0,target1 in parts:
   target=[target0,target1][lod]
   p=np.fromfile(src/f'{a}-{i}-{mat}-POSITION.bin','<f4').reshape(-1,3)
   prim=next(p for p in j['meshes'][i]['primitives'] if p['material']==mat)
   idx=np.fromfile(src/f'{a}-{i}-{mat}-indices.bin',dtype='<u4' if j['accessors'][prim['indices']]['componentType']==5125 else '<u2').reshape(-1,3)
   p[:,[0,2]]=(p[:,[0,2]]-c)*f
   p[:,1]-=min(0,pp[:,1].min());p/=h
   # Root flare remains behind/within the old cylinder near the player's foot;
   # preserve the actual author mesh farther up.
   d=np.linalg.norm(p[:,[0,2]],axis=1);cap=.042+np.maximum(0,p[:,1])*.70
   p[:,[0,2]]*=np.minimum(1,cap/np.maximum(d,1e-8))[:,None]
   mesh=bpy.data.meshes.new(f'{a}-{mat}');mesh.from_pydata(p.tolist(),[],idx.tolist());mesh.update()
   bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00003);# Separate source twig shells cannot collapse below their topology floor;
   # retain the substantial authored limbs and discard sub-pixel twigs.
   if mat!=trunk:
    remaining=set(bm.verts);groups=[]
    while remaining:
     stack=[remaining.pop()];component=[]
     while stack:
      u=stack.pop();component.append(u)
      for e in u.link_edges:
       v=e.other_vert(u)
       if v in remaining:remaining.remove(v);stack.append(v)
     faces={f for v in component for f in v.link_faces}
     area=sum(face.calc_area() for face in faces)
     groups.append((area,component))
    groups.sort(key=lambda t:t[0],reverse=True)
    keep=max(8,target//7)
    if len(groups)>keep:bmesh.ops.delete(bm,geom=[v for _,g in groups[keep:] for v in g],context='VERTS')
   bm.to_mesh(mesh);bm.free()
   obj=bpy.data.objects.new('piece',mesh);bpy.context.collection.objects.link(obj)
   bpy.context.view_layer.objects.active=obj;obj.select_set(True)
   mod=obj.modifiers.new('mobile quadric reduction','DECIMATE');mod.ratio=min(1,target/max(1,len(mesh.polygons)))
   mod.use_collapse_triangulate=True
   bpy.ops.object.modifier_apply(modifier=mod.name);mesh=obj.data;mesh.calc_loop_triangles()
   offset=len(verts);v=[list(v.co) for v in mesh.vertices];t=[[offset+k for k in f.vertices] for f in mesh.loop_triangles]
   verts.extend(v);tris.extend(t)
   bpy.data.objects.remove(obj,do_unlink=True);bpy.data.meshes.remove(mesh)
   print(a,lod,mat,'source',len(idx),'reduced',len(t),flush=True)
  np.savez(src/f'wood-{variant}-{lod}.npz',positions=np.array(verts,'f4'),indices=np.array(tris,'u4'),center=c,extent=np.array([h,f,min(0,pp[:,1].min())]))
