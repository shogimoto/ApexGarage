"""Model library for the grid, signal, centre mirror and environment LODs."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from parts_mesh import *

scene=reset('Race control')
metal=mat('AlloyRim','738496',.73);coal=mat('Housing','121a27',.55)
ink=mat('Seal','080c12');lens=mat('SignalRed','ff2b11',.15,.22,1)
glass=mat('RearGlass','8ba8be',.87,.1);sky=mat('Sky','5b94c1');leaf=mat('Leaf','538144')
paper=mat('Digits','eff8ff',.05,.26,.4)
models=[]
def add(obj):
    models.append(obj)
    return obj

# Five independent pairs of LED clusters. Coordinates match all three bridges.
col=collection('01 | Start lights')
panel=Mesh();hoops=Mesh();hood=Mesh()
for i in range(5):
    x=(i-2)*.807
    panel.box((x,.056,0),(.788,.162,.982))
    lamps=Mesh()
    for z in [-.2085,.2085]:
        panel.tube((x,0,z),(x,-.06,z),.199,32)
        hoops.torus((x,-.067,z),(0,1,0),.179,.012,32,6)
        lamps.tube((x,-.064,z),(x,-.081,z),.163,32)
        hood.grid([[(x+.191*cos(a),d,z+.191*sin(a))for a in seq(.11,pi-.11,22)]
                   for d in (-.06,-.164)],False)
        for k in range(4):
            n=[1,6,12,18][k]
            for a in seq(0,tau,n)[:-1]:
                y=x+.044*k*cos(a);h=z+.044*k*sin(a)
                lamps.tube((y,-.081,h),(y,-.09,h),.014,6)
    for k in sides:
        for j in sides:
            hoops.tube((x+j*.338,-.019,k*.427),(x+j*.338,-.039,k*.427),.014,6)
    add(lamps.obj('Signal'+str(i),col,lens))
for m,name,material in [(panel,'SignalBody',coal),(hoops,'SignalRings',metal),(hood,'SignalVisors',ink)]:
    add(m.obj(name,col,material))

# 44 cm wide tapered interior mirror with return edge, seal and recessed glass.
col=collection('02 | Interior mirror')
def contour(extra,y):
    ring=[]
    for i,(u,v) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for a in seq(i*pi/2,(i+1)*pi/2,9):
            r=.011+extra
            ring.append((u*(.209+.0045*v)+r*cos(a),y,v*.039+r*sin(a)))
    return ring
def mirror_piece(name,mesh,material):
    return add(mesh.obj(name,col,material,location=(0,-1.7,-.04)))
reflector=Mesh();reflector.face(contour(0,0))
mirror_piece('CentreGlass',reflector,glass)
rim=Mesh();rim.grid([contour(r,y)for r,y in [(-.0001,0),(.001,-.002),(.0032,-.0024),(.0055,0),(.0065,.007),(.005,.021)]],True)
rim.face(contour(.005,.021)[::-1])
mirror_piece('CentreRim',rim,coal)
bead=Mesh();bead.grid([contour(.0027,-.0026),contour(.0036,-.0026)],True)
mirror_piece('CentreEdge',bead,metal)

# Runtime templates use local coordinates. Their positions in this file are
# for easy editing only. Wind, visibility and the camera transform are dynamic.
col=collection('03 | Instancing and distant geometry')
tire=Mesh()
tire.tube((-.1505,0,0),(.1505,0,0),.35,16)
add(tire.obj('FarWheel',col,ink,location=(2.88,-1.5,0)))
patch=Mesh()
patch.face([(-1.75,3.0625,0),(-1.75,-3.0625,0),(1.75,-3.0625,0),(1.75,3.0625,0)],uv=[(0,1),(0,0),(1,0),(1,1)])
add(patch.obj('Contact',col,ink,location=(0,0,-1.06)))
# glTF flips V. Runtime CanvasTextures expect the tips at V=1 after export.
for count,name,x in [(2,'GrassCluster',-3.4),(3,'FirCrown',-2.45)]:
    cards=Mesh()
    for j in range(count):
        a=j*pi/count
        r=.246 if count==3 else .5
        cards.face([(u*r*cos(a),-u*r*sin(a),h)for u,h in [(-1,0),(1,0),(1,1),(-1,1)]],
                   uv=[(0,1),(1,1),(1,0),(0,0)])
    add(cards.obj(name,col,leaf,location=(x,0,-.55)))
sphere=Mesh()
sphere.grid([[(cos(a)*cos(b),sin(a)*cos(b),sin(b))for a in seq(0,tau,40)[:-1]]
              for b in seq(-pi/2,pi/2,24)],True)
add(sphere.obj('SkyDome',col,sky,location=(3.53,.61,.12)))

# The opponents share the same base car, as in the race. Keep the paint
# overrides local to the seven cars and reuse the Velora meshes.
import re
source=(base/'src/race.js').read_text()
names=re.findall(r"\['([^']+)','#([\da-fA-F]+)'",source)
assert len(names)==8
col=collection('04 | Starting grid')
template,root=append_car('Velora-GT-S.blend','Velora')
bpy.context.scene.collection.children.unlink(template)
for i,(driver,color) in enumerate(names):
    if driver=='Du':continue
    short=driver.split(' ')[-1].upper()
    c=collection('%02d | %s'%(i+1,driver),col)
    origin=mount('Grid_'+str(i),c,(-3.12 if i%2 else 3.12,-7.55-10*i,-5.092))
    paint=mat('Squadra '+short,color,.42,.19)
    copy={}
    for o in template.objects:
        obj=o.copy();c.objects.link(obj)
        copy[o]=obj
        for slot in obj.material_slots:
            if slot.material.name=='Vermilion':
                slot.link='OBJECT';slot.material=paint
    for o,q in copy.items():q.parent=copy.get(o.parent,origin)
    # The seven physical number plates are exported without the duplicated car.
    # Velora's high-detail and distance assemblies are shared by all drivers.
    board=Mesh();board.box((0,-2.29,.433),(.507,.011,.145))
    stripe=Mesh();stripe.box((-.225,-2.297,.433),(.042,.006,.136))
    add(board.obj('Board'+str(i),c,ink,origin))
    add(stripe.obj('Band'+str(i),c,paint,origin))
    add(text_mesh('Name'+str(i),short,c,paper,(.022,-2.303,.43),min(.395,.059*len(short)),.075,origin))
# The signal is at the file origin, 5.092 m over the start straight.
view((4,-9,2),(.1,0,0),7.8)
save('Rennbetrieb')
export('Trackside',models)
