"""Offline: python tools/build-forest-source.py <verified-source-dir> after Blender simplification."""
from pathlib import Path
import numpy as np,glob,struct,math,json,hashlib,sys
from scipy.ndimage import label,binary_dilation
from PIL import Image,ImageDraw,ImageEnhance,ImageChops,ImageOps
src=Path(sys.argv[1]).resolve(); repo=Path(__file__).resolve().parents[1]; out=repo/'assets/models/forest-source'
out.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(42)
# Actual Poly Haven atlas regions. Pixel rectangles derive from source alpha
# previews; each crop contains an authored twig, never a repeated leaf stamp.
species=[('fir_tree_01','twig',[(300,400,680,820),(640,450,1005,865)]),
         ('pine_tree_01','twig',[(0,20,225,465),(647,340,1008,575)]),
         ('tree_small_02','leaves',[(530,25,885,684),(530,25,885,684)])]
polygons=[
 [[(153,265),(183,234),(208,242),(216,207),(245,203),(260,224),(260,263),(286,248),(330,263),(331,297),(270,342),(255,390),(247,400),(231,373),(213,336),(173,312),(153,292)],
  [(318,337),(350,302),(353,230),(399,227),(412,254),(424,290),(487,302),(495,342),(439,384),(408,425),(393,425),(382,381),(335,361)]],
 [[(12,30),(38,18),(75,18),(110,50),(97,100),(102,140),(82,167),(78,219),(66,230),(54,218),(51,165),(16,123),(8,86)],
  [(324,216),(340,200),(371,182),(412,170),(455,177),(492,190),(495,218),(487,251),(458,270),(419,283),(382,268),(349,260),(326,246)]],
 [[(270,70),(293,17),(360,15),(418,39),(437,87),(428,125),(442,165),(433,199),(438,239),(416,281),(404,309),(376,336),(335,343),(314,315),(272,309),(267,261),(269,215),(266,159),(270,125)]]*2]
atlas=Image.new('RGBA',(2048,1024),(0,0,0,0));crops=[]
for v,(a,k,rects) in enumerate(species):
 rgb=Image.open(src/f'{a}-{k}_diff.jpg').convert('RGB'); alpha=Image.open(src/f'{a}-{k}_alpha.jpg').convert('L')
 rgb=ImageEnhance.Color(rgb).enhance(.85); rgb=ImageEnhance.Brightness(rgb).enhance(.84)
 rgb.putalpha(alpha.point(lambda x:0 if x<12 else x))
 row=[]
 for z,rect in enumerate(rects):
  island=Image.new('L',rgb.size,0);ImageDraw.Draw(island).polygon([(x*2,y*2) for x,y in polygons[v][z]],fill=255)
  isolated=rgb.copy();isolated.putalpha(ImageChops.multiply(rgb.getchannel('A'),island));im=isolated.crop(rect)
  # Remove unrelated UV islands in the authored texture atlas, retaining the
  # connected twig/stem and its needle tips, then expand guard by two pixels.
  a=np.asarray(im.getchannel('A'));labels,n=label(binary_dilation(a>42,iterations=2))
  counts=np.bincount(labels.ravel());counts[0]=0
  keep=labels==int(np.argmax(counts));keep=binary_dilation(keep,iterations=1)
  im.putalpha(Image.fromarray(np.where(keep,a,0).astype('uint8')))
  if v==2 and z==1:im=ImageOps.mirror(im)
  if v==1 and z==1:im=im.rotate(90,expand=True)
  # Tight cutouts retain transparent gaps and 4px atlas guard.
  im.thumbnail((244,500),Image.Resampling.LANCZOS)
  tile=Image.new('RGBA',(256,512));tile.paste(im,((256-im.width)//2,(512-im.height)//2))
  atlas.paste(tile,(v*512+z*256,0));row.append(tile)
 crops.append(row)
bark=Image.open(repo/'assets/textures/cc0-tree-bark.jpg').convert('RGBA');atlas.paste(bark,(1536,0))
# Build clusters from the source mesh positions exactly, not arbitrary whorls.
def cloud(v):
 if v==0:return np.fromfile(src/'fir_tree_01-2-2-POSITION.bin','<f4').reshape(-1,3)
 return np.concatenate([np.fromfile(f,'<f4').reshape(-1,3) for f in sorted(glob.glob(str(src/('pine-sample-*.bin' if v==1 else 'leaf-sample-*.bin'))))])
def normalize(p,data):
 p=p.copy();h,f,y=data['extent'];p[:,[0,2]]=(p[:,[0,2]]-data['center'])*f;p[:,1]-=y;p/=h
 return p
def clusters(p,step):
 ids=np.floor(p/step).astype(np.int32); keys,inv,counts=np.unique(ids,axis=0,return_inverse=True,return_counts=True)
 order=np.argsort(inv);starts=np.cumsum([0]+counts.tolist());result=[]
 for i,ct in enumerate(counts):
  if ct<8:continue
  pts=p[order[starts[i]:starts[i+1]]]
  center=np.mean(pts,axis=0)
  cov=np.cov(pts.T);eig,axes=np.linalg.eigh(cov)
  axis=axes[:,-1]; radial=np.array([center[0],.07,center[2]])
  radial/=max(1e-8,np.linalg.norm(radial));axis*=1 if np.dot(axis,radial)>0 else -1
  axis=axis*.66+radial*.34;axis/=np.linalg.norm(axis)
  result.append((center,axis,eig,int(ct)))
 return result
def unit(a):return a/max(1e-8,np.linalg.norm(a))
def tri_normal(a,b,c):return unit(np.cross(b-a,c-a))
def uvatlas(x,y):return [x/2048,1-y/1024]
def wood_geo(wood):
 pos=wood['positions'].copy();tri=wood['indices']
 # Remove baked ground scan skirts from the source trunk base. On slopes
 # the root tips sink under terrain rather than floating as a flat carpet.
 q=pos[tri];normal=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);area2=np.linalg.norm(normal,axis=1)
 edge=np.max(np.stack([np.linalg.norm(q[:,a]-q[:,b],axis=1) for a,b in [(0,1),(1,2),(2,0)]]),axis=0)
 center=q.mean(1);radius=np.linalg.norm(center[:,[0,2]],axis=1)
 groundSkirt=(center[:,1]<.04)&(radius>.022)&(abs(normal[:,1])/np.maximum(area2,1e-8)>.55)
 # Rare source-quadric broad wedges on detached twigs are not woody limbs.
 wedge=(radius>.055)&(center[:,1]>.12)&(area2/np.maximum(edge,1e-8)>.023)
 tri=tri[~(groundSkirt|wedge)]
 pos[:,1]-=.028*np.clip(1-pos[:,1]/.06,0,1)
 f=np.cross(pos[tri[:,1]]-pos[tri[:,0]],pos[tri[:,2]]-pos[tri[:,0]])
 norm=np.zeros_like(pos)
 for k in range(3):np.add.at(norm,tri[:,k],f)
 norm/=np.maximum(np.linalg.norm(norm,axis=1)[:,None],1e-10)
 pp=[];nn=[];uv=[]
 for t in tri:
  q=pos[t];n=norm[t]
  us=(np.arctan2(q[:,2],q[:,0])/(2*np.pi)+1)%1
  if us.max()-us.min()>.5:
   us=np.where(us<.5,us+1,us);us=np.clip(us,0,1)
  vs=np.clip(q[:,1],0,1)
  pp.extend(q);nn.extend(n);uv.extend([uvatlas(1542+u*500,506-y*500) for u,y in zip(us,vs)])
 return pp,nn,uv
def add_card(pp,nn,uv,center,axis,side,L,W,v,sub,bend,curved=True):
 normal=unit(np.cross(side,axis))
 lower=center-axis*(L*.46);upper=center+axis*(L*.54)
 # folded, tapering mesh. These small 3D twig planes attach to actual
 # source clumps, rather than horizontal billboard layers radiating from trunk.
 if curved:
  rows=[(lower,W*.52),(center+normal*bend,W*.5),(upper,W*.34)]
 else:rows=[(lower,W*.49),(upper,W*.49)]
 pts=[]
 for q,w in rows:pts.extend([q-side*w,q+side*w])
 vs=[506,256,6] if curved else [506,6]
 tx=v*512+sub*256
 tex=[uvatlas(tx+x,y) for y in vs for x in [6,250]]
 for r in range(len(rows)-1):
  a,b,c,d=2*r,2*r+1,2*r+3,2*r+2
  for t in [(a,b,c),(a,c,d)]:
   n=tri_normal(*[pts[i] for i in t])
   pp.extend([pts[i] for i in t]);nn.extend([n]*3);uv.extend([tex[i] for i in t])
def model(v,lod,p,wood):
 pp,nn,uv=wood_geo(wood)
 step=.062 if lod==0 else .090
 for i,(center,axis,eig,ct) in enumerate(clusters(p,step)):
  # Sparse source sampling still represents the actual branch shape. Each
  # cluster has independently tilted twig silhouettes and volume, not one
  # horizontal surface. Card extents capped at source voxel scale.
  a=unit(axis+np.array([.04,.21 if v==2 else .06,-.02]))
  base=unit(np.cross(a,[0,1,0] if abs(a[1])<.9 else [1,0,0]));other=unit(np.cross(a,base))
  n=3 if lod==0 else 2
  for k in range(n):
   angle=i*.618+k*math.pi/n;side=unit(base*math.cos(angle)+other*math.sin(angle))
   b=unit(a+other*(.17*math.sin(k*2.7+i)) + np.array([0,.17*math.cos(i+k),0]))
   side=unit(side-b*np.dot(side,b))
   L=step*(1.4+.22*math.sin(i*3.1+k));W=step*(1.14+.24*math.cos(i*2.1+k*1.6))
   if v==1:W*=.86;L*=1.24
   add_card(pp,nn,uv,center+side*step*.10*(k-1),b,side,L,W,v,(i+k)%2,step*.19,lod==0)
 # Enforce conservative existing forest culling envelope.
 arr=np.asarray(pp,'f4'); assert np.max(np.linalg.norm(arr[:,[0,2]],axis=1))<.39
 return arr,np.asarray(nn,'f4'),np.asarray(uv,'f4')
def far_atlas(v,p,wood):
 im=Image.new('RGBA',(512,512));d=ImageDraw.Draw(im)
 # Source wood projection, actual branch & trunk silhouette.
 pos=wood['positions'];tri=wood['indices']
 def xy(q):return (256+q[0]/.72*496,502-q[1]/1.07*496)
 for t in sorted(tri,key=lambda t:pos[t,2].mean()):
  d.polygon([xy(q) for q in pos[t]],fill=(66,60,48,255))
 cc=clusters(p,.07)
 for i,(center,axis,eig,ct) in enumerate(sorted(cc,key=lambda t:t[0][2])):
  # Render each individual source twig alpha stamp onto the actual projected
  # volume, preserving the crown silhouette and holes between branch groups.
  crop=crops[v][i%2]
  angle=-math.degrees(math.atan2(axis[0],max(.02,axis[1]))) 
  w=43 if v==1 else 51;h=65 if v==1 else 52
  tile=crop.resize((w,h),Image.Resampling.LANCZOS).rotate(angle,Image.Resampling.BICUBIC,expand=True)
  x,y=xy(center);im.alpha_composite(tile,(round(x-tile.width/2),round(y-tile.height/2)))
 atlas.paste(im,(v*512,512))
 pp=[];nn=[];uv=[]
 tex=[uvatlas(v*512+6,1018),uvatlas(v*512+506,1018),uvatlas(v*512+506,518),uvatlas(v*512+6,518)]
 for axis in [0,1]:
  q=np.array([[-.36,-.012,0],[.36,-.012,0],[.36,1.058,0],[-.36,1.058,0]],'f4')
  if axis:q=q[:,[2,1,0]]
  for t in [(0,1,2),(0,2,3)]:pp.extend(q[list(t)]);nn.extend([tri_normal(*q[list(t)])]*3);uv.extend([tex[k] for k in t])
 return np.asarray(pp,'f4'),np.asarray(nn,'f4'),np.asarray(uv,'f4')
records=[]
for v in range(3):
 wood=np.load(src/f'wood-{v}-0.npz');p=normalize(cloud(v),wood)
 for l in range(2):
  w=np.load(src/f'wood-{v}-{l}.npz');fields=model(v,l,p,w);records.append((v,l,*fields))
 fields=far_atlas(v,p,np.load(src/f'wood-{v}-1.npz'));records.append((v,2,*fields))
for l in range(2):
 wood=np.load(src/f'wood-0-{l}.npz');pos=wood['positions'];tri=wood['indices']
 # Source bare trunk/limbs below the old dead height (.62), omit crown.
 # Keep silhouette jagged rather than a perfect cylinder/box.
 keep=(pos[tri,1].max(axis=1)<.67)&(np.linalg.norm(pos[tri][:,:,[0,2]],axis=2).max(axis=1)<.19)
 fields=wood_geo({'positions':pos,'indices':tri[keep]})
 records.append((3,l,*[np.asarray(f,'f4') for f in fields]))
atlas.save(out/'foliage-atlas.webp',quality=93,method=6,alpha_quality=100)
with open(out/'forest-meshes.bin','wb') as f:
 f.write(struct.pack('<II',0x31545346,len(records)))
 for v,l,pos,n,uv in records:
  assert pos.size//3==len(uv)==len(n)
  f.write(struct.pack('<III',v,l,len(pos)))
  n=np.nan_to_num(n);f.write(pos.astype('<f4').tobytes());f.write(n.astype('<f4').tobytes());f.write(uv.astype('<f4').tobytes())
  print(v,l,len(pos)//3,'triangles')
print('asset bytes',[(p.name,p.stat().st_size) for p in out.iterdir()])
