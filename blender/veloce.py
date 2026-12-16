"""APEX GARAGE · Scuderia Veloce. Metres, +Y forward. Run with Blender 4.3."""
from pathlib import Path
import bpy
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='APEX GARAGE | Scuderia Veloce'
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
car=collection('01   SCUDERIA  /  VELOCE')
def empty(name,col,xyz=(0,0,0)):
    o=bpy.data.objects.new(name,None)
    col.objects.link(o);o.location=xyz;o.empty_display_type='PLAIN_AXES';o.empty_display_size=.34
    return o
carroot=empty('Veloce',car)
body=empty('Coachwork',car);body.parent=carroot
import sys
sys.path.insert(0,str(base/'blender'))
from car_mesh import *
paint=mat('Giallo','ffce08',.215,.38)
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
rim=mat('Titanium','353945',.23,.74)
spoiler=Model(); shell=Model(); cabin=Model(); aero=Model(); lights=Model(); details=Model()
bronze=mat('Champagne','df9951',.255,.73)
pin=mat('GoldStripe','ffc271',.32,.22)
green=mat('Verde','059666',.31,.28)
red=mat('Rosso','e62313',.3,.32)
weave=mat('Weave','303440',.32,.37)
# The longitudinal origin is the centre of mass, at 58% of the wheelbase.
# Section values are half beam, centre height, wing crown and crease height.
axles=(-1.138,1.572)
sections=[(-1.994,.945,.855,.828,.689),(-1.802,.991,.882,.872,.73),
 (-1.516,1.019,.887,.889,.748),(-1.138,1.024,.892,.901,.76),
 (-.824,1.003,.887,.891,.753),(-.49,.994,.847,.831,.732),
 (-.175,.959,.79,.773,.678),(.238,.928,.765,.753,.663),
 (.764,.927,.745,.739,.669),(1.142,.947,.706,.797,.691),
 (1.572,.999,.641,.831,.754),(1.898,.993,.595,.79,.688),
 (2.171,.947,.543,.661,.549),(2.419,.839,.467,.54,.403)]
def cross(y):
    w,z,h,b=interp(sections,y)
    q=min(abs(y-k) for k in axles)
    arch=.352+sqrt(max(0,.395**2-q*q)) if q<=.395 else .132
    b=max(arch+.032,b)
    # Deep scallop for the scoop, closing behind the doors.
    duct=clamp(1-((y+.175)/.594)**2,0,1)
    sweep=.111*clamp((-1.687-y)/.307,0,1)-.243*clamp((y-1.947)/.472,0,1)
    points=[(0,z),(.20,z-.005),(.43,z-.009),(.52,z-.018),(.561,z-.015),(.581,z+.08*(h-z)),
       (.665,z+.51*(h-z)),(.759,h-.003),(.804,h),(.857,h-.003),(.929,h-.027),
       (.98,h-.063),(.994,b+.012),(1,b),(.989,b-.014),(.967-.11*duct,.81*b+.19*arch),
       (.936-.065*duct,.39*b+.61*arch),(.976,arch+.042),(.993,arch),(.711,arch)]
    return both([(w*u,y+sweep*u**4,a) for u,a in points])
ys=sorted(set(seq(-1.994,2.419,160)+[a+s*r for a in axles for s in sides for r in [.39499,.39501]]))
shell.grid([cross(y) for y in ys],paint)
def cap(sign,obj,m,rows):
    grid=[both([(t*w,sign*(y-(t**4)*r),z+lift*t*t)for t in (0,.21,.42,.55,.72,.81,.9,.953,1)])
           for z,y,r,w,lift in rows]
    obj.grid(grid,m,True,sign>0)
    for t in sides:
        obj.grid([[(t*w,sign*(y-r),z+lift),(t*(w-.004),sign*(y-r-.059),z+lift),
                   (t*(w-.05),sign*(y-r-.248),z+lift-.013)]for z,y,r,w,lift in rows],m,True,sign*t>0)
cap(1,shell,paint,[(.127,2.491,.286,.956,.012),(.181,2.515,.29,.968,.032),
 (.276,2.492,.28,.97,.033),(.334,2.513,.312,.964,.07),(.394,2.497,.306,.951,.094),
 (.428,2.472,.299,.921,.107),(.47,2.419,.26,.905,.11),(.535,2.153,.209,.857,.137)])
cap(-1,shell,paint,[(.182,1.974,.09,.967,.022),(.282,2.007,.088,.993,.045),
 (.337,2.049,.101,1.005,.047),(.384,2.054,.097,1.009,.048),(.51,2.008,.111,1.008,.035),
 (.771,2.003,.115,.994,.008),(.81,2.037,.123,.988,.013),(.842,2.04,.118,.976,.019),
 (.863,1.866,.104,.936,.021)])
cap(1,aero,wing,[(.078,2.537,.231,.983,.012),(.107,2.561,.246,.994,.01),
 (.131,2.536,.271,.983,.009),(.161,2.377,.218,.945,.021)])
cap(-1,aero,wing,[(.068,1.993,.101,.941,.008),(.165,2.026,.091,.977,.011),
 (.282,2.085,.106,1.018,.041),(.323,2.077,.113,1.016,.031),(.353,2.012,.11,.986,.036)])
aero.cube((0,.241,.15),(1.51,4.36,.137),black)
# Forward-set teardrop canopy. Carbon skin is independent of the paint.
roof=[(-.86,.62,.903,.886),(-.641,.597,1.024,.984),(-.336,.596,1.131,1.081),
 (-.072,.585,1.178,1.121),(.193,.601,1.192,1.133),(.455,.617,1.169,1.123),
 (.638,.647,1.109,1.065),(.996,.705,.924,.887),(1.431,.754,.649,.627)]
def canopy(y):
    w,z,f=interp(roof,y)
    return both([(w*t,y,z+(f-z)*(.48*t*t+.52*t**6))for t in (0,.27,.54,.736,.918,.972,1)])
for low,high in [(-.86,-.51),(.529,1.431)]:
    cabin.grid([canopy(y)for y in seq(low,high,28)],window)
def twill(model,ny,nx,fn):
    for j in range(ny+1):
        for k in range(nx+1):
            model.v.append(fn(k/nx,j/ny))
    for j in range(ny):
        for k in range(nx):
            i=j*(nx+1)+k
            model.face((i,i+1,i+nx+2,i+nx+1),weave if (j-k)%4<2 else wing,True)
def top(u,v):
    y=-.51+1.039*v
    x=2*u-1
    w,z,f=interp(roof,y)
    return (w*x,y,z+(f-z)*(.48*x*x+.52*x**6))
skin=Model()
twill(skin,59,76,top)
skin.obj('CarbonCell',car,body)
for y in [-.51,.529,1.301]:cabin.tube(canopy(y),.009,black)
for t in sides:
    rail=[]
    for y in seq(-.86,1.431,74):
        w,z,f=interp(roof,y);W,Z,F,B=interp(sections,y)
        xb=.903-.135*clamp((y-1.07)*3.1,0,1)
        rail.append([(w*t,y,f),(t*(w+.025),y,f-.003),(t*(w+.049),y,f-.032),(t*xb*W,y,F-.012)])
    cabin.grid(rail[:18],paint,True,t<0)
    cabin.grid(rail[17:],window,True,t<0)
    cabin.tube([r[1] for r in rail],.026,wing)
    cabin.tube([r[2] for r in rail[17:]],.013,black)
    cabin.tube([r[-1] for r in rail[17:]],.014,black)
    cabin.poly([rail[17][1],rail[27][-1],rail[17][-1]],wing,t<0)
    cabin.tube([rail[17][1],rail[27][-1]],.019,paint)
    # Flying buttress stretching back from the roof to the rear shoulder.
    arch=[]
    for k in seq(0,1,39):
        y=-1.697+1.546*k
        x=.804-.19*k
        z=.889+.251*(k**1.65)
        arch.append([(t*(x-.048),y,z-.009),(t*x,y,z+.014),(t*(x+.04),y,z+.005),
           (t*(x+.064),y,z-.032),(t*(x+.051),y,z-.058),(t*(x-.046),y,z-.039)])
    cabin.grid(arch,paint,True,t<0,True)
    cabin.tube([r[4] for r in arch],.009,wing)
    for axle in axles:
        arch=[]
        for th in seq(0,pi,52):
            y=axle+.395*cos(th);w=interp(sections,y)[0]
            arch.append([(t*(w-.041),y,.352+.389*sin(th)),
                (t*(w+.016),axle+.396*cos(th),.352+.396*sin(th)),
                (t*(w+.02),axle+.413*cos(th),.352+.413*sin(th)),
                (t*(w-.014),axle+.455*cos(th),.352+.461*sin(th))])
        shell.grid(arch,paint,True,t>0)
        aero.tube([r[0]for r in arch],.008,wing)
        aero.tube([(t*.677,axle,.352),(t*.705,axle,.352)],.39,black,44)
        for k in sides:
            shell.grid([[(t*(interp(sections,axle+k*r)[0]+dx),axle+k*r,z)
                       for r,dx in [(.395,.017),(.413,.018),(.455,-.018)]]for z in [.132,.352]],paint)
    def side(y,z,r=1):return (t*r*interp(sections,y)[0],y,z)
    # Carbon floor and a yellow blade bordering each cooling inlet.
    aero.grid([[side(y,z+.026*(y-.2)**4,r) for z,r in [(.089,.886),(.087,1.051),(.126,1.054),(.16,.971),(.221,.952)]]
                for y in seq(-.781,1.183,38)],wing,False,t>0)
    details.tube([side(y,.144+.045*(y-.35)**4,1.023) for y in seq(-.711,1.139,44)],.012,paint)
    details.tube(line([side(y,z,r) for y,z,r in [(1.025,.739,.943),(1.039,.669,1.004),(.984,.479,.979),
       (.891,.225,.97),(.128,.206,.956),(-.144,.33,.932),(-.471,.73,1.006),(-.446,.823,.95)]]),.004,black)
    details.tube([side(-.325,.736,1.002),side(-.175,.716,1.005)],[.009,.016],trim)
    vents=[(-.722,.338,.651),(-.632,.244,.712),(-.48,.262,.67),(-.295,.321,.598),(-.064,.43,.524),(.07,.478,.489)]
    aero.grid([[side(y,z,1.008) for z in [a,b]] for y,a,b in vents],black,True,t<0)
    details.tube([side(y,z,1.015)for y,z,b in vents],[.022,.032,.031,.023,.013,.004],paint)
    details.tube([side(y,b,1.017)for y,z,b in vents],[.017,.02,.018,.012,.007,.004],wing)
    for j in range(3):
        y=-.667+.052*j
        details.beam(side(y,.293,1.019),side(y+.029,.672,1.019),.009,trim)
    for j,m in enumerate([green,badge,red]):
        details.tube([side(y,.15+.045*(y-.35)**4,1.034)for y in seq(.36-j*.18,.54-j*.18,5)],.009,m)
    details.tube([cross(y)[19+4*t] for y in seq(1.335,2.356,38)],.004,trim)
    # Stalks and the polished rear-view surfaces are aligned to the game cameras.
    details.tube([(t*.798,.736,.773),(t*.987,.824,.892),(t*1.082,.854,.916)],[.029,.018,.023],wing)
    details.orb((t*1.095,.84,.906),(.155,.084,.056),wing,22)
    details.orb((t*1.095,.858,.924),(.151,.073,.043),paint,22)
    cabin.orb((t*1.095,.784,.902),(.109,.033,.039),silver,18)
    details.tube([(t*x,.912-.02*((x-1.114)/.108)**2,.927)for x in seq(1.042,1.238,12)],.005,lamp)
# Two visible dry-sump cylinder banks, trumpets, cross brace and extractor slats.
engine=Model()
engine.cube((0,-1.301,.893),(1.24,1.04,.044),black)
engine.cube((0,-1.305,.934),(.155,.896,.065),wing)
for t in sides:
    engine.cube((t*.355,-1.294,.94),(.227,.884,.084),red,ry(t*.13))
    for j in range(5):
        y=-1.613+j*.158
        engine.tube([(t*.145,y,.952),(t*.161,y,1.017)],[.049,.061],silver,18)
        engine.tube([(t*.161,y,1.019),(t*.161,y,1.023)],.048,black,16)
        engine.tube([(t*.45,y,.936),(t*.531,y,.958),(t*.56,y-.082,.914)],.025,alloy,9)
        engine.beam((t*.262,y-.043,.996),(t*.435,y-.043,.971),.008,silver)
    engine.beam((t*.524,-1.684,.96),(t*.575,-.811,1.005),.033,wing)
    for k in range(8):
        y=-1.73+.112*k
        engine.cube((t*.695,y,.902),(.161,.075,.025),wing,rx(-.24))
    for j in range(2):
        engine.beam((t*.577,-1.728,.951),(t*.779,-1.651+.046*j,.934),.015,alloy)
    engine.beam((t*.207,-.836,1.026),(t*.546,-1.176,1.02),.026,silver)
engine.obj('V10',car,body)
# Blade vertices are in pivot space, stanchions extend along their local Z.
carrier=empty('WingPivot',car,(0,-1.88,.922));carrier.parent=body
carrier['restHeight']=.922
rams=Model()
for t in sides:
    x=t*.54
    rams.tube([(x,0,0),(x,0,.105)],.024,silver,14)
    details.cube((x,-1.88,.865),(.091,.118,.074),wing)
    details.tube([(x,-1.88,.89),(x,-1.88,.908)],.039,alloy,14)
    spoiler.cube((x,0,.002),(.065,.092,.032),rim)
rams.obj('WingRams',car,body,(0,-1.88,.817))
spoiler.grid([[(x,y+.071*x**4,z+.006*x*x)for y,z in [(-.146,.047),(-.143,.031),
 (-.076,.007),(.014,-.008),(.1,.005),(.113,.023),(.056,.035),(-.048,.035)]]
 for x in seq(-.953,.953,53)],wing,True,True,True)
spoiler.tube([(x,-.146+.071*x**4,.046+.006*x*x)for x in seq(-.949,.949,43)],.006,paint)
spoiler.obj('DeckSpoiler',car,carrier)
flaps=Model()
for t in sides:
    flaps.grid([[(t*x,y-.13*(x-.3),z)for y,z in [(-.07,.009),(.094,-.006),(.108,.007),(.026,.023)]]
      for x in seq(.123,.484,9)],wing,True,t>0,True)
    flaps.tube([(t*x,.103-.13*(x-.3),.007)for x in [.123,.484]],.006,paint)
flaps.obj('FrontFlaps',car,body,(0,2.526,.216))
def front(x,z,d=0):
    return (x,2.518-.432*x**4-.713*max(0,z-.39-.109*x*x)+d,z)
def back(x,z,d=0):return (x,-2.047+.124*x**4-d,z)
def mask(fn,t,stations,material,depth=0,edge=None):
    rows=[[fn(t*x,z,depth)for z in [a,b]] for x,a,b in stations]
    lights.grid(rows,material,True,(fn==back)==(t>0))
    contour=[r[0]for r in rows]+[r[1]for r in rows[::-1]]
    lights.grid([contour,[(x,y+(-.072 if fn==front else .078),z)for x,y,z in contour]],wing,False,False,True)
    if edge:lights.tube(contour+[contour[0]],.007,edge)
def blade(fn,t,path,r,material,d):
    lights.tube([fn(t*x,z,d)for x,z in path],r,material,9)
# Smoked tail panel with twin swept light bars and central exhausts.
mask(back,1,[(-.965,.542,.712),(-.907,.419,.791),(-.675,.45,.803),(-.368,.511,.801),
 (0,.537,.799),(.368,.511,.801),(.675,.45,.803),(.907,.419,.791),(.965,.542,.712)],black,.014,wing)
for t in sides:
    # Main triangular brake ducts echo the low intersecting LED light blades.
    mask(front,t,[(.083,.174,.307),(.139,.154,.311),(.467,.156,.321),(.496,.18,.326),
                    (.574,.306,.346)],black,.019)
    mask(front,t,[(.581,.32,.347),(.638,.232,.365),(.788,.182,.387),
                    (.912,.172,.435),(.954,.277,.427)],black,.039,wing)
    blade(front,t,[(.476,.151),(.655,.16),(.93,.18),(.97,.238)],.022,wing,.049)
    blade(front,t,[(.58,.351),(.691,.34),(.926,.277)],.012,trim,.06)
    blade(front,t,[(.474,.159),(.535,.22),(.593,.352)],.018,paint,.051)
    for j in range(3):
        x=.734+.052*j
        blade(front,t,[(x,.205),(x+.043,.329)],.008,trim,.065)
    # Light units run up the front wings, following the actual top loft.
    def lens(u,y,d):
        a,b=cross(y)[19+7*t],cross(y)[19+10*t]
        return (a[0]*(1-u)+b[0]*u,a[1]*(1-u)+b[1]*u,a[2]*(1-u)+b[2]*u+.015+d)
    band=[(1.862,.71,.88),(1.976,.376,1.04),(2.106,.151,1.057),
          (2.183,-.06,.893),(2.261,-.42,.451),(2.328,-.789,-.592)]
    rows=[[lens(k,y,.007)for k in seq(a,b,5)]for y,a,b in band]
    lights.grid(rows,black,True,t<0)
    lights.tube([r[0] for r in rows],.012,lamp)
    lights.tube([r[-1] for r in rows],.008,glass)
    for i,y in enumerate([1.986,2.055,2.124]):
        x=.57-i*.142
        lights.tube([lens(x,y,.021),lens(x+.31,y+.012,.021)],.014,lamp,10)
    blade(front,t,[(.347,.391),(.637,.438),(.85,.473),(.92,.536)],.014,black,.023)
    blade(front,t,[(.391,.395),(.653,.445),(.84,.478),(.891,.521)],.007,lamp,.041)
    # Vent slats behind the headlamps.
    for j in range(4):
        y=1.469+.064*j
        lights.tube([lens(u,y,-.007)for u in [.244,.678,.85]],.013,wing)
    for j in range(12):
        x=.414+.039*j
        blade(back,t,[(x,.519-.044*(x-.41)),(x+.027,.632)],.005,trim,.026)
    blade(back,t,[(.174,.717),(.599,.718),(.935,.766),(.907,.696),(.731,.657)],.021,tail,.035)
    blade(back,t,[(.184,.72),(.598,.721),(.93,.769)],.009,led,.054)
    blade(back,t,[(.494,.636),(.791,.612),(.91,.668)],.011,tail,.047)
    blade(back,t,[(.705,.583),(.845,.577)],.007,glass,.042)
    blade(back,t,[(.633,.391),(.895,.377)],.012,tail,.034)
    # Two high oval tips, with machined lips and recessed cores.
    x=t*.139
    details.grid([[(x+1.23*r*cos(a),y,.501+.85*r*sin(a))for a in seq(0,tau,32)]for r,y in
             [(.102,-2.018),(.102,-2.105),(.093,-2.117),(.085,-2.117),(.085,-2.081)]],rim)
    details.tube([(x+1.23*.097*cos(a),-2.117,.501+.85*.097*sin(a))for a in seq(0,tau,32)],.005,silver)
    details.orb((x,-2.1,.501),(.111,.006,.076),black,24)
    for x in [.221,.38,.572,.777,.929]:
        aero.cube((t*x,-2.003,.176),(.018,.326,.197),wing,rx(-.143))
    details.poly([front(t*x,z,.026) for x,z in [(0,.38),(.066,.445),(.019,.438),(0,.412)]],rim)
    details.poly([back(t*x,z,.042) for x,z in [(0,.688),(.094,.763),(.042,.755),(0,.72)]],silver)
aero.cube((0,-2.098,.265),(.423,.023,.127),black)
label('VELOCE',(0,-2.117,.269),.322,.066,badge,car,0,body)
label('S C U D E R I A',(0,-2.093,.622),.425,.04,silver,car,0,body,0)
for i,f in enumerate([green,badge,red]):
    lights.beam((-.105+i*.07,-2.109,.833),(-.035+i*.07,-2.109,.833),.018,f)
for name,obj in [('Veloce_Shell',shell),('Aero',aero),('Canopy',cabin),('Details',details),('Optics',lights)]:
    obj.obj(name,car,body)
# Forged staggered Y-spokes and drilled rotors.
for t in sides:
    w=Model()
    def sp(r,a,d):return(t*d,r*cos(a),r*sin(a))
    def ring(r,d):return[sp(r,theta,d)for theta in seq(0,tau,54)]
    w.grid([ring(r,d)for r,d in [(.236,-.141),(.313,-.141),(.344,-.124),(.352,-.10),
           (.352,.10),(.344,.124),(.313,.141),(.246,.141)]],rubber,True,t<0)
    for k in (-.062,0,.062):w.grid([ring(.3526,k-.005),ring(.3526,k+.005)],black,True,t<0)
    w.grid([ring(r,d)for r,d in [(.27,.141),(.259,.15),(.237,.144),(.233,-.118)]],rim,True,t<0)
    w.grid([ring(r,d)for r,d in [(.255,.15),(.251,.151)]],silver,True,t<0)
    w.tube([(t*.034,0,0),(t*.07,0,0)],.204,alloy,44)
    w.tube([(t*.072,0,0),(t*.119,0,0)],.065,rim,28)
    w.tube([(t*.114,0,0),(t*.134,0,0)],.037,bronze,12)
    w.tube([(t*.135,0,0),(t*.139,0,0)],.021,rim,6)
    for j in range(5):
        a=tau*j/5
        w.beam(sp(.044,a,.098),sp(.143,a+.147,.115),.043,rim,.033)
        w.beam(sp(.046,a,.117),sp(.143,a+.147,.133),.011,silver)
        for k in sides:
            th=a+.177+k*.254
            w.beam(sp(.114,a+.124,.113),sp(.252,th,.132),.036,rim,.022)
            w.beam(sp(.121,a+.142,.131),sp(.242,th,.15),.009,silver)
        for k in range(6):
            w.tube([sp(.177,a+k*.209,.07),sp(.177,a+k*.209,.073)],.006,black,6)
    for y,front_axle in [(axles[1],'F'),(axles[0],'R')]:
        wh=w.obj('Wheel'+front_axle+('R' if t==1 else 'L'),car,carroot,(t*(.86 if front_axle=='F' else .89),y,.352))
        brake=Model()
        brake.cube((t*.088,-.164,0),(.03,.065,.187),red)
        for k in sides:brake.cube((t*.088,-.143,k*.084),(.035,.06,.076),red,rx(k*.35))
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
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/Scuderia-Veloce.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/Veloce.glb'),export_format='GLB',export_extras=True,export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
