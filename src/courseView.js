import {renderMain} from './graphics'
import * as T from 'three'
import {course,at} from './physics'
import {scene,moveSky,light} from './scene'
import {paintCity} from './tokyo'
import {selectWorld,gridVisible,garage} from './coupe'

const eye=new T.PerspectiveCamera(54,1,.2,3500)
// Static camera tour. Draw the actual Blender landscape, with no simulation or AI ticks.
const vistas={
 wald:[[-99,-2.2,4.2,13,9,5.1],[598,-5,2.4,672,0,3.6],[3348,-8,36,3470,4,0]],
 canyon:[[250,-4,3.8,346,0,10],[60,-3,3,111,18,5],[2450,9,38,2690,-15,4]],
 costa:[[8,-4,4,86,0,1],[564,8,9,637,1,1],[1410,-10,11,1480,4,1]],
 tokyo:[[-16,-3.3,2.4,86,0,4.7],[1455,-3,4,1622,0,12],[2430,1,1.8,2491,0,3.8]],
 silver:[[-13,-3.6,4.4,112,1,7],[1201,-3,3.8,1269,0,5],[2875,0,12,2940,0,2]],
 nero:[[-26,-4,4,90,1,2],[1272,3,2.4,1338,-1,3],[1987,-5,9,2050,-4,3]]
}
export function previewCourse(route,index){
 const saved=course.id
 selectWorld(route.id)
 const visibility=Object.values(garage).map(g=>g.root.visible)
 for(const g of Object.values(garage))g.root.visible=false
 gridVisible(false)
 try{
  const [s,d,h,ss,dd,hh]=vistas[route.id][index]
  const p=at(s,d,h),target=at(ss,dd,hh)
  if(route.id==='silver'&&index===2){
   Object.assign(p,{x:980,y:128,z:-270})
   Object.assign(target,{x:1170,y:44,z:-12})
  }
  if(route.id==='nero'&&index===2){
   Object.assign(p,{x:371,y:236,z:50})
   Object.assign(target,{x:548,y:92,z:-205})
  }
  eye.aspect=innerWidth/innerHeight
  const portrait=eye.aspect<1.1
  eye.fov=portrait?86:56
  eye.position.set(p.x,p.y,p.z);eye.lookAt(target.x,target.y,target.z)
  eye.updateProjectionMatrix()
  eye.projectionMatrix.elements[8]=portrait?0:-.29
  eye.projectionMatrix.elements[9]=portrait?-.46:-.05
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  const preset=route.id==='wald'?[1,3,2][index]:route.id==='canyon'&&index===0?3:0
  light({...p,s,yaw:p.a,steer:0,brake:0},{time:0,laps:1},preset,2211840)
  if(route.id==='tokyo')paintCity(eye,s,2211840)
  else {moveSky(eye);renderMain(scene,eye)}
 }finally{
  Object.values(garage).forEach((g,i)=>g.root.visible=visibility[i])
  selectWorld(saved)
 }
}
export function routeMap(canvas,route){
 const ctx=canvas.getContext('2d'),pts=route.track
 const x=pts.map(p=>-p.z),y=pts.map(p=>p.x)
 const x0=Math.min(...x),y0=Math.min(...y),w=Math.max(...x)-x0,h=Math.max(...y)-y0
 const k=Math.min(560/w,230/h)
 const pos=i=>[300+(x[i]-x0-w/2)*k,135+(y[i]-y0-h/2)*k]
 ctx.clearRect(0,0,600,270);ctx.lineJoin='round';ctx.lineCap='round'
 function path(start,end,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath()
  for(let i=start;i<=end;i++)ctx.lineTo(...pos(i%pts.length))
  ctx.stroke()
 }
 path(0,pts.length,'#05101d',14)
 path(0,pts.length,'#f1f5ff',7)
 for(const t of route.tunnels)path(Math.round(t.start/route.step),Math.round(t.end/route.step),'#ffda24',9)
 ctx.beginPath();ctx.arc(...pos(Math.round(31/route.step)),10,0,2*Math.PI)
 ctx.fillStyle='#ffda24';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#061326';ctx.stroke()
}
