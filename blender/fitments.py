"""Generate installed parts, separate from the workshop's photographic atlas."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from parts_mesh import *

# Extract the original linked model without a copy of the coastal environment.
if '--kits-only' not in sys.argv:
    reset('Velora GT-S')
    collection_v,velora=append_car('CostaSol.blend','Velora')
    # Independently switch the road spoiler without hiding exhausts or mirrors.
    aero=next(o for o in collection_v.objects if o.name=='Aero')
    blade=aero.copy();blade.data=aero.data.copy();blade.name='DeckSpoiler'
    collection_v.objects.link(blade)
    for obj in (aero,blade):
        bm=bmesh.new();bm.from_mesh(obj.data)
        removed=[v for v in bm.verts if (v.co.y < -1.72 and v.co.z>.84) != (obj==blade)]
        bmesh.ops.delete(bm,geom=removed,context='VERTS')
        assert bm.faces
        bm.to_mesh(obj.data);bm.free()
    view((-5,7,3),(0,0,.68),6.9)
    save('Velora-GT-S')
    export('Velora',collection_v.objects)

reset('Installed equipment')
for name,col,metallic in [('Carbon','171e2b',.43),('Graphite','303747',.56),('Gunmetal','6c7789',.77),
                           ('Champagne','e7a14b',.78),('Polished','c7d7e3',.89),('Blackout','0a0c11',.12),
                           ('Ceramic','e33b18',.43),('Oxide','5963df',.78),('Rubber','181b20',.08),
                           ('GoldStripe','fdc04a',.05),('AquaStripe','40d6e1',.08),('WhiteStripe','dfe9f8',.08)]:
    mat(name,col,metallic,.28 if metallic>.2 else .65)
assets=[]
def part(m,key,finish,bevel=0,hub=False):
    name=(car if not hub else 'hub')+'_'+key+'_'+finish
    o=m.obj(name,col,bpy.data.materials[finish],root,bevel=bevel)
    o['slot']=key
    o['vehicle']='hub' if hub else car
    assets.append(o)
    return o

# The six coupé bodies have distinct rear overhangs, attachment points and valances.
for i,(car,front,back,z,span) in enumerate([('velora',2.30,2.25,.875,1.016),
        ('orsini',2.39,2.346,1.023,1.039),('kairo',2.38,2.31,.992,1.014),
        ('falken',2.29,2.27,.974,1.035),('akari',2.22,2.155,.923,1.004),
        ('veloce',2.49,2.023,.922,1.019),('venom',2.49,2.445,1.001,1.019)]):
    col=collection('0%d | %s'%(i+1,car.title()))
    root=mount('Kit_'+car,col,((i-3)*3.04,0,0));assets.append(root)
    m=Mesh();bars=Mesh();trim=Mesh()
    # Full depth shaped carbon lip with raised end fences and tension struts.
    a=seq(-1,1,44)
    def nose(t):return front+.166-.26*t**6-.045*t*t
    m.grid([[(span*t,nose(t)+dy,h+.017*t**6) for dy,h in
        [(-.39,.082),(-.39,.119),(-.074,.133),(-.006,.116),(0,.097),(-.01,.082)]]
        for t in a],True)
    trim.grid([[(t*span,nose(t)+.001,h+.017*t**6)for h in (.091,.097)]for t in a])
    for s in sides:
        m.grid([[(s*x*span,nose(1)+dy,h) for dy,h in [(-.326,.115),(-.34,.235),(-.26,.224),(-.073,.155),(.005,.102)]]
                for x in [.983,1.002]],True,False)
        bars.tube((s*.48,nose(.48)-.05,.121),(s*.393,front-.027,.314),.009,10)
    part(m,'splitter','Carbon')
    part(trim,'splitter','Champagne');part(bars,'splitter','Gunmetal')
    # Venturi floor with tapered fins, exhaust cutouts and centre kick-up.
    m=Mesh();strip=Mesh()
    for x,w in [(0,.948),(-.682,.393),(.682,.393)]:
        m.grid([[(t,-back+dy,h)for dy,h in [(.505,.09),(.51,.129),(.15,.128),(-.102,.168),(-.127,.161),(-.123,.133)]]
            for t in (x-w/2,x+w/2)],True,False)
    for x in [-.839,-.51,-.381,-.195,0,.195,.381,.51,.839]:
        if car=='falken':
            if .26<abs(x)<.51:continue
        elif abs(x)>.46 and car!='velora':continue
        m.grid([[(x+dx,-back+y,h) for y,h in [(.35,.113),(-.103,.153),(-.164,.082),(-.12,.065),(.31,.065)]]
                for dx in [-.012,.012]],True,False)
        strip.beam((x,-back-.103,.15),(x,-back-.161,.082),.008)
    part(m,'floor','Graphite');part(strip,'floor','Gunmetal')
    # Hollow airfoil, two machined hangers, side plates and anodised fasteners.
    m=Mesh();bracket=Mesh();edge=Mesh()
    if car=='veloce':
        # The replacement blade moves on the factory actuators. Its local
        # origin is the hinge, also used to attach the two meshes in game.
        def profile(t,y,h):return (1.014*t,y+.052*t**4,h+.015*t*t)
        m.grid([[profile(t,y,h)for y,h in [(-.185,.071),(-.187,.046),(-.06,.006),(.095,-.006),
           (.139,.008),(.127,.038),(.034,.045),(-.073,.053)]]for t in a],True)
        edge.grid([[profile(t,-.188,h) for h in (.05,.068)]for t in a])
        for side in sides:
            for x in [.986,1.002]:
                m.face([profile(side*x,y,h)for y,h in [(-.209,.123),(-.208,-.021),(.106,-.025),(.156,.051)]])
        for piece in [part(m,'wing','Carbon'),part(edge,'wing','Champagne')]:
            piece.location=(0,-1.88,z)
    else:
        def wing(t,y,h):return (t*1.033,-back+.174+.095*t*t+y,1.343+.043*t**4+h)
        m.grid([[wing(t,y,h) for y,h in [(-.17,.071),(-.171,.051),(-.101,.007),
                (.021,-.021),(.15,-.012),(.177,.004),(.171,.016),(.06,.018),(-.07,.041)]] for t in a],True)
        edge.grid([[wing(t,-.173,h)for h in (.056,.068)]for t in a])
        for s in sides:
            plate=[(-.236,.134),(-.231,-.053),(-.146,-.119),(.122,-.077),(.207,.006),(.172,.084)]
            rows=[[wing(s*u,y,h) for y,h in plate] for u in [.991,1.007]]
            m.grid(rows,True,False)
            for row in rows:m.face(row)
            for y in [-.114,.094]:
                edge.tube(wing(s*1.006,y,.018),wing(s*1.012,y,.018),.012,10)
            x=s*.511
            bracket.box((x,-back+.259,z+.012),(.132,.285,.031))
            for y0,y1 in [(.14,.258),(.349,.106)]:
                bracket.beam((x,-back+y0,z+.014),(x,-back+y1,1.343),.046,.058)
            bracket.box((x,-back+.176,1.32),(.086,.251,.029))
            for d in [.158,.322]:edge.tube((x,-back+d,z+.026),(x,-back+d,z+.035),.016,6)
        part(m,'wing','Carbon');part(edge,'wing','Champagne');part(bracket,'wing','Graphite')
    # Heat-coloured titanium sleeves fit the original outlets of each model.
    tips={'velora':[(s*x,y,.326,.095)for s in sides for x,y in [(.606,2.299),(.792,2.261)]],
          'orsini':[(s*.73,2.41,.257,.107)for s in sides],
          'falken':[(s*x,2.325,.251,.069)for s in sides for x in (.287,.43)],
          'venom':[(s*x,2.496,.237,.086)for s in sides for x in (.653,.829)],
          'veloce':[(s*.139,2.126,.501,.11)for s in sides],
          'akari':[(s*.678,2.228,.233,.09)for s in sides],
          'kairo':[(-.788+.171*j,2.418,.245,.086)for j in range(2)]}
    lip=Mesh();metal=Mesh();inside=Mesh()
    for x,d,h,r in tips[car]:
        def loop(offset,scale):return [(x+r*scale*cos(t)*(1.23 if car=='veloce' else 1),-d-offset,h+r*scale*sin(t)*(.85 if car=='veloce' else 1))for t in seq(0,tau,28)[:-1]]
        metal.grid([loop(-.089,1),loop(.028,1)],True)
        lip.grid([loop(.025,1.006),loop(.065,1),loop(.068,.9),loop(.061,.86)],True)
        inside.grid([loop(.062,.86),loop(.003,.83)],True)
        inside.face(loop(.004,.84))
    part(lip,'exhaust','Oxide');part(metal,'exhaust','Polished');part(inside,'exhaust','Blackout')

# Compact splitter, abbreviated floor and braced blade for the Seven.
# Its exhaust exits on the right, ahead of the rear wheel.
car='briston'
col=collection('07 | Briston')
root=mount('Kit_briston',col,(9.12,0,0));assets.append(root)
lip=Mesh();braces=Mesh()
lip.grid([[(t*.582,1.694+d-.129*t**4,h+.045*t**8)for d,h in
           [(-.247,.097),(-.238,.133),(-.012,.118),(.066,.103),(.063,.089)]]
          for t in seq(-1,1,44)],True)
for s in sides:
    braces.beam((s*.44,1.656,.119),(s*.316,1.596,.232),.017)
part(lip,'splitter','Carbon')
part(braces,'splitter','Polished')
tray=Mesh()
tray.grid([[(x,y,h)for y,h in [(-1.184,.084),(-1.184,.132),(-1.578,.132),
          (-1.716,.156),(-1.727,.124)]] for x in [-.542,.542]],True,False)
for x in seq(-.516,.516,7):
    tray.grid([[(x+t,y,h)for y,h in [(-1.406,.105),(-1.711,.146),(-1.754,.098),(-1.684,.069),(-1.4,.069)]]
               for t in [-.01,.01]],True,False)
part(tray,'floor','Graphite')
blade=Mesh();stays=Mesh();line=Mesh()
blade.grid([[(x,y+.055*x*x,z+.045*x**4)for y,z in [(-1.727,1.066),(-1.721,1.034),(-1.591,.992),
             (-1.447,.977),(-1.445,1.004),(-1.58,1.026)]]for x in seq(-.809,.809,36)],True)
for s in sides:
    x=s*.252
    stays.box((x,-1.487,.749),(.104,.208,.026))
    for k in sides:stays.beam((x,-1.471+k*.08,.749),(x,-1.582+k*.046,1.014),.026,.038)
    blade.box((s*.802,-1.547,1.051),(.019,.348,.142))
    line.box((s*.815,-1.547,1.093),(.004,.34,.014))
part(blade,'wing','Carbon')
part(stays,'wing','Graphite')
part(line,'wing','Champagne')
tip=Mesh();core=Mesh()
def pipe(t,r):
    return [(.784+.564*t+.826*r*cos(a),-.656-.826*t+.564*r*cos(a),.205+r*sin(a))for a in seq(0,tau,28)[:-1]]
tip.grid([pipe(-.058,.061),pipe(.046,.063),pipe(.047,.054),pipe(.038,.054)],True)
core.grid([pipe(.041,.054),pipe(.003,.052)],True)
core.face(pipe(.003,.052))
part(tip,'exhaust','Oxide')
part(core,'exhaust','Blackout')

# Wheel hardware is built around a hub at the origin. Share all four copies.
col=collection('08 | Wheel and brake assemblies')
root=mount('Kit_hub',col,(.0,-3.24,.44));assets.append(root)
def ring(r,d,n=48):return [(d,r*cos(a),r*sin(a))for a in seq(0,tau,n)[:-1]]
def spoke(r,t,d):return Vector((d,r*cos(t),r*sin(t)))
rim=Mesh();steel=Mesh();dark=Mesh()
rim.grid([ring(r,d)for r,d in [(.257,-.118),(.26,.139),(.255,.163),(.241,.166),(.228,.143),(.227,-.118)]],True)
rim.tube((.105,0,0),(.171,0,0),.067,28)
dark.tube((.169,0,0),(.18,0,0),.031,20)
steel.torus((.18,0,0),(1,0,0),.03,.003,24,5)
for j in range(7):
    a=tau*j/7
    rim.beam(spoke(.042,a,.131),spoke(.119,a-.046,.144),.032,.029)
    for side in sides:
        rim.beam(spoke(.093,a-.035,.14),spoke(.241,a+side*.159,.151),.021,.019)
for j in range(5):steel.tube(spoke(.048,j*tau/5,.17),spoke(.048,j*tau/5,.182),.0086,6)
part(rim,'rims','Champagne',hub=True);part(steel,'rims','Polished',hub=True);part(dark,'rims','Blackout',hub=True)
rotor=Mesh();drills=Mesh();caliper=Mesh()
rotor.grid([ring(r,d)for r,d in [(.085,.071),(.213,.071),(.214,.101),(.206,.103),(.101,.103),(.085,.086)]],True)
for j in range(24):
    for k in range(3):
        t=tau*j/24+.045*k
        drills.face([spoke(.14+.026*k,t,.104)+Vector((0,.0056*cos(a),.0056*sin(a)))for a in seq(0,tau,7)[:-1]])
for j in range(10):rotor.tube(spoke(.11,tau*j/10,.101),spoke(.11,tau*j/10,.109),.009,8)
part(rotor,'ceramic','Gunmetal',hub=True);part(drills,'ceramic','Blackout',hub=True)
caliper.box((.088,-.165,0),(.078,.073,.189))
for k in sides:caliper.box((.095,-.146,k*.075),(.065,.067,.077),Matrix.Rotation(k*.41,3,'X'))
part(caliper,'ceramic','Ceramic',.009,True)
# Interchangeable tyres, moulded circumferential grooves and identification bands.
for j,(key,name) in enumerate([('sport','WhiteStripe'),('rain','AquaStripe'),('slick','GoldStripe')]):
    col=collection('0%d | %s'%(j+9,key.title()))
    root=mount('Kit_'+key,col,((j-1)*1.03,-4.28,.393));assets.append(root)
    casing=Mesh();paint=Mesh()
    path=[(.24,-.14),(.316,-.142),(.341,-.124),(.351,-.105)]
    for groove in [[-.067,0,.067],[-.081,-.031,.031,.081],[]][j]:
        path.extend([(.352,groove-.007),(.344,groove-.005),(.344,groove+.005),(.352,groove+.007)])
    path.extend([(.351,.106),(.343,.122),(.323,.137),(.308,.144),(.263,.145),(.239,.139)])
    casing.grid([ring(r,d)for r,d in path],True)
    for start in range(3):
        paint.grid([[(.146,r*cos(t),r*sin(t))for r in [.296,.302]]for t in seq(start*tau/3,start*tau/3+1.57,19)])
    if key=='rain':
        for q in range(38):
            for k in sides:
                a=q*tau/38
                casing.grid([[spoke(.352,theta+off,dx*k)for off in [-.009,.009]]for theta,dx in [(a,.005),(a+.05,.066),(a+.062,.102)]],False,False)
    part(casing,key,'Rubber',hub=True);part(paint,key,name,hub=True)
view((8,-12,8),(0,-.8,.61),23)
save('Anbauteile')
export('Fitments',assets)
