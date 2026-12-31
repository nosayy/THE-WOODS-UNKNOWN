"""Original seeded authored field-kit PBR atlas, no imported photos/models.
Run from repo root; output PNG color (sRGB), normal and ORM (linear).
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
ROOT=Path("assets/textures/field-kit")
ROOT.mkdir(parents=True,exist_ok=True)
W,H=188,240
CW,CH=204,256
names=['nylon','cuff','leather','pad','anodized','steel','rubber','glass','paper','bakelite','enamel','brass','battery-label','medkit-label','card-label','module-label','recorder-label','radio-label','paper-note','rust']
pal=[(74,82,57),(41,47,37),(50,56,48),(61,67,55),(55,62,60),(123,129,117),(34,39,36),(60,84,86),(154,141,111),(54,55,47),(65,102,100),(132,110,62),(68,95,84),(112,65,57),(106,123,115),(69,105,107),(63,67,59),(58,67,57),(151,137,104),(109,72,48)]
rough=[.87,.93,.67,.79,.43,.32,.82,.16,.96,.78,.62,.48,.68,.85,.58,.54,.75,.73,.96,.86]
metal=[0,0,0,0,.75,.92,0,.18,0,0,.2,.86,.12,0,.14,.22,0,0,0,.45]
atlases=[Image.new('RGB',(1024,1024)) for _ in range(3)]
Y,X=np.mgrid[0:H,0:W]
font_path='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'
mono_path='/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
def font(n,mono=False):
 return ImageFont.truetype(mono_path if mono else font_path,n)
def text(d,pos,t,size,fill,mono=False):
 d.text(pos,t,font=font(size,mono),fill=fill,anchor='mm')
def tile(i,name):
 rng=np.random.default_rng(4113+i*881)
 def smooth_noise(size):
  a=(rng.random((size,size))*255).astype('uint8')
  return np.asarray(Image.fromarray(a).resize((W,H),Image.Resampling.BICUBIC),float)/255-.5
 coarse=smooth_noise(12);grain=smooth_noise(74);micro=rng.normal(0,.15,(H,W))
 wear=np.clip(abs(smooth_noise(5))*2.7,0,1)
 base=np.array(pal[i])[None,None,:]*(1+.30*coarse+.14*grain+.07*micro)[...,None]
 height=.16*coarse+.10*grain+.025*micro
 if name in ['nylon','cuff','pad','medkit-label']:
  # Orthogonal fibres with alternating diagonal twill; cuff uses deeper ribs.
  weave=np.sin(X*np.pi/2.5)*np.sin(Y*np.pi/2.7)+.4*np.cos((X+Y)*np.pi/4)
  if name=='cuff':weave+=.8*np.cos(X*np.pi/3.3)
  height+=weave*.04;base+=weave[...,None]*5
 elif name=='leather':
  crinkle=np.sin((X+4*grain)*.67)*np.cos((Y+8*coarse)*.71)
  height+=crinkle*.04;base+=crinkle[...,None]*5
 elif name in ['anodized','steel','brass','enamel','rust','module-label']:
  brush=np.sin(Y*1.77+grain*.7)*.4+np.sin(Y*.61)*.2
  height+=brush*.035;base+=brush[...,None]*12
 elif name=='rubber':
  diamond=np.cos((X+Y)*.63)*np.cos((X-Y)*.63)
  height+=.10*diamond;base+=9*diamond[...,None]
 elif name=='glass':
  base+=12*np.cos((X-Y)*.031)[...,None];height*=.06
 elif name in ['paper','paper-note']:height*=.5
 if name in ['nylon','pad','leather']:
  # Deliberately authored seam / top-stitch detail, padded at tile edges.
  for x in [9,W-10]:
   seam=np.exp(-((X-x)/1.4)**2)*(.6+.4*np.cos(Y*1.55))
   height+=.075*seam;base+=seam[...,None]*13
 if name in ['anodized','steel','brass','enamel','bakelite','rust']:
  edge=np.exp(-np.minimum.reduce([X,W-1-X,Y,H-1-Y])/6)
  base+=edge[...,None]*17
  mask=(rng.random((H,W))>.997)&(wear>.5)
  scratches=np.asarray(Image.fromarray((mask*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)),float)/255
  base+=scratches[...,None]*19;height-=scratches*.05
 al=Image.fromarray(np.uint8(np.clip(base,0,255)),'RGB')
 draw=ImageDraw.Draw(al);f=(205,200,166);dark=(35,42,37)
 if name in ['battery-label','medkit-label','card-label','module-label','recorder-label','radio-label','paper-note']:
  draw.rounded_rectangle((7,8,W-8,H-9),radius=8,outline=(125,125,105),width=2)
  if name=='battery-label':
   draw.rectangle((10,28,W-11,68),fill=(34,58,50));text(draw,(W//2,47),'SMRČINA',21,f)
   text(draw,(W//2,102),'FIELD PACK',17,f);text(draw,(W//2,126),'2 × LR20',19,f,True)
   text(draw,(W//2,176),'−        +',24,f,True);text(draw,(W//2,206),'SER. 04-27',13,f,True)
  elif name=='medkit-label':
   draw.rounded_rectangle((56,32,132,108),radius=6,fill=(107,55,48),outline=(189,179,156),width=2)
   draw.rectangle((82,42,104,98),fill=f);draw.rectangle((65,60,122,80),fill=f)
   text(draw,(W//2,137),'PRVÁ POMOC',21,f);text(draw,(W//2,161),'FIELD MEDICAL',15,f)
   text(draw,(W//2,207),'TÁBOR / 04',16,f,True)
  elif name=='card-label':
   draw.rectangle((10,16,W-11,52),fill=(49,81,77));text(draw,(W//2,33),'LUMEN',25,f)
   draw.rectangle((20,66,59,114),fill=(86,92,76));draw.ellipse((30,72,49,94),fill=(165,164,132));draw.rectangle((26,96,53,110),fill=(139,140,111))
   text(draw,(117,83),'SERVIS',14,dark);text(draw,(117,106),'A-04',20,dark,True)
   draw.rectangle((12,135,W-13,159),fill=(51,62,54));text(draw,(W//2,184),'ACCESS / 06',16,dark,True)
   for x in range(20,W-20,5):draw.line((x,206,x,224),fill=dark,width=1+x%2)
  elif name=='module-label':
   text(draw,(W//2,49),'LUMEN',24,f);draw.rectangle((12,72,W-13,130),fill=(41,75,77))
   text(draw,(W//2,102),'M-07',39,f,True);text(draw,(W//2,155),'ARCHÍV',19,f);text(draw,(W//2,201),'SER. 06/001',14,f,True)
  elif name=='recorder-label':
   text(draw,(W//2,48),'EXPEDÍCIA',21,f);text(draw,(W//2,87),'MC-04',30,f,True)
   draw.line((16,112,W-16,112),fill=f,width=1);text(draw,(W//2,150),'POĽNÝ ZÁZNAM',15,f)
   text(draw,(W//2,189),'REC  /  PLAY',14,f,True);text(draw,(W//2,212),'04-003',12,f,True)
  elif name=='radio-label':
   text(draw,(W//2,44),'HLIADKA',23,f);text(draw,(W//2,84),'RX / TX',27,f,True)
   text(draw,(W//2,133),'ÚDOLIE',17,f);text(draw,(W//2,162),'KANÁL 04',19,f,True)
   text(draw,(W//2,204),'SERVIS 27',13,f,True)
  else:
   text(draw,(W//2,28),'HLÁSENIE',22,dark);text(draw,(W//2,53),'PODHORIE / 04',13,dark,True)
   for y in [79,99,119,139,159,179,199]:draw.line((15,y,W-20-(y%4)*4,y),fill=(93,84,63),width=1)
   text(draw,(W//2,224),'ORIGINÁL',13,dark,True)
 # AO tinted in ORM red, normal XY from correlated material height gradients.
 gy,gx=np.gradient(height);n=np.stack([-gx*2,-gy*2,np.ones_like(gx)],axis=-1);n/=np.linalg.norm(n,axis=-1)[...,None]
 normal=Image.fromarray(np.uint8(np.clip((n*.5+.5)*255,0,255)),'RGB')
 ao=np.clip(.93+.18*coarse-.06*wear,.65,1)
 rr=np.clip(rough[i]+.13*coarse+.10*grain,0,1)
 mm=np.clip(metal[i]+.05*coarse,0,1)
 orm=Image.fromarray(np.uint8(np.stack([ao,rr,mm],axis=-1)*255),'RGB')
 return al,normal,orm
for i,name in enumerate(names):
 for atlas,img in zip(atlases,tile(i,name)):
  arr=np.pad(np.asarray(img),((8,8),(8,8),(0,0)),mode='edge')
  atlas.paste(Image.fromarray(arr),((i%5)*CW,(i//5)*CH))
for image,name in zip(atlases,['albedo','normal','orm']):
 image.save(ROOT/(name+'.png'),optimize=True)
