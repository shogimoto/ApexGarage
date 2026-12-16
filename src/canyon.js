import * as T from 'three'
import {basic,lit,paving,renderer,camera} from './scene'
import {weather,trackFinish} from './lighting'
import {landMaps} from './soil'

// Use world-space bedding planes so layers cross the arch joints and spires.
// Reuse the gravel texture of the other dry landscapes.
function sandstone(cliff){
 const mat=lit(0xffffff,{vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>cliff?'canyon-rock':'canyon-sand'
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{skyNoise:weather.skyNoise,shaleTile:landMaps().shaleTile})
  shader.vertexShader='varying vec3 rockPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   rockPoint=(modelMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='varying vec3 rockPoint;uniform sampler2D skyNoise,shaleTile;\n'+
   shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 p=rockPoint;
   float fold=texture2D(skyNoise,p.xz*.0041).r-.5;
   ${cliff?`
   vec3 face=inverseTransformDirection(normal,viewMatrix);
   float height=p.y+p.x*.027-p.z*.014+fold*5.;
   vec2 wall=vec2(abs(face.x)>abs(face.z)?p.z:p.x,height);
   float cut=texture2D(skyNoise,wall*vec2(.042,.006)).r-.5;
   float grain=texture2D(shaleTile,wall*.079+cut*.13).r;
   float lamina=texture2D(skyNoise,vec2(wall.x*.005,height*.147+cut*.18)).r-.5;
   float bed=texture2D(skyNoise,vec2(wall.x*.001,height*.018)).r-.5;
   float band=smoothstep(.072,.127,bed+lamina*.36);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.48,.206),band*.49);
   diffuseColor.rgb*=clamp(.65+grain*1.1+cut*1.5+lamina*1.34+bed*.92,.29,1.52);
   `:`
   float sand=texture2D(shaleTile,p.xz*.24).r;
   float ripple=texture2D(skyNoise,p.xz*vec2(.024,.081)+fold*.37).r-.5;
   diffuseColor.rgb*=clamp(.74+.82*sand+fold*.75+ripple,.37,1.41);
   `}`)
 }
 return mat
}

// The linked yuccas, grass and scree have already been grouped into 155 m cells.
const patches=[]
export function showScrub(c,budget){
 const distance=budget<760000?155:265
 for(const {mesh,center,radius} of patches){
  mesh.visible=(center.x-c.x)**2+(center.z-c.z)**2<(distance+radius)**2
 }
}
export function dressCanyon(world){
 const vc={side:T.DoubleSide,vertexColors:true}
 const surfaces={
  Blacktop:paving.road,Edging:paving.edge,Sandstone:sandstone(true),Sand:sandstone(false),
  Neon:basic(0xffffff,vc),Enamel:trackFinish(lit(0xffffff,vc)),Scrub:lit(0xffffff,vc)
 }
 world.traverse(o=>{
  if(!o.isMesh)return
  const tag=o.material.name
  if(!surfaces[tag])throw Error('Red Canyon · '+tag)
  o.material=surfaces[tag]
  o.receiveShadow=tag!=='Neon'
  o.castShadow=['Sandstone','Enamel','Scrub'].includes(tag)
  if(tag==='Blacktop')mirage=heatLayer(o.geometry)
  if(tag==='Scrub'){
   const source=o.isInstancedMesh?o:o.geometry
   source.computeBoundingSphere()
   o.updateWorldMatrix(true,false)
   const {center,radius}=source.boundingSphere.clone().applyMatrix4(o.matrixWorld)
   patches.push({mesh:o,center,radius})
  }
 })
}

// A shallow layer of hot air follows the actual road. Read a strip of the
// finished main view and refract it through the existing depth buffer. Nearby
// cars occlude the layer. The HUD, mirrors and the other courses skip it.
let mirage
function heatLayer(road){
 const size=new T.Vector2(),origin=new T.Vector2()
 const uniforms={frame:{value:null},origin:{value:origin},time:weather.elapsed,dusk:weather.dusk}
 const mat=new T.ShaderMaterial({
  uniforms,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   varying float distanceM,sideM;
   void main(){
    vec3 p=position;
    distanceM=distance(p,cameraPosition);
    sideM=uv.x;
    p.y+=min(1.65,.58*max(.5,cameraPosition.y-p.y));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform sampler2D frame;
   uniform vec2 origin;
   uniform float time,dusk;
   varying float distanceM,sideM;
   void main(){
    vec2 size=vec2(textureSize(frame,0));
    vec2 p=gl_FragCoord.xy-origin;
    if(p.y<3.||p.y>size.y-3.||distanceM<42.||distanceM>290.)discard;
    float heat=smoothstep(42.,95.,distanceM)*(1.-smoothstep(165.,290.,distanceM));
    heat*=smoothstep(0.,.21,min(sideM,1.-sideM))*(1.-dusk*.82);
    vec2 q=p*420./size.y;
    float wave=sin(q.x*.32+q.y*.63+time*8.)+sin(q.y*1.24+time*5.+sin(q.x*.21-time*4.));
    vec2 shift=vec2(.23*sin(q.x*.16+time*7.),.62*wave);
    gl_FragColor=texture2D(frame,(p+heat*shift*size.y/420.)/size);
   }`
 })
 const layer=new T.Mesh(road,mat)
 return ()=>{
  renderer.getDrawingBufferSize(size)
  const w=size.x,h=Math.max(1,Math.floor(size.y*.42))
  origin.set(0,Math.floor(size.y*.4))
  let frame=uniforms.frame.value
  if(!frame||frame.image.width!==w||frame.image.height!==h){
   frame?.dispose()
   uniforms.frame.value=frame=new T.FramebufferTexture(w,h)
   frame.magFilter=frame.minFilter=T.LinearFilter
  }
  renderer.copyFramebufferToTexture(frame,origin)
  const clear=renderer.autoClear
  renderer.autoClear=false
  try{renderer.render(layer,camera)}finally{renderer.autoClear=clear}
 }
}
export function heatHaze(){mirage()}
