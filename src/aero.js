// Effective lift and drag areas in m². Loads are calculated in newtons.
// The lower blade works with the tail plane to maintain front-axle load.
export const activeAero={
  wingArea:.83,flapArea:.39,brakeArea:.52,wingDrag:.18,brakeDrag:.96,
  stroke:.196,incidence:13,brakeAngle:59
}
export function stowed(){
  return {wing:0,flaps:0,brake:0,angle:0,raise:0,drag:0,downforce:0,frontForce:0,mode:'RUHE'}
}
const ramp=(x,a,b)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const move=(x,target,maxStep)=>x+Math.min(maxStep,Math.max(-maxStep,target-x))
export function actuate(state,car,vehicle,speed,braking,h){
  const k=vehicle.activeAero
  const road=ramp(speed,17,34)
  const turn=ramp(Math.abs(car.ay),1.25,6.6)
  const brake=ramp(braking,.24,.71)*ramp(speed,18,30)
  const trim=ramp(speed,44,61)*(1-turn)*(1-brake)
  // Extend before applying full airbrake incidence. Both rams have
  // finite travel rates and the plate cannot drop into the engine cover.
  state.brake=move(state.brake,brake,h*4.8)
  state.wing=move(state.wing,Math.max(road*(1-.89*trim),brake),h*(brake>.2?5:2.9))
  state.flaps=move(state.flaps,road*(1-.8*trim),h*5.2)
  const airbrake=Math.min(state.brake,state.wing)
  state.raise=k.stroke*state.wing
  state.angle=k.incidence*state.wing+(k.brakeAngle-k.incidence)*airbrake
  const q=.5*1.225*speed*speed
  const rear=q*(k.wingArea*state.wing-k.brakeArea*airbrake)
  state.frontForce=q*k.flapArea*state.flaps
  state.downforce=rear+state.frontForce
  state.drag=q*(k.wingDrag*state.wing+k.brakeDrag*airbrake)
  state.mode=airbrake>.13?'LUFTBREMSE':state.wing<.025?'RUHE':trim>.62&&state.wing<.62?'VMAX':'ABTRIEB'
}

// Wheel travel, body roll and this linkage are all in sprung-body space.
const rigs=new WeakMap()
export function poseAero(body,state){
  let rig=rigs.get(body)
  if(!rig){
    const find=name=>body.getObjectByName(name)
    rig={blade:find('WingPivot'),rams:find('WingRams'),flaps:find('FrontFlaps')}
    rig.home=rig.blade.userData.restHeight
    rigs.set(body,rig)
  }
  rig.blade.position.y=rig.home+state.raise
  rig.blade.rotation.x=-state.angle*Math.PI/180
  rig.rams.scale.y=1+state.raise/.105
  rig.flaps.rotation.x=-state.flaps*.29
}
