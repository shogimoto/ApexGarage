import {makeTorqueMap,torqueAt} from './motor'
import {parts} from './tuning'

// Rebuild profiles from factory data. A preview must never mutate a running
// audio worklet, a saved car or the model used by the rest of the field.
const benches=new Map()
function measure(base,fit){
 const selected=parts.filter(p=>p.group<2&&fit.has(p.id)).map(p=>p.id)
 const key=[base.id,...selected].join('/')
 if(benches.has(key))return benches.get(key)
 const p=JSON.parse(JSON.stringify(base.engine))
 if(p.electric){
  if(fit.has('ecu')){p.watts+=15000;p.torque+=20}
  return {engine:p,dyno:makeTorqueMap(p),ps:Math.round(p.watts/735.499),nm:p.torque}
 }
 p.filling=1
 if(fit.has('ecu')){p.sparkAdvance+=1.4;p.limit=Math.min(p.limit+240,base.revCeiling??Infinity);p.filling+=.025}
 if(fit.has('pistons'))p.compression+=p.rotary?.8:1.15
 if(p.rotary&&fit.has('cams')){
  p.inlet.open-=4;p.inlet.close+=8;p.inlet.areaMM2*=1.1;p.filling+=.025
 }else if(fit.has('cams')){p.inlet.open-=6;p.inlet.close+=9;p.outlet.close+=4;p.inlet.areaMM2*=1.08}
 if(p.rotary&&fit.has('head')){
  p.inlet.edge-=9;p.outlet.edge-=8;p.outlet.areaMM2*=1.14;p.filling+=.019
 }else if(fit.has('head')){p.inlet.areaMM2*=1.14;p.outlet.areaMM2*=1.14}
 const t=p.twins
 if(t){
  if(fit.has('ecu'))t.bar+=.23
  if(fit.has('turbo')){
   t.bar+=1.46
   t.full+=610;t.threshold+=310
   t.inertia=[.243,.265]
   p.inletDiameterMM+=4
  }
  if(fit.has('intake')){t.cooling=.91;t.chargeTime=.052}
  if(fit.has('headers')){
   t.full-=280
   for(const pipe of p.bankPipes){pipe[1]+=.011;pipe[3]*=.72}
  }
 }else if(p.blower){
  if(fit.has('turbo'))p.blower.ratio=2.69
  if(fit.has('intake'))p.blower.cooling=.92
 }else if(fit.has('turbo'))p.boost=.32
 if(fit.has('filter')){p.filling+=.016;p.intake[1][3]*=.65}
 if(fit.has('intake')&&!t){
  p.inletRunnerMM=p.inletRunnerMM.map(n=>n*.84)
  p.inletDiameterMM+=3;p.intake[0][1]*=1.14;p.filling+=.021
 }
 if(fit.has('headers')){
  p.headerDiameterMM+=4
  if(!t)p.headersMM.fill(p.rotary?630:p.midEngine?510:base.id==='velora'?525:base.id==='falken'?580:base.id==='briston'?540:780)
  p.outlet.areaMM2*=1.1;p.filling+=.011
 }
 if(fit.has('cat')){p.exhaust[0][3]*=.55;p.exhaust[0][1]*=1.12;p.filling+=.012}
 if(fit.has('exhaust')){
  p.exhaust[1][3]*=.48;p.exhaust[2][1]*=1.18
  p.exhaust[2][0]*=.86;p.filling+=.019
 }
 const dyno=makeTorqueMap(p)
 let power=0,peak=0
 for(let r=600;r<=p.limit;r+=10){
  const torque=torqueAt(dyno,r,1)
  power=Math.max(power,torque*r*Math.PI/30/735.499)
  peak=Math.max(peak,torque)
 }
 const offBoost=t||p.blower?makeTorqueMap({...p,twins:null,blower:null}):null
 const result={engine:p,dyno,offBoost,ps:Math.round(power),nm:Math.round(peak)}
 if(benches.size>=64)benches.delete(benches.keys().next().value)
 benches.set(key,result)
 return result
}
export function buildCar(base,ids=[]){
 const fit=new Set(ids),light=base.id==='briston',low=light||!!base.chassis?.centreHeight
 const v={...base,...measure(base,fit),baseTraction:base.traction,parts:[...fit],
  shiftUp:.17,shiftDown:.12,flywheel:1,braking:1,dry:1,wet:1,
  turnIn:1,steering:1,roll:1,transfer:1,drop:0,ride:1,
  aero:.00046,balance:0,...base.chassis}
 if(fit.has('ecu'))v.up+=v.engine.limit-base.engine.limit
 if(fit.has('turbo')&&!v.engine.blower)v.mass+=v.awd?7:24
 if(fit.has('intake'))v.mass+=v.awd||v.engine.blower?4:-3
 if(fit.has('exhaust'))v.mass-=light?5:12
 if(fit.has('diff')){
  v.traction+=.072
  if(v.awd)v.awd={maxFront:.5,response:23,preload:.18}
 }
 if(fit.has('short'))v.final*=1.12
 if(fit.has('long'))v.final*=.9
 if(fit.has('clutch')){v.shiftUp=v.activeAero?.035:.085;v.shiftDown=v.activeAero?.049:.074}
 if(fit.has('flywheel')){
  v.flywheel=.7;v.mass-=4;v.launch+=210
  v.engine={...v.engine,flywheelKgM2:v.engine.flywheelKgM2*v.flywheel}
 }
 if(fit.has('springs')){v.drop=.020;v.roll=low?v.roll*.8:.8;v.transfer=low?v.transfer*.92:.92;v.inertia*=.976}
 if(fit.has('coilovers')){
  v.drop=.035;v.roll=low?v.roll*.62:.62;v.transfer=low?v.transfer*.84:.84;v.inertia*=.956
  v.turnIn*=1.07;v.ride=1.18;v.dry*=1.025;v.wet*=1.014
 }
 if(fit.has('frontbar')){v.turnIn*=1.13;v.roll*=.86}
 if(fit.has('rearbar')){v.inertia*=.91;v.roll*=.85}
 if(fit.has('rack'))v.steering*=1.16
 if(fit.has('pads'))v.braking*=1.065
 if(fit.has('ceramic')){v.braking*=1.092;v.mass-=light?4:9}
 if(fit.has('sport')){v.dry*=1.075;v.wet*=1.045}
 if(fit.has('slick')){v.dry*=1.16;v.wet*=.78}
 if(fit.has('rain')){v.dry*=.955;v.wet*=1.155}
 if(fit.has('carbon')){v.mass-=v.activeAero?36:light?22:base.id==='velora'?84:106;v.inertia*=.945}
 if(fit.has('rims')){v.mass-=light?6:14;v.inertia*=.976}
 if(fit.has('splitter')){v.aero+=.000205;v.balance+=.018;v.resistance*=1.023;v.mass+=3}
 if(fit.has('floor')){v.aero+=.000185;v.resistance*=.969;v.mass+=4}
 if(fit.has('wing')){
  if(v.activeAero){
   v.activeAero={...v.activeAero,wingArea:1.17,wingDrag:.245,brakeDrag:1.18}
   v.mass+=3
  }else{v.aero+=.00039;v.balance-=.024;v.resistance*=1.094;v.mass+=6}
 }
 // Resistance is acceleration per (m/s)^2. Hold frontal area constant after weight changes.
 v.resistance*=base.mass/v.mass
 return v
}
