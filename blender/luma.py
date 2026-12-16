"""Luma E – fünftüriger Elektro-Kleinwagen, Maße in Metern."""
import sys
from pathlib import Path
base = Path(__file__).resolve().parent
sys.path.insert(0,str(base))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
from car_mesh import *

col=bpy.context.scene.collection
def group(name,parent=None):
    obj=bpy.data.objects.new(name,None)
    col.objects.link(obj)
    obj.parent=parent
    return obj

root=group('Luma')
body=group('Coachwork',root)
paint=mat('Mint','16cfbc',.21,.55)
glass=mat('Smoked','101c2a',.14,.55)
dark=mat('Graphite','292d38',.32,.4)
black=mat('Blackout','090b10')
red=mat('Ruby','e41228',.22,.15,1)
white=mat('Daylight','ffffff',.24,.1,1)
silver=mat('Polished','c7d2da',.21,.8)
rubber=mat('Rubber','191b21')
steel=mat('Gunmetal','555c64',.4,.7)
rim=mat('Titanium','6d7886',.3,.65)
# Längsschnitte: Breite und Höhe der Schulter, Dachbreite und Dachhöhe.
sections=[
 (-2.04,.60,.82,.51,.89),(-1.99,.74,.91,.61,1.04),(-1.84,.846,.99,.65,1.16),
 (-1.52,.87,1.025,.645,1.47),(-1.32,.86,1.016,.624,1.53),
 (-.67,.85,.987,.635,1.564),(-.17,.85,.966,.636,1.535),
 (.14,.85,.95,.636,1.45),(.88,.863,.90,.70,.96),
 (1.36,.87,.82,.67,.835),(1.85,.795,.67,.6,.71),(2.0,.68,.59,.56,.63),(2.04,.54,.56,.5,.60)]
axles=[1.14,-1.45]
def sill(y):
    d=min(abs(y-c) for c in axles)
    return .319+sqrt(.367**2-d*d) if d<.367 else .165
def section(y):
    w,z,r,h=interp(sections,y)
    low=sill(y)
    return [(0,y,h+.033),(.75*r,y,h+.023),(.95*r,y,h+.01),(r,y,h),
            (w-.073,y,z+.035),(w-.035,y,z+.013),(w,y,z-.045),
            (w+.003,y,z-.097),(w-.014,y,low+.09),(w-.036,y,low)]
ys=sorted(set(seq(-2.04,2.04,110)+[c+.367*cos(a) for c in axles for a in seq(0,pi,32)]))
shell=Model()
canopy=Model()
for side in sides:
    rows=[[(side*x,y,z) for x,y,z in section(y)] for y in ys]
    for k in range(9):
        def material(y):
            if k==3 and -1.48<y<.83:return glass
            if k<3:
                if -1.88<y<-1.52 or .09<y<.92:return glass
                if -1.52<=y<=.09:return dark
            return paint
        start=0
        for j in range(1,len(rows)):
            m=material((ys[j-1]+ys[j])*.5)
            if j==len(rows)-1 or material((ys[j]+ys[j+1])*.5)!=m:
                shell.grid([row[k:k+2] for row in rows[start:j+1]],m,True,side<0)
                start=j
    for row,end in [(rows[0],-1),(rows[-1],1)]:
        shell.poly(row+[(0,row[0][1],.165)],paint,side*end<0)
    def edge(y,k,offset=.003):
        x,y,z=section(y)[k]
        return side*(x+offset),y,z
    # Fensterrahmen und Türfugen
    for k in [3,4]:
        canopy.tube([edge(y,k) for y in seq(-1.47,.825,45)],.016,dark)
    for y,top,width in [(-1.47,-1.32,.042),(-.33,-.36,.044),(.825,.075,.032)]:
        canopy.beam(edge(y,4),edge(top,3),width*2,dark,.035)
    for y in [-1.12,-.33,.795]:
        shell.tube([edge(y,k) for k in range(4,10)],.004,dark)
    for y in [-1.0,-.185]:
        x,_,z=edge(y,7)
        shell.orb((x,y,z+.014),(.02,.085,.014),dark)
    shell.beam((side*.814,-1.085,.172),(side*.814,.77,.172),.065,dark)
    for c in axles:
        arch=[edge(y,9) for y in ys if abs(y-c)<.3671]
        shell.tube(arch,.014,dark)
        shell.grid([[p,(side*.55,p[1],p[2])] for p in arch],black)
    canopy.beam(edge(.56,4),(side*.963,.53,1.055),.047,dark)
    canopy.orb((side*.966,.545,1.071),(.118,.076,.064),dark,24)
    canopy.orb((side*.966,.492,1.071),(.103,.024,.048),silver,24)
    # Umlaufende Leuchten mit schmalen Lichtleitern
    for pts,light in [([(.32,2.044,.537),(.53,2.025,.538),(.655,1.978,.57),(.778,1.832,.63)],white),
                      ([(.25,-2.047,.76),(.588,-2.033,.766),(.724,-1.989,.81),(.827,-1.845,.879)],red)]:
        curve=line([(side*x,y,z) for x,y,z in pts],5)
        shell.tube(curve,.053,glass,12)
        sign=1 if light==white else -1
        shell.tube([(x+side*.012,y+sign*.046,z+.017) for x,y,z in curve],.014,light)
    shell.tube([(side*.545,2.05,.416),(side*.558,2.05,.31),(side*.474,2.05,.28)],.022,dark)
shell.cube((0,0,.18),(1.27,3.98,.088),black)
shell.orb((0,2.037,.272),(.48,.045,.089),black,32)
shell.orb((0,-2.039,.264),(.612,.032,.069),dark,32)
shell.cube((0,-2.045,.49),(.51,.025,.134),black)
shell.cube((0,-1.56,1.495),(1.29,.21,.036),dark)
shell.cube((0,-1.668,1.494),(.48,.01,.018),red)
for y in [-2.052,2.052]:
    z=.76 if y<0 else .533
    shell.tube([(-.06,y,z+.032),(0,y,z-.023),(.06,y,z+.032)],.012,white)
label('L U M A',(0,-2.061,.49),.403,.075,white,col,parent=body,ital=0)
shell.obj('Karosserie',col,body)
canopy.obj('Canopy',col,body)

for c,end in zip(axles,'FR'):
    for side,suffix in zip(sides,'LR'):
        wheel=Model()
        def turn(profile,m):
            wheel.grid([[(side*x,r*cos(a),r*sin(a)) for a in seq(0,tau,64)] for x,r in profile],m,True,side<0)
        turn([(-.1,.207),(-.104,.282),(-.088,.314),(-.063,.319),(.063,.319),(.088,.314),(.104,.282),(.1,.207)],rubber)
        turn([(.096,.191),(.105,.206),(.102,.218),(.088,.218)],silver)
        turn([(-.098,.213),(-.098,.196),(.095,.196)],rim)
        wheel.tube([(0,0,0),(side*.047,0,0)],.157,steel,48)
        wheel.tube([(0,0,0),(side*.109,0,0)],.052,rim,32)
        for a in seq(0,tau,6)[:-1]:
            for delta,m in [(0,rim),(.165,silver)]:
                wheel.beam((side*.092,.034*cos(a),.034*sin(a)),
                           (side*.093,.2*cos(a+delta),.2*sin(a+delta)),.023,m,.024)
        wheel.obj('Wheel'+end+suffix,col,root,(side*.75,c,.319))

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Luma-E.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base.parent/'assets/models/Luma.glb'),export_yup=True,export_format='GLB')
