import * as T from 'three'
import {readGraphics} from './display'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'

// Context antialiasing cannot be switched at runtime. Multisample only the
// visible scene, never the reflections, mirrors, shadow maps or HTML overlays.
export const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
// The scene, the studio and the canyon depth buffer must support the same count.
const gl=renderer.getContext()
const counts=[gl.SRGB8_ALPHA8,gl.RGBA8,gl.DEPTH_COMPONENT24].map(format=>
 gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES))
export const samples=[4,2].find(n=>counts.every(list=>list.includes(n)))||0
export const graphics=readGraphics(null,samples)
const foliage=new Set()
export function coverage(material){
 foliage.add(material)
 material.alphaToCoverage=graphics.aa==='msaa'
}
export function setAA(mode){
 graphics.aa=readGraphics({aa:mode},samples).aa
 for(const material of foliage){
  material.alphaToCoverage=graphics.aa==='msaa'
  material.needsUpdate=true
 }
 frame?.dispose()
 frame=null
 uniforms.tDiffuse.value=null
}

const size=new T.Vector2(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
const uniforms={tDiffuse:{value:null},resolution:{value:new T.Vector2()},studio:{value:false}}
function pass(filter){
 const material=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:FXAAShader.vertexShader,
  fragmentShader:`
   #define main sampleImage
   ${filter?FXAAShader.fragmentShader:`
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    void main(){gl_FragColor=texture2D(tDiffuse,vUv);}
   `}
   #undef main
   uniform bool studio;
   void main(){
    sampleImage();
    // Garage and showroom shaders already emit display RGB.
    if(!studio)gl_FragColor=linearToOutputTexel(gl_FragColor);
   }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
 quad.frustumCulled=false
 return quad
}
const copy=pass(false),filter=pass(true)
let frame
export function renderMain(world,eye,{studio=false,heat=null}={}){
 const aa=graphics.aa
 if(aa==='off'&&!heat){renderer.render(world,eye);return}
 renderer.getDrawingBufferSize(size)
 const colorSpace=studio?T.NoColorSpace:T.SRGBColorSpace
 if(!frame||frame.texture.colorSpace!==colorSpace||!!frame.depthTexture!==!!heat){
  frame?.dispose()
  frame=new T.WebGLRenderTarget(size.x,size.y,{
   colorSpace,samples:aa==='msaa'?samples:0,
   depthTexture:heat?new T.DepthTexture(size.x,size.y):null,
   resolveDepthBuffer:!!heat
  })
 }
 frame.setSize(size.x,size.y)
 renderer.setRenderTarget(frame)
 try{renderer.render(world,eye)}finally{renderer.setRenderTarget(null)}
 uniforms.tDiffuse.value=frame.texture
 uniforms.resolution.value.set(1/size.x,1/size.y)
 uniforms.studio.value=studio
 renderer.render(aa==='fxaa'?filter:copy,ortho)
 if(heat)heat(frame)
}
