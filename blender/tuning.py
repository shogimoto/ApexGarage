"""Build the 30 original part models and render the transparent workshop atlas.
Run with Blender 4.3 from the project root. Order follows src/tuning.js.
"""
import bpy,sys
kairo="--kairo" in sys.argv
rotary="--akari" in sys.argv
venom="--venom" in sys.argv
from math import sin,cos,pi,tau
from mathutils import Vector,Matrix
from pathlib import Path
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='Apex Garage | Motorsport components'
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.38,.43,.52)
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.use_denoising=False
scene.cycles.max_bounces=4
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.resolution_x=1440;scene.render.resolution_y=200 if kairo or rotary or venom else 1200
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=95
scene.render.filepath=str(base/'assets/textures'/('venom.webp' if venom else 'akari.webp' if rotary else 'kairo.webp' if kairo else 'tuning.webp'))
look=Vector((.44,-1,.61)).normalized().to_track_quat('Z','Y')
right=look@Vector((1,0,0));up=look@Vector((0,1,0));front=look@Vector((0,0,1))
cache={}
def material(name,col,metal=.65,rough=.27):
    m=bpy.data.materials.new(name);m.use_nodes=True
    c=tuple((int(col[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    m.diffuse_color=c
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=c
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    return m
alloy=material('Forged aluminium','dbe3eb',.85)
iron=material('Gunmetal','626c7c')
steel=material('Ground steel','a2b1c6',.81)
black=material('Graphite','222937',.32)
rubber=material('Rubber','252833',.08,.54)
tread=material('Tread','393f4a',.1,.48)
red=material('Crimson','ff1829',.29)
gold=material('Anodised gold','ffad23')
blue=material('Sapphire','188def',.4)
white=material('Pearl','fffbf6',.28)
def solid(kind,m,p,size,rot=(0,0,0),radius=0):
    key=(kind,m.name,radius)
    if key not in cache:
        if kind=='Box':bpy.ops.mesh.primitive_cube_add(size=1)
        if kind=='Barrel':bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=1,depth=1)
        if kind=='Hoop':bpy.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=radius,major_segments=48,minor_segments=12)
        seed=bpy.context.object;me=seed.data;me.materials.append(m)
        for f in me.polygons:f.use_smooth=kind=='Hoop' or kind=='Barrel' and len(f.vertices)==4
        cache[key]=me;bpy.data.objects.remove(seed,do_unlink=True)
    obj=bpy.data.objects.new(kind,cache[key])
    collection.objects.link(obj)
    obj.location=p;obj.scale=size;obj.rotation_euler=rot
    if kind=='Box' and min(size)>.062:
        b=obj.modifiers.new('Corner chamfer','BEVEL');b.width=.045;b.segments=2
    return obj
X=(0,pi/2,0);Y=(pi/2,0,0);Z=(0,0,0)
def box(m,p,size,rot=Z):return solid('Box',m,p,size,rot)
def cyl(m,p,r,d,rot=Z):return solid('Barrel',m,p,(r,r,d),rot)
def ring(m,p,r,t,rot=Z):return solid('Hoop',m,p,(r,r,r),rot,round(t/r,4))
def pipe(m,r,pts):
    path=bpy.data.curves.new('Tube','CURVE');path.dimensions='3D';path.resolution_u=9
    path.bevel_depth=r;path.bevel_resolution=3;path.use_fill_caps=True
    line=path.splines.new('BEZIER');line.bezier_points.add(len(pts)-1)
    for cp,p in zip(line.bezier_points,pts):
        cp.co=p;cp.handle_left_type=cp.handle_right_type='AUTO'
    path.materials.append(m)
    obj=bpy.data.objects.new('Tube',path);collection.objects.link(obj);return obj
def bolts(r,count,z,m=alloy,size=.044):
    for i in range(count):
        a=tau*i/count;cyl(m,(r*cos(a),r*sin(a),z),size,.064)
def gear(x,r,w,teeth=24):
    cyl(steel,(x,0,0),r,w,X)
    for i in range(teeth):
        a=tau*i/teeth
        box(alloy,(x,r*cos(a),r*sin(a)),(w,.115,r*3.1/teeth),(a,.12,0))
    for k in (-1,1):
        cyl(iron,(x+k*w*.51,0,0),r*.78,.041,X)
        ring(alloy,(x+k*w*.59,0,0),r*.49,.04,X)
def render_part(i):
    if i==0:
        box(iron,(0,0,0),(2.6,1.8,.51))
        for x in range(-8,9):box(steel,(x*.135,0,.32),(.079,1.62,.16))
        box(black,(0,0,.415),(1.2,.65,.1))
        for j in range(3):box(gold,(-.29+j*.29,0,.476),(.132,.41,.035),(0,0,-.3))
        for x in [-.73,0,.73]:
            box(black,(x,-1.03,0),(.68,.35,.41))
            for j in range(6):box(gold,(x-.24+j*.093,-1.218,0),(.035,.06,.21))
    elif i==1:
        for x in [-.69,.69]:
            cyl(alloy,(x,0,.6),.61,.95)
            for k in range(3):ring(iron,(x,0,.71+k*.122),.605,.021)
            cyl(iron,(x,0,1.08),.46,.01)
            cyl(steel,(x,0,1.09),.38,.012)
            box(iron,(x,0,-.37),(.29,.22,1.15))
            box(alloy,(x,-.12,-.38),(.19,.084,1.11))
            ring(steel,(x,0,-1),.29,.125,Y)
    elif i==2:
        for j in [-1,1]:
            y=j*.42;cyl(iron,(0,y,0),.145,3.8,X)
            for k in range(12):
                x=k*.27-1.42
                cyl(alloy,(x,y+.1*cos(k),.1*sin(k)),.23,.14,X)
                cyl(steel,(x+.112,y,0),.196,.06,X)
            cyl(gold,(-1.73,y,0),.39,.21,X)
            ring(steel,(-1.74,y,0),.39,.037,X)
    elif i==3:
        box(steel,(0,0,0),(3.3,1.18,.92))
        for j in range(4):
            x=-1.195+j*.79
            cyl(iron,(x,0,.464),.375,.04)
            for k in (-1,1):
                cyl(alloy,(x,k*.17,.49),.138,.041)
                ring(alloy,(x,-.61,0),.227,.061,Y)
            cyl(black,(x,-.611,0),.202,.024,Y)
        for k in (-1,1):box(alloy,(0,.57*k,.23),(3.46,.13,.177))
    elif i==4:
        cyl(iron,(0,.4,0),.77,.74,Y);ring(steel,(0,.16,0),.75,.24,Y)
        pipe(alloy,.274,[(-.61,0,.38),(-.33,0,.8),(.42,0,.92),(1.28,0,.92)])
        ring(alloy,(0,-.26,0),.69,.34,Y)
        cyl(black,(0,-.575,0),.477,.024,Y);ring(alloy,(0,-.61,0),.474,.084,Y)
        for k in range(13):
            a=tau*k/13
            box(steel,(.28*cos(a),-.61,.28*sin(a)),(.34,.065,.044),(0,-a+.44,0))
        cyl(gold,(0,-.68,0),.119,.148,Y);cyl(blue,(1.27,0,.92),.304,.22,X)
    elif i==5:
        for k in range(38):
            a=tau*k/38
            box(red,(.65*cos(a),.65*sin(a),0),(.157,.082,1.18),(0,0,a))
        for k in [-1,1]:cyl(iron,(0,0,.59*k),.77,.14)
        ring(alloy,(0,0,.676),.596,.058);cyl(black,(0,0,.68),.529,.039)
    elif i==6:
        box(black,(-.64,0,0),(1.42,1.3,1.09))
        for j in range(8):box(iron,(-.64,-.49+j*.144,.56),(1.31,.048,.045))
        pipe(iron,.365,[(0,0,0),(.53,0,0),(1.01,-.4,0),(1.01,-.94,0)])
        for y in [-.81,-.95]:cyl(blue,(1.01,y,0),.39,.115,Y)
        cyl(black,(1.01,-1.025,0),.31,.05,Y)
    elif i==7:
        box(steel,(0,0,.93),(2.95,.18,.52))
        for k in range(4):
            x=-1.16+.77*k
            pipe(alloy,.17,[(x,0,.94),(x,-.61,.93),(x,-.72,.23),(x*.4,-.54,-.48),(0,-.51,-.72)])
            ring(gold,(x,-.19,.94),.17,.026,Y)
        cyl(steel,(0,-.5,-.88),.34,.38)
    elif i in [8,9]:
        cyl(steel,(0,0,0),.52,1.51,X)
        for k in [-1,1]:
            ring(alloy,(.73*k,0,0),.51,.059,X)
            cyl(iron,(.87*k,0,0),.34,.27,X)
            cyl(alloy,(1.19*k,0,0),.227,.62,X)
        if i==8:
            for j in range(-4,5):ring(gold,(.13*j,0,0),.52,.022,X)
        else:
            for k in [-1,1]:
                cyl(blue,(1.39,k*.292,0),.266,.62,X)
                cyl(black,(1.699,k*.292,0),.22,.025,X)
                ring(alloy,(1.71,k*.292,0),.226,.022,X)
    elif i in [10,11,12]:
        cyl(iron,(0,0,0),.265,2.4,X)
        if i==10:
            gear(-.51,.87,.23,28);cyl(iron,(0,0,0),.62,1.21,X);gear(.55,.53,.2)
            for j in range(5):ring(steel,(j*.15-.25,0,0),.62,.039,X)
        else:
            gear(-.66,.86 if i==11 else .57,.41,28)
            gear(.01,.66,.29);gear(.68,.49 if i==11 else .81,.38,24)
            cyl(gold,(1.08,0,0),.343,.12,X)
    elif i in [13,14]:
        cyl(steel,(0,0,0),1,.21);ring(iron,(0,0,.12),.96,.07);cyl(black,(0,0,.13),.79,.03)
        for j in range(12):
            a=tau*j/12
            box(gold if i==13 else alloy,(.54*cos(a),.54*sin(a),.17),(.49,.19,.102),(0,0,a))
        cyl(iron,(0,0,.22),.34,.11);bolts(.18,6,.298);bolts(.87,12,.14)
    elif i in [15,16]:
        for x in [-.58,.58]:
            if i==16:
                cyl(gold,(x,0,-.58),.208,1.49)
                cyl(alloy,(x,0,.42),.118,.87)
                for z in [-.5,.87]:cyl(iron,(x,0,z),.437,.151)
                ring(iron,(x,0,-1.47),.17,.094,Y)
            pipe(red if i==15 else blue,.071,[(x+.338*cos(j*pi/8),.338*sin(j*pi/8),j*.016-.78+(i-15)*.27) for j in range(97)])
    elif i in [17,18]:
        pipe(red if i==17 else blue,.122,[(-1.85,-.59,.18),(-1.64,.41,.18),(-1.12,.51,0),(0,.48,0),(1.12,.51,0),(1.64,.41,.18),(1.85,-.59,.18)])
        for k in (-1,1):
            box(iron,(k*.97,.5,0),(.31,.43,.45))
            ring(steel,(1.85*k,-.59,.21),.145,.077)
    elif i==19:
        cyl(steel,(0,0,0),.184,2.4,X)
        pipe(gold,.116,[(-.6,0,0),(-.74,0,.52),(-.87,0,.89)])
        for k in (-1,1):
            cyl(alloy,(k*1.52,0,0),.082,1.48,X)
            for j in range(9):ring(rubber,(k*(.85+j*.079),0,0),.15,.048,X)
    elif i==20:
        for k in [-1,1]:
            box(red,(0,k*.46,0),(2.28,.72,.26))
            for j in (-1,1):
                box(rubber,(j*.48,k*.46,.22),(.897,.64,.19))
                cyl(steel,(j*1.08,k*.46,.1),.064,.14)
    elif i==21:
        cyl(iron,(0,0,0),1,.19);cyl(black,(0,0,.12),.49,.18)
        bolts(.26,5,.239);bolts(.79,22,.083,black,.026);bolts(.9,26,.083,black,.025)
        box(gold,(.81,-.13,.14),(.48,1.05,.48),(0,0,-.18))
        for j in [-1,0,1]:box(iron,(.81+j*.05,-.13+j*.27,.397),(.23,.081,.017))
    elif i in [22,23,24,26]:
        ring(rubber,(0,0,0),.763,.208,Y)
        cyl(rubber,(0,0,0),.959,.455,Y)
        cyl(black,(0,-.247,0),.64,.043,Y)
        ring(gold if i==26 else steel,(0,-.28,0),.621,.042,Y)
        if i!=23:
            for j in range(52):
                a=tau*j/52
                for k in [-1,1]:
                    box(tread,(.964*cos(a),k*.131,.964*sin(a)),(.052,.227,.091),(k*(.42 if i==24 else .18),-a,0))
        for j in range(10):
            a=tau*j/10
            box(gold if i==26 else iron,(.332*cos(a),-.286,.332*sin(a)),(.563,.072,.062),(0,-a+.13,0))
        cyl(iron,(0,-.305,0),.131,.117,Y)
        ring([white,gold,blue,gold,gold][i-22],(0,-.208,0),.781,.017,Y)
    elif i==25:
        box(black,(0,0,0),(2.52,1.71,.105))
        for i in [-1,1]:
            for j in range(6):box(iron,(i*.621,j*.14-.32,.089),(.56,.094,.088),(0,0,.41*i))
    elif i in [27,28]:
        box(black,(0,0,0),(3.1,1,.097))
        for x in ([-1.42,1.42] if i==27 else [-1.4,-.78,-.31,.31,.78,1.4]):
            box(iron,(x,0,.193),(.068,1.23,.437),(.26,0,0))
        box(red,(0,-.54,0),(3.14,.088,.088))
    elif i==29:
        box(iron,(0,0,.511),(3.4,.789,.142),(-.18,0,0))
        for k in [-1,1]:
            box(black,(1.68*k,0,.49),(.087,1.04,.59))
            box(steel,(.87*k,0,0),(.104,.31,1),(.41,0,0))
            box(black,(.87*k,.22,-.44),(.29,.55,.08))
        box(red,(0,-.36,.63),(3.37,.066,.082))

def kairo_part(i):
    if i==0:
        render_part(0)
        box(blue,(0,0,.49),(1.72,.92,.16))
        box(black,(0,0,.58),(1.45,.62,.06))
        for j in range(5):box(white,(-.51+j*.26,0,.615),(.137,.38,.023),(0,0,-.32))
    if i==1:
        for x in [-1.23,1.23]:
            n=len(collection.objects)
            render_part(4)
            for part in list(collection.objects)[n:]:part.location.x+=x
            ring(blue,(x,-.633,0),.534,.052,Y)
    if i==2:
        box(iron,(0,0,0),(3.39,.48,1.36))
        for j in range(17):box(alloy,(0,-.26,-.643+j*.08),(3.44,.05,.04))
        for side in (-1,1):
            box(alloy,(side*1.77,0,0),(.27,.58,1.53))
            cyl(steel,(side*2.08,0,-.36),.221,.53,X)
            cyl(blue,(side*2.18,0,-.36),.241,.22,X)
    if i==3:
        for s in (-1,1):
            x=s*.48
            pipe(steel,.31,[(x,-1.47,-.33),(x,-.47,-.33),(x,.31,.14),(x,1.65,.18)])
            cyl(iron,(x,.92,.16),.37,.677,Y)
            ring(gold,(x,1.23,.16),.39,.041,Y)
            ring(alloy,(x,-1.43,-.33),.327,.105,Y)
            cyl(black,(x,-1.49,-.33),.243,.02,Y)
    if i==4:
        cyl(iron,(0,0,0),.89,1.34,X)
        for j in range(-4,5):cyl(steel,(j*.155,0,0),.945,.061,X)
        for s in [-1,1]:
            cyl(blue,(s*.75,0,0),.866,.18,X)
            cyl(iron,(s*1.15,0,0),.424,.71,X)
            ring(alloy,(s*1.503,0,0),.415,.094,X)
        cyl(steel,(0,-.934,0),.424,.91,Y)
        ring(blue,(0,-1.413,0),.457,.093,Y)
        box(black,(0,.02,1.04),(1.1,.89,.41))

def akari_part(i):
    if i==0:
        render_part(0)
        for x in [-.82,.82]:
            box(red,(x,.03,.424),(.21,1.52,.109))
    elif i in [1,2,3]:
        # Rotor, epitrochoidal port liner and machined side housing.
        count=120
        def outline(a):
            if i==1:
                return (1+.118*cos(3*a))*cos(a),(1+.118*cos(3*a))*sin(a)
            if i==2:return cos(a)+.143*cos(3*a),sin(a)+.143*sin(3*a)
            return 1.22*cos(a),sin(a)
        loops=[]
        for z,r,bore in [(-.29,1,0),(.23,1,0),(.28,.965,0),(.28,.92,0),
                          (.255,.9,0),(.255,.854,0),(.279,.834,0),(.279,.54,1),(-.29,.54,1)]:
            row=[]
            for j in range(count):
                a=tau*j/count
                x,y=(cos(a),sin(a)) if bore else outline(a)
                row.append((r*x,r*y,z))
            loops.append(row)
        mesh=bpy.data.meshes.new('Shell')
        rings=len(loops)
        faces=[]
        for k in range(rings):
            for j in range(count):
                faces.append([u*count+v for u,v in [(k,j),(k,(j+1)%count),((k+1)%rings,(j+1)%count),((k+1)%rings,j)]])
        mesh.from_pydata([v for row in loops for v in row],[],faces)
        for m in [iron,alloy,gold,steel,black]:mesh.materials.append(m)
        for k,f in enumerate(mesh.polygons):
            f.material_index=[0,1,3,4,2 if i==1 else 4,1,3,0,0][k//count]
            f.use_smooth=k//count in (0,7)
        o=bpy.data.objects.new('Machined face',mesh);collection.objects.link(o)
        ring(alloy,(0,0,.276),.535,.023)
        if i==1:
            for j in range(30):
                a=tau*j/30
                box(steel,(.513*cos(a),.513*sin(a),.01),(.091,.059,.52),(0,0,a))
            for j in range(3):
                a=tau*j/3
                box(gold,(1.11*cos(a),1.11*sin(a),0),(.038,.062,.56),(0,0,a))
                cyl(black,(.76*cos(a),.76*sin(a),.28),.103,.013)
        else:
            for j in range(12):
                a=tau*j/12;x,y=outline(a)
                cyl(black,(x*.945,y*.945,.28),.035,.023)
            for x in [-1,1]:
                for y in [-1,1]:
                    p=(x*.757,y*.23,.282)
                    solid('Barrel',gold if i==2 else alloy,p,(.129,.15,.02))
                    solid('Barrel',black,(*p[:2],.296),(.11,.132,.013))
        if i==3:
            for j in range(5):box(alloy,(0,-.887,.16-j*.093),(1.21,.16,.029))
    else:
        for x in [-.67,.67]:
            box(steel,(x,.5,.5),(.74,.135,.82))
            pipe(alloy,.246,[(x,.48,.5),(x,-.21,.49),(x*.77,-.694,.10),(x*.32,-.975,-.29)])
            for z in [.189,.807]:
                for dx in [-.287,.287]:cyl(black,(x+dx,.421,z),.055,.046,Y)
        cyl(steel,(0,-1.23,-.29),.39,.76,Y)
        cyl(black,(0,-1.63,-.29),.345,.025,Y)
        ring(gold,(0,-1.626,-.29),.389,.043,Y)

def venom_part(i):
    violet=material('Plum anodised '+str(i),'9c4df5',.54)
    if i==0:
        render_part(0)
        box(violet,(0,0,.49),(2.09,1.289,.165))
        for x in [-.45,0,.45]:box(white,(x,0,.58),(.208,.83,.03),(0,0,-.34))
    if i==1:
        cyl(iron,(0,0,0),.828,.72,Y)
        for j in range(8):ring(steel,(0,-.294+j*.085,0),.815,.037,Y)
        for j in [-1,1]:cyl(violet,(0,j*.372,0),.93,.085,Y)
        cyl(black,(0,-.429,0),.755,.074,Y)
        cyl(alloy,(0,-.471,0),.288,.191,Y)
        cyl(iron,(0,-.577,0),.167,.04,Y)
        for k in range(7):
            a=tau*k/7
            box(violet,(.481*cos(a),-.469,.481*sin(a)),(.525,.08,.105),(0,-a,0))
            cyl(alloy,(.623*cos(a),-.519,.623*sin(a)),.044,.056,Y)
    if i==2:
        box(steel,(0,0,0),(2.426,1.35,.56))
        for j in range(18):box(black,(-1.029+j*.121,0,.286),(.042,1.18,.027))
        for side in (-1,1):
            box(violet,(1.245*side,0,0),(.192,1.52,.631))
            for y in [-.412,.412]:cyl(alloy,(side*1.478,y,0),.144,.363,X)
    if i==3:
        for t in [-1,1]:
            box(iron,(t*.887,0,.617),(.121,2.1,.413))
            for j in range(4):
                x=t*(.973+.21*j);y=-.77+.502*j
                pipe(steel,.116,[(t*.867,y,.637),(x+.19*t,y,.637),(x+.19*t,y,.105),
                    (x+.19*t,-1.099,-.22),(t*(1.34+.121*(j%2)),-1.479,-.157-.135*(j//2))])
            cyl(iron,(t*1.398,-1.566,-.229),.254,.463,Y)
            ring(alloy,(t*1.398,-1.788,-.229),.241,.036,Y)
            cyl(black,(t*1.398,-1.816,-.229),.21,.032,Y)
    if i==4:
        cyl(iron,(0,0,0),.856,1.38,X)
        for j in range(8):cyl(steel,(j*.119-.488,0,0),.888,.036,X)
        gear(-.624,1.16,.205,35)
        for t in [-1,1]:
            cyl(violet,(t*.789,0,0),.652,.27,X)
            cyl(steel,(t*1.071,0,0),.291,.459,X)

names=['V8 ECU','Upper pulley','Charge cooler','4-into-1 headers','Clutch pack LSD'] if venom else ['Ignition ECU','Rotors','Street port','Side plates','Collector'] if rotary else ['Boost ECU','Twins','Intercooler','Downpipes','Centre diff'] if kairo else ['ECU','Forged pistons','Cams','Head','Turbo','Air filter','Intake','Headers','Catalyst','Exhaust','Limited slip','Short gears','Long gears','Clutch','Flywheel','Springs','Coilovers','Front stabilizer','Rear stabilizer','Steering','Brake pads','Ceramic brake','Sport','Slick','Rain','Carbon','Rims','Splitter','Diffuser','Wing']
for i,name in enumerate(names):
    collection=bpy.data.collections.new(f'{i+1:02d} {name}');scene.collection.children.link(collection)
    (venom_part if venom else akari_part if rotary else kairo_part if kairo else render_part)(i)
    bpy.context.view_layer.update()
    pts=[o.matrix_world@Vector(p) for o in collection.objects for p in o.bound_box]
    def bounds(v):
        a=[v.dot(p) for p in pts];return (min(a)+max(a))/2,max(a)-min(a)
    cx,w=bounds(right);cy,h=bounds(up)
    k=min(2.53/w,1.72/h)
    centre=right*((i%5-2)*2.88-cx*k)+up*((0 if kairo or rotary or venom else 2.5-i//5)*2-cy*k)
    for o in collection.objects:
        o.scale*=k;o.location=o.location*k+centre
for pos,power,tint,sz in [((-8,-7,11),2700,(1,.96,.89),8),((7,3,7),3200,(.72,.84,1),6),((3,-8,2),760,(.76,.86,1),4)]:
    lamp=bpy.data.lights.new('Softbox','AREA');lamp.energy=power;lamp.size=sz;lamp.color=tint
    o=bpy.data.objects.new('Softbox',lamp);scene.collection.objects.link(o)
    o.location=pos;o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Parts catalogue');cam.type='ORTHO';cam.ortho_scale=14.4
o=bpy.data.objects.new('Catalogue',cam);scene.collection.objects.link(o)
o.location=front*30;o.rotation_euler=look.to_euler();scene.camera=o
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender'/('Venom-Teile.blend' if venom else 'Akari-Teile.blend' if rotary else 'Kairo-Teile.blend' if kairo else 'Tuning.blend')),compress=True)
bpy.ops.render.render(write_still=True)
