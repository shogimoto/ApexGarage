"""Roadside models for Red Canyon. Local +Z faces approaching traffic."""
from math import sin, cos, tau
from random import Random
from mathutils import Vector
from circuit_mesh import Batch, frame, lettering

cream='fff1cc'
red='e33826'
navy='123047'
gold='ffb32a'
teal='058f91'
glass='305975'
tire='20212b'
silver='b0bdc2'
group='08 | Race weekend'

class Prop(Batch):
    def __init__(self,s,d,h):
        super().__init__()
        self.x,y,self.z,self.a=frame(s)
        self.x+=d*cos(self.a)
        self.z+=d*sin(self.a)
        self.y=y+h

    def world(self,v):
        x,y,z=v
        return (self.x+x*cos(self.a)-z*sin(self.a),self.y+y,self.z+z*cos(self.a)+x*sin(self.a))

    def finish(self,name,mat='Enamel'):
        self.v=list(map(self.world,self.v))
        self.done(group,name,mat)

    def pad(self,w,d,foundation):
        self.box('976c58',(0,-.25,0),w,.5,d)
        base=foundation(list(map(self.world,self.v[:4])))[0][1]-self.y
        self.v[:4]=[(x,base,z) for x,y,z in self.v[:4]]

    def tube(self,col,start,end,r,top=None,n=8):
        a,b=Vector(start),Vector(end)
        axis=(b-a).normalized()
        u=axis.orthogonal().normalized()
        v=axis.cross(u)
        pts=[tuple(p+radius*(u*cos(tau*i/n)+v*sin(tau*i/n)))
             for p,radius in [(a,r),(b,r if top is None else top)] for i in range(n)]
        faces=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
        self.add(pts,faces+[tuple(reversed(range(n))),tuple(range(n,2*n))],col)

def vehicle(s,d,kind,color):
    b=Prop(s,d,.066)
    trailer=kind=='Caravan'
    truck=kind=='Pickup'
    w=1.13 if trailer else .96
    r=.39 if trailer or truck else .32
    # Wheels share the finished pavement height, including the tyre contact patch.
    for sign in (-1,1):
        for z in ((-.36,.49) if trailer else (-1.48,1.48)):
            for offset,radius,col in [(0,r,tire),(.03,r*.61,silver),(.05,r*.34,navy),(.07,r*.17,cream)]:
                b.tube(col,(sign*(w-.24),r,z),(sign*(w+.04+offset),r,z),radius,n=16)
    if trailer:
        b.box(cream,(0,1.53,0),2.24,2.1,5.25)
        b.box(silver,(0,2.64,0),2.16,.17,4.97)
        b.box(cream,(0,2.8,-.4),1.1,.2,1.35)
        b.box(color,(0,1.13,0),2.28,.32,5.29)
        b.box(gold,(0,1.37,0),2.27,.09,5.29)
        for side in (-1,1):
            b.box(glass,(side*1.13,1.91,.54),.05,.78,2.96)
            b.box(cream,(side*1.17,1.91,.45),.06,.8,.08)
            b.box(silver,(side*1.14,1.54,-1.7),.08,1.94,.97)
            b.box(glass,(side*1.19,1.96,-1.7),.03,.62,.65)
            b.tube(navy,(side*.91,.55,-2.4),(0,.48,-3.65),.075)
            b.box(red,(side*.9,.87,2.66),.22,.31,.1)
        b.box(glass,(0,1.94,2.63),1.64,.71,.06)
        b.tube(silver,(0,0,-3.42),(0,.52,-3.42),.07)
    else:
        h=1.86 if truck else 1.44
        b.box(color,(0,.73,0),1.9,.75,4.72)
        b.box(glass,(0,(1+h)/2,-.37),1.72,h-1,1.94 if truck else 2.64)
        b.box(color,(0,h,-.37),1.83,.13,2.07 if truck else 2.77)
        for side in (-1,1):
            for z in ((-1.3,-.08,.56) if truck else (-1.64,-.24,.91)):
                b.box(color,(side*.835,(1+h)/2,z),.1,h-1,.12)
            b.box(cream,(side*.95,.91,0),.04,.12,4.67)
            b.box(navy,(side*.97,1.22,-1.17),.25,.13,.21)
            if truck:b.box(color,(side*.88,1.21,1.47),.16,.38,1.79)
            for sign in (-1,1):
                b.box(red if sign>0 else cream,(side*.73,.89,sign*2.37),.31,.23,.06)
        for sign in (-1,1):b.box(silver,(0,.51,sign*2.38),1.97,.18,.16)
        b.box(navy,(0,.89,-2.37),1.08,.28,.05)
        if truck:
            b.box(tire,(0,1.11,1.46),1.62,.05,1.62)
            b.box(color,(0,1.22,2.3),1.9,.36,.13)
    b.finish(kind)

def highway(s,side,kind):
    gas=kind=='Gas'
    vehicle(s+6,side*18,'Pickup',teal if gas else red)
    vehicle(s-7,side*27,'Sedan',gold if gas else teal)
    if not gas:
        vehicle(s-16,side*20,'Caravan',teal)
        vehicle(s+17,side*25,'Sedan',cream)
        return
    b=Prop(s,side*23,0)
    lights=Prop(s,side*23,0)
    # Rounded canopy corners, pendant lamps, pump hoses and crash bollards.
    for edge in (-1,1):
        for sign in (-1,1):
            x,z=edge*7.31,sign*17.27
            b.tube(red,(x,5.38,z),(x,6.37,z),.53,n=16)
            lights.tube(gold,(x,5.73,z),(x,5.91,z),.55,n=16)
        lights.box(cream,(edge*7.53,5.54,0),.12,.13,34.7)
        b.box(teal,(edge*7.5,5.38,0),.16,.18,34.7)
        for z in (-12,0,12):
            lights.box(cream,(edge*3.6,5.32,z),1.04,.12,2.8)
            for sign in (-1,1):
                u=z+sign*2
                b.box(navy,(edge*.68,2.06,u),.06,.52,.9)
                lights.box('aefff0',(edge*.72,2.1,u),.04,.2,.56)
                b.tube(gold,(edge*.95,.1,z+sign*3),(edge*.95,1.43,z+sign*3),.12)
                b.tube(navy,(edge*.95,1.12,z+sign*3),(edge*.95,1.28,z+sign*3),.13)
                pts=[(edge*(.57+.48*sin(tau*j/16)),2.22-1.61*sin(tau*j/16)-.59*j/8,u+sign*.46) for j in range(9)]
                for a,c in zip(pts,pts[1:]):b.tube(tire,a,c,.052)
    # Strip windows and a projecting sunshade on the convenience store.
    b.box(teal,(side*11.62,4.8,0),.83,.64,51)
    for j in range(26):
        b.box(red if j%2 else cream,(side*10.4,4.27,25-j*2),3.12,.24,2)
    b.box(navy,(side*17,3.14,26.06),9.74,3.46,.18)
    for x in (-3,0,3):
        b.box(glass,(side*17+x,3.17,26.18),2.82,3.11,.12)
    b.box(red,(side*17,5.47,26.54),11.5,1.64,1.2)
    # Raised illuminated header, with a stepped outline above the pumps.
    b.box(navy,(0,7.36,17.1),12.8,2.38,1.04)
    for sign in (-1,1):
        for i in range(3):
            lights.box((red,gold,cream)[i],(sign*6.67,7.91-i*.53,17.35),1.87-.32*i,.28,.36)
    lights.box(gold,(0,8.52,17.1),12.85,.13,1.07)
    b.finish('Fuel island')
    lights.finish('Canopy lights','Neon')
    sign=Batch()
    lettering(sign,'MARKET',cream,s-27.18,side*40,5.47,8.35,1.02,.16)
    sign.done(group,'Market letters','Neon')

def paddock(foundation):
    b=Prop(-5,-19,1)
    b.pad(11,54,foundation)
    crowd=Random(81)
    for i in range(8):
        x=4.5-i*1.15
        h=.65+i*.62
        b.box(silver,(x,h/2,0),1.16,h,52)
        for z in range(-24,25):
            if z%12==0:continue
            b.box(red if (z//12)%2 else teal,(x,h+.11,z),.74,.22,.85)
            if crowd.random()<.24:continue
            b.box(crowd.choice([navy,cream,red,gold,teal,'4872aa']),(x,h+.57,z),.43,.74,.5)
            b.box(crowd.choice(['ad6344','804334','e39d70']),(x,h+1.07,z),.32,.32,.32)
            b.box(crowd.choice([cream,navy,red]),(x+.06,h+1.26,z),.45,.12,.38)
    for z in range(-25,26,5):
        b.box(navy,(-5,4,z),.27,8,.27)
        b.tube(silver,(-5,5.5,z),(3,7.99,z),.11)
    b.box(navy,(0,8,0),11.8,.4,53)
    b.box(red,(0,8.32,0),12,.32,53.2)
    b.box(gold,(0,8.55,0),12,.15,53.2)
    b.finish('Grandstand')
    b=Prop(4,20,1)
    b.pad(11,22,foundation)
    b.box(cream,(0,6,0),9,12,20)
    for y in (3,7,11):
        b.box(navy,(0,y,0),10.5,2.86,21)
        for i in range(-9,10,3):
            b.box(glass,(-5.27,y,i),.12,2.51,2.83)
        for x in (-4,-2,0,2,4):b.box(glass,(x,y,10.52),1.82,2.51,.1)
        b.box(red,(0,y+1.6,0),11,.42,21.5)
        b.box(gold,(0,y+1.88,0),11,.15,21.5)
    b.box(navy,(0,13.65,9),10,1.93,2)
    for x in (-3,2):b.tube(silver,(x,12,0),(x,17,0),.085)
    b.finish('Race control')
    sign=Batch()
    lettering(sign,'RACE CONTROL',cream,4,20,14.65,9,.93,.12)
    # Offset along the building axis across the start line seam.
    sign.v=[(x-10.02*sin(b.a),y,z+10.02*cos(b.a)) for x,y,z in sign.v]
    sign.done(group,'Control letters','Neon')

def desert(foundation):
    b=Prop(4040,24,0)
    b.pad(13,13,foundation)
    for sign in (-1,1):
        for edge in (-1,1):
            b.tube(navy,(sign*5,0,edge*5),(sign*3,24,edge*3),.32)
            for y in (0,11):
                u=5-y/12
                b.tube(silver,(sign*u,y,edge*u),(-sign*(u-.92),y+11,edge*(u-.92)),.13)
                b.tube(silver,(sign*u,y,edge*u),(sign*(u-.92),y+11,-edge*(u-.92)),.13)
    for y,h,r,t,c in [(20,4,2,7,teal),(24,.45,7.7,7.7,navy),(24.45,8,7,7,cream),
                       (25,.82,7.06,7.06,red),(31,.71,7.06,7.06,teal),(32.4,2.9,7.62,.33,red)]:
        b.tube(c,(0,y,0),(0,y+h,0),r,t,32)
    b.tube(navy,(0,0,0),(0,21,0),.86)
    for j in range(24):
        x,z=7.49*cos(j*tau/24),7.49*sin(j*tau/24)
        b.tube(silver,(x,24.4,z),(x,25.72,z),.07)
    b.tube(gold,(0,25.65,0),(0,25.8,0),7.57,n=32)
    b.box(navy,(0,28.49,6.55),11.6,3.61,1.45)
    b.finish('Water tower')
    sign=Batch()
    lettering(sign,'RED CANYON',cream,4032.68,24,28.5,10.4,1.55,.14)
    sign.done(group,'Water letters','Neon')
    for s,d in [(3100,-20),(4480,20)]:
        b=Prop(s,d,.35)
        b.pad(5,6,foundation)
        b.box(red,(0,1,0),4,2,5)
        b.box(cream,(0,1.72,0),4.12,.35,5.1)
        b.box(glass,(0,2.94,0),3.91,2,4.91)
        for x in (-1.96,1.96):
            for z in (-2.45,2.45):b.box(navy,(x,3,z),.15,2,.15)
        b.box(navy,(0,4,0),5,.27,6)
        b.box(gold,(0,4.22,0),5,.19,6)
        b.tube(silver,(1,4,0),(1,7,0),.064)
        b.box('53bb7f',(1.83,6.45,0),1.69,.94,.06)
        b.finish('Marshal post')
