import * as T from 'three'
import {at} from './physics'
import {scene,tex} from './scene'

// Temporary markers belong to the exercise. Build their footprints from
// the road samples so that even a stopping box follows changes of grade.
let markers
const arches=[]
export function highlightGate(passed){
 arches.forEach((arch,i)=>{
  arch.visible=i>=passed
  arch.material.opacity=i===passed?1:.43
 })
}
export function clearMarkers(){
 if(!markers)return
 arches.length=0
 scene.remove(markers)
 const materials=new Set(),shapes=new Set()
 markers.traverse(o=>{
  if(o.isMesh){materials.add(o.material);shapes.add(o.geometry)}
 })
 for(const g of shapes)g.dispose()
 for(const m of materials){m.map?.dispose();m.dispose()}
 markers=null
}
export function placeMarkers(task){
 clearMarkers()
 markers=new T.Group()
 scene.add(markers)
 const mint=0x40f9d1,yellow=0xffd323,ink=0x091932,white=0xfaffff,red=0xff482a
 const solid=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
 const box=new T.BoxGeometry(1,1,1)
 function put(geometry,material,parent=markers){
  const obj=new T.Mesh(geometry,material)
  parent.add(obj)
  return obj
 }
 function frame(s,d){
  const p=at(task.start+s,d)
  const group=new T.Group()
  group.position.set(p.x,p.y,p.z)
  group.rotation.y=-p.a
  markers.add(group)
  return group
 }
 const cone=new T.Group()
 const base=put(box,solid(ink),cone)
 base.scale.set(.59,.085,.59);base.position.y=.045
 for(let i=0;i<5;i++){
  const section=put(new T.CylinderGeometry(.194-.035*i,.229-.035*i,.17,12),
   solid(i%2?white:0xff5818),cone)
  section.position.y=.17+i*.17
 }
 const flags=new Map()
 function flag(s,d,text,color,width=1.36){
  if(!flags.has(text)){
   const map=tex(256,128,g=>{
    g.fillStyle='#06162b';g.fillRect(0,0,256,128)
    g.fillStyle='#'+color.toString(16).padStart(6,'0')
    g.fillRect(0,113,256,15)
    g.textAlign='center';g.textBaseline='middle'
    g.font='italic 800 76px barlow-condensed';g.fillText(text,128,58,231)
   })
   flags.set(text,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  }
  const stand=frame(s,d),post=put(box,solid(ink),stand)
  post.position.y=1.1;post.scale.set(.09,2.2,.09)
  put(new T.PlaneGeometry(width,width/2),flags.get(text),stand).position.y=2.27
  const stripe=put(box,solid(color),stand)
  stripe.position.set(0,.98,.05);stripe.scale.set(.081,1.67,.02)
 }
 const verts=[],colors=[]
 function surface(s,e,a,b,c){
  const col=new T.Color(c)
  let prev=null
  const steps=Math.max(1,Math.ceil((e-s)/1.2))
  for(let i=0;i<=steps;i++){
   const row=[a,b].map(d=>at(task.start+s+(e-s)*i/steps,d,.039))
   if(prev)for(const p of [prev[0],row[0],prev[1],row[0],row[1],prev[1]]){
    verts.push(p.x,p.y,p.z)
    colors.push(col.r,col.g,col.b)
   }
   prev=row
  }
 }
 // The active goal is readable before the cones come into focus. Keep
 // the centre transparent and let the terrain occlude distant gates.
 function arch(g,index,w){
  const map=tex(512,320,ctx=>{
   const gradient=ctx.createLinearGradient(0,0,0,320)
   gradient.addColorStop(0,'#1cfbd333');gradient.addColorStop(.8,'#1cfbd309');gradient.addColorStop(1,'#1cfbd364')
   ctx.fillStyle=gradient;ctx.fillRect(22,56,468,264)
   ctx.lineJoin='round'
   for(let i=0;i<2;i++){
    ctx.save()
    if(i){ctx.translate(512,0);ctx.scale(-1,1)}
    ctx.beginPath();ctx.moveTo(20,320);ctx.lineTo(20,97);ctx.lineTo(52,56);ctx.lineTo(256,56)
    ctx.strokeStyle='#032131';ctx.lineWidth=22;ctx.stroke()
    ctx.strokeStyle='#55ffe2';ctx.lineWidth=13;ctx.stroke()
    for(const n of [0,38]){
     ctx.beginPath();ctx.moveTo(42+n,135);ctx.lineTo(69+n,168);ctx.lineTo(42+n,201)
     ctx.strokeStyle='#072335';ctx.lineWidth=24;ctx.stroke()
     ctx.strokeStyle='#5affe6';ctx.lineWidth=13;ctx.stroke()
    }
    ctx.restore()
   }
   ctx.fillStyle='#061727';ctx.fillRect(151,6,210,88)
   ctx.fillStyle='#70ffe5';ctx.fillRect(151,6,210,7)
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='italic 800 59px barlow-condensed';ctx.fillText('TOR '+(index+1),256,53)
  })
  const panel=put(new T.PlaneGeometry(2*w*512/472,5.66),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),frame(g.metres,g.offset))
  panel.position.y=2.83
  arches.push(panel)
 }
 let previous={metres:0,offset:0}
 for(const [i,g] of task.gates.entries()){
  // A dotted line suggests the rhythm without steering the vehicle.
  const span=g.metres-previous.metres
  for(let m=6;m<span-4;m+=6){
   const d=previous.offset+(g.offset-previous.offset)*(.5-.5*Math.cos(Math.PI*m/span))
   const s=previous.metres+m
   surface(s,s+1.85,d-.17,d+.17,mint)
  }
  previous=g
  const w=g.width+1
  arch(g,i,w)
  surface(g.metres-.38,g.metres+.38,g.offset-w,g.offset+w,mint)
  for(const sign of [-1,1]){
   const d=g.offset+sign*w
   frame(g.metres,d).add(cone.clone())
   for(let j=0;j<3;j++){
    const a=d-sign*.27
    surface(g.metres-10+j*3,g.metres-8+j*3,a-.13,a+.13,mint)
   }
  }
 }
 highlightGate(0)
 const end=task.metres
 if(task.zone){
  const far=end+task.zone
  surface(end,far,-7,7,0x088364)
  surface(end,end+.65,-7,7,mint)
  surface(far-.65,far,-7,7,mint)
  for(let i=0;i<3;i++)surface(task.brake-5+i*2.5,task.brake-4.3+i*2.5,-7,7,red)
  for(const side of [-1,1]){
   flag(task.brake,side*7.9,'LT / S',red,2.4)
   flag(far,side*7.7,'STOP',mint,2.5)
   for(let j=0;j<=4;j++)frame(end+task.zone*j/4,side*7.2).add(cone.clone())
   surface(end,far,side*6.59,side*7,mint)
  }
 }else{
  for(const side of [-1,1]){
   flag(end,side*7.68,'ZIEL',yellow,2.32)
   for(let j=1;j<=4;j++)frame(end-j*4,side*7.05).add(cone.clone())
  }
  for(let i=0;i<24;i++)for(let j=0;j<3;j++){
   surface(end+j*.59,end+(j+1)*.59,-7+i*14/24,-7+(i+1)*14/24,(i+j)%2?ink:white)
  }
  surface(end-.35,end,-7,7,yellow)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 put(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
}
