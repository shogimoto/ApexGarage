"""APEX GARAGE · Falken S92. Metres, +Y forward. Run with Blender 4.3."""
from pathlib import Path
import bpy
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='APEX GARAGE | Falken S92'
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
car=collection('01   FALKEN  /  S92')
def empty(name,col,xyz=(0,0,0)):
    o=bpy.data.objects.new(name,None)
    col.objects.link(o);o.location=xyz;o.empty_display_type='PLAIN_AXES';o.empty_display_size=.34
    return o
carroot=empty('Falken',car)
body=empty('Coachwork',car);body.parent=carroot
import sys
sys.path.insert(0,str(base/'blender'))
from car_mesh import *
paint=mat('Solar','ff951a',.215,.38)
mats[paint].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.55
window=mat('Smoked','142833',.115,.42)
black=mat('Blackout','090b11',.59)
trim=mat('Graphite','272b35',.3,.46)
wing=mat('Carbon','181c24',.345,.26)
rubber=mat('Rubber','17181c',.88)
silver=mat('Polished','c7d0d5',.19,.76)
alloy=mat('Gunmetal','595f6a',.28,.6)
brass=mat('S92Red','fc3612',.4,.27)
tail=mat('Ruby','d2060d',.25,0,.62)
led=mat('Brake','ff2716',.22,0,1.3)
lamp=mat('Daylight','e5fbff',.15,0,1.6)
badge=mat('Porcelain','f7f5e9',.33,.16)
amber=mat('Amber','ff8c16',.3,0,.8)
glass=mat('Crystal','b7dffc',.15,.42,.3)
rim=mat('Titanium','3d4653',.23,.74)
spoiler=Model(); shell=Model(); cabin=Model(); aero=Model(); lights=Model(); details=Model()
# The shoulder loft and its arch returns share the same longitudinal stations.
# Wheel centres are symmetric around the static centre of mass.
axles=(-1.38,1.38)
sections=[(-2.218,.893,.967,.94),(-2.13,.934,.973,.959),(-1.875,.97,.959,.953),
 (-1.38,.998,.944,.929),(-1.014,.974,.926,.919),(-.64,.926,.917,.905),
 (0,.911,.89,.893),(.76,.926,.879,.877),(1.38,.985,.838,.874),
 (1.79,.962,.785,.848),(2.035,.933,.747,.804),(2.203,.947,.695,.749)]
def cross(y):
    w,z,h=interp(sections,y)
    q=min(abs(y-k) for k in axles)
    arch=.349+sqrt(max(0,.394**2-q*q)) if q<=.394 else .153
    belt=max(h-.128,arch+.064)
    bulge=.031*clamp((y-.62)*2.5,0,1)*clamp((2.12-y)*2.9,0,1)
    # Sweep the front stations back around the bumper corners, clear of the lenses.
    taper=.186*clamp((y-1.855)/.348,0,1)
    return both([(w*u,y-taper*u**4,a)for u,a in [
        (0,z+bulge),(.24,z+bulge-.004),(.324,z+.86*bulge-.012),
        (.355,z-.012),(.402,z-.016),(.578,z-.032),(.673,z-.023),
        (.697,z-.013),(.749,(z+h)*.5),(.846,h),(.892,h+.003),(.946,h-.018),
        (.977,h-.055),(.989,belt+.016),(1,belt),(.997,belt-.014),
        (.979,arch+.44*(belt-arch)),(.969,arch+.142*(belt-arch)),(.982,arch+.033),
        (.974,arch),(.744,arch)]])
ys=sorted(set(seq(-2.218,2.203,128)+[a+s*r for a in axles for s in sides for r in [.3939,.3941]]))
shell.grid([cross(y) for y in ys],paint)
def cap(sign,obj,m,rows):
    obj.grid([both([(t*w,sign*(y-(t**4)*r),z+lift*t*t)for t in (0,.21,.42,.55,.72,.81,.9,.953,1)])
              for z,y,r,w,lift in rows],m,True,sign>0)
    # Wrap the bumper skin onto the fender behind the light aperture.
    if sign>0:
        for t in sides:
            obj.grid([[(t*w,y-r,z+lift),(t*(w-.004),y-r-.047,z+lift),
                       (t*(w-.059),y-r-.212,z+lift-.003)]for z,y,r,w,lift in rows],m,True,t>0)
cap(1,shell,paint,[(.139,2.315,.196,.952,.015),(.192,2.32,.19,.966,.016),
 (.234,2.293,.209,.964,.014),(.409,2.261,.187,.957,.027),(.478,2.294,.211,.959,.046),
 (.531,2.297,.213,.956,.047),(.601,2.28,.208,.953,.064),(.686,2.258,.198,.934,.076),
 (.712,2.212,.188,.912,.074),(.751,2.035,.147,.872,.076)])
cap(-1,shell,paint,[(.136,2.228,.144,.92,.026),(.309,2.294,.166,.956,.016),
 (.373,2.313,.164,.967,.018),(.548,2.301,.163,.968,.022),(.583,2.29,.155,.974,.024),
 (.616,2.242,.119,.964,.043),(.839,2.241,.128,.958,.041),
 (.921,2.237,.136,.942,.013),(.958,2.226,.128,.923,.005),(.981,2.111,.146,.898,-.013)])
cap(1,aero,wing,[(.105,2.315,.166,.974,.013),(.128,2.352,.176,.996,.011),(.161,2.332,.189,.988,.012),(.19,2.21,.183,.938,.023)])
cap(-1,aero,wing,[(.096,2.236,.115,.921,.034),(.133,2.292,.144,.954,.028),
 (.251,2.316,.136,.96,.027),(.337,2.318,.134,.96,.011),(.351,2.269,.147,.928,.011)])
aero.cube((0,0,.207),(1.52,4.42,.144),black)

# Greenhouse with a recessed rear quarter, black B-pillars and a woven roof.
roof=[(-1.799,.759,.92,.888),(-1.51,.729,1.134,1.094),(-1.17,.679,1.312,1.249),
 (-.94,.665,1.372,1.308),(-.45,.676,1.406,1.359),(-.105,.697,1.389,1.341),
 (.095,.718,1.337,1.298),(.46,.764,1.067,1.046),(.802,.794,.846,.832)]
def canopy(y):
    w,z,f=interp(roof,y)
    return both([(w*t,y,z+(f-z)*(.54*t*t+.46*t**6))for t in (0,.24,.46,.74,.91,.973,1)])
for low,high in [(-1.799,-1.092),(.043,.802)]:
    cabin.grid([canopy(y)for y in seq(low,high,22)],window)
# Two subtly different fibre directions alternate every two strands.
# Keep the carbon independent of the body finish when changing the paint.
roof_panel=Model()
fibre=mat('Weave','2a303a',.26,.42)
for y in seq(-1.092,.043,76):
    w,z,f=interp(roof,y)
    roof_panel.v.extend([(w*x,y,z+(f-z)*(.54*x*x+.46*x**6))for x in seq(-1,1,92)])
for j in range(76):
    for k in range(92):
        i=j*93+k
        roof_panel.face((i,i+1,i+94,i+93),wing if (k-j)%4<2 else fibre,True)
roof_panel.obj('CarbonRoof',car,body)
for y in [-1.092,.043,.735]:cabin.tube(canopy(y),.009,black)
for t in sides:
    rail=[]
    for y in seq(-1.799,.802,72):
        w,z,f=interp(roof,y);W,Z,F=interp(sections,y)
        rail.append([(w*t,y,f),(t*(w+.027),y,f-.007),(t*(w+.054),y,f-.041),(t*.901*W,y,F-.012)])
    cabin.grid(rail[:19],paint,True,t<0)
    cabin.grid(rail[18:],window,True,t<0)
    cabin.tube([r[1] for r in rail],.029,paint)
    cabin.tube([r[2] for r in rail[18:]],.014,black)
    cabin.tube([r[-1] for r in rail[18:]],.015,black)
    cabin.tube(rail[18][1:],.048,paint)
    cabin.tube(rail[33][1:],.039,black)
    # A shoulder break below each rear side window.
    cabin.poly([rail[18][1],rail[23][-1],rail[18][-1]],paint)
    details.tube([rail[18][2],rail[23][-1],rail[26][-1]],.009,trim)
    for axle in axles:
        arch=[]
        for th in seq(0,pi,48):
            y=axle+.394*cos(th)
            w=interp(sections,y)[0]
            arch.append([(t*(w-.027),y,.349+.386*sin(th)),
                (t*(w+.027),axle+.393*cos(th),.349+.393*sin(th)),
                (t*(w+.029),axle+.408*cos(th),.349+.408*sin(th)),
                (t*(w-.014),axle+.463*cos(th),.349+.457*sin(th))])
        shell.grid(arch,paint,True,t>0)
        aero.tube([r[0]for r in arch],.009,black)
        aero.tube([(t*.699,axle,.349),(t*.758,axle,.349)],.387,black,44)
        for k in sides:
            shell.grid([[(t*(interp(sections,axle+k*r)[0]+dx),axle+k*r,z)
                       for r,dx in [(.393,.026),(.408,.028),(.463,-.014)]]for z in [.155,.349]],paint)
    # Recessed door and a rising lower sill with a carbon return.
    def side(y,z,r=1):return (t*r*interp(sections,y)[0],y,z)
    shell.grid([[(t*(x+.035*abs(y)**3),y,z+.072*y**6) for x,z in [(.85,.225),(.923,.209),(.951,.155),(.949,.127),(.876,.127)]]
                for y in seq(-.994,.994,22)],paint,True,t>0)
    aero.grid([[(t*(x+.035*abs(y)**3),y,z+.07*y**6) for x,z in [(.852,.113),(.968,.113),(.971,.131),(.892,.145)]]
                for y in seq(-.994,.994,22)],wing,False,t>0)
    details.tube(line([side(y,z,r)for y,z,r in [(.641,.852,.973),(.682,.718,1),(.67,.415,.982),
      (.59,.244,.981),(-.464,.23,.979),(-.601,.33,.978),(-.625,.778,1),(-.606,.892,.958)]]),.0045,black)
    details.cube(side(-.469,.779,1.002),(.016,.197,.033),trim)
    details.cube(side(-.468,.787,1.011),(.012,.171,.016),paint)
    details.tube([side(y,.259+.052*y*y,.979)for y in seq(-.945,.94,26)],.005,wing)
    # Brushed aluminium side gills just behind the front arches.
    details.poly([side(y,z,r)for y,z,r in [(.702,.687,1.007),(.924,.726,1.017),(.907,.559,1.011),(.76,.598,1.002)]],black)
    for i in [0,1]:
        details.beam(side(.736,.651-i*.032,1.018),side(.902,.676-i*.037,1.025),.009,silver)
    # Hood creases and paired black air extractors.
    details.tube([(t*interp(sections,y)[0]*.696,y,interp(sections,y)[1]-.011)for y in seq(.782,2.178,38)],.0045,trim)
    for j in range(4):
        y=1.179+j*.041;z=interp(sections,y)[1]
        details.cube((t*.491,y,z-.016),(.158,.033,.016),wing,rx(-.11))
    details.tube([(t*.814,.495,.891),(t*1.065,.617,.946)],[.038,.023],wing)
    details.orb((t*1.07,.624,.958),(.145,.089,.061),wing,22)
    details.orb((t*1.072,.644,.978),(.147,.084,.052),paint,22)
    details.orb((t*1.077,.59,.954),(.124,.058,.054),trim)
    cabin.orb((t*1.077,.555,.952),(.109,.033,.039),silver,18)
    details.tube([(t*x,.704-.022*((x-1.11)/.108)**2,.968)for x in seq(1.038,1.201,12)],.005,lamp)
# Light units, intakes and grilles follow the curvature of the bumpers.
def front(x,z,d=0):
    # Recess the projectors under the hood's leading edge.
    inset=.036*clamp((z-.53)/.155,0,1)
    return (x,2.302-.237*x**4-inset+d,z)
def back(x,z,d=0):return (x,-2.275+.162*x**4-d,z)
def mask(fn,t,stations,material,depth=0,edge=None):
    rows=[[fn(t*x,z,depth)for z in [a,b]] for x,a,b in stations]
    lights.grid(rows,material)
    contour=[r[0]for r in rows]+[r[1]for r in rows[::-1]]
    lights.grid([contour,[(x,y+(-.08 if fn==front else .078),z)for x,y,z in contour]],wing,False,False,True)
    if edge:lights.tube(contour+[contour[0]],.008,edge)
def blade(fn,t,path,r,material,d):
    lights.tube([fn(t*x,z,d)for x,z in path],r,material,8)
for t in sides:
    mask(front,t,[(.404,.611,.666),(.477,.563,.679),(.683,.579,.716),
         (.808,.609,.743),(.888,.662,.751),(.917,.719,.738)],black,.004,rim)
    # Two distinct angular light guides wrap the dark projector wells.
    for i,x in enumerate([.541,.709]):
        p=front(t*x,.627+i*.026,.006)
        lights.orb(p,(.069,.026,.057),trim,20)
        lights.orb(front(t*x,p[2],.018),(.044,.014,.036),glass,20)
        blade(front,t,[(x-.074,p[2]+.025),(x-.05,p[2]-.028),(x+.017,p[2]-.035),
              (x+.061,p[2]-.008),(x+.074,p[2]+.02)],.008,lamp,.034)
    blade(front,t,[(.409,.666),(.654,.712),(.796,.741),(.9,.747)],.008,lamp,.019)
    blade(front,t,[(.844,.666),(.891,.712)],.009,amber,.031)
    # Rolled edge between the outer air duct and the centre opening.
    blade(front,t,[(.567,.215),(.564,.311),(.577,.391),(.639,.46)],.024,paint,.032)
    blade(front,t,[(.537,.18),(.645,.177),(.884,.197),(.939,.213)],.013,paint,.037)
    # Vanes over the corner cooling apertures.
    mask(front,t,[(.583,.267,.296),(.632,.207,.409),(.765,.222,.457),
                  (.882,.261,.469),(.917,.314,.466)],black,.021,wing)
    for z in [.279,.327,.377]:
        blade(front,t,[(x,z+.056*(x-.633))for x in seq(.637,.889,8)],.009,trim,.038)
    blade(front,t,[(.62,.21),(.706,.228),(.853,.241),(.928,.294)],.019,wing,.043)
    blade(front,t,[(.631,.435),(.739,.47),(.818,.475),(.897,.476)],.014,paint,.029)
    # Staggered twin red blades, with a white reverse light below.
    mask(back,t,[(.282,.737,.779),(.388,.724,.803),(.593,.711,.825),(.78,.681,.851),
         (.889,.698,.869),(.932,.769,.875)],black,.014,trim)
    blade(back,t,[(.314,.774),(.587,.811),(.735,.832),(.851,.848),(.907,.859)],.016,tail,.036)
    blade(back,t,[(.323,.776),(.587,.815),(.735,.836),(.851,.852),(.907,.863)],.008,led,.048)
    blade(back,t,[(.384,.746),(.57,.755),(.758,.739),(.827,.78),(.88,.793)],.013,led,.043)
    for k in range(3):
        x=.721+k*.054
        blade(back,t,[(x,.708),(x+.054,.777+.011*k)],.009,tail,.038)
    blade(back,t,[(.408,.727),(.584,.728)],.006,glass,.037)
    blade(back,t,[(.674,.402),(.827,.419),(.88,.445)],.014,tail,.069)
    blade(back,t,[(.714,.408),(.825,.425)],.005,led,.085)
    for i in [0,1]:
        x=t*(.287+i*.143)
        details.grid([[(x+r*cos(a),y,.251+r*sin(a))for a in seq(0,tau,28)]for r,y in
             [(.065,-2.245),(.065,-2.332),(.061,-2.341),(.052,-2.341),(.052,-2.304)]],silver)
        details.tube([(x,-2.31,.251),(x,-2.328,.251)],.052,black,24)
    for x in [.158,.537,.689]:
        aero.cube((t*x,-2.261,.155),(.016,.257,.116),wing,rx(-.22))
    # Split-wing abstract bird emblem on the front and rear.
    for fn,h,d in [(front,.581,.049),(back,.817,.03)]:
        lights.poly([fn(t*x,h+z,d) for x,z in [(0,-.038),(.119,.031),(.043,.024),(0,-.006)]],silver)
        lights.poly([fn(t*x,h+z,d) for x,z in [(.063,-.011),(.112,.011),(.037,-.006),(0,-.043)]],alloy)
# Wide hexagonal top grille and tapered lower intake.
mask(front,1,[(-.431,.61,.654),(-.344,.491,.669),(-.212,.475,.666),(.212,.475,.666),
 (.344,.491,.669),(.431,.61,.654)],black,.01,silver)
for i in range(-10,11):
    x=i*.037
    blade(front,1,[(x,.48+max(0,abs(x)-.306)*1.47),(x,.658)],.007,rim,.026)
aero.cube((0,2.324,.583),(.261,.016,.09),black)
mask(front,1,[(-.545,.267,.397),(-.492,.193,.416),(-.394,.196,.429),(.394,.196,.429),
              (.492,.193,.416),(.545,.267,.397)],black,.021,wing)
for j in range(7):
    z=.222+j*.031
    blade(front,1,[(x,z)for x in seq(-.494,.494,18)],.006,trim,.031)
for i in range(-11,12):
    x=i*.043;blade(front,1,[(x-.026,.214),(x+.023,.414)],.003,rim,.033)
aero.cube((0,-2.317,.494),(.542,.033,.166),wing)
label('S92',(0,-2.338,.495),.297,.093,badge,car,0,body)
label('F A L K E N',(0,-2.284,.7),.471,.047,silver,car,0,body,0)
label('V8',(.619,-2.31,.568),.109,.04,silver,car,.16,body)
# Removable carbon lip, a high central stop lamp and a roof antenna.
spoiler.grid([[(x,y+.102*x**4,z-.013*x*x)for y,z in [(-2.272,1.005),
 (-2.261,1.015),(-2.177,.99),(-2.111,.974),(-2.249,.959)]]for x in seq(-.895,.895,39)],wing,True,True,True)
lights.beam((-.214,-2.251,.937),(.214,-2.251,.937),.013,led)
details.orb((0,-.944,1.379),(.037,.095,.051),wing,14)
for name,obj in [('Falken_Shell',shell),('Aero',aero),('DeckSpoiler',spoiler),('Canopy',cabin),('Details',details),('Optics',lights)]:
    obj.obj(name,car,body)
# Forged split Y-spokes in two finishes, stepped barrel and drilled discs.
for t in sides:
    w=Model()
    def sp(r,a,d):return(t*d,r*cos(a),r*sin(a))
    def ring(r,d):return[sp(r,theta,d)for theta in seq(0,tau,52)]
    w.grid([ring(r,d)for r,d in [(.239,-.138),(.301,-.138),(.338,-.119),(.349,-.091),
           (.349,.091),(.338,.119),(.301,.138),(.24,.139)]],rubber,True,t<0)
    for k in (-.059,0,.059):w.grid([ring(.3496,k-.005),ring(.3496,k+.005)],black,True,t<0)
    w.grid([ring(r,d)for r,d in [(.256,.138),(.25,.15),(.235,.144),(.228,-.11)]],rim,True,t<0)
    w.grid([ring(r,d)for r,d in [(.248,.15),(.244,.151)]],silver,True,t<0)
    w.tube([(t*.046,0,0),(t*.071,0,0)],.199,alloy,40)
    w.tube([(t*.075,0,0),(t*.129,0,0)],.068,rim,28)
    w.tube([(t*.129,0,0),(t*.136,0,0)],.032,silver,24)
    w.tube([(t*.135,0,0),(t*.139,0,0)],.025,rim,24)
    for j in range(5):
        a=tau*j/5
        w.beam(sp(.044,a,.111),sp(.13,a+.062,.121),.039,rim,.026)
        w.beam(sp(.044,a,.125),sp(.13,a+.062,.135),.013,silver)
        for k in sides:
            th=a+.11+k*.234
            w.beam(sp(.101,a+.062,.12),sp(.246,th,.138),.027,rim,.024)
            w.beam(sp(.107,a+.062,.133),sp(.24,th,.153),.01,silver)
        w.tube([sp(.046,a+.44,.129),sp(.046,a+.44,.138)],.01,silver,8)
        for k in range(6):w.tube([sp(.168,a+k*.209,.071),sp(.168,a+k*.209,.074)],.006,black,6)
    for y,front_axle in [(axles[1],'F'),(axles[0],'R')]:
        wh=w.obj('Wheel'+front_axle+('R' if t==1 else 'L'),car,carroot,(t*.855,y,.349))
        brake=Model()
        brake.cube((t*.088,-.155,0),(.031,.067,.153),brass)
        for k in sides:brake.cube((t*.088,-.139,k*.071),(.035,.058,.07),brass,rx(k*.35))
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
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/Falken-S92.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base/'assets/models/Falken.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
