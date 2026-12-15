"""Generate Passo Nero. Run in Blender 4.3 with numpy, scipy and node available."""
from pathlib import Path
import math, json, random, subprocess, time
from math import sin,cos,pi,tau,sqrt,exp
from collections import defaultdict
import bpy
import numpy as np
from scipy.spatial import cKDTree,Delaunay
from scipy.ndimage import map_coordinates
from mathutils import Vector

base=Path(__file__).resolve().parents[1]
data=json.loads(subprocess.check_output(['node',str(base/'tools/route.cjs'),'nero'],cwd=base))
track=data['track']; n=len(track); lap=data['length']; step=lap/n
rng=random.Random(8227)
rand=rng.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='Passo Nero | Alpi italiane'
scene.unit_settings.system='METRIC'
scene.world=bpy.data.worlds.new('Alpine sky')
scene.world.color=(.31,.43,.58)
scene.view_settings.view_transform='AgX'
materials={}
groups={}
def mat(name,color):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*color,1)
    if name in ['Alpine','Highland','Edging','Granite','Bore','Forest','Emissive']:
        node=m.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Col'
        m.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
        if name=='Emissive':
            m.node_tree.links.new(node.outputs['Color'],shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value=3
    materials[name]=m
for name in ['Alpine','Highland','Edging','Granite','Forest','Bore','Emissive']:mat(name,(1,1,1))
mat('Blacktop',(.13,.135,.15));mat('Lago',(.026,.245,.31))
def collection(title):
    if title not in groups:
        c=bpy.data.collections.new(title);scene.collection.children.link(c);groups[title]=c
    return groups[title]

# Geometry routines use game XYZ (Y is altitude); Blender is Z-up.
def to_b(p):return (p[0],-p[2],p[1])
def rgb(code):
    if not isinstance(code,str):return code
    return tuple((int(code[i:i+2],16)/255)**2.2 for i in [0,2,4])
def mesh(group,name,matname,verts,faces,colors=None,uv=None,smooth=False):
    m=bpy.data.meshes.new(name)
    m.from_pydata([to_b(v) for v in verts],[],faces)
    m.materials.append(materials[matname])
    if colors is not None:
        col=m.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
        rgba=np.ones((len(verts),4),'f');rgba[:,:3]=np.asarray(colors)
        col.data.foreach_set('color',rgba.ravel())
    if uv is not None:
        layer=m.uv_layers.new(name='Lap')
        ids=np.empty(len(m.loops),dtype='i');m.loops.foreach_get('vertex_index',ids)
        layer.data.foreach_set('uv',np.asarray(uv,'f')[ids].ravel())
    m.polygons.foreach_set('use_smooth',np.full(len(faces),smooth,dtype=bool))
    m.update()
    obj=bpy.data.objects.new(name,m)
    collection(group).objects.link(obj)
    return obj

def frame(s):
    f=s/step;i=math.floor(f);t=f-i;p=track[i%n];q=track[(i+1)%n]
    def at(k):return p[k]+(q[k]-p[k])*t
    a=p['a']+math.remainder(q['a']-p['a'],tau)*t
    return at('x'),at('y'),at('z'),a
def point(s,d=0,h=0):
    x,y,z,a=frame(s)
    return (x+d*cos(a),y+h,z+d*sin(a))

class Batch:
    def __init__(self):self.v=[];self.f=[];self.c=[]
    def add(self,vs,fs,col):
        start=len(self.v)
        self.v.extend(vs);self.f.extend(tuple(start+i for i in f) for f in fs)
        self.c.extend([rgb(col)]*len(vs))
    def quad(self,col,*v):self.add(v,[(0,1,2,3)],col)
    def box(self,col,origin,w,h,d,a=0):
        x,y,z=origin
        cs=cos(a);sn=sin(a)
        v=[(x+u*cs-t*sn,y+r,z+t*cs+u*sn) for r in [-h/2,h/2] for u,t in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
        self.add(v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],col)
    def post(self,col,s,d,h,w,t,depth):
        self.box(col,point(s,d,h),w,t,depth,frame(s)[3])
    def strip(self,col,s,t,d,h,u,k):
        self.quad(col,point(s,d,h),point(s,u,k),point(t,u,k),point(t,d,h))
    def done(self,group,name,material='Alpine',smooth=False):
        if self.v:return mesh(group,name,material,self.v,self.f,self.c,smooth=smooth)

fontfile=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
font=bpy.data.fonts.load(str(fontfile)) if fontfile.exists() else None
def lettering(batch,label,col,s,d,h,w,t,slant=0):
    curve=bpy.data.curves.new('Type','FONT')
    curve.body=label;curve.resolution_u=3;curve.shear=slant
    if font:curve.font=font
    obj=bpy.data.objects.new('Lettering',curve);scene.collection.objects.link(obj)
    ev=obj.evaluated_get(bpy.context.evaluated_depsgraph_get());m=ev.to_mesh()
    arr=np.array([v.co[:] for v in m.vertices]);lo=arr.min(0);hi=arr.max(0)
    pts=[point(s,d+w*((x-lo[0])/(hi[0]-lo[0])-.5),h+t*((y-lo[1])/(hi[1]-lo[1])-.5)) for x,y,z in arr]
    batch.add(pts,[p.vertices[:] for p in m.polygons],col)
    ev.to_mesh_clear();bpy.data.objects.remove(obj,do_unlink=True);bpy.data.curves.remove(curve)

# Lap UVs stay continuous through the seam; red/white kerbs are two metres per slab.
road=[];faces=[];uv=[]
verge=[];rim=[];tint=[];apron=[]
for i in range(n+1):
    for j,d in enumerate([-7.127,0,7.127]):
        road.append(point(i*step,d));uv.append((j*.5,1-i/n))
    if i==n:break
    for j in [0,1]:
        k=i*3+j;faces.append((k,k+1,k+4,k+3))
    for sign in (-1,1):
        for j,(d,h,u,v,col) in enumerate([(7.127,0,8.15,.036,'c52622' if i%2 else 'fff6ed'),(8.15,.036,10.45,0,'999893'),(10.45,0,11.65,-.22,'666669')]):
            k=len(verge)
            for ii,dd,hh in [(i,d,h),(i,u,v),(i+1,u,v),(i+1,d,h)]:
                verge.append(point(ii*step,sign*dd,hh))
                apron.append((.5+dd*sign/14.254,1-ii/n));tint.append(rgb(col))
            rim.append((k,k+1,k+2,k+3) if sign>0 else (k+3,k+2,k+1,k))
mesh('01 Circuit','Nero Asphalt','Blacktop',road,faces,uv=uv,smooth=True)
mesh('01 Circuit','Cordoli','Edging',verge,rim,tint,apron)

def tunnel_at(s,extra=0):return any(t['start']-extra<=s<=t['end']+extra for t in data['tunnels'])
def bridge_at(s):return 1840<s<2224
# Repeated rails, roadside markers and striped chevron panels.
navy='152331';silver='b0bbc3';white='ecf1ee';gold='fbb721';red='ca3024';green='0b815f'
for start in range(0,n,98):
    b=Batch()
    for i in range(start,min(n,start+98)):
        s=i*step; t=s+step
        if tunnel_at(s+1):continue
        bridge=bridge_at(s)
        for side in (-1,1):
            if bridge or s<123 or s>lap-90:
                col=white if (i//3)%3 else red
                b.strip(col,s,t,side*10.4,-.17,side*10.4,1.04)
                b.strip('878d94',s,t,side*10.4,1.04,side*10.92,1.04)
                if bridge:b.strip('72767c',s,t,side*10.92,1.04,side*10.92,-1.27)
                if i%2==0:b.post(navy,s,side*10.62,1.29,.063,.5,.062)
                b.strip(silver,s,t,side*10.62,1.49,side*10.62,1.56)
            else:
                for a,c,col in [(.22,.38,'53616b'),(.38,.47,'c2ccd1'),(.47,.59,'717e8c'),(.59,.72,'4a5a68'),(.72,.79,'ced3d7')]:
                    b.strip(col,s,t,side*10.42,a,side*10.42,c)
                if i%2==0:b.post('4c535d',s,side*10.58,.26,.16,1.13,.14)
                if i%9==0:
                    b.post(white,s,side*10.68,.56,.165,1.55,.16)
                    b.post(navy,s,side*10.68,1.13,.18,.28,.18)
                    b.post(red if side==1 else white,s-.097,side*10.68,1.15,.13,.11,.015)
    b.done('02 Rails','Safety %04d'%start)
b=Batch()
for s0,side in [(255,-1),(670,1),(1072,-1),(1750,-1),(2040,1),(2770,-1),(3160,1),(3450,-1),(3645,1),(3792,-1)]:
    for s in range(s0-28,s0+37,16):
        d=side*11.37
        b.post(navy,s,d,1,.11,3.8,.12)
        b.post(white,s,d,2.4,2.42,1.57,.14)
        b.post(navy,s-.092,d,2.4,2.32,1.46,.06)
        for u in [-.54,.54]:
            for v in [-1,1]:
                def q(x,y):return point(s-.13,d+u-x*side,2.4+y*v)
                b.quad(gold,q(-.48,.65),q(-.035,.65),q(.48,0),q(.035,0))
for s0 in [253,663,1067,1726,2770,3160,3440,3774]:
    for k in [100,50]:
        s=s0-k;d=-11.2
        b.post(navy,s,d,.8,.14,3.4,.15);b.post(white,s,d,2.2,2.4,1.4,.11)
        lettering(b,str(k),navy,s-.075,d,2.22,1.95 if k==100 else 1.35,.93)
b.done('02 Rails','Brake boards')

# Grid gantry, signal housings and Italian tricolour.
b=Batch()
for d in (-10.9,10.9):
    b.post(navy,31,d,3.64,.76,8.4,.96)
    b.post(red,30.49,d,3.82,.38,7.45,.07)
b.post(navy,31,0,6.99,22.72,2.52,1.38)
b.post('0a121b',30.53,0,5.08,4.35,1.09,.6)
for i,col in enumerate((green,white,red)):
    b.post(col,30.27,(i-1)*7.52,5.82,7.52,.11,.04)
lettering(b,'PASSO NERO',white,30.26,0,7.04,13.87,1.49,.18)
for sign in [-1,1]:
    for k in range(3):
        q=sign*9.15+(k-1)*.52
        b.quad([green,white,red][k],*[point(30.255,q+d,h) for d,h in [(-.39,6.26),(.012,6.26),(.39,7.77),(-.012,7.77)]])
for s in range(-82,120,14):
    for side in [-1,1]:
        b.post('434e5e',s,side*11.72,3.15,.095,7.1,.11)
        b.post([red,white,green,navy][(s//14)%4],s+.9,side*11.72,5.6,.06,2.03,1.82)
b.done('01 Circuit','Portale')

# The arched stone viaduct carries the summit descent over Lago Nero.
b=Batch()
for i in range(1840,2224,4):
    b.strip('504e51',i,i+4,-10.65,-.21,10.65,-.21)
for s in range(1840,2225,32):
    for side in [-1,1]:
        d=side*8.15
        h=frame(s)[1]+25
        # Taper the pylons out to reinforced stone footings.
        for u in (-1,1):
            b.quad('8a857a',point(s-2.6,d+2.55*u,-1),point(s+2.6,d+2.55*u,-1),
                   point(s+5.25,d+4.4*u,-h),point(s-5.25,d+4.4*u,-h))
            b.quad('6a6964',point(s+2.6*u,d-2.55,-1),point(s+2.6*u,d+2.55,-1),
                   point(s+5.25*u,d+4.4,-h),point(s+5.25*u,d-4.4,-h))
        b.post('514d46',s,d,-17,6.12,.75,6.05)
        b.post('48484a',s,d,-h+23,9.43,13.4,11.06)
        if side==1:
            for depth in (26,74,119):
                b.post('787771',s,0,-depth,14,2.1,4.5)
            b.post('636462',s,0,-h+22,18,8,7.61)
        if s==2224:continue
        for j in range(16):
            p=j*pi/16;q=(j+1)*pi/16
            u=s+16-14*cos(p);v=s+16-14*cos(q)
            a=-17+14*sin(p);c=-17+14*sin(q)
            for w in [-2,2]:
                b.quad('958d83',point(u,d+w,-1),point(u,d+w,a),point(v,d+w,c),point(v,d+w,-1))
                b.quad('c0b9a7',point(u,d+w*1.01,a+.83),point(u,d+w*1.01,a),point(v,d+w*1.01,c),point(v,d+w*1.01,c+.83))
            b.quad('514b45',point(u,d-2,a),point(u,d+2,a),point(v,d+2,c),point(v,d-2,c))
b.done('03 Viadotto','Viadotto del Lago')

# Distinct bores with recessed lamps, masonry ribs, drainage ledges and portal relief.
for index,t in enumerate(data['tunnels']):
    start,end=t['start'],t['end']
    w=t['width']/2;h=t['height'];spring=3.45
    def arch(j,r=0):
        a=j*pi/18
        return (-(w+r)*cos(a),spring+(h-spring+r)*sin(a))
    b=Batch();neon=Batch();rock=Batch();facade=Batch()
    lamp='ffd480' if index==0 else 'cdf3ff'
    band=gold if index==0 else '2ecece'
    for s in range(start,end,4):
        for j in range(18):
            b.strip('494748' if (s-start)%16 else '555357',s,s+4,*arch(j),*arch(j+1))
        if (s-start)%16==0:
            for j in range(18):
                b.strip('292a30',s,s+.255,*arch(j,-.07),*arch(j+1,-.07))
        for side in (-1,1):
            d=side*w
            b.strip('67696d',s,s+4,d,-.2,d,spring)
            b.strip('333945',s,s+4,d*.995,0,d*.995,.84)
            b.strip('a7aaa6',s,s+4,d*.997,.84,d*.997,2.52)
            b.strip(band,s,s+4,d*.992,1.14,d*.992,1.43)
            b.strip(navy,s,s+4,d*.989,1.43,d*.989,1.51)
            b.strip('36383c',s,s+4,d*.996,2.98,d*.996,3.37)
            b.strip('b4b5ac',s,s+4,10.4*side,0,10.4*side,.29)
            b.strip('989892',s,s+4,10.4*side,.29,d,.29)
            if (s-start)%8==0:
                b.post(navy,s+1,side*4.2,h-.62,.68,.17,3.75)
                neon.post(lamp,s+1,side*4.2,h-.74,.46,.085,3.45)
                neon.post(lamp,s,d*.983,.61,.09,.19,.54)
            if (s-start)%48==12:
                b.post('262932',s,d*.988,1.69,.13,2.87,1.97)
                b.post('166544',s,d*.977,1.55,.09,2.51,1.74)
                neon.post('52fc99',s,d*.971,2.91,.12,.32,1.27)
    for s,sign in [(start,1),(end,-1)]:
        for j in range(18):
            a,c=arch(j);u,k=arch(j+1)
            facade.quad('797371',point(s,a,c),point(s,u,k),point(s,u,13.43),point(s,a,13.43))
            facade.strip('c0beb4',s-sign*1.3,s,*arch(j),*arch(j+1))
            facade.strip('8c8a83',s-sign*1.3,s,*arch(j,1),*arch(j+1,1))
            facade.quad('d4d1c7' if j%2==0 else 'aeada8',*[point(s-sign*1.3,*arch(q,r)) for q,r in [(j,0),(j,1),(j+1,1),(j+1,0)]])
        for side in (-1,1):
            facade.post('868481',s,14.4*side,5,7,16.9,1.26)
            facade.post('c8c0b5',s-sign*.8,11.44*side,1.2,1.08,4.52,1.05)
            for k in range(4):facade.post(gold if k%2 else navy,s-sign*1.36,11.44*side,.42+k*.54,1.06,.54,.08)
            for k in range(8):
                size=rand(5,10)
                rock.box('676860',point(s+sign*rand(-3,4),side*rand(20,29),rand(0,7)),size,rand(10,22),size,rand(-.45,.53))
        facade.post('535357',s,0,13.57,36.4,.57,1.72)
        facade.post(navy,s-sign*.27,0,11.47,18.86,2.76,.64)
        if sign==1:
            lettering(facade,t['name'].upper(),white,s-.68,0,11.75,16.71,1.02)
            lettering(facade,str(end-start)+' m',band,s-.68,0,10.64,4,.65)
            for side in [-1,1]:
                d=side*5.2
                neon.post('4bf887',s-1.42,d,9.98,.14,.77,.1)
                for k in [-1,1]:
                    neon.quad('4bf887',*[point(s-1.47,d+u*k,v) for u,v in [(0,9.48),(.47,9.99),(.47,10.19),(0,9.74)]])
    # A rock shell follows the bore above its high point. All vertices stay
    # outside the internal arch, even where the tunnel curves at its mouth.
    prev=None
    for s in range(start,end+1,4):
        f=sin(pi*(s-start)/(end-start))**.45
        row=[point(s,d,alt+rand(-2,2)+f*rand(3,10)) for d,alt in [(-40,-31),(-31,5),(-22,19),(-14,21),(-5,22),(4,24),(15,19),(23,16),(33,4),(40,-31)]]
        if prev:
            for k in range(len(row)-1):rock.quad('807f76',prev[k],prev[k+1],row[k+1],row[k])
        else:first=row
        prev=row
    for s,row in [(start,first),(end,prev)]:
        for k in range(2,7):
            rock.quad('777671',row[k],row[k+1],point(s,[-14,-5,4,15,23][k-2],12.9),point(s,[-22,-14,-5,4,15][k-2],12.9))
    b.done('04 Gallerie',t['name'],'Bore')
    neon.done('04 Gallerie','Luminaires '+str(index),'Emissive')
    facade.done('04 Gallerie','Portal '+str(index))
    rock.done('04 Gallerie','Outcrop '+str(index),'Granite')

# A triangulated valley with a narrow, road-conforming relief band. The lake
# fills only the lower basin. Further ridges are modelled in successive rings.
print('Building valley',flush=True)
xs=np.array([p['x'] for p in track]);zs=np.array([p['z'] for p in track]);ys=np.array([p['y'] for p in track])
path=np.stack([xs,zs],axis=1);tree=cKDTree(path)
coarse=cKDTree(path[::19]);random_field=np.random.default_rng(1284).normal(size=(384,384))
def noise(x,z,period):
    return map_coordinates(random_field,np.stack([(x+1703)/period,(z+1721)/period]),order=1,mode='wrap')
def sat(x):return np.clip(x,0,1)
def smooth(x):
    t=sat(x);return t*t*(3-2*t)
def ground(x,z):
    pairs=np.column_stack([x,z]);dist,id=tree.query(pairs)
    ds,ii=coarse.query(pairs,k=6);weights=1/(ds+9.)**2.5
    blend=(ys[::19][ii]*weights).sum(1)/weights.sum(1)
    s=id*step
    val=ys[id]+(blend-ys[id])*smooth((dist-14)/63)
    # Descend below the bridge even on the center line.
    # A smooth valley, independent of discontinuities in nearest-road index.
    gorge=path[round(1906/step):round(2153/step)]
    bank=cKDTree(gorge).query(pairs)[0]
    width=40+smooth((dist-8)/95)*(88+11*noise(x,z,41))
    viaduct=1-smooth((bank-17)/width)
    viaduct*=smooth((s-1840)/34)*smooth((2224-s)/36)
    # Fade the gorge into the catchment well before another branch of road.
    viaduct=np.maximum(viaduct,(1-smooth((bank-17)/width))*smooth((dist-17)/58))
    lake=((x-354)/287)**2+((z+49)/246)**2
    basin=smooth((1.45-lake)/.66)*smooth((dist-15)/48)
    relief=4.2*noise(x,z,56)+2.4*noise(x,z,21)+1.4*noise(x,z,7)
    spurs=(.42+.2*noise(x,z,95))*sat((x-325)/342-z/490+.42)
    outer=np.sqrt(((x-345)/530)**2+((z+47)/660)**2)
    hill=smooth((dist-12)/42)*(relief+spurs*np.minimum(66,dist-12))
    hill+=smooth((dist-14)/200)*smooth((outer-.62)/.54)*(68+54*noise(x,z,145)+14*noise(x,z,38))
    # A flat apron for the starting village.
    town=smooth((105-abs(x))/35)*smooth((228-abs(z))/81)
    val=(val+hill)*(1-town)
    val=val*(1-basin)-28*basin
    val=val*(1-viaduct)-28*viaduct+(relief*1.41+4*noise(x,z,13))*viaduct*(1-viaduct)*4
    return val-.67-smooth((22-dist)/11)*.19
rg=np.random.default_rng(4319)
def grid(width,height,spacing):
    q=np.mgrid[345-width:345+width:spacing,-55-height:-55+height:spacing].reshape(2,-1).T
    return q+rg.uniform(-spacing*.32,spacing*.32,q.shape)
a=grid(585,711,10)
a=a[tree.query(a)[0]>16]
f=grid(888,894,22)
f=f[(abs(f[:,0]-345)>582)|(abs(f[:,1]+55)>707)]
f=f[np.linalg.norm(f-[345,-55],axis=1)<831]
a=a[np.linalg.norm(a-[345,-55],axis=1)<830]
bands=[np.asarray([point(i*step,d)[::2] for i in range(0,n,3)]) for d in (-12,12,-16,16)]
ang=np.linspace(0,tau,281)[:-1]
rim=np.stack([345+841*np.cos(ang),-55+841*np.sin(ang)],axis=1)
v=np.vstack([a,f,*bands,rim])
y=ground(v[:,0],v[:,1])
faces=Delaunay(v).simplices[:,::-1]
verts=np.column_stack([v[:,0],y,v[:,1]])
# Extend a metre below the shoulder. Avoid crossings of the side banks
# on blind corners and keep all ground below the tyre contact patch.
dist,id=tree.query(v)
y[dist<13]=np.minimum(y[dist<13],ys[id[dist<13]]-.7)
verts[:,1]=y
colors=np.tile(rgb('678148'),(len(v),1))
mesh('05 Valle','Prati alpini','Highland',verts,faces.tolist(),colors,smooth=True)
lake=[(-580,-6,-830),(1160,-6,-830),(1160,-6,790),(-580,-6,790)]
mesh('05 Valle','Lago Nero','Lago',lake,[(3,2,1,0)])
# Ridged multifractal crests, folds and snow shelves. The GPU adds metre-scale rock detail.
na,nr=680,66
u,r=np.meshgrid(np.arange(na)*tau/na,np.linspace(0,1,nr))
rr=807+1830*r+(16*rg.random(r.shape)-8)
x=345+rr*np.cos(u);z=-55+rr*np.sin(u)
ridge=abs(np.sin(8*u+.67*np.sin(u*29)+r*2.7))
cols=np.maximum(0,1-abs(r-.568)*1.85)**.69
teeth=1-np.minimum(1,abs(noise(x,z,154)*.73))
detail=37*noise(x,z,106)+19*noise(x,z,33)+9*noise(x,z,13)
power=.86+.23*np.cos(5*u+.46)+.11*np.sin(13*u+.12)+.045*np.sin(46*u+1)
summit=69+cols*power*(309+117*teeth-93*ridge)+detail
summit[0,:]=-180;summit[-1,:]=-190
mount=np.stack([x,summit,z],axis=-1).reshape(-1,3)
faces=[]
for i in range(nr-1):
    for j in range(na):
        p=i*na+j;q=i*na+(j+1)%na
        faces.extend([(p,q,p+na),(p+na,q,q+na)])
colors=np.array([rgb('eef2f6' if y>293 else '777f83' if y>192 else '47725b') for x,y,z in mount])
mesh('06 Dolomiti','Dolomiti','Highland',mount,faces,colors,smooth=True)

# Alpine village. Reuse complete chalet meshes with different plaster, roof,
# shutter and timber colours. Each instance has four modelled elevations.
def chalet(idx):
    b=Batch()
    plaster=['f3ddae','e4c695','edd6c2','eee6cb','c47b58'][idx]
    roof=['804635','645151','964939','8a4c34','61544c'][idx]
    shutters=['164636','894538','355744','4f5144','733730'][idx]
    timber='563527';window='2b3945'
    h=[6.5,8.9,6.6,6.5,8.8][idx];w=11.2
    b.box(plaster,(0,h*.5-.8,0),w,h+1.6,9)
    b.box('827e77',(0,-.12,0),w+.18,1.35,9.18)
    b.box(timber,(0,h-.23,0),w+.22,.47,9.17)
    for sign in (-1,1):
        for j in range(2 if h<7 else 3):
            y=1.79+j*2.47
            for k in range(4):
                x=(k-1.5)*2.65
                b.box(timber,(x,y,4.52*sign),1.42,1.8,.14)
                b.box(window,(x,y,4.605*sign),1.15,1.51,.06)
                b.box('dbc8b2',(x,y,4.65*sign),.067,1.52,.04)
                b.box('dbc8b2',(x,y+.2,4.65*sign),1.16,.071,.04)
                for q in (-1,1):b.box(shutters,(x+.95*q,y,4.56*sign),.43,1.71,.13)
                b.box('bda795',(x,y-.92,4.59*sign),1.61,.12,.23)
            for k in range(3):
                z=(k-1)*2.6
                b.box(timber,(5.66*sign,y,z),.14,1.73,1.38)
                b.box(window,(5.75*sign,y,z),.09,1.37,1.08)
                for q in (-1,1):b.box(shutters,(5.66*sign,y,z+.92*q),.12,1.7,.45)
        b.box(timber,(0,3.01,5.08*sign),10.98,.25,1.31)
        b.box(timber,(0,3.95,5.67*sign),10.84,.12,.15)
        for k in range(26):b.box('805238',((k-12.5)*.424,3.51,5.72*sign),.315,.85,.085)
        for q in (-1,1):
            b.box('8f372f',(q*2.7,3.82,5.89*sign),2.27,.33,.32)
            b.box('385737',(q*2.7,4.05,5.89*sign),2.5,.24,.46)
        b.add([(-5.59,h,4.48*sign),(5.59,h,4.48*sign),(0,h+3.45,4.48*sign)],[(0,1,2)],timber)
        b.box(window,(0,h+1,4.56*sign),1.32,1.11,.12)
        b.quad(roof,(0,h+3.65,-5.65),(0,h+3.65,5.65),(6.61*sign,h-.12,5.65),(6.61*sign,h-.12,-5.65))
        b.box(timber,(6.52*sign,h-.18,0),.21,.31,11.38)
    b.box('8b7266',(2.43,h+2.42,-2.14),.87,3.53,.84)
    b.box('504d4a',(2.43,h+4.18,-2.14),1.1,.23,1.08)
    return b.done('07 Borgo','Chalet '+str(idx))
def place(proto,pos,angle,scale=1):
    if proto.get('used'):
        obj=bpy.data.objects.new(proto.name,proto.data)
        proto.users_collection[0].objects.link(obj)
    else:
        obj=proto;obj['used']=True
    obj.location=to_b(pos);obj.rotation_euler.z=-angle
    obj.scale=(scale,scale,scale)
models=[chalet(i) for i in range(5)]
for side in [-1,1]:
    for row in [0,1,2]:
        for i in range(-5,9):
            if row==0 and (i in [0,4] or (side==-1 and i in [3,5])):continue
            if row==1 and i==4 and side==-1:continue
            if row>0 and rng.random()<.3:continue
            x=side*(24+row*23+rand(0,4));z=-i*18.6+rand(-2,2)
            place(rng.choice(models),(x,-.12,z),pi/2+rand(-.14,.14),rand(.83,1.18))
b=Batch()
x,y,z=-30,0,-76
b.box('efe4cc',(x,10,z),6.2,22,6.2)
b.box('947c65',(x,18,z),6.8,.43,6.8)
b.box('9d7e68',(x,21,z),7,.54,7)
b.box('f7ebd8',(x-13,5,z),21,11,13)
for sign in [-1,1]:
    b.quad('813e32',(x-23,14,z),(x-3,14,z),(x-3,10,z+7*sign),(x-23,10,z+7*sign))
for i in range(4):
    a=pi*.5*i
    def tower(u,h,v):return (x+cos(a)*u-sin(a)*v,h,z+sin(a)*u+cos(a)*v)
    b.add([tower(-3.92,21.32,3.92),tower(3.92,21.32,3.92),tower(0,34,0)],[(0,1,2)],'38645e')
    b.box(navy,tower(0,19.5,3.12),2.16,2.1,.13,a)
    for r,col,gap in [(2.27,'563e2f',3.13),(2,'efe3cc',3.17)]:
        b.add([tower(r*sin(j*tau/24),14.45+r*cos(j*tau/24),gap) for j in range(24)],[range(24)],col)
    b.box(navy,tower(0,15.2,3.22),.15,1.45,.09,a)
    b.box(navy,tower(.55,14.45,3.22),1.22,.19,.09,a)
b.box(gold,(x,34.4,z),.15,2.61,.15);b.box(gold,(x,34.85,z),.15,.14,1.88)
b.done('07 Borgo','Campanile')

# Spruce variants are linked meshes batched by geographic cell at build time.
def spruce(i):
    b=Batch()
    b.box('624c3e',(0,1.7,0),.4,6.9,.4)
    h=[14,18,11,16][i]
    for j in range(7):
        y=h*(.12+j*.111);r=(1-j*.116)*h*[.198,.161,.22,.209][i]
        shift=rand(-1,1)
        ring=[]
        for k in range(16):
            a=shift+k*tau/16;size=r*rand(.9,1.19)*(.65 if k%2 else 1)
            ring.append((cos(a)*size,y+rand(-.45,.07)+(.33 if k%2 else 0),sin(a)*size))
        root=len(b.v)
        b.v+=ring+[(0,y+h*(.25 if j==6 else .32),0)]
        tone=rand(.77,1.12)*(.86+j*.041)
        c=rgb(['275140','25463b','426735','345943'][i])
        for k in range(16):
            b.c.append(tuple(v*tone*rand(.82,1.19) for v in c))
            b.f.append((root+k,root+16,root+(k+1)%16))
        b.c.append(tuple(v*tone*1.35 for v in c))
    return b.done('08 Abetaia','Abete '+str(i),'Forest',True)
firs=[spruce(i) for i in range(4)]
samples=rg.uniform([-470,-875],[1170,817],(26700,2))
smp=np.array([point(rand(0,lap),rng.choice([-1,1])*rand(17,72))[::2] for i in range(2630)])
samples=np.vstack([smp,samples])
d,id=tree.query(samples);s=id*step
# Use actual triangles under each trunk, so trees remain rooted on slopes.
from scipy.interpolate import LinearNDInterpolator
heights=LinearNDInterpolator(verts[:,[0,2]],verts[:,1])(samples)
occupied=set()
for k,(x,z) in enumerate(samples):
    key=(round(x/6),round(z/6))
    if key in occupied or d[k]<16 or d[k]>370 or not np.isfinite(heights[k]) or heights[k]<-4.9:continue
    if abs(x)<93 and abs(z)<180:continue
    if tunnel_at(s[k],14) and d[k]<37:continue
    if 1822<s[k]<2247 and d[k]<31:continue
    if d[k]>45 and sin(.029*x+sin(.044*z))+cos(.026*z+sin(.013*x))<-.21:continue
    if d[k]>90 and rng.random()>.43:continue
    occupied.add(key)
    place(rng.choice(firs),(x,heights[k]-.51,z),rand(0,tau),rand(.62,1.35))
print('Fir trees',len(occupied),flush=True)

light=bpy.data.lights.new('Sun','SUN');light.energy=3
o=bpy.data.objects.new('Sun',light);scene.collection.objects.link(o);o.rotation_euler=(.6,-.48,-.5)
camera=bpy.data.cameras.new('Valley');camera.lens=34
o=bpy.data.objects.new('Circuit overview',camera);scene.collection.objects.link(o)
o.location=to_b((-360,605,955));o.rotation_euler=(Vector(to_b((340,63,-70)))-o.location).to_track_quat('-Z','Y').to_euler()
scene.camera=o
scene.render.resolution_x=1600;scene.render.resolution_y=900
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/PassoNero.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/PassoNero.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
