// The controller measures rear wheel overspeed relative to the unpowered
// front axle. At launch use a speed floor to avoid division by zero.
const {min,max,exp,sqrt}=Math
export function tractionState(){
 return {slip:0,reduction:0,throttle:0,lift:0,braking:0}
}
export function tractionThrottle(c,mode,throttle,dt){
 const t=c.tc
 // Pedal release winds down the driven axle. Do not treat an ignition
 // cut during a shift, or an intervention, as a second driver lift.
 t.lift=min(1,t.lift*exp(-dt/.29)+max(0,t.throttle-throttle))
 t.throttle=throttle
 t.slip=c.wheelSlip/max(8,Math.abs(c.u))
 const target=mode===1?.15:.062
 const excess=t.slip/target
 const trim=min(.92,max(0,(excess-.42)*.78))
 if(mode===2||c.hand||c.gear<0)t.reduction=0
 else t.reduction+=(trim-t.reduction)*(1-exp(-dt*(trim>t.reduction?67:17)))
 return throttle*(1-t.reduction)
}

// Torque left after the contact patches saturate accelerates the rear
// wheels and reflected flywheel inertia. Peak grip falls with wheelspin.
export function rearAxle(c,v,demand,grip,load,speed,dt){
 const ratio=v.gears[max(0,c.gear)]*v.final
 const inertia=v.axleInertia+v.engine.flywheelKgM2*ratio*ratio
 const corner=min(.97,Math.abs(c.ay)/grip)
 const spin=min(1,max(0,(c.tc.slip-.085)*2.65))
 const capacity=grip*(1-load)*sqrt(1-.84*corner*corner)*(1-.29*spin)*v.traction/v.baseTraction
 // During a shift or ignition cut the tyres can keep propelling the car
 // while the differential and flywheel give up stored rotational energy.
 const gain=v.mass*v.radius*v.radius/inertia
 const drive=min(demand+c.wheelSlip/(gain*dt),capacity)
 const accel=(demand-drive)*gain
 const limit=v.engine.limit*Math.PI/30*v.radius/ratio
 c.wheelSlip=c.gear<0||c.hand?0:max(0,min(limit-speed,c.wheelSlip+accel*dt))
 return drive
}
