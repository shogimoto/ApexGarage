import * as T from 'three'
import {vehicle,course,clamp} from './physics'

// Billboards in world space so the wake trails the contact patches and
// remains visible in the mirrors. One instanced draw, no per-frame textures.
const count=112
const mesh=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
const centre=new T.InstancedBufferAttribute(new Float32Array(count*3),3)
const state=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
mesh.setAttribute('centre',centre)
mesh.setAttribute('state',state)
mesh.instanceCount=0
export const wake=new T.Mesh(mesh,new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 uniforms:{wet:{value:0}},
 vertexShader:`
  attribute vec3 centre;
  attribute vec4 state;
  varying float dust;
  varying vec2 uvLocal;
  varying float opacity;
  varying float seed;
  void main(){
    vec4 p=modelViewMatrix*vec4(centre,1.);
    uvLocal=position.xy*2.;
    p.xy+=position.xy*state.x;
    opacity=state.y*smoothstep(.35,1.8,-p.z);
    seed=state.z;
    dust=state.w;
    gl_Position=projectionMatrix*p;
  }`,
 fragmentShader:`
  varying vec2 uvLocal;
  varying float opacity;
  varying float seed;
  uniform float wet;
  varying float dust;
  void main(){
    vec2 p=uvLocal;
    float curl=sin(p.x*7.+seed)*cos(p.y*8.-seed);
    float r=dot(p,p)+.08*curl;
    float a=1.-smoothstep(.0,.94,r);
    vec3 tint=mix(vec3(.82,.85,.86),vec3(.39,.62,.92),wet);
    tint=mix(tint,vec3(.91,.437,.175),dust);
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
 const smoke=vehicle.drift||c.tc
 const desert=course.id==='canyon'
 const active=smoke||desert
 if(session!==owner||!active){
   if(owner)for(const d of drops)d.life=0
   owner=active?session:null
   wake.visible=false;emit=0
   if(!owner)return
 }
 const wet=!!course.wet
 // Test each contact patch in the road frame, including a sliding rear axle.
 const half=(vehicle.rearTrack??1.73)*.5,back=vehicle.rear+.13
 const axle=c.d-back*Math.sin(c.yaw-c.a),span=half*Math.cos(c.yaw-c.a)
 const sand=desert&&Math.abs(axle)+Math.abs(span)>8.15
 let load=0
 if(sand)load=clamp((Math.hypot(c.u,c.v)-2)/16,0,1)
 else if(smoke&&Math.abs(c.d)<8.1){
   load=clamp((c.skid-.13)*1.3,0,1)*clamp((c.u+(c.tc?c.wheelSlip:0)-5)/10,0,1)
 }
 // Spread emission across the distance travelled during this frame.
 // The spinning wheel throws water, whereas warm rubber rises slowly.
 if(load>0){
   const f=Math.sin(c.yaw),r=Math.cos(c.yaw)
   const vx=f*c.u+r*c.v,vz=-r*c.u+f*c.v
   const rate=(24+Math.min(36,Math.abs(c.u)))*load
   emit+=dt*rate
   while(emit>=1){
     emit--
     for(const side of [-1,1]){
       if(sand&&Math.abs(axle+side*span)<=8.15)continue
       const d=drops[slot]
       slot=(slot+1)%count
       const x=side*half
       const dx=r*x-f*back,dz=f*x+r*back
       d.x=c.x+dx-vx*emit/rate
       d.z=c.z+dz-vz*emit/rate
       d.y=c.y+.132+(dx*Math.sin(c.a)-dz*Math.cos(c.a))*Math.tan(c.grade)
       d.vx=.26*vx+r*side*(.4+random())-f*c.wheelSlip*.6
       d.vz=.26*vz+f*side*(.4+random())+r*c.wheelSlip*.6
       d.age=0
       d.dust=+sand
       if(sand){
         d.life=.84+random()*.44
         // The initial burst spreads quickly out of the wheel well.
         d.vy=1.58+random()*1.27
         d.alpha=.69*load
         d.vx+=r*side*1.25
         d.vz+=f*side*1.25
       }else{
         d.vy=wet?1.7+random()*1.14:.56+random()*.64
         d.life=(wet?.35:.68)*(.8+random()*.44)
         d.alpha=load*(wet?.28:.34)
       }
       d.seed=random()*6.28
     }
   }
 }else emit=0
 let n=0
 for(const d of drops){
   if(d.age>=d.life)continue
   const age=d.age/d.life
   centre.setXYZ(n,d.x,d.y,d.z)
   const width=d.dust ? .72+4.4*Math.sqrt(age) : .34+(wet?1.12:1.75)*age
   state.setXYZW(n++,width,d.alpha*(1-age)**2,d.seed+age,d.dust)
   d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt
   d.vy-=(wet?9.81:.4)*dt
   d.age+=dt
 }
 mesh.instanceCount=n;wake.visible=n>0
 wake.material.uniforms.wet.value=+wet
 if(n)centre.needsUpdate=state.needsUpdate=true
}
