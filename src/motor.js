// ApexMotor — standalone ES module. No DOM, game, or audio library dependencies.
// To reuse: copy the contents of script#apex-engine into motor.mjs.
// const model = new Engine(profile, 48000);
// model.control(3200, 0.7, false, 0); model.render(leftFloat32, rightFloat32);
// Drive data: makeTorqueMap(profile) once per model, torqueAt(map, rpm, throttle).
// SI units, unless the field names say otherwise. Firing order uses cylinder IDs 1..N.
export const velora = {
  name:'Velora 3.5 V6', boreMM:92, strokeMM:88, rodMM:151, compression:10.8,
  idle:920, limit:7680, flywheelKgM2:0.21, order:[1,4,2,5,3,6],
  // Equal firing intervals over 720 crank degrees unless a custom sequence is given.
  firingDegrees:[0,120,240,360,480,600],
  // Maximum effective flow area after discharge losses. Zero degrees = firing TDC.
  inlet:{open:350,close:584,areaMM2:1320}, outlet:{open:132,close:366,areaMM2:1080},
  sparkAdvance:19, burnDegrees:62, fuelJkg:43.5e6, airFuel:13.6, heatFraction:.83,
  headersMM:[496,420,377,519,446,390], headerDiameterMM:41,
  banks:[[1,2,3],[4,5,6]],
  // Pipes are [length in m, inside diameter in m, mean temperature in K, damping per m].
  bankPipes:[[.65,.054,815,.065],[.86,.054,795,.065]],
  exhaust:[[.94,.070,724,.07],[.39,.139,601,.32],[.55,.069,541,.075]],
  inletRunnerMM:[310,325,339,316,331,345], inletDiameterMM:42,
  intake:[[.24,.121,321,.19],[.48,.078,303,.16]]
}

// 5.0 litre cross-plane V8. Uneven pulses in the two banks meet in a common collector.
export const orsini = {
  name:'Orsini 5.0 V8', boreMM:94, strokeMM:90, rodMM:153, compression:11.6,
  idle:790, limit:7350, flywheelKgM2:.285,
  order:[1,8,4,3,6,5,7,2],firingDegrees:[0,90,180,270,360,450,540,630],
  inlet:{open:346,close:590,areaMM2:1450}, outlet:{open:130,close:370,areaMM2:1190},
  sparkAdvance:20,burnDegrees:63,fuelJkg:43.5e6,airFuel:13.45,heatFraction:.845,
  headersMM:[740,752,675,641,526,555,468,483],headerDiameterMM:45,
  banks:[[1,3,5,7],[2,4,6,8]],bankPipes:[[1.13,.061,820,.05],[1.17,.061,805,.054]],
  exhaust:[[1.41,.084,723,.06],[.48,.155,630,.26],[.81,.084,532,.055]],
  inletRunnerMM:[382,394,366,378,367,390,398,413],inletDiameterMM:45,
  intake:[[.342,.133,319,.178],[.569,.092,299,.15]]
}

// Short-stroke 4.0 litre naturally aspirated V8. IDs 1–4 and 5–8 are
// opposite banks. Each primary and throttle runner feeds its own duct.
export const falken={
  name:'Falken S92 4.0 V8',boreMM:92,strokeMM:75.2,rodMM:140,compression:12.3,
  idle:890,limit:8400,flywheelKgM2:.176,
  order:[1,5,4,8,7,2,6,3],firingDegrees:[0,90,180,270,360,450,540,630],
  inlet:{open:342,close:597,areaMM2:1540},outlet:{open:127,close:374,areaMM2:1230},
  sparkAdvance:21,burnDegrees:59,fuelJkg:43.5e6,airFuel:13.35,heatFraction:.80,
  headersMM:[577,518,463,421,568,521,478,429],headerDiameterMM:43,
  banks:[[1,2,3,4],[5,6,7,8]],bankPipes:[[.77,.059,851,.051],[.81,.059,839,.053]],
  exhaust:[[1.18,.081,757,.055],[.39,.141,648,.235],[.55,.081,569,.063]],
  inletRunnerMM:[244,236,230,224,244,236,230,224],inletDiameterMM:46,
  intake:[[.206,.143,319,.135],[.324,.084,299,.11]]
}

// 1,998 cm³ naturally aspirated inline four. The two pairs of cylinders
// in the 4-2-1 manifold fire 360 degrees apart before the side silencer.
export const briston={
  name:'Briston Seven 2.0 R4',boreMM:86,strokeMM:86,rodMM:146,compression:12.4,
  idle:1080,limit:8600,flywheelKgM2:.108,
  order:[1,3,4,2],firingDegrees:[0,180,360,540],
  inlet:{open:340,close:598,areaMM2:1510},outlet:{open:125,close:374,areaMM2:1220},
  sparkAdvance:21,burnDegrees:58,fuelJkg:43.5e6,airFuel:13.3,heatFraction:.81,
  headersMM:[515,477,493,526],headerDiameterMM:42,
  banks:[[1,4],[2,3]],bankPipes:[[.413,.052,845,.05],[.427,.052,830,.05]],
  exhaust:[[.44,.064,761,.068],[.56,.126,665,.22],[.245,.065,555,.068]],
  inletRunnerMM:[224,223,223,224],inletDiameterMM:45,
  intake:[[.161,.118,316,.12],[.256,.08,299,.082]]
}

// 2,568 cm³ inline six. A parallel turbocharger on each three-cylinder
// exhaust collector, with alternating pulses every 120 crank degrees.
export const kairo={
  name:'Kairo 2.6 R6 Biturbo',boreMM:86,strokeMM:73.7,rodMM:121.5,compression:8.7,
  idle:860,limit:7740,flywheelKgM2:.233,order:[1,5,3,6,2,4],
  firingDegrees:[0,120,240,360,480,600],
  inlet:{open:350,close:582,areaMM2:978},outlet:{open:134,close:368,areaMM2:854},
  sparkAdvance:17,burnDegrees:59,fuelJkg:43.5e6,airFuel:12.9,heatFraction:.74,
  headersMM:[386,294,329,318,292,403],headerDiameterMM:38,
  banks:[[1,2,3],[4,5,6]],bankPipes:[[.81,.058,813,.39],[.99,.058,793,.43]],
  exhaust:[[1.46,.079,683,.1],[.42,.156,592,.24],[.73,.074,509,.09]],
  inletRunnerMM:[243,236,230,231,236,243],inletDiameterMM:39,
  intake:[[.43,.101,329,.21],[.69,.081,303,.18]],
  twins:{bar:.50,threshold:1420,full:3620,inertia:[.205,.228],cooling:.63,chargeTime:.069}
}

const {PI, sin, cos, sqrt, exp, abs, min, max, floor} = Math
const atm=101325, R=287, gamma=1.34, gm=gamma-1, cv=R/gm, cp=cv+R
const clamp=(x,a,b)=>max(a,min(x,b))
const turn=720, resolution=4, steps=turn*resolution, rad=PI/180
const area=d=>PI*d*d/4
const soundSpeed=temp=>sqrt(gamma*R*temp)
// Mean-value compressor model. Gauge pressure is in bar. The intercooler
// removes a fraction of the compression heating before the intake valves.
export function equilibrium(t,rpm,gas){
 const flow=clamp((rpm-t.threshold)/(t.full-t.threshold),0,1)
 return t.bar*flow*flow*(3-2*flow)*gas*gas
}
export function densityGain(t,bar){
 const pr=1+1e5*bar/atm
 const heat=(pr**.286-1)/.72
 return pr/(1+(1-t.cooling)*heat)-1
}
export class TwinTurbo{
 constructor(spec){
  this.spec=spec
  this.energy=[0,0]
  this.boost=this.dump=this.throttle=0
 }
 step(dt,rpm,gas,cut){
  const t=this.spec
  // Each shaft stores kinetic energy proportional to speed squared.
  // Approximate turbine power from exhaust flow, integrate the loss
  // term analytically. The wastegates cap the two pressure ratios.
  const throttle=cut?0:gas
  const flow=equilibrium(t,rpm,throttle)
  for(let i=0;i<2;i++){
   const k=flow>this.energy[i]?t.inertia[i]*clamp(4200/rpm,.61,1.58):.45
   this.energy[i]+=(flow-this.energy[i])*(1-exp(-dt/k))
  }
  const closing=max(0,this.throttle-throttle)
  this.throttle=throttle
  this.dump=clamp(this.dump*exp(-dt/.094)+closing*this.boost,0,t.bar)
  const target=throttle<.12?0:(this.energy[0]+this.energy[1])*.5
  this.boost+=(target-this.boost)*(1-exp(-dt/(throttle<.12?.047:t.chargeTime)))
  return this.boost
 }
}
function pressureLoad(rpm,throttle,profile,actual){
  const fill=profile.filling??1
  const spool=clamp((rpm-1550)/2400,0,1)
  const t=profile.twins
  const boost=t?densityGain(t,actual??equilibrium(t,rpm,throttle))*throttle:
    (profile.boost||0)*spool*throttle*throttle
  return atm*(.238+.746*throttle*fill+boost+.073*(1-throttle)*clamp((profile.idle+630-rpm)/650,0,1))
}
function valve(theta,cam){
  if(theta<=cam.open || theta>=cam.close)return 0
  const lift=sin(PI*(theta-cam.open)/(cam.close-cam.open))
  return 1e-6*cam.areaMM2*lift*lift*(1.9-.9*lift*lift)
}
function validate(p){
  const n=p.order.length,ids=Array.from({length:n},(_,i)=>i+1)
  if(!n || !ids.every(i=>p.order.includes(i)&&p.banks.flat().includes(i)) ||
     p.banks.flat().length!==n || p.banks.length!==p.bankPipes.length ||
     p.headersMM.length!==n || p.inletRunnerMM.length!==n ||
     (p.firingDegrees && (p.firingDegrees.length!==n||p.firingDegrees.some((t,i)=>t<0||t>=720||i&&t<=p.firingDegrees[i-1]))) ||
     p.rodMM<=p.strokeMM*.5 || p.compression<=1 || !p.intake.length || !p.exhaust.length)
     throw Error('Inconsistent engine geometry, firing order or pipe layout')
}

// Tabulate slider-crank geometry, valve curtains and cumulative Wiebe heat release.
// The table stores physical geometry and burn fraction, never an audio waveform.
class Geometry{
  constructor(p){
    validate(p)
    this.p=p
    const radius=p.strokeMM*.0005,rod=p.rodMM*.001,piston=area(p.boreMM*.001)
    this.swept=piston*radius*2
    this.vol=new Float64Array(steps+1)
    this.inlet=new Float64Array(steps+1)
    this.outlet=new Float64Array(steps+1)
    this.burn=new Float64Array(steps+1)
    this.zIn=soundSpeed(326)/area(p.inletDiameterMM*.001)
    this.zEx=soundSpeed(890)/area(p.headerDiameterMM*.001)
    for(let i=0;i<=steps;i++){
      const d=i/resolution,a=d*rad,h=radius*sin(a)
      const travel=radius*(1-cos(a))+rod-sqrt(rod*rod-h*h)
      this.vol[i]=this.swept/(p.compression-1)+piston*travel
      this.inlet[i]=valve(d,p.inlet)
      this.outlet[i]=valve(d,p.outlet)
      // heat release straddles the 720 -> 0 wrap. Reference the function to 360°.
      const x=clamp(((d>360?d-720:d)+p.sparkAdvance)/p.burnDegrees,0,1)
      this.burn[i]=(1-exp(-6.9*x*x*x))/(1-exp(-6.9))
    }
  }
}

// Outward mass flux in kg/s. Solve dp = Z*flow + flow*abs(flow)/(2*rho*A^2)
// using the returning pressure wave at the valve and a sonic mass-flow ceiling.
function valveFlow(dp,A,Z,rho,pressure){
  const q=2*abs(dp)/(Z+sqrt(Z*Z+2*abs(dp)/(rho*A*A)))
  const sonic=.674*A*sqrt(rho*pressure)
  return dp>=0?min(sonic,q):-min(sonic,q)
}
class Cylinder{
  constructor(g,phase){
    this.g=g
    this.phase=phase
    this.volume=g.vol[floor(phase)]
    this.mass=atm*this.volume/(R*460)
    this.energy=cv*460*this.mass
    this.p=atm
    this.fresh=0
    this.charge=0
    this.lastBurn=g.burn[floor(phase)]
    this.work=this.inFlow=this.exFlow=0
    this.cycles=0
  }
  advance(step,dt,manifold,cut,returnIn,returnEx){
    const g=this.g
    const old=this.phase
    let a=old+step
    if(a>=steps){a-=steps;this.cycles++}
    this.phase=a
    const i=floor(a),t=a-i
    const V=g.vol[i]+(g.vol[i+1]-g.vol[i])*t
    const dV=V-this.volume
    const m=this.mass,P=this.p,T=this.energy/(cv*m)
    const Ain=g.inlet[i]+(g.inlet[i+1]-g.inlet[i])*t
    const Aex=g.outlet[i]+(g.outlet[i+1]-g.outlet[i])*t
    let qi=0,qe=0
    if(Ain>0){
      const ps=max(.12*atm,manifold+2*returnIn)
      qi=valveFlow(P-ps,Ain,g.zIn,P>=ps?m/this.volume:ps/(R*326),max(P,ps))
    }
    if(Aex>0){
      const ps=max(.25*atm,atm+2*returnEx)
      qe=valveFlow(P-ps,Aex,g.zEx,P>=ps?m/this.volume:ps/(R*890),max(P,ps))
    }
    // Limit only the fraction removable during one explicit step near valve overlap.
    const out=max(qi,0)+max(qe,0)
    if(out*dt>.30*m){
      const r=.30*m/(out*dt)
      if(qi>0)qi*=r
      if(qe>0)qe*=r
    }
    this.inFlow=qi
    this.exFlow=qe
    this.mass=m-(qi+qe)*dt
    this.fresh+=dt*(max(-qi,0)-this.fresh/m*(max(qi,0)+max(qe,0)))
    const p=g.p
    if(old<p.inlet.close*resolution && a>=p.inlet.close*resolution){
      this.charge=cut?0:this.fresh*p.fuelJkg*p.heatFraction/p.airFuel
      this.fresh=0
    }
    const burn=g.burn[i]+(g.burn[i+1]-g.burn[i])*t
    const heat=this.charge*max(0,burn-this.lastBurn)
    this.lastBurn=burn
    const enthalpy=-cp*dt*(qi*(qi>=0?T:326)+qe*(qe>=0?T:890))
    // First law for an open control volume, with mean-pressure piston work.
    const heatLoss=(T-415)*m*cv*dt*(8+step/dt*.00011)
    const energy=(this.energy+heat+enthalpy-heatLoss-.5*P*dV)/(1+.5*gm*dV/V)
    this.energy=clamp(energy,this.mass*cv*180,this.mass*cv*3700)
    this.p=gm*this.energy/V
    this.dWork=(.5*(this.p+P)-atm)*dV
    this.work+=this.dWork
    this.volume=V
  }
}

// Traveling-wave pair. Separate pressure waves travel both ways. Propagation time
// is L/sqrt(gamma*R*T). Fractional delay, thermoviscous and wall losses are passive.
class Duct{
  constructor(fs,[length,d,temp,loss]){
    const c=soundSpeed(temp)
    const delay=max(1,fs*length/c)
    this.Y=area(d)*c/(R*temp) // acoustic volume admittance A/(rho*c)
    this.Z=c/area(d)         // acoustic pressure per unit mass flux
    this.f=delay-floor(delay)
    this.index=0
    this.n=max(1,floor(delay)-1)
    this.go=new Float32Array(this.n)
    this.back=new Float32Array(this.n)
    this.a=this.b=this.sendA=this.sendB=this.prevA=this.prevB=0
    this.gain=exp(-loss*length)
    this.alpha=1-exp(-2*PI*min(10800,6800/(loss*length+.5))/fs)
    this.radiation=1-exp(-2*PI*c/(PI*d*fs))
    this.open=0
  }
  end(){
    // Open termination with a frequency-dependent, polarity-inverting reflection.
    this.open+=this.radiation*(this.b-this.open)
    this.sendB=-.999*this.open
    return this.b+this.sendB
  }
  step(){
    const i=this.index,a=this.back[i],b=this.go[i],f=this.f
    this.a+=this.alpha*(this.gain*(a+f*(this.prevA-a))-this.a)
    this.b+=this.alpha*(this.gain*(b+f*(this.prevB-b))-this.b)
    this.prevA=a;this.prevB=b
    this.back[i]=this.sendB;this.go[i]=this.sendA
    this.index=i+1===this.n?0:i+1
  }
}
// A lossless pressure junction: same pressure and zero net volume flow.
class Junction{
  constructor(inputs,output){
    this.inputs=inputs
    this.output=output
    this.scale=2/(inputs.reduce((y,t)=>y+t.Y,0)+output.Y)
  }
  scatter(){
    const ins=this.inputs,o=this.output
    let p=o.a*o.Y
    for(let j=0;j<ins.length;j++)p+=ins[j].b*ins[j].Y
    p*=this.scale
    o.sendA=p-o.a
    for(let j=0;j<ins.length;j++)ins[j].sendB=p-ins[j].b
  }
}
class PipeNetwork{
  constructor(g,fs){
    const p=g.p
    this.ducts=[]
    this.joints=[]
    const duct=params=>{const d=new Duct(fs,params);this.ducts.push(d);return d}
    const join=(inputs,params)=>{
      const output=duct(params)
      this.joints.push(new Junction(inputs,output))
      return output
    }
    this.cylinders=p.order.map((id,j)=>{
      const phase=p.firingDegrees?.[j]??turn*j/p.order.length
      return new Cylinder(g,((turn-phase)%turn)*resolution)
    })
    this.inlets=p.order.map(id=>duct([.001*p.inletRunnerMM[id-1],p.inletDiameterMM*.001,326,.16]))
    this.headers=p.order.map(id=>duct([.001*p.headersMM[id-1],p.headerDiameterMM*.001,890,.09]))
    const groups=p.banks.map((ids,i)=>join(ids.map(id=>this.headers[p.order.indexOf(id)]),p.bankPipes[i]))
    const series=(inlets,list)=>{
      let end=join(inlets,list[0])
      for(let i=1;i<list.length;i++)end=join([end],list[i])
      return end
    }
    this.tail=series(groups,p.exhaust)
    this.snorkel=series(this.inlets,p.intake)
    this.dt=1/fs
    this.exhaust=this.intake=0
  }
  advance(rpm,pressure,cut){
    const da=rpm*6*resolution*this.dt
    let work=0
    for(let i=0;i<this.cylinders.length;i++){
      const c=this.cylinders[i],inlet=this.inlets[i],ex=this.headers[i]
      c.advance(da,this.dt,pressure,cut,inlet.a,ex.a)
      work+=c.dWork
      // Closed end reflects pressure. Valve mass flow adds an outgoing wave.
      inlet.sendA=.989*inlet.a+inlet.Z*c.inFlow
      ex.sendA=.99*ex.a+ex.Z*c.exFlow
    }
    for(let i=0;i<this.joints.length;i++)this.joints[i].scatter()
    this.exhaust=this.tail.end()
    this.intake=this.snorkel.end()
    for(let i=0;i<this.ducts.length;i++)this.ducts[i].step()
    return work
  }
}

// Direct sound and one ground-reflected path per ear, using spherical spreading.
class Radiation{
  constructor(fs){
    this.buf=new Float32Array(Math.ceil(.05*fs))
    this.i=0
    this.fs=fs;this.delay=0;this.echo=0;this.spread=0
    this.left=0;this.right=0
  }
  place(distance,height,offset){
    const c=this.fs/343
    const direct=Math.hypot(distance,height)
    const reflected=Math.hypot(distance,height+.68)
    this.delay=direct*c
    this.echo=reflected*c
    this.spread=offset*c
    this.strength=1/direct
  }
  read(t){
    const n=this.buf.length,f=floor(t)
    let i=this.i-f;if(i<0)i+=n
    const j=i===0?n-1:i-1
    return this.buf[i]+(this.buf[j]-this.buf[i])*(t-f)
  }
  push(x){
    this.buf[this.i]=x
    const a=this.delay,e=this.echo,s=this.spread
    this.left=this.strength*(this.read(a-s)+.56*this.read(e-s))
    this.right=this.strength*(this.read(a+s)+.56*this.read(e+s))
    if(++this.i===this.buf.length)this.i=0
  }
}

export class Engine{
  constructor(profile,sampleRate){
    const g=new Geometry(profile)
    this.p=profile
    this.fs=sampleRate
    this.net=new PipeNetwork(g,sampleRate)
    if(profile.twins){
      this.bypass=new Duct(sampleRate,[.237,.03,341,.54])
      this.jet=0
      this.seed=7349
    }
    this.rpm=this.target=profile.idle
    this.pressure=this.map=pressureLoad(this.rpm,0,profile)
    this.cut=false
    this.speedRate=1-exp(-1/(.011*sampleRate))
    this.fillRate=1-exp(-1/(.032*sampleRate))
    this.dcRate=1-exp(-2*PI*24/sampleRate)
    this.dcL=this.dcR=0
    this.rear=new Radiation(sampleRate)
    this.front=new Radiation(sampleRate)
    this.cam=-1
    this.control(profile.idle,0,false,0)
    this.fade=0
    this.ripple=0
    this.averageWork=0
    this.rms=0
    this.attack=1-exp(-1/(.012*sampleRate))
    this.release=1-exp(-1/(.22*sampleRate))
    this.shaftRate=1-exp(-1/(.027*sampleRate))
  }
  control(rpm,throttle,cut=false,cam=0,boost,dump=0){
    this.target=clamp(rpm,this.p.idle*.7,this.p.limit*1.12)
    this.map=pressureLoad(this.target,clamp(throttle,0,1),this.p,boost)
    if(this.bypass){
      this.jet=max(this.jet,dump)
      this.airFlow=(boost??equilibrium(this.p.twins,this.target,throttle))*throttle
    }
    this.cut=cut || this.target>=this.p.limit
    if(this.cam!==cam){
      this.cam=cam
      const x=[4.4,3.0,2.95,4.6,8.6][cam]??4.4
      const y=[1.91,1.52,.8,.42,1.91][cam]??1.91
      const h=[7.8,6.4,1.05,1.3,4.7][cam]??7.8
      // The open cockpit is left of the side exhaust and just aft of
      // the four intake runners. A right-side source reaches the right ear first.
      if(cam===5){
        this.rear.place(1.08,.788,-.073)
        this.front.place(1.12,.425,-.019)
      }else{
        this.rear.place(x,y,.014)
        this.front.place(h,.59,-.045)
      }
    }
  }
  render(left,right){
    const net=this.net,back=this.rear,front=this.front
    for(let i=0;i<left.length;i++){
      this.rpm+=this.speedRate*(this.target-this.rpm)
      this.pressure+=this.fillRate*(this.map-this.pressure)
      // Drivetrain constrains mean rpm. Integrate firing torque ripple separately
      // via dE=I*omega*dOmega. Remove the slowly varying shaft load.
      const speed=this.rpm+this.ripple
      const work=net.advance(speed,this.pressure,this.cut)
      this.averageWork+=(work-this.averageWork)*this.shaftRate
      const dr=(work-this.averageWork)*900/(PI*PI*this.p.flywheelKgM2*speed)
      this.ripple=clamp((this.ripple+dr)*(1-this.shaftRate),-this.rpm*.07,this.rpm*.07)
      back.push(net.exhaust)
      let intake=net.intake
      if(this.bypass){
        // Turbulent jet from compressor recirculation excites a short
        // return pipe. Radiate its outlet at the front of the car.
        const duct=this.bypass
        this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0
        this.jet*=1-15/this.fs
        duct.sendA=.77*duct.a+(this.seed/2147483648-1)*(this.jet*610+this.airFlow*30)
        intake+=duct.end()
        duct.step()
      }
      front.push(intake)
      let l=back.left+.31*front.left,r=back.right+.31*front.right
      this.dcL+=this.dcRate*(l-this.dcL)
      this.dcR+=this.dcRate*(r-this.dcR)
      this.fade=min(1,this.fade+9/this.fs)
      // Shared stereo output gain control after the acoustic paths.
      l-=this.dcL;r-=this.dcR
      const power=(l*l+r*r)*.5
      this.rms+=(power-this.rms)*(power>this.rms?this.attack:this.release)
      const gain=.021/sqrt(1+this.rms/570)
      left[i]=Math.tanh(l*gain)*this.fade
      right[i]=Math.tanh(r*gain)*this.fade
    }
  }
}

// Virtual dynamometer. Simulate a representative cylinder, integrating p dV
// over 720 degrees and subtracting a speed-dependent friction mean pressure.
// Baking this grid decouples tire physics from audio callbacks and mute state.
export function makeTorqueMap(p){
  const g=new Geometry(p),count=p.order.length
  // Approximate the time-averaged runner pressure loss on the steady bench.
  // Fast, reflected pressure components are resolved only in the audio model.
  g.zIn*=.22;g.zEx*=.22
  const grid=[]
  for(let rpm=600;rpm<p.limit+600;rpm+=600){
    const row=[]
    for(let k=0;k<=4;k++){
      const cyl=new Cylinder(g,0),map=pressureLoad(rpm,k/4,p)
      const n=max(480,Math.ceil(120*14000/rpm))
      for(let j=0;j<5;j++){
        cyl.work=0
        for(let i=0;i<n;i++)cyl.advance(steps/n,120/(rpm*n),map,k===0,0,0)
      }
      const friction=(.61+.000084*rpm+1.25e-8*rpm*rpm)*1e5*g.swept
      row.push(Math.round((cyl.work-friction)*count/(4*PI)*10)/10)
    }
    grid.push(row)
  }
  return grid
}
export function torqueAt(grid,rpm,gas){
  const f=clamp(rpm/600-1,0,grid.length-1.00001),i=floor(f)
  const k=clamp(gas*4,0,3.99999),j=floor(k)
  const a=grid[i],b=grid[i+1],u=k-j
  const low=a[j]+u*(a[j+1]-a[j])
  const high=b[j]+u*(b[j+1]-b[j])
  return low+(f-i)*(high-low)
}
if(typeof AudioWorkletProcessor!=='undefined'){
  registerProcessor('apex-motor',class extends AudioWorkletProcessor{
    constructor(options){
      super()
      this.motor=new Engine(options.processorOptions,sampleRate)
      this.active=true
      this.port.onmessage=e=>{
        if(e.data?.profile){
          this.motor=new Engine(e.data.profile,sampleRate)
          this.active=true
          return
        }
        this.active=e.data!==null
        if(this.active)this.motor.control(...e.data)
      }
    }
    process(inputs,outputs){
      if(this.active)this.motor.render(outputs[0][0],outputs[0][1])
      return true
    }
  })
}
