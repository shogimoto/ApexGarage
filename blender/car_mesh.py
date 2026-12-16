"""Reusable car mesh, material and badge helpers, in metres with +Y forward."""
import bpy
import numpy as np
from pathlib import Path
from math import sin,cos,pi,sqrt,tau
from mathutils import Vector as V,Matrix
from functools import lru_cache

def lin(v):
    v=v/255.
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
@lru_cache(None)
def rgb(code):
    return tuple(lin(int(code[j:j+2],16)) for j in (0,2,4))+(1.,)
mats={}
def mat(name,c,rough=.75,metal=0,emit=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color=p.inputs['Base Color'].default_value=rgb(c)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if emit:
        p.inputs['Emission Color'].default_value=rgb(c)
        p.inputs['Emission Strength'].default_value=emit
    m.use_backface_culling=False
    mats[name]=m
    return name
# Mesh construction with shared vertices on continuous surfaces.
class Model:
    def __init__(self):
        self.v=[];self.f=[];self.attrs=[];self.uvs=[]
    def face(self,ids,m,s=False,rev=False,uv=None):
        self.f.append(tuple(reversed(ids)) if rev else tuple(ids))
        self.attrs.append((m,s))
        if uv:self.uvs.extend(uv[::-1] if rev else uv)
    def poly(self,pts,m,rev=False):
        i=len(self.v);self.v.extend(pts);self.face(range(i,len(self.v)),m,False,rev)
    def grid(self,rows,m,s=True,rev=False,closed=False,uvs=None):
        b=len(self.v);w=len(rows[0])
        for row in rows:self.v.extend(row)
        for j in range(len(rows)-1):
            for k in range(w if closed else w-1):
                a=b+j*w+k;d=b+j*w+(k+1)%w
                ids=(a,d,d+w,a+w)
                uv=None if uvs is None else [uvs[i-b] for i in ids]
                self.face(ids,m,s,rev,uv)
    def cube(self,pos,dim,m,rot=None):
        start=len(self.v)
        for z in [-.5,.5]:
            for x,y in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]:
                p=V((x*dim[0],y*dim[1],z*dim[2]))
                if rot is not None:p=rot@p
                self.v.append(V(pos)+p)
        for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:self.face([i+start for i in f],m)
    def beam(self,a,b,w,m,h=None):
        q=V(b)-V(a)
        self.cube((V(a)+V(b))*.5,(w,h or w,q.length),m,q.to_track_quat('Z','Y'))
    def tube(self,pts,r,m,n=8,ends=True):
        pts=[V(p) for p in pts];rows=[];u=None
        for j,p in enumerate(pts):
            t=(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
            if u is None:u=t.orthogonal()
            u=(u-t.dot(u)*t).normalized();v=t.cross(u)
            R=r[j] if type(r) in (tuple,list) else r
            rows.append([p+R*(cos(tau*i/n)*u+sin(tau*i/n)*v) for i in range(n)])
        self.grid(rows,m,True,False,True)
        if ends:self.poly(rows[0],m,True);self.poly(rows[-1],m)
    def orb(self,p,d,m,n=12,k=7,s=True):
        self.grid([[(p[0]+d[0]*cos(a)*cos(b),p[1]+d[1]*sin(a)*cos(b),p[2]+d[2]*sin(b)) for a in [tau*i/n for i in range(n)]] for b in [(j/k-.5)*3.134 for j in range(k+1)]],m,s,False,True)
    def obj(self,name,col,parent=None,pos=(0,0,0)):
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f)
        mm={};indices=[];sm=[]
        for code,s in self.attrs:
            key=code
            if key not in mm:
                mm[key]=len(mm);me.materials.append(mats[key])
            indices.append(mm[key]);sm.append(s)
        me.polygons.foreach_set('material_index',np.array(indices,dtype=np.int32))
        me.polygons.foreach_set('use_smooth',np.array(sm,dtype=np.bool_))
        me.update()
        o=bpy.data.objects.new(name,me);col.objects.link(o)
        o.location=pos;o.parent=parent
        return o

def rot(a):return Matrix.Rotation(a,3,'Z')
def rx(a):return Matrix.Rotation(a,3,'X')
def ry(a):return Matrix.Rotation(a,3,'Y')
def label(txt,p,w,h,material,col,angle=0,parent=None,ital=.19):
    data=bpy.data.curves.new(txt,'FONT');data.body=txt
    data.align_x='CENTER';data.align_y='CENTER';data.shear=ital;data.resolution_u=4
    data.font=font
    o=bpy.data.objects.new(txt,data);col.objects.link(o)
    o.data.materials.append(mats[material])
    o.parent=parent
    graph=bpy.context.evaluated_depsgraph_get()
    g=bpy.data.meshes.new_from_object(o.evaluated_get(graph))
    bpy.data.objects.remove(o,do_unlink=True)
    lo=[min(v.co[k] for v in g.vertices) for k in (0,1)];hi=[max(v.co[k] for v in g.vertices) for k in (0,1)]
    for v in g.vertices:
        for i,d in enumerate([w,h]):v.co[i]=d*((v.co[i]-lo[i])/(hi[i]-lo[i])-.5)
    o=bpy.data.objects.new(txt,g);col.objects.link(o);o.parent=parent;o.location=p;o.rotation_euler=(pi/2,0,angle)
    return o
fontfile=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
font=bpy.data.fonts.load(str(fontfile)) if fontfile.exists() else bpy.data.fonts[0]
def interp(data,x):
    for i in range(len(data)-1):
        a,b=data[i:i+2]
        if x<=b[0]+.00001:
            t=max(0,(x-a[0])/(b[0]-a[0]))
            prev=data[max(0,i-1)];nxt=data[min(i+2,len(data)-1)]
            def val(k):
                m=(b[k]-prev[k])/(b[0]-prev[0])*(b[0]-a[0])
                n=(nxt[k]-a[k])/(nxt[0]-a[0])*(b[0]-a[0])
                return a[k]+t*(m+t*(3*(b[k]-a[k])-2*m-n+t*(2*(a[k]-b[k])+m+n)))
            return [val(k) for k in range(1,len(a))]
    return data[-1][1:]
def seq(a,b,n):return [a+(b-a)*i/n for i in range(n+1)]
def both(half):
    return [(-x,y,z) for x,y,z in half[:0:-1]]+half
def clamp(x,l,h):return max(l,min(h,x))
def line(points,steps=4):
    pts=[(i,*p) for i,p in enumerate(points)]
    return [interp(pts,i) for i in seq(0,len(pts)-1,steps*(len(pts)-1))]
sides=(-1,1)
