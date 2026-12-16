"""Schwarzwaldring, Germany. Run from the repository root in Blender 4.3 with SciPy."""
from pathlib import Path
import json, random, subprocess, sys
from math import sin, cos, tau
import bpy
import numpy as np
from mathutils import Vector
from scipy.spatial import cKDTree, Delaunay
from scipy.interpolate import LinearNDInterpolator

base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'blender'))
data=json.loads(subprocess.check_output(['node',str(base/'tools/route.cjs'),'wald'],cwd=base))
track=data['track'];n=len(track);step=data['step'];lap=data['length']
rng=random.Random(194)
rand=rng.uniform
sides=(-1,1)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='Schwarzwaldring | Schwarzwald'
scene.unit_settings.system='METRIC'
scene.world=bpy.data.worlds.new('Morgenhimmel')
scene.world.color=(.41,.59,.78)
from circuit_mesh import Batch,configure,mesh,point,frame,rgb,to_b,lettering

materials={}
for tag in ['Blacktop','Edging','Meadow','Enamel','Ink','Firs']:
    mat=bpy.data.materials.new(tag)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    if tag=='Blacktop':
        mat.diffuse_color=(*rgb('565257'),1)
        shader.inputs['Base Color'].default_value=mat.diffuse_color
    else:
        source=mat.node_tree.nodes.new('ShaderNodeVertexColor');source.layer_name='Col'
        mat.node_tree.links.new(source.outputs['Color'],shader.inputs['Base Color'])
        if tag=='Ink':
            mat.node_tree.links.new(source.outputs['Color'],shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value=2
    materials[tag]=mat
configure(data,materials)
white='fff2d6';gold='ffbe34';coral='cd3027';blue='113730';mint='43e0d0';steel='778183'

# Lap UVs must wrap at the grid without interpolating across the whole circuit.
road=[];uv=[];faces=[];edge=Batch();apron=[]
for i in range(n+1):
    for j,d in enumerate([-7.127,0,7.127]):
        road.append(point(i*step,d));uv.append((j*.5,1-i/n))
    if i==n:break
    for j in (0,1):
        k=3*i+j;faces.append((k,k+1,k+4,k+3))
    for side in sides:
        for a,b,h,g,col in [(7.127,8.15,0,.033,white if i%2 else coral),
                            (8.15,10.45,.033,-.006,'798849'),(10.45,12,-.006,-.66,'526435')]:
            section=[(i,a,h),(i,b,g),(i+1,b,g),(i+1,a,h)][::side]
            edge.quad(col,*[point(j*step,d*side,y) for j,d,y in section])
            apron.extend([(.5+d*side/14.254,1-j/n) for j,d,y in section])
mesh('01 | Circuit','Wald Asphalt','Blacktop',road,faces,uv=uv,smooth=True)
mesh('01 | Circuit','Wald Kerbs','Edging',edge.v,edge.f,edge.c,apron)

# Identify turn entries from the actual line, averaging out spline transitions.
rates=np.array([p['turnRate'] for p in track])
turn=np.abs(sum(np.roll(rates,j) for j in range(-5,6))/11)>.003
entries=np.where(turn & ~np.roll(turn,1))[0]
assert len(entries)==data['turns']
# Two corrugated rails with a continuous collision face at 10.40 m.
# Offset the uprights and delineators to the outside of that face.
for start in range(0,n,96):
    b=Batch()
    for i in range(start,min(start+96,n)):
        s=i*step;t=s+step
        for sign in sides:
            d=sign*10.4
            if s<116 or s>lap-95:
                b.strip(blue,s,t,d,-.15,d,.85)
                b.strip(white,s,t,d,.85,d,.98)
                b.strip(coral,s,t,d,.98,d+sign*.44,.98)
                b.strip(steel,s,t,d+sign*.44,.98,d+sign*.44,-.36)
            else:
                for h in (.18,.52):
                    b.strip('62696c',s,t,d,h,d+.09*sign,h+.14)
                    b.strip('b4babb',s,t,d+.09*sign,h+.14,d,h+.34)
                if i%2==0:b.post(steel,s,d+.17*sign,.28,.16,1.3,.16)
                if i%14==0:
                    b.post(white,s,d+.52*sign,.62,.18,2.1,.19)
                    b.post('211f21',s,d+.52*sign,1.38,.19,.41,.21)
                    b.post(white,s-.12,d+.52*sign,1.39,.12,.19,.046)
    b.done('02 | Leitplanken','Armco %04d'%start,'Enamel')

b=Batch()
for i in entries:
    sign=-1 if rates[i+5]>0 else 1
    d=sign*11.74;entry=i*step
    for gap in (150,100,50):
        if any(turn[i-round(gap/step):i]):continue
        s=entry-gap
        b.post(steel,s,d,1,.16,4.2,.19)
        b.post(white,s,d,2.43,2.55,1.52,.16)
        b.post(coral,s-.091,d,1.76,2.55,.19,.045)
        lettering(b,str(gap),blue,s-.11,d,2.51,2 if gap>50 else 1.4,.94)
    # Aim chevrons into the bend. Stop before the next straight.
    for j in range(0,40,9):
        if not turn[i+j]:break
        s=entry+j*step
        b.post(steel,s,d,1,.12,3.8,.16)
        b.post(white,s,d,2.1,1.42,1.72,.18)
        for k in sides:
            b.quad(coral,*[point(s-.11,d-u*sign,2.1+v*k)
                   for u,v in [(-.6,.78),(-.04,.78),(.6,0),(.04,0)]])
b.done('03 | Schilder','Bremsmarken','Enamel')

# Racing green enamel, chequerboard ends and two stylised silver firs.
b=Batch();ink=Batch()
for sign in sides:
    b.post(blue,31,11.44*sign,3,1.62,9.35,1.53)
    for h in (1.7,2.2,2.7,3.2,3.7):
        b.post(white,31,11.44*sign,h,1.64,.21,1.57)
    for j in range(4):
        for k in range(5):
            if (j+k)%2:continue
            ink.post(white,30.34,sign*(9.31+.52*k),6.12+.52*j,.52,.52,.1)
    for k in range(3):
        d=sign*8.15;h=6.11+k*.39;r=.61-.11*k
        ink.add([point(30.31,d+x,h+y) for x,y in [(-r,0),(r,0),(0,.81)]],[(0,1,2)],gold)
b.post(blue,31,0,6.9,24.3,2.21,1.24)
for h in (5.8,8.0):ink.post(coral,31,0,h,24.48,.13,1.37)
lettering(ink,'SCHWARZWALDRING',white,30.34,0,6.92,14.24,1.15,.12)
b.done('01 | Circuit','Zeitnahme','Enamel')
ink.done('01 | Circuit','Schwarzwaldring','Ink')

# Roadside names on the approaches, plus distance markers at each kilometre.
b=Batch()
for s,label in [(538,'TANNENHÖHE'),(1340,'SÄGEWERK'),(2420,'MÜHLBACH'),(3076,'HOCHWALD'),
                (3700,'HÖLLENSTICH'),(4800,'KESSEL'),(5280,'HOFSTEIGE'),(6350,'ZIELKEHRE')]:
    for d in (11.4,15.4):b.post(steel,s,d,1.26,.14,4.44,.15)
    b.post(white,s,13.4,2.85,5.32,1.42,.15)
    b.post(blue,s-.09,13.4,2.85,5.2,1.31,.06)
    lettering(b,label,white,s-.14,13.4,2.84,min(4.72,len(label)*.53),.62)
for km in range(1,7):
    s=km*1000
    b.post(steel,s,-11.6,1,.13,4.1,.13)
    b.post(blue,s,-11.6,2.47,1.55,1.64,.14)
    lettering(b,str(km),white,s-.1,-11.6,2.72,.58,.76)
    lettering(b,'km',gold,s-.1,-11.6,2.07,.91,.35)
b.done('03 | Schilder','Streckenabschnitte','Enamel')

# Terrain samples follow the road at close range. The hills rise on one
# side and fall on the other, opening windows onto more distant ridges.
line=np.array([(p['x'],p['z']) for p in track])
elevation=np.array([p['y'] for p in track])
tree=cKDTree(line)
sites=[(2,-1,40),(7,1,49),(3320,1,27),(6730,-1,24)]
def clearing(x,z,pad=0):
    for s,side,size in sites:
        u,_,v,a=frame(s)
        along=(x-u)*sin(a)-(z-v)*cos(a)
        across=((x-u)*cos(a)+(z-v)*sin(a))*side
        if abs(along)<size+pad and 6-pad<across<39+pad:return True
    return False

def landscape():
    samples=[point(i*step,sign*d)[::2] for sign in sides for d in (11.3,15.6) for i in range(0,n,2)]
    samples.extend(line[::3])
    for width,pitch in [(1120,12),(2080,39)]:
        for i in range(-width,width,pitch):
            for j in range(-width,width,pitch):
                if width>1120 and max(abs(i),abs(j))<1114:continue
                q=(490+i+rand(-.39,.39)*pitch,-332+j+rand(-.39,.39)*pitch)
                if tree.query(q)[0]>19:samples.append(q)
    pts=np.array(samples)
    dist,idx=tree.query(pts,100)
    d=dist[:,0];ix=idx[:,0]
    weights=1/(.4+dist)**3
    h=(weights*elevation[idx]).sum(axis=1)/weights.sum(axis=1)
    x,z=pts.T
    ridge=np.sin(x*.008+z*.003)+np.sin(z*.012-.004*x)+.52*np.cos(x*.023+.013*z)
    folds=np.sin(.035*x+.015*z)+np.cos(.039*z-.028*x)
    # Blend out the nearest-road approximation before the far skyline.
    # Otherwise the nearest hairpin imprints its height on distant hills.
    fade=np.clip((d-45)/280,0,1)
    fade=fade*fade*(3-2*fade)
    hills=85+28*np.sin(.004*x+.002*z)+24*np.cos(.005*z-.001*x)
    h=(1-fade)*h+fade*hills
    h+=np.clip((d-14)/105,0,1)*(ridge*17+folds*3)*(1-.78*fade)
    h+=np.clip((d-175)/830,0,1)*(78+17*np.cos(x*.004-z*.003))
    # A stable apron below the verges, also on the inside of tight turns.
    h[d<18]=elevation[ix[d<18]]
    for i,(u,v) in enumerate(pts):
        if clearing(u,v,4):h[i]=elevation[ix[i]]
    h-=.43
    tri=Delaunay(pts)
    colors=[rgb('39583d' if f<-.3 else '587245' if f<.9 else '758049') for f in ridge]
    mesh('04 | Höhenwald','Waldgrund','Meadow',np.column_stack((x,h,z)),tri.simplices[:,::-1],colors,smooth=True)
    return LinearNDInterpolator(tri,h)
ground=landscape()

# All four sites lie on level straights. Build in local road axes so
# steps, railings and spectators share a level foundation.
wood='643c2a';roof='953c2d';slate='323e43';glass='365468'
def stand(s,side,size):
    b=Batch()
    x,y,z,a=frame(s)
    def box(col,u,d,h,w,t,length):
        b.box(col,(d*side,h,-u),w,t,length)
    L=size-3
    box('83847d',0,20,-.94,15,2.4,2*L)
    for j in range(8):
        d=15+j*1.35;h=1+j*.68
        box(wood,0,d,h/2,1.36,h,2*L)
        box('b99061',0,d,h,1.37,.14,2*L)
        for u in range(1-L,L):
            if u%12==0 or rng.random()<.32:continue
            shirt=rng.choice([blue,white,coral,gold,'387a92','284050','86242a','fc812e'])
            box(shirt,u,d,h+.52,.44,.9,.51)
            box(rng.choice(['ab6242','f6b88b','754939']),u,d,h+1.12,.32,.34,.31)
            box(rng.choice([slate,wood,white,coral]),u,d-.056,h+1.31,.45,.14,.37)
    for u in range(1-L,L,6):
        box(blue,u,25.9,4.7,.3,9.4,.33)
        box(wood,u,19.7,9.38,14.4,.44,.35)
        box(steel,u,13.3,1.2,.1,2.4,.1)
    box(steel,0,13.3,2.24,.11,.13,2*L)
    box(slate,0,20,9.68,15,.38,2*L+.6)
    box(roof,0,19.9,9.96,15.4,.23,2*L+.9)
    box(coral,0,12.4,9.63,.37,.77,2*L+1)
    for u in (-L+1,0,L-1):
        box(steel,u,14,11.9,.095,4,.095)
        for j,c in enumerate(['161621',coral,gold]):
            box(c,u+1.1,14,13.6-.41*j,.061,.42,2.2)
    b.v=[(x+u*cos(a)-w*sin(a),y+v,z+w*cos(a)+u*sin(a))for u,v,w in b.v]
    b.done('05 | Publikum','Tribüne %d'%s,'Enamel')
for s,side,size in sites:
    if s!=7:stand(s,side,size)

# Timber pit building and clock gable facing the approach to the grid.
b=Batch()
b.post('8d8980',7,22,-.92,19,2.4,91)
b.post(white,7,23,4,14,8,88)
for h in (4.11,4.56,7.88):b.post(wood,7,23,h,14.38,.29,88.36)
for u in range(-33,49,8):
    b.post(wood,u,15.89,4,.38,8,.35)
    b.post(slate,u,15.9,2, .28,3.54,6.83)
    for j in range(6):b.post(steel,u,15.74,.77+j*.52,.11,.42,6.61)
    b.post(coral,u,15.69,3.52,.16,.55,6.81)
    for k in (-3,-1,1,3):
        b.post(wood,u+k,15.83,6.15,.42,3.41,.2)
        b.post(glass,u+k+.43,15.91,6.24,.22,1.85,1.41)
        b.post('87acb7',u+k+.43,15.76,6.85,.13,.54,1.42)
    b.post(wood,u,14.69,4.35,3.43,.34,8.05)
    for k in range(16):b.post(wood,u+k*.5-3.85,13.21,5,.15,1.16,.19)
b.post(wood,7,13.21,5.6,.24,.18,88.2)
for sign in sides:
    b.quad(roof,(23,14,39),(23+sign*9,7.8,39),(23+sign*9,7.8,-53),(23,14,-53))
    b.post(wood,7,23+sign*9,7.68,.22,.38,92)
for z in (37,-51):
    b.add([(16,8,z),(30,8,z),(23,14,z)],[(0,1,2)],wood)
    b.add([(17,8,z+.04),(29,8,z+.04),(23,13.2,z+.04)],[(0,1,2)],white)
    for dx in range(-5,6):
        h=5.8-.84*abs(dx)
        b.box(wood,(23+dx,8+h*.5,z+.1),.18,h,.22)
for side in sides:
    for j in range(2):
        b.post(glass,-37.21,23+side*3.68,2.14+j*3.96,4.52,2.55,.18)
        b.post(wood,-37.34,23+side*3.68,2.14+j*3.96,.21,2.68,.18)
        b.post(wood,-37.34,23+side*3.68,2.14+j*3.96,4.67,.17,.18)
for r,z,c in [(2.27,37.28,wood),(2.09,37.31,gold),(1.96,37.34,white)]:
    b.add([(23+r*cos(j*tau/48),9.78+r*sin(j*tau/48),z) for j in range(48)],[tuple(range(48))],c)
for i in range(12):
    a=tau*i/12
    b.box(blue,(23+1.7*cos(a),9.78+1.7*sin(a),37.38),.17,.23,.06)
for a,r in [(2.62,1.1),(.71,1.63)]:
    b.quad(blue,*[(23+j*cos(a)-k*sin(a),9.78+j*sin(a)+k*cos(a),37.45)
                 for j,k in [(-.14,-.095),(r,-.095),(r,.095),(-.14,.095)]])
b.post(blue,-37.33,23,4.08,12.66,1.36,.18)
lettering(b,'RENNLEITUNG',white,-37.45,23,4.1,9.4,.82)
b.done('06 | Boxengasse','Uhrenhaus','Enamel')

# Ribbon of wild grasses and yellow flowers along the forest floor.
# Mesh blocks are small enough for frustum culling on winding sections.
grass=random.Random(44)
for start in range(0,n,112):
    b=Batch()
    for i in range(start,min(n,start+112)):
        for side in sides:
            if i<58 or i>n-50 or grass.random()<.54:continue
            u=i*step+grass.random()
            x,_,z=point(u,side*grass.uniform(12.4,15.2))
            if clearing(x,z):continue
            y=float(ground(x,z))-.12
            length=grass.uniform(.48,1.14)
            for k in range(8):
                a=tau*k/8
                dx=cos(a);dz=sin(a)
                w=grass.uniform(.08,.27)
                t=length*grass.uniform(.53,1.25)
                col=grass.choice(['809341','728148','516636','6c863f'])
                b.add([(x-dz*w,y,z+dx*w),(x+dz*w,y,z-dx*w),(x+t*.61*dx,y+t,z+t*.61*dz)],[(0,1,2)],col)
                if grass.random()<.09:
                    b.box('f7bf3a',(x+t*.61*dx,y+t,z+t*.61*dz),.094,.12,.1)
    b.done('07 | Tannen','Waldrand %04d'%start,'Enamel')

# Spruce and fir crowns share linked meshes. Embed the base of every
# trunk in the exact triangulation, including on steep banks.
def fir(i):
    b=Batch()
    b.box('5c4333',(0,2.6,0),.43,7.6,.43)
    h=[16.1,12.4,21.5][i]
    for j in range(5):
        bottom=(.14+.15*j)*h;r=h*(.194-.034*j)
        ring=[]
        for k in range(10):
            a=k*tau/10+.77*j;t=r*rand(.83,1.14)*(.71 if k%2 else 1)
            ring.append((cos(a)*t,bottom+rand(-.48,.37),sin(a)*t))
        b.add(ring+[(0,bottom+h*(.26 if j==4 else .35),0)],[(k,10,(k+1)%10)for k in range(10)],
              ['365442','324d38','30443c'][i])
    return b.done('07 | Tannen','Tanne '+str(i),'Firs',True)
firs=[fir(i) for i in range(3)]
samples=np.random.default_rng(1971).uniform([-330,-1450],[1420,860],(32000,2))
close=np.array([point(rand(0,lap),rng.choice(sides)*rand(17.5,88))[::2] for i in range(10500)])
samples=np.vstack([close,samples])
heights=ground(samples)
distances,indices=tree.query(samples)
taken=set()
for j,(x,z) in enumerate(samples):
    key=(round(x/5.7),round(z/5.7));d=distances[j]
    if key in taken or d<17.5 or d>410 or clearing(x,z,7):continue
    s=step*indices[j]
    if d>92 and rng.random()<.68:continue
    if 3170<s<3640 and d<90 and x<track[indices[j]]['x']:continue
    if sin(.013*x+.55*cos(.034*z))+cos(.026*z+sin(.019*x))< -1.35:continue
    if 12<x<40 and 34<z<107:continue  # sight line to pit clock
    taken.add(key)
    proto=rng.choice(firs)
    if proto.get('used'):
        obj=bpy.data.objects.new(proto.name,proto.data)
        proto.users_collection[0].objects.link(obj)
    else:
        obj=proto;obj['used']=True
    obj.location=to_b((x,heights[j]-.36,z));obj.rotation_euler.z=rand(0,tau)
    f=rand(.72,1.37)
    obj.scale=(f,f,f)
print('Trees',len(taken),flush=True)

sun=bpy.data.lights.new('Sun','SUN');sun.energy=3
o=bpy.data.objects.new('Sun',sun);scene.collection.objects.link(o);o.rotation_euler=(.96,-.63,-.44)
cam=bpy.data.cameras.new('Waldgerade');cam.lens=27;cam.clip_end=3500
o=bpy.data.objects.new('Waldgerade view',cam);scene.collection.objects.link(o)
o.location=to_b(point(-26,-4,3))
o.rotation_euler=(Vector(to_b(point(34,0,5)))-o.location).to_track_quat('-Z','Y').to_euler()
scene.camera=o
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active;space.overlay.show_overlays=False
            space.shading.color_type='VERTEX';space.shading.show_cavity=True
            space.region_3d.view_distance=1390;space.region_3d.view_location=to_b((490,90,-344))
            space.region_3d.view_rotation=Vector((.4,.74,-1.21)).to_track_quat('-Z','Y')
            space.clip_end=6500
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/Schwarzwaldring.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/Schwarzwaldring.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
