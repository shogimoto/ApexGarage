"""One 384 m module for the Vmax test viaduct at Costa Sol, +Y forward."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from parts_mesh import *
reset('Costa Sol / Ponte Veloce')
c=collection('01 | 384 m test span')
root=mount('Ponte',c)
chalk=mat('Pearl','f5f1e7');sea=mat('Adriatic','017991');iron=mat('Steel','3d4a56')
saffron=mat('Yellow','ffb415');amber=mat('Signal','ff4619');asphalt=mat('Pista','393b41')
light=mat('Bulb','fff8db',0,.26,.45)
road=Mesh()
road.face([(-10.52,-192,0),(10.52,-192,0),(10.52,192,0),(-10.52,192,0)],False,[(0,0),(1,0),(1,18),(0,18)])
road.obj('Tarmac',c,asphalt,root)
white=Mesh();blue=Mesh();dark=Mesh();gold=Mesh();red=Mesh();shine=Mesh();posts=Mesh()
dark.box((0,0,-1.23),(22,384,2.4))
white.box((0,0,-1.54),(23.55,384,.52))
for t in sides:
    # Parapets, reflective panels, runway lines and runoff.
    white.box((t*10.69,0,.37),(.56,384,.77))
    blue.box((t*10.38,0,.448),(.065,384,.186))
    dark.box((t*10.7,0,.985),(.1,384,.13))
    white.box((t*8,0,.003),(.16,384,.005))
    gold.box((t*7.75,0,.004),(.082,384,.006))
    blue.box((t*9.255,0,.002),(2.28,384,.003))
    for j in range(48):
        y=j*8-188
        dark.box((t*10.72,y,.83),(.159,.153,.351))
        white.box((t*9.37,y,.007),(.119,2.47,.007),rotate(-t*.92))
        shine.box((t*10.34,y,.5),(.04,.31,.117))
        if j%2==0:white.box((t*3.48,y,.007),(.143,5,.008))
    for j in range(8):
        y=j*48-168
        posts.beam((t*10.96,y,-.4),(t*10.83,y,8.34),.166)
        posts.beam((t*10.83,y,8.34),(t*8.46,y,8.94),.142)
        dark.box((t*8.45,y,8.94),(1.35,.355,.183))
        shine.box((t*8.45,y,8.83),(1.12,.311,.05))
        red.box((t*10.24,y,.48),(.18,1.52,.42))
    # Swept pylons with fan stays on both approaches.
    white.beam((t*13.4,0,-19),(t*12.69,0,9),2.52,4.62)
    white.beam((t*12.69,0,8.67),(t*1.6,0,54),2.33,4.12)
    blue.beam((t*12.2,-2.14,9),(t*1.4,-2.14,54),.63,.37)
    red.box((t*1.57,0,54.27),(1.33,2,.61))
    for s in sides:
        for i in range(11):
            a=29+i*2.15
            x=12.69-11.09*(a-8.67)/45.33
            y=(i+1)*15.8*s
            posts.tube((t*x,1.97*s,a),(t*11.196,y,-.2),.093,7)
            dark.beam((t*11.196,y,-.45),(t*11.18,y-s*1.4,.48),.236)
    gold.box((t*8.79,-2.436,8.912),(3.81,.1,1.82))
    for k in range(4): dark.box((t*(7.58+k*.67),-2.539,8.912),(.29,.1,1.88),Matrix.Rotation(t*.38,3,'Y'))
white.box((0,0,53),(5.4,4,1.45))
white.box((0,0,8.87),(26,4.66,2.45))
blue.box((0,-2.36,8.91),(24.83,.12,2.17))
text_mesh('TimingPortal','C O S T A   S O L',c,chalk,(0,-2.461,8.955),11.54,1.186,root)
for m,name,f in [(white,'Bridge',chalk),(blue,'Paint',sea),(gold,'Edge',saffron),(posts,'Stays',chalk),
                (dark,'Guard',iron),(red,'Beacons',amber),(shine,'Lighting',light)]:
    m.obj(name,c,f,root)
# Separate headland tile with rock shelves, scrub and a navigation tower.
isle=mount('Isola',c,(0,0,0))
cliffs=Mesh();grass=Mesh();tower=Mesh();stripes=Mesh()
for k in range(9):
    a=k*2.73
    x=253+51*cos(a);y=113*sin(a)
    h=21+14*cos(k)
    rings=[]
    for level,r in [(-23,1.05),(-8,1),(h*.77,.79),(h,.525),(h*1.137,.22),(h*1.146,.001)]:
        row=[]
        for j in range(14):
            b=tau*j/14
            scale=r*(1+.14*sin(5*b+k))
            row.append((x+93*scale*cos(b),y+138*scale*sin(b),level+r*4.4*cos(4*b+a)))
        rings.append(row)
    cliffs.grid(rings[:4],True,False)
    grass.grid(rings[3:],True,False)
tower.tube((187,0,6),(187,0,60),4.3,18)
for h in (39,51):stripes.tube((187,0,h),(187,0,h+6),4.45,18)
stripes.tube((187,0,58),(187,0,60),6.1,18)
tower.tube((187,0,60),(187,0,64),3.7,18)
stripes.tube((187,0,64),(187,0,66),4.87,18)
for m,name,f in [(cliffs,'Reef',mat('Rock','ae9b84')),(grass,'Hill',mat('Scrub','678149')),
               (tower,'Faro',chalk),(stripes,'Lantern',amber)]:
    m.obj(name,c,f,isle)
view((23,-47,15),(0,0,9),73)
save('CostaSol-Vmax')
export('Strada',c.objects)
