"""Generate original mobile researcher rig. Blender 4.3+.
Upper-face anatomy only: MakeHuman CC0 (see tools/assets/researcher-face-cc0.md).
blender -b -t 2 -P tools/build-researcher-avatar.py
"""
import bpy
import math
import numpy as np
import json, struct
from mathutils import Vector
from pathlib import Path
from math import sin, cos, pi
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/characters/researcher.glb'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for a in list(bpy.data.actions):bpy.data.actions.remove(a)
scene=bpy.context.scene
scene.render.fps=30

def mat(name, rgb, rough=.85, metal=0, emission=None):
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if emission:p.inputs['Emission Color'].default_value=(*emission,1);p.inputs['Emission Strength'].default_value=.16
    return m
# Original deterministic textile maps: irregular wear, woven grain and soft
# surface relief. A single shared 256px set is used on cloth / canvas only.
N=256
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
rng=np.random.default_rng(27119)
grain=rng.normal(0,1,(N,N)).astype(np.float32)
weave=.012*np.cos(xx*pi)+.010*np.cos(yy*pi)
wear=.018*np.sin(xx*.073+np.sin(yy*.031)*2)+.014*np.cos(yy*.093+xx*.035)+.014*np.sin(xx*.23+yy*.11)
# Fine diagonal canvas yarn and sparse non-repeating abrasion.
wear+=.013*np.sin(xx*.72+yy*.29)+.010*np.sin(yy*.54-xx*.21)
height=wear*.18+weave*.31+grain*.009
def img(name,rgb,linear=False):
    a=bpy.data.images.new(name,width=N,height=N,alpha=False)
    if linear:a.colorspace_settings.name='Non-Color'
    rgba=np.ones((N,N,4),dtype=np.float32);rgba[:,:,:3]=np.clip(rgb,0,1)
    a.pixels.foreach_set(rgba.ravel());a.pack();return a
gray=np.clip(.74+wear*1.65+weave+grain*.018,.58,.91)
color=img('Weathered woven canvas',np.repeat(gray[:,:,None],3,axis=2))
rough=img('Canvas roughness',np.repeat(np.clip(.82+wear*.28+grain*.018,.62,.97)[:,:,None],3,axis=2),True)
gy,gx=np.gradient(height);normal=np.stack((-gx*2,-gy*2,np.ones_like(gx)),axis=2)
normal/=np.linalg.norm(normal,axis=2,keepdims=True)
norm=img('Textile normal',normal*.5+.5,True)
def cloth(m):
    n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
    # Preserve material tint as glTF baseColorFactor; Blender exporter
    # accepts constant MixRGB MULTIPLY with an image and a solid color.
    tint=tuple(p.inputs['Base Color'].default_value)
    t=n.new('ShaderNodeTexImage');t.image=color
    mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.inputs[1].default_value=tint
    l.new(t.outputs['Color'],mix.inputs[2]);l.new(mix.outputs[0],p.inputs['Base Color'])
    r=n.new('ShaderNodeTexImage');r.image=rough;l.new(r.outputs['Color'],p.inputs['Roughness'])
    nm=n.new('ShaderNodeTexImage');nm.image=norm;nmnode=n.new('ShaderNodeNormalMap');nmnode.inputs['Strength'].default_value=.72
    l.new(nm.outputs['Color'],nmnode.inputs['Color']);l.new(nmnode.outputs['Normal'],p.inputs['Normal'])
fabric=mat('Field jacket' ,(.135,.20,.153))
pants=mat('Weathered cargo',(.076,.081,.072))
rubber=mat('Boots and gloves',(.028,.035,.034),.64)
seam=mat('Seams and webbing',(.065,.074,.061))
skin=mat('Skin',(.40,.255,.19),.72)
scarf=mat('Mask and hood lining',(.042,.05,.046))
pack=mat('Canvas field pack',(.115,.107,.074))
hardware=mat('Buckles and torch',(.24,.25,.23),.37,.35)
glass=mat('Torch lens',(.68,.75,.68),.22,.05, (.45,.53,.44))
patch=pack
for m in [fabric,pants,seam,scarf,pack]:cloth(m)
eye=scarf
ocular=mat('Muted sclera',(.32,.294,.25),.41)
iris=mat('Iris and pupil',(.033,.023,.014),.32)

bones={}
def b(name,h,t,parent=None):
    bones[name]=(Vector(h),Vector(t),parent)
b('Root',(0,0,0),(0,0,.88))
b('Hips',(0,0,.88),(0,0,1.00),'Root')
b('Spine',(0,0,1.00),(0,0,1.40),'Hips')
b('Neck',(0,0,1.4),(0,0,1.53),'Spine')
b('Head',(0,0,1.53),(0,0,1.76),'Neck')
for side,s in [('L',-1),('R',1)]:
    b('Thigh.'+side,(s*.11,0,.9),(s*.115,.014,.51),'Hips')
    b('Shin.'+side,(s*.115,.014,.51),(s*.12,-.008,.135),'Thigh.'+side)
    b('Foot.'+side,(s*.12,-.008,.135),(s*.12,.16,.075),'Shin.'+side)
    b('UpperArm.'+side,(s*.215,0,1.39),(s*.28,.016,1.12),'Spine')
    b('Forearm.'+side,(s*.28,.016,1.12),(s*.29,.044,.88),'UpperArm.'+side)
    b('Hand.'+side,(s*.29,.044,.88),(s*.30,.054,.78),'Forearm.'+side)
arm=bpy.data.armatures.new('SmrcinaRig');rig=bpy.data.objects.new('Smrcina researcher',arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for name,(h,t,parent) in bones.items():
    bone=arm.edit_bones.new(name);bone.head=h;bone.tail=t
    if parent:bone.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False)

meshes=[]
def mesh(name,verts,faces,material,bone):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj)
    data.materials.append(material)
    vg=obj.vertex_groups.new(name=bone);vg.add(list(range(len(verts))),1.0,'REPLACE')
    # UV islands sized in local object coordinates, cylindrical for the
    # tailored rings. Caps use planar projection and a separate strip.
    uv=data.uv_layers.new(name='FieldUV')
    zs=[v[2] for v in verts];z0,z1=min(zs),max(zs)
    xs=[v[0] for v in verts];ys=[v[1] for v in verts]
    cx,cy=(min(xs)+max(xs))/2,(min(ys)+max(ys))/2
    for f in data.polygons:
        f.use_smooth=True
        if len(f.vertices)>4:
            for li in f.loop_indices:
                a=verts[data.loops[li].vertex_index]
                uv.data[li].uv=((a[0]-min(xs))/max(.001,max(xs)-min(xs)),(a[1]-min(ys))/max(.001,max(ys)-min(ys)))
        else:
            coords=[verts[data.loops[li].vertex_index] for li in f.loop_indices]
            us=[(math.atan2(a[1]-cy,a[0]-cx)/(2*pi)+1)%1 for a in coords]
            if max(us)-min(us)>.5:us=[u+1 if u<.5 else u for u in us]
            for li,a,u in zip(f.loop_indices,coords,us):
                uv.data[li].uv=(u,(a[2]-z0)/max(.001,z1-z0))
    # Economical per-vertex tint adds skin orbital shading and fabric seam
    # AO without another atlas. Color defaults to white on every surface.
    c=data.color_attributes.new(name='SurfaceTone',type='BYTE_COLOR',domain='POINT')
    for item in c.data:item.color=(1,1,1,1)
    data.color_attributes.active_color=c
    meshes.append(obj);return obj

def rings(name, rows, material, bone, n=14, creased=False):
    # World-space tailored elliptical cross-sections: x width, y depth, z height.
    v=[];f=[]
    for j,(cx,cy,z,rx,ry) in enumerate(rows):
        for i in range(n):
            a=2*pi*i/n
            # Deliberately unequal panel profile: low-amplitude tailored folds
            # plus irregular longitudinal seams. Never a spherical bulge.
            fold=1
            if creased and j not in (0,len(rows)-1):
                fold+=.035*sin(a*3+z*28)+.025*cos(a*5-z*31)+.015*sin(a*7+j*.8)
            v.append((cx+rx*cos(a)*fold,cy+ry*sin(a)*fold,z))
    for j in range(len(rows)-1):
        for i in range(n):f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    f.append(tuple(range(n-1,-1,-1)));f.append(tuple(range((len(rows)-1)*n,len(rows)*n)))
    return mesh(name,v,f,material,bone)

def ell(name, center, sizes, material, bone, n=12, layers=8):
    cx,cy,cz=center;rx,ry,rz=sizes
    rows=[(cx,cy,cz-rz,.001,.001)]
    for j in range(1,layers):
        a=-pi/2+pi*j/layers
        rows.append((cx,cy,cz+rz*sin(a),rx*cos(a),ry*cos(a)))
    rows.append((cx,cy,cz+rz,.001,.001))
    return rings(name,rows,material,bone,n)

def limb(name,start,end,radii,material,bone,n=12):
    a=Vector(start);d=Vector(end)-a
    direction=d.normalized();x=direction.cross(Vector((0,1,0)))
    if x.length<.05:x=direction.cross(Vector((1,0,0)))
    x.normalize();y=direction.cross(x).normalized()
    verts=[];faces=[]
    for t,rx,ry in radii:
        center=a+d*t
        for i in range(n):
            angle=2*pi*i/n;verts.append(tuple(center+x*rx*cos(angle)+y*ry*sin(angle)))
    for j in range(len(radii)-1):
        for i in range(n):
            p=j*n+i;q=j*n+(i+1)%n;faces.append((p,q,q+n,p+n))
    faces.append(tuple(range(n-1,-1,-1)));faces.append(tuple(range((len(radii)-1)*n,len(radii)*n)))
    return mesh(name,verts,faces,material,bone)
def blend(a,b,t):
    t=max(0,min(1,t));q=t*t*(3-2*t)
    return {a:1-q,b:q}

def weighted_rings(name,rows,material,weights,n=18):
    obj=rings(name,rows,material,next(iter(weights[0])),n,True)
    for vg in list(obj.vertex_groups):obj.vertex_groups.remove(vg)
    groups={b:obj.vertex_groups.new(name=b) for b in sorted({b for w in weights for b in w})}
    for i,w in enumerate(weights):
        for b,value in w.items():
            if value:groups[b].add(list(range(i*n,(i+1)*n)),value,'REPLACE')
    return obj

# Anatomically continuous sleeves and trousers, with three intermediate
# cross-sections at the elbow/knee and shared skin influence. No hard sphere
# or disconnected tube at either joint.
def tailored_leg(side,s):
    t='Thigh.'+side;k='Shin.'+side
    rows=[(s*.12,-.005,.148,.059,.063),(s*.12,0,.19,.064,.071),(s*.12,0,.22,.059,.064),(s*.12,0,.24,.063,.071),
          (s*.119,.012,.34,.073,.080),(s*.117,.016,.43,.075,.078),
          (s*.116,.016,.47,.074,.077),(s*.115,.014,.51,.077,.081),
          (s*.114,.012,.55,.079,.084),(s*.113,.008,.59,.087,.089),
          (s*.113,.002,.67,.086,.093),(s*.11,0,.77,.096,.098),(s*.106,0,.90,.099,.100)]
    weights=[blend('Foot.'+side,k,(z-.135)/.19) if z<.33 else blend(k,t,(z-.33)/.37) if z<.70 else blend(t,'Hips',(z-.70)/.26*.65) for _,_,z,_,_ in rows]
    return weighted_rings('Continuous cargo leg '+side,rows,pants,weights)
def tailored_sleeve(side,s):
    u='UpperArm.'+side;f='Forearm.'+side
    rows=[(s*.291,.044,.877,.044,.047),(s*.29,.040,.905,.047,.049),(s*.29,.037,.94,.049,.051),
          (s*.286,.031,1.02,.057,.061),(s*.282,.02,1.075,.061,.064),
          (s*.28,.016,1.12,.064,.067),(s*.275,.012,1.16,.068,.071),
          (s*.264,.008,1.205,.072,.076),(s*.247,.004,1.26,.068,.071),
          (s*.220,0,1.34,.076,.075),(s*.207,0,1.397,.062,.066)]
    weights=[blend('Hand.'+side,f,.48+(z-.877)/.15) if z<.96 else blend(f,u,(z-1.00)/.27) if z<1.27 else blend(u,'Spine',(z-1.27)/.15*.80) for _,_,z,_,_ in rows]
    return weighted_rings('Continuous weather sleeve '+side,rows,fabric,weights)
# Constructed front clothing panels: shallow bevel, no inflated pill
# shapes. Curves follow the body and preserve flat webbing silhouette.
def front_panel(name,cx,y,cz,w,h,depth,material,bone,corner=.012):
    outline=[(-w+corner,-h),(w-corner,-h),(w,-h+corner),(w,h-corner),
             (w-corner,h),(-w+corner,h),(-w,h-corner),(-w,-h+corner)]
    v=[];f=[]
    for scale,dy in [(1,0),(.96,depth*.72),(.76,depth)]:
        v.extend((cx+x*scale,y+dy,cz+z*scale) for x,z in outline)
    for j in range(2):
        for k in range(8):f.append((j*8+k,j*8+(k+1)%8,(j+1)*8+(k+1)%8,(j+1)*8+k))
    f.extend([tuple(range(7,-1,-1)),tuple(range(16,24))])
    return mesh(name,v,f,material,bone)
def flat_band(name,points,width,material,bone,depth=.004):
    # A thin fabric strip along the chest/back. Its top follows a shallow
    # crown rather than a hard pipe, with narrow bevels and crisp edges.
    v=[];faces=[]
    for x,y,z in points:
        for xx,dy in [(-width/2,0),(-width*.42,depth),(width*.42,depth),(width/2,0)]:
            v.append((x+xx,y+(dy if y>=0 else -dy),z))
    for j in range(len(points)-1):
        for k in range(3):faces.append((j*4+k,j*4+k+1,(j+1)*4+k+1,(j+1)*4+k))
    return mesh(name,v,faces,material,bone)

# Lean body, shoulder line and a longer jacket hem over the trousers.
jacket_rows=[(0,0,.88,.168,.113),(.003,.002,.94,.175,.119),
  (.004,.003,1.01,.162,.109),(.002,.008,1.10,.172,.12),(0,.012,1.20,.188,.128),
  (0,.009,1.30,.202,.123),(0,.005,1.37,.217,.108),(0,0,1.42,.155,.091),
  (0,0,1.46,.083,.073)]
weighted_rings('Tailored storm jacket',jacket_rows,fabric,
    [blend('Hips','Spine',(z-.84)/.30) if z<1.14 else blend('Spine','Neck',(z-1.37)/.18*.5) for _,_,z,_,_ in jacket_rows],22)
rings('Trousers pelvis',[(0,0,.80,.167,.102),(0,0,.875,.183,.105),
  (0,0,.945,.173,.104),(0,0,.99,.161,.102)],pants,'Hips',18,True)
# Collar is a fabric funnel, not a round cushion, with narrow scarf throat.
rings('High weather collar',[(0,.0,1.405,.091,.077),(0,0,1.445,.090,.078),
  (0,.003,1.48,.080,.069),(0,-.002,1.505,.069,.061)],fabric,'Spine',18,True)
rings('Balaclava neck seal',[(0,0,1.448,.052,.049),(0,0,1.49,.055,.052),
  (0,-.006,1.54,.052,.054)],scarf,'Neck',16)

# Human proportions: 17cm cranial width, 21cm cranial depth; covered head
# has cheekbones, narrower jaw and a shaped nose ridge. Hood shell wraps
# around an oval opening, rather than a sphere sitting next to a sphere.
headrows=[(0,-.002,1.507,.042,.049),(0,-.004,1.53,.060,.073),
          (0,-.006,1.56,.070,.084),(0,-.010,1.595,.079,.088),
          (0,-.014,1.635,.082,.086),(0,-.020,1.669,.082,.087),
          (0,-.022,1.704,.071,.074),(0,-.022,1.737,.046,.054),
          (0,-.024,1.756,.009,.012)]
rings('Anatomical balaclava skull',[(x,y,z,rx*.83,ry*.80) for x,y,z,rx,ry in headrows],scarf,'Head',24,True)
# CC0 anatomical upper face: original quad topology including orbital
# sockets, eyelids, nasal bridge and cheekbones. Face is a rigid Head
# attachment because no facial animation is in the 17-bone contract.
source=json.loads((ROOT/'tools/assets/researcher-face-cc0.json').read_text())
v=[]
def smoothstep(a,b,t):
    q=max(0,min(1,(t-a)/(b-a)));return q*q*(3-2*q)
for sx,sy,sz in source['vertices']:
    x,y,z=sx*.10,sz*.10-.043,sy*.10+.9086
    # Tuck geometry under the hood and scarf behind the actual aperture.
    # This avoids z-fighting or stray skin triangles through folded cloth.
    q=(x/.064)**2+((z-1.624)/.069)**2
    tuck=smoothstep(.86,1.18,q)
    y=y*(1-tuck)+min(y,.038)*tuck
    if abs(x)<.057:
        xx=min(1,abs(x/.055))
        masktop=1.617+.012*(1-xx**.55)-.005*xx
        cover=1-smoothstep(masktop-.010,masktop+.001,z)
        y=y*(1-cover)+min(y,.050)*cover
    v.append((x,y,z))
face=mesh('Anatomical upper face (MakeHuman CC0)',v,source['faces'],skin,'Head')
for i,(x,y,z) in enumerate(v):
    eye_x=abs(x)-.03078;eye_z=z-1.637
    orbital=math.exp(-(eye_x/.020)**2-(eye_z/.013)**2)
    eyebrow=math.exp(-(eye_x/.023)**2-((eye_z-.015-.006*(1-(eye_x/.025)**2))/.0045)**2)
    lash=math.exp(-(eye_x/.014)**2-(eye_z/.0047)**2)
    temple=math.exp(-((abs(x)-.064)/.012)**2)
    grain=.014*sin(x*311+z*193)+.009*cos(z*447-x*331)
    value=.99-.19*orbital-.40*eyebrow-.12*lash-.16*temple+grain
    face.data.color_attributes['SurfaceTone'].data[i].color=(value,min(1,value*.976),min(1,value*.944),1)
# Original eyes use realistic 13.8 mm eyeball radius and curved iris cap,
# behind the actual anatomical lids. No painted cartoon eye panels.
for side in [-1,1]:
    cx=side*.030777;cy=.081535;cz=1.637014;r=.0138
    # Only the forward half can be seen through the lids. Keep full
    # curved anatomy there, omit hidden back hemisphere.
    ev=[(cx,cy+r,cz)];ef=[];es=12
    for ring in range(1,6):
        angle=pi*.50*ring/5;rr=r*sin(angle);yy=cy+r*cos(angle)
        for k in range(es):
            a=2*pi*k/es;ev.append((cx+rr*cos(a),yy,cz+rr*sin(a)))
    for k in range(es):ef.append((0,k+1,1+(k+1)%es))
    for j in range(4):
        for k in range(es):ef.append((1+j*es+k,1+j*es+(k+1)%es,1+(j+1)*es+(k+1)%es,1+(j+1)*es+k))
    mesh('Anatomical eyeball visible hemisphere',ev,ef,ocular,'Head')
    verts=[(cx,cy+r+.00015,cz)];faces=[];segs=18
    for ring in range(1,4):
        rr=.0056*ring/3
        yy=cy+math.sqrt(r*r-rr*rr)+.00015
        for k in range(segs):
            a=2*pi*k/segs;verts.append((cx+rr*cos(a),yy,cz+rr*sin(a)))
    for k in range(segs):faces.append((0,k+1,1+(k+1)%segs))
    for j in range(2):
        for k in range(segs):faces.append((1+j*segs+k,1+j*segs+(k+1)%segs,1+(j+1)*segs+(k+1)%segs,1+(j+1)*segs+k))
    obj=mesh('Curved iris and central pupil',verts,faces,iris,'Head')
    for i,c in enumerate(obj.data.color_attributes['SurfaceTone'].data):
        tone=.12 if i<=segs else .75 if i<=2*segs else .48
        c.color=(tone,tone*.9,tone*.76,1)
# Cloth contacts nose and cheeks: angular nose tent and flat folded lower
# scarf. Shape integrated with skull rather than a separate ball mask.
v=[];f=[]
for z,rx,ymid,edge in [(1.527,.037,.065,.026),(1.55,.052,.078,.035),
  (1.581,.058,.106,.04),(1.603,.060,.123,.046),(1.617,.055,.117,.04)]:
    for i in range(13):
        q=-1+2*i/12
        y=edge+(ymid-edge)*(1-abs(q)**1.35)+.0025*sin(q*9+z*31)+(.008*(1-abs(q)) if z>=1.603 else 0)
        v.append((q*rx,y,z+(.012*(1-abs(q)**.55)-.005*abs(q) if z>1.60 else 0)))
for j in range(4):
    for i in range(12):f.append((j*13+i,j*13+i+1,(j+1)*13+i+1,(j+1)*13+i))
mesh('Folded high scarf over cheek and nose',v,f,scarf,'Head')
# Hood opening frame: from oval front rim to broader outer crown to
# rear skull. Bottom gathers against collar, crown is slightly asymmetric.
def hood_shell():
    loops=[(.067,.098,1.624,.069),(.078,.078,1.624,.091),(.096,.034,1.627,.125),
           (.099,-.021,1.628,.134),(.085,-.075,1.625,.121),
           (.055,-.104,1.625,.080),(.008,-.119,1.626,.016)]
    verts=[];faces=[];n=32
    for j,(rx,y,zc,rz) in enumerate(loops):
        for i in range(n):
            a=2*pi*i/n;z=zc+rz*sin(a)
            x=rx*cos(a)*(1+.046*sin(a*3+j)+.035*cos(a*5-j*.41));yy=y-.01*abs(cos(a))+.012*max(0,sin(a))+.006*sin(a*5+j*.75)
            if j<2 and sin(a)<0:yy-=.020*abs(sin(a))
            if j in (2,3) and sin(a)>0:z+=.008*sin(a)**3
            verts.append((x,yy,z))
    for j in range(len(loops)-1):
        for i in range(n):faces.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    faces.append(tuple(range((len(loops)-1)*n,len(loops)*n)))
    obj=mesh('Open field hood construction',verts,faces,fabric,'Head')
    # Baked narrow seam shadow running over crown and gentle inner-lip
    # contact, not a cartoon black outline.
    for i,(x,y,z) in enumerate(verts):
        j=i//n;a=2*pi*(i%n)/n
        center_seam=math.exp(-((abs(cos(a)))/.09)**2) if sin(a)>0 else 0
        tone=.94-.14*center_seam-.21*(1 if j==0 else .30 if j==1 else 0)
        obj.data.color_attributes['SurfaceTone'].data[i].color=(tone,tone,tone,1)
    return obj
hood_shell()
# Dark folded opening edge is integrated by vertex AO into the hood
# shell itself, with no floating separate rim.
# Closure lies against torso, dark tape and narrow metal slider, with
# asymmetrical practical pocket arrangement and webbing.
flat_band('Storm zipper tape',[(0,.116,.92),(0,.117,1.01),(0,.128,1.1),(0,.138,1.2),(0,.131,1.3),(0,.112,1.37)],.018,seam,'Spine',.003)
front_panel('Zipper pull',0,.136,1.30,.006,.014,.004,hardware,'Spine',.004)
front_panel('Chest map pocket',-.085,.126,1.224,.063,.080,.015,fabric,'Spine')
front_panel('Map pocket storm flap',-.085,.139,1.287,.064,.012,.003,seam,'Spine')
front_panel('Field radio pouch',.105,.132,1.081,.044,.065,.022,scarf,'Spine')
front_panel('Radio face',.105,.151,1.105,.020,.032,.006,hardware,'Spine')
limb('Radio antenna',(.12,.15,1.129),(.118,.15,1.215),[(0,.004,.004),(1,.003,.003)],rubber,'Spine',6)
front_panel('Right pocket flap',.096,.124,1.276,.050,.010,.003,seam,'Spine')
front_panel('Identification cloth patch',.106,.13,1.309,.031,.014,.002,pack,'Spine',.004)
for s in [-1,1]:
    flat_band('Adjustable shoulder strap',[(s*.132,.07,1.405),(s*.15,.105,1.37),(s*.15,.129,1.29),(s*.147,.133,1.18),(s*.151,.12,1.04)],.032,seam,'Spine',.004)
    front_panel('Small strap adjuster',s*.15,.136,1.20,.016,.018,.004,hardware,'Spine',.004)
    flat_band('Side waist webbing',[(s*.145,.111,1.03),(s*.157,.106,1.0)],.020,seam,'Spine',.003)
# Slim technical pack with asymmetric front flap and stitched edge.
rings('Field pack',[(0,-.139,1.00,.086,.061),(0,-.165,1.04,.140,.101),
  (0,-.172,1.12,.153,.109),(0,-.165,1.26,.154,.102),(0,-.143,1.34,.138,.085),
  (0,-.130,1.39,.098,.048)],pack,'Spine',20,True)
rings('Pack utility compartment',[(0,-.255,1.034,.106,.024),(0,-.272,1.06,.125,.035),
  (0,-.273,1.17,.120,.036),(0,-.258,1.218,.108,.024)],pack,'Spine',16,True)
for s in [-1,1]:
    flat_band('Pack compression straps',[(s*.11,-.22,1.36),(s*.113,-.273,1.22),(s*.112,-.295,1.12),(s*.11,-.26,1.04)],.024,seam,'Spine')
# Slim cargo trousers, flatter bellow pockets, anatomical boot profiles,
# non-inflated glove palm and articulated finger silhouettes.
for side,s in [('L',-1),('R',1)]:
    fore=bones['Forearm.'+side]
    tailored_leg(side,s)
    # Cargo pocket offset at outer side with shallow volume and flap.
    rings('Cargo bellow '+side,[(s*.172,0,.66,.016,.048),(s*.184,0,.687,.027,.059),
         (s*.179,0,.775,.026,.057),(s*.170,0,.803,.014,.048)],pants,'Thigh.'+side,12,True)
    tailored_sleeve(side,s)
    limb('Slim sleeve cuff '+side,fore[0],fore[1],[(.93,.047,.049),(1.025,.046,.049)],seam,'Forearm.'+side,12)
    # Last shape: narrower heel, wider anatomical toe, sloped vamp.
    rings('Trail boot upper '+side,[(s*.12,.063,.021,.061,.123),
      (s*.12,.064,.045,.066,.127),(s*.121,.063,.064,.066,.124),
      (s*.12,.040,.09,.062,.102),(s*.12,.007,.13,.057,.072),
      (s*.12,-.003,.168,.055,.061)],rubber,'Foot.'+side,16,True)
    rings('Trail boot sole '+side,[(s*.12,.062,.005,.066,.129),(s*.12,.062,.018,.071,.134),
      (s*.12,.062,.024,.067,.13)],rubber,'Foot.'+side,16)
    for i in range(3):
        # Crossing laces conform to the sloped instep, not oval bumps.
        z=.075+i*.015;y=.171-i*.027
        limb('Boot lace '+side+str(i),(s*.12-.029,y,z),(s*.12+.029,y-.013,z+.007),[(0,.0025,.0025),(1,.0025,.0025)],seam,'Foot.'+side,6)
    # Lean palm with tapered wrist and distinct knuckle line.
    rings('Fitted glove palm '+side,[(s*.296,.049,.814,.026,.021),(s*.295,.046,.837,.031,.028),
      (s*.292,.045,.86,.029,.026),(s*.291,.044,.881,.026,.023)],rubber,'Hand.'+side,12)
    if side=='L':
        for i in range(4):
            x=s*.295+(i-1.5)*.014;length=[.035,.046,.044,.032][i]
            limb('Glove finger '+str(i),(x,.048,.822),(x,.071,.822-length),[(0,.0082,.009),(.48,.008,.008),(.84,.007,.007),(1,.004,.005)],rubber,'Hand.L',8)
        limb('Glove thumb',(s*.268,.050,.855),(s*.253,.075,.820),[(0,.013,.012),(.5,.010,.011),(1,.006,.007)],rubber,'Hand.L',8)
    else:
        # Four articulated fixed grip fingers wrap the flashlight handle.
        # Geometry follows the same Hand.R as torch; no extra bone needed.
        for i in range(4):
            cy=.052+i*.014;verts=[];faces=[]
            for j in range(6):
                a=-.8+j*.56;cx=.30+.032*cos(a);cz=.845+.032*sin(a)
                for k in range(6):
                    q=2*pi*k/6
                    verts.append((cx+.006*cos(a)*cos(q),cy+.006*sin(q),cz+.006*sin(a)*cos(q)))
            for j in range(5):
                for k in range(6):faces.append((j*6+k,j*6+(k+1)%6,(j+1)*6+(k+1)%6,(j+1)*6+k))
            mesh('Torch grip finger '+str(i),verts,faces,rubber,'Hand.R')
        limb('Torch thumb',(.277,.046,.861),(.281,.104,.869),[(0,.012,.010),(.55,.009,.008),(1,.006,.006)],rubber,'Hand.R',8)
# Torch in right hand aligned forward at rest; attached to hand.
limb('Torch grip',(.30,.017,.845),(.30,.188,.845),[(0,.023,.023),(.1,.025,.025),(.66,.025,.025),(.80,.027,.027),(.84,.037,.037),(1,.038,.038)],hardware,'Hand.R',14)
limb('Torch glass',(.30,.179,.845),(.30,.195,.845),[(0,.034,.034),(1,.032,.032)],glass,'Hand.R',14)

bpy.ops.object.select_all(action='DESELECT')
for obj in meshes:obj.select_set(True)
bpy.context.view_layer.objects.active=meshes[0];bpy.ops.object.join()
obj=bpy.context.object;obj.name='Researcher tailored mesh';obj.parent=rig
mod=obj.modifiers.new('Field rig','ARMATURE');mod.object=rig
# All surfaces are original. Recalculate smooth normals after joins.
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);obj.select_set(True);bpy.context.view_layer.objects.active=rig
for pb in rig.pose.bones:pb.rotation_mode='XYZ'

def pose(kind,t):
    cyc=2*pi*t
    p={name:([0,0,0],[0,0,0]) for name in bones}
    def rot(name,x=0,y=0,z=0):p[name][0][:]=[x,y,z]
    def loc(name,x=0,y=0,z=0):p[name][1][:]=[x,y,z]
    if kind=='Downed':
        rot('Root',-pi/2,0,.09);loc('Root',0,.415,0)
        rot('Spine',.10,0,.08);rot('Thigh.L',.13,0,.12);rot('Shin.R',-.15)
        rot('UpperArm.L',.3,0,-.5);rot('UpperArm.R',-.25,0,.47);rot('Forearm.L',.35);rot('Forearm.R',.55)
        return p
    if kind=='Airborne':
        rot('Spine',-.15);rot('Thigh.L',-.4);rot('Thigh.R',-.32);rot('Shin.L',.56);rot('Shin.R',.42);rot('UpperArm.L',.38);rot('UpperArm.R',-.35);rot('Forearm.R',-.42)
        return p
    walk=kind in ('Walk','Run','CrouchWalk')
    crouch=kind.startswith('Crouch') or kind=='Revive'
    run=kind=='Run'
    amount=(.76 if run else .54 if not crouch else .13) if walk else 0
    if crouch:
        loc('Root',0,-.54+.014*cos(2*cyc),0);rot('Spine',-.49,0,.05*sin(cyc))
    elif walk:loc('Root',0,-.02+.025*(1-cos(2*cyc)),0);rot('Spine',-.18 if run else -.06,0,.035*sin(cyc))
    else:loc('Root',0,.007*sin(cyc),0);rot('Spine',.012*sin(cyc))
    for side,phase,s in [('L',cyc,-1),('R',cyc+pi,1)]:
        swing=sin(phase);lift=max(0,cos(phase))
        hip=(-1.36 if crouch else 0)+amount*swing
        knee=(2.65 if crouch else .08)+(.55 if run else .10 if crouch else .32)*lift if walk else (2.65 if crouch else .045)
        rot('Thigh.'+side,hip,0,s*.035)
        rot('Shin.'+side,knee)
        rot('Foot.'+side,-1.23 if crouch else -.11*lift)
        arm_swing= -amount*swing*.68
        rot('UpperArm.'+side,arm_swing +(-.27 if side=='R' else .04),0,s*.065)
        rot('Forearm.'+side,-.85 if side=='R' else -.19-(.21 if run else 0),0,0)
        rot('Hand.'+side,.12 if side=='R' else 0)
    rot('Head',.17 if crouch else -.02,0,.025*sin(cyc))
    if kind=='Interact':
        reach=sin(pi*t)**2
        rot('Spine',-.15*reach)
        rot('UpperArm.R',-.27-.72*reach,0,.07)
        rot('Forearm.R',-.85+.48*reach)
        rot('UpperArm.L',.04-.18*reach,0,-.065)
        rot('Forearm.L',-.19-.4*reach)
    elif kind=='Revive':
        rot('Spine',-.65,0,.04*sin(cyc))
        rot('UpperArm.L',-.65,0,-.03);rot('UpperArm.R',-.7,0,.03)
        rot('Forearm.L',-.32+.08*sin(cyc));rot('Forearm.R',-.32-.08*sin(cyc))
        rot('Head',.24)
    return p

rig.animation_data_create()
spec={'Idle':90,'Walk':28,'Run':20,'CrouchIdle':75,'CrouchWalk':34,'Airborne':25,'Downed':30,'Interact':23,'Revive':38}
for kind,frames in spec.items():
    action=bpy.data.actions.new(kind);rig.animation_data.action=action
    for i in range(0,frames+1,max(1,frames//8)):
        p=pose(kind,min(1,i/frames))
        for name,(r,l) in p.items():
            pb=rig.pose.bones[name];pb.rotation_euler=r;pb.location=l
            pb.keyframe_insert(data_path='rotation_euler',frame=i+1,group=name)
            pb.keyframe_insert(data_path='location',frame=i+1,group=name)
    # Exact final loop frame, including durations not divisible by the step.
    for name,(r,l) in pose(kind,1).items():
        pb=rig.pose.bones[name];pb.rotation_euler=r;pb.location=l
        pb.keyframe_insert(data_path='rotation_euler',frame=frames+1,group=name)
        pb.keyframe_insert(data_path='location',frame=frames+1,group=name)
    rig.animation_data.action=None
    track=rig.animation_data.nla_tracks.new();track.name=kind
    strip=track.strips.new(kind,1,action);track.mute=True
# Restore rest pose, export all NLA actions (Blender exports muted tracks when using ACTIONS mode).
for pb in rig.pose.bones:pb.rotation_euler=(0,0,0);pb.location=(0,0,0)
for track in rig.animation_data.nla_tracks:track.mute=False
scene.frame_set(1)
bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',use_selection=True,
    export_animations=True, export_animation_mode='NLA_TRACKS',export_apply=False,
    export_yup=True,export_skins=True,export_nla_strips=True,export_vertex_color='ACTIVE')
# Blender's exporter resolves image inputs but may omit MixRGB color
# factors. Preserve those known original tint values in standard glTF.
# Deduplicate texture descriptors by their actual sampler/source.
raw=OUT.read_bytes();jsize,jkind=struct.unpack_from('<I4s',raw,12)
document=json.loads(raw[20:20+jsize]);binary=raw[20+jsize:]
oldtextures=document['textures'];newtextures=[];textureindices={}
for i,tex in enumerate(oldtextures):
    key=(tex.get('sampler'),tex.get('source'))
    index=next((k for k,t in enumerate(newtextures) if (t.get('sampler'),t.get('source'))==key),None)
    if index is None:index=len(newtextures);newtextures.append(tex)
    textureindices[i]=index
document['textures']=newtextures
tints={m.name:list(m.diffuse_color) for m in [fabric,pants,seam,scarf,pack]}
for m in document['materials']:
    pbr=m['pbrMetallicRoughness']
    if m['name'] in tints:pbr['baseColorFactor']=tints[m['name']]
    for obj,key in [(pbr,'baseColorTexture'),(pbr,'metallicRoughnessTexture'),(m,'normalTexture')]:
        if key in obj:obj[key]['index']=textureindices[obj[key]['index']]
data=json.dumps(document,separators=(',',':')).encode('utf-8')
data+=b' '*((-len(data))%4)
OUT.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(data)+len(binary))+struct.pack('<I4s',len(data),b'JSON')+data+binary)
print('WROTE',OUT)
