"""Circular delivery studio. Camera faces +Y, vehicle turns about the origin."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from parts_mesh import *

scene=reset('Delivery studio')
swatches={'Basalt':'1c2938','StudioDeck':'38485a','Gunmetal':'3b4b60','Battens':'263749',
    'Satin':'54677c','Shadow':'101722','Frost':'788fa8','PearlLight':'edf8ff',
    'IceLight':'a6e2ff','GoldLight':'ffd323','Brand':'ffce14','Aluminium':'aec0ce'}
for m,rgb in swatches.items():
    glow='Light' in m or m=='Brand'
    mat(m,rgb,0 if glow else .51,.31,3 if glow else 0)
meshes=[]
def begin(label):
    global col,batches
    col=collection(label);batches={}
def material(k):
    if k not in batches:batches[k]=Mesh()
    return batches[k]
def end():
    for k,m in batches.items():meshes.append(m.obj(col.name.split(' ')[0]+'_'+k,col,bpy.data.materials[k]))
def circ(r,angle,z):return (r*sin(angle),r*cos(angle),z)
def band(k,a,b,start=0,stop=tau,n=128):
    material(k).grid([[circ(r,t,z) for t in seq(start,stop,n)]for r,z in [a,b]])
def wall(k,r,t,z,w,h,d):
    material(k).box(circ(r,t,z),(w,d,h),rotate(-t))
begin('01 | Turntable')
band('StudioDeck',(0,0),(3.029,0))
band('Satin',(3.029,0),(3.045,-.025))
band('Shadow',(3.045,-.025),(3.071,-.042))
band('Aluminium',(3.071,-.042),(3.132,-.04))
band('Basalt',(3.132,-.04),(8,-.04))
for r in [2.786,2.833,2.996]:
    band('Gunmetal',(r,.0015),(r+.009,.0015))
for i in range(120):
    a=tau*i/120
    wall('Frost',2.815,a,.002,.009,.001,.04 if i%5==0 else .015)
    if i%5==0:wall('Shadow',3.964,a,-.038,.014,.002,1.655)
for i in range(8):
    a=i*pi/4
    band('PearlLight',(2.92,.002),(2.936,.002),a+.016,a+.515,24)
    band('GoldLight',(2.907,.002),(2.944,.002),a+.535,a+.76,12)
    band('IceLight',(3.054,-.02),(3.069,-.021),a+.04,a+.69,21)
end()
begin('02 | Cyclorama')
# Continuous glazed bays, brushed battens and recessed light reveals.
for i in range(-24,25):
    a=tau*i/64
    wall('Battens',5.95,a,2.44,.602,5.1,.12)
    wall('Gunmetal',5.862,a,1.81,.561,3.54,.065)
    wall('Shadow',5.815,a,.22,.553,.407,.071)
    for k in range(7):
        x=a+(k-3)*.013
        wall('Battens',5.794,x,2.06,.051,3.15,.048)
    if i%4==0:
        wall('Shadow',5.704,a,2.1,.264,4.2,.23)
        wall('Satin',5.564,a,2.14,.139,4.16,.048)
        wall('Gunmetal',5.515,a,2.14,.097,3.97,.057)
    if i%4==2 and abs(i)>6:
        wall('Frost',5.654,a,1.876,.188,2.98,.081)
        wall('PearlLight',5.566,a,1.85,.108,2.89,.12)
        wall('IceLight',5.541,a+.038,1.85,.031,2.89,.041)
    if abs(i)>5 and abs(i)%4==0:
        for j in range(4):wall('GoldLight',5.467,a,.91+.079*j,.095,.023,.04)
for k,z,r,h in [('Shadow',.34,5.48,.21),('IceLight',.39,5.46,.049),('Shadow',3.527,5.42,.4),
    ('Satin',3.56,5.398,.044),('PearlLight',3.314,5.39,.071)]:
    band(k,(r,z),(r,z+h),-2.37,2.37)
end()
begin('03 | Illuminated crest')
# Signature, inlaid on a floating set of dark wall panels.
for i in range(-4,5):
    for k,r,h,d in [('Shadow',5.307,2.7,.14),('Battens',5.211,2.54,.086)]:
        wall(k,r,i*.107,1.91,.54,h,d)
for sign in sides:
    for j in range(3):
        a,b=1.36+j*.318,1.555+j*.318
        material('Satin').beam((sign*a,4.925,2.09),(sign*b,4.925,2.429),.081,.018)
    for j in range(2):
        p=[(sign*.645,5.033,2.232-j*.079),(sign*2.35,4.511,2.232-j*.079),
           (sign*2.98,4.117,2.75-j*.079),(sign*3.93,3.368,2.75-j*.079)]
        for u,v in zip(p,p[1:]):material('GoldLight' if j==0 else 'Frost').beam(u,v,.015 if j==0 else .009)
for points in [[(0,0),(.626,1),(.932,1),(1.2,0),(.881,0),(.731,.633),(.335,0)],[(.441,0),(.709,.44),(.828,0)]]:
    material('Brand').face([((x-.6)*.703,5.042,1.93+z*.653)for x,z in points])
end()
begin('04 | Suspended diffuser')
band('Shadow',(0,4.18),(6,4.18))
for j in range(3):
    r=2.522+.776*j
    band('Gunmetal',(r,3.479),(r,3.922))
    band('Frost',(r,3.479),(r+.32,3.479))
    for k in range(12):
        a=tau*k/12
        band('PearlLight' if j!=1 else 'IceLight',(r+.022,3.474),(r+.293,3.474),a+.011,a+.504,21)
        material('Shadow').tube(circ(r+.1,a,3.52),circ(r+.1,a,4.22),.023)
end()
# Modelling lights and camera are for Blender. The web version shades the
# authored material groups and reflects the selected model under the deck.
col=collection('05 | Studio rig')
for j,(loc,w,h) in enumerate([((-2,-2,3.24),3.7,1),((2.3,.52,3.19),2.6,.68),((0,3.31,2.71),1.81,.37)]):
    light=bpy.data.lights.new('Softbox','AREA');light.energy=350;light.shape='RECTANGLE'
    light.size=w;light.size_y=h
    o=bpy.data.objects.new('Panel',light);col.objects.link(o);o.location=loc;o.rotation_euler=aim(loc,(0,0,.7)).to_euler()
cam=bpy.data.cameras.new('Showroom');cam.lens=37
o=bpy.data.objects.new('Showroom',cam);col.objects.link(o)
o.location=(0,-7.943,1.65);o.rotation_euler=aim(o.location,(0,0,.697)).to_euler()
scene.camera=o
view((0,-7.9,1.65),(0,0,.8),7.8)
save('Showroom')
export('Showroom',meshes)
