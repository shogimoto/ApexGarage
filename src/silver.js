import * as T from 'three'
import {paving,oceanMaterial,lit,basic} from './scene'
import {landMaps,soilCode} from './soil'
import {weather,trackFinish} from './lighting'
import {spruceModels} from './spruce'
import {registerTrees,tunnel} from './alpine'

// Dry grass below the timberline, fractured granite on steep faces and
// patches of snow in the high gullies. Use metre-scale world coordinates
// so the same surface continues across the terrain and horizon meshes.
function sierra(rock){
 const mat=lit(0xffffff,{vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>rock?'echo-rock':'sierra'
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,landMaps(),{skyNoise:weather.skyNoise})
  shader.vertexShader='varying vec3 terrain;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   terrain=(modelMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='varying vec3 terrain;uniform sampler2D skyNoise;\n'+soilCode+
   shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 p=terrain;
   vec3 faceN=inverseTransformDirection(normal,viewMatrix);
   float slope=1.-abs(faceN.y);
   vec2 wall=vec2(dot(p.xz,vec2(.73,.65)),p.y+.17*p.x-.21*p.z);
   float seam=texture2D(skyNoise,wall*vec2(.014,.047)).r-.5;
   float fold=texture2D(skyNoise,wall*vec2(.005,.009)).r-.5;
   float vein=texture2D(skyNoise,wall*vec2(.12,.59)+seam*.51).r-.5;
   float chip=texture2D(shaleTile,wall*.115+fold*.08).r;
   float mass=texture2D(skyNoise,p.xz*.0033).r-.5;
   float tufts=texture2D(skyNoise,p.xz*.023).r-.5;
   float groove=texture2D(skyNoise,vec2(p.z-.72*p.x,p.y)*vec2(.042,.013)).r-.5;
   vec3 rockBase=mix(diffuseColor.rgb,vec3(.251,.246,.253),smoothstep(80.,225.,p.y));
   vec3 stone=rockBase*clamp(.59+1.12*chip+1.17*seam+.76*vein+1.35*fold+2.21*groove+1.24*tufts,.21,1.61);
   vec3 sod=landSurface(p,normal,0.,0.,0.);
   vec3 hay=mix(sod*vec3(1.19,1.02,.76),diffuseColor.rgb,.36+mass*.57);
   float forest=smoothstep(-.072,.124,mass+.62*tufts+.41*groove)*smoothstep(16.,76.,p.y);
   forest=max(forest,.43*smoothstep(-.06,.08,tufts+mass*.49));
   vec3 undergrowth=mix(hay,vec3(.056,.097,.053)*(.92+seam+tufts),forest);
   float exposed=max(smoothstep(.14,.46,slope-.23*fold),smoothstep(145.,243.,p.y-104.*mass));
   exposed=max(exposed,1.-smoothstep(-6.,1.,p.y+13.*tufts));
   float snow=smoothstep(405.,461.,p.y+seam*128.+fold*161.+vein*49.+58.*faceN.y)
     *(1.-smoothstep(.41,.78,slope-.24*mass));
   vec3 sierra=mix(mix(undergrowth,stone,exposed),vec3(.8,.87,.94)*(.93+seam*.37),snow);
   diffuseColor.rgb=${rock?'stone':'sierra'};
   `)
 }
 return mat
}
function aspen(){
 const m=lit(0xffffff,{vertexColors:true,side:T.DoubleSide})
 m.customProgramCacheKey=()=>'silver-aspen'
 m.onBeforeCompile=shader=>{
  shader.uniforms.skyNoise=weather.skyNoise
  shader.vertexShader='varying vec3 branch;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   branch=position;`)
  shader.fragmentShader='varying vec3 branch;uniform sampler2D skyNoise;\n'+
   shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=vec2(branch.x+.61*branch.z,branch.y+.45*branch.z);
    float clump=texture2D(skyNoise,p*.043).r;
    float leaf=texture2D(skyNoise,p*.3).r;
    float fleck=texture2D(skyNoise,p*.9).r;
    if(branch.y>3.1&&clump*.42+leaf*.33+fleck*.25<.453)discard;
    diffuseColor.rgb*=clamp(-1.09+1.4*clump+1.79*leaf+fleck,.36,1.51);
   `)
 }
 return m
}
export function dressSilver(world){
 const fir=spruceModels()
 // Blender exports one reduced crown per cultivar alongside the instanced trees.
 const distant=[0,1,2].map(i=>{
  const model=world.getObjectByName('DistantAspen'+i)
  model?.removeFromParent()
  return model?.geometry
 })
 const vc={side:T.DoubleSide,vertexColors:true}
 const surfaces={
  Blacktop:paving.road,Edging:paving.edge,Sierra:sierra(false),Rock:sierra(true),
  Water:oceanMaterial(),Light:basic(0xffffff,vc),Ink:basic(0xffffff,vc),Lining:tunnel(),
  Steel:trackFinish(lit(0xffffff,vc)),Terrace:lit(0xffffff,vc),Pines:lit(0xffffff,vc),Aspen:aspen()
 }
 world.traverse(o=>{
  if(!o.isMesh)return
  const tag=o.material.name
  if(!surfaces[tag])throw Error('Silver Valley · '+tag)
  o.material=surfaces[tag]
  o.receiveShadow=!['Light','Ink','Water'].includes(tag)
  o.castShadow=['Steel','Rock','Lining','Pines','Aspen'].includes(tag)
  if(tag==='Pines')fir(o)
  if(tag==='Pines'||tag==='Aspen'){
   const variant=o.name.match(/^Quaking_aspen_(\d)/)
   registerTrees(o,variant&&distant[variant[1]])
  }
 })
}
