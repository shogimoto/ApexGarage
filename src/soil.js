import * as T from 'three'
import {trackFinish} from './lighting'

// All layers share a metric, world-space projection. Narrow patches fade
// through the mip chain instead of crawling across the road at speed.
function texture(image,linear=false){
 const t=new T.Texture(image)
 t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.flipY=false;t.anisotropy=4;t.needsUpdate=true
 return t
}
let materials
export function landMaps(){
 if(!materials)materials={
   turfTile:{value:texture(terrainImages[0])},shaleTile:{value:texture(terrainImages[1])},
   grainTile:{value:texture(terrainImages[2],true)}
 }
 return materials
}

// Keep the painted run-off around the pits and the covered gallery.
export const greenSectors=[[160,624],[800,2366]]
const laneExpression=greenSectors.map(([a,b])=>'band(sLap-'+(a+b)/2+'.,'+(b-a)/2+'.,edgeWidth)').join('+')
export const shoulderPlanting=`
 float sLap=r.y;
 float edgeWidth=max(.016,fw.y);
 float openSection=forest>.5 ? 1. : alpine+city+canyon>.5 ? 0. : clamp(${laneExpression},0.,1.);
 float ragged=.041*mottle+.026*chips.r;
 float grassStrip=smoothstep(8.156-fw.x,8.178+fw.x,d+ragged)*openSection;
 float bare=max(1.-smoothstep(8.15,8.38,d+ragged),smoothstep(10.13,10.43,d+ragged));
 vec3 earthN=normal;
 vec3 bank=landSurface(scenePoint,earthN,0.,bare*.91,1.);
 bank*=1.-.56*smoothstep(9.78,10.46,d);
 diffuseColor.rgb=mix(diffuseColor.rgb,bank,grassStrip);
 normal=normalize(mix(normal,earthN,grassStrip));
 gloss*=1.-grassStrip;
`
export const soilCode=`
uniform sampler2D turfTile,shaleTile,grainTile;
vec3 landSurface(vec3 positionWS,inout vec3 viewN,float shade,float wear,float cut){
 vec3 n=normalize((vec4(viewN,0.)*viewMatrix).xyz);
 float fall=1.-abs(n.y);
 vec2 p=positionWS.xz;
 // Vertical coast faces use a separate, upright projection.
 if(fall>.89)p=vec2(p.y,positionWS.y);
 float mass=texture2D(skyNoise,p*.0043+.283).r-.5;
 float patchy=texture2D(skyNoise,p*.018+mass*.052).r-.5;
 float clod=texture2D(skyNoise,p*.082+vec2(.24,.56)).r-.5;
 float fleck=texture2D(skyNoise,p*.29).r-.5;
 vec2 uv=mat2(.8,.6,-.6,.8)*p;
 vec2 grassUV=uv*.269,gritUV=p*.322;
 vec3 blade=texture2D(turfTile,grassUV).rgb;
 vec3 rock=texture2D(shaleTile,gritUV).rgb;
 vec3 base=texture2D(turfTile,vec2(-p.y,p.x)*.063).rgb;
 float mottling=clamp(2.4*(base.g-.221)+.53*clod,-.34,.38);
 float dry=smoothstep(-.105,.223,.88*mass+.68*patchy+.32*clod+.17*fleck+.16*mottling+.046);
 dry*=1.-.27*cut;
 vec3 canopy=mix(vec3(.71,.95,.79),vec3(1.63,1.05,1.21),dry);
 vec3 green=blade*canopy*(1.+mottling+.4*patchy+.2*fleck);
 float uphill=smoothstep(.04,.31,fall);
 float weathered=smoothstep(.13,.41,.83*patchy+.47*mass-.4*clod+.22*fleck+.42*uphill);
 float bare=max(wear,weathered*(1.-cut*.78));
 bare=max(bare,max(smoothstep(.135,.34,fall+.033*clod),smoothstep(.41,.89,shade+.21*clod)));
 float limestone=smoothstep(.08,.26,fall+.093*mass);
 rock=mix(rock,rock.rrr*vec3(1.14,1.038,.86),limestone);
 rock*=clamp(1.04+.76*mass-.39*clod+.23*patchy,.54,1.45);
 vec3 earth=mix(green,rock,bare);
 // The two halves of this linear atlas encode tangent slopes for
 // grass and pebbles. The colours above are independent sRGB samples.
 vec2 gu=fract(grassUV)*.992+.004,ru=fract(gritUV)*.992+.004;
 vec2 tg=textureGrad(grainTile,gu*vec2(.5,1.),dFdx(grassUV)*vec2(.496,.992),dFdy(grassUV)*vec2(.496,.992)).rg-.502;
 vec2 tr=textureGrad(grainTile,vec2(.5,0.)+ru*vec2(.5,1.),dFdx(gritUV)*vec2(.496,.992),dFdy(gritUV)*vec2(.496,.992)).rg-.502;
 vec2 bump=mix(mat2(.8,-.6,.6,.8)*tg,tr,bare);
 viewN=normalize(viewN+mat3(viewMatrix)*vec3(bump.x,0.,bump.y)*1.17);
 return earth*mix(vec3(1.),vec3(.39,.34,.29),shade);
}
`
// Blender exports separate vertices at the old face colour boundaries.
// Average their normals without rounding the cliff at the water's edge.
export function meadow(ground,map){
 const g=ground.geometry,{position,normal}=g.attributes
 const weld=new Map(),key=i=>position.getX(i)*4096+position.getZ(i)
 for(let i=0;i<position.count;i++){
   if(Math.abs(normal.getY(i))<.035)continue
   const id=key(i)
   if(!weld.has(id))weld.set(id,new T.Vector3())
   weld.get(id).add(new T.Vector3().fromBufferAttribute(normal,i))
 }
 for(const v of weld.values())v.normalize()
 for(let i=0;i<position.count;i++){
   if(Math.abs(normal.getY(i))<.035)continue
   const n=weld.get(key(i))
   normal.setXYZ(i,n.x,n.y,n.z)
 }
 normal.needsUpdate=true
 const soil=trackFinish(new T.MeshLambertMaterial({side:T.DoubleSide}))
 const previous=soil.onBeforeCompile
 soil.customProgramCacheKey=()=>'coastal-floor'
 soil.onBeforeCompile=shader=>{
   previous(shader)
   Object.assign(shader.uniforms,landMaps(),{groveMask:{value:map}})
   shader.fragmentShader='uniform sampler2D groveMask,skyNoise;\n'+soilCode+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec2 groundUV=(scenePoint.xz+vec2(32.,628.))*vec2(1.75/1536.,1.7/2048.);
     float shelter=texture2D(groveMask,groundUV).r;
     diffuseColor.rgb=landSurface(scenePoint,normal,shelter,0.,0.);
   `)
 }
 ground.material=soil
 ground.receiveShadow=true
}
