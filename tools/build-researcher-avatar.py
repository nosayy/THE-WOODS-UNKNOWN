"""Generate original mobile researcher rig. Blender 4.3+, no external assets.
blender -b -t 2 -P tools/build-researcher-avatar.py
"""
import bpy
import math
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
fabric=mat('Field jacket',(.135,.20,.153))
pants=mat('Weathered cargo',(.12,.115,.09))
rubber=mat('Boots and gloves',(.028,.035,.034),.64)
seam=mat('Seams and webbing',(.065,.074,.061))
skin=mat('Skin',(.51,.32,.22),.68)
scarf=mat('Mask and hood lining',(.042,.05,.046))
pack=mat('Canvas field pack',(.17,.14,.088))
hardware=mat('Buckles and torch',(.24,.25,.23),.37,.35)
glass=mat('Torch lens',(.68,.75,.68),.22,.05, (.45,.53,.44))
patch=mat('Field unit patch',(.59,.48,.27))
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
    for f in data.polygons:f.use_smooth=True
    meshes.append(obj);return obj

def rings(name, rows, material, bone, n=14):
    # World-space tailored elliptical cross-sections: x width, y depth, z height.
    v=[];f=[]
    for cx,cy,z,rx,ry in rows:
        for i in range(n):
            a=2*pi*i/n;v.append((cx+rx*cos(a),cy+ry*sin(a),z))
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
rings('Tailored storm jacket',[(0,0,.89,.16,.12),(0,0,.98,.20,.14),(0,0,1.12,.185,.135),(0,.012,1.27,.20,.139),(0,.008,1.37,.245,.125),(0,0,1.43,.17,.10),(0,0,1.46,.092,.085)],fabric,'Spine',18)
rings('Hip and belt',[(0,0,.81,.19,.12),(0,0,.91,.20,.13),(0,0,.98,.2,.125),(0,0,1.015,.19,.115)],pants,'Hips',16)
rings('Webbing belt',[(0,0,.969,.205,.135),(0,0,1.006,.205,.135)],seam,'Hips',16)
ell('Belt buckle',(0,.136,.986),(.037,.013,.022),hardware,'Hips')
ell('Raised collar',(0,0,1.452),(.111,.106,.07),seam,'Spine')
ell('Cloth hood',(0,-.013,1.625),(.115,.118,.15),fabric,'Head',16,10)
ell('Face',(0,.052,1.62),(.083,.092,.115),skin,'Head',16,10)
# Lower face covered by an expedition buff: no uncanny cartoon expressions.
ell('Weather mask',(0,.099,1.574),(.085,.061,.060),scarf,'Head',16,8)
for s in [-1,1]:
    ell('Eye socket',(s*.036,.130,1.656),(.025,.013,.013),scarf,'Head',10,6)
    ell('Eye glint',(s*.036,.142,1.657),(.010,.004,.006),hardware,'Head',8,5)
ell('Nose bridge',(0,.145,1.637),(.016,.017,.024),skin,'Head',10,6)
ell('Forehead hood brim',(0,.057,1.726),(.113,.091,.029),seam,'Head',16,6)
# Front closure, pockets, seams, straps and identifiable patch.
limb('Central zipper',(0,.145,.98),(0,.145,1.40),[(0,.009,.007),(1,.009,.007)],seam,'Spine',8)
for s in [-1,1]:
    ell('Chest field pocket',(s*.092,.132,1.22),(.070,.031,.087),fabric,'Spine')
    ell('Pocket flap',(s*.092,.158,1.262),(.070,.013,.020),seam,'Spine')
    limb('Shoulder harness',(s*.115,.11,1.395),(s*.151,.15,1.03),[(0,.028,.012),(.5,.026,.014),(1,.025,.013)],seam,'Spine',8)
    ell('Buckle',(s*.14,.16,1.18),(.025,.009,.028),hardware,'Spine',8,6)
ell('Field pack',(0,-.173,1.178),(.197,.137,.236),pack,'Spine',16,10)
ell('Pack front compartment',(0,-.264,1.16),(.15,.077,.135),pack,'Spine')
ell('Pack top roll',(0,-.177,1.411),(.197,.125,.043),seam,'Spine')
for s in [-1,1]:limb('Pack straps',(s*.11,-.288,1.38),(s*.11,-.295,1.00),[(0,.018,.009),(1,.018,.009)],seam,'Spine',8)
ell('Unit patch',(.145,.147,1.33),(.031,.01,.025),patch,'Spine',10,6)
for side,s in [('L',-1),('R',1)]:
    thigh=bones['Thigh.'+side];shin=bones['Shin.'+side];armbone=bones['UpperArm.'+side];fore=bones['Forearm.'+side]
    limb('Cargo thigh '+side,thigh[0],thigh[1],[(0,.108,.103),(.23,.105,.106),(.48,.099,.098),(.85,.082,.084),(1.05,.072,.077)],pants,'Thigh.'+side,14)
    ell('Side cargo pocket '+side,(s*.185,.005,.72),(.040,.075,.105),pants,'Thigh.'+side)
    limb('Lower trouser '+side,shin[0],shin[1],[(0,.077,.079),(.22,.085,.081),(.58,.068,.071),(.91,.061,.064),(1.05,.058,.06)],pants,'Shin.'+side,14)
    ell('Knee reinforcement '+side,(s*.116,.073,.515),(.076,.03,.075),seam,'Shin.'+side)
    rings('Walking boot '+side,[(s*.12,.058,.015,.076,.139),(s*.12,.058,.042,.08,.143),(s*.12,.06,.085,.079,.13),(s*.12,.025,.131,.068,.088),(s*.12,-.005,.177,.064,.068)],rubber,'Foot.'+side,14)
    rings('Heel tread '+side,[(s*.12,.058,.005,.08,.142),(s*.12,.058,.027,.08,.142)],seam,'Foot.'+side,14)
    limb('Shoulder '+side,armbone[0],armbone[1],[(0,.079,.085),(.22,.092,.085),(.65,.071,.074),(1.07,.064,.065)],fabric,'UpperArm.'+side,14)
    limb('Forearm '+side,fore[0],fore[1],[(0,.064,.065),(.28,.067,.067),(.65,.055,.057),(1.02,.049,.054)],fabric,'Forearm.'+side)
    limb('Sleeve cuff '+side,fore[0],fore[1],[(.90,.052,.054),(1.04,.052,.054)],seam,'Forearm.'+side,10)
    ell('Field glove '+side,(s*.296,.049,.837),(.052,.043,.075),rubber,'Hand.'+side)
    ell('Thumb '+side,(s*.255,.077,.845),(.022,.025,.035),rubber,'Hand.'+side)
# Torch in right hand aligned forward at rest; attached to hand.
limb('Torch grip',(.30,.017,.845),(.30,.188,.845),[(0,.028,.028),(.1,.030,.030),(.78,.030,.030),(.84,.043,.043),(1,.043,.043)],hardware,'Hand.R',14)
limb('Torch glass',(.30,.179,.845),(.30,.195,.845),[(0,.040,.040),(1,.037,.037)],glass,'Hand.R',14)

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
    export_yup=True,export_skins=True,export_nla_strips=True)
print('WROTE',OUT)
