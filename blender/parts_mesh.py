"""Small mesh utilities for the APEX prop libraries. Metres, +Y forward, Z up."""
from pathlib import Path
from math import sin,cos,pi,tau
import bpy
import bmesh
from mathutils import Vector, Matrix

base=Path(__file__).resolve().parents[1]
sides=(-1,1)
def seq(a,b,n):return [a+(b-a)*i/n for i in range(n+1)]
def rotate(a):return Matrix.Rotation(a,3,'Z')
def reset(title):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    s=bpy.context.scene
    s.name='APEX GARAGE | '+title
    s.unit_settings.system='METRIC'
    s.view_settings.view_transform='AgX'
    s.world=bpy.data.worlds.new('Studio');s.world.color=(.14,.18,.24)
    return s
def collection(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c
def mount(name,col,position=(0,0,0),parent=None):
    o=bpy.data.objects.new(name,None);col.objects.link(o)
    o.empty_display_size=.15;o.location=position;o.parent=parent
    return o
def mat(name,color,metal=0,rough=.37,emit=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.use_backface_culling=False
    bs=m.node_tree.nodes.get('Principled BSDF')
    rgba=tuple((int(color[j:j+2],16)/255)**2.2 for j in (0,2,4))+(1,)
    m.diffuse_color=bs.inputs['Base Color'].default_value=rgba
    bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
    if emit:
        bs.inputs['Emission Color'].default_value=rgba
        bs.inputs['Emission Strength'].default_value=emit
    return m
def aim(position,target):return (Vector(target)-Vector(position)).to_track_quat('-Z','Y')
def view(pos,target,distance):
    for screen in bpy.data.screens:
        for a in screen.areas:
            if a.type=='VIEW_3D':
                space=a.spaces.active;space.overlay.show_overlays=False
                space.shading.color_type='MATERIAL';space.shading.show_cavity=True
                space.region_3d.view_distance=distance;space.region_3d.view_location=target
                space.region_3d.view_rotation=aim(pos,target)
def append_car(f,root):
    with bpy.data.libraries.load(str(base/'blender'/f),link=False) as (src,dst):
        dst.collections=[name for name in src.collections if name.startswith('01 ')]
    c=dst.collections[0]
    bpy.context.scene.collection.children.link(c)
    return c,next(o for o in c.objects if o.name==root)
def save(name):
    bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender'/(name+'.blend')),compress=True)
def export(name,selected):
    bpy.ops.object.select_all(action='DESELECT')
    for o in selected:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(base/'assets/models'/(name+'.glb')),export_format='GLB',
        use_selection=True,export_extras=True,export_animations=False,export_cameras=False,
        export_lights=False,export_yup=True,export_skins=False,export_morph=False)
def text_mesh(name,word,c,m,pos,width,height,parent=None,shear=.12):
    f=bpy.data.curves.new(name,'FONT')
    f.body=word;f.align_x='CENTER';f.align_y='CENTER';f.shear=shear;f.resolution_u=4
    path=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
    if path.exists():f.font=bpy.data.fonts.load(str(path),check_existing=True)
    o=bpy.data.objects.new(name,f);c.objects.link(o)
    d=bpy.context.evaluated_depsgraph_get()
    mesh=bpy.data.meshes.new_from_object(o.evaluated_get(d))
    bpy.data.objects.remove(o,do_unlink=True);bpy.data.curves.remove(f)
    mesh.materials.append(m)
    lo,hi=[[fn(v.co[k] for v in mesh.vertices) for k in (0,1)] for fn in (min,max)]
    for v in mesh.vertices:
        x,y=v.co.xy
        v.co=(width*((x-lo[0])/(hi[0]-lo[0])-.5),0,height*((y-lo[1])/(hi[1]-lo[1])-.5))
    o=bpy.data.objects.new(name,mesh);c.objects.link(o);o.parent=parent;o.location=pos
    return o

class Mesh:
    def __init__(self):
        self.verts=[];self.faces=[];self.smooth=[];self.uv=[]
    def face(self,points,smooth=False,uv=None):
        k=len(self.verts);self.verts.extend(points)
        self.faces.append(tuple(range(k,k+len(points))))
        self.smooth.append(smooth)
        if uv:self.uv.extend(uv)
    def grid(self,rows,loop=False,smooth=True,reverse=False):
        start=len(self.verts);w=len(rows[0])
        for r in rows:self.verts.extend(r)
        for j in range(len(rows)-1):
            for i in range(w if loop else w-1):
                a=start+j*w+i;b=start+j*w+(i+1)%w
                f=(a,b,b+w,a+w)
                self.faces.append(f[::-1] if reverse else f);self.smooth.append(smooth)
    def box(self,p,size,r=None):
        x,y,z=[a/2 for a in size]
        points=[]
        for h in [-z,z]:
            for u,v in [(-x,-y),(x,-y),(x,y),(-x,y)]:
                t=Vector((u,v,h));points.append(Vector(p)+(r@t if r else t))
        for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            self.face([points[i] for i in f])
    def beam(self,a,b,width,depth=None):
        t=Vector(b)-Vector(a)
        self.box((Vector(a)+Vector(b))*.5,(width,depth or width,t.length),t.to_track_quat('Z','Y'))
    def tube(self,a,b,r,n=16,open_ends=False):
        v=(Vector(b)-Vector(a)).normalized()
        u=v.orthogonal().normalized();w=v.cross(u)
        rows=[[Vector(center)+r*(cos(i*tau/n)*u+sin(i*tau/n)*w) for i in range(n)] for center in (a,b)]
        self.grid(rows,True)
        if not open_ends:
            self.face(rows[0][::-1]);self.face(rows[1])
    def torus(self,p,axis,r,minor,n=40,k=7):
        a=Vector(axis).normalized();u=a.orthogonal().normalized();v=a.cross(u)
        self.grid([[Vector(p)+(r+minor*cos(phi))*(cos(t)*u+sin(t)*v)+minor*sin(phi)*a
                    for t in seq(0,tau,n)[:-1]] for phi in seq(0,tau,k)],True)
    def obj(self,name,col,material,parent=None,location=(0,0,0),bevel=0):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts,[],self.faces);mesh.materials.append(material)
        for f,s in zip(mesh.polygons,self.smooth):f.use_smooth=s
        if self.uv:
            assert len(mesh.loops)==len(self.uv)
            layer=mesh.uv_layers.new()
            for item,coord in zip(layer.data,self.uv):item.uv=coord
        if bevel:
            bm=bmesh.new();bm.from_mesh(mesh)
            bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00001)
            bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bevel,segments=2,affect='EDGES',clamp_overlap=True)
            bm.to_mesh(mesh);bm.free()
        mesh.update()
        o=bpy.data.objects.new(name,mesh);col.objects.link(o)
        o.parent=parent;o.location=location
        return o
