"""APEX GARAGE · Detroit Venom. Metres, +Y forward. Run with Blender 4.3."""
from pathlib import Path
import bpy
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='APEX GARAGE | Detroit Venom'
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
car=collection('01   DETROIT  /  VENOM')
def empty(name,col,xyz=(0,0,0)):
    o=bpy.data.objects.new(name,None)
    col.objects.link(o);o.location=xyz;o.empty_display_type='PLAIN_AXES';o.empty_display_size=.34
    return o
carroot=empty('Venom',car)
body=empty('Coachwork',car);body.parent=carroot
import sys
sys.path.insert(0,str(base/'blender'))
from car_mesh import *
paint=mat('Plum','9244ee',.215,.38)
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
# Wide rear quarters, straight sill, kicked-up belt and long bonnet.
axles=(-1.57,1.34)
sections=[(-2.39,.94,.989,.998,.864),(-2.25,.985,1.003,1.012,.898),
 (-1.88,1.017,1.009,1.026,.912),(-1.57,1.026,1.007,1.033,.913),
 (-1.23,1.012,.992,1.009,.901),(-.83,.96,.969,.979,.877),
 (-.19,.937,.943,.949,.844),(.61,.949,.924,.928,.819),
 (1.09,.995,.903,.933,.818),(1.34,1.009,.897,.94,.815),
 (1.79,1.005,.882,.921,.802),(2.18,.983,.862,.896,.762),(2.405,.945,.827,.854,.737)]
def cross(y):
    w,z,h,b=interp(sections,y)
    q=min(abs(y-k) for k in axles)
    arch=.357+sqrt(max(0,.41**2-q*q)) if q<=.41 else .146
    b=max(arch+.022,b)
    points=[(0,z),(.23,z),(.445,z-.003),(.48,z-.008),(.516,z-.028),(.55,z-.034),
            (.68,z-.037),(.742,z-.025),(.835,h-.003),(.929,h),(.975,h-.014),
            (.991,h-.035),(.998,b+.018),(1,b),(.993,b-.008),(.975,b*.62+arch*.38),
            (.968,b*.43+arch*.57),(.966,arch+.05),(.989,arch),(.744,arch)]
    cut=.118*max(0,(y-2.04)/.365)-.083*max(0,(-2.10-y)/.29)
    return both([(w*u,y-cut*u**4,a)for u,a in points])
ys=sorted(set(seq(-2.39,2.405,158)+[a+s*r for a in axles for s in sides for r in [.40999,.41001]]))
shell.grid([cross(y) for y in ys],paint)
def cap(sign,obj,m,rows):
    grid=[both([(t*w,sign*(y-(t**4)*r),z+lift*t*t)for t in (0,.21,.42,.55,.72,.81,.9,.953,1)])
           for z,y,r,w,lift in rows]
    obj.grid(grid,m,True,sign>0)
    for t in sides:
        obj.grid([[(t*w,sign*(y-r),z+lift),(t*(w-.004),sign*(y-r-.073),z+lift),
                   (t*(w-.037),sign*(y-r-.245),z+lift-.022)]for z,y,r,w,lift in rows],m,True,sign*t>0)
cap(1,shell,paint,[(.133,2.447,.134,.964,.014),(.22,2.478,.138,.984,.011),
 (.414,2.46,.126,.989,.005),(.454,2.468,.125,.994,.009),(.491,2.472,.126,.996,.01),
 (.57,2.421,.105,.982,.022),(.733,2.415,.101,.968,.032),(.793,2.452,.115,.96,.027),
 (.834,2.406,.113,.95,.021),(.843,2.285,.117,.923,.028)])
cap(-1,shell,paint,[(.151,2.339,.096,.948,.016),(.308,2.422,.089,.985,.007),
 (.361,2.438,.077,.99,.011),(.544,2.464,.093,1.003,.009),(.595,2.451,.095,1.004,.012),
 (.631,2.41,.09,.991,.011),(.914,2.401,.092,.984,.014),(.953,2.441,.086,.968,.01),
 (.991,2.395,.077,.95,.006),(1.003,2.205,.07,.927,.004)])
cap(1,aero,wing,[(.086,2.476,.127,.994,.014),(.103,2.554,.144,1.006,.01),
 (.131,2.542,.147,.999,.013),(.152,2.437,.121,.976,.022)])
cap(-1,aero,wing,[(.089,2.408,.101,.966,.018),(.208,2.458,.082,.991,.017),
 (.348,2.458,.09,.993,.007),(.381,2.387,.088,.965,.008)])
aero.cube((0,0,.179),(1.5,4.676,.125),black)
# Low pillarless fastback with a louvred backlight.
roof=[(-2.01,.727,.986,.964),(-1.67,.695,1.112,1.077),(-1.119,.673,1.332,1.292),
 (-.926,.677,1.378,1.336),(-.443,.682,1.399,1.355),(-.046,.695,1.388,1.343),
 (.113,.705,1.353,1.303),(.486,.748,1.097,1.068),(.765,.788,.887,.884)]
def canopy(y):
    w,z,f=interp(roof,y)
    return both([(w*t,y,z+(f-z)*(.45*t*t+.55*t**6))for t in (0,.25,.5,.75,.91,.973,1)])
for low,high,finish in [(-2.01,-1.082,window),(-1.082,.088,paint),(.088,.765,window)]:
    cabin.grid([canopy(y)for y in seq(low,high,30)],finish)
for y in [-1.082,.088,.72,-1.88]:cabin.tube(canopy(y),.009,black)
for y in seq(-1.86,-1.136,7):
    details.grid([[(x,y+dy,z+dz) for x,_,z in canopy(y)]for dy,dz in
        [(-.075,.006),(-.076,.023),(.007,.03),(.017,.003)]],wing,False)
# Satin twin stripes with a narrow polished edge and central body-colour gap.
for t in sides:
    for lo,hi,material in [(.036,.349,wing),(.363,.377,silver)]:
        for start,end in [(.69,2.395),(-2.39,-1.93)]:
            details.grid([[(t*x,y,interp(sections,y)[1]+.0035-.006*x)
              for x in seq(lo,hi,6)]for y in seq(start,end,30)],material,True,t<0)
        details.grid([[(t*x,y,interp(roof,y)[1]+.003-.049*x*x)for x in seq(lo,hi,6)]
            for y in seq(-1.08,.087,26)],material,True,t<0)
    rail=[]
    for y in seq(-2.01,.765,92):
        w,z,f=interp(roof,y);W,Z,F,B=interp(sections,y)
        rail.append([(w*t,y,f),(t*(w+.026),y,f-.006),(t*(w+.058),y,f-.034),(t*.925*W,y,F-.026)])
    cabin.grid(rail[:29],paint,True,t<0)
    cabin.grid(rail[28:],window,True,t<0)
    cabin.tube([r[1] for r in rail],.031,paint)
    cabin.tube([r[2] for r in rail[28:]],.014,black)
    cabin.tube([r[3] for r in rail[28:]],.015,trim)
    cabin.tube([r[3] for r in rail[29:]],.006,silver)
    cabin.poly([rail[28][1],rail[44][3],rail[28][3]],paint,t<0)
    cabin.tube([rail[28][1],rail[44][3]],.026,paint)
    cabin.tube(rail[44][1:],.023,black)
    for axle in axles:
        arch=[]
        for a in seq(0,pi,57):
            w=interp(sections,axle+.409*cos(a))[0]
            arch.append([(t*(w+dx),axle+r*cos(a),.357+r*sin(a))for r,dx in
                [(.403,-.023),(.411,.018),(.429,.023),(.45,.019),(.491,-.017)]])
        shell.grid(arch,paint,True,t>0)
        aero.tube([r[1]for r in arch],.006,wing)
        aero.tube([(t*.677,axle,.357),(t*.7,axle,.357)],.409,black,44)
        for k in sides:
            shell.grid([[(t*(interp(sections,axle+k*r)[0]+dx),axle+k*r,z)
                       for r,dx in [(.411,.018),(.45,.019),(.491,-.017)]]for z in [.155,.357]],paint)
    def side(y,z,r=1):return (t*r*interp(sections,y)[0],y,z)
    aero.grid([[side(y,z,r) for z,r in [(.112,.92),(.12,1.04),(.159,1.034),(.215,.965)]]
        for y in seq(-1.153,.922,38)],wing,False,t>0)
    # Contrasting rocker stripe and recessed rear-quarter air inlets.
    for z0,z1,m in [(.227,.31,wing),(.332,.346,silver)]:
        details.grid([[side(y,z+.08*max(0,-y-.59),.985)for z in [z0,z1]]
           for y in seq(-1.16,.906,44)],m,False,t<0)
    details.tube(line([side(y,z,r)for y,z,r in [(.611,.928,.944),(.625,.829,1.003),
       (.605,.728,.991),(.564,.294,.975),(.477,.205,.984),(-.706,.205,.984),
       (-.818,.331,.976),(-.899,.734,.991),(-.917,.896,1.006),(-.885,.968,.953)]]),.004,black)
    details.orb(side(-.679,.811,.998),(.021,.119,.022),black)
    details.cube(side(-.68,.82,1.009),(.023,.186,.018),silver)
    for j in range(3):
        y=-1.108+.087*j
        details.beam(side(y,.519,1.002),side(y+.079,.718,1.009),.042,wing,.026)
        details.beam(side(y+.025,.524,1.019),side(y+.101,.714,1.022),.008,silver)
    for j in range(6):
        y=1.273+.077*j
        z=interp(sections,y)[1]
        details.cube((t*.621,y,z-.026),(.167,.055,.012),wing,rx(-.081))
    details.tube([(t*.858,.492,.951),(t*1.082,.53,1.027)],[.032,.024],black)
    details.orb((t*1.113,.578,1.043),(.147,.098,.067),wing,19)
    details.orb((t*1.113,.591,1.069),(.151,.091,.052),paint,19)
    cabin.orb((t*1.116,.507,1.039),(.115,.033,.044),silver,20)
# Raised Roots case, belt drive and three throttle discs on a shared shaft.
pump=Model()
pump.cube((0,1.36,.903),(.758,1.05,.072),wing,rx(-.041))
pump.cube((0,1.353,.963),(.552,.861,.128),alloy)
for t in sides:
    pump.tube([(t*.139,.934,.989),(t*.139,1.766,.989)],.142,silver,24)
    for y in seq(1.025,1.722,10):
        pump.tube([(t*.139,y,.989),(t*.139,y+.023,.989)],.15,trim,22)
    pump.cube((t*.302,1.357,.97),(.055,.758,.082),wing)
    for y in (1,1.157,1.34,1.52,1.7):
        pump.tube([(t*.305,y,1.01),(t*.305,y,1.028)],.012,silver,6)
    pump.beam((t*.119,1.815,1.005),(t*.173,1.815,.855),.026,black,.069)
pump.cube((0,1.374,1.087),(.613,.862,.061),wing)
pulley=Model()
for y,r,m in [(-.047,.139,rim),(-.033,.135,black),(.023,.139,silver),(.032,.119,trim),(.04,.04,silver)]:
    pulley.tube([(0,y,0),(0,y+.016,0)],r,m,28)
for a in seq(0,tau,8)[:-1]:
    x,z=.084*cos(a),.084*sin(a)
    pulley.tube([(x,.047,z),(x,.052,z)],.021,black,12)
pulley.obj('DrivePulley',car,body,(0,1.817,.995))
plates=Model()
pump.cube((0,1.383,1.18),(.654,.868,.172),trim)
pump.cube((0,1.38,1.267),(.666,.894,.025),silver)
for i in [-1,0,1]:
    x=i*.215
    pump.tube([(x,1.807,1.18),(x,1.851,1.18)],.101,black,28)
    pump.tube([(x+.098*cos(a),1.893,1.18+.098*sin(a))for a in seq(0,tau,36)],.009,silver)
    pump.grid([[(x+r*cos(a),y,1.18+r*sin(a)) for a in seq(0,tau,36)]
        for y,r in [(1.851,.087),(1.878,.088),(1.893,.097)]],rim)
    plates.tube([(x,-.004,0),(x,.004,0)],.084,brass,28)
    plates.tube([(x-.09,.007,0),(x+.09,.007,0)],.009,alloy)
plates.obj('IntakePlates',car,body,(0,1.859,1.18))
pump.obj('Blower',car,body)
# Deep quad lights in a single inset nose with a small forked badge.
def front(x,z,d=0):return (x,2.489-.145*x**4+d,z)
def back(x,z,d=0):return (x,-2.46+.101*x**4-d,z)
def fascia(fn,stations,m,depth=0):
    rows=[[fn(x,z,depth)for z in [a,b]]for x,a,b in stations]
    lights.grid(rows,m,True,fn==back)
    contour=[r[0]for r in rows]+[r[1]for r in rows[::-1]]
    lights.grid([contour,[(x,y+(-.084 if fn==front else .084),z)for x,y,z in contour]],wing,False,False,True)
    lights.tube(contour+[contour[0]],.009,trim)
fascia(front,[(x,.499+.031*x**8,.787-.017*x**6) for x in seq(-.937,.937,50)],black)
fascia(front,[(x,.213,.407-.12*x**4) for x in seq(-.598,.598,39)],black,.01)
for j in range(7):
    lights.tube([front(x,.531+j*.035,.015)for x in seq(-.46,.46,16)],.006,trim)
for x in seq(-.55,.55,29):lights.beam(front(x,.218,.019),front(x+.031,.382,.019),.009,trim)
for z in [.232,.38]:lights.tube([front(x,z,.026)for x in seq(-.539,.539,20)],.008,rim)
for t in sides:
    for x,r in [(.571,.101),(.807,.112)]:
        def circle(radius,d):return [front(t*x+radius*cos(a),.645+radius*sin(a),d)for a in seq(0,tau,40)]
        lights.grid([circle(a,d)for a,d in [(r+.012,.007),(r+.008,.026),(r,.03),(.88*r,.018)]],rim)
        lights.tube(circle(.87*r,.029),.009,lamp)
        lights.orb(front(t*x,.645,.014),(.073,.017,.074),window,22)
        lights.orb(front(t*x,.645,.028),(.039,.017,.04),glass,16)
        lights.tube(circle(.037,.045),.004,lamp)
    lights.tube([front(t*x,.78,.035)for x in seq(.465,.917,17)],.009,lamp)
    lights.tube([front(t*.932,z,.024)for z in [.585,.693]],.009,amber)
    lights.beam(front(t*.078,.688,.046),front(0,.571,.046),.022,silver)
    lights.beam(front(t*.044,.696,.05),front(0,.626,.05),.015,brass)
    fascia(front,[(t*x,.235+.063*(x-.675),.41)for x in seq(.676,.907,10)],wing)
    for z in [.272,.316,.36]:lights.tube([front(t*x,z,.014)for x in seq(.693,.893,14)],.01,rim)
    lights.tube([front(t*x,.386,.017)for x in seq(.699,.882,14)],.012,lamp)
    lights.tube([front(t*x,.465,.006)for x in seq(.024,.964,31)],.006,alloy)
    details.cube((t*.977,2.132,.541),(.03,.142,.035),amber)
# Recessed rear panel with three slanted illuminated louvres per side.
fascia(back,[(x,.635+.038*x**6,.915-.023*x**8)for x in seq(-.934,.934,44)],black)
for t in sides:
    for j in range(3):
        x=.361+j*.182
        path=[(x+.033,.683),(x+.121,.862),(x+.247,.862),(x+.158,.683)]
        outline=[back(t*a,b,.028)for a,b in path]
        lights.poly(outline,tail,t>0)
        lights.tube(outline+[outline[0]],.012,led)
        lights.beam(back(t*(x+.085),.703,.035),back(t*(x+.151),.838,.035),.015,led)
    lights.tube([back(t*x,.617,.022)for x in seq(.316,.854,16)],.006,glass)
    lights.tube([back(t*x,.447,.045)for x in seq(.684,.902,16)],.012,tail)
    for x in [.653,.829]:
        def tip(y,r):return[(t*x+r*cos(a),-y,.237+r*sin(a))for a in seq(0,tau,32)]
        aero.grid([tip(y,r)for y,r in [(2.301,.071),(2.479,.084),(2.493,.083),(2.495,.069)]],silver)
        aero.grid([tip(2.495,.07),tip(2.413,.068)],black)
        aero.poly(tip(2.478,.068),black)
    for x in [.193,.35,.502]:
        aero.cube((t*x,-2.305,.138),(.018,.422,.128),wing,rx(.086))
aero.cube((0,-2.475,.484),(.568,.04,.159),black)
label('VENOM',(0,-2.498,.485),.419,.085,badge,car,0,body)
label('D E T R O I T',(0,-2.477,.778),.607,.066,silver,car,0,body,0)
label('6.4',(-.335,2.518,.634),.117,.063,brass,car,pi,body)
for t in sides:label('V8',(t*1.013,.81,.76),.131,.056,silver,car,t*pi/2,body)
spoiler.grid([[(x,y+.105*x**4,z-.013*x*x)for y,z in [(-2.479,1.106),(-2.458,1.117),
 (-2.279,1.009),(-2.265,.986),(-2.406,.981)]]
 for x in seq(-.963,.963,48)],wing,True,True,True)
spoiler.tube([(x,-2.479+.105*x**4,1.109-.013*x*x)for x in seq(-.958,.958,40)],.004,rim)
lights.beam((-.211,-2.446,1.027),(.211,-2.446,1.027),.013,led)
for name,obj in [('Venom_Shell',shell),('Aero',aero),('DeckSpoiler',spoiler),('Canopy',cabin),('Details',details),('Optics',lights)]:
    obj.obj(name,car,body)
# Five slotted spokes, turned lips, deeper rear barrels and staggered tyres.
for t in sides:
    for y,front_axle in [(axles[1],'F'),(axles[0],'R')]:
        w=Model()
        half=.136 if front_axle=='F' else .156
        def sp(r,a,d):return(t*d,r*cos(a),r*sin(a))
        def ring(r,d):return[sp(r,theta,d)for theta in seq(0,tau,48)]
        w.grid([ring(r,d*half)for r,d in [(.224,-1),(.314,-1),(.345,-.87),
            (.357,-.728),(.357,.728),(.345,.87),(.314,1),(.252,1),(.244,.95)]],rubber,True,t<0)
        for k in (-.072,-.025,.025,.072):
            w.grid([ring(.3574,k-.004),ring(.3574,k+.004)],black,True,t<0)
        w.grid([ring(r,d)for r,d in [(.253,half),(.251,half+.009),(.234,half+.006),(.221,.082),(.216,-.113)]],rim,True,t<0)
        w.grid([ring(r,d)for r,d in [(.252,half+.008),(.244,half+.01),(.235,half+.008)]],silver,True,t<0)
        w.tube([(t*.008,0,0),(t*.033,0,0)],.186,alloy,40)
        w.tube([(t*.051,0,0),(t*.112,0,0)],.071,rim,28)
        w.tube([(t*.106,0,0),(t*.128,0,0)],.033,silver,24)
        for j in range(5):
            a=tau*j/5
            w.beam(sp(.044,a,.086),sp(.238,a,.105),.068,rim,.039)
            for k in sides:
                w.beam(sp(.057,a+k*.25,.108),sp(.235,a+k*.119,.123),.013,silver)
            w.tube([sp(.052,a+.63,.112),sp(.052,a+.63,.124)],.009,silver,6)
            for k in range(5):
                w.tube([sp(.165,a+k*.251,.033),sp(.165,a+k*.251,.035)],.004,wing,6)
        wh=w.obj('Wheel'+front_axle+('R' if t==1 else 'L'),car,carroot,(t*(.86 if front_axle=='F' else .871),y,.357))
        brake=Model()
        brake.cube((t*.057,-.163,0),(.032,.066,.164),brass)
        for k in sides:brake.cube((t*.058,-.134,k*.077),(.029,.063,.071),brass,rx(k*.35))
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
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/Detroit-Venom.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/Venom.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
