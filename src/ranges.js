import * as T from 'three'
import {weather} from './lighting'

// One pair of embedded atlases covers every range. The second UV set
// stores local horizon angles towards the midday sun and the sunset.
export function rangeMaterial(images){
 const maps=images.map((img,i)=>{
   const tex=new T.Texture(img)
   tex.flipY=false
   tex.anisotropy=4
   tex.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace
   tex.needsUpdate=true
   return tex
 })
 return new T.ShaderMaterial({
  uniforms:{...weather,rockColor:{value:maps[0]},rockNormals:{value:maps[1]}},
  vertexShader:`
    #ifndef USE_UV1
    attribute vec2 uv1;
    #endif
    varying vec2 vTerrain,vHorizon;
    varying vec3 vSurface,vCoarse;
    void main(){
      vTerrain=uv;
      vHorizon=1.57079633*vec2(uv1.x,1.-uv1.y);
      vSurface=(modelMatrix*vec4(position,1.)).xyz;
      vCoarse=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(vSurface,1.);
    }`,
  fragmentShader:`
    varying vec2 vTerrain,vHorizon;
    varying vec3 vSurface,vCoarse;
    uniform sampler2D rockColor,rockNormals,skyNoise;
    uniform vec3 daySun,sunlight;
    uniform float dusk,elapsed;
    void main(){
      vec3 v=vSurface-cameraPosition;
      float dist=max(1.,length(v));
      vec3 ray=v/dist;
      float alt=max(vSurface.y,0.);
      float elevation=asin(clamp(daySun.y,0.,1.));
      vec3 local=texture2D(rockNormals,vTerrain).xyz*2.-1.;
      vec3 n=normalize(mix(normalize(vCoarse),vec3(local.x,local.z,-local.y),.85));
      vec3 albedo=texture2D(rockColor,vTerrain).rgb;
      // Sample fine fractures in the vertical plane. The original overhead
      // map stretches along steep walls, where these beds are most visible.
      vec2 cut=vec2(dot(vSurface.xz,vec2(.81,.69)),alt+dot(vSurface.xz,vec2(.12,-.08)));
      float folded=texture2D(skyNoise,vSurface.xz*.0023).r-.5;
      cut.y+=folded*13.;
      float strata=texture2D(skyNoise,cut*vec2(.004,.016)).r-.5;
      float fissure=texture2D(skyNoise,cut*vec2(.027,.013)+folded*.06).r-.5;
      float cliff=1.-smoothstep(.42,.92,n.y);
      float grain=clamp(1.09*strata+.94*fissure,-.36,.33);
      float scrub=(1.-smoothstep(42.,141.,alt+folded*85.+grain*72.))*smoothstep(.26,.87,n.y+grain*.59);
      albedo=mix(albedo,vec3(.078,.149,.061)*(.87+folded*1.29),.83*scrub);
      albedo*=vec3(1.,.945,.84)*(.88+grain*(.84+.43*cliff));
      n=normalize(n+vec3(fissure,grain,-strata)*(.17+.65*cliff));
      float backlight=clamp(dot(daySun,ray),0.,1.);
      float shadeAngle=mix(vHorizon.x,vHorizon.y,1.-smoothstep(.20,.80,elevation));
      float sunAccess=smoothstep(-.075,.09,elevation-shadeAngle);
      // Large cloud shadows and direct light move with the lighting in the race.
      vec2 uvSky=(vSurface.xz+daySun.xz*(535.-alt)/(.16+daySun.y))*.000225+elapsed*vec2(.00062,-.00015);
      float cloudShade=1.-.33*smoothstep(.525,.665,texture2D(skyNoise,uvSky).r);
      float ndl=dot(n,daySun);
      vec3 ambient=mix(vec3(.34,.44,.60),vec3(.217,.23,.417),dusk);
      ambient*=.58+.42*max(n.y,0.)+.19*ndl;
      vec3 sunColor=mix(sunlight,vec3(1.,.33,.115),dusk*.59);
      float diffuse=max(0.,(ndl+.13)/1.13);
      vec3 scene=albedo*(ambient+sunColor*diffuse*sunAccess*cloudShade*(1.17+.54*dusk));
      // Rocks above the coastal haze stay distinct. Low ground fades earlier
      // and the forward-scattering glow is strongest towards the setting sun.
      float layer=exp(-alt*.0061);
      float density=mix(.00036,.00066,layer)*mix(1.,1.09,dusk);
      float air=1.-exp(-dist*density*(.77+.85*smoothstep(530.,1510.,dist)));
      float glow=pow(backlight,6.);
      vec3 mistDay=mix(vec3(.161,.295,.468),vec3(.35,.543,.72),layer);
      vec3 mistLate=mix(vec3(.19,.168,.28),vec3(.46,.312,.338),layer);
      vec3 mist=mix(mistDay,mistLate,dusk);
      mist+=glow*mix(vec3(.084,.079,.062),vec3(.34,.115,.045),dusk);
      vec3 color=mix(scene,mist,air);
      color+=dusk*sunColor*(.19*pow(backlight,42.)+.28*pow(backlight,162.))*(.36+.64*air);
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
 })
}

// Carry the limestone beds down to the two passes. The Blender rock is
// instanced. Weld only its shading normals, leaving the silhouette unchanged.
const softened=new WeakSet()
export function softenStone(geometry){
  if(softened.has(geometry))return
  softened.add(geometry)
  const {position,normal}=geometry.attributes
  const sums=new Map(),groups=[]
  const n=new T.Vector3(),p=new T.Vector3()
  for(let i=0;i<position.count;++i){
    const key=p.fromBufferAttribute(position,i).toArray().join(',')
    if(!sums.has(key))sums.set(key,new T.Vector3())
    groups.push(sums.get(key).add(n.fromBufferAttribute(normal,i)))
  }
  for(const a of sums.values())a.normalize()
  for(let i=0;i<normal.count;++i){
    n.fromBufferAttribute(normal,i).lerp(groups[i],.67).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
  normal.needsUpdate=true
}
export function localStone(material){
  const light=material.onBeforeCompile
  material.customProgramCacheKey=()=>'pass-limestone'
  material.onBeforeCompile=shader=>{
    light(shader)
    shader.fragmentShader='uniform sampler2D skyNoise;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // Project onto three planes for continuous detail on side walls and tops.
      vec3 stoneN=inverseTransformDirection(normal,viewMatrix);
      vec3 weight=stoneN*stoneN;
      vec3 rock=scenePoint;
      rock.y+=dot(rock.xz,vec2(.12,-.08));
      float warp=texture2D(skyNoise,rock.xz*.052).r-.5;
      rock.y+=warp*.87;
      vec3 beds=rock*vec3(.078,.34,.078);
      vec3 fissures=rock*vec3(.32,.08,.32);
      vec3 layers=vec3(texture2D(skyNoise,beds.yz).r,texture2D(skyNoise,beds.xz).r,texture2D(skyNoise,beds.xy).r)-.5;
      vec3 cut=vec3(texture2D(skyNoise,fissures.yz).r,texture2D(skyNoise,fissures.xz).r,texture2D(skyNoise,fissures.xy).r)-.5;
      float grain=dot(layers+.78*cut,weight);
      float cleft=1.-smoothstep(.012,.085,abs(grain+.091));
      vec3 chips=(layers.yzx+cut.zxy)*.58;
      normal=normalize(normal+mat3(viewMatrix)*chips);
      float scrub=smoothstep(.43,.88,stoneN.y)*smoothstep(.09,.29,warp-grain*.38);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.90,.92,.99),vec3(.101,.146,.060),scrub*.90);
      diffuseColor.rgb*=clamp(.93+grain*1.07+warp*.45-.23*cleft,.38,1.42)*(.71+.29*smoothstep(-.4,.48,stoneN.y));
    `)
  }
  return material
}
