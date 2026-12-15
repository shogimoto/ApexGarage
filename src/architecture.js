import * as T from 'three'
import {trackFinish} from './lighting'
import {length} from './physics'

// A single, mipmapped material for all of the buildings. UV regions identify
// the surfaces. This keeps glass, painted details and walls in one draw.
export function architecture(image){
 const atlas=new T.Texture(image)
 atlas.flipY=false
 atlas.colorSpace=T.SRGBColorSpace
 atlas.anisotropy=8
 atlas.needsUpdate=true
 const mat=trackFinish(new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide}),finish)
 const compile=mat.onBeforeCompile
 mat.customProgramCacheKey=()=>'costa-sol-buildings'
 mat.onBeforeCompile=shader=>{
   compile(shader)
   shader.vertexShader='varying float buildingSeed;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     #ifdef USE_INSTANCING
       vec3 origin=(modelMatrix*instanceMatrix)[3].xyz;
     #else
       vec3 origin=modelMatrix[3].xyz;
     #endif
     buildingSeed=fract(sin(dot(origin.xz,vec2(.1215,.7131)))*1597.3);
   `)
   shader.fragmentShader='varying float buildingSeed;\nuniform sampler2D skyNoise;\nuniform highp sampler2DArray probes;\n'+shader.fragmentShader
    .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 texel=vMapUv*2048.;
      vec3 worldN=inverseTransformDirection(normal,viewMatrix);
      vec3 eyeRay=normalize(cameraPosition-scenePoint);
      vec3 reflected=reflect(-eyeRay,worldN);
      bool front=texel.y<640. && texel.x<1920.;
      bool lounge=texel.x>896. && texel.x<1536. && texel.y>1024. && texel.y<1536.;
      bool metallic=(texel.y>=1920. && texel.x<1152.) || (texel.x>=1280. && texel.x<1792. && texel.y>=640. && texel.y<1024.);
      vec2 st=scenePoint.xz+scenePoint.y*vec2(.739,.366);
      float stain=texture2D(skyNoise,st*.074).r-.5;
      float grain=texture2D(skyNoise,st*.913).r-.5;
      vec3 surface=diffuseColor.rgb;
      if(front){
        float age=.92+.18*buildingSeed;
        diffuseColor.rgb*=mix(vec3(1.05,.82,.68),vec3(.92,1.,1.09),buildingSeed)*age;
        diffuseColor.rgb*=.72+.28*smoothstep(0.,.135,texel.y/640.);
      }
      if(!lounge){
        diffuseColor.rgb*=1.+grain*.18+stain*.14;
        // Recesses under the pit canopy and the overhanging balcony.
        if(scenePoint.x>10.25 && scenePoint.x<24.5 && abs(scenePoint.z+32.)<72.2){
          float occlusion=smoothstep(11.45,13.43,scenePoint.x);
          diffuseColor.rgb*=1.-.41*occlusion*(1.-smoothstep(4.6,5.2,scenePoint.y));
        }
      }
    `)
 }
 return mat
}

const finish=`
 float sunGlint=pow(max(0.,dot(reflected,daySun)),103.);
 float fresnel=pow(1.-clamp(dot(eyeRay,worldN),0.,1.),4.);
 float evening=smoothstep(.43,.97,dusk);
 if(lounge){
   // Look up the track panoramas at the building, independently of the
   // player's position. Windows sample the opposite coast as the car passes.
   vec2 pane=(texel-vec2(896.,1024.))/vec2(640.,512.);
   float glassMask=smoothstep(.012,.073,surface.b);
   float panels=floor(pane.x*4.);
   vec3 ray=normalize(reflected+vec3(.003*panels,.053+.008*panels,0.));
   vec2 sphere=vec2(atan(ray.z,ray.x)*.159154943+.5,asin(clamp(ray.y,-1.,1.))*.318309886+.5);
   float nLayers=float(textureSize(probes,0).z);
   float frame=fract(-scenePoint.z/${length.toFixed(5)})*nLayers;
   vec4 hit=mix(texture(probes,vec3(sphere,floor(frame))),texture(probes,vec3(sphere,mod(floor(frame)+1.,nLayers))),fract(frame));
   vec3 coast=hit.rgb/max(hit.a,.002);
   vec3 sky=mix(vec3(.67,.85,.98),vec3(.088,.37,.72),smoothstep(.0,.58,ray.y));
   sky=mix(sky,vec3(.96,.43,.20),dusk*(1.-smoothstep(.0,.7,ray.y))*.79);
   sky+=.17*stain;
   vec3 view=mix(sky,coast*coast*mix(vec3(.98,1.,1.04),vec3(.91,.67,.47),dusk),hit.a);
   vec3 reflectedLightColor=view*vec3(.61,.86,.98)+sunGlint*sunlight;
   float amt=.27+.43*fresnel;
   vec3 office=mix(outgoingLight*.78+surface*.14,reflectedLightColor,amt);
   float room=fract(sin(dot(floor(scenePoint.xz/3.),vec2(5.34,3.83))+floor(scenePoint.y/3.1))*155.3);
   office+=vec3(.51,.28,.098)*evening*(.15+.62*step(.48,room))*(1.-fresnel);
   float tube=smoothstep(.52,.87,surface.b);
   office+=vec3(.40,.53,.59)*tube;
   if(scenePoint.x< -80. && scenePoint.y>22.)office+=vec3(1.,.51,.1)*(.18+1.6*evening);
   outgoingLight=mix(outgoingLight,office,glassMask);
 }else if(front){
   vec2 local=vec2(mod(texel.x,640.),texel.y)/640.;
   vec2 panes=floor(local*vec2(texel.x>640.&&texel.x<1280.?3.:4.,3.));
   float occupancy=fract(sin(dot(panes,vec2(11.73,2.4))+buildingSeed*22.05)*893.47);
   float glass=smoothstep(.005,.041,surface.b-surface.r)*(1.-smoothstep(.105,.32,surface.r));
   outgoingLight+=glass*(vec3(.027,.064,.11)*(.33+fresnel)+vec3(1.,.51,.147)*evening*step(.44,occupancy)*.93);
   outgoingLight+=surface*.075;
 }else if(metallic){
   outgoingLight+=vec3(.067,.098,.153)*fresnel+.25*sunlight*sunGlint;
 }else if(texel.x>=1920. && texel.y<640.){
   if(surface.r>.91 && surface.g>.84 && surface.b<.64)outgoingLight+=vec3(.91,.73,.38);
   if(scenePoint.x>10. && scenePoint.x<14. && surface.b>.65 && surface.r>.93 && scenePoint.y<8.72)outgoingLight+=vec3(.79,.71,.56)*(.54+evening);
   if(scenePoint.y>23.7 && scenePoint.x>16. && scenePoint.x<20. && surface.r>.9)outgoingLight+=vec3(1.,.03,.005);
 }else if(texel.y>1536. && texel.x<1152. && texel.y<1920.){
   outgoingLight+=surface*(.23+.46*evening);
 }
`
