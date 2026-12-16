import {asset} from './models'
import {renderMain} from './graphics'
import * as T from 'three'
import {course,car} from './physics'
import {paintCity} from './tokyo'
import {heatHaze} from './canyon'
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
 const compact=root.name==='Luma',open=root.name==='Briston',mid=root.name==='Veloce',muscle=root.name==='Venom'
 const x=compact?.966:open?.745:mid?1.095:muscle?1.116:1.077,y=compact?1.071:open?.899:mid?.902:muscle?1.039:.952
 wings.forEach((v,i)=>v.offset.set((i?1:-1)*x,y,compact?-.492:open?.094:mid?-.744:muscle?-.507:-.51))
 centre.offset.set(0,open?1.054:mid?1.081:muscle?1.27:1.23,open?.105:.32)
 body=root.getObjectByName('Coachwork')
 // Only the two silver lenses in the Canopy assembly. Do this after building
 // the grid so that the AI retains its original, shared metal fittings.
 body.getObjectByName('Canopy').traverse(o=>{
   if(o.isMesh && o.userData.finish==="Polished")glass=o
 })
 glass.castShadow=false
 for(const lens of [...wings,centre])lens.stamp=-Infinity
 const lensBox=[x,y,compact?.206:open?.184:muscle?.23:.218,compact?.096:open?.092:muscle?.088:.078]
 if(mirrorMaterial){
   mirrorMaterial.uniforms.box.value.set(...lensBox)
   glass.material=mirrorMaterial;return
 }
 glass.material=mirrorMaterial=new T.ShaderMaterial({
   side:T.DoubleSide,
   uniforms:{box:{value:new T.Vector4(...lensBox)},leftRear:{value:wings[0].target.texture},rightRear:{value:wings[1].target.texture}},
   vertexShader:`
    varying vec2 coord;
    varying float side;
    uniform vec4 box;
    void main(){
      side=sign(position.x);
      coord=vec2(.5)-vec2((position.x-side*box.x)/box.z,(box.y-position.y)/box.w);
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

// Orthographic presentation of the three Blender mirror parts. The lens
// samples the live rear camera, while the moulding has its own normals.
const overlay=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
const rect=new T.Vector4()
export function initBezel(){
 for(const [i,name] of ['CentreRim','CentreEdge','CentreGlass'].entries()){
  const m=new T.ShaderMaterial({
   side:T.DoubleSide,depthWrite:false,depthTest:false,
   uniforms:{rect:{value:rect},rear:{value:centre.target.texture},piece:{value:i}},
   vertexShader:`
    varying vec2 coord;
    varying vec3 n;
    uniform vec4 rect;
    void main(){
     n=normal;
     coord=position.xy/vec2(.22,.05);
     gl_Position=vec4(coord*rect.xy+rect.zw,0.,1.);
    }`,
   fragmentShader:`
    varying vec2 coord;
    varying vec3 n;
    uniform float piece;
    uniform sampler2D rear;
    void main(){
      vec2 uv=.5+vec2(-.489,.5)*coord;
      vec3 col=texture2D(rear,uv).rgb;
      col*=vec3(.956,.99,1.)*(1.-.12*dot(uv-.5,uv-.5));
      col+=vec3(.006,.009,.014)*smoothstep(.72,1.,uv.y);
      col*=.86+.14*smoothstep(0.,.07,1.-abs(coord.y));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      if(piece<1.5){
        float key=.41+.28*coord.y+.28*abs(n.y);
        gl_FragColor.rgb=mix(vec3(.019,.032,.048),vec3(.18,.216,.263),key)+.129*piece;
      }
    }`
  })
  const bezel=new T.Mesh(asset(name).geometry,m)
  bezel.frustumCulled=false;bezel.renderOrder=i
  overlay.add(bezel)
 }
}
export function sizeMirror(w,h,budget){
 const narrow=w<460
 const maxWidth=narrow?w*.62:w<=690?w-322:w<=810?w-390:w<=980?w-500:w-636
 const width=Math.min(w*(narrow?.62:.36),h*.615,maxWidth,760),height=width/4.4
 const top=narrow?Math.max(18,.0435*h)+112:Math.max(10,Math.min(40,h*.027))
 rect.set(width/w,height/h,0,1-2*(top+height/2)/h)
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
 else renderMain(scene,camera,{heat:course.id==='canyon'?heatHaze:null})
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
