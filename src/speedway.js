import * as T from 'three'
import {scene,tex,lit,oceanMaterial} from './scene'
import {loadProbes} from './lighting'
import {runway} from './physics'

export const speedway=new T.Group()
const spans=[],islands=[]
let sea
function tarmac(){
 const map=tex(1024,1024,(ctx,w,h)=>{
   const pixels=ctx.createImageData(w,h)
   let seed=3152
   const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
   for(let x=0;x<w;x++){
     const lane=Math.abs(x-w/2)%336
     const wear=Math.exp(-((lane-43)**2)/630)+Math.exp(-((lane-293)**2)/630)
     const base=78+random()*5-wear*15
     for(let y=0;y<h;y++){
       const i=(y*w+x)*4,v=base+52*(random()+random()-1)
       pixels.data[i]=v;pixels.data[i+1]=v;pixels.data[i+2]=v+5;pixels.data[i+3]=255
     }
   }
   ctx.putImageData(pixels,0,0)
   for(let i=0;i<460;i++){
     ctx.fillStyle=i%2?'#ffffff09':'#00000012'
     ctx.fillRect(random()*w,random()*h,random()*2,14+random()*265)
   }
   ctx.fillStyle='#24222a';ctx.fillRect(0,0,w,2)
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 return lit(0xffffff,{map,side:T.DoubleSide})
}
export function setupSpeedway(world,probes){
 loadProbes(probes,runway,96,48)
 const bridge=world.getObjectByName('Ponte'),isle=world.getObjectByName('Isola')
 world.traverse(o=>{
   if(!o.isMesh)return
   o.material=o.name==='Tarmac'?tarmac():lit(o.material.color,{side:T.DoubleSide})
   o.receiveShadow=true
   o.castShadow=o.name!=='Tarmac'&&o.parent===bridge
 })
 // Adjacent spans share geometry. Recycle only the most distant one.
 for(let i=-4;i<=4;i++){
   const span=bridge.clone()
   spans.push(span);speedway.add(span)
   const island=isle.clone()
   island.scale.set(i%2?-1.26:1,.85+.4*Math.sin(i*17),1.25)
   islands.push(island);speedway.add(island)
 }
 sea=new T.Mesh(new T.PlaneGeometry(6500,6500),oceanMaterial())
 sea.rotation.x=-Math.PI/2;sea.position.y=-13
 speedway.visible=false
 speedway.add(sea);scene.add(speedway)
}
export function moveSpeedway(c){
 sea.position.z=c.z
 const span=runway.length
 spans.forEach((o,i)=>{
   const center=runway.pylon+span*i
   o.position.z=-center-Math.round((c.s-center)/(span*spans.length))*span*spans.length
   const offset=340+i*680
   islands[i].position.z=-offset-Math.round((c.s-offset)/(680*islands.length))*680*islands.length
 })
}
