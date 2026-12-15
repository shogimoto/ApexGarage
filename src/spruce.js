import * as T from 'three'

// Keep the Blender placements, species, scale and orientation. For racing,
// replace each linked crown with three crossed sprays to keep the valley cheap.
function needles(seed){
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=896
 const g=canvas.getContext('2d')
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function stroke(x,y,xx,yy,w,color){
  g.lineWidth=w;g.strokeStyle=color
  g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke()
 }
 function colour(bright){
  return 'rgb('+[42,82,59].map((c,k)=>Math.round((c+rand()*12+(k===0?8:0))*bright)).join(',')+')'
 }
 g.lineCap='round'
 stroke(192,889,192,370,9,'#533e31');stroke(191,480,192,75,5,'#453d31')
 for(let j=0;j<135;j++){
  const age=1-j/135
  const y=30+age*681+rand()*23
  const span=(.24+.76*rand())*Math.pow(age,.72)*172+6
  const side=j%2?1:-1
  const fall=(rand()*.45+.22)*span-(1-age)*28
  const shade=.49+.47*rand()+.32*(1-age)
  stroke(192,y,192+span*side,y+fall,2+age*2,colour(shade*.62))
  for(let k=0;k<26;k++){
   const t=k/26,x=192+side*t*span,z=y+fall*t+Math.sin(t*Math.PI)*8
   const reach=(.22+rand()*.78)*(1-.6*t)*(36+age*29)
   const dx=reach*(rand()-.36)*side,dz=reach*(rand()-.31)
   const light=shade*(.67+rand()*.41+t*.28)
   stroke(x,z,x+dx,z+dz,5.7,colour(light))
   for(let l=0;l<6;l++){
    const f=l/6,a=x+dx*f,b=z+dz*f
    stroke(a,b,a+(rand()-.42)*21,b+(rand()-.25)*20,rand()*3+1.6,colour(light*(.76+rand()*.62)))
   }
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
export function spruceModels(){
 const templates=new Map()
 return obj=>{
  const original=obj.geometry
  if(!templates.has(original)){
   original.computeBoundingBox()
   const height=original.boundingBox.max.y
   const positions=[],indices=[],uv=[],normals=[]
   for(let i=0;i<3;i++){
    const a=i*Math.PI/3
    for(const y of [0,1])for(const x of [-1,1]){
     const dx=x*Math.cos(a),dz=x*Math.sin(a)
     positions.push(dx*height*.246,y*height*1.14-1.42,dz*height*.246)
     normals.push(dx*.52,.84,dz*.52)
     uv.push((x+1)*.5,y)
    }
    const p=i*4
    indices.push(p,p+1,p+2,p+2,p+1,p+3)
   }
   const shape=new T.BufferGeometry()
   for(const [name,arr,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2]]){
    shape.setAttribute(name,new T.Float32BufferAttribute(arr,size))
   }
   shape.setIndex(indices)
   const mat=new T.MeshLambertMaterial({side:T.DoubleSide,map:needles(791+templates.size*41),
     color:[0xd2eeee,0xc0dfef,0xeaf0be,0xd1e4dc][templates.size%4],alphaTest:.39,alphaToCoverage:true})
   mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n if(!gl_FrontFacing)normal=-normal;')
   }
   templates.set(original,{geometry:shape,material:mat})
  }
  Object.assign(obj,templates.get(original))
 }
}
