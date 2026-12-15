// The direct signal stays untouched. Send some of it to the reflecting walls,
// vaulted ceiling and a diffuse field. Distances are in metres, delays in seconds.
const airSpeed=343
const smooth=x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x)}
export function acoustics(course,s,offset){
 const t=course.tunnels.find(t=>s>t.start-12&&s<t.end+12)
 if(!t)return null
 const inside=Math.min(s-t.start,t.end-s)
 const depth=smooth((inside+12)/25)
 const reach=Math.min(t.width/2-.65,Math.max(-t.width/2+.65,offset))
 const distances=[t.width+2*reach,t.width-2*reach,2*(t.height-1.05)]
 const mix=depth*(1-t.open)
 return {t,mix,delays:distances.map(m=>m/airSpeed),
  gains:distances.map((m,i)=>mix*(i===2?.153:.22)*Math.sqrt(12/(m+2))),
  wet:mix*(.128+.092*smooth(inside/50))}
}

// Sabine decay estimate with absorbing road, lined walls and two open portals.
// Deterministic scattered arrivals form a stereo impulse response. Its tail
// loses high frequencies more rapidly as the number of reflections grows.
export function decayTime(t){
 const length=t.end-t.start,floor=length*t.width
 const sides=2*length*t.height,portals=2*t.width*t.height
 const absorption=.29*floor+.16*(floor+sides)+portals+t.open*sides
 return .161*floor*t.height/absorption
}
export function lateField(t,rate){
 const time=decayTime(t),n=Math.ceil(time*rate)
 let seed=(t.start*137+t.end)>>>0
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 return [0,1].map(()=>{
  const ir=new Float32Array(n)
  let low=0,energy=0
  for(let i=0;i<n;i++){
   const age=i/rate,progress=age/time
   if(age<(t.width+t.height)/airSpeed)continue
   const scatter=2*random()-1
   low+=(scatter-low)*(.48-.43*progress)
   ir[i]=low*Math.exp(-6.908*progress)*smooth((age-.08)*21)
   energy+=ir[i]*ir[i]
  }
  const scale=1/Math.sqrt(Math.max(energy,1e-8))
  for(let i=0;i<n;i++)ir[i]*=scale
  return ir
 })
}
export function createTunnelBus(ctx,output){
 const input=ctx.createGain(),send=ctx.createGain()
 input.connect(output);input.connect(send)
 send.gain.value=0
 const taps=[-.85,.85,0].map((pan,i)=>{
  const delay=ctx.createDelay(.18),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  gain.gain.value=0
  filter.type='lowpass';filter.frequency.value=i===2?4100:5200;filter.Q.value=.4
  send.connect(delay);delay.connect(filter);filter.connect(gain)
  if(ctx.createStereoPanner){
   const stereo=ctx.createStereoPanner();stereo.pan.value=pan;gain.connect(stereo);stereo.connect(output)
  }else gain.connect(output)
  return {delay:delay.delayTime,amount:gain.gain}
 })
 const cache=new Map(),late=ctx.createGain()
 late.gain.value=0;send.connect(late)
 let convolver=null,current=null,active=false
 function select(t){
  if(t===current)return
  if(!cache.has(t)){
   const arrays=lateField(t,ctx.sampleRate)
   const impulse=ctx.createBuffer(2,arrays[0].length,ctx.sampleRate)
   arrays.forEach((v,i)=>impulse.copyToChannel(v,i))
   cache.set(t,impulse)
  }
  if(convolver){late.disconnect();convolver.disconnect()}
  convolver=ctx.createConvolver();convolver.normalize=false
  convolver.buffer=cache.get(t)
  late.connect(convolver);convolver.connect(output);current=t
 }
 function update(course,car,paused){
  const field=paused?null:acoustics(course,car.s,car.d)
  const now=ctx.currentTime
  if(!field){
   if(active){
    send.gain.setTargetAtTime(0,now,.018)
    late.gain.setTargetAtTime(0,now,.018)
    for(const tap of taps)tap.amount.setTargetAtTime(0,now,.018)
   }
   active=false;return
  }
  select(field.t)
  if(!active)send.gain.setTargetAtTime(1,now,.016)
  late.gain.setTargetAtTime(field.wet,now,.035)
  taps.forEach((tap,i)=>{
   tap.delay.setTargetAtTime(field.delays[i],now,active?.052:.004)
   tap.amount.setTargetAtTime(field.gains[i],now,.024)
  })
  active=true
 }
 return {input,update}
}
