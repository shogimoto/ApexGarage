import * as T from 'three'
import {at,course,length,step,clamp,sin,cos,mix,wrap} from './physics'

// Per-frame values are shared by the sky, water, track, glass and clear coat.
export const weather={
  daySun:{value:new T.Vector3()},skyTop:{value:new T.Color()},horizon:{value:new T.Color()},
  sunlight:{value:new T.Color()},dusk:{value:0},elapsed:{value:0},skyNoise:{value:null},
  forest:{value:0},mist:{value:new T.Vector3()},
  city:{value:0},canyon:{value:0},silver:{value:0},alpine:{value:0},fullLap:{value:length},pitchM:{value:step},
  probes:{value:null},lamp:{value:new T.Vector4()},forward:{value:new T.Vector4()}
}
const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight()
const up=new T.Vector3(0,1,0),right=new T.Vector3(),vertical=new T.Vector3()
const extent=46
export function initDay(scene,cloud){
  weather.skyNoise.value=cloud
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:240})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.000095
  sun.shadow.normalBias=.015
  scene.add(sun,sun.target,hemi)
}
export function ease(x){x=clamp(x,0,1);return x*x*(3-2*x)}
const sunset=new T.Color()
const tint=(out,a,b,t)=>out.setHex(a).lerp(sunset.setHex(b),t)
function shadowBudget(pixelBudget){
  // Match the existing frame-time controller. Avoid reallocating a target
  // on every resize or swapping in and out of a tier during a race.
  const size=pixelBudget<760000?1024:pixelBudget<1580000?1536:2048
  if(size===sun.shadow.mapSize.x)return
  sun.shadow.map?.dispose()
  sun.shadow.map=null
  sun.shadow.mapSize.set(size,size)
  sun.shadow.normalBias=.015*2048/size
  sun.shadow.bias=-.000095*2048/size
  sun.shadow.needsUpdate=true
}
export function illuminate(scene,c,race,choice,pixelBudget=2211840){
  shadowBudget(pixelBudget)
  // Race time advances only when driving. A time trial has a repeating daylight cycle.
  const phase=race.trial?.5-.5*cos(race.time*Math.PI/210):clamp(race.time/(race.laps*87),0,1)
  // The valley fills with cold air overnight. On dynamic laps, fog
  // burns off during the first quarter of the daylight cycle.
  const dawn=weather.forest.value*(choice===3?1:choice===0?1-ease(phase*4):0)
  weather.mist.value.set(dawn,c.y,race.time)
  const t=choice===0?phase:choice===1?-.53:choice===2?.76:1
  const warm=ease((t+.04)/1.04),late=ease((t-.53)/.47)
  const desert=weather.canyon.value
  const elev=mix(.684,desert ? .118 : .176,t),az=mix(1.038,desert ? .053 : .386,t),dir=weather.daySun.value
  const angle=mix(az,1.96,dawn),altitude=mix(elev,.24,dawn)
  dir.set(-sin(angle)*cos(altitude),sin(altitude),-cos(angle)*cos(altitude))
  // Snap the shadow projection in light space to keep long straight edges stable.
  const focus=sun.target.position.set(c.x+sin(c.yaw)*12,c.y,c.z-cos(c.yaw)*12)
  right.crossVectors(up,dir).normalize();vertical.crossVectors(dir,right)
  const unit=2*extent/sun.shadow.mapSize.x
  for(const axis of [right,vertical]){
    const p=focus.dot(axis)
    focus.addScaledVector(axis,Math.round(p/unit)*unit-p)
  }
  sun.position.copy(focus).addScaledVector(dir,116)
  tint(sun.color,0xffefd7,0xffb05c,warm)
  sun.intensity=2.92+.48*warm-.83*late
  tint(hemi.color,0xc3deff,0xa9b8e4,warm)
  tint(hemi.groundColor,0xbfa79e,0xbb8890,warm)
  hemi.intensity=1.94-.64*late
  // Sky shader uses display RGB. Fog, light and surface contributions use linear RGB.
  tint(weather.horizon.value,0xc1e4ff,0xffb58b,warm).convertLinearToSRGB()
  tint(weather.skyTop.value,0x0b5eb4,0x2c4079,warm).convertLinearToSRGB()
  tint(scene.fog.color,0xc2dcf1,0xffbd9a,warm)
  scene.fog.density=(weather.silver.value ? .00053 : weather.alpine.value ? .00048 : .00136)+.00022*warm
  weather.elapsed.value=race.time
  weather.sunlight.value.copy(sun.color)
  weather.dusk.value=warm
  if(weather.forest.value){
    scene.fog.density=.00144+.00186*dawn
    tint(hemi.groundColor,0x829771,0x81706b,warm)
    hemi.intensity=1.64-.48*late
    if(dawn>0){
      scene.fog.color.lerp(sunset.setHex(0xc8d7dc),dawn)
      weather.horizon.value.lerp(sunset.setHex(0xffdfae).convertLinearToSRGB(),dawn)
      weather.skyTop.value.lerp(sunset.setHex(0x447897).convertLinearToSRGB(),dawn)
      sun.color.lerp(sunset.setHex(0xffd69a),dawn)
      weather.sunlight.value.copy(sun.color)
      hemi.color.lerp(sunset.setHex(0xb7d2ef),dawn)
    }
  }
  if(desert){
    tint(weather.horizon.value,0xffedcf,0xff9154,warm).convertLinearToSRGB()
    tint(weather.skyTop.value,0x155097,0x46377d,warm).convertLinearToSRGB()
    tint(scene.fog.color,0xf4cbad,0xf79978,warm)
    scene.fog.density=.00079+.00015*warm
    tint(hemi.color,0xdbe5ff,0xd2c3ff,warm)
    tint(hemi.groundColor,0xffc7a2,0xf58871,warm)
  }
  if(weather.city.value){
    const midnight=choice===0?.34+.66*phase:[0,0,.57,1][choice]
    tint(weather.horizon.value,0x674186,0x192856,midnight).convertLinearToSRGB()
    tint(weather.skyTop.value,0x101844,0x030619,midnight).convertLinearToSRGB()
    tint(scene.fog.color,0x423e75,0x1d2951,midnight)
    scene.fog.density=.00184
    sun.color.setHex(0xb6d5ff)
    sun.intensity=1.38-.41*midnight
    hemi.color.setHex(0xacc4ff)
    hemi.groundColor.setHex(0xb378ca)
    hemi.intensity=1.12-.23*midnight
    weather.sunlight.value.setRGB(.05,.074,.15)
    weather.dusk.value=midnight
  }
  let tunnel=0
  for(const t of course.tunnels)tunnel=Math.max(tunnel,ease((c.s-t.start+25)/19)*ease((t.end+14-c.s)/13))
  weather.lamp.value.set(c.x,c.y+.69,c.z,Math.max(late,tunnel,weather.city.value))
  weather.forward.value.set(sin(c.yaw+c.steer*.23),-cos(c.yaw+c.steer*.23),Math.tan(c.grade)*cos(c.yaw-c.a),c.brake)
}

export const skyCode=`
uniform vec3 daySun, horizon, skyTop, sunlight;
uniform float elapsed,dusk,city,canyon;
uniform sampler2D skyNoise;
vec3 skyRGB(vec3 dir){
  float y=max(.001,dir.y);
  float nearSun=max(dot(dir,daySun),0.);
  vec3 col=mix(horizon,skyTop,pow(smoothstep(-.046,.6,y),.43));
  vec2 drift=vec2(.00062,-.00015)*elapsed;
  vec2 q=dir.xz/(y+.04)*.091+drift;
  float n=texture2D(skyNoise,q).r*.78+texture2D(skyNoise,q*2.9+drift*.5).r*.22;
  float m=texture2D(skyNoise,q*.33+1.6).r;
  if(canyon>.5){
    float streak=texture2D(skyNoise,q*vec2(.36,1.9)).r;
    float dust=exp(-y*6.)*dusk;
    float glow=pow(nearSun,9.);
    col=mix(col,horizon,.82*dust+.33*glow);
    col+=vec3(.28,.071,.021)*dusk*exp(-abs(y-.24)*9.);
    float cloud=smoothstep(.54,.65,streak*.67+n*.33)*smoothstep(.035,.18,y);
    vec3 vapor=mix(vec3(1.,.972,.88),mix(vec3(1.,.56,.34),vec3(.46,.22,.38),smoothstep(.55,.72,streak)),dusk);
    col=mix(col,vapor,cloud*.87);
    col+=vec3(.28,.14,.035)*glow+vec3(.4,.22,.07)*pow(nearSun,133.);
    return mix(col,vec3(1.,1.,.89),smoothstep(.99917,.99934,nearSun));
  }
  float a=smoothstep(.509,.644,n+.32*(m-.48))*smoothstep(.015,.12,y);
  if(city>.5){
    float moon=dot(dir,normalize(vec3(-.25,.25,-1.)));
    float halo=.21*pow(max(0.,moon),184.);
    float disc=smoothstep(.99951,.99957,moon);
    return col+a*vec3(.058,.046,.102)+vec3(.72,.86,1.)*(halo+disc*.8)*(1.-a*.7);
  }
  vec3 cloudBase=mix(vec3(.735,.817,.923),vec3(.48,.39,.52),dusk);
  vec3 cloudLit=mix(vec3(1.,.992,.965),vec3(1.,.71,.51),dusk);
  col=mix(col,mix(cloudBase,cloudLit,smoothstep(.49,.65,n)),a);
  float halo=pow(nearSun,12.)*.55+pow(nearSun,110.)*.41;
  col=mix(col,mix(vec3(1.,.965,.876),vec3(1.,.689,.396),dusk),halo);
  col+=vec3(.66,.53,.30)*pow(nearSun,460.)*(1.-a*.57);
  return mix(col,vec3(1.,1.,.95),smoothstep(.99989,.999944,nearSun));
}
`

// Two layers are sampled for each car. The texture array uses the GPU's native
// wrap at the panorama seam. The empty texels show the live sky through trees.
const captures=new Map()
let frames=[]
export function loadProbes(data,route,W=192,H=96){
  const n=data.byteLength/(W*H*4)
  if(!Number.isInteger(n)||n<2||n>256)throw Error('Ungültige Panoramabilder')
  const env=new T.DataArrayTexture(new Uint8Array(data),W,H,n)
  env.magFilter=env.minFilter=T.LinearFilter
  env.wrapS=T.RepeatWrapping
  env.needsUpdate=true
  const samples=Array.from({length:n},(_,i)=>{
    const f=i*route.N/n,j=Math.floor(f),p=route.track[j],q=route.track[(j+1)%route.N]
    return new T.Vector4(mix(p.x,q.x,f-j),mix(p.y,q.y,f-j)+1.3,mix(p.z,q.z,f-j),i)
  })
  captures.set(route.id,{env,samples})
}
export function selectLighting(){
  const capture=captures.get(course.id)
  weather.probes.value=capture.env
  weather.silver.value=+(course.id==='silver')
  weather.forest.value=+(course.id==='wald')
  weather.canyon.value=+(course.id==='canyon')
  weather.alpine.value=+(course.id==='nero'||course.id==='silver')
  weather.city.value=+(course.id==='tokyo')
  weather.fullLap.value=length
  weather.pitchM.value=step
  frames=capture.samples
}
export function reflectionSet(){
  const local={fromProbe:{value:new T.Vector4()},toProbe:{value:new T.Vector4()},blendProbe:{value:0}}
  return {local,move(s){
    const u=course.straight?s-course.pylon+length/2:s
    const t=wrap(u,length)*frames.length/length,i=Math.floor(t)
    local.fromProbe.value.copy(frames[i])
    local.toProbe.value.copy(frames[(i+1)%frames.length])
    if(course.straight){
      local.fromProbe.value.z=-s+(t-i)*step
      local.toProbe.value.z=local.fromProbe.value.z-step
    }
    local.blendProbe.value=ease(t-i)
  }}
}
const reflectionCode=`
uniform highp sampler2DArray probes;
uniform vec4 fromProbe,toProbe;
uniform float blendProbe, gloss, stripe;
uniform vec3 band;
varying float lateral;
vec4 sampleScene(vec4 probe,vec3 p,vec3 ray){
  // Parallax on an approximate enclosure. Fade the correction on sky-facing rays.
  vec3 delta=p-probe.xyz;
  vec3 d=normalize(ray+delta*mix(.061,.019,smoothstep(.16,.88,ray.y)));
  vec2 uv=vec2(atan(d.z,d.x)*.159154943+.5,asin(clamp(d.y,-1.,1.))*.318309886+.5);
  return texture(probes,vec3(uv,probe.w));
}
vec3 environment(vec3 p,vec3 ray){
  vec4 hit=mix(sampleScene(fromProbe,p,ray),sampleScene(toProbe,p,ray),blendProbe);
  vec3 sceneColor=hit.rgb/max(hit.a,.001);
  sceneColor*=sceneColor*mix(vec3(1.,1.,1.02),vec3(.85,.55,.44),dusk);
  if(city>.5)sceneColor=hit.rgb*hit.rgb*1.41;
  vec3 sky=skyRGB(ray);
  return mix(sky*sky,sceneColor,hit.a);
}
`
// Derive the gallery planes from the same road frames Blender uses.
// Project between adjacent cross sections to keep the lamps centred on
// the ceiling even when the gallery is curved and descending.
const sections=Array.from({length:6},(_,i)=>at(671+i*16))
const vec=(x,z)=>'vec2('+x.toFixed(5)+','+z.toFixed(5)+')'
const sectionPlanes=sections.map((f,i)=>
  'float d'+i+'=dot(p.xz-'+vec(f.x,f.z)+','+vec(sin(f.a),-cos(f.a))+');').join('\n')
// The mountain tunnels follow nearly straight gradients. Generate their portal planes
// from the shared route samples instead of testing unrelated world coordinates.
import {courses} from './physics'
const mountainTunnels=path=>path.tunnels.map(t=>{
  const get=s=>path.track[Math.round(s/path.step)]
  const a=get(t.start),b=get(t.end),dx=b.x-a.x,dz=b.z-a.z,span=Math.hypot(dx,dz)
  return `{
   vec2 offset=p.xz-${vec(a.x,a.z)},axis=${vec(dx/span,dz/span)};
   float s=dot(offset,axis);
   if(abs(dot(offset,vec2(-axis.y,axis.x)))<15.&&s> -4.&&s<${(span+4).toFixed(4)}){
     float h=p.y-mix(${a.y.toFixed(4)},${b.y.toFixed(4)},s/${span.toFixed(4)});
     float roof=smoothstep(-2.,5.,min(s,${span.toFixed(4)}-s))*(1.-smoothstep(${t.height},${(t.height+1).toFixed(2)},h));
     float lamp=.5+.5*cos((s*1.005-1.)*.785398);
     return vec3(roof,roof*lamp*lamp,h);
   }
  }`
}).join('\n')
const alpineCode=mountainTunnels(courses.find(c=>c.id==='nero'))
const silverCode=mountainTunnels(courses.find(c=>c.id==='silver'))
const minato=courses.find(c=>c.id==='tokyo')
const bore=minato.tunnels[0]
const limits=[bore.start,bore.end].map(s=>minato.track[Math.round(s/minato.step)].z.toFixed(3))
const galleryCode=`
uniform float alpine,silver,forest;
vec3 gallery(vec3 p){
  if(canyon+forest>.5)return vec3(0.);
  if(city>.5){
    float s=p.z-${limits[1]};
    float inside=smoothstep(-2.,5.,min(s,${limits[0]}-p.z))*(1.-smoothstep(10.3,14.,abs(p.x-486.)));
    return vec3(inside,inside*(.55+.45*cos(s*.7854)),p.y);
  }
  if(silver>.5){${silverCode} return vec3(0.);}
  if(alpine>.5){${alpineCode} return vec3(0.);}
  if(p.x<356.||p.x>409.||p.z< -393.||p.z> -290.)return vec3(0.);
  ${sectionPlanes}
  float roof=smoothstep(-2.,4.,min(d0,-d5));
  float s=0.,height=0.;
  ${sections.slice(1).map((f,i)=>`
  ${i?'else ':''}if(d${i+1}<=0.||${i===4?'true':'false'}){
    float t=clamp(d${i}/max(.5,d${i}-d${i+1}),0.,1.);
    s=(${i}.+t)*16.;
    height=p.y-mix(${sections[i].y.toFixed(5)},${f.y.toFixed(5)},t);
  }`).join('\n')}
  roof*=smoothstep(-2.,-.3,height)*(1.-smoothstep(6.88,7.45,height));
  float lamp=pow(max(0.,cos(s*.785398)),2.);
  return vec3(roof,lamp*roof,height);
}`

const lightsCode=`
uniform vec4 lamp,forward;
vec3 beams(vec3 p){
  vec3 rel=p-lamp.xyz;
  float dist=dot(rel.xz,forward.xy);
  float dx=abs(dot(rel.xz,vec2(-forward.y,forward.x)));
  if(dist< -2. && dist> -5. && dx<2.8){
    float wash=exp(-2.2*(dx-.68)*(dx-.68)-1.5*(dist+2.6)*(dist+2.6));
    return vec3(1.,.023,.008)*wash*(.018*lamp.w+.101*forward.w);
  }
  if(lamp.w<.001||dist<2.2||dist>37.)return vec3(0.);
  float h=rel.y-forward.z*dist;
  float cone=(dx-.68)/(.41+dist*.205);
  float beam=exp(-cone*cone*1.35)*(1.-smoothstep(-.05,.44,h));
  beam*=smoothstep(2.2,5.4,dist)*(1.-smoothstep(8.,37.,dist));
  return vec3(.205,.245,.31)*beam*lamp.w;
}
`
// Integrate a shallow layer of mist between the camera and a surface.
// It collects in the valleys and thins above the road and in the treetops.
export function groundMist(shader){
  shader.uniforms.mist=weather.mist
  shader.fragmentShader='uniform vec3 mist;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  if(mist.x>0.){
    vec3 p=scenePoint;
    float veil=.5+.24*sin(.041*p.x+.021*p.z+.19*mist.z)+.21*cos(.065*p.z-.12*mist.z);
    float height=mix(cameraPosition.y,p.y,.71)-mist.y;
    float bank=(1.-smoothstep(.6,6.+4.*veil,height))*(.45+.55*veil);
    float depth=max(0.,distance(cameraPosition,p)-9.);
    float valley=1.-.8*smoothstep(35.,160.,p.y);
    float amount=.86*mist.x*valley*bank*(1.-exp(-depth*.013));
    outgoingLight=mix(outgoingLight,vec3(.58,.68,.73),amount);
  }
  #include <opaque_fragment>`)
}
function inject(shader,code,finish){
  Object.assign(shader.uniforms,weather)
  shader.vertexShader='varying vec3 scenePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    scenePoint=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;`)
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 scenePoint;
  ${code}
  ${galleryCode}`).replace('#include <opaque_fragment>',`
  ${finish}
  #include <opaque_fragment>`)
  groundMist(shader)
}
export function finishMaterial(color,gloss,ref,stripe=0,band=0x141820){
  const mat=new T.MeshLambertMaterial({color,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,ref.local,{gloss:{value:gloss},stripe:{value:stripe},band:{value:new T.Color(band)}})
    shader.vertexShader='varying float lateral;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lateral=position.x;')
    inject(shader,skyCode+reflectionCode+lightsCode,`
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 V=normalize(cameraPosition-scenePoint);
      vec3 R=reflect(-V,N);
      float fres=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.8);
      float direct=clamp(dot(reflectedLight.directDiffuse,vec3(1.65))/max(.0001,dot(diffuseColor.rgb,vec3(1.))),0.,1.);
      vec3 cover=gallery(scenePoint);
      vec3 env=environment(scenePoint,R);
      vec3 base=outgoingLight*(1.-.49*cover.x)+diffuseColor.rgb*(.11*cover.y+.06*cover.x)*max(N.y,0.);
      if(gloss<0.){
        // Tinted basecoat under a neutral clear layer.
        float up=smoothstep(-.85,1.,N.y);
        base=base*(.78+.43*up)+diffuseColor.rgb*vec3(.12,.06,.02)*up;
        base.g+=diffuseColor.r*.034*up*up*(1.-.63*dusk);
        outgoingLight=base*(1.-.34*fres)+env*(.075+.64*fres);
      }else{
        outgoingLight=mix(base,env,gloss+(1.-gloss)*fres*.69);
      }
      if(city>.5){
        float litSide=dot(N.xz,vec2(-forward.y,forward.x));
        vec3 rim=mix(vec3(.05,.48,1.),vec3(1.,.026,.22),smoothstep(-.4,.4,litSide));
        float bars=pow(.5+.5*cos(dot(scenePoint.xz,forward.xy)*.225),4.);
        outgoingLight+=rim*(.07+.24*bars)*pow(abs(litSide),3.)+env*.17;
        outgoingLight+=vec3(.12,.25,.36)*cover.y*max(N.y,0.);
      }
      float spec=max(dot(R,daySun),0.);
      outgoingLight+=sunlight*direct*(pow(spec,290.)*3.4+pow(spec,34.)*.14);
      outgoingLight+=beams(scenePoint)*.6;
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(stripe>0. && inverseTransformDirection(normal,viewMatrix).y>.18){
        float d=abs(lateral-stripe);
        float mask=1.-smoothstep(.068,.073,d)+smoothstep(.087,.091,d)*(1.-smoothstep(.101,.107,d));
        diffuseColor.rgb=mix(diffuseColor.rgb,band,mask);
      }`)
  }
  return mat
}
export function trackFinish(mat,surfaceLight=""){
  mat.customProgramCacheKey=()=>surfaceLight?'track':'trackside'
  mat.onBeforeCompile=shader=>inject(shader,lightsCode+'\nuniform vec3 daySun,sunlight;\nuniform float dusk,city,canyon;',`
    vec3 cover=gallery(scenePoint);
    outgoingLight-=reflectedLight.indirectDiffuse*(.59+.22*alpine)*cover.x;
    outgoingLight-=reflectedLight.directDiffuse*.92*alpine*cover.x;
    outgoingLight+=diffuseColor.rgb*(.14*cover.x+(.25+.27*alpine)*cover.y)*
      (alpine>.5&&scenePoint.x>675.?vec3(.62,.85,1.):vec3(1.,.82,.53));
    outgoingLight+=beams(scenePoint)*(.43+diffuseColor.rgb);
    ${surfaceLight||'if(cover.x>.01 && diffuseColor.r>.9 && diffuseColor.g>.75 && diffuseColor.b<.5 && cover.z>6.48)outgoingLight+=vec3(1.,.86,.45);'}
  `)
  return mat
}

