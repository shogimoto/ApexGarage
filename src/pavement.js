import {soilCode,landMaps,shoulderPlanting} from './soil'
import * as T from 'three'
import {treadMap,sampleTraces} from './traces'
import {trackFinish} from './lighting'

// Both the tarmac and the verge use lap coordinates. The first UV spans the
// 14.254 m road and the second is continuous from the grid through the last bend.
function tile(image,loopAcross){
 const t=new T.Texture(image)
 t.colorSpace=T.NoColorSpace
 t.flipY=false
 t.wrapS=loopAcross?T.RepeatWrapping:T.ClampToEdgeWrapping
 t.wrapT=T.RepeatWrapping
 t.anisotropy=8
 t.needsUpdate=true
 return t
}
// Project the current mirrored city view back onto the local road plane.
export const wetLook={
 tailCount:{value:0},tailAxis:{value:Array.from({length:8},()=>new T.Vector4())},
 brakeLevel:{value:new Float32Array(8)},wetFrame:{value:null},wetMatrix:{value:new T.Matrix4()},wetPass:{value:0}}
const shared=`
uniform sampler2D basalt,rubber,skyNoise,wetFrame;
uniform mat4 wetMatrix;
uniform float wetPass;
uniform int tailCount;
uniform vec4 tailAxis[8];
uniform float brakeLevel[8];
uniform highp sampler2DArray trackTrace;
varying vec2 vLap;
uniform float fullLap,pitchM;
float band(float x,float h,float w){
  // Box filtering keeps paint thin at distant or grazing angles.
  return smoothstep(-w,w,x+h)-smoothstep(-w,w,x-h);
}
float gap(float s,float spacing){
  return abs(fract(s/spacing+.5)-.5)*spacing;
}
float boxMark(vec2 p,vec2 size,vec2 fw){
  return band(p.x,size.x,fw.x)*band(p.y,size.y,fw.y);
}
`
const detail=`
 vec2 r=vec2((vLap.x-.5)*14.254,vLap.y*fullLap);
 float d=abs(r.x);
 vec2 fw=max(fwidth(r)*.59,vec2(.00045));
 float closeUp=1.-smoothstep(.030,.31,fw.y);
 // Interleave millimetre stone, a coarser bed of grit and metre-scale patches.
 // Whole repeats along the lap make the surface seamless at s=0.
 vec3 chips=texture2D(basalt,vec2(r.x*.312,vLap.y*789.)).rgb-.502;
 vec3 stones=texture2D(basalt,vec2(-r.x*.104,vLap.y*263.)+vec2(.243,.682)).rgb-.502;
 vec2 coarse=scenePoint.xz;
 float bed=texture2D(skyNoise,coarse*.0251).r-.5;
 float mottle=texture2D(skyNoise,coarse*.1221+bed*.078).r-.5;
 float grit=chips.r*1.95+stones.r*1.04;
 float detailGrade=clamp(1.+grit+bed*.45+mottle*.36,.43,1.7);
 float smear=clamp(.17+.71*bed+.37*mottle,0.,.55);
 vec3 Nv=normal;
 vec3 baseN=inverseTransformDirection(normal,viewMatrix);
 vec2 grad=chips.gb*.41+stones.gb*.173;
 float paint=0.;
 float compound=0.;
 float gloss=0.;
`
const surface=`
 float used=texture2D(rubber,vLap).r;
 ${sampleTraces}
 float broken=texture2D(skyNoise,vec2(r.x*.32,vLap.y*41.)).r-.5;
 float longGrain=texture2D(basalt,vec2(r.x*.14,vLap.y*12.)).r-.502;
 float scuff=clamp(used*(1.+.47*broken+.44*longGrain+chips.r*.22),0.,1.);
 float dusty=smoothstep(4.35,6.99,d);
 float edgeDirt=clamp(dusty*(.59+bed*.93+mottle*.76),0.,1.);
 float seamPos=r.x+bed*.043+mottle*.027;
 float joint=band(abs(seamPos)-2.38,.014,fw.x);
 joint*=smoothstep(-.19,.13,bed+.35*mottle)*.42;
 float seamEdge=band(abs(seamPos)-2.38,.081,fw.x)*.063;
 float marble=smoothstep(.116,.248,-stones.r)*smoothstep(-.018,.17,broken+bed);
 float crumbs=marble*edgeDirt*closeUp;
 vec3 bedColor=mix(vec3(.122,.129,.143),vec3(.170,.161,.143),.57*edgeDirt);
 bedColor*=detailGrade*(1.+.12*longGrain+.065*broken)*(1.-joint-seamEdge);
 // Rubber darkens the broad racing groove and polishes the aggregate under it.
 compound=clamp(scuff+.68*crumbs,0.,1.);
 bedColor*=1.-compound*.805;
 vec3 white=vec3(.825,.829,.785);
 vec3 gold=vec3(.967,.656,.028);
 vec3 paintColor=white;
 float lateral=r.x+.009*mottle+.008*chips.r;
 paint=band(abs(lateral)-6.9245,.1205,fw.x);
 float s=r.y>fullLap*.5?r.y-fullLap:r.y;
 float slot=floor(s*.1);
 float side=1.-2.*mod(slot,2.);
 vec2 xy=vec2(r.x-side*3.12,s-10.*slot-5.);
 float top=boxMark(xy,vec2(1.465,.0685),fw);
 float rails=boxMark(vec2(abs(xy.x)-1.41,xy.y+.68),vec2(.0555,.7295),fw);
 float goldStripe=boxMark(xy+vec2(0.,.36),vec2(.74,.041),fw);
 float inGrid=1.-step(7.5,abs(slot));
 paint=max(paint,inGrid*max(max(top,rails),goldStripe));
 paintColor=mix(paintColor,gold,goldStripe*inGrid);
 float finish=boxMark(vec2(r.x,s-31.),vec2(6.8,.4),fw);
 float cx=band(gap(r.x-.2,.8),.2,fw.x);
 float cy=band(s-30.8,.2,fw.y);
 float checks=mix(cx,1.-cx,cy);
 checks=mix(checks,.5,smoothstep(.18,.49,max(fw.x,fw.y)));
 paintColor=mix(paintColor,mix(vec3(.021,.031,.047),white,checks),finish);
 paint=max(paint,finish);
 if(city>.5){
   float dash=band(gap(r.y,11.),1.81,fw.y);
   float mark=band(d-2.37,.076,fw.x)*dash*smoothstep(79.,87.,abs(s));
   float crossing=band(gap(r.x,1.3),.38,fw.x)*band(d,6.45,fw.x)*
     (band(s-117.,2.8,fw.y)+band(s+135.,2.8,fw.y));
   paint=max(paint,.89*max(mark,crossing));
   bedColor*=vec3(.29,.335,.47);
 }
 float chipLoss=smoothstep(.095,.321,-chips.r-.59*stones.r+.29*mottle);
 float wear=clamp(.045+chipLoss*.61+(mottle+bed)*.18+compound*.36,.0,.76);
 paintColor*=clamp(.94+grit*.54-smear*.21,.48,1.17);
 paint*=1.-wear;
 diffuseColor.rgb=mix(bedColor,paintColor,paint);
 gloss=.34+.31*compound+.18*paint;
 grad*=1.-.41*compound-.5*paint;
`
const verges=`
 // Concrete joint every two metres. Each slab carries a small chamfer.
 float kerb=1.-step(8.15,d);
 float strip=step(8.15,d)*(1.-step(9.28,d));
 float concrete=step(9.28,d);
 float groove=gap(r.y,pitchM);
 float gapLine=band(groove,.021,fw.y);
 float recessed=band(groove,.067,fw.y);
 float crossJoint=(gapLine*.48+recessed*.099)*(kerb+concrete*.58);
 float chamfer=band(gap(r.y-.043,pitchM),.024,fw.y)*kerb;
 float joint=(band(d-8.15,.022,fw.x)+band(d-9.28,.018,fw.x))*.56;
 float rut=texture2D(skyNoise,vec2(r.x*.32,vLap.y*59.)).r-.5;
 float dry=clamp(.26+.84*mottle+.92*bed+.48*rut,0.,.79);
 float trav=1.-smoothstep(7.14,8.48,d);
 float scuffed=smoothstep(.18,.49,-chips.r-.42*stones.r+bed*.6+rut*.22);
 vec3 slab=diffuseColor.rgb;
 slab=mix(slab,vec3(.394,.371,.342),scuffed*(.74+.21*trav));
 float edge=band(d-8.237,.039,fw.x);
 slab=mix(slab,vec3(.81,.8,.755),edge*(.85-.5*scuffed));
 // A recessed run of drain grates in the apron next to the crash wall.
 float grate=band(d-9.964,.193,fw.x)*band(gap(r.y-pitchM,pitchM*6.),.571,fw.y);
 float grille=band(d-9.964,.148,fw.x)*band(gap(r.y,pitchM/23.),.021,fw.y);
 slab=mix(slab,vec3(.092,.098,.101)*(.98-grille*.88),grate);
 slab*=1.-.49*smoothstep(9.55,10.48,d);
 slab*=clamp(.95+grit*.51-bed*.16+mottle*.24,.46,1.4);
 slab*=max(.15,1.-joint-crossJoint+chamfer*.19);
 slab*=1.-dry*(.2+.49*trav);
 diffuseColor.rgb=slab;
 paint=kerb+strip;
 gloss=.55-.23*dry;
 if(canyon>.5){
   float sand=smoothstep(8.13,8.21,d+rut*.14);
   vec3 shoulder=vec3(.71,.32,.13)*clamp(.87+grit+bed+mottle+rut,.43,1.35);
   diffuseColor.rgb=mix(diffuseColor.rgb,shoulder,sand);
   paint*=1.-sand;
   gloss*=1.-sand;
 }
 grad*=.53;
`
const finish=`
 // Dry binder has a broad glancing sheen. Dark rubber reflects more of
 // the sky, while aggregate breaks up reflections at shorter distances.
 vec3 viewDir=normalize(cameraPosition-scenePoint);
 float inc=clamp(dot(viewDir,baseN),0.,1.);
 float grazing=pow(1.-inc,4.);
 vec3 micro=inverseTransformDirection(normal,viewMatrix);
 vec3 refl=reflect(-viewDir,micro);
 float lobe=pow(max(0.,dot(refl,daySun)),mix(18.,68.,gloss));
 float sunlit=clamp(reflectedLight.directDiffuse.r/max(.0001,diffuseColor.r*daySun.y*.7),0.,1.);
 if(city>.5){
   float sceneDistance=distance(cameraPosition,scenePoint);
   float splash=smoothstep(-.18,.19,mottle+.84*bed+.035*grit);
   float shine=clamp(.24+.63*grazing+.19*splash,.2,.91);
   float pulse=pow(.5+.5*cos(r.y*.2244),3.);
   vec3 tint=mix(vec3(.011,.215,.64),vec3(.58,.018,.137),smoothstep(0.,1.,sin(r.y*.027)*.47+.5-r.x*.1));
   outgoingLight+=tint*(.025+.078*pulse)*smoothstep(1.,9.,d);
   outgoingLight+=vec3(.014,.019,.042)*(.46+pulse)+paint*.094*diffuseColor.rgb;
   if(wetPass>.5){
     // A pair of narrow red streaks is too small to survive the roughness
     // filter of the half-size mirror. Resolve the lamp footprints separately.
     for(int i=0;i<8;i++){
       if(i>=tailCount)break;
       vec4 tail=tailAxis[i];
       vec2 delta=scenePoint.xz-tail.xy;
       if(dot(delta,delta)>35.)continue;
       float l=-dot(delta,tail.zw);
       float u=abs(dot(delta,vec2(-tail.w,tail.z)))+.12*mottle;
       vec2 falloff=vec2((u-.69)*3.65,(l-3.13)*1.13);
       float red=exp(-dot(falloff,falloff))*(.084+brakeLevel[i]*.32);
       outgoingLight+=vec3(1.,.017,.009)*red*clamp(1.+grit+mottle,.22,1.42);
     }
     vec4 coord=wetMatrix*vec4(scenePoint,1.);
     vec2 st=coord.xy/max(.01,coord.w)*.5+.5;
     vec2 border=smoothstep(vec2(.0),vec2(.045),min(st,1.-st));
     float blend=border.x*border.y*(1.-smoothstep(52.,142.,sceneDistance));
     vec2 distort=vec2(grad.x*.027+bed*.01,grad.y*.19+mottle*.092+bed*.042);
     st+=distort*(1.28-.77*splash);
     float blur=1.55-splash*.92+clamp(sceneDistance*.011,0.,1.);
     vec2 v=vec2(.0006,.013-.007*splash);
     vec3 env=textureLod(wetFrame,st,blur).rgb*.4;
     env+=.22*(textureLod(wetFrame,st-v,blur).rgb+textureLod(wetFrame,st+v,blur).rgb);
     env+=.08*(textureLod(wetFrame,st-v*2.5,blur).rgb+textureLod(wetFrame,st+v*2.5,blur).rgb);
     outgoingLight+=env*blend*shine*(.71+.38*splash)*clamp(1.+grit*.56,.45,1.4)*(1.-.72*paint);
   }
 }else{
 vec3 sky=mix(vec3(.092,.148,.239),vec3(.24,.126,.112),dusk);
 float openAir=(1.-cover.x)*(.42+.58*sunlit);
 outgoingLight+=sky*(.052+.155*gloss)*grazing*openAir;
 outgoingLight+=sunlight*sunlit*(.014+.20*gloss)*(.095+.91*grazing)*lobe;
 }
`
export function createSurface(images){
 const basalt=tile(images[0],true),rubber=tile(images[1],false)
 function layer(edge){
   const mat=trackFinish(new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:edge}),finish)
   const light=mat.onBeforeCompile
   mat.customProgramCacheKey=()=>edge?'paddock-concrete':'road-bitumen'
   mat.onBeforeCompile=shader=>{
     light(shader)
     Object.assign(shader.uniforms,wetLook,{basalt:{value:basalt},rubber:{value:rubber},trackTrace:{value:treadMap}})
     shader.vertexShader='varying vec2 vLap;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLap=uv;')
     if(edge)Object.assign(shader.uniforms,landMaps())
     shader.fragmentShader=shared+(edge?soilCode:'')+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       ${detail}
       ${edge?verges:surface}
       normal=normalize(Nv+mat3(viewMatrix)*vec3(grad.x,0.,grad.y));
       ${edge?shoulderPlanting:''}
     `)
   }
   return mat
 }
 return {road:layer(false),edge:layer(true)}
}

