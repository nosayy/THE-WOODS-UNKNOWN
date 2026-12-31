"""Consolidate the five identical Meshy/Mixamo exports without duplicating mesh data."""
from pathlib import Path
import copy, json, struct

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'Meshy_AI_white_mesh_20261230_animated_mixamo_'
CLIPS = [('Idle','Idle'), ('Walking','Walk'), ('Running','Run'), ('Attack','Attack'), ('Dead','Death')]
def load(name):
    p = ROOT / 'assets/source/legacy-entity' / (PREFIX + name + '.glb')
    b = p.read_bytes()
    magic, version, total, n, typ = struct.unpack_from('<4sIIII', b)
    assert (magic, version, total, typ) == (b'glTF',2,len(b),0x4e4f534a)
    data = json.loads(b[20:20+n]); length, kind = struct.unpack_from('<II',b,20+n)
    assert kind == 0x004e4942 and len(data['buffers']) == 1
    return data, b[28+n:28+n+length]

base, buf = load('Idle')
base['animations'][0]['name'] = 'Idle'
merged = bytearray(buf)
for source_name, canonical in CLIPS[1:]:
    data, binary = load(source_name)
    assert data['nodes'] == base['nodes'] and data['skins'][0]['joints'] == base['skins'][0]['joints']
    assert len(data['animations']) == 1
    clip = copy.deepcopy(data['animations'][0]); clip['name'] = canonical
    view_map, accessor_map = {}, {}
    def accessor(index):
        if index in accessor_map: return accessor_map[index]
        a = copy.deepcopy(data['accessors'][index]); assert 'sparse' not in a
        view_id = a['bufferView']
        if view_id not in view_map:
            view = copy.deepcopy(data['bufferViews'][view_id]); assert view['buffer'] == 0
            start=view.get('byteOffset',0); count=view['byteLength']
            merged.extend(b'\0' * (-len(merged)%4)); view['byteOffset']=len(merged)
            merged.extend(binary[start:start+count]); view_map[view_id]=len(base['bufferViews']); base['bufferViews'].append(view)
        a['bufferView'] = view_map[view_id]; accessor_map[index]=len(base['accessors']); base['accessors'].append(a)
        return accessor_map[index]
    for sampler in clip['samplers']:
        sampler['input']=accessor(sampler['input']); sampler['output']=accessor(sampler['output'])
    base['animations'].append(clip)
merged.extend(b'\0' * (-len(merged)%4)); base['buffers'][0]['byteLength']=len(merged)
metadata=json.dumps(base,separators=(',',':'),ensure_ascii=False).encode(); metadata += b' '*(-len(metadata)%4)
payload=struct.pack('<4sII',b'glTF',2,12+8+len(metadata)+8+len(merged))+struct.pack('<II',len(metadata),0x4e4f534a)+metadata+struct.pack('<II',len(merged),0x004e4942)+merged
out=ROOT/'assets/entities/forest-entity.glb'; out.parent.mkdir(parents=True,exist_ok=True); out.write_bytes(payload)
print(out.name,len(payload),[a['name'] for a in base['animations']])
