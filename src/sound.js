import {race} from './race'
import {createTunnelBus} from './acoustics'
import {car,course,cfg,min,abs,engineProfile} from './physics'
import {Engine,velora} from './motor'
import {$,toast} from './hud'
let ctx,out,acoustic,air,tires,mute=false,node,command,lastCmd=[],lastVolume=-1
function icon(){
 const active=ctx?.state==='running'&&!mute
 $('wave').setAttribute('d',active?'M16 8q4 4 0 8m3-11q7 7 0 14':'M17 10l5 5m0-5-5 5')
 $('audio').ariaLabel=active?'Ton ausschalten':'Ton einschalten'
}
function fallback(){
 // The same engine solver runs on the main thread if local worklets are unavailable.
 try{
  node?.disconnect()
  let engine=new Engine(engineProfile,ctx.sampleRate)
  node=ctx.createScriptProcessor(2048,0,2)
  node.onaudioprocess=e=>{
    const b=e.outputBuffer
    engine.render(b.getChannelData(0),b.getChannelData(1))
  }
  command=data=>{if(data.profile)engine=new Engine(data.profile,ctx.sampleRate);else engine.control(...data)}
  node.connect(acoustic.input)
  if(lastCmd.length)command(lastCmd)
 }catch(e){toast('Motorton konnte nicht gestartet werden');console.warn(e)}
}
async function startMotor(){
 if(!ctx.audioWorklet||typeof AudioWorkletNode==='undefined'){fallback();return}
 const src=$('apex-engine').textContent
 const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
 try{
  await ctx.audioWorklet.addModule(url)
  node=new AudioWorkletNode(ctx,'apex-motor',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:engineProfile})
  node.onprocessorerror=fallback
  command=data=>node.port.postMessage(data)
  node.connect(acoustic.input)
  if(lastCmd.length)command(lastCmd)
  if(ctx.createStereoPanner)startRival()
 }catch(e){console.warn('AudioWorklet nicht verfügbar',e);fallback()}
 finally{URL.revokeObjectURL(url)}
}
// Road, tire and wind effects have an independent signal path. They do not
// drive the engine or feed any of its acoustic pipes.
function roadSounds(){
 const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),stream=buf.getChannelData(0)
 for(let i=0;i<stream.length;i++)stream[i]=Math.random()*2-1
 const noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;noise.start()
 function band(hz,q){
  const filter=ctx.createBiquadFilter();filter.type='bandpass'
  filter.frequency.value=hz;filter.Q.value=q;noise.connect(filter)
  const g=ctx.createGain();g.gain.value=0;filter.connect(g);g.connect(hz>1000?acoustic.input:out);return g
 }
 air=band(560,.72);tires=band(1480,4)
}
export function sound(action){
 if(action==='toggle')mute=ctx&&ctx.state==='running'?!mute:false
 if(mute){out.gain.setTargetAtTime(0,ctx.currentTime,.015);lastVolume=0;icon();return}
 try{
  if(!ctx){
   ctx=new AudioContext({latencyHint:'interactive',sampleRate:48000})
   out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination)
   acoustic=createTunnelBus(ctx,out)
   ctx.onstatechange=icon
   startMotor()
   roadSounds()
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>toast('Für Ton ins Fenster klicken'))
 }catch(e){console.warn(e);toast('Audio konnte nicht gestartet werden')}
 icon()
}
export function audioFrame(paused,cam){
 if(!ctx||ctx.state!=='running')return
 const now=ctx.currentTime,volume=paused||mute?0:cfg.volume
 if(volume!==lastVolume){out.gain.setTargetAtTime(volume,now,.022);lastVolume=volume}
 acoustic.update(course,car,paused||mute)
 if(rivalNode)rivalMix(cam,volume)
 if(paused)return
 const rpm=Math.round(car.rpm),load=car.inlet,cut=car.cut
 const boost=car.blower?.boost??car.turbo?.boost,dump=car.turbo?.dump
 if(boost!==lastCmd[4]||dump!==lastCmd[5]||rpm!==lastCmd[0]||load!==lastCmd[1]||cut!==lastCmd[2]||cam!==lastCmd[3]){
  lastCmd=[rpm,load,cut,cam,boost,dump]
  command?.(lastCmd)
 }
 air.gain.setTargetAtTime(min(.27,(car.u/100)**2)+car.impact*.63,now,.035)
 tires.gain.setTargetAtTime(car.skid*.45+abs(car.bump)*5,now,.035)
}

// Short electronic timing signals, independent of the combustion solver.
export function startTone(green){
 if(!ctx||ctx.state!=='running'||mute)return
 const duration=green?.34:.105
 const buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*duration),ctx.sampleRate)
 const samples=buf.getChannelData(0)
 for(let i=0;i<samples.length;i++){
   const t=i/ctx.sampleRate
   samples[i]=.32*Math.sin(2*Math.PI*(green?1220:740)*t)*Math.min(1,t/.005,(duration-t)/.043)
 }
 const player=ctx.createBufferSource();player.buffer=buf;player.connect(out);player.start()
}

// Share one additional physical engine voice among nearby opponents. The
// active car changes only when another is clearly closer, not every frame.
let rivalNode,rivalGain,rivalPan,sourceCar=null
export function motorChanged(){
 lastCmd=[]
 command?.({profile:engineProfile})
}
function startRival(){
 try{
  rivalNode=new AudioWorkletNode(ctx,'apex-motor',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:velora})
  rivalNode.port.postMessage(null)
  rivalGain=ctx.createGain();rivalGain.gain.value=0
  rivalPan=ctx.createStereoPanner()
  rivalNode.connect(rivalPan);rivalPan.connect(rivalGain);rivalGain.connect(acoustic.input)
 }catch{rivalNode=null}
}
function rivalMix(cam,volume){
 let closest=null,score=43
 if(volume&&race.phase==='run')for(const b of race.rivals){
   if(b.finished!==null)continue
   const gap=Math.hypot(car.x-b.x,car.z-b.z)
   const cost=gap*(b===sourceCar?.82:1)
   if(cost<score){score=cost;closest=b}
 }
 if(!closest){
   if(sourceCar){
     rivalGain.gain.setTargetAtTime(0,ctx.currentTime,.04)
     rivalNode.port.postMessage(null);sourceCar=null
   }
   return
 }
 const b=sourceCar=closest
 const dx=b.x-car.x,dz=b.z-car.z,dist=Math.max(1,Math.hypot(dx,dz))
 const side=(dx*Math.cos(car.yaw)+dz*Math.sin(car.yaw))/dist
 const approach=(car.u*(dx*Math.sin(car.yaw)-dz*Math.cos(car.yaw))-b.u*(dx*Math.sin(b.yaw)-dz*Math.cos(b.yaw)))/dist
 const shift=343/(343-Math.min(60,approach))
 const rpmPerMS=3.73*60/(.34*Math.PI*2)
 let ratio=b.u<19?3.54:b.u<30?2.25:b.u<42?1.59:b.u<55?1.23:1
 let rpm=Math.min(7480,Math.max(930+1300*b.gas,b.u*rpmPerMS*ratio)*shift)
 rivalNode.port.postMessage([rpm,b.gas,b.brake>.6,0])
 rivalGain.gain.setTargetAtTime(.42*Math.max(0,1-dist/43)/(1+dist*.083),ctx.currentTime,.06)
 rivalPan.pan.setTargetAtTime(Math.max(-1,Math.min(1,side*(cam===4?-.91:.91))),ctx.currentTime,.065)
}
