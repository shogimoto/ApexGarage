"""Red Canyon, Utah. Run from the repository root in Blender 4.3 with SciPy."""
from pathlib import Path
import json, random, subprocess, sys
from math import sin, cos, tau, pi, sqrt, copysign
import bpy
import numpy as np
from mathutils import Vector
from scipy.spatial import cKDTree, Delaunay
from scipy.interpolate import LinearNDInterpolator

base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'blender'))
data=json.loads(subprocess.check_output(['node',str(base/'tools/route.cjs'),'canyon'],cwd=base))
track=data['track'];n=len(track);step=data['step'];lap=data['length']
rng=random.Random(67)
rand=rng.uniform
sides=(-1,1)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='Red Canyon | Utah'
scene.unit_settings.system='METRIC'
scene.world=bpy.data.worlds.new('Desert sky')
scene.world.color=(.56,.32,.24)
from circuit_mesh import Batch,configure,mesh,point,frame,rgb,to_b,lettering

materials={}
for tag in ['Blacktop','Edging','Sandstone','Sand','Enamel','Neon','Scrub']:
    mat=bpy.data.materials.new(tag)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    if tag=='Blacktop':
        mat.diffuse_color=(*rgb('565257'),1)
        shader.inputs['Base Color'].default_value=mat.diffuse_color
    else:
        source=mat.node_tree.nodes.new('ShaderNodeVertexColor');source.layer_name='Col'
        mat.node_tree.links.new(source.outputs['Color'],shader.inputs['Base Color'])
        if tag=='Neon':
            mat.node_tree.links.new(source.outputs['Color'],shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value=2
    materials[tag]=mat
configure(data,materials)
white='fff2d6';gold='ffbe34';coral='f04429';blue='143442';mint='43e0d0';steel='778183'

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
                            (8.15,10.45,.033,-.006,'d7a06b'),(10.45,12,-.006,-.19,'ba794e')]:
            section=[(i,a,h),(i,b,g),(i+1,b,g),(i+1,a,h)][::side]
            edge.quad(col,*[point(j*step,d*side,y) for j,d,y in section])
            apron.extend([(.5+d*side/14.254,1-j/n) for j,d,y in section])
mesh('01 | Circuit','Canyon Asphalt','Blacktop',road,faces,uv=uv,smooth=True)
mesh('01 | Circuit','Canyon Kerbs','Edging',edge.v,edge.f,edge.c,apron)

# Identify turn entries from the actual line, averaging out spline transitions.
rates=np.array([p['turnRate'] for p in track])
turn=np.abs(sum(np.roll(rates,j) for j in range(-5,6))/11)>.003
entries=np.where(turn & ~np.roll(turn,1))[0]
assert len(entries)==data['turns']
for start in range(0,n,100):
    b=Batch()
    for i in range(start,min(n,start+100)):
        s=i*step;t=s+step
        for sign in sides:
            d=sign*10.4
            if s<210 or s>lap-162 or (turn[i] and sign*rates[i]<0):
                b.strip(blue if i%12<9 else coral,s,t,d,-.22,d,.91)
                b.strip(gold,s,t,d,.91,d,1.02)
                b.strip(white,s,t,d,1.02,d+.42*sign,1.02)
                b.strip(steel,s,t,d+.42*sign,1.02,d+.42*sign,-.56)
            else:
                for a,h,col in [(.22,.39,steel),(.39,.48,'d7d4c8'),(.48,.64,'5e5759'),(.64,.74,'bcc3c3')]:
                    b.strip(col,s,t,d,a,d,h)
                if i%3==0:b.post('70504a',s,d+.19*sign,.14,.21,1.38,.22)
                if i%9==0:
                    b.post(white,s,d+.26*sign,.52,.153,1.65,.16)
                    b.post(coral,s,d+.26*sign,1.16,.172,.23,.17)
    b.done('02 | Safety','Rail %04d'%start,'Enamel')

b=Batch()
for i in entries:
    sign=-1 if rates[i+5]>0 else 1
    d=sign*11.83;entry=i*step
    for gap in (150,100,50):
        if turn[i-round(gap/step)] or any(turn[i-round(gap/step):i]):continue
        s=entry-gap
        b.post(steel,s,d,1,.16,4.2,.19)
        b.post(white,s,d,2.43,2.72,1.62,.16)
        b.post(coral,s-.091,d,1.76,2.72,.23,.045)
        lettering(b,str(gap),blue,s-.11,d,2.51,2 if gap>50 else 1.4,.94)
    for s in np.arange(entry,entry+75,18):
        b.post(steel,s,d,1,.16,4.2,.16)
        b.post(gold,s,d,2.25,2.35,1.68,.18)
        for k in (-.52,.52):
            for j in sides:
                b.quad('181826',*[point(s-.11,d+k-u*sign,2.25+v*j)
                       for u,v in [(-.45,.71),(.045,.71),(.48,0),(-.015,0)]])
b.done('02 | Safety','Chevrons','Enamel')

# Sunrise insignia, timing beam and enamel fascia over the shared starting lights.
b=Batch();ink=Batch()
for sign in sides:
    b.post(blue,31,11.34*sign,3,1.5,8.9,1.53)
    for h in (1.7,2.2,2.7,3.2,3.7):
        b.post(coral,31,11.34*sign,h,1.54,.21,1.57)
    for k in range(4):
        b.post([coral,'ff762d',gold,white][k],30.31,sign*(8.67+.12*k),6.37+.37*k,3.55,.29,.12)
b.post(blue,31,0,6.91,24.3,2.03,1.24)
for h in (5.91,7.91):ink.post(gold,31,0,h,24.48,.093,1.33)
lettering(ink,'RED',coral,30.34,-4.22,6.94,3.67,1.23,.20)
lettering(ink,'CANYON',white,30.34,2,6.94,7.84,1.23,.20)
b.done('01 | Circuit','Timing gantry','Enamel')
ink.done('01 | Circuit','Red Canyon','Neon')

# Roadside businesses sit on two level stretches. The footprint also masks
# boulders and foliage. All coordinates here are metres along/across the road.
sites=[(110,1,'Gas'),(79,-1,'Motel'),(4690,1,'Motel'),(2202,-1,'Gas')]
def forecourt(s,side,kind):
    b=Batch();ink=Batch()
    def box(col,u,d,h,w,t,length):
        b.post(col,s+u,d*side,h,w,t,length)
    box('86706a',0,33,-.28,43,.62,64)
    # The first four corners are the underside of the concrete slab.
    b.v[:4]=foundation(b.v[:4])
    box('bd9981',0,33,.036,42,.06,63)
    gas=kind=='Gas'
    c=coral if gas else '118285'
    box('bd7457',0,40,2.63,10,5.48,52)
    box(blue,0,40,5.56,11,.41,53)
    box(c,0,38,5.83,16,.22,54)
    for u in range(-22,26,6):
        box(white,u,34.87,2.54,.36,4.95,5.74)
        box('203748',u-1,34.61,2.6,.19,2.72,2.82)
        box('538487',u-1,34.49,2.84,.12,1.84,2.62)
        box(c,u+1.6,34.58,1.83,.24,3.55,1.48)
        box(white,u,31,2.65,.24,5.23,.24)
        box(white,u,23,.09,13,.02,.12)
    if gas:
        box(white,0,23,5.78,15,.85,35)
        box(coral,0,23,6.16,15.2,.47,35.14)
        box(gold,0,23,5.82,15.22,.14,35.15)
        for u in (-12,0,12):
            box('baada0',u,23,.22,2.4,.4,7)
            box(blue,u,23,2.95,.61,5.4,.69)
            for k in (-2,2):
                box(coral,u+k,23,1.06,1.33,1.47,1.1)
                box(white,u+k,23,2.04,1.35,.86,1.14)
                box(blue,u+k,22.31,2.08,.06,.47,.85)
        lettering(ink,'APEX   FUEL',white,s-17.63,23*side,7.31,10.6,1.44,.14)
    # Freestanding Googie-style pylon. Alternating bands, starburst and arrow.
    d=side*16.8;u=s-24
    b.post(steel,u,d,5,.46,11.2,.48)
    b.post(blue,u,d,9,8.72,4.94,.58)
    b.post(c,u-.31,d,9,8.35,4.56,.08)
    lettering(ink,'GAS' if gas else 'MOTEL',white,u-.38,d,9.85,7.45,1.97,.1)
    lettering(ink,'24   H' if gas else 'VACANCY',gold,u-.38,d,7.76,5.65,1.04)
    for j in range(12):
        a=j*tau/12
        ink.add([point(u-.45,d+2.6*side+r*cos(t),12.2+r*sin(t))
                 for t,r in [(a,2.22),(a+.22,.47),(a-.22,.47)]],[(0,1,2)],gold)
    ink.post(coral,u,d,5.32,6.2,.52,.38)
    ink.add([point(u,d+v*side,h) for v,h in [(2.4,4.18),(4.36,5.32),(2.4,6.46)]],[(0,1,2)],coral)
    b.done('03 | Highway',kind+' court','Enamel')
    ink.done('03 | Highway',kind+' sign','Neon')

# Closely spaced boundary rows hold the shoulder below the asphalt. In the
# hinterland, blend neighbouring heights instead of stepping at the watershed.
line=np.array([(p['x'],p['z']) for p in track])
elevation=np.array([p['y'] for p in track])
tree=cKDTree(line)
def on_lot(x,z,pad=0):
    for s,side,_ in sites:
        u,v,w,a=frame(s)
        along=(x-u)*sin(a)-(z-w)*cos(a)
        across=((x-u)*cos(a)+(z-w)*sin(a))*side
        if abs(along)<36+pad and 8-pad<across<58+pad:return True
    return False
def terrain():
    rows=[point(j*step,sign*d,-.33) for sign in sides for d in (0,10.8,14) for j in range(0,n,3)]
    samples=[(x,z) for x,y,z in rows]
    for width,pitch in [(950,13),(1820,40)]:
        for i in range(-width,width,pitch):
            for j in range(-width,width,pitch):
                if width>950 and max(abs(i),abs(j))<946:continue
                q=(490+i+rand(-.4,.4)*pitch,-52+j+rand(-.4,.4)*pitch)
                if tree.query(q)[0]>18:samples.append(q)
    pts=np.array(samples)
    dist,idx=tree.query(pts,100)
    d=dist[:,0]
    weights=1/(.4+dist)**3
    h=(weights*elevation[idx]).sum(axis=1)/weights.sum(axis=1)
    x,z=pts.T
    wash=np.sin(.009*x+.53*np.cos(.017*z))+np.cos(.019*z-.008*x)+.4*np.sin(.043*x+.023*z)
    h+=np.minimum(1,np.maximum(0,(d-16)/127))*(wash*11-10+np.sin(.12*x+.16*z)*2.1)
    h-=.33
    for i,(u,v) in enumerate(pts):
        if on_lot(u,v,6) or i<len(rows):h[i]=elevation[idx[i,0]]-.33
    tri=Delaunay(pts)
    colors=[rgb('ce895e' if f<-.5 else 'de9d6d' if f<.9 else 'e6ad76') for f in wash]
    return LinearNDInterpolator(tri,h),tri,np.column_stack((x,h,z)),np.array(colors)
ground,basin,sand,sand_color=terrain()
triangles=sand[basin.simplices]
lo,hi=triangles.min(axis=1),triangles.max(axis=1)
def foundation(ring):
    # Include every terrain triangle that could cross the footprint, even
    # when its lowest point lies between two corners of the base.
    x0,y0,z0=np.min(ring,axis=0)
    x1,_,z1=np.max(ring,axis=0)
    overlap=(hi[:,0]>=x0)&(lo[:,0]<=x1)&(hi[:,2]>=z0)&(lo[:,2]<=z1)
    floor=min(y0,lo[overlap,1].min()-1)
    return [(x,floor,z) for x,_,z in ring]

from canyon_props import highway, paddock, desert
for site in sites:
    forecourt(*site)
    highway(*site)
paddock(foundation)
desert(foundation)

# Soft contact shading outside the moving shadow map. Project the talus
# footprint onto the actual triangulation before writing vertex colours.
exposure=np.ones(len(sand))
def shade(x,z,rx,rz):
    distance=np.hypot((sand[:,0]-x)/rx,(sand[:,2]-z)/rz)
    exposure[:]=np.minimum(exposure,.31+.69*np.clip((distance-.75)/.84,0,1))

# Sculpted arches. Each station has its own skew, overhang, throat and crown.
# The opening extends to the ground outside the rails. Cap both lips and soffit.
def arch(s,width,rise,depth,name):
    b=Batch()
    profile=[-1,-.91,-.8,-.72,-.65,-.58,-.54,-.51,-.47,-.42,-.33,-.28,-.19,-.09,
             0,.08,.17,.23,.32,.38,.43,.48,.51,.55,.59,.65,.71,.83,.94,1]
    cols=[]
    for u in profile:
        d=width*u
        throat=rise*.55*sqrt(max(0,1-(u/.56)**2)) if abs(u)<.56 else -9
        floor=throat+rand(-1,1)+sin(11*u)
        top=rise*(.83+.08*sin(4*u+s)+.06*cos(13*u+s)+rand(-.03,.03)-.38*abs(u)**5)
        bow=depth*(.18*sin(u*6)+.19*u+.11*cos(12*u))
        span=depth*(.54+.34*abs(u)+rand(-.08,.08))
        bands=[]
        for t,k in [(0,.76),(.15,.96),(.29,1.04),(.33,.96),(.67,1),(.85,1.09),(.96,.95),(1,.7)]:
            h=floor+(top-floor)*t
            bands.append([point(s+bow+side*span*(k+rand(-.07,.07)),d,h) for side in sides])
        cols.append(bands)
    for a,c in zip(cols,cols[1:]):
        for j,color in enumerate(['913c2b','bf5033','e07c47','b5482a','cb5930','d87039','e69550']):
            for side,(p,q) in enumerate(((a,c),(c,a))):
                b.quad(color,p[j][side],q[j][side],q[j+1][side],p[j+1][side])
        b.quad('853827',a[0][0],a[0][1],c[0][1],c[0][0])
        b.quad('d57c49',a[-1][0],c[-1][0],c[-1][1],a[-1][1])
    for end in (cols[0][::-1],cols[-1]):
        for a,c in zip(end,end[1:]):b.quad('b45235',a[0],a[1],c[1],c[0])
    b.done('05 | Wind arches',name,'Sandstone')
    for side in sides:
        x,y,z=point(s,width*.76*side)
        shade(x,z,width*.35,depth*1.41)

arch(344,47,44,12,'Sunrise Arch')
arch(1798,39,33,10,'Needle Arch')
arch(2770,56,52,16,'Double Rim')

# Layered, wind-eroded buttes. Broad talus slopes support a near-vertical
# fluted tower, a recessed softer bed and a broken cap of resistant rock.
rock=Batch()
def butte(x,z,rx,rz,h,y,detail=18):
    global rock
    if detail>10:shade(x,z,rx*1.03,rz*1.03)
    if len(rock.v)>22000:
        rock.done('06 | Sandstone','Mesa','Sandstone');rock=Batch()
    phase=rand(0,tau)
    top=rand(.41,.69)
    lip=rand(.28,.48)
    shape=[(-.3,1.05,'853329'),(.05,1,'bd603b'),(.24,.76,'b64d2d'),
           (lip,top+.11,'e6824a'),(lip+.045,top+.11,'9d3e2d'),(lip+.061,top,'a94127'),
           (.69,top*.95,'b74c2d'),(.73,top*.86,'913524'),(.91,top*.841,'cb5c33'),
           (.93,top*.92,'df7941'),(.982,top*.9,'c4512a'),(1,top*.76,'e98547')]
    if detail<=10:shape=shape[0:4]+shape[6::2]+shape[-1:]
    rings=[[] for _ in shape]
    for k in range(detail):
        a=tau*(k+rand(-.24,.24))/detail
        def square(q):return copysign(abs(q)**.66,q)
        scale=rand(.81,1.07)+.078*sin(5*a+phase)
        dx=square(cos(a))*scale;dz=square(sin(a))*scale
        hood=.026*cos(4*a+phase)+rand(-.016,.016)
        for row,(t,r,_) in zip(rings,shape):
            f=r*(1+rand(-.035,.035))
            row.append((x+rx*(dx*f+.07*t*sin(phase)),y+(t+max(t,0)**4*hood+.02*dx)*h,z+rz*dz*f))
    rings[0]=foundation(rings[0])
    rock.add(rings[0],[list(range(detail))],shape[0][2])
    for lower,upper,(_,_,color) in zip(rings,rings[1:],shape[1:]):
        for k in range(detail):
            rock.quad(color,lower[k-1],upper[k-1],upper[k],lower[k])
    rock.add(rings[-1],[list(reversed(range(detail)))],'e38a4c')

# The skyline is deliberately open to the setting sun on the left of the grid.
for x,z,rx,rz,h in [(-163,-228,82,94,188),(-100,-178,22,32,144),(-96,-264,22,21,131),
 (203,-295,115,137,231),(99,-324,28,37,177),(74,-363,18,24,142),(110,-420,31,37,122),
 (440,-884,140,109,245),(323,-801,32,45,165),(648,-926,63,74,191),
 (1020,-593,77,92,190),(1070,-453,52,55,153),(582,-410,71,79,158),
 (490,-298,38,53,162),(427,-244,21,43,122),(303,-81,96,116,173),
 (1317,405,174,263,211),(1190,144,82,60,205),(1135,89,34,32,168),
 (842,268,42,63,145),(838,142,38,46,203),(767,73,28,39,130),
 (436,721,185,177,223),(677,815,84,86,154),(156,691,84,132,203),
 (-168,402,109,146,178),(-76,489,31,49,135),(-320,34,142,126,185)]:
    butte(x,z,rx,rz,h,float(ground(x,z))-4,28)
for i in range(58):
    a=tau*i/58
    x=520+rand(1120,1500)*cos(a);z=-40+rand(1190,1540)*sin(a)
    rx,rz,h=rand(90,202),rand(110,187),rand(96,288)
    if -390<x<275 and z<-850:h*=.39
    butte(x,z,rx,rz,h,-57,10)
for start,end,side in [(402,660,-1),(700,930,1),(1020,1240,-1),(1310,1660,1),
                       (1690,1970,-1),(1890,2110,1),(2320,2540,1),(2640,2860,-1),
                       (3020,3300,-1),(3380,3610,1),(3660,3980,1),(3950,4150,-1),(4240,4510,1)]:
    for s in range(start,end,25):
        radius=rand(14,32)
        x,y,z=point(s,side*(15+1.6*radius+rand(0,12)))
        if tree.query([x,z])[0]<14+1.55*radius or on_lot(x,z,radius):continue
        height=rand(32,101)
        # Keep a western window through Sunrise Arch, above the first bend.
        if 470<=s<=627:height*=.14
        butte(x,z,radius,radius,height,float(ground(x,z))-3,13)
rock.done('06 | Sandstone','Mesa','Sandstone')
mesh('04 | Basin','Painted desert','Sand',sand,basin.simplices[:,::-1],
     sand_color*exposure[:,None],smooth=True)

# Linked models are packed into GPU instances per terrain cell by tools/pack.cjs.
def plant(kind):
    b=Batch()
    if kind=='Scree':
        # All three stones share one anchor. Extend each base below the
        # downhill side of the cluster, keeping the visible ridges in place.
        for x,z,w,h in [(0,0,.91,.85),(.6,.4,.52,.45),(-.7,-.7,.3,.28)]:
            v=[(x+r*w*cos(i*tau/6),y,z+r*.79*w*sin(i*tau/6)) for y,r in [(-1,1),(.48*h,.91),(h,.54)] for i in range(6)]
            b.add(v,[(i,i+6,i+6+(1 if i%6!=5 else -5),i+(1 if i%6!=5 else -5)) for i in range(12)]
                  +[list(range(6)),list(range(17,11,-1))],rng.choice(['a64d30','b8643f','e29a5b']))
    elif kind=='Yucca':
        for i in range(24):
            a=i*2.4;r=rand(.24,1.08);t=1.6-r
            b.add([(0,-.17,0),(.38*r*cos(a+.37),t*.54,.38*r*sin(a+.37)),
                   (r*cos(a),t,r*sin(a)),(.38*r*cos(a-.37),t*.54,.38*r*sin(a-.37))],
                  [(0,1,2),(2,3,0)],rng.choice(['55623a','a09b50','a4a955','7d803d']))
    else:
        for i in range(16):
            a=i*2.4;r=rand(.3,1);t=rand(.46,1.1)
            b.add([(0,-.18,0),(r*cos(a),t,r*sin(a)),(.4*cos(a-1),t*.65,.4*sin(a-1))],
                  [(0,1,2)],rng.choice(['927039','b88f4a','dfa661','85622f']))
    return b.done('07 | Desert floor',kind,'Scrub')
plants={}
for i in range(1550):
    x,y,z=point(rand(0,lap),rng.choice(sides)*(12.9+rand(0,1)**2*82))
    if on_lot(x,z) or tree.query([x,z])[0]<12.9:continue
    kind=rng.choice(['Scree','Yucca','Dry grass','Dry grass'])
    if kind in plants:
        obj=bpy.data.objects.new(kind,plants[kind].data)
        plants[kind].users_collection[0].objects.link(obj)
    else:
        obj=plants[kind]=plant(kind)
    size=rand(.45,1.57) if kind!='Scree' else rand(.32,2.1)
    obj.location=to_b((x,float(ground(x,z)),z));obj.rotation_euler.z=rand(0,tau)
    obj.scale=(size,size,size)
    # Keep the linked vegetation outside the new concrete foundations.
    for station,d,w,l in [(-5,-19,7,29),(4,20,7,13),(4040,24,8,8),(3100,-20,4,5),(4480,20,4,5)]:
        u,_,v,a=frame(station)
        if abs((x-u)*cos(a)+(z-v)*sin(a)-d)<w and abs((z-v)*cos(a)-(x-u)*sin(a))<l:
            bpy.data.objects.remove(obj,do_unlink=True)
            break

sun=bpy.data.lights.new('Sun','SUN');sun.energy=3
o=bpy.data.objects.new('Sun',sun);scene.collection.objects.link(o);o.rotation_euler=(.96,-.63,-.44)
cam=bpy.data.cameras.new('Sunrise Arch');cam.lens=27;cam.clip_end=3500
o=bpy.data.objects.new('Sunrise Arch view',cam);scene.collection.objects.link(o)
o.location=to_b(point(245,-4,4))
o.rotation_euler=(Vector(to_b(point(350,0,10)))-o.location).to_track_quat('-Z','Y').to_euler()
scene.camera=o
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active;space.overlay.show_overlays=False
            space.shading.color_type='VERTEX';space.shading.show_cavity=True
            space.region_3d.view_distance=1390;space.region_3d.view_location=to_b((495,22,-45))
            space.region_3d.view_rotation=Vector((.4,.74,-1.21)).to_track_quat('-Z','Y')
            space.clip_end=6500
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/RedCanyon.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/RedCanyon.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
