"""Generate hardware-transcodable KTX2 derivatives from existing CC0 source JPEGs.
Use official KTX-Software 4.4.2 toktx. No new source art or paid services.
Usage: python tools/build-architecture-ktx2.py /path/to/toktx
"""
from pathlib import Path
from PIL import Image
import concurrent.futures, tempfile, subprocess, sys, hashlib, json
from os import environ
from shutil import which
root=Path(__file__).resolve().parents[1]
src=root/'assets/materials/architecture';dst=src/'ktx2';dst.mkdir(exist_ok=True)
exe=str(Path(sys.argv[1]).resolve());files=sorted(src.glob('*.jpg'))
def sha(f): return hashlib.sha256(f.read_bytes()).hexdigest()
def build(f):
 kind=f.stem.rsplit('-',1)[1]
 transfer='srgb' if kind=='color' else 'linear'
 out=dst/(f.stem+'.ktx2')
 with tempfile.TemporaryDirectory() as td:
  png=Path(td)/'source.png'
  Image.open(f).convert('RGB').save(png)
  codec=['--encode','uastc','--uastc_quality','1','--zcmp','9'] if kind=='normal' else ['--encode','etc1s','--qlevel','255','--clevel','2']
  subprocess.run([exe,'--t2','--genmipmap',*codec,'--assign_oetf',transfer,'--lower_left_maps_to_s0t0',str(out),str(png)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 return {'source':f.name,'sourceSha256':sha(f),'file':out.name,'sha256':sha(out),'bytes':out.stat().st_size,'size':[512,512],'transfer':transfer,'sourceLicense':'CC0-1.0','generator':'KTX Software 4.4.2 '+('UASTC quality 1 zstd 9' if kind=='normal' else 'ETC1S q255 clevel2')+', mipmaps, lower-left origin'}
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 rows=list(pool.map(build,files))
(dst/'MANIFEST.json').write_text(json.dumps(rows,indent=2)+'\n')
print(f'{len(rows)} derivatives, {sum(x["bytes"] for x in rows):,} bytes')
