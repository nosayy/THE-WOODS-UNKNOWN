"""Offline derivative of the verified Poly Haven CC0 files in tools/assets/polyhaven-rocks.md.
Usage: python tools/build-cc0-rock-maps.py SOURCE_FOLDER
Dependencies only at build time: Pillow, numpy. No runtime network.
"""
from pathlib import Path
import base64,sys
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]).resolve();out=root/'assets/nature/rocks';out.mkdir(parents=True,exist_ok=True)
for folder,srcprefix,dstprefix in [('rock-set/textures','rock_moss_set_01','moss'),('rock-face/textures','rock_face_02','cliff'),('rock-tiling','rock_face','strata')]:
 for p in (src/folder).glob('*.jpg'):
  kind=p.name.replace(srcprefix+'_','').replace('_1k.jpg','')
  names={'diff':'albedo','nor_gl':'normal','rough':'rough','arm':'arm'}
  if kind not in names:continue
  im=Image.open(p).convert('RGB');im.thumbnail((1024,1024),Image.Resampling.LANCZOS)
  if dstprefix=='strata' and kind=='diff':
   a=np.asarray(im).astype(np.float32)/255;l=a@[.2126,.7152,.0722];b=a*.46+l[:,:,None]*.54;b*=np.array([.92,1.015,1.045])
   im=Image.fromarray(np.round(np.clip(b,0,1)*255).astype('uint8'),'RGB')
  im.save(out/(dstprefix+'-'+names[kind]+'.jpg'),quality=85 if kind=='nor_gl' else 83,optimize=True)
p=src/'rock-tiling/rock_face_disp_1k.png'
a=np.asarray(Image.open(p).convert('F').resize((64,64),Image.Resampling.LANCZOS))
lo,hi=np.percentile(a,[2,98]);v=np.clip((a-lo)/max(1e-8,hi-lo),0,1)
raw=np.round(v*255).astype('uint8').tobytes()
(root/'src/world/rock-relief-data.js').write_text('// 64x64 derivative of Poly Haven Rock Face CC0 displacement; see manifest.\nexport const ROCK_RELIEF_BASE64="'+base64.b64encode(raw).decode()+'";\n')
