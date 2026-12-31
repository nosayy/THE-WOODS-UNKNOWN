"""Re-finish the 21.0 CC0 scan atlas and original cloth region, no new sources.
Run on the unmodified 21.0 1024px atlas: python tools/refinish-viewmodel-atlas.py
"""
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
p=Path(__file__).resolve().parents[1]/'assets/textures/viewmodel'
al=Image.open(p/'albedo.png').convert('RGB')
a=np.asarray(al,dtype=float).copy()
c=a[516:1020,4:508]
# Metal, black rubber, lettering and the glass lens remain original scan.
yellow=np.clip((c[:,:,0]-c[:,:,2]-8)/21,0,1)*np.clip((c[:,:,1]-43)/25,0,1)
luma=c@np.array([.2126,.7152,.0722])
finish=np.stack([luma*.44+8,luma*.48+10,luma*.44+9],axis=-1)
c[:]=c*(1-yellow[...,None])+finish*yellow[...,None]
# Neutral, weathered cloth palette and low-frequency stains over the
# existing micro-weave. Preserve original UV-seam/stitch maps.
Y,X=np.mgrid[:256,:256];rng=np.random.default_rng(411)
n=np.asarray(Image.fromarray((rng.random((16,16))*255).astype('uint8')).resize((256,256),Image.Resampling.BICUBIC),float)/255
dirt=(.88+.20*n+.07*np.sin(X*.032+Y*.017))
for i,tint in enumerate([(0.86,.94,.87),(.89,.99,.96),(.76,.87,.85),(.82,.93,.91)]):
    c=a[0:256,i*256:(i+1)*256]
    c[:]=c*np.array(tint)[None,None,:]*dirt[...,None]
al=Image.fromarray(np.uint8(np.clip(a,0,255)));al.save(p/'albedo.png',optimize=True)
