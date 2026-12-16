import {setupSpeedway,speedway,moveSpeedway} from './speedway'
import {poseAero} from './aero'
import {steerRoadster} from './roadster'
import {makeTrim,fitTrim} from './trim'
import {architecture} from './architecture'
import {wake,updateWake} from './drift'
import {recordTraces} from './traces'
import {shadeRoots} from './grove.js'
import {drivers,race,player} from './race'
import * as T from 'three'
import {scene,tex,basic,lit,initSky} from './scene'
import {sin,cos,PI,car,abs,clamp,vehicle,courses,useCourse} from './physics'
import {reflectionSet,loadProbes,selectLighting,finishMaterial,trackFinish} from './lighting'
const local=reflectionSet(),metal=(color,r)=>finishMaterial(color,r,local)
const bodyMat=metal(0xff3a0c,-1)
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {roadMaterial,oceanMaterial,mountains,grove,paving} from './scene'
import {localStone,softenStone} from './ranges'
const materials={
 Mint:metal(0x16cfbc,-1),Plum:metal(0x9244ee,-1),Giallo:metal(0xffce08,-1),Verde:lit(0x059666),Rosso:metal(0xf01f0b,.134),
 Kurenai:metal(0xe50d48,-1),Jade:metal(0x008963,-1),RacingGold:metal(0xffba16,.116),Saddle:lit(0xad5026,{side:T.DoubleSide}),
 Piping:lit(0xf5bc70),Brightwork:metal(0xd4d8d5,.55),Rubber:lit(0x191b21,{side:T.DoubleSide}),
 SpeedGlass:lit(0x9ac9df,{transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}),
 Ceramic:metal(0xe53b15,.22),Oxide:metal(0x5469ce,.32),GoldStripe:lit(0xeab646),
 WhiteStripe:lit(0xf6f1dc),AquaStripe:lit(0x43cacc),
 Solar:metal(0xff951a,-1),S92Red:metal(0xff4017,.19),Weave:metal(0x282e37,.085),
 Indigo:metal(0x3a50ed,-1),Titanium:metal(0x627289,.36),Crystal:metal(0xa0c0dc,.51),
 Azzurro:metal(0x0085ce,-1),Champagne:metal(0xd09951,.22),Ivory:metal(0xfaf6e7,-1),Amber:basic(0xff9a27),
 Architecture:architecture(facadeImage),Vermilion:bodyMat,
 Graphite:metal(0x262831,.09), Carbon:metal(0x11151c,.05), Blackout:lit(0x090b0f,{side:T.DoubleSide}),
 Polished:metal(0xc5c9ca,.51),Smoked:metal(0x06121d,.295),Gunmetal:metal(0x4f535d,.26),
 Brake:basic(0xff6047),Ruby:basic(0xd4050c),Daylight:basic(0xffffff),
 Asphalt:roadMaterial(),Mediterranean:oceanMaterial(),
 Limestone:localStone(trackFinish(lit(0xffffff,{vertexColors:true,side:T.DoubleSide}))),
 Tint:trackFinish(lit(0xffffff,{vertexColors:true,side:T.DoubleSide}))
}
import {installMirrors,initBezel} from './mirrors'
materials.Polished.userData.mirrorGlass=true
export let root
let body
let wheels=[],calipers=[]
export const garage={}
export function switchCar(id){
 const selected=garage[id]
 if(!selected)throw Error('Modell fehlt')
 for(const obj of Object.values(garage))obj.root.visible=obj===selected
 root=selected.root;body=selected.body;wheels=selected.wheels;calipers=selected.calipers
 for(const o of calipers)o.rotation.y=0
 for(const o of wheels)o.rotation.set(0,0,0,'YXZ')
 fitTrim(root,vehicle)
 installMirrors(root)
}
function register(root,id){
 const body=root.getObjectByName('Coachwork'),wheels=[]
 for(const suffix of ['FL','FR','RL','RR']){
   const w=root.getObjectByName('Wheel'+suffix)
   if(!w)throw Error('Rad '+suffix)
   w.rotation.order='YXZ'
   wheels.push(w)
 }
 root.traverse(o=>{if(o.isMesh)o.userData.finish=o.material.name})
 garage[id]={root,body,wheels}
}
export const bodyFinish={velora:'Vermilion',orsini:'Azzurro',kairo:'Indigo',falken:'Solar',briston:'Jade',akari:'Kurenai',veloce:'Giallo',venom:'Plum',luma:'Mint'}
export function setBodyColour(id,colour){
 materials[bodyFinish[id]].color.set(colour)
}
import {unpack,loadModel,asset} from './models'
import {dressAlps} from './alpine'
import {dressSilver} from './silver'
import {dressForest} from './forest'
import {dressCanyon} from './canyon'
import {dressTokyo} from './tokyo'
let coast
const worlds={
 wald:{model:'schwarzwaldring',dress:dressForest},
 silver:{model:'silver-valley',dress:dressSilver},
 canyon:{model:'red-canyon',dress:dressCanyon},
 nero:{model:'passo-nero',dress:dressAlps},
 tokyo:{model:'neo-tokyo',dress:dressTokyo}
}
export const loaded=id=>id==='costa'||!!worlds[id]?.scene
export function ensureWorld(id){
 const world=worlds[id]
 if(!world)return Promise.resolve()
 if(!world.loading){
  world.loading=Promise.all([unpack(world.model),unpack(id+'-panoramas')]).then(async ([file,probes])=>{
   const asset=await new GLTFLoader().parseAsync(file,'')
   world.dress(asset.scene)
   loadProbes(probes,courses.find(c=>c.id===id),96,48)
   world.scene=asset.scene
   world.scene.visible=false
   scene.add(world.scene)
  })
 }
 return world.loading
}
export function selectWorld(id){
 useCourse(id)
 speedway.visible=id==='vmax'
 coast.visible=id==='costa'
 for(const [key,world] of Object.entries(worlds))if(world.scene)world.scene.visible=id===key
 selectLighting()
}
export function gridVisible(visible){
 if(!visible)wake.visible=false
 for(const {group} of gridModels)group.visible=visible
}
export async function loadBlender(){
 initSky();initBezel()
 const [world,panoramas,velora,orsini,kairo,falken,briston,akari,veloce,venom,luma,kit,strada,bridgeShots]=await Promise.all([
   loadModel('costa-sol'),unpack('panoramas'),loadModel('velora'),loadModel('orsini'),loadModel('kairo'),loadModel('falken'),loadModel('briston'),loadModel('akari'),loadModel('veloce'),loadModel('venom'),loadModel('luma'),loadModel('fitments'),loadModel('strada'),unpack('vmax-panoramas')])
 setupSpeedway(strada,bridgeShots)
 loadProbes(panoramas,courses[0]);selectLighting()
 // The original, untuned Velora in Costa Sol supplies the shared race grid.
 // The player version has a removable wing and a separate Blender source.
 const template=world.getObjectByName('Velora')
 const gridBody=template.getObjectByName('Coachwork')
 const gridHubs=['FL','FR','RL','RR'].map(s=>template.getObjectByName('Wheel'+s))
 world.add(velora,orsini,kairo,falken,briston,akari,veloce,venom,luma)
 register(luma.getObjectByName('Luma'),'luma')
 register(venom.getObjectByName('Venom'),'venom')
 garage.venom.pulley=venom.getObjectByName('DrivePulley')
 garage.venom.plates=venom.getObjectByName('IntakePlates')
 register(velora.getObjectByName('Velora'),'velora')
 register(world.getObjectByName('Orsini'),'orsini')
 register(world.getObjectByName('Kairo'),'kairo')
 register(falken.getObjectByName('Falken'),'falken')
 register(veloce.getObjectByName('Veloce'),'veloce')
 register(akari.getObjectByName('Akari'),'akari')
 register(briston.getObjectByName('Briston'),'briston')
 ;({root,body,wheels}=garage.velora)
 world.traverse(o=>{
   if(!o.isMesh)return
   const src=o.material,tag=src.name
   if(!materials[tag])materials[tag]=lit(src.color,{side:T.DoubleSide})
   if(o.name==='Starting_grid')o.visible=false
   if(o.name==='Shoulder')o.material=paving.edge
   else if(/^(Pino|Cipresso|Mastic|Phoenix)/.test(o.name)){
     o.material=grove.material
     o.customDepthMaterial=grove.depth
   }else if(o.name.startsWith("Limestone")){
     softenStone(o.geometry)
     o.material=materials.Limestone
   }else o.material=o.name.startsWith("Range_")?mountains:materials[tag]
   if(o.isInstancedMesh)o.computeBoundingSphere()
   o.receiveShadow=!/Range|Mediterranean|Meadow/.test(o.name)
   o.castShadow=tag!=='SpeedGlass'&&!/Range|Meadow|Coast_water|Shoulder|CostaSol_Road|Starting_grid|Riviera|Casa|Limestone/.test(o.name)
 })
 const shadow=tex(192,336,(g,w,h)=>{
    // Soft chassis occlusion with a tighter contact patch beneath each tyre.
    const pixels=g.createImageData(w,h)
    for(let i=0;i<w*h;i++){
      const x=Math.abs(((i%w+.5)/w-.5)*3.5),z=Math.abs(((Math.floor(i/w)+.5)/h-.5)*6.125)
      const dx=Math.max(0,x-.71),dz=Math.max(0,z-1.82)
      const soft=Math.exp(-4.3*dx*dx-2.9*dz*dz)
      const inner=Math.exp(-25*dx*dx-13*dz*dz)
      const tire=Math.exp(-23*(x-.85)**2-12*(z-1.35)**2)
      pixels.data[i*4+3]=255*Math.min(.965,.48*soft+.36*inner+.44*tire)
    }
    g.putImageData(pixels,0,0)
 })
 const blobShadow=new T.Mesh(asset('Contact').geometry,basic(0x000000,{map:shadow,transparent:true,opacity:1,depthWrite:false}))
 blobShadow.position.y=.045;root.add(blobShadow)
 for(const model of Object.values(garage))if(model.root!==root){
  const contact=blobShadow.clone()
  if(model===garage.venom)contact.scale.set(1.05,1,1.108)
  if(model===garage.briston)contact.scale.set(.868,1,.787)
  model.root.add(contact)
 }
 shadeRoots(world)
 coast=world
 scene.add(world,wake,...Object.values(garage).map(model=>model.root))
 buildGrid(blobShadow,gridBody,gridHubs)
 template.removeFromParent()
 for(const [id,model] of Object.entries(garage))makeTrim(model,id,materials,kit)
 switchCar(vehicle.id)
}
// Tilt the full wheel assembly onto the road plane, including when
// the driver slides sideways on a slope. Body roll remains independent.
function align(group,car){
 const offset=car.yaw-car.a,slope=Math.tan(car.grade)
 const pitch=Math.atan(slope*cos(offset))
 const roll=Math.atan(-slope*sin(offset)*cos(pitch))
 group.rotation.set(pitch,-car.yaw,roll,'YXZ')
}
export function updateCar(dt){
 updateGrid(dt)
 const c=car
 recordTraces(c,race.me)
 updateWake(c,race.me,dt)
 if(speedway.visible)moveSpeedway(c)
 local.move(c.s)
 root.position.set(c.x,c.y+c.bump*.26,c.z)
 align(root,c)
 body.rotation.set(c.tilt-root.rotation.x,0,c.roll,'YXZ')
 body.position.y=c.bump-vehicle.drop
 for(let i=0;i<4;i++){
   const speed=i>=2&&(vehicle.drift||c.tc)?(c.hand?0:c.u+c.wheelSlip):c.u
   wheels[i].rotation.x-=speed*dt/wheels[i].position.y
   if(i<2)calipers[i].rotation.y=wheels[i].rotation.y=-c.steer
 }
 if(c.blower){
  const {pulley,plates}=garage.venom
  pulley.rotation.z=(pulley.rotation.z+dt*c.blower.rpm*PI/30)%(2*PI)
  plates.rotation.x=c.inlet*1.48
 }
 if(c.aero)poseAero(body,c.aero)
 if(vehicle.id==='briston')steerRoadster(garage.briston,c,vehicle)
 materials.Brake.color.set(c.brake>.09?0xffefe0:0xff6047)
 materials.Ruby.color.set(c.brake>.09?0xff2911:0xb6060b)
}

// Combine fixed fittings into one draw call per assembly. All rivals use the
// same geometry buffers. Steering pivots and lights remain independent.
const gridModels=[],gantryLights=[]
const metalwork=lit(0xffffff,{vertexColors:true,side:T.DoubleSide})
function combine(parts){
 const xyz=[],normal=[],colors=[],indices=[]
 for(const o of parts){
  const g=o.geometry,base=xyz.length/3,clr=o.material.color
  o.updateMatrix()
  const v=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(o.matrix)
  for(let i=0;i<g.attributes.position.count;i++){
    v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(o.matrix)
    xyz.push(v.x,v.y,v.z)
    v.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(nm)
    normal.push(v.x,v.y,v.z)
    colors.push(clr.r,clr.g,clr.b)
  }
  for(const i of g.index.array)indices.push(i+base)
 }
 const out=new T.BufferGeometry()
 for(const [name,arr] of [['position',xyz],['normal',normal],['color',colors]])out.setAttribute(name,new T.Float32BufferAttribute(arr,3))
 out.setIndex(indices)
 return out
}
function buildGrid(shadow,body,wheels){
 const fixed=[],paint=[],red=[],glass=[],simple=[]
 body.traverse(o=>{
   if(!o.isMesh)return
   if(o.material===bodyMat)paint.push(o)
   else if(o.material===materials.Brake||o.material===materials.Ruby)red.push(o)
   else if(o.material===materials.Smoked)glass.push(o)
   else {
     fixed.push(o)
     if([materials.Blackout,materials.Carbon].includes(o.material)&&o.parent.name!=='Canopy')simple.push(o)
   }
 })
 const painted=combine(paint),accents=combine(fixed),lights=combine(red),windows=combine(glass)
 const distant=combine(simple),tires=wheels.map(o=>{
   const parts=[];o.traverse(child=>{if(child.isMesh)parts.push(child)})
   return combine(parts)
 })
 const ring=asset('FarWheel').geometry
 for(let i=0;i<drivers.length;i++){
   if(i===player)continue
   const color=drivers[i][1]
   const group=new T.Group(),shell=new T.Group()
   const ref=reflectionSet()
   const enamel=finishMaterial(color,-1,ref,i%2?.32:.42,i===4||i===1?0xfefbff:0x142031)
   const brake=basic(0xe92c15,{side:T.DoubleSide})
   const attach=(geo,m,parent=shell)=>{
     const o=new T.Mesh(geo,m);o.receiveShadow=true;parent.add(o);return o
   }
   const skin=attach(painted,enamel)
   const canopy=attach(windows,finishMaterial(0x06121d,.295,ref))
   const detail=attach(accents,metalwork),lod=attach(distant,metalwork)
   attach(lights,brake)
   const plate=new T.Group()
   shell.add(plate)
   const origin=asset('Board'+i).position
   for(const [label,tone] of [['Board',0x101822],['Band',color],['Name',0xffffff]]){
     const src=asset(label+i)
     const mesh=attach(src.geometry,basic(tone,{side:T.DoubleSide}),plate)
     mesh.position.copy(src.position).sub(origin)
   }
   const hubs=tires.map((geo,k)=>{
     const o=attach(geo,metalwork,group);o.rotation.order='YXZ'
     o.position.copy(wheels[k].position);return o
   })
   group.add(shell,shadow.clone());scene.add(group)
   gridModels.push({i,group,shell,skin,ref,canopy,detail,lod,plate,brake,hubs,tires,ring})
 }
 const signals=new T.Group()
 signals.position.set(0,5.092,-30.163)
 for(const name of ['SignalBody','SignalRings','SignalVisors']){
   const src=asset(name)
   signals.add(new T.Mesh(src.geometry,lit(src.material.color,{side:T.DoubleSide})))
 }
 for(let j=0;j<5;j++){
   const m=basic(0x261219,{side:T.DoubleSide})
   signals.add(new T.Mesh(asset('Signal'+j).geometry,m))
   gantryLights.push(m)
 }
 scene.add(signals)
}
function updateGrid(dt){
 for(let j=0;j<gantryLights.length;j++){
  const n=race.signal
  gantryLights[j].color.set(n===6?0x49ff86:n>j?0xff1910:0x291721)
 }
 for(const carModel of gridModels){
   const {i,group,shell,skin,ref,canopy,detail,lod,brake,hubs,tires,ring,plate}=carModel
   const b=race.field[i]
   group.visible=!race.trial&&b.visible
   if(!group.visible)continue
   const distance=Math.hypot(car.x-b.x,car.z-b.z)
   if(distance>360){group.visible=false;continue}
   group.position.set(b.x,b.y,b.z)
   align(group,b)
   shell.rotation.set(b.tilt-group.rotation.x,0,b.roll,'YXZ')
   ref.move(b.s)
   skin.castShadow=canopy.castShadow=distance<54
   detail.castShadow=distance<34
   detail.visible=distance<62;lod.visible=!detail.visible
   plate.visible=distance<35
   brake.color.set(b.brake>.09?0xff9880:0xc7131d)
   for(let j=0;j<hubs.length;j++){
     const w=hubs[j]
     w.castShadow=distance<38
     w.geometry=distance<45?tires[j]:ring
     w.rotation.x-=b.u*dt/.352
     w.rotation.y=j<2?-b.steer:0
   }
 }
}
