import {loadModel} from './models'
import {renderMain} from './graphics'
import * as T from 'three'
import {renderer} from './scene'
import {vehicles} from './physics'
import {fitTrim} from './trim'
import {garage,bodyFinish} from './coupe'

// Studio photography rig. Rays for the cyclorama and the polished floor
// match the camera, including its off-axis framing on portrait screens.
const stage=new T.Scene(),eye=new T.PerspectiveCamera(26,1,.05,60)
const uniforms={size:{value:new T.Vector2()},centre:{value:new T.Vector2()},
 scale:{value:1},azimuth:{value:0},compact:{value:0}}
const models=new Map()
const vertex=`
 varying vec3 world,norm;
 void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  norm=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`
const studio=`
 uniform vec2 size,centre;
 uniform float scale,azimuth,compact;
 float hash21(vec2 px){
   return fract(52.982*fract(dot(px,vec2(.06711056,.00583715))))-.5;
 }
 // Use the physical deck and its reflection in the same coordinate system.
 vec3 deck(vec2 hit){
   vec2 px=gl_FragCoord.xy, q=(px-centre*size)/scale;
   float light=exp(-q.x*q.x*.075);
   float r=length(hit);
   float angle=atan(hit.y,hit.x);
   vec3 col=vec3(.078,.106,.148)+vec3(.267,.312,.382)*light*(1.-smoothstep(-3.,3.,hit.y));
   col+=vec3(.112,.13,.138)*pow(abs(cos(angle*5.)),4.)*smoothstep(1.7,3.04,r);
   col+=.043*exp(-abs(r-2.95)*15.);
   vec2 p=abs(mat2(cos(azimuth),sin(azimuth),-sin(azimuth),cos(azimuth))*hit);
   vec2 d=max(p-mix(vec2(.73,1.76),vec2(.49,1.32),compact),0.);
   vec2 a=(p-mix(vec2(.858,1.38),vec2(.8,1.14),compact))*vec2(5.1,2.8);
   col*=max(.047,1.-.78*exp(-4.9*dot(d,d))-.45*exp(-dot(a,a)));
   return col+hash21(px)*.019;
 }
 vec3 floorReflection(){
   vec2 q=(gl_FragCoord.xy-centre*size)/scale;
   vec3 ray=vec3(q.x,q.y*.99288-.11915*8.,-q.y*.11915-.99288*8.);
   vec2 hit=vec2(0.,7.943)+ray.xz*(-1.65/min(-.01,ray.y));
   return deck(hit);
 }
`
const backdrop=new T.Group()
stage.add(backdrop)
export async function loadStudio(){
 const studioModel=await loadModel('showroom')
 const shaders=new Map()
 studioModel.traverse(o=>{
  if(!o.isMesh)return
  const name=o.material.name
  if(!shaders.has(name)){
   const finish=new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:name!=='StudioDeck',vertexShader:vertex,
    uniforms:{...uniforms,paint:{value:o.material.color.clone().convertLinearToSRGB()},
     lightPanel:{value:+/Light|Brand/.test(name)},metalPanel:{value:+/Aluminium|Satin|Frost/.test(name)}},
    fragmentShader:studio+`
      varying vec3 world,norm;
      uniform vec3 paint;
      uniform float lightPanel,metalPanel;
      void main(){
       vec3 n=normalize(norm);
       vec3 v=normalize(cameraPosition-world);
       float facing=abs(dot(n,v));
       float y=world.y,x=world.x;
       float spill=exp(-abs(y-.415)*4.)+.64*exp(-abs(y-3.348)*5.);
       float flank=pow(.5+.5*cos(16.*atan(world.x,-world.z)+3.141593),4.);
       float rim=pow(1.-facing,3.);
       float wash=.24+.37*exp(-.12*x*x)+.12*sin(2.4*x)+.26*metalPanel;
       vec3 col=paint*wash+vec3(.037,.067,.112);
       col+=vec3(.29,.389,.48)*(spill*.59+flank*.184+rim*.27);
       col*=.55+.45*smoothstep(-.1,.69,y);
       if(y<.03){
         col=paint*(.48+.38*metalPanel)+vec3(.043,.081,.11);
         col+=vec3(.09,.138,.17)*(.5+.5*cos(4.3*x))*(1.-smoothstep(-5.,-.3,world.z));
       }
       col=mix(col,paint,lightPanel);
       col+=hash21(gl_FragCoord.xy)*.016;
       `+(name==='StudioDeck'?'col=deck(world.xz);':'')+`
       gl_FragColor=vec4(col,1.);
      }`
   })
   shaders.set(name,finish)
  }
  o.material=shaders.get(name)
  o.renderOrder=name==='StudioDeck'?-8:-7
 })
 backdrop.add(studioModel)
}
// Reflected softboxes, overhead strips, edge lights and clear coat.
const fragment=studio+`
 varying vec3 world,norm;
 uniform vec3 tint;
 #ifdef PIT
 uniform samplerCube hallProbe;
 uniform float glazing;
 // Project reflections back onto the garage walls before sampling the static probe.
 vec3 hallLight(vec3 point,vec3 ray){
   vec3 halfSize=vec3(10.27,2.25,8.12);
   vec3 t=(sign(ray)*halfSize-(point-vec3(0.,2.25,0.)))/(ray+vec3(.00001));
   vec3 hit=point+ray*min(t.x,min(t.y,t.z));
   vec3 rgb=textureCube(hallProbe,hit-vec3(0.,1.05,0.),.18).rgb;
   return rgb*rgb;
 }
 #endif
 uniform float shine,metal,glow,copySign;
 float box(vec2 p,vec2 b,float width){
   vec2 d=abs(p)-b;
   return 1.-smoothstep(0.,width,max(d.x,d.y));
 }
 vec3 radiance(vec3 r){
   vec3 col=vec3(.061,.094,.159)*(.36+.62*max(0.,r.y));
   float width=.069;
   if(r.y>.001){
     vec2 p=r.xz/r.y;
     col+=vec3(.88,.948,1.)*box(p-vec2(-.83,.07),vec2(.34,2.18),width);
     col+=vec3(.36,.44,.55)*box(p-vec2(.32,-.64),vec2(.76,.19),width);
     col+=vec3(.89,.95,1.)*box(p-vec2(.8,.96),vec2(1.43,.094),width);
     col+=vec3(.51,.68,.85)*box(p-vec2(2.4,.15),vec2(.17,4.1),width);
   }
   float x=atan(r.z,r.x);
   float h=r.y+.1*sin(3.*x);
   col+=vec3(.5,.62,.75)*exp(-abs(h-.125)*16.);
   col+=vec3(.97,.98,1.)*(1.-smoothstep(.02,.035,abs(h-.12)))*(.52+.48*cos(4.*x));
   col+=vec3(.89,.94,1.)*box(vec2(x+.52,h-.21),vec2(.25,.37),.023);
   col+=vec3(.71,.81,1.)*box(vec2(x+2.34,h-.38),vec2(.37,.07),.016);
   col+=vec3(.8,.88,1.)*pow(max(0.,dot(r,normalize(vec3(-.6,.41,-.94)))),22.);
   return col;
 }
 void main(){
  vec3 p=vec3(world.x,world.y*copySign,world.z);
  vec3 V=normalize((cameraPosition-world)*vec3(1.,copySign,1.));
  vec3 N=normalize(norm*vec3(1.,copySign,1.));
  if(dot(N,V)<0.)N=-N;
  vec3 R=reflect(-V,N);
  float fres=pow(max(0.,1.-dot(N,V)),4.);
  vec3 key=normalize(vec3(-.76,1.,.51));
  float diffuse=.20+.58*max(0.,dot(key,N))+.42*max(0.,dot(normalize(vec3(.74,.37,.45)),N))+.17*N.y;
  vec3 env=radiance(R);
  #ifdef PIT
  vec3 garageLight=hallLight(p,R);
  env=env*.48+garageLight*2.7;
  #endif
  vec3 c=tint*diffuse;
  float edge=max(0.,dot(normalize(vec3(.15,.43,-.93)),N));
  c+=vec3(.27,.42,.55)*edge*edge*(shine+.18);
  c+=env*(.056+fres*.54)*shine;
  c+=env*(.029+metal*.46)*tint;
  c+=.55*pow(max(0.,dot(R,key)),150.)*shine;
  c*=mix(.53,1.,smoothstep(.0,.68,p.y));
  #ifdef PIT
  if(glazing>.5){
   c=vec3(.005,.013,.024)+garageLight*(.27+.54*fres)+vec3(.014,.028,.052)*max(0.,N.y);
  }
  #endif
  c=mix(c,tint,glow);
  c=pow(max(c,vec3(0.)),vec3(.4545));
  if(copySign<0.)c=mix(floorReflection(),c, .25*(1.-smoothstep(.025,.92,p.y)));
   #ifdef AEROSCREEN
   gl_FragColor=vec4(c,.21+.51*fres);
   #else
   gl_FragColor=vec4(c,1.);
   #endif
 }`
const finishes={
 Mint:[0x16cfbc,1.04,.71],Plum:[0x9244ee,1.04,.71],Giallo:[0xffce08,1.1,.71],Verde:[0x03915f,.46,.17],Rosso:[0xf01f0b,.68,.45],
 Kurenai:[0xe50d48,1.16,.76],Jade:[0x008963,1.15,.76],RacingGold:[0xffba16,.81,.43],Saddle:[0xad5026,.28,.05],Piping:[0xf5bc70,.31,.05],
 Brightwork:[0xd4d8d5,1.52,1],SpeedGlass:[0x99cadf,1.8,.73],
 Ceramic:[0xfb4021,.76,.58],Oxide:[0x506fd6,1.52,1],GoldStripe:[0xffbf3d,.09,.19],WhiteStripe:[0xe6e9f4,.09,.19],AquaStripe:[0x57dbd5,.09,.19],
 Solar:[0xff951a,1.05,.73],Weave:[0x292f39,.57,.36],S92Red:[0xff4017,.42,.33],
 Indigo:[0x3a50ed,1.22,.84],Titanium:[0x738399,1.32,.93],Crystal:[0x9acaee,1.37,.7],Amber:[0xff9f22,.2,.1,.76],
 Vermilion:[0xff3606,1.04,.72],Azzurro:[0x008de2,1.28,.92],Champagne:[0xe6a45e,1,.97],
 Brake:[0xff391e,0,0,1],Ruby:[0xe21612,.23,0,.7],Daylight:[0xf2fbff,0,0,1],
 Polished:[0xb8c6dc,1.9,1],Ivory:[0xfffaeb,.8,.44],Smoked:[0x0b1621,1.58,.22],
 Blackout:[0x080a0d,.04,0],Rubber:[0x181a1d,.12,0],Carbon:[0x171a20,.55,.3],
 Graphite:[0x2a2d32,.6,.53],Gunmetal:[0x4c5562,1.2,.95]}
function makeModel(id){
 const group=new T.Group(),mats={}
 const source=garage[id].root
 // Read local mesh transforms without moving the on-track vehicle.
 for(const side of [1,-1]){
   const holder=new T.Group()
   holder.scale.y=side;group.add(holder)
   function copy(o,parent){
    if(o.name==='Driver')return
    let part
    if(o.isMesh){
     const key=o.userData.finish
     if(!key)return
     if(!mats[key+side]){
      const [color,shine,metal,glow=0]=finishes[key]||[o.material.color||0x222222,.52,.36]
      const transparent=key==='SpeedGlass'
      mats[key+side]=new T.ShaderMaterial({transparent,depthWrite:!transparent,defines:transparent?{AEROSCREEN:1}:{},side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment,
       uniforms:{...uniforms,tint:{value:new T.Color(color)},shine:{value:shine},metal:{value:metal},glow:{value:glow},copySign:{value:side}}})
     }
     part=new T.Mesh(o.geometry,mats[key+side])
     part.userData.finish=key
    }else part=new T.Group()
    if(o.name!=='Coachwork')part.position.copy(o.position)
    if(!/^(Wheel|Upright|Steering)/.test(o.name)&&o.name!=='Coachwork')part.quaternion.copy(o.quaternion)
    part.name=o.name
    part.userData={...o.userData}
    part.scale.copy(o.scale)
    parent.add(part)
    for(const child of o.children)copy(child,part)
   }
   for(const child of source.children)copy(child,holder)
 }
 fitTrim(group,vehicles.find(v=>v.id===id))
 models.set(id,group);stage.add(group)
}
// The garage and showroom share geometry. Keep preview paint local to the garage.
export function displayModel(id,probe){
 if(!models.has(id))makeModel(id)
 const model=models.get(id).children[0].clone(true)
 const materials=new Map()
 model.traverse(o=>{
  if(!o.isMesh)return
  const finish=o.userData.finish
  if(!materials.has(finish)){
   const mat=o.material.clone()
   mat.defines.PIT=1
   mat.uniforms.hallProbe={value:probe}
   mat.uniforms.glazing={value:+(finish==='Smoked')}
   materials.set(finish,mat)
  }
  o.material=materials.get(finish)
 })
 return {model,tint:materials.get(bodyFinish[id]).uniforms.tint.value}
}
export function refreshModel(v){
 if(models.has(v.id))fitTrim(models.get(v.id),v)
 thumbnailsDone=false
}
export function paintModel(id,colour){
 if(!models.has(id))makeModel(id)
 models.get(id).traverse(o=>{
  if(o.userData.finish===bodyFinish[id])o.material.uniforms.tint.value.set(colour)
 })
 thumbnailsDone=false
}
export function displayCar(id,angle){
 if(!models.has(id))makeModel(id)
 for(const [key,model] of models){model.visible=key===id;model.rotation.y=angle}
 let size=renderer.getDrawingBufferSize(uniforms.size.value)
 const ratio=size.x/size.y,portrait=ratio<.94
 const x=portrait?.5:.66,y=portrait?.47:.455
 const scale=(id==='briston'?1.16:id==='venom'?.932:1)*Math.min(size.x*(portrait?.179:.121),size.y*(portrait?.155:.214))
 uniforms.scale.value=scale
 uniforms.azimuth.value=angle
 uniforms.compact.value=+(id==='briston')
 uniforms.centre.value.set(x,1-y)
 eye.position.set(0,1.65,7.943);eye.lookAt(0,id==='veloce'?.597:id==='briston'?.59:.697,0)
 eye.fov=Math.atan(size.y/(16*scale))*360/Math.PI
 eye.aspect=ratio;eye.updateProjectionMatrix()
 eye.projectionMatrix.elements[8]=1-2*x;eye.projectionMatrix.elements[9]=2*y-1
 renderMain(stage,eye,{studio:true})
}
let thumbnailsDone=false
export function thumbnails(){
 if(thumbnailsDone)return
 
 const prevColor=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
 const cam=new T.PerspectiveCamera(12.6,320/144,.1,30)
 cam.position.set(0,2.4,11.3);cam.lookAt(0,.69,0)
 renderer.setClearColor(0,0)
 backdrop.visible=false
 for(const el of document.querySelectorAll('#dealer .choice')){
  const rt=new T.WebGLRenderTarget(320,144)
  const buf=new Uint8Array(320*144*4)
  renderer.setRenderTarget(rt)
  const id=el.dataset.car
  if(!models.has(id))makeModel(id)
  for(const [name,model] of models)model.visible=name===id
  const obj=models.get(id)
  cam.fov=id==='briston'?10.1:id==='venom'?13.5:12.6;cam.updateProjectionMatrix()
  obj.rotation.y=1.99;obj.children[1].visible=false
  renderer.render(stage,cam)
  renderer.readRenderTargetPixels(rt,0,0,320,144,buf)
  const g=el.querySelector('canvas').getContext('2d')
  const im=g.createImageData(320,144)
  for(let i=0;i<144;i++)im.data.set(buf.subarray(i*1280,(i+1)*1280),(143-i)*1280)
  g.putImageData(im,0,0)
  renderer.setRenderTarget(null);rt.dispose()
  obj.children[1].visible=true
 }
 renderer.setRenderTarget(null);renderer.setClearColor(prevColor,alpha)
 backdrop.visible=true;thumbnailsDone=true
}
