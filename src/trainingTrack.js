import * as T from 'three'
import {at} from './physics'
import {asset} from './models'
import {trackFinish} from './lighting'

// Distances are relative to the start of the exercise, just like assess().
// The target line is always open. Only a stopping box has a closed end.
export function coneLayout(task){
 const cones=[]
 const add=(metres,offset)=>cones.push({metres,offset})
 const pair=(metres,offset)=>{add(metres,-offset);add(metres,offset)}
 for(const g of task.gates){
  // Scoring measures the car centre. Allow a metre on either side for the body.
  const half=g.width+1
  for(const side of [-1,1]){
   add(g.metres,g.offset+side*half)
   // The wider approach still needs room for the 53 cm base at the kerb.
   add(g.metres-3,g.offset+side*(half+.24))
  }
 }
 const end=task.metres
 if(task.zone){
  // Three abreast at each shoulder distinguish the braking cue from a gate.
  for(const d of [5.35,6.18,7.01])pair(task.brake,d)
  const n=Math.ceil(task.zone/3)
  pair(end,6)
  for(let i=0;i<=n;i++)pair(end+task.zone*i/n,6.9)
  for(let j=-4;j<=4;j++)add(end+task.zone,j*1.38)
 }else{
  // Short converging rows end in a double cone on each side of the finish.
  for(let i=0;i<=3;i++)pair(end-i*4,6.4+i*.25)
  pair(end,7.23)
 }
 return cones
}

let markers
export function clearMarkers(){
 if(!markers)return
 markers.removeFromParent()
 for(const batch of markers.children){
  batch.dispose()
  batch.material.dispose()
 }
 // Geometry belongs to the shared Trackside library, including on retries.
 markers=null
}
export function placeMarkers(task,scene){
 clearMarkers()
 const cones=coneLayout(task)
 markers=new T.Group()
 for(const name of ['ConeFoot','ConeBody','ConeBands']){
  const model=asset(name)
  const material=trackFinish(new T.MeshLambertMaterial({color:model.material.color}))
  const batch=new T.InstancedMesh(model.geometry,material,cones.length)
  batch.castShadow=batch.receiveShadow=true
  markers.add(batch)
 }
 const pose=new T.Object3D()
 cones.forEach(({metres,offset},i)=>{
  const p=at(task.start+metres,offset)
  pose.position.set(p.x,p.y,p.z)
  pose.rotation.set(p.grade,-p.a,0,'YXZ')
  pose.updateMatrix()
  for(const batch of markers.children)batch.setMatrixAt(i,pose.matrix)
 })
 scene.add(markers)
}
