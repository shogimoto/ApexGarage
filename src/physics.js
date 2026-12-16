import {tractionState,tractionThrottle,rearAxle} from './traction'
import {activeAero,stowed,actuate} from './aero'
import {buildCar} from './buildCar'
import {velora,orsini,kairo,falken,briston,akari,veloce,venom,luma,Supercharger,beltPressure,beltTorque,torqueAt,TwinTurbo,equilibrium,densityGain} from './motor'
const stock=[
 {id:'velora',name:'Velora',model:'GT-S',engine:velora,litres:'3,5 l V6',mass:1340,
  color:'#ff4322',description:'Kurzer Radstand und wenig Gewicht für schnelle Richtungswechsel.',
  final:3.73,gears:[3.38,3.54,2.25,1.59,1.23,1,.82],up:7160,down:4180,
  front:1.28,rear:1.37,load:.51,inertia:1.44,resistance:.00034,traction:.62,radius:.34,launch:1770},
 {id:'orsini',name:'Orsini',model:'500 R',engine:orsini,litres:'5,0 l V8',mass:1540,
  color:'#009ce4',description:'Kräftiger Antritt und lange Gänge für die Geraden von Costa Sol.',
  final:3.42,gears:[3.25,3.24,2.12,1.55,1.18,.95,.79],up:6910,down:3800,
  front:1.31,rear:1.505,load:.535,inertia:1.71,resistance:.000323,traction:.665,radius:.346,launch:1530},
 {id:'kairo',name:'Kairo',model:'R34-X',engine:kairo,litres:'2,6 l R6 Biturbo',mass:1480,price:65000,
  color:'#3a50ed',description:'Zwei Turbolader und variabler Allradantrieb für den Sprint aus engen Kurven.',
  final:3.72,gears:[3.32,3.83,2.36,1.685,1.312,1,.793],up:7250,down:4250,
  front:1.34,rear:1.36,load:.54,inertia:1.58,resistance:.000342,traction:.905,radius:.341,launch:2350,
  awd:{maxFront:.45,response:8,preload:.09}},
 {id:'falken',name:'Falken',model:'S92',engine:falken,litres:'4,0 l V8',mass:1490,price:42000,
  color:'#ff951a',description:'V8 bis 8.400 U/min und 50:50-Achslast für die Kehren am Passo Nero.',
  final:3.85,gears:[3.68,4.04,2.52,1.79,1.38,1.13,.934],up:8280,down:4920,
  front:1.38,rear:1.38,load:.50,inertia:1.49,resistance:.000325,traction:.658,radius:.349,launch:2310,
  revCeiling:8400,chassis:{turnIn:1.085,steering:1.035,roll:.83,transfer:.94,steerRate:21,rearStiffness:13.7,yawDamping:.53}},
 {id:'briston',name:'Briston',model:'Seven',engine:briston,litres:'2,0 l R4',mass:565,price:37500,
  color:'#008963',description:'Offener Zweisitzer mit freistehenden Rädern. Lenk behutsam ein und dosiere ohne Fahrhilfe das Gas am Kurvenausgang.',
  final:3.85,gears:[3.12,2.83,2.01,1.58,1.31,1.12,.96],up:8310,down:5080,
  front:1.185,rear:1.105,load:1.105/2.29,inertia:.86,resistance:.000748,traction:.696,radius:.297,launch:2310,
  halfWidth:.941,halfLength:1.64,rearTrack:1.596,revCeiling:8600,
  chassis:{turnIn:1.14,steering:1.09,steerRate:29,keyRate:7.8,roll:.66,transfer:.816,rearStiffness:12.55,
   powerSlip:.91,slipFalloff:.26,stability:1.48,aero:.00021,shiftUp:.132,shiftDown:.09}},
 {id:'akari',name:'Akari',model:'RX-8R',engine:akari,litres:'1,3 l Wankel',mass:1090,price:44000,
  color:'#e50d48',description:'Zwei Rotoren bis 9.500 U/min. Zum Driften kurz die Handbremse ziehen, gegenlenken und den Winkel mit dem Gas halten.',
  final:4.63,gears:[3.28,3.54,2.38,1.766,1.361,1.076,.855],up:9350,down:6150,
  front:1.335,rear:1.335,load:.50,inertia:1.27,resistance:.000353,traction:.69,radius:.329,launch:2970,
  rearTrack:1.66,revCeiling:9500,
  chassis:{turnIn:1.078,steering:1.04,steerRate:22,roll:.68,transfer:.86,centreHeight:.385,
   rearStiffness:12.45,powerSlip:.85,slipFalloff:.105,stability:1.42,yawDamping:1.1,
   drift:{counterLock:.53,axleInertia:2.24},shiftUp:.135,shiftDown:.098,aero:.00033}},
 {id:'veloce',name:'Scuderia',model:'Veloce',engine:veloce,litres:'5,2 l V10',mass:1280,price:148000,
  color:'#ffce08',description:'V10-Sauger hinter den Sitzen und Carbon-Monocoque. Der Heckflügel stellt sich beim Bremsen auf und legt sich auf der Geraden flach.',
  final:4.12,gears:[3.28,3.54,2.53,1.937,1.529,1.244,1.021,.837],up:9050,down:5720,
  front:1.572,rear:1.138,load:1.138/2.71,inertia:1.34,resistance:.000354,traction:.755,radius:.352,launch:3420,
  rearTrack:1.78,revCeiling:9200,
  chassis:{turnIn:1.105,steering:1.032,steerRate:22,roll:.62,transfer:.805,centreHeight:.427,
   rearStiffness:14.5,yawDamping:.78,stability:1.16,activeAero,shiftUp:.055,shiftDown:.07,
   dry:1.13,wet:1.02,braking:1.08,aero:.000365}},
 {id:'venom',name:'Detroit',model:'Venom',engine:venom,litres:'6,4 l V8 Kompressor',mass:1820,price:82000,
  color:'#9244ee',description:'Riemengetriebener Kompressor und Heckantrieb. Gib am Kurvenausgang dosiert Gas. Abruptes Lupfen macht das Heck leicht.',
  final:3.34,gears:[3.02,3.09,2.1,1.53,1.19,.96,.78],up:6420,down:3720,
  front:1.34,rear:1.57,load:1.57/2.91,inertia:1.92,resistance:.000286,traction:.69,radius:.357,launch:1990,
  halfWidth:1.027,halfLength:2.49,rearTrack:1.742,revCeiling:6600,
  chassis:{axleInertia:3.32,centreHeight:.565,turnIn:.994,steerRate:15,roll:1.29,transfer:1.28,
   rearStiffness:12.65,powerSlip:.935,slipFalloff:.26,stability:1.37,yawDamping:.44,
   dry:1.045,wet:.972,aero:.00019}},
 {id:'luma',name:'Luma',model:'E',engine:luma,litres:'Elektromotor',mass:1500,price:24000,
  color:'#16cfbc',description:'Volles Drehmoment ab dem ersten Meter. Lupfe vor der Kurve, um mit der Vorderachse Energie zurückzugewinnen.',
  fwd:true,final:8.28,gears:[1,1],up:luma.limit,down:0,launch:0,
  front:1.14,rear:1.45,load:1.45/2.59,inertia:1.57,resistance:.000286,traction:.46,radius:.319,
  halfWidth:.87,halfLength:2.04,rearTrack:1.5,chassis:{centreHeight:.47,roll:1.09,aero:.0001}}
]
export const vehicles=stock.map(v=>buildCar(v))
export let vehicle=vehicles[0],engineProfile=vehicle.engine
export function previewBuild(id,ids){
 const i=stock.findIndex(v=>v.id===id)
 return {...buildCar(stock[i],ids),color:vehicles[i].color}
}
export function installBuild(id,ids){
 const i=vehicles.findIndex(v=>v.id===id)
 vehicles[i]=previewBuild(id,ids)
 if(vehicle.id===id)useVehicle(id)
}
export function useVehicle(id,preview=null){
 vehicle=preview||vehicles.find(v=>v.id===id)||vehicles[0]
 engineProfile=vehicle.engine
}
import * as T from 'three'
export const {sin,cos,abs,min,max,sign,PI,sqrt,exp,atan2}=Math, clamp=(x,a,b)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t, damp=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt)),wrap=(v,n)=>((v%n)+n)%n
// Coordinates in metres, road tangent faces -Z at the start
// Horizontal centreline. Use plan metres to design the climbs independently
// of the bend radii, then resample by true 3D travel distance.
function layout(info,plan,hills,surface){
  const curve=new T.CatmullRomCurve3(plan.map(([x,z])=>new T.Vector3(x,0,z)),true)
  curve.arcLengthDivisions=6000
  const planLength=curve.getLength()
  // Plan metres, height above the grid and length of the vertical easements.
  // Integrate a smoothstep gradient at each end. Grade and curvature are
  // continuous even where the car reaches a crest or the bottom of a dip.
  function elevation(x){return profile(x)+(surface?surface(x):0)}
  function profile(x){
   if(x<=hills[0][0])return 0
   for(let i=1;i<hills.length;i++){
     const [end,y,ramp]=hills[i]
     if(x>end)continue
     const [begin,y0]=hills[i-1]
     const m=(y-y0)/(end-begin-ramp)
     const left=x-begin,right=end-x
     const t=min(left,right)/ramp
     if(t>=1)return y0+m*(left-ramp*.5)
     const rise=m*ramp*t*t*t*(1-.5*t)
     return left<right?y0+rise:y-rise
   }
   return 0
  }
  const divisions=6000,dx=planLength/divisions,chain=new Float64Array(divisions+1)
  for(let i=1;i<=divisions;i++)
   chain[i]=chain[i-1]+Math.hypot(dx,elevation(i*dx)-elevation((i-1)*dx))
  const length=chain[divisions], N=Math.round(length/2),step=length/N
  let seg=0
  const track=Array.from({length:N},(_,i)=>{
   const s=i*step
   while(chain[seg+1]<s)seg++
   const x=(seg+(s-chain[seg])/(chain[seg+1]-chain[seg]))*dx
   const p=curve.getPointAt(x/planLength),v=curve.getTangentAt(x/planLength)
   return {x:p.x,y:elevation(x),z:p.z,a:atan2(v.x,-v.z),
     grade:Math.atan((elevation(x+.5)-elevation(x-.5))),bend:0,turnRate:0}
  })
  for(let i=0;i<N;i++){
   const p=track[wrap(i-1,N)],q=track[(i+1)%N]
   track[i].bend=(q.grade-p.grade)/(2*step)
   track[i].turnRate=atan2(sin(q.a-p.a),cos(q.a-p.a))/(2*step)
  }
  return {...info,track,length,step,N}
}
// Each corner is the intersection of two straights and its tangent radius.
// Sample the arcs before fitting the same closed spline as the other courses.
const canyonCorners=[
 [0,-630,169],[235,-785,100],[438,-585,150],[637,-745,206],
 [965,-745,132],[1070,-570,74],[732,-295,96],[802,-142,81],
 [1170,-142,91],[1170,665,105],[880,665,126],[680,155,69],
 [530,155,75],[414,460,142],[176,460,181],[0,318,156]
]
const forestCorners=[
 [0,-395,115],[230,-550,132],[230,-773,116],[64,-890,128],
 [64,-1150,169],[290,-1360,156],[549,-1360,62],[549,-1180,54],
 [363,-1030,77],[460,-800,127],[697,-800,128],[802,-980,180],
 [802,-1280,87],[1040,-1450,82],[1180,-1310,55],[1020,-990,193],
 [1070,-725,174],[1260,-530,80],[1260,-252,54],[1080,-252,71],
 [928,-469,162],[670,-544,131],[530,-376,108],[640,-148,127],
 [944,-98,117],[892,176,132],[1110,445,70],[870,630,74],
 [645,508,165],[506,230,78],[283,230,61],[0,430,68]]

// Shallow frost heaves form part of the actual road profile. Keep the
// grid and the measured summit level and fade the undulations in smoothly.
function forestSurface(x){
 const t=clamp(min(x-165,6530-x,abs(x-3310)-82)/110,0,1)
 return t*t*(3-2*t)*(.024*sin(x*.203)+.011*sin(x*.347))*(.63+.37*sin(x*.017))
}
function roundedPlan(corners,scale){
 const points=[[0,0]]
 for(const [i,[x,z,r]] of corners.entries()){
  const [u,v]=corners[wrap(i-1,corners.length)], [w,h]=corners[(i+1)%corners.length]
  const a=atan2(z-v,x-u),b=atan2(h-z,w-x)
  const turn=atan2(sin(b-a),cos(b-a)),cut=r*Math.tan(abs(turn)/2)
  const X=x-cut*cos(a),Z=z-cut*sin(a),radius=r*sign(turn)
  const count=Math.ceil(abs(turn)*r/16)
  points.push([X-16*cos(a),Z-16*sin(a)])
  for(let j=0;j<=count;j++){
   const t=a+turn*j/count
   points.push([X+radius*(sin(t)-sin(a)),Z-radius*(cos(t)-cos(a))])
  }
  points.push([x+(cut+16)*cos(b),z+(cut+16)*sin(b)])
 }
 return points.map(([x,z])=>[x*scale,z*scale])
}
// Tunnel bounds use the same distance coordinate as physics and the Blender export.
export const courses=[
 layout({id:'costa',name:'Costa Sol',region:'Mittelmeerküste',rise:50,
  tunnels:[{start:671,end:751,width:21,height:6.9,open:.46}]},
 [[0,0],[0,-103],[6,-166],[47,-222],[148,-247],[215,-294],[240,-370],[289,-413],[360,-395],[391,-331],[382,-212],[401,-145],[488,-91],[545,-30],[550,92],[525,183],[463,214],[395,199],[316,109],[253,92],[217,130],[226,188],[282,268],[270,335],[206,378],[99,366],[36,307],[5,197],[0,90]],
 [[110,0,0],[329,21.5,72],[608,50,82],[1010,6,95],[1314,35,94],
             [1575,9,84],[1880,41,87],[2345,0,115]]),
 layout({id:'nero',name:'Passo Nero',region:'Italienische Alpen',rise:145,
  tunnels:[{start:1320,end:1576,width:21.8,height:8.6,open:0,name:'Galleria del Granito'},
           {start:2384,end:2584,width:21.8,height:7.7,open:0,name:'Galleria del Lago'}]},
 [[0,0],[0,-110],[0,-190],[17,-252],[70,-284],[144,-290],[240,-290],[330,-290],[377,-307],[389,-342],[366,-377],[300,-393],[135,-402],[68,-426],[38,-474],[52,-520],[114,-549],[211,-552],[405,-552],[510,-552],[586,-522],[624,-455],[618,-362],[562,-257],[554,-191],[584,-130],[650,-82],[706,-4],[708,118],[708,268],[697,374],[654,441],[592,447],[548,407],[534,329],[540,218],[519,171],[471,157],[421,191],[393,294],[359,352],[303,377],[256,362],[211,315],[160,307],[129,334],[115,389],[76,409],[32,395],[9,348],[13,275],[0,209],[0,157],[0,84]],
 [[103,0,0],[698,49,82],[1090,78,94],[1820,145,116],[2070,140,96],
  [2770,83,118],[3170,58,98],[3480,41,95],[4040,0,107]]),
 layout({id:'tokyo',name:'Neo Tokyo',region:'Tokio bei Nacht',wet:true,rise:28,grip:.91,
  tunnels:[{start:2390,end:2610,width:21.4,height:6.4,open:0,name:'Minato Tunnel'}]},
 [[0,0],[0,-150],[0,-268],[14,-309],[53,-326],[131,-326],[186,-348],
  [206,-398],[184,-458],[198,-504],[251,-528],[388,-528],[452,-506],[478,-454],
  [472,-357],[491,-308],[545,-287],[644,-288],[721,-259],[746,-186],[746,-64],
  [746,145],[746,330],[736,409],[688,471],[604,492],[525,471],[489,413],
  [486,310],[486,195],[465,145],[414,131],[373,165],[351,248],[332,322],
  [279,355],[220,346],[172,281],[130,264],[86,288],[46,352],[5,371],
  [-51,355],[-80,291],[-68,220],[-17,160],[0,105]],
 [[156,0,0],[600,7,84],[1070,2,100],[1720,28,125],[1980,28,90],
  [2520,0,103],[2930,0,85],[3130,5,72],[3470,0,80]]),
 layout({id:'silver',name:'Silver Valley',region:'Sierra Nevada · USA',rise:94,straightSpeed:63,
  tunnels:[{start:1240,end:1440,width:22,height:7.8,open:0,name:'Echo Rock Tunnel'}]},
 [[0,0],[0,-211],[0,-480],[0,-627],[12,-700],[61,-756],[136,-774],
  [219,-749],[316,-655],[378,-633],[460,-633],[685,-633],[770,-633],
  [846,-663],[934,-767],[1018,-802],[1074,-776],[1086,-726],[1052,-677],
  [946,-606],[925,-547],[967,-498],[1084,-475],[1154,-424],[1180,-340],
  [1180,-245],[1180,210],[1180,248],[1150,348],[1077,398],[986,385],[935,321],
  [914,195],[857,121],[782,116],[719,165],[698,278],[659,357],[581,371],
  [514,317],[468,245],[409,242],[377,286],[399,361],[475,472],[478,544],
  [408,603],[303,588],[233,506],[176,477],[85,469],[23,427],[0,357],[0,292],[0,172]],
 [[390,0,0],[877,20,115],[1830,94,120],[2250,63,96],
  [2690,32,98],[3170,32,90],[3600,51,110],[4010,33,83],[4450,62,92],[5110,0,110]]),
 layout({id:'canyon',name:'Red Canyon',region:'Utah · USA',rise:95,straightSpeed:67,
  turns:canyonCorners.length,difficulty:3,tunnels:[]},
 roundedPlan(canyonCorners,.866708),
 [[260,0,0],[810,32,115],[1150,18,98],[2050,95,170],[2230,95,70],
  [2910,39,156],[3310,54,102],[3870,12,126],[4160,23,97],[4570,0,136]]),
 layout({id:'wald',name:'Schwarzwaldring',region:'Schwarzwald · Deutschland',rise:185,straightSpeed:61,
  turns:forestCorners.length,difficulty:5,tunnels:[]},
 roundedPlan(forestCorners,.796469),
 [[145,0,0],[650,40,93],[904,26,74],[1500,91,116],[1780,74,73],
  [2350,131,102],[2580,115,74],[3240,185,118],[3380,185,62],
  [4010,112,113],[4270,128,71],[4900,59,101],[5180,82,84],
  [5670,25,109],[6030,48,93],[6570,0,120]],forestSurface)
]
// The dealer's straight has no lap, unlock or best-time record. Only
// regular circuits belong to the garage selector and the save format.
export const runway={id:'vmax',name:'Costa Sol · Vmax',straight:true,rise:0,pylon:100,length:384,N:96,step:4,
 tunnels:[],track:Array.from({length:96},(_,i)=>({x:0,y:0,z:192-4*i,a:0,grade:0,bend:0,turnRate:0}))}
export let course,track,length,step,N
export function useCourse(id){
 course=id===runway.id?runway:courses.find(c=>c.id===id)||courses[0]
 ;({track,length,step,N}=course)
}
useCourse('costa')
export function at(s,d=0,h=0){
 if(course.straight)return {x:d,z:-s,y:h,a:0,grade:0,bend:0}
 const f=wrap(s/step,N), i=Math.floor(f),p=track[i],q=track[(i+1)%N],k=f-i
 const a=p.a+k*atan2(sin(q.a-p.a),cos(q.a-p.a))
 const angle=mix(p.grade,q.grade,k),rate=mix(p.turnRate,q.turnRate,k)
 const scale=clamp(cos(angle)-rate*d,.55,1.5)
 const grade=atan2(sin(angle),scale)
 return {x:mix(p.x,q.x,k)+d*cos(a),z:mix(p.z,q.z,k)+d*sin(a),y:mix(p.y,q.y,k)+h,a,grade,
   bend:mix(p.bend,q.bend,k)*cos(angle)**2/scale**2}
}
export function locate(x,z,near){
 if(course.straight)return {...at(-z,x),d:x,s:-z}
 let best=Infinity,idx=0,start=near==null?0:Math.round(near/step)-6
 for(let j=start;j<start+(near==null?N:13);j++){
 let i=wrap(j,N),p=track[i],r=(x-p.x)**2+(z-p.z)**2
 if(r<best){best=r;idx=i}
 }
 const p=track[idx],dx=x-p.x,dz=z-p.z
 const d0=cos(p.a)*dx+sin(p.a)*dz
 let s=idx*step+(sin(p.a)*dx-cos(p.a)*dz)/clamp(cos(p.grade)-d0*p.turnRate,.55,1.5)
 // Refine against the particular segment under the tyres. On the inside
 // of a tight bend its longitudinal spacing can be much shorter.
 const hit=at(s),j=Math.floor(wrap(s/step,N)),a=track[j],b=track[(j+1)%N]
 const ta=sin(hit.a),tb=cos(hit.a),offset=(x-hit.x)*tb+(z-hit.z)*ta
 const arc=atan2(sin(b.a-a.a),cos(b.a-a.a))
 const span=(b.x-a.x)*ta-(b.z-a.z)*tb-offset*arc
 s+=((x-hit.x)*ta-(z-hit.z)*tb)*step/max(.4*step,span)
 const q=at(s),d=(x-q.x)*cos(q.a)+(z-q.z)*sin(q.a)
 const road=at(s,d)
 return {...road,d,s:wrap(s,length)}
}

export const cfg={sensitivity:1.3,dead:0.09,rumble:true,volume:0.36,assist:true,tractionMode:0}
export const car={s:0}
export function reset(s=0){
 const p=at(s)
 Object.assign(car,{blower:engineProfile.blower?new Supercharger(engineProfile):null,
   tc:vehicle.axleInertia?tractionState():null,inlet:0,aero:vehicle.activeAero?stowed():null,turbo:engineProfile.twins?new TwinTurbo(engineProfile.twins):null,
   hand:false,wheelSlip:0,
   coupling:vehicle.awd?.preload||0,split:vehicle.awd?.preload||0,frontDrive:0,rearDrive:0,motorKW:0,...p,s:course.straight?s:wrap(s,length),yaw:p.a,u:0,v:0,w:0,turn:0,steer:0,d:0,gear:1,rpm:engineProfile.idle,cut:false,shift:0,reverse:0,g:0,ax:0,ay:0,roll:0,tilt:p.grade,slip:0,bump:0,brake:0,gas:0,impact:0,skid:0})
}
reset()

export function tick(h,input){
 const {gears:ratio,final,radius,front:fa,rear:ra,mass,dyno}=vehicle
 const rpmPerMS=final*60/(radius*PI*2)
 const c=car,{u,v,w}=c,s=abs(u),k=clamp((s-2)/4,0,1),offset=abs(c.d),grass=offset>8.15,kerb=offset>7.05&&!grass,
 gas=input.rt,brake=input.lt,hand=input.hand
 if(u<.25&&u>-1&&brake>.14&&gas<.08){c.reverse+=h;if(c.reverse>.38)c.gear=-1}
 else c.reverse=0
 if(c.gear<0&&u>-.28&&gas>.08)c.gear=1
 let rev=c.gear<0,th=rev?brake:gas,bt=rev?gas:brake
 c.gas=th;c.brake=hand?1:bt;c.hand=!!hand
 const wanted=input.stick
 c.turn=damp(c.turn,wanted,input.analog?(vehicle.steerRate??17):wanted===0?11:(vehicle.keyRate??5.2),h)
 // Speed-dependent lock and progressive response around stick centre
 let turn=c.turn*(input.analog?.55+.45*abs(c.turn):1),lock=.038+.54/(1+(s/9)**1.92)
 // Extra rack travel is available only in the direction of countersteer.
 // The player supplies the full input, with no automatic steering angle.
 if(vehicle.drift&&u>4&&turn*v>0){
   lock+=min(vehicle.drift.counterLock,abs(atan2(v,u))*1.28)
 }
 const angle=turn*lock*cfg.sensitivity*vehicle.steering
 // Blend into mechanical lock at parking speeds so high sensitivity stays controllable.
 c.steer=abs(angle)<.5?angle:sign(angle)*(.5+.12*Math.tanh((abs(angle)-.5)/.12))
 let rpm=s*ratio[max(0,c.gear)]*rpmPerMS
 c.shift=max(0,c.shift-h)
 if(!rev&&c.shift<=0){
 if(rpm>vehicle.up&&c.gear<ratio.length-1){c.gear++;c.shift=vehicle.shiftUp}
 else if(c.gear>1&&rpm<(th>.6?vehicle.down:vehicle.down*.73)&&s*ratio[c.gear-1]*rpmPerMS<vehicle.up-380){c.gear--;c.shift=vehicle.shiftDown}
 }
 const motor=engineProfile
 if(c.tc)th=tractionThrottle(c,cfg.tractionMode,th,h)
 c.inlet=th
 rpm=(s+c.wheelSlip)*ratio[max(0,c.gear)]*rpmPerMS
 const launch=motor.idle+th*vehicle.launch
 const coupling=clamp((rpm-motor.idle)/800,0,1)
 c.rpm=motor.electric?rpm:damp(c.rpm,clamp(max(rpm,launch),motor.idle,vehicle.revCeiling??(motor.limit+100)),20/vehicle.flywheel,h)
 c.cut=c.shift>Math.min(.065,vehicle.shiftUp*.4) || rpm>motor.limit || (th<.025 && c.rpm>1650) || (rev&&s>12)
 // Normal load drops over a crest, and rises through compression.
 const heading=c.yaw-c.a,along=u*cos(heading)-v*sin(heading)
 const normalG=clamp(9.81*cos(c.grade)+along*along*c.bend,5.3,14.7)
 if(c.aero)actuate(c.aero,c,vehicle,s,Math.max(bt,hand),h)
 const normalLoad=normalG+s*s*vehicle.aero
 const extraLoad=(c.aero?.downforce??0)/mass
 const mu=grass?.49:kerb?.91:1.12,grip=mu*(course.grip??1)*(course.wet?vehicle.wet:vehicle.dry)*(normalLoad+extraLoad)
 let crankTorque=torqueAt(dyno,c.rpm,c.cut?0:th)
 if(motor.electric){
   // Smoothly approach the inverter speed limit without a cut/regen cycle.
   crankTorque*=th>.025&&!c.cut?clamp((motor.limit-rpm)/150,0,1):1
 }
 if(c.blower){
   const b=motor.blower,boost=c.blower.step(h,c.rpm,th,c.cut)
   // Interpolate gross indicated torque, then debit actual belt work once.
   const peak=beltPressure(motor,c.rpm,c.cut?0:th)
   const base=torqueAt(vehicle.offBoost,c.rpm,c.cut?0:th)
   const gross=crankTorque+beltTorque(b,c.rpm,peak)
   const factor=peak>.01?min(1.25,densityGain(b,boost)/densityGain(b,peak)):1
   crankTorque=base+(gross-base)*factor-c.blower.loss
 }
 if(c.turbo){
   const t=motor.twins,boost=c.turbo.step(h,c.rpm,th,c.cut)
   if(!c.cut){
     const base=torqueAt(vehicle.offBoost,c.rpm,th)
     const peak=equilibrium(t,c.rpm,th)
     // Interpolate between two cylinder simulations using actual charge
     // density. Allow residual boost when the next gear engages.
     const gain=densityGain(t,boost)
     crankTorque=base+(peak>.04?(crankTorque-base)*min(1.35,gain/densityGain(t,peak)):max(0,base)*gain)
   }
 }
 const wheelTorque=ratio[max(0,c.gear)]*final*.9*crankTorque*(c.shift>0?.2:1)
 const height=vehicle.centreHeight
 const transfer=height?(height-vehicle.drop)/((fa+ra)*normalG):.017*vehicle.transfer
 const staticLoad=vehicle.load+vehicle.balance*min(1,s*s/2200)
 const frontLoad=c.aero?(normalLoad*staticLoad+c.aero.frontForce/mass)/(normalLoad+extraLoad):staticLoad
 const load=clamp(frontLoad-c.ax*transfer,.32,.72)
 const demand=max(0,wheelTorque/(radius*mass))
 // On slip-sensitive rear-drive cars, regulate torque under lateral load
 // only when the optional aid is on. The unassisted setup can saturate
 // the rear tyres even in a higher gear.
 let drive=min(demand,grip*vehicle.traction)
 if(c.tc)drive=rearAxle(c,vehicle,demand,grip,load,s,h)
 else if(vehicle.powerSlip){
   const lateral=clamp(abs(c.ay)/grip,0,.98)
   const diffGain=vehicle.traction/vehicle.baseTraction
   const torqueLimit=diffGain*(cfg.assist&&!hand?sqrt(1-.84*lateral*lateral):1)
   drive=min(drive,grip*(1-load)*torqueLimit)
 }
 if(vehicle.drift){
   // During a slide the rear tyres share their friction budget between
   // lateral and drive forces. Excess torque spins up the driven axle.
   const slide=clamp(abs(atan2(v-ra*w,max(3,s)))*3.1,0,1)
   const capacity=grip*(1-load)*(1-.19*slide)*vehicle.traction/vehicle.baseTraction
   drive=min(drive,capacity)
   const inertia=vehicle.drift.axleInertia+motor.flywheelKgM2*(ratio[max(0,c.gear)]*final)**2
   const excess=cfg.assist||hand||rev||s<4?0:max(0,demand-capacity)*slide
   const slipAccel=mass*radius*radius*excess/inertia
   const ceiling=max(0,motor.limit/(ratio[max(0,c.gear)]*rpmPerMS)-s)
   c.wheelSlip=min(ceiling,(c.wheelSlip+h*slipAccel)*Math.exp(-h*(excess>0?4.7:14)))
 }
 if(vehicle.fwd){
   const lateral=clamp(abs(c.ay)/grip,0,1)
   drive=min(drive,grip*load*sqrt(1-.8*lateral*lateral)*vehicle.traction/vehicle.baseTraction)
   c.frontDrive=drive
   c.split=1
 }else if(vehicle.awd){
   const centre=vehicle.awd
   const rearLimit=grip*(1-load)*vehicle.traction
   const frontLimit=grip*load*vehicle.traction
   const slip=clamp((demand-rearLimit*.68)/max(.1,rearLimit),0,1)
   const target=hand?0:clamp(centre.preload+slip*.36+(course.wet?.08:0)*th,0,centre.maxFront)
   c.coupling=damp(c.coupling,target,centre.response,h)
   // Couple some rear slip to the front axle, keeping the driver's
   // handbrake independent. Each axle has its own friction budget.
   c.frontDrive=hand?0:min(frontLimit,demand*c.coupling,rearLimit*centre.maxFront/(1-centre.maxFront))
   c.rearDrive=min(rearLimit,demand-c.frontDrive)
   drive=c.frontDrive+c.rearDrive
   c.split=drive>0?c.frontDrive/drive:c.coupling
 }else c.rearDrive=drive
 if(rev)drive=-drive
 const engineBrake=coupling*max(0,-wheelTorque)/(radius*mass)
 if(c.tc)c.tc.braking=engineBrake
 if(motor.electric){
   c.motorKW=(abs(drive)-engineBrake)*mass*s/1000
   c.frontDrive-=engineBrake
 }
 const drag=vehicle.resistance*s*s+(c.aero?.drag??0)/mass+(grass?2.45:.16)+engineBrake
 const resist=drag+grip*bt*.97*vehicle.braking+(hand?3.9:0)
 let acc=drive-9.81*sin(c.grade)*cos(heading)
 let forward=u+h*acc
 forward-=sign(forward)*min(abs(forward),resist*h)
 // Bicycle model. Axle loading, tyre saturation and combined grip under power.
 let front=grip*load*sqrt(max(.28,1-.55*bt*bt-.62*(c.frontDrive/(grip*load))**2)),
 rear=grip*(1-load)*sqrt(max(.28,1-(vehicle.powerSlip??.62)*(c.rearDrive/(grip*(1-load)))**2-.48*bt*bt))*(hand?.3:1)
 if(c.tc){
   // On a rapid lift, engine braking and driveline wind-down consume
   // some rear grip while the vertical load moves to the front axle.
   const spin=min(1,max(0,c.tc.slip-.065)*2.5)
   const brake=min(.91,c.tc.braking/(grip*(1-load)))
   const transient=c.tc.lift*min(1,s/16)*min(1,abs(c.ay)/6)
   rear*=sqrt(1-brake*brake)*(1-.42*spin)*(1-.32*transient)
 }
 if(vehicle.drift)rear*=1-.2*min(1,c.wheelSlip/max(1,s*.22))
 let af=c.steer*sign(u)-atan2(v+fa*w,max(3,s)),ar=-atan2(v-ra*w,max(3,s))
 let ff=front*Math.tanh(af*12*vehicle.turnIn),fr=rear*Math.tanh(ar*(vehicle.rearStiffness??13))
 // Progressive loss beyond peak rear slip. Yaw support and traction
 // control remain independent of the mechanical grip curve.
 if(vehicle.slipFalloff)fr*=1-vehicle.slipFalloff*clamp((abs(ar)-.104)/.19,0,1)
 const targetYaw=clamp(u*Math.tan(c.steer)/(fa+ra),-grip/max(s,1),grip/max(s,1))
 let assist=cfg.assist&&!hand?clamp((s-6)/9,0,1)*(vehicle.stability??1):0
 let yawAcc=(ff*fa-fr*ra)/vehicle.inertia+assist*((targetYaw-w)*2.8+clamp(v*.63,-1.7,1.7))
 // Progressive rear slip damping simulates the restoring moment of
 // the rear suspension. It never steers or selects a target yaw rate.
 if(vehicle.yawDamping&&!hand)yawAcc-=vehicle.yawDamping*w*min(1,abs(ar)*8)
 c.w=mix(targetYaw,w+h*yawAcc,k)
 if(u<0)c.w=damp(c.w,targetYaw,12,h)
 c.v=mix(c.w*ra,v+h*(ff+fr-w*u+9.81*sin(c.grade)*sin(heading)),k)
 c.u=forward+h*w*v*k
 c.yaw+=c.w*h
 // Body speed follows the road surface. Project its uphill component
 // onto the horizontal map so timing and gravity use the same metre.
 const dir=c.yaw-c.a,loss=(1-cos(c.grade))*(c.u*cos(dir)-c.v*sin(dir))
 c.x+=(sin(c.yaw)*c.u+cos(c.yaw)*c.v-sin(c.a)*loss)*h
 c.z+=(-cos(c.yaw)*c.u+sin(c.yaw)*c.v+cos(c.a)*loss)*h
 let road=locate(c.x,c.z,c.s)
 c.s=road.s;c.d=road.d;c.a=road.a;c.y=road.y;c.grade=road.grade;c.bend=road.bend
 let diff=c.yaw-c.a,side=sign(c.d),limit=10.4-abs(cos(diff))*(vehicle.halfWidth??1.01)-abs(sin(diff))*(vehicle.halfLength??(vehicle.id==="orsini"?2.18:2.02))
 c.impact=max(0,c.impact-h*3)
 if(abs(c.d)>limit){
 let excess=c.d-limit*side
 c.x-=excess*cos(c.a);c.z-=excess*sin(c.a);c.d=limit*side
 let normal=(sin(diff)*c.u+cos(diff)*c.v)
 if(normal*side>0){
 c.u=(c.u-1.12*normal*sin(diff))*(1-h*1.45)
 c.v-=1.12*normal*cos(diff);c.w*=.67
 c.impact=max(c.impact,min(1,abs(normal)/7))
 }
 }
 c.ax=damp(c.ax,clamp((c.u-u)/h,-13,9),9,h)
 c.ay=damp(c.ay,clamp(ff+fr,-13,13),10,h)
 c.roll=damp(c.roll,c.ay*.004*vehicle.roll,8,h)
 c.tilt=damp(c.tilt,c.ax*.003*vehicle.transfer+Math.atan(Math.tan(road.grade)*cos(diff)),16,h)
 c.bump=vehicle.ride*(kerb?.021:grass?.029:0)*min(s/6,1)*sin(road.s*3.1)
 c.skid=clamp((max(abs(af),abs(ar))-.108)*4+hand*.63,0,1)*min(1,s/9)
 if(c.tc)c.skid=max(c.skid,clamp((c.tc.slip-.09)*3.2,0,1))
}
