"""Append 512x512 CC0 source UV region beneath existing 1024x512 authored atlas.
Run once on unmodified base textures: python tools/build-viewmodel-torch-atlas.py SOURCE ROOT
"""
import sys
from pathlib import Path
from PIL import Image,ImageEnhance
src,root=map(Path,sys.argv[1:]);src=src/'textures';dst=root/'assets/textures/viewmodel'
for name,suffix in [('albedo','diff'),('normal','nor_gl'),('orm','arm')]:
    old=Image.open(dst/(name+'.png')).convert('RGB')
    assert old.size==(1024,512),'Original atlas required'
    atlas=Image.new('RGB',(1024,1024),(127,127,255) if name=='normal' else (128,128,128));atlas.paste(old,(0,0))
    raw=Image.open(src/('small_plastic_torch_'+suffix+'_1k.jpg')).convert('RGB').resize((504,504),Image.Resampling.LANCZOS)
    if name=='albedo':
        raw=ImageEnhance.Color(raw).enhance(.48);raw=ImageEnhance.Brightness(raw).enhance(.62)
    atlas.paste(raw,(4,516));atlas.save(dst/(name+'.png'),optimize=True)
