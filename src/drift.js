import * as T from 'three'
import {vehicle,course,clamp} from './physics'

// Billboards in world space so the wake trails the contact patches and
// remains visible in the mirrors. One instanced draw, no per-frame textures.
const count=112
const mesh=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
const centre=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
const state=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
mesh.setAttribute('centre',centre)
mesh.setAttribute('state',state)
mesh.instanceCount=0
export const wake=new T.Mesh(mesh,new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 uniforms:{wet:{value:0}},
 vertexShader:`
  attribute vec3 centre,state;
  varying vec2 uvLocal;
  varying float opacity;
  varying float seed;
  void main(){
    vec4 p=modelViewMatrix*vec4(centre,1.);
    uvLocal=position.xy*2.;
    p.xy+=position.xy*state.x;
    opacity=state.y*smoothstep(.35,1.8,-p.z);
    seed=state.z;
    gl_Position=projectionMatrix*p;
  }`,
 fragmentShader:`
  varying vec2 uvLocal;
  varying float opacity;
  varying float seed;
  uniform float wet;
  void main(){
    vec2 p=uvLocal;
    float curl=sin(p.x*7.+seed)*cos(p.y*8.-seed);
    float r=dot(p,p)+.08*curl;
    float a=1.-smoothstep(.0,.94,r);
    vec3 tint=mix(vec3(.82,.85,.86),vec3(.39,.62,.92),wet);
    gl_FragColor=vec4(tint,opacity*a*a*(.84+.16*curl));
    #include <colorspace_fragment>
  }`
}))
wake.visible=false
wake.frustumCulled=false
const drops=Array.from({length:count},()=>({age:1,life:0}))
let owner,slot=0,emit=0,seed=21713
function random(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return seed/4294967296
}
export function updateWake(c,session,dt){
 const active=vehicle.drift||c.tc
 if(session!==owner||!active){
   if(owner)for(const d of drops)d.life=0
   owner=active?session:null
   wake.visible=false;emit=0
   if(!owner)return
 }
 const wet=!!course.wet
 const load=clamp((c.skid-.13)*1.3,0,1)*clamp((c.u+(c.tc?c.wheelSlip:0)-5)/10,0,1)
 // Spread emission across the distance travelled during this frame.
 // The spinning wheel throws water, whereas warm rubber rises slowly.
 if(load>0&&Math.abs(c.d)<8.1){
   const f=Math.sin(c.yaw),r=Math.cos(c.yaw)
   const vx=f*c.u+r*c.v,vz=-r*c.u+f*c.v
   const rate=(24+Math.min(36,c.u))*load
   emit+=dt*rate
   while(emit>=1){
     emit--
     for(const side of [-1,1]){
       const d=drops[slot]
       slot=(slot+1)%count
       const x=side*vehicle.rearTrack*.5,back=vehicle.rear+.13
       const dx=r*x-f*back,dz=f*x+r*back
       d.x=c.x+dx-vx*emit/rate
       d.z=c.z+dz-vz*emit/rate
       d.y=c.y+.132+(dx*Math.sin(c.a)-dz*Math.cos(c.a))*Math.tan(c.grade)
       d.vx=.26*vx+r*side*(.4+random())-f*c.wheelSlip*.6
       d.vz=.26*vz+f*side*(.4+random())+r*c.wheelSlip*.6
       d.vy=wet?1.7+random()*1.14:.56+random()*.64
       d.age=0;d.life=(wet?.35:.68)*(.8+random()*.44)
       d.alpha=load*(wet?.28:.34)
       d.seed=random()*6.28
     }
   }
 }else emit=0
 let n=0
 for(const d of drops){
   if(d.age>=d.life)continue
   const age=d.age/d.life
   centre.setXYZ(n,d.x,d.y,d.z)
   state.setXYZ(n++,.34+(wet?1.12:1.75)*age,d.alpha*(1-age)**2,d.seed+age)
   d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt
   d.vy-=(wet?9.81:.4)*dt
   d.age+=dt
 }
 mesh.instanceCount=n;wake.visible=n>0
 wake.material.uniforms.wet.value=+wet
 if(n)centre.needsUpdate=state.needsUpdate=true
}
