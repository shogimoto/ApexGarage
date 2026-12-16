import {renderMain} from './graphics'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {renderer} from './scene'
import {fitTrim} from './trim'
import {course,vehicles} from './physics'
import {unpack} from './models'
import {displayModel} from './showroom'

const hall=new T.Scene(),eye=new T.PerspectiveCamera(42,1,.04,45)
const reflection=new T.WebGLRenderTarget(1,1)
export const defaultAngle=.253
const size=new T.Vector2(),cars=new Map(),yaw=2.31+defaultAngle
const environment=new T.WebGLCubeRenderTarget(384,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
let floor,coastSign,mountainSign,tokyoSign,silverSign,canyonSign,waldSign
const vertexShader=`
 varying vec3 p,n;
 void main(){
   p=(modelMatrix*vec4(position,1.)).xyz;
   n=mat3(modelMatrix)*normal;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
const common=`
 varying vec3 p,n;
 float hash(vec2 v){
   vec3 q=fract(vec3(v.xyx)*.1031);
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 v){
   vec2 i=floor(v),f=fract(v);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }`
const room=common+`
 uniform vec3 paint;
 uniform float emission,metal,glass;
 void main(){
   vec3 N=normalize(n),V=normalize(cameraPosition-p);
   float up=max(0.,N.y);
   float rim=pow(1.-clamp(abs(dot(V,N)),0.,1.),3.);
   float bounce=smoothstep(.0,.83,p.y);
   float strip=exp(-abs(p.y-3.78)*3.);
   float pools=.53+.47*cos(1.86*p.x+1.5);
   float spots=smoothstep(1.6,3.8,p.y)*pools;
   float light=(.54+.33*bounce+.43*up+.15*N.x+.14*N.z+.64*spots+.58*strip);
   light*=.42+.58*smoothstep(-.75,.72,N.y);
   vec3 c=paint*vec3(.92,1.,1.1)*light;
   c+=vec3(.18,.24,.31)*rim*(metal+.21);
   float pool=exp(-abs(p.y-1.6)*2.)*smoothstep(6.6,7.2,-p.z);
   c+=vec3(.12,.22,.33)*pool*exp(-abs(p.x+3.45)*.55);
   c*=1.-.33*exp(-max(0.,p.y)*3.2);
   c+=vec3(.045,.07,.095)*exp(-abs(p.y-1.6)*2.1)*bounce;
   c+=vec3(.4,.21,.03)*exp(-p.y*4.)*step(7.5,abs(p.z))*step(0.,p.x)*step(p.x,5.6);
   c=mix(c,paint*1.12,emission);
   c+=glass*vec3(.16,.11,.08)*(.65+.26*sin(p.x*3.+p.z*1.3)+.36*(p.y-2.));
   c+=(hash(gl_FragCoord.xy)-.5)*.021;
   gl_FragColor=vec4(c,1.);
 }`
const epoxy=common+`
 uniform sampler2D image;
 uniform vec2 size;
 uniform float yaw,compact;
 void main(){
   vec2 pos=p.xz;
   vec2 uv=gl_FragCoord.xy/size;
   uv.y=1.-uv.y;
   float grain=noise(pos*61.)-.5;
   float mottle=noise(pos*1.6)-.5;
   vec2 dv=vec2(.0016,.0048)*(1.+mottle);
   uv+=dv*grain;
   vec3 refl=texture2D(image,uv).rgb*.32;
   refl+=.17*(texture2D(image,uv+dv).rgb+texture2D(image,uv-dv).rgb+
       texture2D(image,uv+vec2(-dv.x,dv.y)).rgb+texture2D(image,uv+vec2(dv.x,-dv.y)).rgb);
   float r=length(pos);
   float lamp=exp(-r*r*.045);
   vec3 c=vec3(.18,.225,.278)+vec3(.25,.28,.31)*lamp+grain*.035+mottle*.045;
   vec2 grid=abs(fract(pos*.5)-.5)*2.;
   vec2 aa=smoothstep(vec2(.0),fwidth(pos)+.004,grid);
   c*=.81+.19*min(aa.x,aa.y);
   float facing=abs(normalize(cameraPosition-p).y);
   c=mix(c,refl,.57-.33*facing);
   vec2 q=abs(mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*pos);
   vec2 d=max(q-mix(vec2(.78,1.79),vec2(.53,1.38),compact),0.);
   vec2 w=(q-mix(vec2(.86,1.37),vec2(.8,1.14),compact))*vec2(5.,3.);
   c*=max(.045,1.-.56*exp(-3.1*dot(d,d))-.32*exp(-18.*dot(d,d))-.57*exp(-dot(w,w)));
   c+=(hash(gl_FragCoord.xy)-.5)*.024;
   gl_FragColor=vec4(c,1.);
 }`
export async function loadGarage(){
 const {scene}=await new GLTFLoader().parseAsync(await unpack('pit-garage'),'')
 const finishes=new Map()
 scene.traverse(o=>{
  if(!o.isMesh)return
  if(o.name==='Motorsport_Ink')coastSign=o
  if(o.name==='Alpine_sign_Ink'){
   mountainSign=o
   o.position.z+=.124
   o.visible=false
  }
  if(o.name==='Wald_sign_Ink'){
   waldSign=o
   o.position.z+=.188
   o.visible=false
  }
  if(o.name==='Canyon_sign_Ink'){
   canyonSign=o
   o.position.z+=.172
   o.visible=false
  }
  if(o.name==='Silver_sign_Ink'){
   silverSign=o
   o.position.z+=.156
   o.visible=false
  }
  if(o.name==='Tokyo_sign_Ink'){
   tokyoSign=o
   o.position.z+=.14
   o.visible=false
  }
  const name=o.material.name
  if(name==='Epoxy'){
   floor=o
   o.material=new T.ShaderMaterial({vertexShader,fragmentShader:epoxy,
    uniforms:{image:{value:reflection.texture},size:{value:size},yaw:{value:yaw},compact:{value:0}}})
   return
  }
  if(!finishes.has(name)){
   const paint=o.material.color.clone().convertLinearToSRGB()
   finishes.set(name,new T.ShaderMaterial({side:T.DoubleSide,vertexShader,fragmentShader:room,
    uniforms:{paint:{value:paint},emission:{value:+/Light|Signal|Brand|Glass|Chalk/.test(name)},
      metal:{value:+/Iron|Steel|Alloy/.test(name)},glass:{value:+(name==='Glass')}}}))
  }
  o.material=finishes.get(name)
 })
 hall.add(scene)
 // Capture only the fixed environment. The car is added later, avoiding self-reflections.
 const probe=new T.CubeCamera(.08,40,environment)
 const mirror=floor.material
 floor.material=finishes.get('Iron')
 probe.position.y=1.05
 probe.update(renderer,hall)
 floor.material=mirror
}
export function renderGarage(id,colour,angle,height,zoom,free,preview=null,route=course){
 coastSign.visible=route.id==='costa'
 mountainSign.visible=route.id==='nero'
 tokyoSign.visible=route.id==='tokyo'
 silverSign.visible=route.id==='silver'
 waldSign.visible=route.id==='wald'
 canyonSign.visible=route.id==='canyon'
 if(!cars.has(id)){
  const car=displayModel(id,environment.texture)
  car.model.rotation.y=yaw
  hall.add(car.model);cars.set(id,car)
 }
 for(const [key,car] of cars)car.model.visible=key===id
 cars.get(id).tint.set(colour)
 fitTrim(cars.get(id).model,preview||vehicles.find(v=>v.id===id))
 renderer.getDrawingBufferSize(size)
 const ratio=size.x/size.y,portrait=ratio<1.1
 const x=(free||portrait) ? .5 : preview?.687:.663, y=preview?(portrait?.244:.337):free?.5:portrait?.299:.49
 floor.material.uniforms.compact.value=+(id==='briston')
 const sizeFactor=id==='briston'?1.14:id==='venom'?.932:1
 const scale=preview?Math.min(size.x*(portrait?.15:.102),size.y*(portrait?.096:.151)):free?Math.min(size.x*.16,size.y*.258):Math.min(size.x*(portrait?.166:.113),size.y*(portrait?.139:.209))
 eye.aspect=ratio;eye.fov=Math.atan(size.y/(2*6.6*scale*sizeFactor*Math.min(zoom,1)))*360/Math.PI
 const distance=6.6/Math.max(1,zoom)
 function aim(sign){
  eye.position.set(Math.sin(angle)*distance,height*sign,Math.cos(angle)*distance)
  eye.lookAt(0,(id==='briston'?.61:.74)*sign,0)
  eye.updateProjectionMatrix()
  eye.projectionMatrix.elements[8]=1-2*x;eye.projectionMatrix.elements[9]=sign*(2*y-1)
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
 }
 // Mirror the camera across the epoxy, then sample that view in the floor shader.
 reflection.setSize(Math.ceil(size.x*.46),Math.ceil(size.y*.46))
 aim(-1)
 floor.visible=false
 renderer.setRenderTarget(reflection)
 renderer.render(hall,eye)
 renderer.setRenderTarget(null)
 floor.visible=true
 aim(1)
 renderMain(hall,eye,{studio:true})
}
