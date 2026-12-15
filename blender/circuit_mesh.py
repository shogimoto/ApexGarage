"""Shared Blender modelling primitives, using the game's right-handed metre coordinates."""
from pathlib import Path
from math import sin, cos, tau
import math
import numpy as np
import bpy

def configure(data, palette):
    global scene, materials, groups, track, step, n
    scene=bpy.context.scene
    materials=palette
    groups={}
    track=data['track']
    n=len(track)
    step=data['step']

def collection(title):
    if title not in groups:
        c=bpy.data.collections.new(title);scene.collection.children.link(c);groups[title]=c
    return groups[title]

# Geometry routines use game XYZ (Y is altitude); Blender is Z-up.
def to_b(p):return (p[0],-p[2],p[1])
def rgb(code):
    if not isinstance(code,str):return code
    return tuple((int(code[i:i+2],16)/255)**2.2 for i in [0,2,4])
def mesh(group,name,matname,verts,faces,colors=None,uv=None,smooth=False):
    m=bpy.data.meshes.new(name)
    m.from_pydata([to_b(v) for v in verts],[],faces)
    m.materials.append(materials[matname])
    if colors is not None:
        col=m.color_attributes.new(name='Col',type='BYTE_COLOR',domain='POINT')
        rgba=np.ones((len(verts),4),'f');rgba[:,:3]=np.asarray(colors)
        col.data.foreach_set('color',rgba.ravel())
    if uv is not None:
        layer=m.uv_layers.new(name='Lap')
        ids=np.empty(len(m.loops),dtype='i');m.loops.foreach_get('vertex_index',ids)
        layer.data.foreach_set('uv',np.asarray(uv,'f')[ids].ravel())
    m.polygons.foreach_set('use_smooth',np.full(len(faces),smooth,dtype=bool))
    m.update()
    obj=bpy.data.objects.new(name,m)
    collection(group).objects.link(obj)
    return obj

def frame(s):
    f=s/step;i=math.floor(f);t=f-i;p=track[i%n];q=track[(i+1)%n]
    def at(k):return p[k]+(q[k]-p[k])*t
    a=p['a']+math.remainder(q['a']-p['a'],tau)*t
    return at('x'),at('y'),at('z'),a
def point(s,d=0,h=0):
    x,y,z,a=frame(s)
    return (x+d*cos(a),y+h,z+d*sin(a))

class Batch:
    def __init__(self):self.v=[];self.f=[];self.c=[]
    def add(self,vs,fs,col):
        start=len(self.v)
        self.v.extend(vs);self.f.extend(tuple(start+i for i in f) for f in fs)
        self.c.extend([rgb(col)]*len(vs))
    def quad(self,col,*v):self.add(v,[(0,1,2,3)],col)
    def box(self,col,origin,w,h,d,a=0):
        x,y,z=origin
        cs=cos(a);sn=sin(a)
        v=[(x+u*cs-t*sn,y+r,z+t*cs+u*sn) for r in [-h/2,h/2] for u,t in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
        self.add(v,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],col)
    def post(self,col,s,d,h,w,t,depth):
        self.box(col,point(s,d,h),w,t,depth,frame(s)[3])
    def strip(self,col,s,t,d,h,u,k):
        self.quad(col,point(s,d,h),point(s,u,k),point(t,u,k),point(t,d,h))
    def done(self,group,name,material='Alpine',smooth=False):
        if self.v:return mesh(group,name,material,self.v,self.f,self.c,smooth=smooth)

fontfile=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
font=bpy.data.fonts.load(str(fontfile)) if fontfile.exists() else None
def lettering(batch,label,col,s,d,h,w,t,slant=0):
    curve=bpy.data.curves.new('Type','FONT')
    curve.body=label;curve.resolution_u=3;curve.shear=slant
    if font:curve.font=font
    obj=bpy.data.objects.new('Lettering',curve);scene.collection.objects.link(obj)
    ev=obj.evaluated_get(bpy.context.evaluated_depsgraph_get());m=ev.to_mesh()
    arr=np.array([v.co[:] for v in m.vertices]);lo=arr.min(0);hi=arr.max(0)
    pts=[point(s,d+w*((x-lo[0])/(hi[0]-lo[0])-.5),h+t*((y-lo[1])/(hi[1]-lo[1])-.5)) for x,y,z in arr]
    batch.add(pts,[p.vertices[:] for p in m.polygons],col)
    ev.to_mesh_clear();bpy.data.objects.remove(obj,do_unlink=True);bpy.data.curves.remove(curve)
