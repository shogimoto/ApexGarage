import * as T from 'three'
import {renderer} from './scene'
import {vehicles} from './physics'
import {fitTrim} from './trim'
import {garage,bodyFinish} from './coupe'

// Studio photography rig. Rays for the cyclorama and the polished floor
// match the camera, including its off-axis framing on portrait screens.
const stage=new T.Scene(),eye=new T.PerspectiveCamera(26,1,.05,60)
const uniforms={size:{value:new T.Vector2()},centre:{value:new T.Vector2()},
 scale:{value:1},azimuth:{value:0}}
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
 uniform float scale,azimuth;
 vec3 room(){
   vec2 px=gl_FragCoord.xy, uv=px/size;
   vec2 q=(px-centre*size)/scale;
   float n=fract(52.982*fract(dot(px,vec2(.06711056,.00583715))))-.5;
   float light=exp(-q.x*q.x*.075);
   float wall=q.y-.19+.012*q.x*q.x;
   float k=abs(wall);
   // Hall windows on a brushed metal wall, recessed light rail, polished concrete.
   vec3 tint=vec3(.69,.81,.94);
   vec3 col=vec3(.031,.052,.089)+tint*(.14+.4*exp(-k*1.72))*light;
   if(wall>0.){
     float band=fract(q.x*.64+.07);
     col+=.037*light*(band-.5);
     col-=.052*(1.-smoothstep(.0,.004,min(band,1.-band)));
     col+=tint*.08*exp(-k*.53)*sin(q.x*4.+.9);
     col*=1.-.73*smoothstep(.15,2.4,k);
   }else{
     col+=tint*.085*light*(1.-smoothstep(.14,1.8,k));
     col+=.018*sin(q.x*4.)*exp(-k*2.);
   }
   col+=vec3(.14,.17,.22)*exp(-k*18.)+vec3(.62,.67,.72)*(1.-smoothstep(.009,.021,k))*.95;
   col-=vec3(.085)*(1.-smoothstep(.014,.019,abs(k-.056)));
   // Intersect the actual ground plane. Stage markings stay fixed as the car turns.
   vec3 ray=vec3(q.x,q.y*.99288-.11915*8.,-q.y*.11915-.99288*8.);
   if(ray.y<-.01){
     vec2 hit=vec2(0.,7.943)+ray.xz*(-1.65/ray.y);
     float r=length(hit);
     if(r<3.54){
       float edge=1.-smoothstep(3.018,3.04,r);
       float bearing=atan(hit.y,hit.x);
       vec3 floor=vec3(.093,.134,.187)+vec3(.27,.29,.315)*light*(1.-smoothstep(-4.,3.,hit.y));
       floor+=.018*sin(19.*bearing)*smoothstep(2.84,3.,r);
       float line=abs(r-2.923);
       floor+=vec3(.28,.29,.3)*(1.-smoothstep(.002,.016,line));
       floor+=vec3(.62,.469,.015)*(1.-smoothstep(.011,.026,line))*(1.-smoothstep(.43,.44,abs(cos(bearing*3.+.24))));
       col*=.37+.63*smoothstep(3.1,3.53,r);
       col+=vec3(.17,.192,.21)*(1.-smoothstep(.01,.033,abs(r-3.10)));
       col=mix(col,floor,edge);
     }
     if(r<3.03){
       vec2 p=abs(mat2(cos(azimuth),sin(azimuth),-sin(azimuth),cos(azimuth))*hit);
       vec2 d=max(p-vec2(.73,1.76),0.);
       float s=exp(-4.9*dot(d,d));
       vec2 a=(p-vec2(.863,1.38))*vec2(5.1,2.8);
       float tyreContact=exp(-dot(a,a));
       col*=max(.047,1.-.78*s-.45*tyreContact);
     }
   }
   col+=n*.015;
   return max(vec3(.008),col);
 }
`
const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,
 vertexShader:'void main(){gl_Position=vec4(position.xy,.9999,1.);}',
 fragmentShader:studio+'void main(){gl_FragColor=vec4(room(),1.);}',depthWrite:false,depthTest:false}))
backdrop.frustumCulled=false;backdrop.renderOrder=-5
stage.add(backdrop)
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
  if(copySign<0.)c=mix(room(),c, .25*(1.-smoothstep(.025,.92,p.y)));
  gl_FragColor=vec4(c,1.);
 }`
const finishes={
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
    let part
    if(o.isMesh){
     const key=o.userData.finish
     if(!key)return
     if(!mats[key+side]){
      const [color,shine,metal,glow=0]=finishes[key]||[o.material.color||0x222222,.52,.36]
      mats[key+side]=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment,
       uniforms:{...uniforms,tint:{value:new T.Color(color)},shine:{value:shine},metal:{value:metal},glow:{value:glow},copySign:{value:side}}})
     }
     part=new T.Mesh(o.geometry,mats[key+side])
     part.userData.finish=key
    }else part=new T.Group()
    if(o.name!=='Coachwork')part.position.copy(o.position)
    if(!/^Wheel/.test(o.name)&&o.name!=='Coachwork')part.quaternion.copy(o.quaternion)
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
 const scale=Math.min(size.x*(portrait?.179:.121),size.y*(portrait?.155:.214))
 uniforms.scale.value=scale
 uniforms.azimuth.value=angle
 uniforms.centre.value.set(x,1-y)
 eye.position.set(0,1.65,7.943);eye.lookAt(0,.697,0)
 eye.fov=Math.atan(size.y/(16*scale))*360/Math.PI
 eye.aspect=ratio;eye.updateProjectionMatrix()
 eye.projectionMatrix.elements[8]=1-2*x;eye.projectionMatrix.elements[9]=2*y-1
 renderer.render(stage,eye)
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
