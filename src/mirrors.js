import * as T from 'three'
import {course,car} from './physics'
import {paintCity} from './tokyo'
import {scene,renderer,camera,moveSky} from './scene'

// Each camera is rigidly attached to the sprung body. +Z points backwards.
// Flip U exactly once on the glass, keeping left-side traffic on the left.
function view(width,height,hFov,x,y,z,yaw,pitch){
 const aspect=width/height
 const fov=2*Math.atan(Math.tan(hFov*Math.PI/360)/aspect)*180/Math.PI
 const lens=new T.PerspectiveCamera(fov,aspect,.075,3500)
 const offset=new T.Vector3(x,y,z)
 const rotation=new T.Quaternion().setFromEuler(new T.Euler(-pitch,Math.PI+yaw,0,'YXZ'))
 const target=new T.WebGLRenderTarget(width,height,{colorSpace:T.SRGBColorSpace})
 if(x){
   target.texture.generateMipmaps=true
   target.texture.minFilter=T.LinearMipmapLinearFilter
 }
 return {lens,target,offset,rotation,stamp:-Infinity}
}
export const wings=[-1,1].map(side=>view(112,40,54,1.077*side,.952,-.51,side*.309,.05))
export const centre=view(704,160,80,0,1.23,.32,0,.052)
let body,glass,vehicle,turn=0,slot=0,mirrorMaterial
const distant=[],culled=[]
export function installMirrors(root){
 vehicle=root
 body=root.getObjectByName('Coachwork')
 // Only the two silver lenses in the Canopy assembly. Do this after building
 // the grid so that the AI retains its original, shared metal fittings.
 body.getObjectByName('Canopy').traverse(o=>{
   if(o.isMesh && o.userData.finish==="Polished")glass=o
 })
 glass.castShadow=false
 for(const lens of [...wings,centre])lens.stamp=-Infinity
 if(mirrorMaterial){glass.material=mirrorMaterial;return}
 glass.material=mirrorMaterial=new T.ShaderMaterial({
   side:T.DoubleSide,
   uniforms:{leftRear:{value:wings[0].target.texture},rightRear:{value:wings[1].target.texture}},
   vertexShader:`
    varying vec2 coord;
    varying float side;
    void main(){
      side=sign(position.x);
      coord=vec2(.5)-vec2((position.x-side*1.077)/.218,(.952-position.y)/.078);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 coord;
    varying float side;
    uniform sampler2D leftRear,rightRear;
    void main(){
      vec3 rgb=side<0.?texture2D(leftRear,coord).rgb:texture2D(rightRear,coord).rgb;
      vec2 edge=coord*2.-1.;
      float rim=smoothstep(.72,1.,dot(edge,edge));
      gl_FragColor=vec4((rgb*vec3(.90,.97,1.)+.013)*(1.-.33*rim),1.);
      #include <colorspace_fragment>
    }`
 })
 // Keep the full terrain, road, sky and mountains. Small distant details
 // project to fractions of a pixel, even in the larger central mirror.
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
   if(!o.isMesh||!o.visible||!/^(Pino|Mastic|Phoenix|Cipresso|Casa|Billboard|Limestone|Paddock|Regatta)/.test(o.name))return
   const source=o.isInstancedMesh?o:o.geometry
   if(!source.boundingSphere)source.computeBoundingSphere()
   distant.push({o,bounds:source.boundingSphere.clone().applyMatrix4(o.matrixWorld)})
 })
}

// Screen-space glass in the same WebGL context. No readPixels, canvas copies
// or extra scene renders are needed to draw the bezel and its rounded edge.
const overlay=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
const rect=new T.Vector4()
const bezel=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 transparent:true,depthWrite:false,depthTest:false,
 uniforms:{rect:{value:rect},rear:{value:centre.target.texture}},
 vertexShader:`
   varying vec2 coord;
   uniform vec4 rect;
   void main(){
     coord=position.xy*vec2(2.2,.5)*1.32;
     gl_Position=vec4(position.xy*rect.xy+rect.zw,0.,1.);
   }`,
 fragmentShader:`
   varying vec2 coord;
   uniform sampler2D rear;
   void main(){
     vec2 p=coord;
     float taper=.091*p.y;
     vec2 q=abs(p)-vec2(2.2+taper,.5)+.113;
     float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.113;
     if(d>.14)discard;
     float px=max(fwidth(d)*.62,.001);
     vec2 uv=vec2(.5-p.x/4.5,.5+p.y);
     vec3 col=texture2D(rear,uv).rgb;
     col*=vec3(.956,.99,1.)*(1.-.12*dot(uv-.5,uv-.5));
     col+=vec3(.007,.011,.014)*smoothstep(.72,1.,uv.y);
     col*=.76+.24*smoothstep(0.,.042,-d);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
     vec3 frame=mix(vec3(.029,.05,.077),vec3(.15,.19,.225),smoothstep(.32,.54,p.y));
     frame+=vec3(.12,.14,.15)*smoothstep(.034,.045,d);
     float edge=smoothstep(.046-px,.046+px,d);
     float shadow=.42*(1.-smoothstep(.04,.137,d+.032*p.y));
     gl_FragColor.rgb=mix(gl_FragColor.rgb,frame,smoothstep(-px,px,d));
     gl_FragColor=mix(gl_FragColor,vec4(.012,.029,.052,shadow),edge);
   }`
}))
bezel.frustumCulled=false
overlay.add(bezel)
export function sizeMirror(w,h,budget){
 const narrow=w<460
 const maxWidth=narrow?w*.62:w<=690?w-322:w<=810?w-390:w<=980?w-500:w-636
 const width=Math.min(w*(narrow?.62:.36),h*.615,maxWidth,760),height=width/4.4
 const top=narrow?Math.max(18,.0435*h)+112:Math.max(10,Math.min(40,h*.027))
 rect.set(1.32*width/w,1.32*height/h,0,1-2*(top+height/2)/h)
 const unit=budget<760000?16:budget<1580000?23:Math.min(40,Math.max(22,Math.ceil(width*renderer.getPixelRatio()*1.25/22)))
 centre.target.setSize(22*unit,5*unit)
 centre.stamp=-Infinity
}

function reflect(v,time){
 const {lens,target,offset,rotation}=v
 lens.position.copy(offset).applyMatrix4(body.matrixWorld)
 body.getWorldQuaternion(lens.quaternion).multiply(rotation)
 const distance=v===centre?365:165
 for(const {o,bounds} of distant){
   if(o.visible&&lens.position.distanceToSquared(bounds.center)>(distance+bounds.radius)**2){
     culled.push(o);o.visible=false
   }
 }
 moveSky(lens)
 renderer.setRenderTarget(target)
 renderer.render(scene,lens)
 renderer.setRenderTarget(null)
 for(const o of culled)o.visible=true
 culled.length=0
 v.stamp=time
}

export function renderViews(time,budget,showCentre,showWings,force){
 const shadows=renderer.shadowMap
 const slow=budget<760000
 // At reduced resolution, spend at most one extra scene pass per frame.
 // The large mirror gets two of every three slots when all views are due.
 const split=slow&&showWings&&showCentre&&!force
 const centreDue=force||time<centre.stamp||time-centre.stamp+.0001>=1/(slow?24:40)
 if(split)slot=(slot+1)%3
 let wingUpdated=false
 const visible=vehicle.visible
 body.updateWorldMatrix(true,false)
 // Stagger the small side views. Reuse the same sun shadow map for every
 // pass, generated with the player present before hiding it for the centre.
 if(showWings){
   glass.visible=false
   for(let i=0;i<2;i++){
     if(split&&centreDue&&(slot!==0||!Number.isFinite(centre.stamp)))break
     const wing=wings[turn]
     if(!force&&time>=wing.stamp&&time-wing.stamp+.0001<1/(slow?8:18))break
     reflect(wing,time)
     wingUpdated=true
     shadows.autoUpdate=false
     turn=1-turn
     if(!force)break
   }
   glass.visible=true
 }else for(const v of wings)v.stamp=-Infinity
 moveSky(camera)
 if(course.id==='tokyo')paintCity(camera,car.s,budget,true)
 else renderer.render(scene,camera)
 if(showCentre){
   shadows.autoUpdate=false
   if(centreDue&&!(split&&wingUpdated)){
     vehicle.visible=false
     reflect(centre,time)
     vehicle.visible=visible
     moveSky(camera)
   }
   renderer.autoClear=false
   renderer.render(overlay,ortho)
   renderer.autoClear=true
 }else centre.stamp=-Infinity
 shadows.autoUpdate=true
}
