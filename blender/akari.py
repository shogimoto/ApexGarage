"""APEX GARAGE · Akari RX-8R. Metres, +Y forward. Run with Blender 4.3."""
from pathlib import Path
import bpy
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='APEX GARAGE | Akari RX-8R'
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
car=collection('01   AKARI  /  RX-8R')
def empty(name,col,xyz=(0,0,0)):
    o=bpy.data.objects.new(name,None)
    col.objects.link(o);o.location=xyz;o.empty_display_type='PLAIN_AXES';o.empty_display_size=.34
    return o
carroot=empty('Akari',car)
body=empty('Coachwork',car);body.parent=carroot
import sys
sys.path.insert(0,str(base/'blender'))
from car_mesh import *
paint=mat('Kurenai','e50d48',.215,.38)
mats[paint].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.55
window=mat('Smoked','142833',.115,.42)
black=mat('Blackout','090b11',.59)
trim=mat('Graphite','272b35',.3,.46)
wing=mat('Carbon','181c24',.345,.26)
rubber=mat('Rubber','17181c',.88)
silver=mat('Polished','c7d0d5',.19,.76)
alloy=mat('Gunmetal','595f6a',.28,.6)
brass=mat('Ceramic','fc3612',.4,.27)
tail=mat('Ruby','d2060d',.25,0,.62)
led=mat('Brake','ff2716',.22,0,1.3)
lamp=mat('Daylight','e5fbff',.15,0,1.6)
badge=mat('WhiteStripe','f7f5e9',.33,.16)
amber=mat('Amber','ff8c16',.3,0,.8)
glass=mat('Crystal','b7dffc',.15,.42,.3)
rim=mat('Titanium','3d4653',.23,.74)
spoiler=Model(); shell=Model(); cabin=Model(); aero=Model(); lights=Model(); details=Model()
bronze=mat('Champagne','df9951',.255,.73)
pin=mat('GoldStripe','ffc271',.32,.22)
# Loft stations describe the recessed bonnet, high fender and rolled
# beltline independently. Front and rear axles have identical overhang clearance.
axles=(-1.335,1.335)
sections=[(-2.105,.907,.912,.894,.749),(-1.91,.956,.925,.931,.763),
 (-1.53,.975,.907,.934,.754),(-1.335,.978,.894,.927,.743),
 (-.94,.931,.88,.882,.721),(-.66,.902,.865,.848,.692),(-.12,.889,.85,.823,.667),
 (.65,.904,.813,.827,.69),(1.075,.946,.763,.854,.735),
 (1.335,.966,.732,.856,.752),(1.644,.947,.703,.811,.736),
 (1.899,.912,.659,.733,.628),(2.087,.872,.61,.671,.535)]
def cross(y):
    w,z,h,b=interp(sections,y)
    q=min(abs(y-k) for k in axles)
    arch=.329+sqrt(max(0,.381**2-q*q)) if q<=.381 else .156
    b=max(arch+.033,b)
    # Shoulder crown merges into the wheel return. The lower door bows inward.
    front=clamp((y-1.752)/.335,0,1)
    back=clamp((-1.766-y)/.339,0,1)
    points=[(0,z),(.32,z-.002),(.51,z-.009),(.572,z-.012),(.616,z-.01),
        (.648,z+.17*(h-z)),(.721,z+.58*(h-z)),(.789,h-.002),(.842,h+.003),
        (.904,h-.005),(.943,h-.022),(.981,h-.051),(.996,b+.012),(1,b),
        (.991,b-.009),(.963,.81*b+.19*arch),(.943,.39*b+.61*arch),
        (.968,arch+.04),(.976,arch),(.716,arch)]
    return both([(w*u,y+(.099*back-.150*front)*u**4,a) for u,a in points])
ys=sorted(set(seq(-2.105,2.087,152)+[a+s*r for a in axles for s in sides for r in [.38099,.38101]]))
shell.grid([cross(y) for y in ys],paint)
def cap(sign,obj,m,rows):
    grid=[both([(t*w,sign*(y-(t**4)*r),z+lift*t*t)for t in (0,.21,.42,.55,.72,.81,.9,.953,1)])
           for z,y,r,w,lift in rows]
    obj.grid(grid,m,True,sign>0)
    for t in sides:
        obj.grid([[(t*w,sign*(y-r),z+lift),(t*(w-.004),sign*(y-r-.073),z+lift),
                   (t*(w-.037),sign*(y-r-.245),z+lift-.022)]for z,y,r,w,lift in rows],m,True,sign*t>0)
cap(1,shell,paint,[(.128,2.205,.162,.926,.011),(.197,2.224,.181,.944,.009),
 (.331,2.216,.177,.94,.017),(.423,2.206,.18,.938,.018),(.466,2.206,.19,.936,.02),
 (.518,2.191,.191,.924,.027),(.567,2.167,.183,.915,.051),(.614,2.108,.158,.898,.068),
 (.65,1.925,.145,.842,.093)])
cap(-1,shell,paint,[(.114,2.094,.106,.932,.03),(.224,2.164,.109,.951,.017),(.322,2.176,.121,.958,.012),
 (.357,2.175,.121,.961,.017),(.522,2.164,.117,.962,.026),(.604,2.149,.128,.967,.013),
 (.659,2.134,.135,.965,.017),(.846,2.132,.131,.944,.014),(.884,2.121,.121,.932,.011),
 (.916,2.103,.114,.914,.006),(.93,1.884,.091,.907,-.002)])
cap(1,aero,wing,[(.083,2.24,.146,.947,.011),(.12,2.263,.157,.96,.01),
 (.145,2.249,.154,.951,.01),(.17,2.126,.165,.919,.024)])
cap(-1,aero,wing,[(.089,2.12,.115,.943,.009),(.144,2.18,.117,.971,.016),
 (.247,2.186,.125,.964,.016),(.296,2.19,.13,.946,.023),(.369,2.151,.11,.909,-.041)])
aero.cube((0,0,.183),(1.47,4.14,.137),black)
# Painted flying buttresses split the side window from the raked backlight.
roof=[(-1.866,.71,.918,.902),(-1.47,.685,1.098,1.048),(-1.086,.658,1.237,1.172),
 (-.81,.644,1.294,1.237),(-.432,.636,1.322,1.274),(-.126,.64,1.292,1.252),
 (.058,.657,1.231,1.194),(.462,.709,.988,.953),(.80,.754,.78,.776)]
def canopy(y):
    w,z,f=interp(roof,y)
    return both([(w*t,y,z+(f-z)*(.47*t*t+.53*t**6))for t in (0,.23,.47,.74,.91,.973,1)])
for low,high,finish in [(-1.866,-.98,window),(-.98,-.038,paint),(-.038,.8,window)]:
    cabin.grid([canopy(y)for y in seq(low,high,27)],finish)
for y in [-.98,-.038,.72,-1.827]:
    cabin.tube(canopy(y),.009,black)
for t in sides:
    rail=[]
    for y in seq(-1.866,.8,84):
        w,z,f=interp(roof,y);W,Z,F,B=interp(sections,y)
        rail.append([(w*t,y,f),(t*(w+.025),y,f-.003),(t*(w+.067),y,f-.04),(t*.914*W,y,F-.012)])
    cabin.grid(rail[:21],paint,True,t<0)
    cabin.grid(rail[20:],window,True,t<0)
    cabin.tube([r[1] for r in rail],.03,paint)
    cabin.tube([r[2] for r in rail[20:]],.012,black)
    cabin.tube([r[-1] for r in rail[20:]],.016,black)
    cabin.tube(rail[20][1:],.054,paint)
    cabin.tube(rail[40][1:],.024,black)
    cabin.poly([rail[20][1],rail[32][-1],rail[20][-1]],paint,t<0)
    details.tube([rail[20][2],rail[32][-1],rail[41][-1]],.009,trim)
    for axle in axles:
        arch=[]
        for th in seq(0,pi,50):
            y=axle+.381*cos(th)
            w=interp(sections,y)[0]
            arch.append([(t*(w-.032),y,.329+.377*sin(th)),
                (t*(w+.015),axle+.387*cos(th),.329+.387*sin(th)),
                (t*(w+.019),axle+.407*cos(th),.329+.407*sin(th)),
                (t*(w-.009),axle+.463*cos(th),.329+.467*sin(th))])
        shell.grid(arch,paint,True,t>0)
        aero.tube([r[0]for r in arch],.009,black)
        aero.tube([(t*.677,axle,.329),(t*.694,axle,.329)],.379,black,44)
        for k in sides:
            shell.grid([[(t*(interp(sections,axle+k*r)[0]+dx),axle+k*r,z)
                       for r,dx in [(.381,.017),(.407,.018),(.463,-.018)]]for z in [.155,.329]],paint)
    def side(y,z,r=1):return (t*r*interp(sections,y)[0],y,z)
    # Folded sill blades and contrasting metallic accent.
    shell.grid([[side(y,z+.072*y**4,r) for z,r in [(.28,.92),(.216,1.00),(.138,1.027),(.128,.92)]]
                for y in seq(-.971,.971,38)],paint,True,t>0)
    aero.grid([[side(y,z+.038*y**6,r) for z,r in [(.096,.883),(.095,1.047),(.122,1.054),(.15,.915)]]
                for y in seq(-.969,.969,38)],wing,False,t>0)
    details.tube([side(y,.139+.049*y**6,1.027) for y in seq(-.946,.946,44)],.009,pin)
    details.tube(line([side(y,z,r) for y,z,r in [(.614,.789,.956),(.651,.694,1.004),(.631,.514,.978),
       (.54,.288,.964),(-.373,.254,.97),(-.532,.304,.958),(-.571,.68,1.003),(-.584,.823,.952)]]),.004,black)
    details.tube([side(-.575,.65,1.005),side(-.728,.667,1.005)],[.016,.008],trim)
    details.tube([side(-.549,.668,1.005),side(-.385,.659,1.005)],[.019,.011],wing)
    # Swept relief aft of the front wheel. Two horizontal vanes catch highlights.
    details.poly([side(y,z,r)for y,z,r in [(.682,.671,1.011),(.927,.73,1.02),(.906,.428,1.021),(.823,.362,1.004)]],black)
    for j in [0,1]:
        details.beam(side(.743+j*.031,.617-j*.069,1.015),side(.9,.662-j*.069,1.033),.014,bronze)
    # Bonnet creases and air extractors beside the central spine.
    details.tube([cross(y)[19+5*t] for y in seq(.752,2.061,44)],.004,trim)
    for j in range(5):
        y=1.036+j*.067;z=interp(sections,y)[1]
        details.cube((t*(.398+j*.007),y,z-.005),(.157-j*.015,.046,.017),wing,rx(-.159))
    # The reflective glasses are separate from the body-colour mirror backs.
    details.tube([(t*.829,.461,.821),(t*1.065,.617,.946)],[.039,.021],wing)
    details.orb((t*1.07,.624,.958),(.145,.089,.061),wing,22)
    details.orb((t*1.072,.644,.978),(.147,.084,.052),paint,22)
    details.orb((t*1.077,.59,.954),(.124,.058,.054),trim)
    cabin.orb((t*1.077,.555,.952),(.109,.033,.039),silver,18)
    details.tube([(t*x,.704-.022*((x-1.11)/.108)**2,.968)for x in seq(1.038,1.201,12)],.005,lamp)
def front(x,z,d=0):
    return (x,2.222-.235*x**4-.37*max(0,z-.489)+d,z)
def back(x,z,d=0):return (x,-2.163+.143*x**4-d,z)
def mask(fn,t,stations,material,depth=0,edge=None):
    rows=[[fn(t*x,z,depth)for z in [a,b]] for x,a,b in stations]
    lights.grid(rows,material,True,(fn==back)==(t>0))
    contour=[r[0]for r in rows]+[r[1]for r in rows[::-1]]
    lights.grid([contour,[(x,y+(-.072 if fn==front else .078),z)for x,y,z in contour]],wing,False,False,True)
    if edge:lights.tube(contour+[contour[0]],.007,edge)
def blade(fn,t,path,r,material,d):
    lights.tube([fn(t*x,z,d)for x,z in path],r,material,9)
# Deep, shield-shaped centre intake with diagonal mesh and a gold lower surround.
mask(front,1,[(-.529,.376,.43),(-.447,.244,.458),(-.298,.187,.47),(0,.169,.476),
              (.298,.187,.47),(.447,.244,.458),(.529,.376,.43)],black,.018,wing)
for j in range(7):
    z=.211+j*.033
    width=.34+min(.144,j*.033)
    blade(front,1,[(x,z)for x in seq(-width,width,16)],.005,trim,.026)
for j in range(-10,11):
    x=j*.042
    blade(front,1,[(x-.016,.209+.085*(x/.46)**6),(x+.019,.446)],.004,trim,.027)
mask(back,1,[(-.913,.703,.811),(-.808,.627,.861),(-.644,.623,.872),(-.375,.689,.844),
   (0,.706,.829),(.375,.689,.844),(.644,.623,.872),(.808,.627,.861),(.913,.703,.811)],black,.007,wing)
for t in sides:
    blade(front,t,[(0,.163),(.302,.18),(.449,.237),(.534,.368)],.01,bronze,.031)
    # Tapered daytime light blades and two nested projector lenses.
    mask(front,t,[(.306,.522,.532),(.438,.497,.566),(.645,.511,.612),(.786,.543,.651),
                  (.865,.601,.678),(.904,.659,.683)],black,.014,trim)
    for j,x in enumerate([.576,.722]):
        z=.546+j*.027
        lights.orb(front(x*t,z,.043),(.057,.025,.042),rim,18)
        lights.orb(front(x*t,z,.057),(.039,.017,.031),glass,20)
        lights.orb(front(x*t,z,.073),(.023,.007,.013),lamp,14)
    blade(front,t,[(.335,.524),(.46,.555),(.634,.596),(.802,.643),(.893,.676)],.011,lamp,.054)
    blade(front,t,[(.453,.505),(.631,.521),(.794,.558),(.841,.603)],.006,lamp,.049)
    blade(front,t,[(.83,.582),(.884,.644)],.009,amber,.044)
    mask(front,t,[(.558,.254,.334),(.628,.204,.411),(.82,.206,.453),(.895,.308,.461),
                  (.917,.423,.454)],black,.03,wing)
    for j in range(3):
        z=.257+j*.05
        blade(front,t,[(.623,z),(.772,z+.008),(.852,z+.031)],.012,trim,.041)
    blade(front,t,[(.566,.202),(.794,.18),(.91,.262)],.016,wing,.043)
    blade(front,t,[(.648,.432),(.822,.465),(.902,.465)],.007,amber,.051)
    # A pair of concentric red halos, visually connected by a narrow bar.
    for j,x in enumerate([.501,.732]):
        z=.758+j*.002;r=.082+j*.018
        def circle(f):return [(x+r*f*cos(a),z+r*f*sin(a))for a in seq(0,tau,40)]
        blade(back,t,circle(1.05),.014,rim,.026)
        blade(back,t,circle(.92),.017,tail,.042)
        blade(back,t,circle(.88),.007,led,.054)
        blade(back,t,circle(.55),.006,tail,.045)
        lights.orb(back(t*x,z,.043),(.027,.011,.024),tail,18)
    blade(back,t,[(.072,.757),(.272,.761),(.408,.762)],.007,tail,.026)
    blade(back,t,[(.47,.647),(.543,.646),(.62,.648)],.008,glass,.034)
    blade(back,t,[(.578,.379),(.875,.447)],.011,tail,.05)
    # Twin exhaust tips and a rear diffuser with raised channels.
    x=t*.678
    details.grid([[(x+r*cos(a),y,.233+r*sin(a))for a in seq(0,tau,32)]for r,y in
             [(.086,-2.119),(.086,-2.219),(.081,-2.233),(.07,-2.233),(.07,-2.197)]],silver)
    details.tube([(x,-2.194,.233),(x,-2.212,.233)],.07,black,26)
    for x in [.158,.361,.488]:
        aero.cube((t*x,-2.118,.144),(.022,.247,.111),wing,rx(-.18))
    blade(back,t,[(0,.34),(.456,.326),(.553,.322),(.607,.343)],.006,bronze,.048)
# The rotor badge is a three-arc outline, with a matching faceted hub.
for fn,h,d in [(front,.531,.036),(back,.761,.039)]:
    path=[(.062*(1+.124*cos(3*a))*sin(a),h-.058*(1+.124*cos(3*a))*cos(a))for a in seq(0,tau,38)]
    blade(fn,1,path,.01,bronze,d)
    blade(fn,1,[(.022*sin(a),h+.022*cos(a))for a in seq(0,tau,20)],.005,silver,d+.004)
aero.cube((0,-2.183,.482),(.525,.023,.144),wing)
label('RX-8R',(0,-2.2,.482),.352,.083,badge,car,0,body)
label('A K A R I',(0,-2.174,.638),.358,.046,silver,car,0,body,0)
label('2R',(.702,-2.155,.548),.109,.04,bronze,car,-.16,body)
spoiler.grid([[(x,y+.14*x**4,z-.013*x*x)for y,z in [(-2.187,.989),
 (-2.161,.999),(-2.117,.969),(-2.016,.934),(-2.022,.912),(-2.148,.918)]]
 for x in seq(-.93,.93,48)],wing,True,True,True)
spoiler.tube([(x,-2.187+.14*x**4,.989-.013*x*x)for x in seq(-.91,.91,40)],.006,pin)
lights.beam((-.214,-2.153,.903),(.214,-2.153,.903),.014,led)
for name,obj in [('Akari_Shell',shell),('Aero',aero),('DeckSpoiler',spoiler),('Canopy',cabin),('Details',details),('Optics',lights)]:
    obj.obj(name,car,body)
# Deep dished six-spoke alloy wheels with stepped lips and anodised centre nuts.
for t in sides:
    w=Model()
    def sp(r,a,d):return(t*d,r*cos(a),r*sin(a))
    def ring(r,d):return[sp(r,theta,d)for theta in seq(0,tau,48)]
    w.grid([ring(r,d)for r,d in [(.227,-.128),(.291,-.128),(.319,-.115),(.329,-.089),
           (.329,.089),(.319,.115),(.291,.128),(.222,.129)]],rubber,True,t<0)
    for k in (-.063,-.021,.021,.063):
        w.grid([ring(.3296,k-.004),ring(.3296,k+.004)],black,True,t<0)
    w.grid([ring(r,d)for r,d in [(.248,.127),(.236,.14),(.218,.136),(.211,.111),(.216,-.103)]],rim,True,t<0)
    w.grid([ring(r,d)for r,d in [(.242,.138),(.231,.142),(.224,.14)]],silver,True,t<0)
    w.grid([ring(r,d)for r,d in [(.217,.116),(.21,.114)]],bronze,True,t<0)
    w.tube([(t*.029,0,0),(t*.057,0,0)],.182,alloy,40)
    w.tube([(t*.06,0,0),(t*.115,0,0)],.073,bronze,30)
    w.tube([(t*.115,0,0),(t*.126,0,0)],.034,rim,28)
    w.tube([(t*.126,0,0),(t*.131,0,0)],.022,silver,6)
    for j in range(6):
        a=tau*j/6
        w.beam(sp(.042,a,.089),sp(.224,a+.12,.105),.047,bronze,.031)
        w.beam(sp(.085,a+.074,.107),sp(.212,a+.139,.125),.01,silver)
        w.tube([sp(.049,a+.51,.112),sp(.049,a+.51,.122)],.009,rim,8)
        for k in range(4):
            w.tube([sp(.16,a+k*.2618,.057),sp(.16,a+k*.2618,.059)],.005,black,6)
    for y,front_axle in [(axles[1],'F'),(axles[0],'R')]:
        wh=w.obj('Wheel'+front_axle+('R' if t==1 else 'L'),car,carroot,(t*.83,y,.329))
        brake=Model()
        brake.cube((t*.075,-.152,0),(.026,.06,.153),brass)
        for k in sides:brake.cube((t*.074,-.134,k*.072),(.031,.063,.071),brass,rx(k*.35))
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
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/Akari-RX-8R.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/Akari.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
