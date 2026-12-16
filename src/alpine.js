import * as T from 'three'
import {paving,oceanMaterial,lit,basic} from './scene'
import {landMaps,soilCode} from './soil'
import {spruceModels} from './spruce'
import {weather,trackFinish} from './lighting'

// Terrain and cliff bands use a world-space texture projection. Snow accumulates
// preferentially on ledges, leaving near-vertical faces and gullies exposed.
function relief(cliff){
 const mat=lit(0xffffff,{side:T.DoubleSide})
 mat.customProgramCacheKey=()=>cliff?'granite':'alp'
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,landMaps(),{skyNoise:weather.skyNoise})
  shader.vertexShader='varying vec3 peak;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    peak=(modelMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='varying vec3 peak;uniform sampler2D skyNoise;\n'+soilCode+
   shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 nWS=inverseTransformDirection(normal,viewMatrix);
    vec3 p=peak;
    vec2 wallUV=vec2(p.x*.83+p.z*.55,p.y*.82+p.z*.21-p.x*.06);
    float slope=1.-abs(nWS.y);
    float stratum=texture2D(skyNoise,wallUV*vec2(.007,.021)).r-.5;
    float fold=texture2D(skyNoise,(wallUV+stratum*6.)*vec2(.021,.005)).r-.5;
    vec3 stone=texture2D(shaleTile,wallUV*.035+vec2(fold*.047)).rgb;
    float seams=texture2D(skyNoise,wallUV*.073).r-.5;
    float strata=texture2D(skyNoise,wallUV*vec2(.11,.47)).r-.5;
    vec3 granite=vec3(.236,.224,.205)*(stone.r*1.72+.57)*clamp(.89+1.31*stratum+1.46*fold+.66*seams+.41*strata,.25,1.64);
    vec3 ground=landSurface(p,normal,0.,0.,0.);
    vec3 meadow=ground*vec3(.69,1.03,.82);
    vec3 spruce=mix(vec3(.026,.078,.054),vec3(.085,.186,.121),clamp(.52+stratum*2.+fold*.8+seams,0.,1.));
    float high=smoothstep(169.,256.,p.y+stratum*167.);
    float bare=smoothstep(.22,.54,slope+.23*fold);
    vec3 foothills=mix(meadow,spruce,smoothstep(120.,210.,p.y+fold*84.));
    vec3 strataRGB=mix(foothills,granite,max(high,bare));
    float frost=p.y+68.*nWS.y+stratum*157.+fold*146.+seams*96.+strata*29.;
    float snow=smoothstep(275.,307.,frost)*(1.-smoothstep(.68,.92,slope+fold*.24));
    vec3 ice=vec3(.83,.88,.93)*(.94+.31*seams+.18*stratum);
    diffuseColor.rgb=${cliff?'granite':'mix(strataRGB,ice,snow)'};
   `)
 }
 return mat
}
export function tunnel(){
 const mat=trackFinish(lit(0xffffff,{vertexColors:true,side:T.DoubleSide}))
 const previous=mat.onBeforeCompile
 mat.customProgramCacheKey=()=>'nero-tunnel'
 mat.onBeforeCompile=shader=>{
  previous(shader)
  shader.fragmentShader='uniform sampler2D skyNoise;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 wall=vec2(scenePoint.x+scenePoint.z,scenePoint.y);
   float weathering=texture2D(skyNoise,wall*vec2(.067,.017)).r;
   float chip=texture2D(skyNoise,wall*.68).r;
   diffuseColor.rgb*=.57+.56*weathering+.29*chip;
  `)
 }
 return mat
}
const forests=[]
export function registerTrees(o,far){
 if(!o.isInstancedMesh)return
 o.computeBoundingSphere()
 forests.push({obj:o,near:o.geometry,far})
}
export function dressAlps(world){
 const replaceFir=spruceModels()
 const surface={
  Blacktop:paving.road,Edging:paving.edge,Highland:relief(false),Granite:relief(true),Lago:oceanMaterial(),
  Emissive:basic(0xffffff,{side:T.DoubleSide,vertexColors:true}),Bore:tunnel(),
  Alpine:lit(0xffffff,{vertexColors:true,side:T.DoubleSide}),
  Forest:lit(0xffffff,{vertexColors:true,side:T.DoubleSide})
 }
 world.traverse(o=>{
  if(!o.isMesh)return
  const tag=o.material.name
  if(!surface[tag])throw Error('Passo Nero · '+tag)
  o.material=surface[tag]
  o.receiveShadow=!['Emissive','Lago'].includes(tag)
  o.castShadow=['Alpine','Bore','Forest','Granite'].includes(tag)
  if(tag==='Forest')replaceFir(o)
  if(tag==='Forest')registerTrees(o)
 })
}
export function showFirs(c,budget){
 for(const {obj,near,far} of forests){
  const {center,radius}=obj.boundingSphere
  const delta=(c.x-center.x)**2+(c.z-center.z)**2
  obj.visible=delta<((budget<760000?395:645)+radius)**2
  obj.castShadow=delta<(78+radius)**2
  if(far)obj.geometry=delta<((budget<760000?90:145)+radius)**2?near:far
 }
}
