"""Generate the Costa Sol pit garage. Run from the repository root in Blender 4.3."""
from pathlib import Path
from math import sin, cos, pi, tau
from collections import defaultdict
import bpy
from mathutils import Vector, Matrix

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.name = 'APEX GARAGE | Costa Sol • Box 01'
scene.unit_settings.system = 'METRIC'
scene.view_settings.view_transform = 'AgX'
scene.world = bpy.data.worlds.new('Garage')
scene.world.color = (.08,.11,.17)
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
palette = {
    'Wall':'405064', 'Steel':'263342', 'Slate':'192432', 'Seam':'0a1018',
    'Iron':'586370', 'Alloy':'a9b5c3', 'Chalk':'e8e8df', 'Ochre':'ffba15',
    'BrakeRed':'c72d24', 'Tire':'15181e', 'Tread':'22262b', 'Rubber':'0b0e13',
    'Epoxy':'43515f', 'PaintWhite':'e3e3da', 'PaintGold':'ffbd16', 'Drain':'141b25',
    'Glass':'94c3e3', 'WhiteLight':'e2f4ff', 'GoldLight':'ffb928', 'Signal':'49dee1',
    'Screen':'192f46', 'Brand':'ffd21f', 'Ink':'c9d2db', 'Glaze':'394958'
}
materials = {}
for key, code in palette.items():
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    c = tuple((int(code[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    m.diffuse_color = c
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = c
    if key in ['WhiteLight','GoldLight','Signal','Glass']:
        shader.inputs['Emission Color'].default_value = c
        shader.inputs['Emission Strength'].default_value = 4 if 'Light' in key else 1.4
    if key in ['Steel','Iron','Alloy','Epoxy']:
        shader.inputs['Metallic'].default_value = .38
        shader.inputs['Roughness'].default_value = .27
    materials[key] = m

# Each assembly is batched by finish, preserving a small number of draw calls.
groups = defaultdict(lambda: ([],[],[]))
section = 'Structure'
def mesh(m, points, faces, smooth=False):
    v, f, flat = groups[(section,m)]
    base = len(v)
    v.extend(tuple(x) for x in points)
    for face in faces:
        f.append([base+i for i in face])
        flat.append(smooth)

def box(m,x,y,z,w,d,h,rotation=None):
    v=[]
    for a,b,c in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
                  (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
        p = Vector((a*w*.5,b*d*.5,c*h*.5))
        v.append(Vector((x,y,z))+(p if rotation is None else rotation@p))
    mesh(m,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def rz(a): return Matrix.Rotation(a,3,'Z')
def ry(a): return Matrix.Rotation(a,3,'Y')
def beam(m,p,q,w,d=None):
    v=Vector(q)-Vector(p)
    box(m,*((Vector(p)+Vector(q))*.5),w,d or w,v.length,v.to_track_quat('Z','Y'))
def tube(m,a,b,r,n=12):
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    ring=[(u*cos(tau*i/n)+v*sin(tau*i/n))*r for i in range(n)]
    mesh(m,[p+o for p in (a,b) for o in ring],
         [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],True)
    mesh(m,[a+o for o in ring],[range(n-1,-1,-1)])
    mesh(m,[b+o for o in ring],[range(n)])
def tire(x,y,z):
    n=28
    rings=[(.205,-.11),(.26,-.134),(.32,-.129),(.353,-.098),(.353,.098),(.32,.129),(.26,.134),(.205,.11),(.205,-.11)]
    for k in range(len(rings)-1):
        mesh('Tread' if k==3 else 'Tire',
             [(x+t,y+r*cos(tau*i/n),z+r*sin(tau*i/n)) for r,t in rings[k:k+2] for i in range(n)],
             [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],True)
    for t in [-.058,.058]:
        mesh('Rubber',[(x+t+d,y+.354*cos(tau*i/n),z+.354*sin(tau*i/n)) for d in [-.006,.006] for i in range(n)],
             [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],True)

fontfile=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
font=bpy.data.fonts.load(str(fontfile)) if fontfile.exists() else None
def lettering(text,m,x,y,z,w,h,italic=0,reverse=False):
    curve=bpy.data.curves.new('Sign','FONT')
    curve.body=text
    if font:curve.font=font
    curve.resolution_u=3
    curve.shear=italic
    obj=bpy.data.objects.new('Stencil',curve)
    scene.collection.objects.link(obj)
    ev=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me=ev.to_mesh()
    lo=[min(v.co[k] for v in me.vertices) for k in (0,1)]
    hi=[max(v.co[k] for v in me.vertices) for k in (0,1)]
    pts=[((v.co[0]-lo[0])/(hi[0]-lo[0])-.5,(v.co[1]-lo[1])/(hi[1]-lo[1])-.5) for v in me.vertices]
    mesh(m,[(x+(-1 if reverse else 1)*u*w,y,z+v*h) for u,v in pts],[p.vertices[:] for p in me.polygons])
    ev.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.curves.remove(curve)

box('Epoxy',0,0,-.061,21.2,17,.122)
box('Slate',0,0,4.76,21.3,17,.12)
for side in [-1,1]:
    box('Wall',0,8.52*side,2.38,21.2,.24,4.76)
    box('Steel',10.63*side,0,2.38,.26,17,4.76)
    for z,col,h in [(.21,'Steel',.42),(1.2,'Slate',1.53),(1.99,'Ochre',.065),(2.09,'Seam',.065),(4.36,'Seam',.38)]:
        box(col,0,8.39*side,z,21,.04,h)
        box(col,10.48*side,0,z,.06,16.9,h)
    for i in range(-10,11):
        box('Steel',i,side*8.367,3.18,.019,.012,2.08)
    for x in [-9.9,-6.8,-.25,5.9,9.9]:
        box('Steel',x,8.22*side,2.28,.34,.36,4.56)
        box('Iron',x,8.025*side,2.22,.39,.042,4.39)
        box('Slate',x,7.99*side,2.3,.32,.034,4.32)
        box('Ochre',x,7.94*side,.49,.42,.09,.98)
        for k in range(4):box('Seam',x,7.886*side,.14+.218*k,.432,.024,.082,ry(-.4))
        beam('Steel',(x,7.98*side,3.43),(x,6.37*side,4.54),.158,.23)
    for k in [-1,1]:
        tube('Iron',(-10.4,8.03*side,4.1+k*.11),(10.4,8.03*side,4.1+k*.11),.063)
        tube('Ochre',(-10.4,8.03*side,3.89),(10.4,8.03*side,3.89),.024)
    for y in [-7,-3.6,0,3.6,7]:
        box('Steel',side*10.15,y,2.22,.51,.22,4.45)
        box('Ochre',side*9.85,y,.6,.1,.24,1.2)
        box('WhiteLight',side*9.89,y,2.75,.026,.1,2.04)
    for j in range(12):
        y=-7.55+j*1.38
        box('Seam',side*10.28,y,2.93,.105,1.353,2.12)
        for k in range(3):
            box('Glass',side*10.205,y+.443*(k-1),2.95,.016,.397,1.9)
        for z in [2.28,3.39]:
            box('Iron',side*10.18,y,z,.086,1.37,.047)
    box('Steel',side*10.07,0,1.9,.55,16.5,.096)
    for x in [-7.1,-3.24,0,3.24,7.1]:
        box('Steel',x,side*4.12,4.46,.21,8.34,.34)
        box('Iron',x,side*4.12,4.277,.31,8.34,.033)
for i in range(-4,5):
    y=i*1.87
    box('Steel',0,y,4.55,20.8,.18,.27)
    box('Iron',0,y,4.39,20.8,.221,.038)
    for j in [-1,1]:
        tube('Steel',(j*6.8,-8,4.09),(j*6.8,8,4.09),.13) if i==0 else None
        box('Iron',j*6.8,y,4.07,.33,.06,.36)
        for k in [-1,1]:
            box('Steel',j*2.35,y+.3*k,4.1,3.55,.235,.127)
            box('WhiteLight',j*2.35,y+.3*k,4.022,3.45,.18,.045)
for x in [-3.6,3.6]:
    for y in [-4.3,4.3]:
        for t in [-1,1]:
            tube('Iron',(x,y+t*1.8,3.48),(x,y+t*1.8,4.68),.018)
        box('Seam',x,y,3.45,.255,4.3,.116)
        box('WhiteLight',x,y,3.376,.204,4.26,.04)
        box('WhiteLight',x,y,3.425,.263,4.24,.029)
section='Roller doors'
def door(x,y,w,sign,num):
    box('Seam',x,y,2,w+.21,.11,4)
    for i in range(22):
        z=.121+i*.163
        box('Iron',x,y-.08*sign,z,w,.071,.151)
        box('Steel',x,y-.12*sign,z+.061,w,.019,.016)
    box('Seam',x,y-.108*sign,3.824,w+.36,.43,.393)
    box('WhiteLight',x,y-.339*sign,3.78,w-.17,.04,.055)
    box('GoldLight',x,y-.18*sign,.056,w,.06,.076)
    for side in [-1,1]:
        box('Steel',x+side*w*.5,y-.228*sign,1.871,.176,.3,3.74)
        box('Alloy',x+side*w*.5,y-.409*sign,1.871,.066,.056,3.74)
    for i in [-1,0,1]:
        box('Seam',x+i*w*.297,y-.151*sign,2.03,w*.235,.07,.421)
        box('Glass',x+i*w*.297,y-.198*sign,2.03,w*.213,.03,.309)
    lettering(num,'Ink',x,y-.162*sign,2.923,1.4,1,.13,sign<0)
door(2.84,8.24,5.42,1,'01')
door(2.84,-8.24,5.42,-1,'02')
door(-3.55,-8.24,5.88,-1,'03')

section='Motorsport'
# Illuminated black sign with raised Apex mark and individually cut fascia.
box('Seam',-3.52,8.142,2.965,5.93,.16,1.53)
box('Slate',-3.52,8.04,2.97,5.86,.053,1.45)
for s in [-1,1]:
    box('GoldLight',-3.52,8.002,2.966+s*.695,5.78,.036,.023)
    for x in [-6.334,-.72]:
        for z in [2.35,3.595]:
            tube('Alloy',(x,7.986,z),(x,7.958,z),.023)
for pts in [[(0,30),(24,2),(36,2),(46,30),(34,30),(28,12),(13,30)],[(19,30),(28,20),(31,30)]]:
    mesh('Brand',[(-5.65+u*.026,7.954,3.41-v*.026) for u,v in pts],[range(len(pts))])
lettering('APEX','Chalk',-3.006,7.967,3.027,2.6,.68,.235)
for k in range(3):
    box('Brand',-1.59+k*.166,7.97,3.027,.1,.032,.723,ry(.33))
lettering('C O S T A   S O L','Ink',-3.14,7.97,2.516,1.97,.115)

# Store the alternative plaque behind the fascia until the game selects it.
section='Alpine sign'
lettering('P A S S O   N E R O','Ink',-3.14,8.094,2.516,2.25,.115)

section='Tokyo sign'
lettering('N E O   T O K Y O','Ink',-3.14,8.11,2.516,2.05,.115)

section='Silver sign'
lettering('S I L V E R   V A L L E Y','Ink',-3.14,8.126,2.516,2.52,.115)

section='Canyon sign'
lettering('R E D   C A N Y O N','Ink',-3.14,8.142,2.516,2.23,.115)

section='Wald sign'
lettering('S C H W A R Z W A L D R I N G','Ink',-3.14,8.158,2.516,2.84,.115)

section='Workshop'
def bench(x):
    box('Seam',x,7.564,.525,3.52,.828,.983)
    for i in range(4):
        u=x-1.314+i*.878
        box('Steel',u,7.124,.551,.856,.076,.865)
        for k in range(5):
            z=.215+k*.166
            box('BrakeRed' if i in (0,3) else 'Iron',u,7.064,z,.819,.045,.147)
            box('Seam',u,7.033,z+.049,.782,.025,.033)
            box('Alloy',u,7.013,z+.065,.71,.021,.018)
    box('Alloy',x,7.499,1.026,3.643,1.021,.073)
    box('Slate',x,7.511,1.081,3.67,1.043,.05)
    box('Glaze',x,7.979,1.645,3.53,.1,1.099)
    for i in range(19):
        u=x-1.519+i*.17
        h=.19+.042*(i%6)
        box('Seam',u,7.863,1.709,.076,.049,h)
        box('Alloy',u,7.833,1.709,.04,.046,h)
        box('Ochre' if i%2 else 'BrakeRed',u,7.786,1.709-h*.364,.078,.051,h*.47)
    box('Seam',x,7.736,2.159,3.61,.62,.094)
    box('WhiteLight',x,7.397,2.106,3.48,.06,.045)
    for i in range(4):
        u=x+.71+i*.202
        tube('BrakeRed' if i%2 else 'Chalk',(u,7.41,1.108),(u,7.41,1.382),.071)
        tube('Steel',(u,7.41,1.38),(u,7.41,1.428),.043)
    box('Steel',x-.771,7.525,1.348,.13,.134,.456)
    box('Seam',x-.771,7.362,1.537,.96,.092,.52)
    box('Screen',x-.771,7.309,1.537,.895,.022,.456)
    for j in range(7):
        box('Signal',x-1.142+j*.073,7.294,1.513,.032,.007,.063+.029*(j%4))
    box('GoldLight',x-.768,7.293,1.687,.84,.009,.023)
bench(-4.182)
bench(7.965)
for x in [-1.25,-8.26,7.59]:
    y=7.24 if x<0 else -7.43
    for i in [-1,1]:
        for j in [-1,1]:
            box('Iron',x+.705*i,y+.334*j,.993,.054,.072,1.988)
    for z in [.216,1.095,1.974]:
        box('Steel',x,y,z,1.502,.751,.094)
        box('Ochre',x,y+(-.384 if y>0 else .384),z,1.47,.034,.038)
    for i in range(4):
        for z in [.613,1.497]:
            tire(x-.446+i*.296,y,z)
# Mobile tool carts and wheel stops.
for x,y in [(4.44,6.14),(-5.95,4.56),(-6.3,-4.88),(7.23,-3.31)]:
    box('Seam',x,y,.588,1.139,.705,.942)
    for j in [-1,1]:
        for k in [-1,1]:
            tube('Tire',(x+.455*j,y+.23*k,.097),(x+.455*j,y+.31*k,.097),.096)
        box('BrakeRed',x+.555*j,y,.611,.052,.72,.881)
        for i in range(6):
            z=.264+i*.135
            box('BrakeRed',x,y+.364*j,z,1.083,.055,.119)
            box('Alloy',x,y+.404*j,z+.039,.961,.033,.02)
    box('Steel',x,y,1.088,1.224,.809,.076)
    box('Alloy',x,y,1.139,1.16,.736,.031)
    tube('Alloy',(x+.646,y-.329,1.062),(x+.646,y+.329,1.062),.033)
    box('Seam',x-.26,y,1.221,.393,.294,.127)
for s in [-1,1]:
    for x in [-.25,5.94,-6.72]:
        for j in range(3):
            tube('Ochre' if j!=1 else 'Seam',(x,s*7.339,.031+j*.291),(x,s*7.339,.322+j*.291),.088)
        tube('Steel',(x,s*7.339,.018),(x,s*7.339,.117),.141)

section='Floor markings'
for t in [-1,1]:
    box('PaintWhite',t*3.46,0,.003,.051,11.27,.005)
    for q in [-1,1]:
        box('PaintWhite',t*2.879,q*2.978,.003,1.186,.071,.005)
        box('PaintGold',t*3.637,q*3.28,.003,.11,5.6,.005)
        box('PaintGold',t*2.738,q*3.139,.003,1.894,.084,.005)
        box('Drain',t*5.012,q*3.44,.004,.288,5.77,.005)
        for i in range(43):
            box('Steel',t*5.012,q*(.62+.131*i),.01,.26,.061,.007)
        for i in range(9):
            box('PaintGold',t*(1.008+.237*i),q*3.427,.004,.105,.389,.006,rz(.51*t*q))

collections={}
for (group,name),(vertices,faces,smooth) in groups.items():
    if group not in collections:
        collections[group]=bpy.data.collections.new(group)
        scene.collection.children.link(collections[group])
    me=bpy.data.meshes.new(group+' '+name)
    me.from_pydata(vertices,[],faces)
    me.materials.append(materials[name])
    me.polygons.foreach_set('use_smooth',smooth)
    me.update()
    o=bpy.data.objects.new(me.name,me)
    collections[group].objects.link(o)
for x in [-3,3]:
    for y in [-4,0,4]:
        light=bpy.data.lights.new('Softbox','AREA')
        light.energy=230
        light.shape='RECTANGLE'
        light.size=3
        light.size_y=1.3
        ob=bpy.data.objects.new('Softbox',light)
        scene.collection.objects.link(ob)
        ob.location=(x,y,3.92)
cam=bpy.data.cameras.new('Garage')
cam.lens=33
ob=bpy.data.objects.new('Garage',cam)
scene.collection.objects.link(ob)
ob.location=(1.65,-6.39,1.56)
ob.rotation_euler=(Vector((0,0,.74))-ob.location).to_track_quat('-Z','Y').to_euler()
scene.camera=ob
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/Garage.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'assets/models/Garage.glb'),export_format='GLB',export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_skins=False,export_morph=False)
