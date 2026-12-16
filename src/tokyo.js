import {renderMain,graphics,samples} from './graphics'
import * as T from 'three'
import {scene,renderer,moveSky,basic,lit,paving} from './scene'
import {race} from './race'
import {car,at} from './physics'
import {trackFinish,weather} from './lighting'
import {wetLook} from './pavement'

// Windows are generated in world metres. Coherent office floors and lights
// remain in the same rooms when viewed in the rear-view or the wet asphalt.
function towers(){
 const mat=basic(0xffffff,{vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'tokyo-office'
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 site,faceDir;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   site=position;faceDir=normal;
  `)
  shader.fragmentShader=`
   varying vec3 site,faceDir;
   float randomCell(vec2 p){
     vec3 k=fract(p.xyx*vec3(.1031,.103,.0973));
     k+=dot(k,k.yzx+33.33);
     return fract((k.x+k.y)*k.z);
   }
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 xy=vec2(site.x+site.z,site.y)/vec2(2.6,3.5);
   float face=dot(abs(faceDir.xz),abs(site.xz));
   float style=randomCell(vec2(floor(face*10.),13.));
   xy.x*=1.+floor(style*3.)*.28;
   vec2 id=floor(xy),p=fract(xy);
   vec2 fw=max(fwidth(xy),vec2(.0001));
   float room=randomCell(id),floorLight=randomCell(vec2(id.y,floor(face)));
   float suite=randomCell(vec2(floor(id.x*.24),id.y));
   float lit=step(.49,room*.42+suite*.37+floorLight*.4);
   vec2 inset=vec2(style<.5?.036:.14,.115+style*.12);
   vec2 frame=smoothstep(inset-fw*.59,inset+fw*.59,min(p,1.-p));
   float pane=frame.x*frame.y*(1.-abs(faceDir.y));
   float blinds=1.-.24*step(.61,fract(p.y*6.))*step(.56,suite)*(1.-smoothstep(.012,.13,fw.y));
   float glow=lit*blinds*(.18+.82*room)*(.34+.66*p.y*p.y);
   vec3 tint=mix(vColor.rgb*1.7,vec3(1.,.61,.3),step(.79,floorLight));
   vec3 steel=vec3(.008,.015,.039)*(1.+style*.6);
   vec3 roomRGB=vColor.rgb*(.034+.093*suite)+tint*glow;
   outgoingLight=mix(steel,roomRGB,pane)*(.55+.45*smoothstep(-2.,15.,site.y));
   #include <opaque_fragment>
  `)
 }
 return mat
}

function water(){
 const mat=basic(0x0b1c42,{side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'tokyo-bay'
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,weather)
  shader.vertexShader='varying vec3 seaAt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   seaAt=position;
  `)
  shader.fragmentShader='varying vec3 seaAt;uniform sampler2D skyNoise;uniform float elapsed;\n'+
   shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 p=seaAt.xz;
    float wave=texture2D(skyNoise,p*vec2(.004,.11)+elapsed*.009).r;
    float light=sin(p.y*.135+wave*4.);
    outgoingLight+=mix(vec3(.021,.235,.63),vec3(.45,.032,.31),.5+.5*light)*
       smoothstep(.5,.71,wave)*(.35+.4*light*light);
    #include <opaque_fragment>
   `)
 }
 return mat
}
function tunnel(){
 const mat=trackFinish(lit(0xffffff,{vertexColors:true,side:T.DoubleSide}))
 const previous=mat.onBeforeCompile
 mat.customProgramCacheKey=()=>'minato-panels'
 mat.onBeforeCompile=shader=>{
  previous(shader)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 tile=fract(vec2(scenePoint.z*.5,(scenePoint.y+scenePoint.x)*1.5));
   float shade=smoothstep(.0,.036,min(min(tile.x,tile.y),min(1.-tile.x,1.-tile.y)));
   outgoingLight=outgoingLight*vec3(.53,.71,1.)*(.75+.25*shade);
   outgoingLight+=vec3(.03,.25,.47)*exp(-2.6*abs(scenePoint.y-2.7));
   outgoingLight+=vec3(.18,.044,.51)*exp(-2.4*abs(scenePoint.y-5.3));
   #include <opaque_fragment>
  `)
 }
 return mat
}
const deck=[]
export function dressTokyo(world){
 const options={vertexColors:true,side:T.DoubleSide}
 const materials={
  Road:paving.road,Kerb:paving.edge,Skyline:towers(),Lining:tunnel(),
  Works:lit(0xffffff,options),Light:basic(0xffffff,options),Harbour:water()
 }
 world.traverse(o=>{
  if(!o.isMesh)return
  const tag=o.material.name
  if(tag==='Screen'&&!materials.Screen){
   const map=o.material.map
   map.anisotropy=4
   materials.Screen=basic(0xffffff,{map,side:T.DoubleSide})
  }
  if(!materials[tag])throw Error('Neo Tokyo · '+tag)
  o.material=materials[tag]
  o.receiveShadow=tag==='Road'||tag==='Kerb'
  if(o.receiveShadow||tag==='Harbour')deck.push(o)
 })
}

// A low-resolution planar reflection follows the slope. The oblique near
// plane clips the underside of the highway and anything below the road.
const virtual=new T.PerspectiveCamera()
const normal=new T.Vector3(),origin=new T.Vector3(),direction=new T.Vector3()
const clip=new T.Plane(),plane=new T.Vector4(),q=new T.Vector4()
const target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
function reflect(eye,s,width,height){
 const frame=at(s)
 normal.set(-Math.sin(frame.a)*Math.sin(frame.grade),Math.cos(frame.grade),Math.cos(frame.a)*Math.sin(frame.grade))
 origin.set(frame.x,frame.y-.03,frame.z)
 eye.updateMatrixWorld()
 virtual.position.subVectors(eye.position,origin).reflect(normal).add(origin)
 virtual.up.set(0,1,0).applyQuaternion(eye.quaternion).reflect(normal)
 eye.getWorldDirection(direction).reflect(normal)
 virtual.lookAt(direction.add(virtual.position))
 virtual.updateMatrixWorld()
 const projection=virtual.projectionMatrix.copy(eye.projectionMatrix)
 projection.elements[8]*=-1
 wetLook.wetMatrix.value.multiplyMatrices(projection,virtual.matrixWorldInverse)
 clip.setFromNormalAndCoplanarPoint(normal,origin).applyMatrix4(virtual.matrixWorldInverse)
 plane.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant)
 q.set(Math.sign(plane.x),Math.sign(plane.y),1,1).applyMatrix4(virtual.projectionMatrixInverse.copy(projection).invert())
 plane.multiplyScalar(2/plane.dot(q))
 const e=projection.elements
 e[2]=plane.x;e[6]=plane.y;e[10]=plane.z+1;e[14]=plane.w
 virtual.projectionMatrixInverse.copy(projection).invert()
 target.setSize(width,height)
 const shadows=renderer.shadowMap.autoUpdate
 renderer.shadowMap.autoUpdate=false
 for(const o of deck)o.visible=false
 try{
  moveSky(virtual)
  renderer.setRenderTarget(target);renderer.render(scene,virtual)
 }finally{
  renderer.setRenderTarget(null)
  renderer.shadowMap.autoUpdate=shadows
  for(const o of deck)o.visible=true
  moveSky(eye)
 }
 wetLook.wetFrame.value=target.texture
}

// Compose a small bright-pass pyramid in linear light. Draw the rear-view
// overlay and HUD afterwards so the gauges are never caught by the glow.
const size=new T.Vector2(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
const frame=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,samples})
const bright=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,depthBuffer:false,
 generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
function pass(code){
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{image:{value:frame.texture},glow:{value:bright.texture}},
  depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 coord;uniform sampler2D image,glow;
    void main(){
     vec3 c=texture2D(image,coord).rgb;
     ${code}
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
    }`
 }))
 plane.frustumCulled=false
 return plane
}
const high=pass('c*=smoothstep(.29,.83,max(c.r,max(c.g,c.b)));')
const bloom=pass(`
 vec3 spill=textureLod(glow,coord,1.).rgb*.32+textureLod(glow,coord,2.4).rgb*.42+
  textureLod(glow,coord,3.6).rgb*.44+textureLod(glow,coord,5.1).rgb*.27;
 c+=spill*vec3(1.05,.81,1.08);
 vec2 p=coord*2.-1.;
 c*=1.03-.095*dot(p,p);
`)
export function paintCity(eye,s,budget,driving=false){
 let count=0
 if(driving)for(const driver of race.field){
  const c=driver.ai?driver:car
  if(!driver.visible||(c.x-eye.position.x)**2+(c.z-eye.position.z)**2>75**2)continue
  wetLook.tailAxis.value[count].set(c.x,c.z,Math.sin(c.yaw),-Math.cos(c.yaw))
  wetLook.brakeLevel.value[count++]=c.brake
 }
 wetLook.tailCount.value=count
 renderer.getDrawingBufferSize(size)
 const slow=budget<760000
 const k=Math.min(slow?.4:.52,800/size.x)
 const w=Math.max(1,Math.round(size.x*k)),h=Math.max(1,Math.round(size.y*k))
 reflect(eye,s,w,h)
 wetLook.wetPass.value=1
 try{
  if(slow){renderMain(scene,eye);return}
  // The city already renders to a texture for bloom. Resolve MSAA here once.
  const msaa=graphics.aa==='msaa'?samples:0
  if(frame.samples!==msaa){frame.dispose();frame.samples=msaa}
  frame.setSize(size.x,size.y)
  bright.setSize(w,h)
  renderer.setRenderTarget(frame);renderer.render(scene,eye)
  renderer.setRenderTarget(bright);renderer.render(high,ortho)
  renderer.setRenderTarget(null)
  if(graphics.aa==='fxaa')renderMain(bloom,ortho)
  else renderer.render(bloom,ortho)
 }finally{
  wetLook.wetPass.value=0
  renderer.setRenderTarget(null)
 }
}
