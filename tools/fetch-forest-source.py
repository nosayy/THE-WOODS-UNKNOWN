"""Optional offline rebuild helper; never called by the game. See sources.json."""
import concurrent.futures,hashlib,json,sys,urllib.request
from pathlib import Path
target=Path(sys.argv[1]).resolve();target.mkdir(parents=True,exist_ok=True)
manifest=json.loads((Path(__file__).resolve().parents[1]/'assets/models/forest-source/sources.json').read_text())
jobs=[]
for source in manifest['sources']:
 a=source['assetId'];jobs.append((a+'.gltf',source['gltf']['url'],None,source['gltf']['md5'],None,source['gltf']['size']))
 for part in source['ranges']:
  start,end=part['start'],part['endInclusive'];jobs.append((part['file'],source['binary']['url'],(start,end),None,part['sha256'],end-start+1))
 for im in source['textures']:jobs.append((im['file'],im['url'],None,im['md5'],im['sha256'],im['size']))
def verify(data,md5,sha256,size):
 return len(data)==size and (not md5 or hashlib.md5(data).hexdigest()==md5) and (not sha256 or hashlib.sha256(data).hexdigest()==sha256)
def get(job):
 name,url,rng,md5,sha256,size=job;p=target/name
 if p.exists() and verify(p.read_bytes(),md5,sha256,size):return
 if not url.startswith('https://dl.polyhaven.org/file/ph-assets/'):raise ValueError('Unexpected asset origin')
 headers={'Range':f'bytes={rng[0]}-{rng[1]}'} if rng else {}
 with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=120) as r:
  if rng and (r.status!=206 or not r.headers.get('Content-Range','').startswith(f'bytes {rng[0]}-{rng[1]}/')):raise ValueError('Server did not honor verified range')
  data=r.read(size+1)
 if not verify(data,md5,sha256,size):raise ValueError('Source file checksum mismatch: '+name)
 p.write_bytes(data);print(name,len(data),flush=True)
with concurrent.futures.ThreadPoolExecutor(4) as e:list(e.map(get,jobs))
