import * as T from 'three'
import {paving,lit,basic} from './scene'
import {landMaps,soilCode} from './soil'
import {weather,groundMist,trackFinish} from './lighting'
import {spruceModels} from './spruce'
import {registerTrees} from './alpine'

function woodland(vc){
 const mat=trackFinish(lit(0xffffff,vc))
 const finish=mat.onBeforeCompile
 mat.customProgramCacheKey=()=>'forest-floor'
 mat.onBeforeCompile=shader=>{
  finish(shader)
  Object.assign(shader.uniforms,landMaps(),{skyNoise:weather.skyNoise})
  shader.fragmentShader='uniform sampler2D skyNoise;\n'+soilCode+
   shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec3 grass=landSurface(scenePoint,normal,.12,0.,.61);
     float moss=texture2D(skyNoise,scenePoint.xz*.012).r;
     vec3 understory=diffuseColor.rgb*(.42+.75*moss);
     diffuseColor.rgb=mix(grass*vec3(.67,.87,.72),understory,.48);
   `)
 }
 return mat
}

export function dressForest(world){
 const spruce=spruceModels(),crowns=new Set()
 const vc={side:T.DoubleSide,vertexColors:true}
 const surfaces={Blacktop:paving.road,Edging:paving.edge,Meadow:woodland(vc),
  Ink:basic(0xffffff,vc),Enamel:trackFinish(lit(0xffffff,vc))}
 world.traverse(o=>{
  if(!o.isMesh)return
  const tag=o.material.name
  o.receiveShadow=tag!=='Ink'
  o.castShadow=tag==='Enamel'||tag==='Firs'
  if(tag==='Firs'){
   spruce(o)
   registerTrees(o)
   crowns.add(o.material)
  }else{
   if(!surfaces[tag])throw Error('Schwarzwaldring · '+tag)
   o.material=surfaces[tag]
  }
 })
 for(const mat of crowns){
  const needles=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'mist-firs'
  mat.onBeforeCompile=shader=>{
   needles(shader)
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 scenePoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     #include <opaque_fragment>`)
   groundMist(shader)
  }
 }
}
