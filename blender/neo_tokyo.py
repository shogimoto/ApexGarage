"""Model the fictional Neo Tokyo street circuit, using the game's surveyed centreline."""
from pathlib import Path
import bpy, json, math, sys, random, subprocess
from math import sin, cos, pi, tau
from mathutils import Vector
from scipy.spatial import cKDTree
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'blender'))
from circuit_mesh import Batch,configure,mesh,point,frame,rgb,to_b

data=json.loads(subprocess.check_output(['node',str(base/'tools/route.cjs'),'tokyo'],cwd=base))
track=data['track'];n=len(track);lap=data['length'];step=data['step']
portal,exit_s=(data['tunnels'][0][k] for k in ('start','end'))
rng=random.Random(818)
rand=rng.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='Neo Tokyo | Midnight Loop'
scene.unit_settings.system='METRIC'
scene.world=bpy.data.worlds.new('Tokyo Bay')
scene.world.color=(.009,.013,.043)
scene.view_settings.view_transform='AgX'
materials={}
configure(data,materials)
atlas=base/'build/tokyo.png'
atlas.parent.mkdir(exist_ok=True)
subprocess.run(['python3',str(base/'blender/tokyo_type.py'),str(atlas)],check=True)
for name in ['Road','Kerb','Works','Skyline','Light','Screen','Harbour','Lining']:
    m=materials[name]=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color=(*rgb('232637' if name=='Road' else '12203d'),1)
    shader.inputs['Base Color'].default_value=m.diffuse_color
    shader.inputs['Roughness'].default_value=.22 if name=='Road' else .5
    if name in ['Road','Harbour']:continue
    nodes=m.node_tree.nodes
    if name=='Screen':
        node=nodes.new('ShaderNodeTexImage')
        node.image=bpy.data.images.load(str(atlas));node.image.pack()
    else:
        node=nodes.new('ShaderNodeVertexColor');node.layer_name='Col'
    m.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
    if name in ['Screen','Light']:
        m.node_tree.links.new(node.outputs['Color'],shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=2.8

def bar(b,col,start,end,w):
    a=Vector(start);z=Vector(end);t=(z-a).normalized()
    x=t.cross(Vector((0,1,0) if abs(t.y)<.9 else (0,0,1))).normalized()*(w*.5)
    y=t.cross(x)
    v=[tuple(p+u*x+k*y) for p in (a,z) for u,k in [(-1,-1),(-1,1),(1,1),(1,-1)]]
    b.add(v,[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],col)

# Quads carry UVs and the corresponding mean light colour for reflection captures.
class Signs(Batch):
    def __init__(self):
        super().__init__();self.uv=[]
    def panel(self,idx,centre,w,h,a):
        x,y,z=centre
        if idx<16:
            u=idx%4*512;v=idx//4*160;du=512;dv=160
        else:u=(idx-16)*128;v=640;du=128;dv=512
        col=['ff3189','51fbff','ed46ff','4e76ff','ff6b40','22ffd4'][idx%6]
        self.quad(col,*[(x+dx*w*cos(a),y+dy*h,z+dx*w*sin(a)) for dx,dy in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]])
        self.uv.extend([((u+2+dx*(du-4))/2048,1-(v+2+dy*(dv-4))/1152) for dx,dy in [(0,1),(1,1),(1,0),(0,0)]])
    def export(self,name):
        if self.v:mesh('06 Typography','Ads '+name,'Screen',self.v,self.f,self.c,self.uv)

pink='ff1876';cyan='1bdcff';white='deefff';amber='ff993f';violet='854bff'
navy='17223c';slate='404e69';steel='a5bcdf'
def bridge(s):return 1250<s<2340
def tunnel(s):return portal<=s<=exit_s
def district(s):
    if s<340 or s>3520:return pink,cyan
    if bridge(s):return cyan,'8175ff'
    if s<1250:return amber,'ff4673'
    return violet,'ff459e'

# Segmented deck, impact barriers, raised lane dividers, LED strips and exit chevrons.
road=[];faces=[];uv=[]
verge=[];rim=[];tint=[];apron=[]
for i in range(n+1):
    for j,d in enumerate([-7.127,0,7.127]):
        road.append(point(i*step,d));uv.append((j*.5,1-i/n))
    if i==n:break
    for j in [0,1]:
        k=i*3+j;faces.append((k,k+1,k+4,k+3))
    for sign in (-1,1):
        col=district(i*step)[int(sign>0)] if i%4<2 else 'bfcadd'
        for d,h,u,v,c in [(7.127,0,8.15,.032,col),(8.15,.032,10.48,0,'46516a')]:
            k=len(verge)
            for ii,dd,hh in [(i,d,h),(i,u,v),(i+1,u,v),(i+1,d,h)]:
                verge.append(point(ii*step,sign*dd,hh))
                apron.append((.5+dd*sign/14.254,1-ii/n));tint.append(rgb(c))
            rim.append((k,k+1,k+2,k+3) if sign>0 else (k+3,k+2,k+1,k))
mesh('01 Circuit','Expressway','Road',road,faces,uv=uv,smooth=True)
mesh('01 Circuit','Apron','Kerb',verge,rim,tint,apron)

for start in range(0,n,135):
    b=Batch();glow=Batch()
    for i in range(start,min(n,start+135)):
        s=i*step;t=s+step
        p=track[i]
        for side in (-1,1):
            d=10.4*side;col=district(s)[int(side>0)]
            b.strip('494f68' if i%3 else '646b80',s,t,d,-.05,d,1.08)
            b.strip('91a5bd',s,t,d,1.08,side*10.99,1.08)
            if i%6!=0:glow.strip(col,s,t,side*10.36,.74,side*10.36,.87)
            if tunnel(s+1):continue
            if i%4==0:b.post(slate,s,10.79*side,1.42,.09,.75,.1)
            b.strip(steel,s,t,10.72*side,1.66,10.72*side,1.73)
            b.strip(navy,s,t,side*10.99,1.08,side*10.99,-1.45)
            if p['turnRate']*side<-.008 and i%4==0:
                # Floating corner arrows, angled into the approach.
                a=frame(s)[3]+side*.71
                x,y,z=point(s,side*11.41,2.52)
                b.box(navy,(x,y,z),1.98,1.55,.14,a)
                b.post(slate,s,side*11.41,1.18,.12,2.32,.1)
                def arrow(u,h):return x-u*side*cos(a)-.082*sin(a),y+h,z-u*side*sin(a)+.082*cos(a)
                for k in (-1,1):glow.quad('ffce39',arrow(-.78,k*.64),arrow(-.14,k*.64),arrow(.65,0),arrow(.01,0))
            if i%14==0:
                b.post(slate,s,side*11.18,3.98,.17,8.8,.17)
                b.post(steel,s,side*9.39,8.31,3.7,.14,.12)
                b.post(navy,s,side*7.66,8.26,1.63,.18,.61)
                glow.post('ffe1a3' if 340<s<1250 else 'cdf5ff',s,side*7.66,8.13,1.54,.12,.58)
                glow.post(col,s,side*11.04,5.25,.075,4.21,.1)
        if i%3==0:
            b.strip('303a55',s,t+2*step,-10.97,-1.45,10.97,-1.45)
        if i%17==0 and p['y']>1.3:
            b.post(slate,s,0,-p['y']*.5-3,4.7,p['y']+4,2.8)
            b.post(slate,s,0,-1.76,18,1.12,2.79)
    b.done('01 Circuit','Walls '+str(start),'Works')
    glow.done('01 Circuit','Ribbon '+str(start),'Light')

# Minato road tunnel. Ceiling height and portal positions also drive the audio bus.
b=Batch();glow=Batch()
for j,s in enumerate(range(portal,exit_s,2)):
    t=s+2
    b.strip('485978' if j%4 else '273751',s,t,-10.7,6.4,10.7,6.4)
    for side in [-1,1]:
        for h,k,col in [(1.07,2.62,'7886a0'),(2.62,3.19,'134480'),(3.19,6.4,'657696')]:
            b.strip(col,s,t,10.7*side,h,10.7*side,k)
        glow.strip(cyan,s,t,10.68*side,2.65,10.68*side,2.75)
        glow.strip(violet,s,t,10.68*side,5.2,10.68*side,5.34)
        if j%4==0:
            b.post(navy,s,10.56*side,3.72,.24,5.22,.31)
            glow.post(white,s,side*5,6.3,4.66,.14,.46)
            glow.post(cyan,s,10.39*side,4.28,.13,2.95,.23)
b.done('02 Minato','Tunnel lining','Lining')
glow.done('02 Minato','Neon tunnel','Light')
b=Batch();glow=Batch();ads=Signs()
for s in (portal,exit_s):
    b.post(slate,s,0,8.13,31,3.48,1.47)
    b.post(navy,s,0,7.87,23,2.68,1.55)
    for k in (-1,1):
        b.post(slate,s,k*13,2.45,4.6,8,1.52)
        glow.post(cyan,s-.84,k*10.79,3.31,.27,6.35,.17)
    glow.post(cyan,s-.84,0,6.54,21.8,.27,.15)
    if s==portal:ads.panel(3,point(s-.84,0,8.17),11.2,2.69,frame(s)[3])
for s in range(portal+10,exit_s,20):
    b.post(navy,s,0,8.48,26,3.53,23)
    for k in (-1,1):b.post(navy,s,k*12.44,3.02,2.36,8.5,23)
b.done('02 Minato','Minato portals','Works')
glow.done('02 Minato','Neon portals','Light')
ads.export('Minato')

# H-shaped pylons on the bay expressway, with paired fans of load-bearing cables.
b=Batch();glow=Batch()
for s in (1570,1890):
    for side in (-1,1):
        a=frame(s)[3]
        b.post(slate,s,side*13.9,24,4.35,116,6.6)
        b.post(steel,s,side*13.9,42,4.12,78,6.82)
        glow.post(cyan,s-3.49,side*13.9,40,1.08,82,.12)
        glow.post(pink,s+3.49,side*13.9,40,1.08,82,.12)
        glow.post('ff334a',s,side*13.9,82.64,1.36,1.25,1.36)
        for k in (-1,1):
            for j in range(13):
                foot=s+(23+10*j)*k
                p=point(s,side*13.7,34+j*3.61);q=point(foot,side*11.74,.22)
                bar(glow,('b4e8ff' if j%3 else '438fff'),p,q,.205)
                b.post(slate,foot,side*11.65,-.22,1.68,1.73,1.08)
    for h in (18,68,79):
        b.post(steel,s,0,h,27,3,4)
        glow.post('eefcff',s-2.09,0,h-.84,25,.32,.13)
    for k in (-1,1):
        bar(b,steel,point(s,k*12,9.3),point(s,k*4,18),1.85)
        bar(b,steel,point(s,k*12,68),point(s,-k*12,79),1.42)
b.done('03 Bay bridge','Shiosai bridge','Works')
glow.done('03 Bay bridge','Neon cables','Light')
# Continuous dark harbour and embankments.
mesh('03 Bay bridge','Water','Harbour',[(-1100,-6,-1500),(2100,-6,-1500),(2100,-6,1700),(-1100,-6,1700)],[(0,3,2,1)])
b=Batch()
b.box('17243d',(-182,-5,-135),1450,8,1860)
b.box('262e47',(540,-4,-169),14,9,1750)
b.box('252337',(1090,-5,50),320,8,1750)
for i in range(-65,76):
    b.box(slate,(546,-2,i*11),13,6,2.1)
b.done('03 Bay bridge','Seawall','Works')

# The giant illuminated observation wheel on the opposite quay faces the bridge.
b=Batch();glow=Batch()
def rim(i,r,dx=0):
    a=tau*i/64
    return (915+dx,75+sin(a)*r,364+cos(a)*r)
for i in range(64):
    color=rng.choice([pink,violet,cyan,white])
    for r in [63,67]:
        bar(glow,cyan if r==63 else pink,rim(i,r),rim(i+1,r),.82)
    bar(b,steel,rim(i,63),rim(i+1,67),.36)
    if i%2==0:
        bar(glow,color,rim(i,5),rim(i,63),.21)
        b.box(navy,rim(i,67),4.8,4,4.8)
        glow.box(color,rim(i,67),5,1.7,5)
for k in [-1,1]:
    for v in [-1,1]:bar(b,steel,(915+11*k,-5,364+34*v),rim(0,0,k*7),3.7)
glow.box(pink,rim(0,0),16,10,10)
b.done('04 Landmarks','Harbour wheel','Works')
glow.done('04 Landmarks','Neon wheel','Light')

# Slender red and ivory lattice tower beyond the start straight.
b=Batch();glow=Batch()
tx,tz=14,-405
def corner(i,h,r):
    return tx+r*[-1,1,1,-1][i%4],h,tz+r*[-1,-1,1,1][i%4]
levels=[(-3,34),(20,26),(43,20),(64,15),(83,11),(105,8),(125,7),(148,5),(163,4),(180,3),(199,2),(211,1.1),(225,.28)]
for j,((h,r),(k,u)) in enumerate(zip(levels,levels[1:])):
    c='ff471a' if j<5 or j%2==0 else 'ffe3c7'
    for i in range(4):
        bar(glow,c,corner(i,h,r),corner(i,k,u),max(.51,r*.092))
        bar(glow,c,corner(i,h,r),corner(i+1,h,r),max(.51,r*.052))
        for v in (-1,1):bar(glow,c,corner(i,h,r),corner(i+v,k,u),max(.25,r*.026))
for h,r in [(82,32),(160,17)]:
    b.box(navy,(tx,h,tz),r,10,r)
    for dy,col in [(-5,'ff521c'),(-1,'ffffd8'),(2,'ffae46'),(5,'ff3326')]:
        glow.box(col,(tx,h+dy,tz),r+.9,1.3,r+.9)
glow.box(pink,(tx,226,tz),2.65,2.65,2.65)
b.done('04 Landmarks','Radio tower decks','Works')
glow.done('04 Landmarks','Neon lattice','Light')

# Street wall. Split the silhouette with rooftop plant, setbacks and signal beacons.
sky=Batch();concrete=Batch();night=Batch();ads=Signs()
glass=['548ab7','7aaacc','6e69b4','ba92ad','7395cb','73a3ac','b3ad9a','97a2ce']
def block(x,z,w,d,h,accent=None):
    if not accent:accent=rng.choice([pink,cyan,amber,violet,white])
    tint=rng.choice(glass)
    sky.box(tint,(x,h/2-1.6,z),w,h+3.2,d)
    concrete.box(navy,(x,h+.35,z),w+.21,.71,d+.21)
    concrete.box(slate,(x-w*.1,h+1.6,z+d*.1),w*.56,2.6,d*.46)
    if rng.random()<.54:
        night.box(accent,(x,h-.82,z),w+.33,.48,d+.33)
    if h>73:
        concrete.box(steel,(x,h+7,z),.4,11,.4)
        night.box('ff2449',(x,h+12.6,z),1.13,1.23,1.13)
        if rng.random()<.6:
            for a in (-1,1):night.box(accent,(x+a*w*.49,h*.58,z+d/2+.1),.59,h*.84,.24)
    if h>50 and rng.random()<.52:
        for i in range(17,int(h),18):concrete.box('354769',(x,i,z),w+.67,1.17,d+.67)

distance=cKDTree([(p['x'],p['z']) for p in track])
# Clear sight lines for the bridge, the lattice tower and the shopfronts on both sides.
for x0 in range(-465,1330,44):
    for z0 in range(-929,901,44):
        if 545<x0<970:continue
        if abs(x0)<94 and -460<z0<180:continue
        x=x0+rand(-2,2);z=z0+rand(-2,2)
        near,i=distance.query((x,z))
        if near>530 or near<39 or (near>160 and rng.random()<.46):continue
        if math.hypot(x-915,z-364)<85:continue
        if abs(x-tx)<80 and abs(z-tz)<79:continue
        if -480<z<-194 and abs(x)<50:continue
        w=rand(21,37);d=rand(20,36)
        h=rand(24,104) if near<140 else rand(32,161)
        if rng.random()<.08:h*=1.53
        block(x,z,w,d,h)
        if near<120:
            p=track[i]
            dx,dz=(p['x']-x)/w,(p['z']-z)/d
            if abs(dx)>abs(dz):
                a=-math.copysign(pi/2,dx);u,v=math.copysign(w*.5+.52,dx),0
            else:
                a=0 if dz>0 else pi;u,v=0,math.copysign(d*.5+.52,dz)
            ads.panel(rng.randrange(4,16),(x+u,rand(10,min(41,h-5)),z+v),min(w,d)*.91,7,a)
# Landmark avenue: low shop canopies, backlit upper stories and projecting vertical signs.
for side in [-1,1]:
    for j in range(17):
        z=106-j*23
        setback=rand(16.2,19.5)
        x=side*setback
        c=(pink if side<0 else cyan) if j%3 else rng.choice([white,violet,amber])
        h=rand(24,84)
        if j>12:h*=.66
        if j==16 and side>0:continue
        block(x+side*12,z,24,22.2,h,c)
        if j<14:block(side*67,z,31,20,rand(64,156))
        concrete.box(navy,(x-side*.36,4.6,z),1.2,9.5,22.4)
        concrete.box(slate,(x-side*1.23,4.92,z),3.6,.6,22.4)
        night.box(c,(x-side*3,4.83,z),.16,.31,22.3)
        for k in range(7):
            concrete.box('60809c',(x-side*1.07,2,z-9+k*3),.25,3.8,2.73)
            night.box('ffd89b' if j%2 else 'b4eafa',(x-side*1.24,2.49,z-9+k*3),.11,1.52,2.69)
        ads.panel(rng.randrange(4,16),(x-side*1.02,7.53,z),21.9,4.53,side*pi/2)
        idx=(j*7+(1 if side>0 else 0))%16
        signH=rand(10,18);py=signH*.5+5.73
        concrete.box(navy,(x-side*2.39,py,z+6),3.65,signH+.38,.64)
        ads.panel(idx+16,(x-side*2.39,py,z+6.34),3.4,signH,0)
        if j%3!=1:
            ads.panel(rng.randrange(4,16),(x-side*.58,min(h-5,rand(19,31)),z),21.3,8.48,side*pi/2)
        for k in (-1,1):night.box(c,(x-side*.31,h*.49+4,z+10.78*k),.65,h*.84,.36)

sky.done('05 Skyline','Tower blocks','Skyline')
concrete.done('05 Skyline','City details','Works')
night.done('05 Skyline','Neon crown','Light')
ads.export('Chuo')

# Station crossings, advertising totems and expressway gantries.
b=Batch();glow=Batch();ads=Signs()
for s in [153,754,1124,2798,3340,3640]:
    b.post(slate,s,0,9.3,36,1.3,6.8)
    b.post(navy,s,0,11.86,36,4,6.3)
    for k in (-1,1):
        b.post(slate,s,13.63*k,3.8,1.85,10.6,4)
        b.post('6085a2',s,0,11.86,35.88,2.81,6.41)
        glow.post(cyan,s,0,9.53,36,.22,6.88)
        glow.post(pink,s,0,13.88,36,.24,6.83)
        for x in range(-16,17,2):b.post(navy,s+3.26*k,x,11.81,.12,3,.13)
    ads.panel(15 if s==153 else rng.randrange(4,16),point(s-3.59,0,11.79),14,4.2,frame(s)[3])
for s in range(365,3590,31):
    if bridge(s) or tunnel(s) or abs(track[round(s/step)]['turnRate'])>.018:continue
    for side in (-1,1):
        d=side*14.77
        if rng.random()<.23:continue
        b.post(navy,s,d,7.23,3.3,15.4,1.21)
        ads.panel(16+rng.randrange(16),point(s-.66,d,8.31),3.14,12.81,frame(s)[3])
        glow.post(cyan if side>0 else pink,s,d,14.99,3.46,.17,1.42)
for s,idx in [(31,0),(452,2),(931,1),(1298,1),(2213,11),(2719,2),(3186,11),(3527,10)]:
    start=s==31
    for k in (-1,1):
        b.post(slate,s,11.62*k,3.29,.94,10.05,1)
        glow.post(pink if k<0 else cyan,s-.54,11.62*k,4.28,.37,8.19,.13)
    b.post(navy,s,0,7.58,24.34,3.83,1.29)
    glow.post(cyan,s-.67,0,9.43,24.34,.14,.12)
    glow.post(pink,s-.67,0,5.79,24.34,.12,.12)
    ads.panel(idx,point(s-.72,0,7.58),15 if start else 11.6,3.35,frame(s)[3])
    if start:b.post('090f1d',s-.38,0,5.11,4.45,1.19,.83)
    for k in (-1,1):
        for j in range(3):
            x=k*(8.18+.91*j)
            glow.quad(pink if k<0 else cyan,point(s-.71,x-.4,6.39),point(s-.71,x+.11,6.39),point(s-.71,x+.88,8.82),point(s-.71,x+.37,8.82))
b.done('07 Crossings','Crossings and gantries','Works')
glow.done('07 Crossings','Neon gantries','Light')
ads.export('Loop')
for name,pos,look in [('Night grid',(-2,3.8,19),(0,4,-83)),('Shiosai',(902,132,-80),(746,45,165)),('Circuit',(1390,1120,940),(310,0,-12))]:
    cam=bpy.data.cameras.new(name);cam.lens=29
    o=bpy.data.objects.new(name,cam);scene.collection.objects.link(o)
    o.location=to_b(pos);o.rotation_euler=(Vector(to_b(look))-o.location).to_track_quat('-Z','Y').to_euler()
    if name=='Night grid':scene.camera=o
light=bpy.data.lights.new('Moon','SUN');light.energy=1.1;light.color=(.5,.7,1)
o=bpy.data.objects.new('Moon',light);scene.collection.objects.link(o);o.rotation_euler=(.3,-.56,.86)
scene.render.resolution_x=1600;scene.render.resolution_y=900
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/NeoTokyo.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/NeoTokyo.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
