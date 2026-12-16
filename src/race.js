import {course,engineProfile,vehicle,car,reset,tick,at,track,length as L,step,N,wrap,damp,clamp,sin,cos,min,max,abs,atan2,sign,sqrt,PI} from './physics'
export const line=31
export const drivers=[
 ['L. Moretti','#f8fafc',.97,.26, .28],
 ['A. Silva','#b65bfa',.92,.17,-.48],
 ['T. Becker','#28c685',1.01,.36,.15],
 ['N. Vidal','#ffd21c',.94,.28,-.38],
 ['K. Sato','#238aff',.91,.39,.45],
 ['Du','#ff4322',1,0,0],
 ['M. Klein','#f35b9e',.96,.21,-.27],
 ['E. Costa','#14d4e5',1,.15,.54]
]
export const race={field:[],order:[],rivals:[],events:[],laps:3,level:1,trial:false,phase:'grid',time:0}
export const player=5
export const levels=['Leicht','Normal','Profi']
export const delta=(a,b)=>wrap(a-b+L/2,L)-L/2
const angle=a=>atan2(sin(a),cos(a))
let curve,previousTrack
function updateCurvature(){
 if(track===previousTrack)return
 previousTrack=track
 curve=track.map((p,i)=>angle(track[(i+5)%N].a-track[wrap(i-5,N)].a)/(step*10))
}
function profile(d){
 const speed=new Float32Array(N)
 const skill=d.pace*[.86,1,1.127][race.level]
 const vmax=(course.straightSpeed??48)*skill
 // Sample the radius of each bend, then solve the braking envelope backwards twice across the seam.
 const traction=course.grip??1
 d.braking=6.7*skill*skill*traction
 for(let j=0;j<N;j++){
   const k=abs(curve[j])
   const grip=6.4*skill*skill*traction*(1+.085*sin(d.id*4+j*.023))
   // Leave margin for unloading at crests and anticipate downhill stops.
   const load=clamp(1+track[j].bend*vmax*vmax/9.81,.68,1.08)
   speed[j]=min(vmax,sqrt(load*grip/max(k,.0001)))
 }
 for(let j=N*2-1;j>=0;j--){
   const k=j%N,next=speed[(k+1)%N]
   const brake=d.braking+9.81*sin(track[k].grade)
   speed[k]=min(speed[k],sqrt(next*next+2*brake*step))
 }
 return speed
}
function gridDriver(id,trial){
 const [name,color,pace,reaction,bias]=drivers[id]
 const s=trial?0:22.45-10*id,d=trial?0:id%2?-3.12:3.12
 const p=at(s,d)
 const a={id,name,color:id===player?vehicle.color:color,pace,reaction,bias,dist:s-line,d,s:wrap(s,L),u:0,v:0,...p,yaw:p.a,
  steer:0,brake:0,gas:0,roll:0,tilt:p.grade,finished:null,times:[],next:0,lapStart:0,
  pass:0,hold:0,target:d,rank:trial?1:id+1,visible:true,ai:id!==player}
 if(a.ai)a.speed=profile(a)
 else{
   reset(s)
   Object.assign(car,{...p,d,yaw:p.a,tilt:p.grade})
 }
 return a
}
const milestones=[100,200,300,320]
export function prepare(trial=false,laps=3,level=1){
 updateCurvature()
 race.sprint=course.straight?{peak:0,times:[]}:null
 Object.assign(race,{trial,laps,level,time:0,phase:trial?'trial':'grid',countdown:0,signal:0,
     events:[],wrong:0,finishDelay:0,complete:false,lapBest:0})
 race.field=(trial?[player]:drivers.map((_,i)=>i)).map(i=>gridDriver(i,trial))
 race.rivals=race.field.filter(a=>a.ai)
 race.me=race.field.find(a=>!a.ai)
 race.order=race.field.slice()
}
export function launch(){
 if(race.phase!=='grid')return
 race.phase='count';race.countdown=3.55;race.signal=1
 race.events.push({kind:'light',value:1})
}
export function recoverCar(){
 const a=race.me
 if(!a||!['trial','run'].includes(race.phase))return
 const nearby=race.rivals.filter(b=>!b.finished&&abs(delta(a.dist,b.dist))<7)
 const space=d=>nearby.reduce((m,b)=>min(m,abs(d-b.d)),14)
 const choices=[0,-3.15,3.15,-6.3,6.3,-1.55,1.55,-4.7,4.7,-8.2,8.2]
 const d=choices.find(x=>space(x)>2.7)??choices.sort((a,b)=>space(b)-space(a))[0]
 reset(a.s)
 const p=at(a.s,d)
 Object.assign(car,{...p,d,yaw:p.a,tilt:p.grade})
 Object.assign(a,{...p,d,yaw:p.a,u:0,v:0})
}
function chooseLane(b,h){
 const j=Math.round(b.s/step)%N
 const pre=curve[(j+Math.round(9+b.u*.55))%N]
 const corner=curve[(j+5)%N]
 const lineD=b.bias+clamp(145*corner-90*pre,-2.35,2.35)
 b.hold=max(0,b.hold-h)
 const launchBlend=clamp((race.time-1.42)*.34,0,1)
 let aim=(1-launchBlend)*(b.id%2?-3.12:3.12)+launchBlend*lineD
 let front=null,gap=Infinity,slipstream=false
 for(const o of race.field){
   if(b===o||o.finished!==null)continue
   const ds=delta(o.dist,b.dist)
   if(ds<.1||ds>40)continue
   if(abs(o.d-b.d)<1.9&&ds<26)slipstream=true
   if(abs(o.d-b.d)<2.78&&ds<gap){front=o;gap=ds}
 }
 if(front&&gap<14+clamp(b.u-front.u,0,12)*1.3&&b.hold<=0&&b.u>front.u-.5){
   let best=Infinity,choice=null
   for(const side of [1,-1]){
     const lane=front.d+side*3.23
     if(abs(lane)>5.92)continue
     let score=abs(lane-aim)+.4*abs(lane-b.d)
     for(const o of race.field){
       if(o===b||o.finished!==null||o===front)continue
       const ds=delta(o.dist,b.dist)
       if(ds< -9||ds>gap+10)continue
       if(abs(o.d-lane)<2.54)score+=ds<gap?100:12
     }
     if(score<best){best=score;choice=lane}
   }
   if(best<50){b.pass=choice;b.hold=1.65+.13*(b.id%3)}
 }
 if(b.hold>0)aim=b.pass
 // Don't cut back across another car while side by side.
 let lo=-5.85,hi=5.85
 for(const o of race.field){
   if(o===b||o.finished!==null)continue
   const ds=delta(o.dist,b.dist)
   if(ds<=-6.2||ds>=8.5)continue
   const x=o.d-b.d
   if(x>1.18)hi=min(hi,o.d-2.59)
   else if(x< -1.18)lo=max(lo,o.d+2.59)
 }
 if(lo>hi)aim=b.d
 else aim=clamp(aim,lo,hi)
 b.target=clamp(aim,-6.12,6.12)
 b.tow=slipstream
}
function drive(b,h){
 if(race.time<b.reaction)return
 const j=floorIndex(b.s)
 if(b.finished!==null){
   b.target=3.8
   if(race.time-b.finished>8){b.visible=false;return}
 }else chooseLane(b,h)
 const latGoal=clamp((b.target-b.d)*1.7,-3.68,3.68)*min(1,b.u/11)
 b.v+=clamp(latGoal-b.v,-5.7*h,5.7*h)
 let desired=b.finished===null?b.speed[j]*(1+.016*sin(.011*b.dist+7.61*b.id)):20
 let safeAccel=10
 if(b.finished===null)for(const o of race.field){
   if(o===b||o.finished!==null)continue
   const ds=delta(o.dist,b.dist)
   if(ds<.18||ds>48)continue
   const future=clamp((ds-4.9)/max(b.u-o.u,5),0,.46)
   const lateral=abs((o.d+o.v*future)-(b.d+b.v*future))
   if(lateral>2.42&&abs(o.d-b.d)>2.33)continue
   const room=ds-5.22-.088*b.u
   const leader=max(o.u,0)
   if(room<1||b.u>leader){
     const bound=sqrt(max(0,leader*leader+2*8.15*room))
     safeAccel=min(safeAccel,(bound-b.u)*3)
   }
 }
 const accel=min(6.6,151/max(b.u,1))*(b.pace+.038)*(b.tow?1.08:1)-.00036*b.u*b.u-.11-9.81*sin(b.grade)
 const a=clamp(min((desired-b.u)*4.7,safeAccel),-10.3-9.81*sin(b.grade),accel)
 b.u=max(0,b.u+h*a)
 b.brake=clamp(-a/8,0,1);b.gas=clamp(a/max(accel,.1),0,1)
 b.d=clamp(b.d+b.v*h,-7.95,7.95)
 const curvature=curve[j]
 b.dist+=sqrt(max(0,b.u*b.u-b.v*b.v))*h/clamp(Math.hypot(cos(track[j].grade)-b.d*curvature,sin(track[j].grade)),.7,1.3)
 b.roll=damp(b.roll,clamp(curvature*b.u*b.u*.004,-.05,.05),8,h)
 b.tilt=damp(b.tilt,b.grade+a*.003,16,h)
 b.steer=damp(b.steer,clamp(curvature*2.65+(latGoal-b.v)*.05,-.4,.4),10,h)
}
const floorIndex=s=>Math.floor(s/step)%N
function syncOpponent(b){
 b.s=wrap(b.dist+line,L)
 const p=at(b.s,b.d)
 b.x=p.x;b.y=p.y;b.z=p.z;b.a=p.a;b.grade=p.grade
 b.yaw=p.a+atan2(b.v,max(b.u,4))
}
function syncPlayer(a){
 const c=car,theta=c.yaw-c.a
 a.x=c.x;a.y=c.y;a.z=c.z;a.s=c.s;a.d=c.d;a.yaw=c.yaw;a.a=c.a
 a.u=c.u*cos(theta)-c.v*sin(theta);a.v=c.v*cos(theta)+c.u*sin(theta)
}
function push(b,ds,dd,du,dv){
 b.dist+=ds
 if(b.ai){
   b.d=clamp(b.d+dd,-8.7,8.7)
   b.u=max(0,b.u+du);b.v=clamp(b.v+dv,-4.6,4.6)
 }else{
   const theta=car.yaw-car.a
   const limit=10.4-abs(cos(theta))*(vehicle.halfWidth??1.01)-abs(sin(theta))*(vehicle.halfLength??2.02)
   b.d=clamp(b.d+dd,-limit,limit)
   car.s=wrap(b.dist+line,L)
   const p=at(car.s,b.d)
   Object.assign(car,p,{d:b.d})
   car.u+=du*cos(theta)+dv*sin(theta)
   car.v+=dv*cos(theta)-du*sin(theta)
   car.impact=max(car.impact,clamp(Math.hypot(du,dv)*.19,0,1))
   syncPlayer(b)
 }
}
function resolve(a,b){
 if(a.finished!==null||b.finished!==null)return
 const ds=delta(b.dist,a.dist),dd=b.d-a.d
 if(abs(ds)>6.3||abs(dd)>4.4)return
 const ang=abs(sin(a.yaw-a.a))+abs(sin(b.yaw-b.a))
 const compact=vehicle.halfLength&&(!a.ai||!b.ai)
 const depth=(compact?2.285+vehicle.halfLength:4.57)-.56*ang-abs(ds)
 const overlap=(compact?1.03+vehicle.halfWidth:2.06)+1.6*ang-abs(dd)
 if(depth<=0||overlap<=0)return
 // Distribute inelastic impulses in inverse proportion to mass when
 // the player drives the lightweight against the GT-S field.
 const fraction=compact?(a.ai?vehicle.mass:1340)/(1340+vehicle.mass):.5
 const side=overlap<depth
 const dir=sign((side?dd:ds))||1
 const closing=max(0,dir*(side?a.v-b.v:a.u-b.u))
 const shift=dir*(side?overlap:depth)*.502
 const impulse=dir*min(side?4.7:23,closing*.54)
 if(side){
   push(a,0,-shift,0,-2*fraction*impulse);push(b,0,shift,0,2*(1-fraction)*impulse)
 }else{
   push(a,-shift,0,-2*fraction*impulse,0);push(b,shift,0,2*(1-fraction)*impulse,0)
 }
}
export function classify(){
 race.order.sort((a,b)=>{
   if(a.finished!==null||b.finished!==null)return (a.finished??Infinity)-(b.finished??Infinity)||a.id-b.id
   return b.dist-a.dist||a.id-b.id
 })
 race.order.forEach((b,i)=>b.rank=i+1)
}
function checkpoint(a,h){
 if(a.finished!==null||a.dist<a.next||a.prev>=a.next)return
 const crossed=race.time-h*clamp((a.dist-a.next)/(a.dist-a.prev),0,1)
 if(a.next>0){
   const lapTime=crossed-a.lapStart
   a.times.push(lapTime)
   if(!a.ai){
     const best=!race.lapBest||lapTime<race.lapBest
     if(best)race.lapBest=lapTime
     race.events.push({kind:'lap',time:lapTime,lap:a.times.length,best})
   }
   if(!race.trial&&a.times.length>=race.laps)a.finished=crossed
 }
 a.lapStart=crossed
 a.next+=L
}
export function simulateRace(h,input){
 const me=race.me
 if(race.phase==='count'){
   race.countdown-=h
   car.rpm=engineProfile.electric?0:damp(car.rpm,engineProfile.idle+input.rt*3100,6,h)
   car.gas=car.inlet=input.rt
   // The clutch isolates the rear axle, but the crank still drives the blower.
   if(car.blower)car.blower.step(h,car.rpm,car.inlet,false)
   const n=race.countdown<=0?6:min(5,1+Math.floor((3.55-race.countdown)/.61))
   if(n!==race.signal){race.signal=n;race.events.push({kind:'light',value:n})}
   if(n===6){race.phase='run';car.brake=0}
   return
 }
 if(race.phase!=='run'&&race.phase!=='trial')return
 race.time+=h
 if(race.signal===6&&race.time>1.12)race.signal=0
 for(const a of race.field)a.prev=a.dist
 const old=car.s,before=car.u*3.6
 tick(h,input)
 me.dist+=delta(car.s,old)
 syncPlayer(me)
 if(race.sprint){
   const run=race.sprint,now=car.u*3.6
   run.peak=max(run.peak,now)
   const next=milestones[run.times.length]
   if(before<next&&now>=next)run.times.push(race.time-h*(now-next)/(now-before))
   return
 }
 race.wrong=me.u< -2?race.wrong+h:0
 for(const b of race.rivals)drive(b,h)
 for(let i=0;i<race.field.length;i++)for(let j=i+1;j<race.field.length;j++)resolve(race.field[i],race.field[j])
 for(const b of race.rivals)syncOpponent(b)
 for(const a of race.field)checkpoint(a,h)
 classify()
 if(me.finished!==null){
   race.phase='finish'
   race.complete=race.rivals.every(b=>b.finished!==null)
   race.events.push({kind:'finish'})
 }
}
// Finish the remaining opponents in accelerated simulation, leaving the
// player's time, position and input frozen. Keep the results interactive.
export function postRace(dt){
 if(race.phase!=='finish'||race.complete)return false
 const h=1/120
 const start=race.time
 const ticks=min(200,Math.floor(dt*120*18))
 for(let i=0;i<ticks;i++){
   race.time+=h
   for(const b of race.rivals)if(b.finished===null){
     b.prev=b.dist
     drive(b,h)
   }
   for(let j=0;j<race.rivals.length;j++)for(let k=j+1;k<race.rivals.length;k++)resolve(race.rivals[j],race.rivals[k])
   for(const b of race.rivals)if(b.finished===null){
     syncOpponent(b);checkpoint(b,h)
   }
   if(race.rivals.every(b=>b.finished!==null)){race.complete=true;break}
 }
 classify()
 return race.complete||Math.floor(start*2)!==Math.floor(race.time*2)
}
prepare()
