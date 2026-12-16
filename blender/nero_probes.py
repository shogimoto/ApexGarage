"""Bake route panoramas and ray-test the drivable corridor. Open the matching circuit in Blender first."""
import bpy, math, sys, json, subprocess
import numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
base=Path(__file__).resolve().parents[1]
route={'CostaSol-Vmax':'vmax','PassoNero':'nero','NeoTokyo':'tokyo','SilverValley':'silver','RedCanyon':'canyon','Schwarzwaldring':'wald'}[Path(bpy.data.filepath).stem]
city=route=='tokyo'
if route=='vmax':
    data=dict(step=4,track=[dict(x=0,y=0,z=192-j*4,a=0) for j in range(96)])
else:
    data=json.loads(subprocess.check_output(['node',str(base/'tools/route.cjs'),route],cwd=base))
track=data['track'];step=data['step']
# Reuse triangulation of linked spruces and chalets. Keep geometry in Blender coordinates.
cache={}
vertices=[];polys=[];colors=[];part=[]
for obj in bpy.context.scene.objects:
    if obj.type!='MESH':continue
    m=obj.data
    if m not in cache:
        m.calc_loop_triangles()
        pts=np.empty((len(m.vertices),3),'f');m.vertices.foreach_get('co',pts.ravel())
        faces=np.empty((len(m.loop_triangles),3),'i');m.loop_triangles.foreach_get('vertices',faces.ravel())
        if m.color_attributes:
            col=np.empty((len(m.vertices),4),'f');m.color_attributes['Col'].data.foreach_get('color',col.ravel())
            col=col[faces[:,0],:3]
        else:col=np.tile(m.materials[0].diffuse_color[:3],(len(faces),1))
        if m.materials[0].name=='Bore':col*=.28
        cache[m]=(pts,faces,np.clip(np.round(col**.4545*30)*8,0,255).astype('uint8').tolist())
    pts,faces,col=cache[m]
    transform=np.asarray(obj.matrix_world)
    geom=pts@transform[:3,:3].T+transform[:3,3]
    for shift in ((-384,0,384) if route=='vmax' else (0,)):
        polys.extend((faces+len(vertices)).tolist());vertices.extend((geom+[0,shift,0]).tolist())
        colors.extend(col);part.extend([obj.name]*len(faces))
print('Faces',len(polys),flush=True)
bvh=BVHTree.FromPolygons(vertices,polys,all_triangles=True)
del vertices,polys
down=Vector((0,0,-1))
errors=[]
for i,p in enumerate(track):
    for d in (-10,-8,-6,-3,0,3,6,8,10):
        hit,normal,t,gap=bvh.ray_cast(Vector((p['x']+d*math.cos(p['a']),-p['z']-d*math.sin(p['a']),p['y']+4.4)),down,6)
        if t==None or gap<4.2 or gap>4.5:errors.append((round(i*step),d,part[t] if t!=None else 'missing',round(gap or 0,2)))
print('Clearance errors',len(errors),errors[:12],flush=True)
assert not errors
if '--check' in sys.argv:sys.exit(0)
W,H,N=96,48,(96 if route=='vmax' else 192)
dirs=[]
for y in range(H):
    elev=((y+.5)/H-.5)*math.pi
    for x in range(W):
        az=((x+.5)/W-.5)*math.tau
        dirs.append(Vector((math.cos(az)*math.cos(elev),-math.sin(az)*math.cos(elev),math.sin(elev))))
with (base/f'assets/{route}-probes.bin').open('wb') as out:
    for j in range(N):
        f=j*len(track)/N;k=int(f)
        p,q=track[k],track[(k+1)%len(track)]
        x,y,z=[p[c]+(q[c]-p[c])*(f-k) for c in ('x','y','z')]
        origin=Vector((x,-z,y+1.3));tex=np.zeros((W*H,4),'uint8')
        for k,d in enumerate(dirs):
            hit,normal,t,distance=bvh.ray_cast(origin,d,2600.)
            if t==None:continue
            alpha=round(31*math.exp(-max(0,distance-270)*.00068))/31
            shade=.71+.25*abs(normal.z)+.1*normal.y-.104*normal.x
            if 'Luminaire' in part[t]:shade=1.1
            if city:
                if part[t].startswith('Tower'):
                    # Resolve office rows on the facade without baking a separate window texture.
                    row=math.floor(hit.z/3.5)
                    slot=math.floor((hit.x+hit.y)/2.6)
                    lit=math.sin(row*71+slot*8.3+math.floor(hit.x/25))>.22
                    shade=2.35 if lit else .32
                elif part[t].startswith(('Neon','Ads','Ribbon')):shade=1.35
                else:shade*=.66
            tex[k,:3]=[min(255,round(v*shade*alpha/8)*8) for v in colors[t]]
            tex[k,3]=round(alpha*255)
        tex.tofile(out)
        if j%48==0:print('Probes',j,flush=True)
