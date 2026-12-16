import {Vector3} from 'three'

// Link geometry runs from the origin to local -Z. Rebuild both endpoints
// in vehicle space, independent of the particular scene or mirror pass.
const axis=new Vector3(0,0,-1),delta=new Vector3(),end=new Vector3()
const rigs=new WeakMap()
function span(mesh,a,b,rest){
 delta.subVectors(b,a)
 mesh.position.copy(a)
 mesh.scale.z=delta.length()/rest
 mesh.quaternion.setFromUnitVectors(axis,delta.normalize())
}
function index(body){
 const root=body.parent,links=[]
 for(const o of root.children){
  const {axle,mount,joint,rest}=o.userData
  if(axle)links.push({o,base:new Vector3(...mount),tip:new Vector3(...joint),rest,
   carrier:root.getObjectByName('Upright'+axle)})
 }
 const rig={links}
 if(body.getObjectByName('Driver')){
  rig.steering=body.getObjectByName('Steering')
  rig.helmet=body.getObjectByName('Helmet')
  rig.tach=body.getObjectByName('TachNeedle')
  rig.speed=body.getObjectByName('SpeedNeedle')
  rig.arms=['L','R'].map((side,i)=>{
   const upper=body.getObjectByName('Sleeve'+side),lower=body.getObjectByName('Forearm'+side)
   const glove=body.getObjectByName('Glove'+side)
   const shoulder=upper.position.clone(),elbow=lower.position.clone()
   return {sign:i?1:-1,upper,lower,glove,shoulder,elbow,
     a:shoulder.distanceTo(elbow),b:elbow.distanceTo(glove.position)}
  })
 }
 rigs.set(body,rig)
 return rig
}
const bend=new Vector3()
export function poseRoadster(body,steer=0,ay=0){
 const {links,steering,helmet,arms}=rigs.get(body)||index(body)
 body.updateMatrix()
 for(const {o,base,tip,rest,carrier} of links){
  end.copy(tip).applyQuaternion(carrier.quaternion).add(carrier.position)
  o.position.copy(base).applyMatrix4(body.matrix)
  span(o,o.position,end,rest)
 }
 if(!arms)return
 // The two arms reach the moving rim with fixed upper/lower limb lengths.
 // The elbow bends down and slightly outward in the shoulder-to-hand plane.
 steering.rotation.z=-1.42*Math.tanh(steer*5.45)
 helmet.rotation.set(0,-.32*steer,-.008*ay)
 for(const {sign,upper,lower,glove,shoulder,elbow,a,b} of arms){
  const hand=glove.position.set(.146*sign,0,0).applyQuaternion(steering.quaternion).add(steering.position)
  glove.rotation.z=steering.rotation.z
  const d=delta.subVectors(hand,shoulder).length(),along=(a*a-b*b+d*d)/(2*d)
  delta.normalize()
  bend.set(sign*.24,-1,0)
  bend.addScaledVector(delta,-bend.dot(delta)).normalize()
  elbow.copy(shoulder).addScaledVector(delta,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
  span(upper,shoulder,elbow,a)
  span(lower,elbow,hand,b)
 }
}

// Independent steering angles keep both front wheels tangent to the
// turn circle. The cycle wings and brake carriers follow their uprights.
export function steerRoadster(model,c,v){
 const k=Math.tan(c.steer)/(v.front+v.rear)
 for(let i=0;i<2;i++){
  const wheel=model.wheels[i]
  model.calipers[i].rotation.y=wheel.rotation.y=-Math.atan2(Math.tan(c.steer),1-k*wheel.position.x)
 }
 poseRoadster(model.body,c.steer,c.ay)
 const rig=rigs.get(model.body)
 rig.helmet.visible=true
 rig.tach.rotation.z=2.27-4.54*Math.min(1,c.rpm/10000)
 rig.speed.rotation.z=2.27-4.54*Math.min(1,Math.hypot(c.u,c.v)*3.6/250)
}

// Driver's eye follows the sprung body. Keep the arms and steering wheel,
// hiding only the helmet that would otherwise surround the near plane.
export function driverCamera(root,camera){
 const body=root.getObjectByName('Coachwork')
 rigs.get(body).helmet.visible=false
 body.localToWorld(camera.position.set(-.285,.993,.523))
 body.getWorldQuaternion(camera.quaternion)
 camera.rotateX(-.168)
 camera.fov=75+Math.max(0,1-camera.aspect)*29
}
