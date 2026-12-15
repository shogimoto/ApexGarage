"""APEX GARAGE · Kairo R34-X. Metres, +Y forward. Run with Blender 4.3."""
from pathlib import Path
import bpy
from math import sin,cos,pi,sqrt,tau
from mathutils import Vector as V,Matrix
from functools import lru_cache
import numpy as np
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='APEX GARAGE | Kairo R34-X'
sc.unit_settings.system='METRIC'
sc.view_settings.view_transform='Standard'
sc.render.resolution_x=1600
sc.render.resolution_y=900
sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new('Ciel azur')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.635,.86,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=1.0
bpy.context.preferences.filepaths.save_version=0
def collection(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent or sc.collection).children.link(c)
    return c
car=collection('01   KAIRO  /  R34-X')
def empty(name,col,xyz=(0,0,0)):
    o=bpy.data.objects.new(name,None)
    col.objects.link(o);o.location=xyz;o.empty_display_type='PLAIN_AXES';o.empty_display_size=.34
    return o
carroot=empty('Kairo',car)
body=empty('Coachwork',car);body.parent=carroot
def lin(v):
    v=v/255.
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
@lru_cache(None)
def rgb(code):
    return tuple(lin(int(code[j:j+2],16)) for j in (0,2,4))+(1.,)
mats={}
def mat(name,c,rough=.75,metal=0,emit=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color=p.inputs['Base Color'].default_value=rgb(c)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if emit:
        p.inputs['Emission Color'].default_value=rgb(c)
        p.inputs['Emission Strength'].default_value=emit
    m.use_backface_culling=False
    mats[name]=m
    return name
paint=mat('Indigo','3a50ed',.215,.38)
mats[paint].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.55
window=mat('Smoked','142833',.115,.42)
black=mat('Blackout','090b11',.59)
trim=mat('Graphite','272b35',.3,.46)
wing=mat('Carbon','181c24',.345,.26)
rubber=mat('Rubber','17181c',.88)
silver=mat('Polished','c7d0d5',.19,.76)
alloy=mat('Gunmetal','595f6a',.28,.6)
brass=mat('Caliper','ffa900',.4,.27)
tail=mat('Ruby','d2060d',.25,0,.62)
led=mat('Brake','ff2716',.22,0,1.3)
lamp=mat('Daylight','e5fbff',.15,0,1.6)
badge=mat('Porcelain','f7f5e9',.33,.16)
meshcount=0
# Mesh construction with shared vertices on continuous surfaces.
class Model:
    def __init__(self):
        self.v=[];self.f=[];self.attrs=[];self.uvs=[]
    def face(self,ids,m,s=False,rev=False,uv=None):
        self.f.append(tuple(reversed(ids)) if rev else tuple(ids))
        self.attrs.append((m,s))
        if uv:self.uvs.extend(uv[::-1] if rev else uv)
    def poly(self,pts,m,rev=False):
        i=len(self.v);self.v.extend(pts);self.face(range(i,len(self.v)),m,False,rev)
    def grid(self,rows,m,s=True,rev=False,closed=False,uvs=None):
        b=len(self.v);w=len(rows[0])
        for row in rows:self.v.extend(row)
        for j in range(len(rows)-1):
            for k in range(w if closed else w-1):
                a=b+j*w+k;d=b+j*w+(k+1)%w
                ids=(a,d,d+w,a+w)
                uv=None if uvs is None else [uvs[i-b] for i in ids]
                self.face(ids,m,s,rev,uv)
    def cube(self,pos,dim,m,rot=None):
        start=len(self.v)
        for z in [-.5,.5]:
            for x,y in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]:
                p=V((x*dim[0],y*dim[1],z*dim[2]))
                if rot is not None:p=rot@p
                self.v.append(V(pos)+p)
        for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:self.face([i+start for i in f],m)
    def beam(self,a,b,w,m,h=None):
        q=V(b)-V(a)
        self.cube((V(a)+V(b))*.5,(w,h or w,q.length),m,q.to_track_quat('Z','Y'))
    def tube(self,pts,r,m,n=8,ends=True):
        pts=[V(p) for p in pts];rows=[];u=None
        for j,p in enumerate(pts):
            t=(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
            if u is None:u=t.orthogonal()
            u=(u-t.dot(u)*t).normalized();v=t.cross(u)
            R=r[j] if type(r) in (tuple,list) else r
            rows.append([p+R*(cos(tau*i/n)*u+sin(tau*i/n)*v) for i in range(n)])
        self.grid(rows,m,True,False,True)
        if ends:self.poly(rows[0],m,True);self.poly(rows[-1],m)
    def orb(self,p,d,m,n=12,k=7,s=True):
        self.grid([[(p[0]+d[0]*cos(a)*cos(b),p[1]+d[1]*sin(a)*cos(b),p[2]+d[2]*sin(b)) for a in [tau*i/n for i in range(n)]] for b in [(j/k-.5)*3.134 for j in range(k+1)]],m,s,False,True)
    def obj(self,name,col,parent=None,pos=(0,0,0)):
        global meshcount
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f)
        mm={};indices=[];sm=[]
        for code,s in self.attrs:
            key=code

            if key not in mm:
                mm[key]=len(mm);me.materials.append(mats[key])
            indices.append(mm[key]);sm.append(s)
        me.polygons.foreach_set('material_index',np.array(indices,dtype=np.int32))
        me.polygons.foreach_set('use_smooth',np.array(sm,dtype=np.bool_))
        me.update()
        o=bpy.data.objects.new(name,me);col.objects.link(o)
        o.location=pos;o.parent=parent;meshcount+=1
        return o

def rot(a):return Matrix.Rotation(a,3,'Z')
def rx(a):return Matrix.Rotation(a,3,'X')
def ry(a):return Matrix.Rotation(a,3,'Y')
def label(txt,p,w,h,material,col,angle=0,parent=None,ital=.19):
    data=bpy.data.curves.new(txt,'FONT');data.body=txt
    data.align_x='CENTER';data.align_y='CENTER';data.shear=ital;data.resolution_u=4
    data.font=font
    o=bpy.data.objects.new(txt,data);col.objects.link(o)
    o.data.materials.append(mats[material])
    o.parent=parent
    graph=bpy.context.evaluated_depsgraph_get()
    g=bpy.data.meshes.new_from_object(o.evaluated_get(graph))
    bpy.data.objects.remove(o,do_unlink=True)
    lo=[min(v.co[k] for v in g.vertices) for k in (0,1)];hi=[max(v.co[k] for v in g.vertices) for k in (0,1)]
    for v in g.vertices:
        for i,d in enumerate([w,h]):v.co[i]=d*((v.co[i]-lo[i])/(hi[i]-lo[i])-.5)
    o=bpy.data.objects.new(txt,g);col.objects.link(o);o.parent=parent;o.location=p;o.rotation_euler=(pi/2,0,angle)
    return o
fontfile=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
font=bpy.data.fonts.load(str(fontfile)) if fontfile.exists() else bpy.data.fonts[0]
def interp(data,x):
    for i in range(len(data)-1):
        a,b=data[i:i+2]
        if x<=b[0]+.00001:
            t=max(0,(x-a[0])/(b[0]-a[0]))
            prev=data[max(0,i-1)];nxt=data[min(i+2,len(data)-1)]
            def val(k):
                m=(b[k]-prev[k])/(b[0]-prev[0])*(b[0]-a[0])
                n=(nxt[k]-a[k])/(nxt[0]-a[0])*(b[0]-a[0])
                return a[k]+t*(m+t*(3*(b[k]-a[k])-2*m-n+t*(2*(a[k]-b[k])+m+n)))
            return [val(k) for k in range(1,len(a))]
    return data[-1][1:]
def seq(a,b,n):return [a+(b-a)*i/n for i in range(n+1)]
def both(half):
    return [(-x,y,z) for x,y,z in half[:0:-1]]+half
def clamp(x,l,h):return max(l,min(h,x))
def line(points,steps=4):
    pts=[(i,*p) for i,p in enumerate(points)]
    return [interp(pts,i) for i in seq(0,len(pts)-1,steps*(len(pts)-1))]
sides=(-1,1)
amber=mat('Amber','ff8c16',.3,0,.8)
glass=mat('Crystal','b7dffc',.15,.42,.3)
rim=mat('Titanium','6b7787',.23,.74)
spoiler=Model(); shell=Model(); cabin=Model(); aero=Model(); lights=Model(); details=Model()
# Shoulder, bonnet and squared rear deck, with raised arch returns.
axles=(-1.36,1.34)
sections=[(-2.282,.896,1.005,.982),(-2.14,.951,1.003,.981),(-1.68,.993,.988,.979),(-1.36,1.002,.962,.965),(-.98,.988,.947,.951),(-.68,.946,.943,.934),(.08,.929,.92,.905),(.75,.959,.892,.886),(1.34,.99,.847,.883),(1.79,.976,.808,.858),(2.09,.944,.777,.824),(2.265,.867,.75,.783)]
def shape(y):
    w,z,f=interp(sections,y)
    q=min(abs(y-v)for v in axles)
    bot=.157 if q>.401 else .35+sqrt(max(0,.401**2-q*q))
    shoulder=max(bot+.047,f-.118)
    return both([(w*x,y,h) for x,h in [
        (0,z),(.39,z-.003),(.48,z-.009),(.56,z-.029),(.69,z-.029),
        (.8,(z+f)*.5-.013),(.893,f),(.928,f-.003),(.963,f-.026),
        (.976,f-.056),(.99,shoulder+.013),(1,shoulder),(.998,shoulder-.019),
        (.985,bot+(shoulder-bot)*.52),(.968,bot+.023),(.937,bot),(.78,bot)]])
ys=sorted(set(seq(-2.282,2.265,104)+[y+j for y in axles for j in [-.4011,-.401,.401,.4011]]))
shell.grid([shape(y)for y in ys],paint)
def cap(sign,obj,m,rows):
    obj.grid([both([(t*w,sign*(y-(t**6)*curve),z-.009*t*t) for t in (0,.25,.5,.75,.86,.92,.965,1)])for z,y,curve,w in rows],m,True,sign>0)
cap(1,shell,paint,[(.149,2.316,.165,.938),(.19,2.341,.165,.96),(.225,2.337,.165,.965),(.451,2.308,.155,.958),(.487,2.346,.156,.963),(.531,2.341,.145,.962),(.563,2.297,.14,.95),(.72,2.284,.134,.94),(.761,2.274,.136,.92),(.796,2.003,.144,.902)])
cap(-1,shell,paint,[(.157,2.24,.098,.94),(.293,2.305,.114,.965),(.396,2.34,.119,.982),(.601,2.326,.115,.981),(.626,2.315,.105,.981),(.663,2.288,.097,.96),(.896,2.291,.105,.965),(.969,2.296,.096,.95),(1.008,2.278,.09,.928),(1.01,2.17,.085,.917)])
cap(1,aero,wing,[(.115,2.356,.161,.969),(.14,2.386,.18,.988),(.164,2.376,.197,.974),(.174,2.298,.162,.951)])
cap(-1,aero,wing,[(.111,2.287,.165,.958),(.212,2.309,.145,.962),(.319,2.314,.126,.969),(.333,2.303,.135,.978)])
aero.cube((0,0,.219),(1.55,4.478,.145),black)
# Glazing, slim painted A-pillars, thick rear sails and raked rear glass.
roof=[(-1.738,.762,.969,.944),(-1.415,.726,1.204,1.153),(-.996,.691,1.411,1.35),(-.82,.687,1.443,1.391),(-.41,.689,1.455,1.407),(-.076,.705,1.428,1.379),(.073,.716,1.379,1.331),(.426,.752,1.13,1.095),(.823,.807,.871,.854)]
def canopy(y):
    w,z,f=interp(roof,y)
    return both([(w*t,y,z+(f-z)*(.53*t*t+.47*t**6))for t in (0,.23,.5,.73,.92,.972,1)])
for low,high,material in [(-1.738,-1.021,window),(-1.021,.001,paint),(.001,.823,window)]:
    cabin.grid([canopy(y)for y in seq(low,high,16)],material)
for y in [-1.021,.001,.795]:cabin.tube(canopy(y),.009,black)
for t in sides:
    rail=[]
    for y in seq(-1.738,.823,52):
        w,z,f=interp(roof,y);W,Z,F=interp(sections,y)
        rail.append([(w*t,y,f),(t*(w+.025),y,f-.012),(t*(w+.047),y,f-.037),(t*.909*W,y,F-.012)])
    cabin.grid(rail[:14],paint,True,t<0)
    cabin.grid(rail[13:],window,True,t<0)
    cabin.tube([r[1] for r in rail],.029,paint)
    cabin.tube([r[-1] for r in rail[13:]],.014,black)
    cabin.tube([r[2] for r in rail[13:]],.014,black)
    cabin.tube(rail[13][1:],.035,paint)
    cabin.tube(rail[24][1:],.041,black)
    cabin.tube(rail[25][1:],.008,trim)
    for axle in axles:
        arch=[]
        for theta in seq(0,pi,38):
            y=axle+.401*cos(theta);w=interp(sections,y)[0]
            arch.append([(t*(w-.027),y,.35+.39*sin(theta)),(t*(w+.01),y,.35+.405*sin(theta)),(t*w,y,.35+.43*sin(theta))])
        shell.grid(arch,paint,True,t>0)
        aero.tube([r[0]for r in arch],.011,black)
        aero.tube([(t*.72,axle,.35),(t*.773,axle,.35)],.394,black,32)
    shell.cube((t*.915,-.01,.188),(.119,1.98,.105),paint)
    aero.cube((t*.934,-.01,.132),(.136,2.012,.035),wing)
    for j in range(3):
        details.beam((t*.989,.745+.057*j,.447),(t*.973,.67+.057*j,.616),.023,black)
    # Character line, handle, window seals and flush door joints.
    def side(y,z,r=1):return (t*r*interp(sections,y)[0],y,z)
    details.tube(line([side(y,z,r) for y,z,r in [(.65,.847,.983),(.684,.701,1),(.67,.386,.982),(.598,.27,.979),(-.655,.27,.98),(-.728,.451,.989),(-.728,.828,1),(-.692,.918,.975)]]),.004,black)
    details.cube(side(-.546,.774,.997),(.016,.194,.04),trim)
    details.cube(side(-.546,.782,1.009),(.013,.161,.021),paint)
    details.tube([side(y,.287,.982)for y in seq(-.93,.89,18)],.006,wing)
    details.tube([(t*.642,y,interp(sections,y)[1]-.024)for y in seq(.838,2.23,30)],.004,trim)
    # A pair of louvres per side and body coloured mirrors.
    for j in range(4):
        y=1.245+j*.064;z=interp(sections,y)[1]
        details.cube((t*.334,y,z-.002),(.184,.046,.017),wing,rx(-.145))
    details.tube([(t*.857,.547,.895),(t*1.07,.613,.944)],[.035,.023],wing)
    details.orb((t*1.069,.636,.962),(.144,.091,.069),paint,20)
    details.orb((t*1.077,.59,.954),(.124,.062,.054),trim)
    cabin.orb((t*1.077,.555,.952),(.109,.033,.039),silver,18)
    # Smoked rectangular housings with recessed twin projectors.
    def lens(x,y,z,r,m,d=.01,n=32):
        lights.tube([(t*x,y,z),(t*x,y+(d if y>0 else -d),z)],r,m,n)
    def halo(x,y,z,r,m,d):
        lights.tube([(t*x+r*cos(th),y,z+r*sin(th))for th in seq(0,tau,40)],d,m,7,False)
    shell.cube((t*.661,2.244,.644),(.529,.124,.207),paint,rot(-t*.185))
    lights.cube((t*.657,2.284,.642),(.504,.067,.186),black,rot(-t*.185))
    for j,x in enumerate((.529,.731)):
        y=2.347-j*.039
        lens(x,y-.04,.646,.085,rim,.042)
        lens(x,y+.002,.646,.074,trim)
        lights.orb((t*x,y+.008,.646),(.05,.024,.05),glass,18)
        halo(x,y+.015,.646,.062,lamp,.008)
    lights.beam((t*.44,2.371,.568),(t*.811,2.299,.569),.012,lamp)
    lights.cube((t*.862,2.291,.643),(.042,.025,.146),amber,rot(-t*.31))
    lights.cube((t*.935,1.975,.608),(.02,.111,.032),amber,rot(t*.18))
    # Corner inlets, side ducts and vertical lower fins.
    shell.cube((t*.756,2.264,.337),(.308,.086,.222),paint,rot(-t*.29))
    aero.cube((t*.756,2.308,.337),(.265,.041,.197),black,rot(-t*.29))
    for j in range(3):aero.cube((t*.755,2.331,.273+.056*j),(.23,.015,.013),trim,rot(-t*.29))
    details.beam((t*.616,2.344,.214),(t*.552,2.342,.474),.043,paint,.067)
    # Large annular tail lamps and smaller concentric inner lamps.
    for x,r in [(.738,.134),(.446,.103)]:
        y=-2.319+.037*(x/.738)**6
        lens(x,y+.076,.804,r+.01,black,.084,40)
        lens(x,y-.008,.804,r,rim,.008,40)
        lens(x,y-.016,.804,r-.008,tail,.012,40)
        halo(x,y-.032,.804,r*.76,led,.011)
        halo(x,y-.032,.804,r*.59,led,.005)
        lens(x,y-.029,.804,r*.42,black,.006)
        lens(x,y-.035,.804,r*.27,tail if x>.6 else glass,.004)
    lights.cube((t*.778,-2.323,.415),(.205,.012,.035),tail,rot(.254*t))
    for j in range(2):aero.cube((t*(.105+j*.214),-2.27,.18),(.022,.258,.174),wing,rx(-.197))
    # Low deck spoiler. The optional competition wing replaces it.
    spoiler.cube((t*.582,-2.07,1.024),(.068,.156,.06),paint,rx(-.1))
for j in range(2):
    x=-.788+j*.171
    details.grid([[(x+r*cos(th),y,.245+r*sin(th))for th in seq(0,tau,32)]for r,y in [(.082,-2.285),(.082,-2.413),(.068,-2.418),(.067,-2.373)]],silver)
    details.tube([(x,-2.301,.245),(x,-2.405,.245)],.068,black,24)
spoiler.grid([[(x,y+.067*x**6,z+.014*x*x)for y,z in [(-2.31,1.079),(-2.299,1.094),(-2.05,1.069),(-2.023,1.052),(-2.218,1.047)]]for x in seq(-.93,.93,21)],paint,True,True,True)
spoiler.beam((-.211,-2.317,1.07),(.211,-2.317,1.07),.016,led)
# Open centre intake and visible intercooler fins.
cap(1,aero,black,[(.203,2.354,.016,.603),(.454,2.349,.014,.538),(.469,2.348,.012,.526)])
for j in range(10):aero.cube((0,2.359,.233+j*.022),(1.04,.01,.012),alloy)
for t in sides:aero.cube((t*.444,2.366,.334),(.022,.012,.227),trim)
aero.cube((0,2.305,.635),(.83,.035,.157),black)
for j in range(5):aero.cube((0,2.327,.574+j*.031),(.822,.014,.009),trim)
aero.cube((0,2.34,.636),(.166,.012,.078),black)
label('K',(0,2.352,.64),.097,.052,silver,car,pi,body)
aero.cube((0,-2.345,.49),(.51,.037,.168),wing)
label('R34-X',(0,-2.368,.493),.375,.082,badge,car,0,body)
label('K A I R O',(0,-2.301,.81),.409,.049,silver,car,0,body,0)
label('AWD',(.614,-2.335,.551),.153,.038,silver,car,0,body)
for name,obj in [('Kairo_Shell',shell),('Aero',aero),('DeckSpoiler',spoiler),('Canopy',cabin),('Details',details),('Optics',lights)]:obj.obj(name,car,body)
# Six-spoke cast wheels with polished lips and ventilated rotors.
for t in sides:
    w=Model()
    def ring(r,d):return [(t*d,r*cos(a),r*sin(a))for a in seq(0,tau,48)]
    w.grid([ring(r,d)for r,d in [(.239,-.138),(.301,-.138),(.338,-.119),(.349,-.091),(.349,.091),(.338,.119),(.301,.138),(.24,.139)]],rubber,True,t<0)
    for k in (-.059,0,.059):w.grid([ring(.3496,k-.005),ring(.3496,k+.005)],black,True,t<0)
    w.grid([ring(r,d)for r,d in [(.26,.139),(.255,.146),(.246,.149),(.232,.133),(.226,-.098)]],silver,True,t<0)
    w.tube([(t*.046,0,0),(t*.071,0,0)],.196,alloy,32)
    w.tube([(t*.079,0,0),(t*.127,0,0)],.067,rim,28)
    w.tube([(t*.126,0,0),(t*.137,0,0)],.028,black,20)
    def sp(r,a,d):return(t*d,r*cos(a),r*sin(a))
    for j in range(6):
        th=tau*j/6
        w.beam(sp(.044,th,.105),sp(.239,th+.093,.14),.049,rim,.044)
        w.tube([sp(.046,th,.125),sp(.046,th,.138)],.009,silver,8)
        for k in range(4):w.tube([sp(.167,th+k*.261,.071),sp(.167,th+k*.261,.074)],.007,black,6)
    for y,front in [(axles[1],'F'),(axles[0],'R')]:
        wh=w.obj('Wheel'+front+('R' if t==1 else 'L'),car,carroot,(t*.844,y,.349))
        brake=Model();brake.cube((t*.087,-.149,0),(.031,.064,.175),brass)
        brake.obj('Caliper',car,body,wh.location)
# A useful material preview when the project is opened in Blender.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            space.region_3d.view_distance=6.9
            space.region_3d.view_location=(0,0,.68)
            space.region_3d.view_rotation=V((5,-7,-2.2)).to_track_quat('-Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/Kairo-R34-X.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/Kairo.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
