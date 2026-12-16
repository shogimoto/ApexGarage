import {poseAero,stowed} from './aero'
import {poseRoadster} from './roadster'
import * as T from 'three'

// Fitments.glb contains model-specific aero sets and a common wheel
// library. Collection offsets in the .blend are for inspection only.
export function makeTrim(model,id,materials,library){
 const {body,wheels}=model
 function attach(source,parent,side=1){
   const finish=source.material.name,kit=source.userData.slot
   if(!materials[finish])throw Error('Anbauteil · '+finish)
   const mesh=new T.Mesh(source.geometry,materials[finish])
   mesh.name=source.name
   mesh.userData={kit,finish}
   mesh.castShadow=mesh.receiveShadow=true
   mesh.visible=false
   mesh.scale.x=side
   const exposed=(id==='briston'||id==='luma')&&source.userData.vehicle==='hub'
   if(exposed)mesh.scale.x*=(id==='luma'?.104:parent.position.z<0?.103:.12)/.141
   if(exposed||kit==='sport'||kit==='rain'||kit==='slick'){
     const radius=parent.position.y/.352
     mesh.scale.y=mesh.scale.z=radius
     if(id==='velora')mesh.scale.x*=1.067
   }
   parent.add(mesh)
 }
 model.root.traverse(o=>{
   if(/^(Bremse|Caliper)/.test(o.name))o.userData.stockBrake=true
 })
 model.calipers=wheels.map((hub,i)=>{
   hub.traverse(o=>{
     if(!o.isMesh)return
     const m=o.userData.finish
     if(['Polished','Champagne','Titanium'].includes(m))o.userData.stockRim=true
     if(m==='Rubber'||m==='Blackout')o.userData.stockTyre=true
     if(m===(id==='velora'?'Graphite':'Gunmetal'))o.userData.stockBrake=true
   })
   // The caliper follows steering, but does not spin with the disc or
   // move with the sprung body when a lower suspension is installed.
   const carrier=model.root.getObjectByName('Upright'+['FL','FR','RL','RR'][i])
   if(carrier)return carrier
   const upright=new T.Group()
   upright.name='WheelCarrier';upright.position.copy(hub.position)
   model.root.add(upright)
   return upright
 })
 library.traverse(o=>{
   if(!o.isMesh)return
   const {vehicle,slot}=o.userData
   if(vehicle===id)attach(o,id==='veloce'&&slot==='wing'?body.getObjectByName('WingPivot'):body)
   if(vehicle!=='hub')return
   const brake=slot==='ceramic'&&o.material.name==='Ceramic'
   wheels.forEach((hub,i)=>attach(o,brake?model.calipers[i]:hub,Math.sign(hub.position.x)))
 })
}
export function fitTrim(model,build){
 const parts=build.parts
 const tyres=parts.some(key=>['sport','rain','slick'].includes(key))
 model.traverse(o=>{
  if(o.name==='DeckSpoiler')o.visible=!parts.includes('wing')
  if(o.name==='Coachwork'){
   o.position.y=-build.drop
   if(build.id==='briston')poseRoadster(o)
   if(build.id==='veloce')poseAero(o,stowed())
  }
  if(o.userData.kit)o.visible=parts.includes(o.userData.kit)
  if(o.userData.stockRim)o.visible=!parts.includes('rims')
  if(o.userData.stockBrake)o.visible=!parts.includes('ceramic')
  if(o.userData.stockTyre)o.visible=!tyres
 })
}
