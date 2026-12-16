"""APEX GARAGE · Luma E. Maße in Metern, +Y in Fahrtrichtung."""
import sys
from pathlib import Path
import bpy

base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
bpy.ops.wm.read_factory_settings(use_empty=True)
from car_mesh import *

sc=bpy.context.scene
sc.name='APEX GARAGE | Luma E'
sc.unit_settings.system='METRIC'
sc.view_settings.view_transform='Standard'
sc.world=bpy.data.worlds.new('Studio')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.51,.66,.85,1)
col=bpy.data.collections.new('01   LUMA  /  E')
sc.collection.children.link(col)
def group(name,parent=None,pos=(0,0,0)):
    obj=bpy.data.objects.new(name,None)
    col.objects.link(obj)
    obj.parent=parent
    obj.location=pos
    obj.empty_display_size=.14
    return obj

root=group('Luma')
body=group('Coachwork',root)
paint=mat('Mint','16cfbc',.21,.47)
mats[paint].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.65
glass=mat('Smoked','101c2a',.115,.55)
dark=mat('Graphite','292d38',.32,.4)
carbon=mat('Carbon','141821',.27,.42)
black=mat('Blackout','090b10')
red=mat('Ruby','e41228',.22,.15,1)
stop=mat('Brake','ff351d',.2,0,1.3)
white=mat('Daylight','f6fdff',.24,.1,1.5)
silver=mat('Polished','c7d2da',.21,.8)
lens=mat('Crystal','b7dffc',.15,.42,.3)
amber=mat('Amber','ff950b',.21,0,.8)
rubber=mat('Rubber','191b21')
steel=mat('Gunmetal','555c64',.4,.7)
rim=mat('Titanium','6d7886',.3,.65)
gold=mat('RacingGold','ffba16',.29,.53)

shell,cabin,trim,aero,optics,spoiler=[Model() for _ in range(6)]
axles=(1.14,-1.45)
hub=.319
radius=.369
sill=.157
rear,nose=-2.04,2.04

def ease(a,b,x):
    t=clamp((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

# Längsstationen mit Halbbreite, Schulterhöhe und Höhe der Haubenmitte.
stations=[
 (rear,.792,1.005,1.02),(-1.949,.844,1.034,1.055),(-1.79,.865,1.046,1.068),
 (-1.45,.862,1.031,1.044),(-1.1,.851,.993,1.011),(-.54,.839,.963,.986),
 (.1,.83,.942,.968),(.67,.84,.926,.953),(1.05,.858,.914,.912),
 (1.29,.858,.895,.871),(1.61,.835,.855,.815),(1.87,.809,.793,.755),
 (1.996,.78,.745,.717),(nose,.758,.708,.688)]
@lru_cache(None)
def station(y):
    return interp(stations,y)

# Stoßfänger und Anbauteile benutzen dieselbe gewölbte Außenfläche.
front_profile=[(.13,.01),(.225,.004),(.37,.029),(.47,.007),(.515,0),
               (.63,.018),(.684,.033),(.71,.059),(.79,.095)]
rear_profile=[(.14,.02),(.31,.005),(.43,0),(.52,.021),(.552,.04),
              (.67,.046),(.779,.021),(.907,.027),(.976,.031),(1.03,.062)]
def inset(end,x,z):
    if end>0:
        return interp(front_profile,z)[0]+.095*x*x+.48*x**4
    return interp(rear_profile,z)[0]+.044*x*x+.177*x**4

def point(x,y,z):
    end=1 if y>0 else -1
    # Die Radkästen bleiben kreisrund. Erst ab dem Überhang einziehen.
    start=1.525 if end>0 else 1.82
    u=max(0,(abs(y)-start)/(2.04-start))
    # Nach dem Einlauf konstant verengen, damit die kurze Heckpartie
    # auch am äußersten Punkt des Flügels nicht umschlägt.
    ramp=(2*u*u if u<.25 else u-.125)/.875
    return (x,y-end*ramp*inset(end,x,z),z) if ramp else (x,y,z)

def front(x,z,d=0):
    return (x,nose-inset(1,x,z)+d,z)
def back(x,z,d=0):
    return (x,rear+inset(-1,x,z)-d,z)

# Querschnitt. Zwei Lichtkanten gehen seitlich von der Haube in die Türen über.
def bonnet(y,t):
    w,b,h=station(y)
    crease=ease(.56,1.19,y)*ease(2.04,1.8,y)
    z=h+(b-h)*t*t-.012*t*t*(1-t*t)
    z+=crease*interp([(0,0),(.43,-.006),(.57,-.013),(.63,-.009),
                     (.69,.006),(.82,.012),(1,0)],t)[0]
    return point((w-.1)*t,y,z)

def arch_height(y):
    d=min(abs(y-c) for c in axles)
    return hub+sqrt(max(0,radius**2-d*d)) if d<=radius+1e-6 else sill

def flank(y,z):
    w,b,_=station(y)
    # Taille unterhalb der Türgriffe und ansteigende Sicke am Schweller.
    d=b-z
    fold=.27+.132*ease(.62,-1.32,y)
    dip=ease(-1.52,-.72,y)*ease(1.18,.54,y)
    x=w+interp([(0,-.10),(.008,-.064),(.024,-.035),(.059,-.012),
                (.086,-.002),(.096,0),(.103,-.002),(.133,-.008),
                (.207,-.009),(.321,-.008),(.538,-.022),(.71,-.045),(.91,-.071)],d)[0]
    x+=dip*interp([(-.35,0),(-.04,.008),(-.004,.012),(.011,.005),
                   (.077,-.019),(.27,-.01),(.39,0)],z-fold)[0]
    # Ausgestellte Kotflügel mit steiler Rückkantung zum Reifen.
    distance=min(abs(y-c) for c in axles)
    r=sqrt(distance**2+max(0,z-hub)**2)
    x+=.039*(1-ease(radius+.012,radius+.117,r))*ease(.14,.44,z)
    return x

def sidepoint(t,y,z,offset=0):
    return point(t*(flank(y,z)+offset),y,z)

def depths(y):
    b=station(y)[1]
    low=arch_height(y)
    fold=.27+.132*ease(.62,-1.32,y)
    levels=[b-d for d in [0,.008,.024,.059,.086,.096,.103,.133,.207,.28,.36,.44]]
    levels.extend([fold+d for d in [.077,.011,-.004,-.04]])
    if y>1.55 or y< -1.84:
        levels.extend(seq(.185,.51,10))
    return sorted(set([low]+[z for z in levels if z>low+.001]),reverse=True)

# Eine durchgehende Fläche bis zur Radlaufkante, ohne flache Endkappen.
# Die Kontur hat je Längsstation unterschiedlich viele Höhenstufen.
def stitch(model,rows,m,rev=False):
    prev=[]
    for row in rows:
        cur=list(range(len(model.v),len(model.v)+len(row)))
        model.v.extend(row)
        if prev:
            a=b=0
            while a<len(prev)-1 or b<len(cur)-1:
                za=model.v[prev[a+1]][2] if a+1<len(prev) else -10
                zb=model.v[cur[b+1]][2] if b+1<len(cur) else -10
                left=prev[a]
                right=cur[b]
                face=[left]
                if za>=zb-.012:
                    a+=1
                    face.append(prev[a])
                if zb>=za-.012:
                    face.append(cur[b+1])
                    b+=1
                face.append(right)
                model.face(face,m,True,rev)
        prev=cur

ys=sorted(set(seq(rear,nose,80)+[c+radius*cos(a) for c in axles for a in seq(0,pi,31)]+
              [c+t*(radius+.001) for c in axles for t in sides]+[-2.028,-2.015,2.015,2.028]))
us=[0,.25,.43,.54,.58,.63,.69,.76,.82,.93,1]
shell.grid([both([bonnet(y,u) for u in us]) for y in ys],paint)
for t in sides:
    stitch(shell,[[sidepoint(t,y,z) for z in depths(y)] for y in ys],paint,t<0)

for end,y,fn in [(-1,rear,back),(1,nose,front)]:
    _,b,h=station(y)
    crown=both([bonnet(y,u) for u in us])
    rows=[crown]
    for z in depths(y)[1:]:
        rows.append(both([fn(u*flank(y,z),z+(h-b)*(1-u*u)*max(0,1-(b-z)/.105)) for u in us]))
    shell.grid(rows,paint,True,end<0)

for t in sides:
    for c in axles:
        # Radlauf, Innenverkleidung und ein matter Schatten hinter der Felge.
        edge_profile=[(radius,-.009),(radius,.003),(radius+.005,.006),(radius+.015,.004),(radius+.028,0)]
        lip=[]
        for a in seq(0,pi,40):
            lip.append([sidepoint(t,c+r*cos(a),hub+r*sin(a),d) for r,d in edge_profile])
        shell.grid(lip,paint,True,t<0)
        aero.grid([[p[0],(t*.55,p[0][1],p[0][2])] for p in lip],black)
        aero.tube([p[0] for p in lip],.006,black)
        # Geschlossene Rückwand oberhalb des Unterbodens. Die untere Kante
        # muss auch mit dem tiefsten Werkstattfahrwerk über dem Boden bleiben.
        lining=[(t*.55,c+radius, .136)]+[(t*.55,p[0][1],p[0][2]) for p in lip]+[(t*.55,c-radius,.136)]
        aero.poly(lining,black,t<0)
        for k in sides:
            y=c+k*radius
            aero.grid([[sidepoint(t,y,z),(t*.55,y,z)] for z in seq(.136,hub,6)],black)
            shell.grid([[sidepoint(t,c+k*r,z,d) for r,d in edge_profile]
                        for z in seq(sill,hub,6)],paint,True,t*k<0)
    # Schweller mit dunkler Unterkante und zurückgesetztem lackiertem Blatt.
    rocker=seq(-1.079,.769,26)
    def sill_row(y,profile):
        rise=.072*ease(-.54,-1.08,y)+.023*ease(.51,.77,y)
        return [sidepoint(t,y,z+k*rise,dx) for z,k,dx in profile]
    shell.grid([sill_row(y,[(.226,1,-.005),(.206,.94,.017),(.182,.8,.038),
                           (.158,.47,.045),(.139,.15,.043),(.136,0,-.04)]) for y in rocker],paint,True,t<0)
    aero.grid([sill_row(y,[(.177,.27,.021),(.153,.25,.055),(.132,.12,.064),(.119,0,.058),(.12,0,-.08)])
               for y in rocker],carbon,True,t<0)
    trim.tube([sill_row(y,[(.156,.25,.056)])[0] for y in rocker],.004,silver)
    trim.tube([(t*x,y,z+.001) for x,y,z in [bonnet(y,.927) for y in seq(.77,2.035,36)]],.0028,dark)
aero.cube((0,0,.163),(1.26,3.83,.078),black)

# Dach und Verglasung. Die Seitenfenster verjüngen sich zur C-Säule.
# Alle Zierleisten folgen derselben Fläche wie die Scheiben.
roof=[(-1.948,.664,1.032,1.012),(-1.876,.669,1.16,1.108),(-1.664,.642,1.413,1.327),
      (-1.516,.619,1.482,1.398),(-1.227,.615,1.521,1.448),(-.74,.618,1.544,1.477),
      (-.36,.626,1.532,1.461),(-.074,.643,1.478,1.409),(.087,.656,1.406,1.337),
      (.375,.684,1.237,1.174),(.722,.72,1.031,.981),(.89,.729,.906,.9)]
@lru_cache(None)
def roof_at(y):
    return interp(roof,y)

def rooftop(y,u):
    w,z,f=roof_at(y)
    return (u*w,y,z-(z-f)*(.46*u*u+.18*u**6))

def window(t,y,k,dx=0):
    w,_,f=roof_at(y)
    W,b,_=station(y)
    f=max(f,b-.003)
    x=w+.034+(W-.096-w-.034)*k+.009*sin(k*pi)
    return (t*(x+dx),y,f+(b-.004-f)*k)

def rear_edge(y):
    return interp([(-1.955,0),(-1.515,.03),(-1.464,.081),(-1.373,.504),
                   (-1.3,.778),(-1.19,.924),(-.96,.97),(-.46,1),(.89,1)],y)[0]
def boundary(y):
    return .02+.124*ease(.023,.8,y)

rt=[0,.18,.36,.53,.69,.8,.86,.906,.94,.976,1]
for start,end,m in [(-1.948,-1.54,glass),(-1.54,-.068,carbon),(-.068,.89,glass)]:
    cabin.grid([both([rooftop(y,u) for u in rt]) for y in seq(start,end,19)],m)
    cabin.tube(both([rooftop(start,u) for u in rt]),.007,black,5)
cabin.tube(both([rooftop(.795,u) for u in rt]),.012,black)
for t in sides:
    def rail(y):
        x,_,z=rooftop(y,1)
        p=window(t,y,0)
        return [(t*x,y,z),(t*(x+.013),y,z-.003),(t*(x+.024),y,z-.012),p]
    cabin.grid([rail(y) for y in seq(-1.948,.89,49)],paint,True,t<0)
    cabin.tube([(t*x,y,z) for x,y,z in [rooftop(y,.986) for y in seq(-1.918,.829,44)]],.006,black,5)
    rear_post=seq(-1.948,-1.49,20)
    cabin.grid([[window(t,y,k) for k in seq(0,1.05,9)] for y in rear_post],paint,True,t<0)
    span=seq(-1.49,.832,55)
    for lower,upper,m,n in [(lambda y:0,boundary,black,1),(boundary,rear_edge,glass,4),
                            (rear_edge,lambda y:1.04,paint,2)]:
        cabin.grid([[window(t,y,k) for k in seq(lower(y),upper(y),n)] for y in span],m,True,t<0)
    cabin.tube([window(t,y,boundary(y),.002) for y in span],.011,black,5)
    cabin.tube([window(t,y,rear_edge(y),.002) for y in span],.012,black,5)
    trim.tube([window(t,y,rear_edge(y),.011) for y in span],.005,silver,5)
    # B-Säule mit schmalem Türspalt und festes hinteres Dreiecksfenster.
    for y0,y1,width in [(-.262,-.201,.055),(-1.182,-1.075,.013),(.11,.714,.016)]:
        post=[]
        for k in seq(0,1,7):
            y=y0+(y1-y0)*k
            post.append([window(t,y+d,boundary(y)*(1-k)+rear_edge(y)*k,.006) for d in [-width,0,width]])
        cabin.grid(post,black,True,t>0)
        cabin.tube([row[1] for row in post],.004,dark,5)
    # Türfugen, eingelassene Griffe und E-Schriftzug.
    def cut(path):
        trim.tube([sidepoint(t,y,z,.001) for y,z in line(path,4)],.0037,black,5)
    cut([(.715,.923),(.697,.843),(.681,.626),(.649,.312),(.596,.232),(.41,.226),
         (-.26,.24),(-.749,.253),(-.833,.286),(-.912,.529),(-1.164,.786),(-1.233,.985),(-1.224,1.002)])
    trim.tube([sidepoint(t,-1.224,1.002,.001),window(t,-1.224,rear_edge(-1.224),.004)],.0037,black)
    cut([(-.201,.953),(-.19,.83),(-.182,.68),(-.173,.37),(-.207,.24)])
    for y in [-.054,-.949]:
        z=station(y)[1]-.151
        trim.orb(sidepoint(t,y,z,.003),(.008,.099,.022),black,16,5)
        trim.orb(sidepoint(t,y+.003,z+.003,.009),(.012,.087,.013),dark,16,5)
        trim.beam(sidepoint(t,y-.069,z+.008,.02),sidepoint(t,y+.072,z+.008,.02),.006,silver)
    for j in range(3):
        y=.564+.005*j
        trim.beam(sidepoint(t,y,.713-.015*j,.005),sidepoint(t,y+.081-.016*(j%2),.713-.015*j,.005),.009,silver)
    # Das kleine E sitzt bündig im vorderen Kotflügel.
    trim.beam(sidepoint(t,.564,.717,.005),sidepoint(t,.574,.679,.005),.009,silver)
    # Facettierter Spiegelfuß und lackierte Kappe. Polished unter Canopy
    # bleibt ausschließlich für die beiden Live-Spiegelflächen reserviert.
    trim.tube([(t*.755,.557,.956),(t*.847,.551,1.018),(t*.926,.537,1.059)],
              [.041,.027,.039],carbon,12)
    trim.orb((t*.967,.549,1.065),(.124,.078,.064),carbon,24,10)
    trim.orb((t*.968,.559,1.088),(.126,.072,.052),paint,24,10)
    trim.orb((t*.966,.507,1.071),(.114,.032,.056),black,22,10)
    cabin.orb((t*.966,.492,1.071),(.103,.024,.048),silver,24,10)
    trim.tube([(t*(.967+.122*sin(a)),.549+.078*cos(a),1.071+.009*sin(a)) for a in seq(-.35,1.53,18)],.005,white)
# Klappe der Ladebuchse über dem rechten hinteren Rad.
port=[]
for y0,z0,a0 in [(-1.475,.805,0),(-1.61,.805,pi/2),(-1.61,.736,pi),(-1.475,.736,1.5*pi)]:
    port.extend([sidepoint(1,y0+.028*cos(a),z0+.028*sin(a),.002) for a in seq(a0,a0+pi/2,8)])
trim.tube(port+[port[0]],.0025,dark,6)
# Wischer auf der Heckscheibe, Dachantenne und überhängende Spoilerkante.
def screen(y,x):
    return rooftop(y,x/roof_at(y)[0])
for start,end in [((0,-1.898),(.162,-1.856)),((-.02,-1.86),(.454,-1.866))]:
    trim.tube([(x,y-.012,z+.008) for x,y,z in [screen(y,x) for x,y in line([start,end],12)]],.01,carbon)
trim.orb((0,-1.909,1.129),(.035,.024,.028),black,16)
trim.orb((0,-1.279,1.52),(.039,.111,.023),carbon,16)
trim.grid([[(x,y,z) for x,z in [(-w,h),(-w*.54,z),(w*.54,z),(w,h)]]
           for y,w,h,z in [(-1.36,.026,1.5,1.525),(-1.332,.029,1.5,1.588),
                           (-1.304,.027,1.51,1.594),(-1.193,.009,1.516,1.537)]],carbon)
spoiler.grid([[(x,y+.089*x*x,z-.115*x*x) for y,z in [(-1.744,1.486),(-1.739,1.505),
              (-1.669,1.513),(-1.405,1.498),(-1.417,1.463),(-1.649,1.464),(-1.74,1.476)]]
              for x in seq(-.661,.661,26)],carbon,True,True,True)
for t in sides:
    spoiler.tube([(t*.644,-1.693,1.437),(t*.634,-1.554,1.426),(t*.645,-1.379,1.429)],[.018,.043,.018],carbon)
optics.tube([(x,-1.746+.089*x*x,1.483-.115*x*x) for x in seq(-.247,.247,18)],.009,stop)

# Masken in Karosseriekoordinaten. Außen laufen die Leuchten um die
# Stoßfängerecken weiter bis in die Flanken.
def wrap_light(end,x,z,d):
    t=1 if x>=0 else -1
    edge=flank(end*2.04,z)
    q=abs(x)-edge
    y=end*(2.04-max(0,q)*(1.55 if end>0 else 1.23))
    px,py,_=point(t*flank(y,z) if q>0 else x,y,z)
    # An der Ecke von der Stirn- zur Seitennormalen überblenden.
    a=pi*.5*ease(-.12,.06,q)
    return (px+t*d*sin(a),py+end*d*cos(a),z)

def light_front(x,z,d=0):
    return wrap_light(1,x,z,d)
def light_rear(x,z,d=0):
    return wrap_light(-1,x,z,d)

def strip(fn,t,path,r,m,d,obj=optics):
    obj.tube([fn(t*x,z,d) for x,z in line(path,3)],r,m,6)

def panel(fn,t,outline,m,d=.01,rim_material=None,obj=optics):
    # Die Ober- und Unterkante teilen sich Stützstellen in den Rundungen.
    rows=[]
    for a,b in zip(outline,outline[1:]):
        n=max(1,round((b[0]-a[0])/.026))
        for i in range(n):
            u=i/n
            x,low,high=[v+(w-v)*u for v,w in zip(a,b)]
            rows.append([fn(t*x,z,d) for z in seq(low,high,3)])
    x,low,high=outline[-1]
    rows.append([fn(t*x,z,d) for z in seq(low,high,3)])
    forward=fn in (front,light_front)
    obj.grid(rows,m,True,(t<0)==forward)
    boundary=[row[0] for row in rows]+rows[-1][1:-1]+[row[-1] for row in reversed(rows)]+rows[0][-2:0:-1]
    inside=[(x*.977,y+(-.041 if forward else .041),z) for x,y,z in boundary]
    obj.grid([boundary,inside],carbon,False,False,True)
    if rim_material:
        obj.tube(boundary+[boundary[0]],.005,rim_material,4)

# Geschlossene Nase mit eingefasstem Emblem, Projektionsmodulen
# und seitlich umgreifendem, zweigeteiltem Tagfahrlicht.
panel(front,1,[(-.405,.59,.63),(-.28,.573,.617),(0,.552,.607),
               (.28,.573,.617),(.405,.59,.63)],glass,.014)
for t in sides:
    strip(front,t,[(.063,.577),(.167,.586),(.294,.598),(.42,.615)],.006,lens,.022)
    panel(light_front,t,[(.292,.608,.617),(.331,.561,.622),(.375,.545,.626),
          (.531,.537,.647),(.656,.551,.671),(.761,.583,.687),(.863,.65,.696),
          (.889,.688,.694)],black,.016,dark)
    strip(light_front,t,[(.312,.61),(.388,.619),(.566,.64),(.717,.672),(.798,.686),(.869,.69)],.009,white,.029)
    strip(light_front,t,[(.322,.601),(.358,.567),(.417,.557),(.54,.556)],.007,white,.03)
    strip(light_front,t,[(.659,.567),(.746,.599),(.817,.644)],.006,rim,.032)
    strip(light_front,t,[(.774,.625),(.825,.659),(.856,.673)],.006,amber,.032)
    for x,z,r in [(.445,.589,.034),(.57,.599,.04),(.676,.619,.033)]:
        # Mehrere konzentrische Ringe folgen dem Winkel der Frontmaske.
        optics.grid([[front(t*(x+rx*cos(a)),z+rz*sin(a),d) for a in seq(0,tau,14)]
                     for rx,rz,d in [(r*1.28,r,.018),(r*1.15,r*.91,.03),
                                    (r*1.05,r*.82,.033),(r*.87,r*.7,.03)]],rim)
        optics.grid([[front(t*(x+s*r*cos(a)),z+s*r*.82*sin(a),d) for a in seq(0,tau,12)]
                     for s,d in [(1,.03),(.61,.037),(.01,.04)]],lens)
        strip(front,t,[(x-.016,z+.008),(x,z+.014),(x+.013,z+.01)],.005,white,.041)
    # Luftvorhänge vor den Vorderrädern.
    panel(front,t,[(.508,.234,.26),(.588,.203,.401),(.635,.216,.44),
                   (.691,.235,.466),(.73,.27,.468),(.746,.305,.436)],black,.013,carbon)
    for j in range(3):
        x=.56+j*.043
        strip(front,t,[(x,.239+.011*j),(x+.044,.342+.024*j),(x+.065,.405+.015*j)],.012,dark,.027)
    strip(front,t,[(.603,.407),(.65,.438),(.721,.462),(.739,.445),
                  (.738,.362),(.727,.305)],.009,white,.032)
    strip(front,t,[(.518,.206),(.584,.187),(.675,.205),(.722,.232)],.012,carbon,.014)

# Kühlluftöffnung mit Filigrangitter und umlaufender Lippe.
opening=[(.0,.194,.396),(.29,.194,.39),(.397,.195,.38),(.429,.203,.374),
         (.46,.225,.338),(.509,.255,.273)]
def symmetric(half):
    return [(-x,a,b) for x,a,b in half[:0:-1]]+half
panel(front,1,symmetric(opening),black,.016,carbon)
for j in range(4):
    z=.22+j*.045
    for i in range(-9,10):
        x=(i+.5*(j%2))*.044
        if abs(x)+.024>.416: continue
        # Die Waben als schmale Flachstege statt als einzelne Rohre ausführen.
        hexagon=[(-1,-.5),(-1,.5),(0,1),(1,.5),(1,-.5),(0,-1),(-1,-.5)]
        optics.grid([[front(x+r*u,z+r*v,.025) for r in (.019,.022)] for u,v in hexagon],dark)
for t in sides:
    strip(front,t,[(0,.4),(.302,.393),(.415,.383),(.458,.349),(.518,.263)],.012,carbon,.026)
    strip(front,t,[(0,.188),(.398,.189),(.443,.202),(.515,.243)],.009,steel,.025)
# Untere Schürzen mit hochgezogenen Ecken.
for fn,half in [
        (light_front,[(0,.119,.172),(.393,.118,.165),(.579,.12,.171),(.695,.14,.191),
                      (.748,.141,.201),(.825,.138,.189),(.94,.13,.177),(1.044,.13,.169)]),
        (light_rear,[(0,.126,.316),(.397,.119,.309),(.554,.122,.322),(.69,.149,.366),
                     (.747,.152,.378),(.824,.147,.31),(.879,.141,.227),(.918,.137,.174)])]:
    panel(fn,1,symmetric(half),carbon,.014,dark,aero)
    for t in sides:
        strip(fn,t,[(x,z+.007) for x,z,h in half],.012,carbon,.023,aero)

# Breites, dunkles Heckband mit Lichtleitern, Bremssegmenten und Rückfahrlicht.
panel(light_rear,1,symmetric([(0,.836,.918),(.34,.834,.92),(.49,.81,.931),(.659,.784,.946),
      (.768,.806,.948),(.84,.839,.944),(.94,.893,.934),(.99,.922,.932)]),glass,.01,carbon)
for t in sides:
    strip(light_rear,t,[(.053,.88),(.253,.88),(.419,.885),(.626,.904),(.768,.923),
                         (.857,.926),(.943,.924)],.009,red,.015)
    strip(light_rear,t,[(.319,.883),(.472,.892),(.667,.915),(.778,.924),(.86,.926)],.006,stop,.023)
    strip(light_rear,t,[(.455,.87),(.58,.859),(.676,.836),(.749,.844),(.814,.873)],.011,red,.026)
    for j in range(5):
        x=.552+j*.045
        strip(light_rear,t,[(x,.844-.017*sin(j*.76)),(x+.033,.878+.005*j)],.007,stop,.034)
    strip(back,t,[(.385,.848),(.462,.843),(.522,.831)],.006,lens,.026)
    # Fuge der Heckklappe und untere Reflektoren.
    strip(back,t,[(.602,.951),(.61,.934)],.003,dark,.012)
    strip(back,t,[(.607,.792),(.598,.713),(.576,.612),(.533,.565),(.359,.55),(0,.55)],.003,dark,.008)
    panel(back,t,[(.472,.36,.372),(.532,.333,.388),(.682,.362,.429),(.734,.405,.441)],black,.014,carbon)
    strip(back,t,[(.514,.366),(.584,.371),(.682,.399),(.722,.42)],.009,red,.029)
    strip(back,t,[(.598,.365),(.666,.383),(.71,.406)],.005,stop,.029)
    strip(back,t,[(0,.303),(.31,.3),(.483,.314),(.605,.342),(.72,.384)],.01,rim,.029,aero)
    for x in [.29,.398,.504]:
        aero.grid([[back(t*(x+dx),z,d) for d,z in [(-.02,.148),(.032,.128),(.05,.141),(.04,.244),(.015,.287),(-.027,.287)]]
                   for dx in [-.008,.008]],dark,False,False,True)
# Eingefasste Nebelschlussleuchte im Mittelsteg des Diffusors.
panel(back,1,symmetric([(0,.17,.247),(.116,.17,.247),(.143,.195,.242)]),black,.031,dark)
for x in seq(-.097,.097,8):
    optics.beam(back(x-.008,.193,.041),back(x+.008,.221,.041),.009,red)
for z in [.171,.248]:
    strip(back,1,[(-.117,z),(0,z),(.117,z)],.004,steel,.036)
# Kennzeichennische und gebürsteter Schriftzug.
panel(back,1,symmetric([(0,.341,.508),(.27,.341,.506),(.308,.358,.493),(.339,.405,.455)]),dark,.018,steel)
trim.cube((0,-2.066,.426),(.532,.044,.137),carbon)
label('LUMA E',(0,-2.09,.427),.389,.075,white,col,parent=body,ital=.125)
label('L  U  M  A',(0,-2.018,.737),.42,.045,silver,col,parent=body,ital=0)
for k in range(3):
    strip(back,1,[(.401,.672-.021*k),(.498-.021*(k%2),.672-.021*k)],.006,silver,.023)
strip(back,1,[(.4,.675),(.4,.627)],.006,silver,.023)
# Facetten des Emblems vorn und hinten.
for fn,h,d in [(front,.582,.029),(back,.877,.03)]:
    optics.orb(fn(0,h,d),(.078,.013,.055),carbon,24)
    for t in sides:
        for path,m in [([(0,-.036),(.063,.029),(.022,.019),(0,-.007)],silver),
                       ([(0,-.036),(.063,.029),(.04,-.003),(0,-.041)],rim)]:
            optics.poly([fn(t*x,h+z,d+.016) for x,z in path],m)

for name,part in [('Luma_Shell',shell),('Canopy',cabin),('Details',trim),('Aero',aero),
                  ('Optics',optics),('DeckSpoiler',spoiler)]:
    part.obj(name,col,body)

# Zweifarbige Turbinenräder mit gedrehter Felgenkante und fünf Radbolzen.
for t,suffix in zip(sides,'LR'):
    wheel,holes=Model(),Model()
    def polar(r,a,x):
        return (t*x,r*cos(a),r*sin(a))
    def lathe(profile,m,n=48):
        wheel.grid([[polar(r,a,x) for a in seq(0,tau,n)] for r,x in profile],m,True,t<0)
    lathe([(.209,-.094),(.263,-.102),(.29,-.101),(.307,-.094),(.318,-.077),
           (.319,-.065),(.319,.065),(.318,.077),(.307,.094),(.29,.101),
           (.271,.105),(.242,.105),(.219,.099)],rubber)
    for x in [-.048,0,.048]:
        lathe([(.3194,x-.004),(.3194,x+.004)],black)
    lathe([(.257,.105),(.255,.106),(.253,.105)],black)
    lathe([(.232,.098),(.23,.108),(.211,.108),(.203,.103),(.204,-.096)],rim)
    for r in [.227,.216]:
        lathe([(r,.108),(r-.004,.11),(r-.007,.108)],silver)
    wheel.tube([(t*.012,0,0),(t*.045,0,0)],.174,steel,48)
    wheel.tube([(t*.043,0,0),(t*.089,0,0)],.073,rim,28)
    wheel.tube([(t*.089,0,0),(t*.1,0,0)],.04,silver,24)
    wheel.tube([(t*.099,0,0),(t*.103,0,0)],.033,rim,24)
    for j in range(5):
        a=tau*j/5
        for k in range(5):
            angle=a+k*tau/25
            _,y,z=polar(.154,angle,.046)
            holes.poly([(t*.046,y+.005*cos(a),z+.005*sin(a)) for a in seq(0,tau,6)[:-1]],carbon,t<0)
        wheel.tube([polar(.052,a-.43,.088),polar(.052,a-.43,.096)],.009,silver,8)
        # Breite, gewölbte Blätter mit glanzgedrehter Kante und schmaler Gabel.
        rows=[]
        for r,lo,hi,x in [(.056,-.34,.31,.095),(.101,-.148,.268,.103),
                           (.162,-.021,.39,.104),(.21,.045,.505,.108),(.22,.047,.528,.108)]:
            rows.append([polar(r,a+th,x+dx) for th,dx in
                         [(lo,-.032),(lo,0),(lo+.085,.006),(hi-.035,.005),(hi,0),(hi,-.032)]])
        wheel.grid(rows,rim,True,t<0,True)
        wheel.grid([[polar(r,a+th,x)for th in (lo,hi)] for r,lo,hi,x in
                    [(.064,-.303,-.106,.102),(.102,-.146,.014,.111),
                     (.161,-.019,.14,.112),(.216,.056,.4,.116)]],silver,True,t<0)
        wheel.beam(polar(.098,a-.071,.091),polar(.215,a-.247,.103),.021,rim,.024)
        wheel.beam(polar(.098,a-.071,.103),polar(.215,a-.247,.114),.009,silver)
    # Gleiche Radnetze an Vorder- und Hinterachse instanzieren.
    for c,end in zip(axles,'FR'):
        key=end+suffix
        pos=(t*.75,c,hub)
        if end=='F':
            front_wheel=wheel.obj('Wheel'+key,col,root,pos)
            front_holes=holes.obj('Bremse'+key,col,front_wheel)
        else:
            rear_wheel=front_wheel.copy()
            rear_wheel.name='Wheel'+key
            rear_wheel.location=pos
            col.objects.link(rear_wheel)
            rear_holes=front_holes.copy()
            rear_holes.name='Bremse'+key
            rear_holes.parent=rear_wheel
            col.objects.link(rear_holes)
        # Die Sättel lenken mit, während sich die Scheiben mit dem Rad drehen.
        carrier=group('Upright'+key,root,pos)
        brake=Model()
        brake.grid([[polar(r,a,x)for r,x in [(.124,.032),(.179,.032),(.184,.061),(.171,.071),(.128,.07),(.113,.06)]]
                    for a in seq(pi-.5,pi+.5,12)],gold,True,t<0,True)
        for k in sides:
            brake.cube((t*.055,-.132,k*.069),(.039,.058,.032),gold,rx(-k*.48))
        brake.obj('Caliper'+key,col,carrier)

for layout in bpy.data.screens:
    for area in layout.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            space.region_3d.view_distance=6.4
            space.region_3d.view_location=(0,0,.74)
            space.region_3d.view_rotation=V((5,-7,-2.2)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Luma-E.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base.parent/'assets/models/Luma.glb'),export_yup=True,export_format='GLB')
