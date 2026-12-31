"""Original 4×2 close-view PBR atlas for Smrčina glove, sleeve and SR-04 torch.
No stock assets; deterministic physical textile/metal/knurl patterns and stitches.
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
out=Path('assets/textures/viewmodel');out.mkdir(parents=True,exist_ok=True)
W=H=240;P=8;Y,X=np.mgrid[0:H,0:W]
names=['sleeve','cuff','glove','pad','body','bezel','rubber','glass']
colors=[(66,75,60),(34,39,35),(47,50,48),(36,40,39),(50,58,60),(132,139,139),(29,34,32),(60,86,92)]
rough=[.86,.94,.78,.72,.36,.25,.83,.15]
metal=[0,0,0,0,.50,.78,0,.18]
atlases=[Image.new('RGB',(1024,512)) for _ in range(3)]
for i,name in enumerate(names):
 rng=np.random.default_rng(8140+i*1297)
 def noise(n):
  a=(rng.random((n,n))*255).astype('uint8')
  return np.asarray(Image.fromarray(a).resize((W,H),Image.Resampling.BICUBIC),float)/255-.5
 coarse=noise(9);grain=noise(68);fine=rng.normal(0,.1,(H,W))
 base=np.array(colors[i])[None,None,:]*(1+.25*coarse+.09*grain+.06*fine)[...,None]
 height=.12*coarse+.06*grain+.025*fine
 if name=='sleeve':
  weave=np.sin((X+Y)*1.32)*np.cos((X-Y)*1.01)+.4*np.sin(X*2.00)
  height+=weave*.055;base+=weave[...,None]*8
  # Broad fabric folds and real parallel double top-stitch lines, in UVs.
  folds=np.sin(Y*.060+coarse*3)*np.cos(X*.022)
  base+=folds[...,None]*12;height+=folds*.055
  for x in [35,42,155,162]:
   seam=np.exp(-((X-x)/1.2)**2)*(0.35+0.65*(np.cos(Y*.85)>.2))
   base+=seam[...,None]*28;height+=seam*.08
 elif name=='cuff':
  rib=(.5+.5*np.cos(X*.73))**3
  height+=rib*.13;base+=rib[...,None]*15
  edge=np.exp(-np.minimum(Y,H-1-Y)/7);base-=edge[...,None]*9
 elif name=='glove':
  pebble=np.sin((X+grain*5)*.8)*np.cos((Y+coarse*7)*.77)
  height+=.075*pebble;base+=pebble[...,None]*8
  # Curving seam guides and purposeful worn finish at contact points.
  for x in [18,217]:
   line=x+4*np.sin(Y*.029)
   seam=np.exp(-((X-line)/1.6)**2)
   stitch=seam*(np.cos(Y*.74)>.0)
   base-=seam[...,None]*13;base+=stitch[...,None]*28;height+=.055*stitch
 elif name=='pad':
  grooves=(np.cos(Y*.38)*.5+.5)**6
  height-=grooves*.08;base-=grooves[...,None]*13
  edge=np.exp(-np.minimum.reduce([X,W-1-X,Y,H-1-Y])/5)
  base+=edge[...,None]*20
  height+=.02*np.sin(X*1.6)*np.cos(Y*1.2)
 elif name=='body':
  brush=np.sin(Y*1.4)*.5+np.sin(Y*.49)*.3
  base+=brush[...,None]*8;height+=brush*.025
  band=(np.cos(Y*.16)*.5+.5)**18
  base+=band[...,None]*11;height+=band*.07
 elif name=='bezel':
  band=(np.cos(Y*.29)*.5+.5)**7
  height+=band*.09;base+=band[...,None]*25+np.sin(Y*1.1)[...,None]*5
 elif name=='rubber':
  # Enlarged diamond knurl; pattern survives mobile-size mip levels.
  cross1=np.abs(np.sin((X+Y)*.24));cross2=np.abs(np.sin((X-Y)*.24))
  diamond=(cross1*cross2)**1.4
  height+=diamond*.16;base+=diamond[...,None]*29
 elif name=='glass':
  r=np.sqrt((X-W/2)**2+(Y-H/2)**2)
  radial=np.cos(r*.28)*.11+.08*np.cos(np.arctan2(Y-H/2,X-W/2)*12)
  height+=.02*radial;base+=radial[...,None]*45
 if name in ['body','bezel']:
  marks=(rng.random((H,W))>.998)&(abs(coarse)>.11)
  scratch=np.asarray(Image.fromarray((marks*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)),float)/255
  base+=scratch[...,None]*29;height-=scratch*.06
 al=Image.fromarray(np.uint8(np.clip(base,0,255)),'RGB')
 if name=='body':
  d=ImageDraw.Draw(al);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',16)
  # Micro identification is not a glowing UI label. It stays on the housing.
  for x in [60,180]:
   d.text((x,172),'SR-04',font=font,fill=(142,151,143),anchor='mm')
   d.line((x-21,184,x+21,184),fill=(121,130,124),width=1)
 gy,gx=np.gradient(height);n=np.stack([-gx*2.8,-gy*2.8,np.ones_like(gx)],axis=-1);n/=np.linalg.norm(n,axis=-1)[...,None]
 normal=Image.fromarray(np.uint8(np.clip((n*.5+.5)*255,0,255)),'RGB')
 ao=np.clip(.92+.20*coarse-.08*np.maximum(0,-height),.65,1)
 rr=np.clip(rough[i]+.13*coarse+.11*grain,0,1);mm=np.clip(metal[i]+.05*coarse,0,1)
 orm=Image.fromarray(np.uint8(np.stack([ao,rr,mm],axis=-1)*255),'RGB')
 for atlas,img in zip(atlases,[al,normal,orm]):
  atlas.paste(Image.fromarray(np.pad(np.asarray(img),((P,P),(P,P),(0,0)),mode='edge')),((i%4)*256,(i//4)*256))
for image,name in zip(atlases,['albedo','normal','orm']):image.save(out/(name+'.png'),optimize=True)
