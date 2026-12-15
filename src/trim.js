import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Fit geometry in the local frames of the Blender body and the four hubs.
// The showroom copies the same meshes, including the mirrored display car.
export function makeTrim({body,wheels},id,materials){
 const v8=id==='orsini',r6=id==='kairo'
 function add(parent,kit,finish,geometry){
   const mesh=new T.Mesh(geometry,materials[finish])
   mesh.userData={kit,finish}
   mesh.castShadow=mesh.receiveShadow=true
   mesh.visible=false
   parent.add(mesh)
 }
 function slab(x,y,z,w,h,d,pitch=0){
   return new T.BoxGeometry(w,h,d).rotateX(pitch).translate(x,y,z)
 }
 const front=v8?-2.36:r6?-2.37:-2.26,rear=v8?2.36:r6?2.31:2.22
 const lip=[slab(0,.097,front,1.49,.051,.23)]
 const floor=[slab(0,.145,rear-.025,1.65,.062,.27,-.11)]
 const wing=[slab(0,1.373,rear-.134,2.1,.062,.301,-.14)]
 for(const k of [-1,1]){
   lip.push(slab(0,0,0,.4,.051,.23).rotateY(-k*.35).translate(.89*k,.097,front+.066),
    slab(k*1.03,.162,front+.11,.026,.153,.245,.14))
   wing.push(slab(k*1.039,1.37,rear-.134,.031,.192,.362,-.13),
    slab(k*.55,1.136,rear-.16,.053,.46,.106,.23))
 }
 for(let i=-3;i<=3;i++)floor.push(slab(i*.237,.116,rear+.049,.028,.115,.26,-.27))
 add(body,'splitter','Carbon',mergeGeometries(lip))
 add(body,'floor','Graphite',mergeGeometries(floor))
 add(body,'wing','Carbon',mergeGeometries(wing))
 add(body,'wing','Champagne',slab(0,1.398,rear+.017,2.06,.018,.021))
 const spokes=[]
 for(let j=0;j<10;j++){
   const a=j*Math.PI/5
   spokes.push(slab(0,.131,0,.024,.218,.019).rotateX(a))
 }
 const wheel=mergeGeometries([...spokes,
  new T.CylinderGeometry(.057,.057,.044,16).rotateZ(Math.PI/2),
  new T.TorusGeometry(.244,.015,8,40).rotateY(Math.PI/2)])
 for(const hub of wheels){
   hub.traverse(o=>{
    if(o.isMesh&&['Polished','Champagne','Titanium'].includes(o.userData.finish))o.userData.stockRim=true
   })
   const side=Math.sign(hub.position.x)
   add(hub,'rims','Champagne',wheel.clone().translate(side*(v8?.166:r6?.158:.18),0,0))
   add(body,'ceramic','Champagne',slab(hub.position.x+side*.122,.35,hub.position.z+.14,.044,.197,.09))
 }
}
export function fitTrim(model,build){
 model.traverse(o=>{
  if(o.name==='DeckSpoiler')o.visible=!build.parts.includes('wing')
  if(o.name==='Coachwork')o.position.y=-build.drop
  if(o.userData.kit)o.visible=build.parts.includes(o.userData.kit)
  if(o.userData.stockRim)o.visible=!build.parts.includes('rims')
 })
}
