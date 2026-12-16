import {asset} from './models'
import {showTufts} from './tufts'
import * as T from 'three'
import {growTrees} from './grove.js'
import {rangeMaterial} from './ranges'
import {course,track,at,locate,length,step,N,wrap,sin,cos,abs,min,max,mix,PI,clamp} from './physics'
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.08,3500)
export const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
scene.background=new T.Color(0x9bd5f7)
scene.fog=new T.FogExp2(0xc0d9eb,.00132)
import {initDay,weather,skyCode,illuminate,trackFinish} from './lighting'
import {showFirs} from './alpine'
import {showScrub} from './canyon'
export function light(c,race,choice,pixelBudget){
 illuminate(scene,c,race,choice,pixelBudget)
 if(course.id==='nero'||course.id==='silver')showFirs(c,pixelBudget)
 else if(course.id==='costa')showTufts(c,pixelBudget)
 else if(course.id==='canyon')showScrub(c,pixelBudget)
}
export const basic=(color,props)=>new T.MeshBasicMaterial({color,...props}),lit=(color,props)=>new T.MeshLambertMaterial({color,...props})
export function tex(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h
 let g=c.getContext('2d',{willReadFrequently:true});draw(g,w,h,c)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
let seed=1657
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)]
function noise(g,w,h,power){
 let im=g.getImageData(0,0,w,h),a=im.data
 for(let j=0;j<a.length;j+=4){
 let d=(rnd()+rnd()-1)*power
 a[j]+=d;a[j+1]+=d;a[j+2]+=d
 }
 g.putImageData(im,0,0)
}
let cloud=tex(512,512,(g,w,h,c)=>{
 g.fillStyle='#888';g.fillRect(0,0,w,h)
 for(let n=8;n<=512;n*=2){
 let buf=document.createElement('canvas');buf.width=buf.height=n;let b=buf.getContext('2d',{willReadFrequently:true})
 let im=b.createImageData(n,n);for(let i=0;i<im.data.length;i+=4){im.data[i]=im.data[i+1]=im.data[i+2]=rnd()*255;im.data[i+3]=255}b.putImageData(im,0,0)
 g.globalAlpha=(8/n)**.57;g.drawImage(buf,0,0,w,h)
 }
})
cloud.wrapS=cloud.wrapT=T.MirroredRepeatWrapping;cloud.colorSpace=T.NoColorSpace
initDay(scene,cloud)
export const mountains=rangeMaterial(rangeImages)
export const grove=growTrees(groveImage,!!renderer.getContext().getContextAttributes()?.antialias)
let sky
export function initSky(){
sky=new T.Mesh(asset('SkyDome').geometry,new T.ShaderMaterial({
 uniforms:weather,side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:skyCode+`varying vec3 v;
 void main(){
   vec3 c=skyRGB(normalize(v));
   gl_FragColor=vec4(pow((c+.055)/1.055,vec3(2.4)),1.);
   #include <colorspace_fragment>
 }`
}))
sky.scale.setScalar(2900);sky.renderOrder=-2;scene.add(sky)
}
export function moveSky(eye=camera){sky.position.copy(eye.position)}

import {createSurface} from './pavement'
export const paving=createSurface(pavementImages)
export const roadMaterial=()=>paving.road
export function oceanMaterial(){
 const waves=tex(1024,512,(g,w,h)=>{
   g.fillStyle='#138fb0';g.fillRect(0,0,w,h)
   for(let k=0;k<22000;k++){
    g.fillStyle=pick(['#a1f4fc59','#49e0ec55','#1159805e','#f2fff94d'])
    g.fillRect(rnd()*w,rnd()*h,rr(2,27),rr(.25,1.31))
   }
   function rr(a,b){return a+rnd()*(b-a)}
 })
 waves.wrapS=waves.wrapT=T.RepeatWrapping
 const m=basic(0xffffff,{map:waves,side:T.DoubleSide})
 m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,weather)
   shader.vertexShader='varying vec3 waterPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      waterPoint=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
      vMapUv=waterPoint.xz/vec2(96.,48.);`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n varying vec3 waterPoint;\n'+skyCode)
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=vMapUv+elapsed*vec2(.004,.003);
      vec3 sea=texture2D(map,uv).rgb;
      float ripple=texture2D(map,vMapUv*3.1+vMapUv.yx*.37-elapsed*vec2(.011,.005)).g;
      vec3 N=normalize(vec3((sea.g-.29)*.49,1.,(ripple-.29)*.64));
      vec3 V=normalize(cameraPosition-waterPoint);
      vec3 R=reflect(-V,N);
      float fres=pow(1.-clamp(dot(N,V),0.,1.),4.);
      vec3 env=skyRGB(R);
      float shine=pow(max(0.,dot(R,daySun)),380.);
      sea*=mix(vec3(.86,1.,1.),vec3(.76,.44,.49),dusk);
      diffuseColor.rgb=mix(sea,env*env,.046+.47*fres)+sunlight*shine*2.7;
   `)
 }
 return m
}
