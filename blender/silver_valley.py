"""Silver Valley Raceway. Run from the repository with Blender 4.3, scipy and node.
Game coordinates are in metres with altitude on Y. +s is the racing direction."""
from pathlib import Path
import sys, json, random, subprocess
from math import sin, cos, pi, tau
from mathutils import Vector
import bpy
import numpy as np
from scipy.spatial import cKDTree, Delaunay
from scipy.ndimage import map_coordinates
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'blender'))
data=json.loads(subprocess.check_output(['node',str(base/'tools/route.cjs'),'silver'],cwd=base))
track=data['track'];n=len(track);lap=data['length'];step=data['step']
portal,exit_s=[data['tunnels'][0][k]for k in ('start','end')]
bridge=(2700,3156)
randoms=random.Random(44)
rand=randoms.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='Silver Valley | Sierra Nevada'
scene.unit_settings.system='METRIC'
scene.world=bpy.data.worlds.new('Sierra sky')
scene.world.color=(.32,.52,.71)
scene.view_settings.view_transform='AgX'
from circuit_mesh import Batch,configure,mesh,point,frame,rgb,to_b,lettering
materials={}
def material(name,color=None):
    m=bpy.data.materials.new(name);m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    if color:
        m.diffuse_color=(*rgb(color),1)
        shader.inputs['Base Color'].default_value=m.diffuse_color
    else:
        source=m.node_tree.nodes.new('ShaderNodeVertexColor');source.layer_name='Col'
        m.node_tree.links.new(source.outputs['Color'],shader.inputs['Base Color'])
        if name=='Light':
            m.node_tree.links.new(source.outputs['Color'],shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value=2.1
    materials[name]=m
for tag in ['Steel','Light','Lining','Edging','Pines','Aspen','Rock','Sierra','Terrace','Ink']:material(tag)
material('Blacktop','555a60');material('Water','196781')
configure(data,materials)
white='f3f5ef';pearl='a8b7bc';grey='566974';dark='182530';navy='082234'
mint='0dd3b5';teal='007e82';gold='ffb32d';red='ed3c26';slate='374955'
sides=(-1,1)
def beam(b,c,u,v,width,depth=None):
    a=Vector(u);z=Vector(v);axis=(z-a).normalized()
    x=axis.cross(Vector((0,1,0)))
    if x.length<.0001:x=Vector((1,0,0))
    x.normalize();y=axis.cross(x)*((depth or width)*.5);x*=width*.5
    b.add([tuple(p+i*x+j*y)for p in (a,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],
         [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)
def bar(b,c,p,q,w,d=None):beam(b,c,point(*p),point(*q),w,d)
# The rubber, timing stripes and skid marks use continuously unwrapped lap UVs.
road=[];faces=[];uv=[];verge=[];rim=[];tint=[];apron=[]
for i in range(n+1):
    for j,d in enumerate([-7.127,0,7.127]):
        road.append(point(i*step,d));uv.append((j*.5,1-i/n))
    if i==n:break
    for j in [0,1]:
        k=i*3+j;faces.append((k,k+1,k+4,k+3))
    for sign in sides:
        for a,b,h,g,col in [(7.127,8.15,0,.033,white if i%2 else red),
                (8.15,10.45,.033,-.006,'00a599' if i*step>540 and i*step<lap-260 else '6b8690'),
                (10.45,12.4,-.006,-.28,'879293')]:
            k=len(verge)
            for ii,d,y in [(i,a,h),(i,b,g),(i+1,b,g),(i+1,a,h)]:
                verge.append(point(ii*step,sign*d,y))
                apron.append((.5+d*sign/14.254,1-ii/n));tint.append(rgb(col))
            rim.append((k,k+1,k+2,k+3) if sign>0 else (k+3,k+2,k+1,k))
mesh('01 | Circuit','Silver Asphalt','Blacktop',road,faces,uv=uv,smooth=True)
mesh('01 | Circuit','Valley Kerbs','Edging',verge,rim,tint,apron)

# Barriers and corner runoffs. The inside face corresponds to the collision line.
for start in range(0,n,108):
    b=Batch()
    for i in range(start,min(n,start+108)):
        s=i*step;t=s+step
        if portal<s+1<exit_s:continue
        for sign in sides:
            d=10.4*sign
            if bridge[0]<s+1<bridge[1] or s<330 or s>lap-219:
                c=navy if i%15<12 else teal
                b.strip(c,s,t,d,-.17,d,.98)
                b.strip(mint,s,t,d,.78,d,.89)
                b.strip(pearl,s,t,d,.98,d+sign*.52,.98)
                b.strip(grey,s,t,d+sign*.52,.98,d+sign*.52,-.65)
            else:
                for a,h,c in [(.14,.37,grey),(.37,.47,pearl),(.47,.67,slate),(.67,.81,pearl)]:
                    b.strip(c,s,t,d,a,d,h)
                if i%3==0:b.post(slate,s,d+sign*.16,.16,.17,1.32,.15)
                if i%8==0:
                    b.post(white,s,d+sign*.37,.55,.16,1.72,.13)
                    b.post(red,s,d+sign*.37,1.23,.177,.195,.16)
            if abs(track[i]['turnRate'])>.0042 and sign*track[i]['turnRate']<0:
                b.strip('bb976b',s,t,sign*11.7,-.19,sign*16,-.51)
                b.strip(teal if i%4 else white,s,t,sign*16,-.57,sign*16,1.05)
    b.done('02 | Barriers','Rail %04d'%start,'Terrace')
b=Batch()
for pos,side in [(712,-1),(1094,1),(1620,1),(1900,-1),(2200,1),(2455,-1),
                 (3308,-1),(3770,1),(4165,-1),(4458,1),(4830,-1),(5160,1),(5330,-1)]:
    for gap in [150,100,50]:
        if gap==150 and pos not in [712,1900,3308,4458]:continue
        s=pos-gap;d=side*11.62
        b.post(slate,s,d,1,.14,4.4,.15);b.post(white,s,d,2.38,2.58,1.56,.14)
        b.post(red,s-.074,d,1.73,2.56,.18,.036)
        lettering(b,str(gap),navy,s-.087,d,2.48,1.95 if gap>=100 else 1.49,.95)
    for s in range(pos-7,pos+67,17):
        d=side*11.64
        b.post(slate,s,d,1,.118,4.35,.17);b.post(navy,s,d,2.12,2.46,1.52,.17)
        for k in [-.55,.55]:
            for j in sides:
                b.quad(gold,*[point(s-.101,d+k-u*side,2.12+v*j)for u,v in
                     [(-.48,.615),(.045,.615),(.48,0),(-.045,0)]])
b.done('02 | Barriers','Turn markers','Steel')

# A twin-peak insignia on the start gantry and marshal bridges.
def peaks(b,s,d,h,r):
    for color,path in [(white,[(-1,-.38),(-.27,.45),(.02,.13),(-.09,-.02),(-.28,.162),(-.73,-.38)]),
       (mint,[(-.4,-.38),(.34,.52),(1.05,-.38),(.73,-.38),(.34,.169),(-.101,-.38)]),
       (white,[(.115,-.38),(.34,-.099),(.573,-.38)])]:
        pts=[point(s,d+x*r,h+y*r)for x,y in path]
        b.add(pts,[list(range(len(pts)))],color)
for s,name in [(31,'SILVER VALLEY'),(575,'APEX GARAGE'),(1780,'SUMMIT'),(3550,'VELOCITY'),(4984,'SILVER VALLEY')]:
    b=Batch();l=Batch()
    for side in sides:
        b.post(slate,s,11.31*side,3.54,.83,9.43,1.51)
        b.post(teal,s-.77,11.31*side,3.46,.63,7.1,.08)
        for j in range(6):
            b.post(white,s-.82,11.31*side,.44+j*.42,.63,.18,.024)
        bar(b,grey,(s,side*11.3,4.3),(s,side*8.6,6.45),.23,.38)
        peaks(l,s-.837,side*8.97,7,1.61)
    b.post(navy,s,0,6.99,23.72,2.52,1.57)
    for k in sides:b.post(teal,s-.798,0,7+k*1.16,23.73,.124,.05)
    if s==31:b.post('07121a',s-.42,0,5.08,4.4,1.14,.654)
    lettering(l,name,white,s-.844,0,7.02,min(13.45,len(name)*1.12),1.39,.175)
    b.done('01 | Circuit','Gantry '+name,'Steel')
    l.done('01 | Circuit','Wordmark '+name,'Ink')

# East pit lane and the elevated glazed hospitality gallery.
b=Batch();l=Batch()
b.post('535d65',50,22,-.27,23,.4,518)
b.post('bbbfb9',41,16.3,-.05,.23,.015,445)
for i in range(-10,18):
    s=i*11.7
    b.post('becacf',s,32,4.35,20,9.1,11.67)
    b.post('132937',s,21.92,2.52,.27,4.46,10.64)
    b.post('303e49',s,21.662,2.19,.25,3.98,9.619)
    for k in range(7):
        b.post('576470',s,21.521,.47+k*.491,.042,.049,9.6)
    b.post(navy,s,21.32,4.89,.83,1.25,11.6)
    b.post([teal,red,navy,gold][(i//2)%4],s,21.07,5.63,1.54,.25,11.68)
    b.post('183342',s,20.78,7.56,2.55,3.23,11.69)
    for k in range(5):
        row=s-4.68+k*2.34
        b.post('386476' if k%2 else '2b5066',row,19.46,7.81,.16,2.37,2.201)
        b.post('8ea8ae',row+1.09,19.31,7.75,.11,2.54,.076)
    b.post(white,s,21.88,9.47,6.41,.63,11.712)
    b.post(navy,s,20.42,6.17,4.62,.26,11.72)
    b.post(pearl,s,18.19,6.94,.08,.113,11.7)
    for k in [-4,0,4]:b.post(grey,s+k,18.19,6.43,.128,1.01,.128)
    # Reorient the type plane to face the grid.
    letter=Batch();lettering(letter,'%02d'%(i+11),white,0,0,0,1.67,.88)
    b.add([point(s+x,20.89,4.896+y)for x,y,z in letter.v],letter.f,white)
    for k in range(2):
        b.post(white,s-5.3+k*10.6,18.75,-.044,5.95,.042,.103)
    if i%2==0:
        b.post(slate,s,11.57,2.55,.105,6.14,.11)
        b.post(teal if i%4==0 else red,s+.91,11.57,4.55,.074,1.75,1.84)
        b.post(white,s+.31,11.57,4.55,.082,1.75,.188)
    # Pit fence with posts cantilevered inwards.
    for j in range(4):
        t=s-5.85+j*2.925
        b.post(pearl,t,10.74,2.13,.052,2.49,.064)
        bar(b,grey,(t,10.74,3.36),(t,11.43,4),.065)
    for k in [1.32,2.29,3.32]:b.post(grey,s,10.74,k,.04,.034,11.7)
b.done('03 | Paddock','Pit garages','Steel')

# Grandstand, canopy ribs, rising rows of seats and spectators.
b=Batch();crowd=Batch()
b.post('8e938f',38,-31,-.42,40,.51,339)
for m in range(-4,8):
    s=m*21.6
    for j in range(12):
        d=-16.93-j*1.14;h=2.03+j*.643
        b.post('77848c',s,d,h*.5-1.11,1.158,h+2.75,21.615)
        b.post(teal if (j//4+m)%3 else '475e76',s,d,h+.46,.58,.64,20.1)
        for k in range(25):
            if randoms.random()<.23:continue
            u=s-9.62+k*.806
            shade=randoms.choice(['b9d1db','2c3a52','e03125','295371','10ad9c','fab123','c6d9db','223e54'])
            y=h+rand(1.047,1.389)
            crowd.quad(shade,point(u-.276,d+.23,h+.46),point(u+.276,d+.23,h+.46),
                       point(u+.185,d+.16,y),point(u-.185,d+.16,y))
            crowd.quad(randoms.choice(['e1ba95','674334','deb58c','d0c0af']),point(u-.111,d+.162,y),point(u+.111,d+.162,y),
                       point(u+.106,d+.13,y+.248),point(u-.106,d+.13,y+.248))
    for k in [-10.54,0]:
        bar(b,pearl,(s+k,-29,.2),(s+k,-32,17.4),.62)
        bar(b,white,(s+k,-32,17.4),(s+k,-14.5,13.43),.25)
        bar(b,white,(s+k,-32,17.4),(s+k,-25,12.9),.164)
        bar(b,slate,(s+k,-32,12.15),(s+k,-13.7,13.16),.32,.56)
    b.strip('e8e9df',s-10.81,s+10.81,-34,12.09,-13.49,13.25)
    b.post(navy,s,-13.52,13.12,.32,.94,21.61)
    b.post(mint,s,-13.34,12.948,.088,.173,21.61)
    b.post('253544',s,-15.86,1.34,.813,3.34,21.64)
    for q in range(5):
        d=-11.48;u=s-10.79+q*4.32
        b.post(grey,u,d,2.33,.102,5.8,.121)
        bar(b,slate,(u,d,5.21),(u,-12.15,5.92),.122)
    for y in [2.4,4.93]:b.post(pearl,s,-11.48,y,.043,.039,21.63)
    for j in range(3):
        q=s-7.2+j*7.2
        l.post(white,q,-13.97,12.78,.42,.108,4.45)
b.done('03 | Paddock','West grandstand','Steel')
crowd.done('03 | Paddock','Supporters','Terrace')
l.done('03 | Paddock','Luminaire stand','Light')

# A sculpted timing tower with twin scarlet fins, sky lounge and antenna.
b=Batch();l=Batch()
for k in sides:
    bar(b,red,(209+k*7,27,-1),(223+k*4,25,48),3.22,2.14)
    bar(b,'b33224',(237+k*6,39,-1),(223+k*4,25,48),1.83)
    for i in range(6):
        h=i*5
        bar(b,pearl,(210+k*6.92+h*.281,27,h+1),(237+k*5.9-(h+6)*.31,39-(h+6)*.29,h+5),.44)
b.post(navy,222,28,17,7.9,37,8.4)
for h in range(6,31,3):
    b.post('98acb5',222,23.91,h,.76,.345,8.68)
for h,w in [(32,10.9),(36,12.57),(40,13.5)]:
    b.post('123146',221,24,h+1.71,w*1.91,3.68,w*2.06)
    b.post(white,221,24,h,w*2.16,.83,w*2.29)
    b.post(teal,221,24,h-.47,w*2.097,.24,w*2.18)
    for i in range(-5,6):
        b.post('3d6374',221+i*w*.179,24-w*.96,h+1.93,.36,2.72,w*.18)
        b.post(pearl,221+i*w*.179,24-w*.968,h+1.91,.191,3.26,.092)
        b.post(pearl,221-w*1.041,24+i*w*.181,h+1.89,.09,3.26,.191)
b.post(navy,221,24,44.22,29.3,1.58,31.12)
b.post(white,221,24,45.21,29.97,.41,31.74)
b.post(red,221,24,45.62,30.23,.47,32.01)
lettering(l,'SILVER VALLEY',white,205.32,24,44.23,14.06,1.07,.15)
b.post(white,224,24,53,.308,16.21,.308)
l.post(red,224,24,61.25,.62,.65,.62)
b.done('03 | Paddock','Race control','Steel')
l.done('03 | Paddock','Tower fascia','Ink')

# Silver Lake suspension bridge. Two towers, three cable spans, vertical hangers.
b=Batch();l=Batch()
cinnabar='e64226';oxide='98312a';sunset='ff773f'
bs,be=bridge
for i in range(bs,be,4):
    b.strip(slate,i,i+4,-11.78,-.27,11.78,-.27)
    for k in sides:
        b.strip(oxide,i,i+4,k*11.79,-.23,k*11.79,-2.14)
        b.strip(cinnabar,i,i+4,k*11.81,-.38,k*11.81,-.16)
        b.strip(cinnabar,i,i+4,k*11.81,-2.22,k*11.81,-1.89)
        b.strip(pearl,i,i+4,k*10.51,1.42,k*10.51,1.51)
        b.post(navy,i,k*10.51,1.21,.081,.54,.097)
        bar(b,cinnabar,(i,k*11.83,-.35),(i+2,k*11.83,-2),.2)
        bar(b,cinnabar,(i+2,k*11.83,-2),(i+4,k*11.83,-.35),.2)
    if i%16==0:b.post(slate,i,0,-1.39,23.44,1.21,.76)
# Concrete abutments and the four cable anchorages on shore.
for s,end in [(bs,-1),(be,1)]:
    b.post('827c73',s+end*2,0,-13.1,34,25.61,8.2)
    for k in sides:
        d=13.7*k
        b.post('a69d91',s+end*2.9,d,.21,4.78,4.94,7.23)
        b.post('d2c7af',s+end*2.9,d,2.77,4.99,.29,7.38)
        b.post(oxide,s-end*.79,d,1.94,1.91,1.16,.33)
        b.post(navy,s+end*2.9,11.27*k,1.43,.2,1.86,6.53)
        b.post(mint,s+end*2.9,11.15*k,2.18,.08,.19,6.52)
        for j in range(4):
            b.post(white,s+end*(.92+j*1.35),11.14*k,1.28,.09,.75,.22)
for s in (2784,3072):
    b.post('858782',s,0,-39.4,36,8.35,15.2)
    b.post(oxide,s,0,-3.37,30,3.8,7.23)
    for k in sides:
        d=13.91*k
        b.post('777471',s,d,-24.94,7.8,45,9.7)
        b.post('bdb6a9',s,d,-8.84,8.1,2.1,10.4)
        b.post(cinnabar,s,d,31,3.83,71.8,4.9)
        for j in sides:
            b.post(oxide,s+j*2.37,d,31,2.21,70,.51)
            b.post(sunset,s+j*2.62,d,31,.37,70,.12)
        for h in [4.1,22.9,42.5,61.3]:
            b.post(oxide,s,d,h,4.37,.91,5.22)
        b.post(sunset,s,d,65.34,4.15,1.25,5.11)
        l.post('ff3714',s,d,67.1,.71,.67,.67)
    for h in [17.6,39.6,61]:
        b.post(cinnabar,s,0,h,27.7,2.48,4.16)
        for k in sides:
            b.post(oxide,s+2.118*k,0,h,24.2,1.54,.15)
            for i in range(-5,6):
                bar(b,cinnabar,(s+2.25*k,2.11*i-1.08,h-.74),(s+2.25*k,2.11*i+1.08,h+.74),.23)
        b.post(sunset,s,0,h-1.13,27.1,.19,4.6)
    for k in sides:
        for h in [17.6,39.6,61]:
            bar(b,cinnabar,(s,k*12.6,h-6.9),(s,k*5.87,h),1.83,2.44)
    peaks(l,s-2.42,0,17.6,1.97)
for a,e,y0,y1,sag in [(bs,2784,1.9,65,6),(2784,3072,65,65,58),(3072,be,65,1.9,6)]:
    def cable(s):
        u=(s-a)/(e-a)
        return y0+(y1-y0)*u-sag*4*u*(1-u)
    for k in sides:
        d=13.7*k
        for i in range(a,e,4):
            bar(b,cinnabar,(i,d,cable(i)),(i+4,d,cable(i+4)),.71)
            if (i-a)%8==4:
                bar(b,oxide,(i,d,cable(i)),(i,d,-.57),.138)
                b.post(slate,i,d,cable(i),.83,.85,.39)
                b.post(cinnabar,i,k*12.42,-.49,3.05,.41,.42)
        for s in range(a+10,e,32):
            b.post(grey,s,k*11.52,4.29,.129,9.1,.129)
            bar(b,pearl,(s,k*11.52,8.83),(s,k*9.41,9.2),.105)
            l.post(white,s,k*9.34,9.21,.68,.175,.42)
b.done('04 | Silver Lake','Sierra suspension bridge','Steel')
l.done('04 | Silver Lake','Luminaire bridge','Light')

# Echo Rock: a pitched concrete bore under an unbroken granite ridge.
b=Batch();l=Batch();face=Batch();rock=Batch()
profile=[(-11,-.54),(-11,4.97),(-10.74,5.8),(-9.45,7.15),(-8.14,7.8),
         (8.14,7.8),(9.45,7.15),(10.74,5.8),(11,4.97),(11,-.54)]
for s in range(portal,exit_s,4):
    for j,((d,h),(x,y))in enumerate(zip(profile,profile[1:])):
        b.strip('818282' if j in [0,8] else '494e54',s,s+4,d,h,x,y)
    for k in sides:
        b.strip(pearl,s,s+4,10.43*k,-.05,10.43*k,1.04)
        b.strip(navy,s,s+4,10.928*k,1.9,10.928*k,2.72)
        b.strip(mint,s,s+4,10.917*k,2.65,10.917*k,2.78)
        b.strip(slate,s,s+4,k*6.3,7.66,k*7.27,7.66)
        b.post(grey,s,10.91*k,3.43,.124,4.56,.105)
        if (s-portal)%8==0:
            l.strip('ffe2aa',s+.64,s+2.17,k*6.56,7.6,k*7.08,7.6)
            l.post(mint,s,10.373*k,.73,.11,.14,1.33)
        if (s-portal)%32==16:
            b.post('fa7225',s,10.72*k,2,.412,1.644,1.193)
            l.post('e9fff0',s,10.62*k,3.27,.53,.42,1.21)
for side,s in [(-1,portal),(1,exit_s)]:
    for k in sides:
        face.post('b4aba2',s,13.55*k,4.5,5.13,12.41,3.1)
        face.post(teal,s+1.585*side,11.76*k,4.51,1.46,10.04,.18)
        for j in range(6):
            face.post(gold,s+1.72*side,11.76*k,.59+j*.76,1.38,.323,.114)
        bar(face,pearl,(s,k*11.4,4.85),(s,k*8,8.37),.71,2.32)
    face.post('b5ada4',s,0,9.39,33,3.2,3.19)
    face.post(navy,s+side*1.63,0,9.34,24.063,2.54,.16)
    if side<0:
        lettering(l,'ECHO ROCK',white,s-1.744,0,9.33,12.61,1.435,.18)
        for k in sides:peaks(l,s-1.77,k*9,9.41,1.7)
        for d in [-5,0,5]:
            face.post('101e28',s-1.056,d,7.025,1.59,1.27,.36)
            for k in sides:
                bar(l,mint,(s-1.268,d,6.67),(s-1.268,d+k*.361,7.03),.124)
            l.post(mint,s-1.268,d,7.09,.135,.78,.134)
# End caps are open below the soffit. The ground mesh lies below the road.
prev=None
for i in range(51):
    s=portal+4*i
    amp=sin(i*pi/50)**.65
    row=[]
    for j,(d,y)in enumerate([(-91,-19),(-56,12),(-33,23),(-23,21),(-16,19),
          (-11,17),(0,19),(11,16),(16,17),(23,19),(36,12),(67,5),(88,-18)]):
        row.append(point(s,d+rand(-2.2,2.2),y+rand(-2.5,2.2)+amp*(42+18*sin(i*.27+j*.31))+6*sin(j*1.54+i*.38)*amp))
    if prev:
        for j in range(len(row)-1):rock.quad('927664',prev[j],prev[j+1],row[j+1],row[j])
    if i in (0,50):
        for j in range(1,len(row)-2):
            def base_pt(k):return point(s,[-90,-69,-38,-24,-15,-11,0,11,15,24,41,68,88][k],9.8 if 4<=k<=8 else -4)
            rock.quad('a98468',base_pt(j),base_pt(j+1),row[j+1],row[j])
        for k in sides:
            rock.quad('826d5e',point(s,k*14.9,10),point(s,k*14.9,-6),point(s,k*25,-6),point(s,k*25,1))
            face.post('8d8376',s,16.3*k,2.4,1.3,9.5,4.2)
    prev=row
# Split granite outcrops around the cuts at both portals.
geology=random.Random(632).uniform
for s,sign in [(portal,-1),(exit_s,1)]:
    for side in sides:
        for i in range(32):
            d=geology(21,51);t=geology(-3,15)
            half=min(d-16,geology(2.6,7.6))
            height=geology(7,18)*max(.31,1.-t*.047)
            verts=[]
            for level,size in [(-9,1.3),(.69*height,1.),(height,.64)]:
                for j in range(6):
                    a=tau*j/6
                    w=half*size*geology(.77,1.2)
                    verts.append(point(s+sign*(t+w*cos(a)-.36*level),
                                       side*max(16.1,d+w*sin(a)),level+geology(-1,1)))
            faces=[(q+j,q+(j+1)%6,q+6+(j+1)%6,q+6+j)for q in (0,6)for j in range(6)]
            faces.append(tuple(range(12,18)))
            rock.add(verts,faces,['776966','968076','897c6c','a9927f'][i%4])
b.done('05 | Echo Rock','Echo lining','Lining')
l.done('05 | Echo Rock','Luminaire Echo Rock','Light')
face.done('05 | Echo Rock','Tunnel gates','Steel')
rock.done('05 | Echo Rock','Echo Ridge','Rock')

# Triangulated terrain with conforming verges and a basin below the bridge.
print('Building Sierra',flush=True)
rng=np.random.default_rng(9071)
field=rng.normal(size=(441,441))
def noise(x,z,scale):
    return map_coordinates(field,[(x+1840)/scale,(z+1840)/scale],order=1,mode='wrap')
def smooth(x):
    v=np.clip(x,0,1)
    return v*v*(3-2*v)
path=np.asarray([[p['x'],p['z']] for p in track]);ys=np.array([p['y']for p in track])
tree=cKDTree(path);coarse=cKDTree(path[::17])
def ground(v):
    x,z=v.T
    gap,idx=tree.query(v);d,k=coarse.query(v,k=7)
    w=(d+13)**-2.8
    blend=(ys[::17][k]*w).sum(1)/w.sum(1)
    h=ys[idx]+(blend-ys[idx])*smooth((gap-18)/64)
    fold=noise(x,z,114)
    out=np.hypot((x-562)/742,(z+103)/799)
    rough=2.8*noise(x,z,22)+1.4*noise(x,z,8)
    relief=rough+9*noise(x,z,61)+(0.18+.155*fold)*np.minimum(250,gap)
    relief+=(77+41*fold+16*noise(x,z,45))*smooth((out-.67)/.55)*smooth(gap/145)
    h+=relief*smooth((gap-14)/41)
    pad=smooth((104-abs(x))/33)*smooth((343-abs(z))/63)
    h=h*(1-pad)-.83
    # Uneven shoreline radiating from the two main spans. Keep the
    # crossing clear all the way down to the piers and abutments.
    lake=np.hypot((x-1325)/648,(z+4+36*np.sin((x-1180)*.009))/223)
    edges=(.084*noise(x,z,74)+.031*noise(x,z,19))*smooth(abs(x-1180)/86)
    adjacent=(1-smooth((np.abs(x-1180)-19)/143))*smooth((230-np.abs(z))/46)
    water=np.maximum(adjacent,smooth((1.28+edges-lake)/.47)*smooth((gap-15)/48))
    h=h*(1-water)+(-32+rough)*water
    h[gap<13]=np.minimum(h[gap<13],ys[idx[gap<13]]-.76)
    return h
def grid(x1,x2,z1,z2,pitch):
    tiles=np.mgrid[x1:x2:pitch,z1:z2:pitch].reshape(2,-1).T
    return tiles+rng.uniform(-pitch*.32,pitch*.32,tiles.shape)
near=grid(-270,1530,-1050,900,11)
near=near[tree.query(near)[0]>18]
far=grid(-870,2160,-1580,1420,30)
far=far[(far[:,0]<-260)|(far[:,0]>1520)|(far[:,1]<-1040)|(far[:,1]>890)]
far=far[np.linalg.norm(far-[565,-109],axis=1)<1400]
bands=[np.asarray([point(step*i,d)[::2] for i in range(0,n,3)])for d in [-14,-8,0,8,14]]
pts=np.vstack([near,far,*bands])
tri=Delaunay(pts)
h=ground(pts)
terrain=np.column_stack([pts[:,0],h,pts[:,1]])
def tones(x,z,y):
    low=np.asarray(rgb('b8a05f'));dry=np.asarray(rgb('c29568'));high=np.asarray(rgb('87796a'))
    t=smooth(.41+.51*noise(x,z,84))[:,None]
    crags=smooth((y-86)/101+.32*noise(x,z,51))[:,None]
    return (low+(dry-low)*t)*(1-crags)+high*crags
mesh('06 | Watershed','High meadows','Sierra',terrain,tri.simplices[:,::-1].tolist(),
     tones(pts[:,0],pts[:,1],h),smooth=True)
lake=[(532,-8.2,-371),(2120,-8.2,-371),(2120,-8.2,361),(532,-8.2,361)]
mesh('06 | Watershed','Silver Lake','Water',lake,[(3,2,1,0)],uv=[(0,0),(1,0),(1,1),(0,1)])
# Distinct layered ridges: broken granite and a higher, pale, jagged skyline.
na,nr=565,49
a,r=np.meshgrid(np.arange(na)*tau/na,np.linspace(0,1,nr))
radius=1320+r*1380+9*rng.random(a.shape)
x=565+radius*np.cos(a);z=-109+radius*np.sin(a)
ridge=np.abs(np.sin(11*a+.38*np.sin(51*a)+2.4*r))
spurs=smooth(np.sin(31*a-3*r+.61*np.sin(a*7)))
peak=(1-np.minimum(1,np.abs(r-.54)*1.95))**.61
fissure=np.minimum(1,np.abs(noise(x,z,169)))
y=83+peak*(399+95*spurs+87*np.sin(7*a+.7)-146*ridge+106*(1-fissure))
y+=48*noise(x,z,119)+21*noise(x,z,42)+9*noise(x,z,14)
y[0,:]=-165;y[-1,:]=-190
mount=np.stack([x,y,z],axis=-1).reshape(-1,3)
faces=[]
for j in range(nr-1):
    for i in range(na):
        o=j*na+i;u=j*na+(i+1)%na
        faces.append((o,u,u+na,o+na))
mesh('06 | Watershed','Sawtooth Peaks','Sierra',mount,faces,
     tones(mount[:,0],mount[:,2],mount[:,1]),smooth=True)

# Linked trees: actual crowns in the Blender source, spatially batched by pack.cjs.
def pine(i):
    b=Batch()
    b.box('59432f',(0,2.1,0),.43,6.6,.43)
    h=[16.1,12.4,19.5][i]
    for j in range(6):
        base_y=(.143+.122*j)*h;r=h*(.198-.027*j)
        ring=[]
        for k in range(12):
            a=k*tau/12+.8*j;t=r*rand(.83,1.14)*(.71 if k%2 else 1)
            ring.append((cos(a)*t,base_y+rand(-.48,.37),sin(a)*t))
        b.add(ring+[(0,base_y+h*(.25 if j==5 else .33),0)],[(i,12,(i+1)%12)for i in range(12)],
              ['365442','2e4931','30443c'][i])
    return b.done('07 | Woodland','Ponderosa '+str(i),'Pines',True)
leaf=random.Random(372).uniform
def aspen(i):
    b=Batch()
    b.box('b6aba0',(0,2.1,0),.294,5.25,.285)
    for k in range(6):
        angle=k*2.39
        dr=1.6 if k<5 else 0
        x=dr*cos(angle);z=dr*sin(angle);y=5.1+k*.72
        r=rand(1.38,2.27)
        beam(b,'67503c',(0,2.74+.23*k,0),(x,y,z),.14)
        # Irregular overlapping crowns with brighter outer leaves and
        # lower, drooping shoots. Reuse these meshes for every grove.
        shade=rand(.74,1.03)
        color=rgb(['e09b29','e7bf46','b95116'][i])
        for j in range(5):
            a=angle+j*tau/5
            w=r*leaf(.43,.78)
            cx=x+.61*r*cos(a);cz=z+.61*r*sin(a)
            cy=y+leaf(-.42,.51)*r
            if j==4:cx,cy,cz,w=x,y+.52*r,z,r*.84
            vs=[]
            for offset,width in [(-.68,.74),(.21,1),(.89,.68)]:
                for m in range(6):
                    t=m*tau/6+offset*.53
                    radius=w*width*leaf(.64,1.32)
                    vs.append((cx+cos(t)*radius,cy+(offset+leaf(-.28,.28))*w,cz+sin(t)*radius))
            vs.extend([(cx,cy-1.09*w,cz),(cx,cy+1.23*w,cz)])
            fs=[(q+j,q+6+j,q+6+(j+1)%6,q+(j+1)%6)for j in range(6)for q in (0,6)]
            fs.extend((j,(j+1)%6,18)for j in range(6))
            fs.extend((12+j,19,12+(j+1)%6)for j in range(6))
            scale=shade*leaf(.59,1.14)
            b.add(vs,fs,tuple(c*scale for c in color))
    return b.done('07 | Woodland','Quaking aspen '+str(i),'Aspen',True)
pines=[pine(i)for i in range(3)]
trees=[aspen(i)for i in range(3)]
def place(proto,x,y,z):
    if proto.get('used'):
        obj=bpy.data.objects.new(proto.name,proto.data)
        proto.users_collection[0].objects.link(obj)
    else:
        obj=proto;obj['used']=True
    obj.location=to_b((x,y-.45,z));obj.rotation_euler.z=rand(0,tau)
    f=rand(.65,1.29);obj.scale=(f,f,f)
samples=rng.uniform([-291,-1027],[1720,850],(39700,2))
smp=np.array([point(rand(0,lap),randoms.choice(sides)*rand(18,80))[::2]for i in range(3300)])
samples=np.vstack([smp,samples])
from scipy.interpolate import LinearNDInterpolator
heights=LinearNDInterpolator(tri,h)(samples)
distances,indices=tree.query(samples)
taken=set()
for j,(x,z) in enumerate(samples):
    key=(round(x/6.5),round(z/6.5))
    s=step*indices[j];d=distances[j]
    if key in taken or d<18.9 or d>386 or not np.isfinite(heights[j]) or heights[j]<-6:continue
    if abs(x)<75 and abs(z)<305:continue
    if portal-20<s<exit_s+20 and d<64:continue
    if bs-28<s<be+24 and d<44:continue
    grove=sin(.019*x+.7*cos(.034*z))+cos(.026*z+sin(.019*x))
    lakeside=1010<x<1640 and abs(z)<430
    if grove<-.44 or (d>53 and randoms.random()>.54) or (d>121 and not lakeside and randoms.random()>.48):continue
    taken.add(key)
    options=trees if d<125 and (sin(.043*x)+cos(.047*z)>.68 or randoms.random()<.067) else pines
    place(randoms.choice(options),x,heights[j],z)
print('Trees',len(taken),flush=True)
light=bpy.data.lights.new('Sun','SUN');light.energy=3
o=bpy.data.objects.new('Sun',light);scene.collection.objects.link(o);o.rotation_euler=(.57,-.56,-.44)
camera=bpy.data.cameras.new('Reservoir');camera.lens=33
o=bpy.data.objects.new('Silver Lake overview',camera);scene.collection.objects.link(o)
o.location=to_b((968,139,-224));o.rotation_euler=(Vector(to_b((1181,43,-17)))-o.location).to_track_quat('-Z','Y').to_euler()
scene.camera=o
scene.render.resolution_x=1600;scene.render.resolution_y=900
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active;space.overlay.show_overlays=False
            space.shading.color_type='VERTEX';space.shading.show_cavity=True
            space.region_3d.view_distance=1390;space.region_3d.view_location=to_b((590,18,-100))
            space.region_3d.view_rotation=Vector((.4,.74,-1.21)).to_track_quat('-Z','Y')
            space.clip_end=6500
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/SilverValley.blend'),compress=True)
# Include lightweight copies of the three crown prototypes only in the
# runtime library. The editable file keeps its normal full-detail forest.
for i,tree in enumerate(trees):
    obj=bpy.data.objects.new('DistantAspen'+str(i),tree.data.copy())
    scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    dec=obj.modifiers.new('Far canopy','DECIMATE');dec.ratio=.105
    bpy.ops.object.modifier_apply(modifier=dec.name)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/SilverValley.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
