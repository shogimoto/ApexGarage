import {shop} from './dealer'
import {vehicle,vehicles,useVehicle} from './physics'
import {switchCar} from './coupe'
import {motorChanged} from './sound'
let owned='velora',lastViewed=null,shopOrigin='',waitForRelease=false
let records={velora:0,orsini:0}
import {renderViews,sizeMirror} from './mirrors'
import {camera,renderer,light} from './scene'
import {root,updateCar,loadBlender} from './coupe'
import {at,length,car,tick,reset,cfg,clamp,sin,cos,min,max,abs,atan2,PI,damp,wrap,locate} from './physics'
import {$,toast,hints,hud,clock,results,standings} from './hud'
import {race,prepare,launch,simulateRace,recoverCar,postRace} from './race'
import {sound,audioFrame,startTone} from './sound'
let paused=false,cam=0,look=false,orbit=0,follow=0,lagPitch=0,changed=true,started=false,best=0,prevTS=0,accum=0,ready=false
let keys=new Set(),gamepad=null,buttons=[],padStatus='',lastRumble=0,disabled=false
const input={lt:0,rt:0,stick:0,analog:false,hand:0}
let laps=3,level=1,lighting=0,mirror=true,previousBest=0
function save(){try{localStorage.setItem('apex-costa-sol-v1',JSON.stringify({best:previousBest,hillsBest:records.velora,records,vehicle:owned,cfg,steeringVersion:2,laps,level,lighting,mirror}))}catch{}}
try{
 let rec=JSON.parse(localStorage.getItem('apex-costa-sol-v1'))
 if([1,3,5].includes(rec?.laps))laps=rec.laps
 if([0,1,2].includes(rec?.level))level=rec.level
 if([0,1,2,3].includes(rec?.lighting))lighting=rec.lighting
 if(typeof rec?.mirror==='boolean')mirror=rec.mirror
 if(rec?.best>0&&Number.isFinite(rec.best))previousBest=rec.best
 if(rec?.hillsBest>0&&Number.isFinite(rec.hillsBest))records.velora=rec.hillsBest
 for(const v of vehicles)if(Number.isFinite(rec?.records?.[v.id])&&rec.records[v.id]>0)records[v.id]=rec.records[v.id]
 if(vehicles.some(v=>v.id===rec?.vehicle))owned=rec.vehicle
 for(let k in cfg)if(typeof rec?.cfg?.[k]===typeof cfg[k])cfg[k]=rec.cfg[k]
 if(rec?.steeringVersion!==2&&cfg.sensitivity===1)cfg.sensitivity=1.3
 cfg.sensitivity=clamp(cfg.sensitivity,.6,2.5)
}catch{}
useVehicle(owned)
best=records[owned]
prepare(false,laps,level)
$('aiChoice').value=String(level);$('lapChoice').value=String(laps)
$('mirror').checked=mirror
$('mirror').onchange=()=>{mirror=$('mirror').checked;changed=true;save()}
const lightChoice=$('lighting')
lightChoice.value=String(lighting)
lightChoice.onchange=()=>{lighting=Number(lightChoice.value);changed=true;save()}
function nextLight(){
 lightChoice.selectedIndex=(lighting+1)%lightChoice.options.length
 lightChoice.onchange()
 toast('Licht · '+lightChoice.selectedOptions[0].textContent,1200)
}
for(let name in cfg){
 let el=$(name)
 if(el.type==='range'){
 el.value=cfg[name];el.nextElementSibling.textContent=Math.round(cfg[name]*100)+' %'
 el.oninput=()=>{cfg[name]=Number(el.value);el.nextElementSibling.textContent=Math.round(cfg[name]*100)+' %';save()}
 }else{el.checked=cfg[name];el.onchange=()=>{cfg[name]=el.checked;save()}}
}
let lastSignal=-1,pixelBudget=2211840,slowFrames=0,frameCount=0
function resize(){
 let ratio=innerWidth/innerHeight
 camera.aspect=ratio;renderer.setPixelRatio(min(devicePixelRatio,1.6,Math.sqrt(pixelBudget/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight);sizeMirror(innerWidth,innerHeight,pixelBudget);changed=true
}
resize();addEventListener('resize',resize)
function connection(){
 $('padname').textContent=gamepad?'Xbox aktiv':'Xbox verbinden'
 $('connect').classList.toggle('connected',!!gamepad)
 $('connection').textContent=gamepad?'Controller aktiv · '+gamepad.id.slice(0,64)+' · LT im Stand halten zum Rückwärtsfahren.':disabled?'Gamepad-Zugriff blockiert. Datei in Chrome oder Edge öffnen und den Zugriff erlauben.':'Xbox-Controller per USB oder Bluetooth verbinden und eine Taste drücken. LT oder S im Stand halten zum Rückwärtsfahren.'
 hints(!!gamepad);shop.controls(!!gamepad)
}
connection()
function pause(on,title='PAUSE'){
 if(shop.open||race.phase==='finish')return
 if(on){
  $('small').textContent='Costa Sol  /  '+vehicle.name+' '+vehicle.model+' · '+vehicle.litres
  $('shopPause').firstChild.textContent=race.test?'Testfahrt beenden ':race.phase==='grid'?'Fahrzeughändler ':'Fahrt beenden und zum Händler '
  $('otherMode').hidden=!!race.test
  $('otherMode').textContent=race.trial?'Rennen':'Zeitfahren'
  $('setupFields').hidden=race.trial
  $('lapChoice').value=String(laps);$('aiChoice').value=String(level)
  $('restart').textContent='Neustart'
  $('continue').textContent=race.phase==='grid'?'Zurück':'Weiterfahren'
 }else if(paused&&!race.trial&&race.phase==='grid'){
  applyOptions()
  if(race.laps!==laps||race.level!==level)prepare(false,laps,level)
 }
 changed=true
 paused=on;$('overlay').hidden=!on;$('dialogtitle').textContent=title
 keys.clear();prevTS=0;accum=0;audioFrame(paused,look?4:cam)
 if(on){const el=$(title==='RENNOPTIONEN'?'lapChoice':'continue');$('panel').scrollTop=0;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})}
 else document.activeElement?.blur()
}
function applyOptions(){
 laps=Number($('lapChoice').value);level=Number($('aiChoice').value)
 save()
}
// Preview is independent of the saved vehicle. Only an explicit selection
// commits it. A test has its own lap timing and never updates either record.
function openDealer(preview){
 if(!ready||shop.open||race.phase==='finish')return
 if(paused&&!race.trial)applyOptions()
 const fromTest=race.test
 shopOrigin=paused&&!fromTest?'pause':'grid'
 if(fromTest)preview=vehicle.id
 if(!paused&&race.phase!=='grid'&&!fromTest)return
 $('hud').hidden=true;$('overlay').hidden=true
 keys.clear();changed=true;accum=0;prevTS=0
 audioFrame(true,cam)
 shop.show(owned,preview||lastViewed||vehicles.find(v=>v.id!==owned).id)
}
function drive(id,trial){
 useVehicle(id);switchCar(id);motorChanged()
 best=records[id];cam=0;orbit=0;look=false
 waitForRelease=true
 restart(trial,trial)
}
function exitShop(action){
 if(!shop.open)return
 const id=lastViewed=shop.id
 shop.close();$('hud').hidden=false
 changed=true;prevTS=0;accum=0;keys.clear()
 if(action==='test'){
   drive(id,true)
 }else if(action==='pick'){
   owned=id;save();drive(id,false)
   toast(vehicle.name+' '+vehicle.model+' · Ausgewählt',1600)
 }else if(shopOrigin==='pause'){
   pause(true)
 }else if(race.test)drive(owned,false)
 else waitForRelease=true
}
$('showDealer').onclick=$('shopPause').onclick=$('driveBar').onclick=()=>openDealer()
$('leaveShop').onclick=()=>exitShop()
$('tryCar').onclick=()=>exitShop('test')
$('selectCar').onclick=()=>exitShop('pick')
function restart(trial=race.trial,test=race.test&&trial){
 if(paused&&!race.trial)applyOptions()
 $('results').hidden=true
 prepare(trial,laps,level)
 race.test=!!test
 $('driveBar').hidden=!race.test
 started=false;paused=false;accum=0;prevTS=0;follow=car.yaw;lagPitch=car.grade;changed=true
 $('toast').className=''
 pause(false)
 if(test)toast('Testfahrt · '+vehicle.name+' '+vehicle.model,1900)
 else if(trial)toast('Zeitfahren · Freie Runden',1600)
}
function recover(){
 if(!['run','trial'].includes(race.phase))return
 recoverCar();follow=car.yaw;lagPitch=car.grade;changed=true;toast('Zurück auf der Strecke',1050)
}
function startRace(){
 if(!ready||shop.open||paused||race.phase!=='grid')return
 document.activeElement?.blur()
 sound();launch();started=true;prevTS=0;accum=0;changed=true
}
function changeCam(){cam=(cam+1)%4;changed=true;toast(['Verfolger','Verfolger · Nah','Motorhaube','Frontkamera'][cam],850)}
$('pause').onclick=()=>pause(true)
$('connect').onclick=()=>pause(true,'STEUERUNG')
$('audio').onclick=()=>{sound('toggle');$('audio').blur()}
$('close').onclick=$('continue').onclick=()=>pause(false)
$('restart').onclick=()=>restart()
$('start').onclick=startRace
$('setup').onclick=()=>pause(true,'RENNOPTIONEN')
$('otherMode').onclick=()=>restart(!race.trial)
$('toGrid').onclick=()=>restart(false)
$('again').onclick=()=>{restart(false);startRace()}
function pendingOptions(){
 const pending=Number($('lapChoice').value)!==race.laps||Number($('aiChoice').value)!==race.level
 $('restart').textContent=pending?'Übernehmen':'Neustart'
}
$('lapChoice').onchange=$('aiChoice').onchange=pendingOptions
addEventListener('pointerdown',e=>{if(e.target.closest('#audio')===null)sound()})
addEventListener('keydown',e=>{
 if(!ready)return
 if(shop.open){
   if(e.code==='Tab')return
   if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return
   e.preventDefault()
   if(e.repeat)return
   if(['Escape','KeyH'].includes(e.code))exitShop()
   else if(e.code==='KeyT')exitShop('test')
   else if(e.code==='Enter'||e.code==='NumpadEnter'){
    if(['tryCar','leaveShop','prevCar','nextCar'].includes(document.activeElement?.id))document.activeElement.click()
    else exitShop('pick')
   }
   else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    shop.step(e.code==='ArrowLeft'?-1:1);$('selectCar').focus({preventScroll:true})
   }else if(e.code==='KeyA'||e.code==='KeyD')keys.add(e.code)
   return
 }
 if(e.repeat)return
 if(e.code==='KeyH'&&(race.phase==='grid'||race.test||paused)){e.preventDefault();openDealer();return}
 if(race.phase==='finish'){
   if(e.code==='Escape')restart(false)
   return
 }
 if(!paused&&e.code==='Enter'&&race.phase==='grid'&&document.activeElement?.tagName!=='BUTTON'){
   e.preventDefault();startRace();return
 }
 if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();pause(!paused);return}
 if(e.code==='KeyM'){sound('toggle');return}
 if(paused)return
 if(e.code==='KeyL'){nextLight();return}
 if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys.add(e.code);sound()
 if(e.code==='KeyC')changeCam()
 if(e.code==='KeyW'||e.code==='ArrowUp')startRace()
 if(e.code==='KeyR')recover()
})
addEventListener('keyup',e=>keys.delete(e.code))
function blur(){keys.clear();if(started&&!paused&&!shop.open)pause(true)}
addEventListener('blur',blur)
document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
function menuInput(edge){
 const controls=[...(race.test?[]:['otherMode']),'restart','continue','shopPause',...(race.trial?[]:['lapChoice','aiChoice']),'lighting','mirror','dead','sensitivity','volume','assist','rumble'].map($)
 const active=controls.indexOf(document.activeElement)
 if(edge(1)){pause(false);return}
 if(edge(12)||edge(13)){
  controls[wrap(active+(edge(13)?1:-1),controls.length)].focus();return
 }
 const el=controls[active]
 if(!el)return
 if(edge(14)||edge(15)){
  const dir=edge(15)?1:-1
  if(el.tagName==='BUTTON')controls[wrap(active+dir,race.test?3:4)].focus()
  else if(el.tagName==='SELECT'){
   el.selectedIndex=wrap(el.selectedIndex+dir,el.options.length);el.onchange()
  }else if(el.type==='range'){
   el.value=Number(el.value)+dir*Number(el.step);el.oninput()
  }else el.click()
 }else if(edge(0)){
  if(el.tagName==='SELECT')$(el===lightChoice?'continue':'restart').focus()
  else el.click()
 }
}
function poll(dt){
 let pad=null
 try{
 let pads=Array.from(navigator.getGamepads()).filter(p=>p&&p.connected&&p.buttons.length>=10)
 pad=pads.find(p=>p.index===gamepad?.index)||pads.find(p=>p.mapping==='standard')||pads[0]||null
 }catch{if(!disabled){disabled=true;connection()}}
 if((pad?.index??-1)!==(gamepad?.index??-1)){
 let lost=gamepad&&!pad
 gamepad=pad;connection();buttons=pad&&paused?pad.buttons.map(b=>b.pressed):[]
 if(lost){pause(true,'CONTROLLER GETRENNT');toast('Verbindung getrennt')}
 if(pad){toast('Controller verbunden');if(paused)$('dialogtitle').textContent='STEUERUNG'}
 }else gamepad=pad
 const val=i=>pad?.buttons[i]?.value||0,down=i=>!!pad?.buttons[i]?.pressed
 const edge=i=>down(i)&&!buttons[i]
 const key=(a,b)=>keys.has(a)||keys.has(b)
 let x=clamp(pad?.axes[0]||0,-1,1)
 x=Math.sign(x)*max(0,(abs(x)-cfg.dead)/(1-cfg.dead))
 let steering=Number(key('KeyD','ArrowRight'))-Number(key('KeyA','ArrowLeft'))
 input.stick=steering||x;input.analog=!steering&&!!pad
 input.hand=Number(down(0)||keys.has('Space'))
 input.rt=key('KeyW','ArrowUp')?1:val(7)
 input.lt=key('KeyS','ArrowDown')?1:val(6)
 if(shop.open){
  const rs=pad?.axes[2]||0,rotation=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+(abs(rs)>.15?rs:0)
  if(rotation)shop.rotate(rotation*dt*2.35)
  if(edge(1)||edge(9))exitShop()
  else if(edge(2))exitShop('test')
  else if(edge(0))exitShop('pick')
  else if(edge(14)||edge(4))shop.step(-1)
  else if(edge(15)||edge(5))shop.step(1)
  buttons=pad?pad.buttons.map(b=>b.pressed):[]
  return
 }
 if(waitForRelease){
   if(val(6)>.08||val(7)>.08){input.rt=input.lt=0}
   else waitForRelease=false
 }
 if((edge(5)&&(paused||race.phase==='grid'||race.test)||edge(1)&&race.test&&!paused)&&race.phase!=='finish'){
  openDealer();buttons=pad?pad.buttons.map(b=>b.pressed):[]
  return
 }
 if(input.rt<.023)input.rt=0;if(input.lt<.023)input.lt=0
 if(race.phase==='finish'){
  if(edge(1))restart(false)
  else if([12,13,14,15].some(edge))$(document.activeElement===$('again')?'toGrid':'again').focus()
  else if(edge(0)&&['again','toGrid'].includes(document.activeElement?.id))document.activeElement.click()
  buttons=pad?pad.buttons.map(b=>b.pressed):[]
  return
 }
 if(edge(9))pause(!paused)
 else if(paused)menuInput(edge)
 else{
 if(edge(3))changeCam()
 if(edge(2))recover()
 if(edge(8))sound('toggle')
 }
 buttons=pad?pad.buttons.map(b=>b.pressed):[]
 if(shop.open)return
 if(paused){
 let left=Math.round(input.lt*100)+'%',right=Math.round(input.rt*100)+'%'
 $('ltval').textContent=left;$('rtval').textContent=right;$('stval').textContent=Math.round(input.stick*100)+'%'
 $('leftbar').style.width=left;$('rightbar').style.width=right
 $('steerbar').style.width=abs(input.stick)*50+'%';$('steerbar').style.left=min(50,50+input.stick*50)+'%'
 return
 }
 if(!started&&(input.hand!==car.brake)){car.brake=input.hand;changed=true}
 let back=down(4)||keys.has('KeyV')
 let spin=pad?.axes[2]||0,angle=abs(spin)>.17?(spin-Math.sign(spin)*.17)/.83*PI*.72:0
 if(back!==look||orbit!==angle)changed=true
 look=back;orbit=angle
 if(!started){
  if(race.trial&&(input.rt||input.lt)){started=true;sound()}
  else if(!race.trial&&input.rt>.08)startRace()
 }
}
function rumble(now){
 if(!cfg.rumble||!gamepad?.vibrationActuator?.playEffect||now-lastRumble<82)return
 let weak=min(.75,abs(car.bump)*24+car.skid*.32)
 if(weak<.07&&car.impact<.15)return
 lastRumble=now
 try{gamepad.vibrationActuator.playEffect('dual-rumble',{duration:88,weakMagnitude:weak,strongMagnitude:car.impact*.85}).catch(()=>{})}catch{}
}
function simulate(h){
 simulateRace(h,input)
 for(const event of race.events){
  if(event.kind==='light')startTone(event.value===6)
  if(event.kind==='lap'){
    if(race.test){toast('Testfahrt · Runde '+event.lap+' · '+clock(event.time),2500);continue}
    let pb=race.trial?(!best||event.time<best):event.best
    if(race.trial&&pb){best=records[vehicle.id]=event.time;save()}
    if(race.phase!=='finish')toast((pb?'Neue Bestzeit':'Runde '+event.lap)+' · '+clock(event.time),2500)
  }
  if(event.kind==='finish'){
    started=false;changed=true;keys.clear();results()
  }
 }
 race.events.length=0
}
function draw(dt){
 let c=car,sp=min(1,abs(c.u)/68)
 updateCar(dt)
 let delta=atan2(sin(c.yaw-follow),cos(c.yaw-follow))
 follow=c.yaw-clamp(delta*Math.exp(-dt*8),-.26,.26)
 const ahead=at(c.s+clamp(c.u*.4,-6,19),c.d)
 lagPitch=damp(lagPitch,c.grade*.76+ahead.grade*.24,11,dt)
 let chase=cam<2||look||abs(orbit)>.01,near=cam===1
 let yaw=(chase?follow:c.yaw)+(look?PI:orbit)
 root.visible=chase||cam===2
 let dist=chase?(near?5.12:6.52)+sp*.53:cam===2?(vehicle.id==='orsini'?-.97:-.7):vehicle.id==='orsini'?-2.44:-2.28
 let elev=chase?(near?1.87:2.27):cam===2?(vehicle.id==='orsini'?1.26:1.16):.71
 let x=c.x-sin(yaw)*dist,z=c.z+cos(yaw)*dist
 let ground=locate(x,z,c.s)
 if(chase&&abs(ground.d)>10.05){
 let diff=ground.d-Math.sign(ground.d)*10.05
 x-=cos(ground.a)*diff;z-=sin(ground.a)*diff
 yaw=atan2(c.x-x,z-c.z)
 }
 camera.position.set(x,ground.y+elev+c.bump*.34,z)
 let pitch=lagPitch*cos(yaw-c.a)*(chase?.88:.94)
 camera.rotation.set(pitch-(chase?(near?.193:.151):cam===2?.093:.047),-yaw,-c.roll*.26,'YXZ')
 camera.fov=(chase?51:66)+sp*8+max(0,1-camera.aspect)*35;camera.updateProjectionMatrix()
 light(c,race,lighting,pixelBudget)
 const rear=mirror&&!look&&!race.signal&&race.wrong<.9&&race.phase!=='finish'
 $('hud').classList.toggle('rearView',rear)
 renderViews(race.time,pixelBudget,rear,chase&&!look&&abs(orbit)<1.55,changed)
}
function frame(now){
 requestAnimationFrame(frame)
 let dt=prevTS?clamp((now-prevTS)/1000,0,.1):0;prevTS=now
 poll(dt)
 if(shop.open){shop.paint(changed);changed=false;audioFrame(true,cam);return}
 if(race.phase==='finish'&&!race.complete){
   if(postRace(dt))standings()
 }
 if(!paused&&started){
 if(dt>.042)slowFrames++
 if(++frameCount===24){
 if(slowFrames>13&&pixelBudget>424000){
 let previous=min(innerWidth*innerHeight*min(1.6,devicePixelRatio)**2,pixelBudget)
 pixelBudget=max(420000,previous*.63);resize()
 }
 slowFrames=0;frameCount=0
 }
 accum+=dt
 while(started&&accum>=1/120){simulate(1/120);accum-=1/120}
 rumble(now)
 }
 if(changed||started&&!paused){
 if(changed||race.phase!=='count'||race.signal!==lastSignal)draw(paused?0:dt)
 lastSignal=race.signal;hud(camera,best);changed=false
 }
 audioFrame(paused||race.phase==='finish',look?4:cam)
}
loadBlender().then(()=>{
 ready=true;follow=car.yaw;lagPitch=car.grade
 frame(performance.now())
 $('loading').hidden=true
 window.ready=true
}).catch(e=>{
 console.error(e);$('loading').textContent='Fehler beim Laden der 3D-Modelle. Bitte im aktuellen Chrome oder Edge öffnen. '+e.message
})
