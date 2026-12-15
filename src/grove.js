import {meadow} from './soil'
import {plant} from './tufts'
import * as T from 'three'
import {weather,trackFinish} from './lighting'

// One texture for all four species. The same deformation is evaluated for the
// camera and light so that moving branches don't pull away from their shadows.
function breeze(shader){
 shader.uniforms.breezeTime=weather.elapsed
 shader.vertexShader='uniform float breezeTime;\nvarying vec3 vGrove;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  #ifdef USE_INSTANCING
    mat4 plant=modelMatrix*instanceMatrix;
  #else
    mat4 plant=modelMatrix;
  #endif
  vec3 anchor=plant[3].xyz;
  float tone=fract(sin(dot(anchor.xz,vec2(.736,1.635)))*848.);
  float leaf=1.-step(.667,uv.x)*step(.5,uv.y);
  float blade=leaf*(1.-fract(uv.y*2.));
  float height=clamp(position.y*.084,0.,1.);
  float phase=dot(anchor.xz,vec2(.093,.069));
  float gust=sin(breezeTime*1.29+phase)+.44*sin(breezeTime*2.27-phase*.64);
  float ripple=sin(breezeTime*3.1+phase+dot(position,vec3(1.6,.59,.78)));
  float bend=(.071*height*height+.030*blade)*gust+.019*blade*ripple;
  vec3 push=vec3(bend,.016*blade*ripple,.38*bend+.017*gust*blade);
  transformed+=push*mat3(plant)/max(.25,dot(plant[0].xyz,plant[0].xyz));
  vGrove=vec3(leaf,tone,blade);
 `)
}
export function growTrees(image,coverage){
 const atlas=new T.Texture(image)
 atlas.flipY=false
 atlas.colorSpace=T.SRGBColorSpace
 atlas.anisotropy=4
 atlas.needsUpdate=true
 const props={map:atlas,alphaTest:.395,side:T.DoubleSide}
 const material=trackFinish(new T.MeshLambertMaterial({...props,vertexColors:true,alphaToCoverage:coverage}))
 material.shadowSide=T.DoubleSide
 const lit=material.onBeforeCompile
 material.customProgramCacheKey=()=>'mediterranean-grove'
 material.onBeforeCompile=shader=>{
   lit(shader)
   breeze(shader)
   shader.fragmentShader='varying vec3 vGrove;\n'+shader.fragmentShader
     .replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       // The custom normals follow the crown, on both sides of each spray.
       if(vGrove.x>.5)normal*=faceDirection;
       vec3 variety=mix(vec3(.82,.93,1.05),vec3(1.31,1.10,.77),vGrove.y);
       diffuseColor.rgb*=mix(vec3(.94+.14*vGrove.y),variety*1.16,vGrove.x);
     `)
     .replace('#include <opaque_fragment>',`
       if(vGrove.x>.5){
         vec3 ray=normalize(scenePoint-cameraPosition);
         float lightThrough=max(0.,dot(ray,daySun));
         float rim=lightThrough*lightThrough;
         vec3 filtered=mix(vec3(.72,.93,.48),vec3(1.,.72,.24),dusk);
         float leafLight=(.15+.45*rim*rim)*(.6+.65*vGrove.z);
         outgoingLight+=diffuseColor.rgb*(leafLight*filtered+.085*vec3(.52,.79,.97));
       }
       #include <opaque_fragment>
     `)
 }
 const depth=new T.MeshDepthMaterial({...props,depthPacking:T.RGBADepthPacking})
 depth.onBeforeCompile=breeze
 depth.customProgramCacheKey=()=>'grove-shadow'
 return {material,depth}
}


// Accumulate diffuse occlusion in a small world-space atlas. Sun shadows are
// dynamic within the shadow camera. This layer keeps roots and the soil below
// dense crowns dark when trees are further from the car.
export function shadeRoots(world){
 const width=1536,height=2048
 const raster=new Uint8Array(width*height)
 const Q=new T.Matrix4(),p=new T.Vector3(),scale=new T.Vector3()
 world.updateMatrixWorld(true)
 function footprint(x,z,radius,depth){
   const u=(x+32)*1.75-.5,v=(z+628)*1.7-.5
   const r=radius*1.72,inv=1/(r*r)
   for(let j=Math.max(0,Math.floor(v-r));j<=Math.min(height-1,Math.ceil(v+r));j++){
    for(let i=Math.max(0,Math.floor(u-r));i<=Math.min(width-1,Math.ceil(u+r));i++){
     const w=1-((u-i)*(u-i)+(v-j)*(v-j))*inv
     if(w<=0)continue
     const k=j*width+i
     raster[k]+=Math.round((255-raster[k])*w*w*depth)
    }
   }
 }
 let ground
 world.traverse(o=>{
   if(!o.isMesh)return
   if(o.name.startsWith('Meadow'))ground=o
   if(!/^(Pino|Mastic|Phoenix|Cipresso)/.test(o.name))return
   const pine=o.name.startsWith('Pino'),bush=o.name.startsWith('Mastic'),palm=o.name.startsWith('Phoenix')
   for(let j=0;j<(o.count||1);++j){
    if(o.isInstancedMesh){o.getMatrixAt(j,Q);Q.premultiply(o.matrixWorld)}else Q.copy(o.matrixWorld)
    p.setFromMatrixPosition(Q);scale.setFromMatrixScale(Q)
    const s=scale.x
    footprint(p.x,p.z,s*(pine?6.7:palm?3.7:bush?2.45:3.43),palm?.33:.59)
    footprint(p.x,p.z,Math.max(1.05,s*(bush?1.77:1.41)),.974)
   }
 })
 if(!ground)return
 const map=new T.DataTexture(raster,width,height,T.RedFormat)
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 meadow(ground,map)
 meadow(world.getObjectByName('Riviera'),map)
 plant(world,ground,map)
}
