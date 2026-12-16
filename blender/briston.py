"""APEX GARAGE · Briston Seven. Metres, +Y forward. Run with Blender 4.3."""
from pathlib import Path
import bpy
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='APEX GARAGE | Briston Seven'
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
car=collection('01   BRISTON  /  SEVEN')
def empty(name,col,xyz=(0,0,0)):
    o=bpy.data.objects.new(name,None)
    col.objects.link(o);o.location=xyz;o.empty_display_type='PLAIN_AXES';o.empty_display_size=.34
    return o
carroot=empty('Briston',car)
body=empty('Coachwork',car);body.parent=carroot
import sys
sys.path.insert(0,str(base/'blender'))
from car_mesh import *
paint=mat('Jade','008963',.185,.49)
mats[paint].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.65
gold=mat('RacingGold','ffba16',.26,.34)
hide=mat('Saddle','ad5026',.59)
stitch=mat('Piping','f5bc70',.47)
steel=mat('Brightwork','d4d8d5',.19,.85)
lens=mat('Polished','c7d0d5',.19,.76)
mat('Champagne','dea747',.2,.7)
silver=mat('Titanium','6c7174',.24,.77)
alloy=mat('Gunmetal','595f6a',.28,.6)
trim=mat('Graphite','303747',.32,.55)
black=mat('Blackout','090b11',.59)
weave=mat('Carbon','181c24',.345,.26)
rubber=mat('Rubber','17181c',.88)
ivory=mat('Ivory','fff9e2',.26,.16)
amber=mat('Amber','ff8c16',.3,0,.8)
red=mat('Ruby','d2060d',.25,0,.62)
brake=mat('Brake','ff2716',.22,0,1.3)
lamp=mat('Daylight','e5fbff',.15,0,1.6)
visor=mat('Smoked','142833',.115,.42)
clear=mat('SpeedGlass','9ac9df',.12,.17)
mats[clear].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.205
mats[clear].surface_render_method='BLENDED'
ceramic=mat('Ceramic','dc3815',.31,.45)
shell=Model();nose=Model();tail=Model();bright=Model();cockpit=Model();pad=Model();lamps=Model();mirror=Model()
# The body tapers to a rolled grille surround at the front. Cabin sides cut
# down beside the driver's elbows, with a continuous turned-over edge.
sections=[(-1.64,.467,.664),(-1.59,.531,.69),(-1.44,.576,.702),(-1.02,.593,.699),(-.86,.607,.694),
          (-.69,.61,.545),(-.29,.602,.503),(-.16,.592,.529),(.003,.577,.72),(.13,.558,.751),
          (.32,.528,.725),(.92,.405,.667),(1.36,.351,.636),(1.54,.354,.616)]
def crown(y,x):
    w,h=interp(sections,y)
    return h+.067-.017*(x/w)**2-.05*(x/w)**8
def profile(y):
    w,h=interp(sections,y)
    return [(x*w,y,z) for x,z in [(.78,.117),(.953,.118),(.982,.135),(.994,.177),(1,h-.082),
            (.996,h-.03),(.989,h),(.975,h+.014),(.938,h+.032),(.887,h+.047)]]
ys=seq(-1.64,1.478,140)
for s in sides:
    shell.grid([[(s*x,y,h)for x,y,h in profile(y)]for y in ys],paint,True,s>0)
    shell.grid([[(s*w*.887,y,h+.046),(s*w*.885,y,.171)] for y in ys for w,h in [interp(sections,y)]],weave,True,s<0)
    bright.tube([(s*interp(sections,y)[0]*.91,y,interp(sections,y)[1]+.045)for y in seq(-.994,.008,48)],.016,trim)
    bright.tube([(s*interp(sections,y)[0]*.994,y,.163)for y in ys],.018,weave)
    bright.tube([(s*interp(sections,y)[0]*.995,y,.191)for y in ys],.006,gold)
    for y in seq(-1.53,1.42,23):bright.orb((s*interp(sections,y)[0]*.997,y,.214),(.004,.006,.006),steel,6,3)
    for y in [.28,1.412]:
        w,h=interp(sections,y)
        bright.cube((s*w,y,h-.108),(.019,.046,.138),trim)
        bright.tube([(s*(w+.014),y,h-.16),(s*(w+.026),y,h-.064)],.011,steel)
    # Punched bonnet gills.
    for y in seq(.461,.852,10):
        w,h=interp(sections,y)
        bright.tube([(s*w,y+.016,h-.212),(s*(w+.004),y-.003,h-.095)],.012,black)
        bright.tube([(s*w,y+.005,h-.211),(s*(w+.005),y-.013,h-.095)],.005,steel)
shell.grid([[(-w*.86,y,.126),(w*.86,y,.126)] for y in ys for w,h in [interp(sections,y)]],black)
for y0,y1 in [(-1.64,-.953),(.008,1.478)]:
    steps=seq(y0,y1,47)
    shell.grid([[(x,y,crown(y,x))for x in seq(-.898*w,.898*w,36)]for y in steps for w,h in [interp(sections,y)]],paint)
    for left,right,m in [(-.094,.094,ivory),(-.122,-.108,gold),(.108,.122,gold)]:
        bright.grid([[(x,y,crown(y,x)+.0023)for x in seq(left,right,6)]for y in steps],m)
for y in [.155,1.389]:
    w=interp(sections,y)[0]
    bright.tube([(x,y,crown(y,x)+.001)for x in seq(-.94*w,.94*w,36)],.0037,black)
for s in sides:
    for y in seq(.32,.68,9):
        x=s*.252
        bright.orb((x,y,crown(y,x)),(.087,.012,.014),trim,12,4)
        bright.tube([(u,y-.005,crown(y,u)+.011)for u in seq(x-.088,x+.088,10)],.005,paint)
# Rounded grille moulding and an inset fine mesh with a free-standing 7.
def sp(x,e):return (abs(x)**e)*(1 if x>=0 else -1)
def rim(y,w,h,cz=.4):
    return [(w*sp(cos(a),.54),y,cz+h*sp(sin(a),.54))for a in seq(0,tau,65)]
nose.grid([rim(y,w,h)for y,w,h in [(1.467,.368,.306),(1.494,.37,.304),(1.56,.369,.295),(1.63,.37,.277),
           (1.66,.362,.27),(1.678,.342,.254),(1.683,.318,.228),(1.667,.299,.209),(1.61,.297,.207)]],gold)
nose.poly(rim(1.467,.368,.306)[:-1],gold)
bright.tube(rim(1.476,.367,.304),.005,trim,8,False)
nose.poly(rim(1.612,.304,.216)[:-1],black,True)
bright.tube(rim(1.68,.321,.23),.0062,steel,8,False)
for j in range(-10,11):
    x=.027*j;z=.204*(1-(abs(x)/.299)**3.6)**.28
    nose.tube([(x,1.623,.4-z),(x,1.623,.4+z)],.0036,trim,6)
for j in range(-7,8):
    z=j*.025;x=.296*(1-(abs(z)/.21)**3.6)**.28
    nose.tube([(-x,1.628,.4+z),(x,1.628,.4+z)],.004,alloy,6)
def seven(o,x,y,z,size,m,sign=1):
    for pts in [[(-.51,.49),(.51,.49),(.46,.29),(-.57,.29)],[(.46,.29),(.166,.29),(-.31,-.5),(-.03,-.5)]]:
        o.poly([(x+sign*size*u,y,z+size*v)for u,v in pts],m,sign==1)
seven(nose,0,1.642,.408,.257,steel,-1)
nose.orb((0,1.671,.65),(.045,.018,.024),paint)
# Rear transom, separate rolled lip, fuel filler, plate and lamps.
tail.grid([[(x,y,z)for x in seq(-w,w,18)]for y,z,w in [(-1.586,.145,.49),(-1.64,.169,.461),
           (-1.651,.208,.47),(-1.651,.63,.47),(-1.644,.683,.46),(-1.639,.73,.407)]],paint,True)
for s in sides:
    tail.grid([[(s*x,y,z)for x,y in [(.464,-1.647),(.508,-1.621),(.548,-1.573),(.563,-1.535)]]for z in [.157,.397,.673]],paint,True,s<0)
    for z in [.332,.534]:
        x=s*.379
        for y,r,m in [(-1.657,.086,black),(-1.67,.078,steel),(-1.68,.068,red),(-1.694,.047,brake if z>.4 else amber)]:
            lamps.tube([(x,y+.016,z),(x,y,z)],r,m,26)
    for a in range(10):
        u=tau*a/10
        lamps.orb((s*.379+.057*sin(u),-1.687,.534+.057*cos(u)),(.006,.004,.006),brake,6,3)
    tail.tube([(s*.593,-1.078,.549),(s*.592,-1.286,.62),(s*.55,-1.49,.603)],.02,trim)
tail.cube((0,-1.66,.369),(.462,.025,.146),black)
label('SEVEN',(0,-1.675,.372),.332,.079,ivory,car,0,body,.08)
label('B R I S T O N',(0,-1.657,.575),.436,.043,steel,car,0,body,0)
tail.cube((0,-1.622,.178),(.873,.106,.064),weave)
lip=Model()
lip.grid([[(x,y,h-.019*x*x)for y,h in [(-1.68,.78),(-1.596,.741),(-1.538,.734),(-1.64,.734),(-1.68,.757)]]for x in seq(-.502,.502,22)],weave,True,True,True)
lip.obj('DeckSpoiler',car,body)
tail.tube([(.32,-1.347,.709),(.32,-1.347,.747)],.075,steel,28)
tail.tube([(.32,-1.347,.748),(.32,-1.347,.753)],.054,black,24)
tail.cube((.32,-1.347,.756),(.083,.022,.013),steel)
# Dashboard, leather seats, tunnel, 4-point belts and double roll hoops.
cockpit.cube((0,-.96,.417),(1.095,.035,.61),trim)
cockpit.cube((0,.024,.529),(1.027,.081,.515),weave)
cockpit.cube((0,-.535,.263),(.113,1.05,.259),trim)
cockpit.cube((0,-.411,.396),(.13,.852,.035),black)
cockpit.tube([(0,-.331,.392),(0,-.341,.499)],.013,steel)
cockpit.orb((0,-.343,.497),(.033,.033,.031),silver)
cockpit.tube([(0,-.684,.406),(.024,-.507,.431)],.017,hide)
for x,z,r in [(-.27,.684,.081),(-.427,.68,.045),(-.116,.68,.045),(.032,.692,.037),(.126,.692,.037),(.219,.692,.037)]:
    cockpit.tube([(x,.014,z),(x,-.026,z)],r,steel,28)
    cockpit.tube([(x,-.025,z),(x,-.03,z)],r*.91,black,28)
    for a in seq(-2.27,2.27,11):
        cockpit.beam((x+r*.7*sin(a),-.031,z+r*.7*cos(a)),(x+r*.88*sin(a),-.031,z+r*.88*cos(a)),.004,ivory)
    if x in [-.27,-.427]:
        tach=x==-.27
        gauge=Model()
        gauge.beam((0,0,-r*.15),(0,0,r*.78),.003 if tach else .002,brake)
        gauge.tube([(0,0,0),(0,-.006,0)],.008 if tach else .005,steel)
        needle=gauge.obj('TachNeedle' if tach else 'SpeedNeedle',car,body,(x,-.041,z))
        needle.rotation_euler.y=1.97
        label('x1000' if tach else 'km/h',(x,-.034,z-.37*r),.64*r,.14*r,ivory,car,0,body,0)
        for j in range(11):
            a=-2.27+j*.454
            label(str(j if tach else j*25),(x+.537*r*sin(a),-.034,z+.537*r*cos(a)),r*(.09 if tach else .172),.114*r,ivory,car,0,body,0)
    else:cockpit.beam((x,-.033,z),(x-r*.502,-.033,z+r*.45),.006,red)
for x in seq(-.026,.255,6):cockpit.tube([(x,-.016,.587),(x,-.05,.602)],.008,steel)
label('Seven',(.383,-.028,.67),.133,.043,gold,car,0,body,.3)
for s in sides:
    x=s*.285
    pad.orb((x,-.522,.268),(.218,.279,.081),hide,24)
    pad.orb((x,-.784,.569),(.223,.092,.331),hide,24)
    pad.orb((x,-.798,.89),(.136,.076,.113),black,24)
    pad.orb((x,-.778,.897),(.121,.07,.098),hide,24)
    for j in sides:
        pad.orb((x+j*.175,-.538,.309),(.042,.251,.075),hide)
        pad.orb((x+j*.155,-.739,.562),(.047,.094,.247),hide,16)
        pad.tube([(x+j*.157,-.663,z)for z in [.417,.662]],.0033,stitch)
        pad.beam((x+j*.094,-.691,.852),(x+j*.043,-.602,.36),.042,black,.023)
        pad.beam((x+j*.083,-.663,.74),(x+j*.075,-.644,.638),.031,gold,.013)
        for k in range(5):pad.beam((x-.071,-.699,.42+k*.057),(x+.071,-.699,.42+k*.057),.004,stitch)
    hoop=line([(x-.212,-.967,.68),(x-.209,-.969,1.029),(x-.155,-.971,1.19),
               (x,-.974,1.243),(x+.155,-.971,1.19),(x+.209,-.969,1.029),(x+.212,-.967,.68)],6)
    bright.tube(hoop,.032,trim,16)
    bright.tube(hoop[12:25],.035,weave,16)
    bright.tube([(x+s*.173,-.966,1.134),(x+s*.09,-1.426,.744)],.024,steel,12)
    bright.tube([(x+s*.09,-1.426,.738),(x+s*.09,-1.426,.762)],.046,trim)
    bright.tube([(x-.203,-.97,.888),(x+.203,-.97,.888)],.022,trim)
    lamps.tube([(x-.139,-.995,.885),(x+.139,-.995,.885)],.011,brake)
# Small wraparound windscreen with a real clear, two-sided surface.
def screen(x,h):
    return (x,.102-.09*(x/.543)**2-h*.367,.778-.057*(x/.543)**4+h)
for h in [0,.297]:bright.tube([screen(x,h)for x in seq(-.54,.54,36)],.013,steel,10)
for s in sides:bright.tube([screen(s*.54,h)for h in (0,.302)],.017,trim,10)
pane=Model()
pane.grid([[screen(x,h)for x in seq(-.54,.54,28)]for h in [0,.297]],clear)
pane.obj('Aeroscreen',car,body)
# Axle-mounted headlights, mirrors, side pipes and heat shields.
for s in sides:
    x=s*.547
    lamps.tube([(s*.333,1.02,.52),(x,1.084,.693)],.019,steel,10)
    lamps.tube([(s*.366,1.13,.563),(x,1.084,.693)],.011,trim,8)
    lamps.orb((x,1.085,.74),(.123,.105,.123),trim,24,12)
    for y,r,m in [(1.145,.118,steel),(1.168,.109,black),(1.193,.1,lamp),(1.198,.085,visor),(1.203,.053,steel),(1.21,.034,lamp)]:
        lamps.tube([(x,y-.025,.74),(x,y,.74)],r,m,32)
    lamps.tube([(x-.082,1.204,.74),(x+.082,1.204,.74)],.005,lamp)
    lamps.orb((x,1.137,.612),(.04,.035,.023),amber,12)
    mirror.tube([(s*.559,.012,.707),(s*.715,-.036,.881)],.012,trim,10)
    mirror.orb((s*.745,-.036,.899),(.111,.061,.061),paint,20,10)
    mirror.orb((s*.745,-.072,.899),(.099,.036,.053),trim,20,10)
    mirror.orb((s*.745,-.094,.899),(.092,.018,.046),lens,20,10)
    # Club roundel and hand-cut numeral.
    bright.tube([(s*.585,-.093,.372),(s*.602,-.093,.372)],.13,ivory,40)
    for start,end in [((.056,.444),(-.053,.444)),((.056,.444),(-.027,.306))]:
        bright.beam((s*.604,-.093+s*start[0],start[1]),(s*.604,-.093+s*end[0],end[1]),.033,trim,.019)
    # Reinforcement gusset directly behind the spring eye.
    bright.tube([(s*.331,1.227,.564),(s*.385,1.227,.564)],.039,trim)
    bright.tube([(s*.385,1.227,.564),(s*.392,1.227,.564)],.017,steel,6)
for i in range(4):
    y=.772-i*.128
    bright.tube(line([(.37,y,.397),(.566,y,.397),(.61,y-.074,.308),
                  (.636+(i%2)*.034,y-.161,.205+(i//2)*.046),(.664,.111,.213)],5),.024,steel,10)
bright.tube([(.664,.148,.213),(.677,.023,.213),(.688,-.466,.213),(.741,-.604,.207)],.045,alloy,14)
bright.tube([(.672,.052,.213),(.691,-.471,.213)],.077,steel,24)
for y in [-.028,-.391]:bright.tube([(.689+.034*y,y,.213),(.689+.034*y,y-.028,.213)],.081,trim,18)
bright.tube([(.726,-.572,.208),(.784,-.656,.205)],.055,steel,20)
bright.tube([(.772,-.639,.205),(.788,-.661,.205)],.046,black,20)
for name,obj in [('Tub',shell),('Seven_grille',nose),('Transom',tail),('Fittings',bright),
                 ('Leather',pad),('Cockpit',cockpit),('Optics',lamps),('Canopy',mirror)]:
    obj.obj(name,car,body)

# Driver and controls. The wheel's local Y axis is the steering column.
pivot=(-.285,-.177,.703)
cockpitShaft=Model()
cockpitShaft.tube([(-.285,.015,.638),pivot],.026,trim,12)
cockpitShaft.obj('Column',car,body)
wheel=Model()
wheel.tube([(.146*cos(a),0,.146*sin(a))for a in seq(0,tau,45)],.016,black,10,False)
wheel.tube([(.146*cos(a),0,.146*sin(a))for a in seq(1.47,1.67,5)],.017,gold)
for a in [0,pi,pi*1.5]:wheel.beam((0,-.021,0),(.14*cos(a),0,.14*sin(a)),.025,steel,.013)
wheel.tube([(0,.026,0),(0,-.042,0)],.046,trim,18)
wheel.tube([(0,-.041,0),(0,-.045,0)],.029,gold,16)
steering=wheel.obj('Steering',car,body,pivot)
driver=empty('Driver',car);driver.parent=body
suit=Model()
suit.orb((-.285,-.565,.564),(.18,.139,.267),weave,20,12)
suit.orb((-.285,-.58,.74),(.213,.116,.102),weave,20,9)
for s in sides:
    x=-.285+s*.086
    suit.tube(line([(x,-.588,.328),(x,-.22,.39),(x,.136,.274)]),.078,weave)
    suit.tube([(x,-.654,.79),(x,-.522,.837),(x,-.455,.754),(-.285+s*.05,-.42,.508)],.023,gold)
suit.tube([(-.285,-.566,.744),(-.285,-.566,.869)],.086,black,16)
suit.obj('Suit',car,driver)
helmet=Model()
helmet.orb((0,0,0),(.137,.165,.161),ivory,32,17)
helmet.orb((0,.054,-.067),(.13,.144,.082),ivory,28,10)
helmet.orb((0,.066,.005),(.143,.132,.086),visor,32,12)
for side in sides:
    helmet.tube([(side*.136,.023,.008),(side*.145,.023,.008)],.024,trim,16)
    helmet.tube([(side*.143,.023,.008),(side*.146,.023,.008)],.013,gold,12)
for z,r,m in [(.008,.015,paint),(-.023,.007,gold)]:
    helmet.tube([(.134*cos(a),.16*sin(a),z)for a in seq(pi,tau,33)],r,m)
# Crown stripe, visor seal, lower vents and chin guard.
for side in sides:
    helmet.tube([(side*.026,.164*cos(t),.163*sin(t)) for t in seq(.558,3.05,31)],.009,paint)
    helmet.tube([(side*.052,.16*cos(t),.156*sin(t)) for t in seq(.643,3.06,31)],.004,gold)
    for k in range(3):
        x=side*(.014+k*.012)
        helmet.tube([(x,.193,-.082),(x,.19,-.095)],.0035,trim,7)
helmet.tube([(.144*cos(t),.066+.133*sin(t),.001) for t in seq(.08,pi-.08,27)],.005,trim)
helmet.obj('Helmet',car,driver,(-.285,-.553,.982))
for s,side in [(-1,'L'),(1,'R')]:
    hand=Model()
    hand.orb((0,0,0),(.044,.045,.055),weave,12,8)
    hand.orb((-s*.025,-.013,.02),(.027,.024,.026),ivory)
    hand.obj('Glove'+side,car,driver,(-.285+s*.146,-.177,.703))
# Link meshes point along local +Y (-Z after GLB export). Rest anchors
# survive export, so the game can articulate the mesh as the body rolls.
def link(name,a,b,kind,parent,station=None):
    rod=Model()
    diff=V(b)-V(a)
    d=diff.length
    if kind=='spring':
        rod.tube([(0,0,0),(0,d,0)],.014,steel,10)
        rod.tube([(0,.16*d,0),(0,.64*d,0)],.024,trim,10)
        rod.tube([(.037*cos(t),d*(.133+.74*t/(14*pi)),.037*sin(t))for t in seq(0,14*pi,112)],.0078,gold,6)
        for u in [.122,.885]:rod.tube([(0,u*d,0),(0,(u+.038)*d,0)],.045,trim,10)
    elif kind=='arm':
        rod.tube([(0,0,0),(0,d*.28,0),(0,d*.8,0),(0,d,0)],[.065,.063,.049,.043],weave,12)
        rod.tube([(0,d*.18,0),(0,d*.24,0)],.065,ivory,12)
    else:
        rod.tube([(0,0,0),(0,d,0)],.016 if kind=='bone' else .012,trim if kind=='bone' else steel,10)
        rod.tube([(0,.76*d,0),(0,.9*d,0)],.019,steel,8)
    for u in [0,d]:
        r=.052 if kind=='arm' else .022
        rod.orb((0,u,0),(r,r,r),weave if kind=='arm' else alloy,10,5)
    o=rod.obj(name,car,parent,a)
    o.rotation_mode='QUATERNION'
    o.rotation_quaternion=V((0,1,0)).rotation_difference(diff.normalized())
    if station:
        o['axle']=station
        o['mount']=[float(a[0]),float(a[2]),float(-a[1])]
        o['joint']=[float(b[0]-hub[0]),float(b[2]-hub[2]),float(hub[1]-b[1])]
        o['rest']=d
    return o
for s,side in [(-1,'L'),(1,'R')]:
    elbow=(-.285+s*.226,-.371,.543)
    link('Sleeve'+side,(-.285+s*.172,-.563,.737),elbow,'arm',driver)
    link('Forearm'+side,elbow,(-.285+s*.146,-.177,.703),'arm',driver)
# Independent outboard cycle wings and uprights. The brake, tie-rod and
# mudguard mounts are separate from the spinning rim and drilled rotor.
for side,s in [('L',-1),('R',1)]:
    for axis,y,x,width in [('F',1.185,.826,.103),('R',-1.105,.798,.12)]:
        key=axis+side
        hub=(s*x,y,.297)
        w=Model()
        def spk(r,a,d):return (s*d,r*cos(a),r*sin(a))
        def ring(r,d):return [spk(r,a,d)for a in seq(0,tau,52)]
        # Turned lip, a dark forged centre, eight machined spokes and four lugs.
        w.grid([ring(r,d*width)for r,d in [(.197,-1),(.26,-1),(.282,-.899),(.294,-.745),
                (.297,-.603),(.297,.603),(.293,.793),(.279,.937),(.258,1),(.197,1)]],rubber,True,s<0)
        for t in [-.53,0,.53]:
            w.grid([ring(.2972,t*width-.004),ring(.2972,t*width+.004)],black,True,s<0)
        for a in seq(0,tau,45)[:-1]:
            for t in sides:
                w.grid([[spk(.2967,u+v,t*m*width)for v in [0,.013]]for u,m in [(a,.11),(a+.072,.59)]],black,True,t*s<0)
        w.grid([ring(r,d)for r,d in [(.218,-width),(.222,width),(.207,width+.009),(.194,width+.003),(.19,-width)]],silver,True,s<0)
        w.grid([ring(.211,width+.009),ring(.203,width+.009)],lens,True,s<0)
        w.tube([(s*.022,0,0),(s*.047,0,0)],.163,alloy,36)
        w.tube([(s*.045,0,0),(s*(width-.003),0,0)],.062,silver,22)
        w.tube([(s*(width-.003),0,0),(s*(width+.004),0,0)],.03,lens,18)
        w.tube([(s*(width+.004),0,0),(s*(width+.006),0,0)],.024,silver,20)
        w.tube([(s*(width+.006),0,0),(s*(width+.009),0,0)],.012,'Champagne',10)
        for i in range(8):
            a=tau*i/8
            w.beam(spk(.045,a,width-.02),spk(.195,a+.054,width-.006),.037,silver,.026)
            w.beam(spk(.055,a,width-.004),spk(.199,a+.054,width+.006),.012,lens,.011)
            if i%2==0:w.tube([spk(.044,a,width-.008),spk(.044,a,width+.012)],.009,'Champagne',6)
        w.obj('Wheel'+key,car,carroot,hub)
        carrier=empty('Upright'+key,car,hub);carrier.parent=carroot
        brakeBody=Model()
        brakeBody.cube((s*.062,-.134,0),(.042,.056,.132),ceramic)
        brakeBody.obj('Caliper'+key,car,carrier)
        wing=Model()
        angles=seq(.93 if axis=='F' else .388,2.77 if axis=='F' else 3.13,42)
        wing.grid([[spk(r,a,m*(width+.012))for m,r in [(-1,.308),(-1,.333),(-.963,.342),(-.87,.345),
                   (-.65,.346),(0,.349),(.65,.346),(.87,.345),(.963,.342),(1,.333),(1,.308)]]for a in angles],paint,True,s>0)
        wing.grid([[spk(.3456,a,m*(width+.012))for m in [.67,.751]]for a in angles],gold,True,s>0)
        for a in [1.15,2.248]:
            wing.tube([spk(.038,a,-width-.018),spk(.304,a,-width-.034),spk(.331,a,-width+.003)],.012,trim,9)
        wing.tube([(-s*(width+.034),0,-.093),(-s*(width+.034),0,.099)],.023,trim)
        wing.tube([(-s*(width+.04),0,0),(s*.024,0,0)],.037,alloy)
        wing.obj('CycleWing'+key,car,carrier)
        front=axis=='F'
        for j,h in enumerate([.191,.386]):
            mount=.318 if front else .493
            tip=(s*(x-width-.032),y,h)
            for k in sides:
                a=(s*(mount-k*.014),y+k*(.232 if j else .278),h+.022)
                link('Wishbone'+key+str(j)+str(k),a,tip,'bone',carroot,key)
        link('Damper'+key,(s*(.364 if front else .576),y+.042,.564),
             (s*(x-width-.049),y+.044,.205),'spring',carroot,key)
        if front:link('TieRod'+key,(s*.345,y-.109,.293),(s*(x-.137),y-.094,.305),'steer',carroot,key)
# A useful material preview when the project is opened in Blender.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            space.region_3d.view_distance=5.1
            space.region_3d.view_location=(0,0,.56)
            space.region_3d.view_rotation=V((5,-7,-2.2)).to_track_quat('-Z','Y')
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/Briston-Seven.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/Briston.glb'),export_format='GLB',export_extras=True,export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
