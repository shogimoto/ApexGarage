import * as T from 'three'
import {track,step,length} from './physics'
import {greenSectors} from './soil'
import {weather} from './lighting'

// Place roots on the rendered triangles, including the slight camber
// on the outside strip. A track grid excludes the road and paved areas.
export function scatter(ground,apron,add){
 let seed=365798
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const W=192,H=272
 const road=new Int16Array(W*H).fill(-1),dist=new Float32Array(W*H).fill(Infinity)
 for(let i=0;i<track.length;i+=2){
   const p=track[i],ix=(p.x+84)/4,iz=(p.z+532)/4
   for(let z=Math.floor(iz)-12;z<=iz+12;z++)for(let x=Math.floor(ix)-12;x<=ix+12;x++){
     const d=(x+.5-ix)**2+(z+.5-iz)**2,j=z*W+x
     if(d<dist[j]){dist[j]=d;road[j]=i}
   }
 }
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(const mesh of [apron,ground]){
   const edge=mesh===apron
   const {attributes:{position,uv},index}=mesh.geometry
   for(let f=0;f<index.count;f+=3){
     const u=index.getX(f),v=index.getX(f+1),w=index.getX(f+2)
     if(edge&&Math.abs(uv.getX(u)-.5)*14.254<8.14)continue
     a.fromBufferAttribute(position,u)
     b.fromBufferAttribute(position,v).sub(a)
     c.fromBufferAttribute(position,w).sub(a)
     const area=Math.abs(b.x*c.z-b.z*c.x)*.5
     if(area<.01)continue
     if(!edge){
       const gx=Math.floor((a.x+84)/4),gz=Math.floor((a.z+532)/4)
       if(gx<0||gx>=W||gz<0||gz>=H||road[gz*W+gx]<0)continue
     }
     const count=Math.floor(area*(edge?6.7:1.04)+rand())
     for(let i=0;i<count;i++){
       let j=rand(),k=rand()
       if(j+k>1){j=1-j;k=1-k}
       const x=a.x+b.x*j+c.x*k,y=a.y+b.y*j+c.y*k,z=a.z+b.z*j+c.z*k
       const patch=.44*Math.sin(.63*x+.56*z)+.28*Math.cos(.26*x-.91*z)+.28*Math.sin(1.75*x+1.31*z)
       let size,spread,tile
       if(edge){
         const s=(uv.getY(u)*(1-j-k)+uv.getY(v)*j+uv.getY(w)*k)*length
         if(!greenSectors.some(([lo,hi])=>s>lo+.29&&s<hi-.29))continue
         const d=Math.abs(uv.getX(u)*(1-j-k)+uv.getX(v)*j+uv.getX(w)*k-.5)*14.254
         if(d<8.38||d>10.23||rand()>.81+.42*patch)continue
         const wild=d>9.89
         size=(.054+.118*rand())*(wild?1.83:1)*(.98+.34*patch)
         spread=.16+rand()*.224
         tile=wild&&rand()<.48?(rand()<.075?3:1):0
       }else{
         const id=road[Math.floor((z+532)/4)*W+Math.floor((x+84)/4)]
         if(id==null||id<0)continue
         let sep=Infinity,closest=id
         for(let l=-3;l<=3;l++){
           const idx=(id+l+track.length)%track.length,p=track[idx]
           const d=(x-p.x)**2+(z-p.z)**2
           if(d<sep){sep=d;closest=idx}
         }
         if(sep<11.63**2||sep>36**2||closest*step<138||closest*step>length-98)continue
         if(rand()>.46+patch*.65)continue
         size=(.24+rand()*.58)*(1+patch*.24)
         spread=size*(.81+rand()*.72)
         tile=rand()<.082?3:rand()<.32?2:rand()<.7?1:0
       }
       add(x,y,z,spread,size,rand()*Math.PI,tile,.76+rand()*.43)
     }
   }
 }
}
const cells=[],reach={value:62}
export function plant(world,ground,shade){
 const groups=new Map()
 scatter(ground,world.getObjectByName('Shoulder'),(x,y,z,w,h,angle,tile,tone)=>{
   const key=Math.floor(x/32)+64*Math.floor(z/32)
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(x,y,z,w,h,angle,tile,tone)
 })
 const map=new T.Texture(terrainImages[3])
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.335})
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{windTime:weather.elapsed,reach,underTrees:{value:shade}})
   shader.vertexShader=`
     attribute vec4 anchor,form;
     uniform float windTime,reach;
     varying float warmth;
   `+shader.vertexShader.replace('#include <begin_vertex>',`
     float gap=length(cameraPosition-anchor.xyz);
     float range=reach*(form.x<.18?.62:1.);
     float fade=1.-smoothstep(range*.63,range,gap);
     float bladeY=position.y;
     float phase=dot(anchor.xz,vec2(.72,.49));
     float wind=sin(1.37*windTime+phase)+.47*sin(2.84*windTime+phase*1.86);
     float ca=cos(form.y),sa=sin(form.y);
     vec2 radial=mat2(ca,sa,-sa,ca)*position.xz*anchor.w;
     vec3 transformed=anchor.xyz+vec3(radial.x,(bladeY-.113)*form.x,radial.y)*fade;
     transformed.xz+=vec2(.105,.04)*bladeY*form.x*wind*fade;
     vMapUv.x=(form.z+mix(.014,.986,uv.x))*.25;
     warmth=form.w;
   `)
   shader.fragmentShader='varying float warmth;uniform sampler2D underTrees;\n'+shader.fragmentShader
    .replace('#include <normal_fragment_maps>',`
      normal*=faceDirection;
      vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float shade=texture2D(underTrees,(p.xz+vec2(32.,628.))*vec2(1.75/1536.,1.7/2048.)).r;
      diffuseColor.rgb*=warmth*(1.-shade*.64)*(.55+.4*smoothstep(.04,.52,vMapUv.y));
    `)
 }
 // Two crossed planes per clump, one instanced draw per visible cell.
 const shared=new T.BufferGeometry()
 shared.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0,0,0,-.5,0,0,.5,0,1,.5,0,1,-.5],3))
 shared.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,1,0,0,0,0,1,1,1],2))
 const n=[]
 for(let i=0;i<8;i++)n.push(0,1,0)
 shared.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 shared.setIndex([0,1,2,2,3,0,4,5,6,6,7,4])
 for(const data of groups.values()){
   const g=new T.InstancedBufferGeometry()
   g.setIndex(shared.index)
   for(const name in shared.attributes)g.setAttribute(name,shared.attributes[name])
   const inter=new T.InstancedInterleavedBuffer(new Float32Array(data),8)
   g.setAttribute('anchor',new T.InterleavedBufferAttribute(inter,4,0))
   g.setAttribute('form',new T.InterleavedBufferAttribute(inter,4,4))
   g.instanceCount=data.length/8
   const box=new T.Box3(),v=new T.Vector3()
   for(let i=0;i<data.length;i+=8)box.expandByPoint(v.fromArray(data,i))
   g.boundingSphere=box.expandByScalar(1).getBoundingSphere(new T.Sphere())
   const tuft=new T.Mesh(g,mat)
   tuft.name='Festuca';tuft.receiveShadow=true
   world.add(tuft);cells.push(tuft)
 }
}
export function showTufts(c,budget){
 reach.value=budget<760000?34:budget<1580000?47:66
 for(const o of cells){
   const {center,radius}=o.geometry.boundingSphere
   o.visible=(center.x-c.x)**2+(center.z-c.z)**2<(reach.value+radius+9)**2
 }
}
