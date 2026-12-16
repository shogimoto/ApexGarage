import {graphics,setAA,samples} from './graphics'
import {readGraphics,frameRate} from './display'
import {home,finishes,colourOf} from './home'
import {school} from './school'
import {driverCamera} from './roadster'
import {calendar,careerHud,careerResult} from './careerMenu'
import {readCareer,countStars,finish} from './career'
import {exams,classes,completed,readLicenses,createRun,assess,record} from './licenses'
import {placeMarkers,clearMarkers} from './trainingTrack'
import {loadTrackside} from './models'
import {loadGarage} from './garage3d'
import {readWorkshop,installed,changeSetup,purchase,ownsCar,credits,prize,award} from './tuning'
import {loadStudio,paintModel,refreshModel} from './showroom'
import {createNavigator} from './navigation'
import {shop} from './dealer'
import {vehicle,vehicles,useVehicle,installBuild,course,courses} from './physics'
import {motorChanged} from './sound'
let career=readCareer(),entry=null,backEvent=null
let licenses=readLicenses(),run=null,homeCourse=null
let owned='velora',lastViewed=null,shopOrigin='',waitForRelease=false
// A shared test-drive link only previews a car and circuit. Ownership,
// the saved circuit and lap records remain under the user's control.
const query=new URLSearchParams(location.search)
const previewCar=vehicles.find(v=>v.id===query.get('probe'))
let previewRoute=previewCar&&courses.find(c=>c.id===query.get('strecke'))
const blankCars=()=>Object.fromEntries(vehicles.map(v=>[v.id,0]))
const unlocked=v=>ownsCar(workshop,v.id)
const times=Object.fromEntries(courses.map(c=>[c.id,blankCars()]))
const tunedTimes=Object.fromEntries(courses.map(c=>[c.id,blankCars()]))
let records=times.costa,initial='costa',workshop=readWorkshop(),tuneTest=false
let stripOrigin=null
function recordsFor(v){
 if(course.straight)return blankCars()
 return v.parts.length?tunedTimes[course.id]:times[course.id]
}
function selectRecords(){
 records=recordsFor(vehicle)
 best=records[vehicle.id]
}
const paints=blankCars(),stats={races:0,wins:0,podium:0}
const navigate=createNavigator()
import {renderViews,sizeMirror} from './mirrors'
import {camera,renderer,light,scene} from './scene'
import {root,updateCar,loadBlender,switchCar,setBodyColour,selectWorld,ensureWorld} from './coupe'
import {at,length,car,tick,reset,cfg,clamp,sin,cos,min,max,abs,atan2,PI,damp,wrap,locate} from './physics'
import {$,toast,hints,hud,clock,results,standings,rebuildMap} from './hud'
import {race,prepare,launch,simulateRace,recoverCar,postRace} from './race'
import {sound,audioFrame,startTone} from './sound'
let paused=false,cam=0,look=false,orbit=0,follow=0,lagPitch=0,changed=true,started=false,best=0,prevTS=0,accum=0,ready=false
let keys=new Set(),gamepad=null,buttons=[],padStatus='',lastRumble=0,disabled=false
const input={lt:0,rt:0,stick:0,analog:false,hand:0}
let laps=3,level=1,lighting=0,mirror=true,previousBest=0
function save(){try{localStorage.setItem('apex-costa-sol-v1',JSON.stringify({best:previousBest,hillsBest:times.costa.velora,records:times.costa,times,tunedTimes,licenses,career,workshop,course:homeCourse||(previewRoute?initial:stripOrigin||course.id),paints,stats,vehicle:owned,cfg,steeringVersion:2,laps,level,lighting,mirror,graphics}));return true}catch{return false}}
try{
 let rec=JSON.parse(localStorage.getItem('apex-costa-sol-v1'))
 Object.assign(graphics,readGraphics(rec?.graphics,samples))
 workshop=readWorkshop(rec?.workshop)
 licenses=readLicenses(rec?.licenses)
 career=readCareer(rec?.career,workshop,licenses)
 if([1,3,5].includes(rec?.laps))laps=rec.laps
 if([0,1,2].includes(rec?.level))level=rec.level
 if([0,1,2,3].includes(rec?.lighting))lighting=rec.lighting
 if(typeof rec?.mirror==='boolean')mirror=rec.mirror
 if(rec?.best>0&&Number.isFinite(rec.best))previousBest=rec.best
 if(rec?.hillsBest>0&&Number.isFinite(rec.hillsBest))records.velora=rec.hillsBest
 for(const v of vehicles)if(Number.isFinite(rec?.records?.[v.id])&&rec.records[v.id]>0)records[v.id]=rec.records[v.id]
 for(const c of courses){
  for(const v of vehicles){
   const upgraded=rec?.tunedTimes?.[c.id]?.[v.id]
   if(Number.isFinite(upgraded)&&upgraded>0)tunedTimes[c.id][v.id]=upgraded
   const t=rec?.times?.[c.id]?.[v.id]
   if(Number.isFinite(t)&&t>0)times[c.id][v.id]=t
  }
  if(rec?.course===c.id)initial=c.id
 }
 for(const v of vehicles){
  const n=rec?.paints?.[v.id]
  if(Number.isInteger(n)&&finishes[n])paints[v.id]=n
 }
 for(const k in stats)if(Number.isSafeInteger(rec?.stats?.[k])&&rec.stats[k]>=0)stats[k]=rec.stats[k]
 if(vehicles.some(v=>v.id===rec?.vehicle&&unlocked(v)))owned=rec.vehicle
 for(let k in cfg)if(typeof rec?.cfg?.[k]===typeof cfg[k])cfg[k]=rec.cfg[k]
 if(rec?.steeringVersion!==2&&cfg.sensitivity===1)cfg.sensitivity=1.3
 if(![0,1,2].includes(cfg.tractionMode))cfg.tractionMode=0
 cfg.sensitivity=clamp(cfg.sensitivity,.6,2.5)
}catch{}
for(const v of vehicles)installBuild(v.id,installed(workshop[v.id]))
useVehicle(owned)
selectRecords()
prepare(false,laps,level)
$('aiChoice').value=String(level);$('lapChoice').value=String(laps)
$('mirror').checked=mirror
$('mirror').onchange=()=>{mirror=$('mirror').checked;changed=true;save()}
const antiAlias=$('antiAlias'),showFps=$('showFps'),measure=frameRate()
const aaLabel={
 off:'Zeigt die Bildkanten ungeglättet. Spart Grafikleistung.',
 fxaa:'Glättet das fertige Bild. Feine Details wirken etwas weicher.',
 msaa:'Glättet die Kanten der 3D-Modelle. Benötigt mehr Grafikleistung.'
}
const multi=antiAlias.querySelector('[value="msaa"]')
if(samples<2)multi.remove()
else multi.textContent='MSAA '+samples+'×'
function resetFPS(){
 measure(null)
 $('fps').hidden=!graphics.fps
 $('fpsValue').textContent='–'
}
function applyAA(){
 setAA(antiAlias.value)
 $('aaHint').textContent=aaLabel[graphics.aa]
 resetFPS()
 changed=true
}
antiAlias.value=graphics.aa
showFps.checked=graphics.fps
applyAA()
antiAlias.onchange=()=>{applyAA();save()}
showFps.onchange=()=>{graphics.fps=showFps.checked;resetFPS();save()}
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
 if(el.tagName==='SELECT'){
  el.value=String(cfg[name])
  el.onchange=()=>{cfg[name]=Number(el.value);changed=true;save()}
 }else if(el.type==='range'){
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
function applyColour(id){
 const v=vehicles.find(v=>v.id===id),index=paints[id]
 const colour=colourOf(id,index)
 v.color=colour
 setBodyColour(id,colour)
 paintModel(id,colour)
}
function commit(id,paint){
 owned=id
 if(paint!==undefined){paints[id]=paint;applyColour(id)}
 useVehicle(id);selectRecords();save()
}
function showCalendar(event){
 const preferred=entry?.car
 if(entry){
  entry=null;paused=started=false
  careerHud(null)
  useVehicle(owned);switchCar(owned);motorChanged()
  applyCourse(homeCourse);homeCourse=null
 }
 home.close()
 $('hud').hidden=$('overlay').hidden=$('results').hidden=$('driveBar').hidden=true
 $('hud').inert=$('home').inert=false
 keys.clear();changed=true;waitForRelease=true;prevTS=accum=0
 audioFrame(true,cam)
 calendar.show(event,preferred)
}
function restoreStrip(){
 if(!stripOrigin)return
 const route=stripOrigin
 stripOrigin=null
 applyCourse(route)
}
function toGarage(){
 restoreStrip()
 if(entry){showCalendar(entry.event);return}
 if(backEvent){
  const target=backEvent;backEvent=null
  paused=started=race.test=false
  useVehicle(owned);switchCar(owned);motorChanged()
  prepare(false,laps,level)
  showCalendar(target);return
 }
 if(paused&&!race.trial)applyOptions()
 if(previewRoute){
   previewRoute=null
   $('dealerClass').textContent='Sportcoupé'
   if(course.id!==initial)applyCourse(initial)
 }
 $('hud').inert=$('home').inert=false
 paused=false;started=false;look=false;orbit=0;cam=0;keys.clear()
 $('hud').hidden=true;$('overlay').hidden=true;$('results').hidden=true
 $('driveBar').hidden=true
 document.activeElement?.blur()
 useVehicle(owned);selectRecords()
 race.test=false;prepare(false,laps,level)
 audioFrame(true,cam)
 waitForRelease=true;changed=true;accum=0;prevTS=0
 home.show(tuneTest)
 tuneTest=false
}
function applyCourse(id){
 selectWorld(id)
 const labels=id==='tokyo'?['Dynamisch','Blaue Stunde','Violette Nacht','Mitternacht']:['Dynamisch','Mittag','Abendsonne','Dämmerung']
 if(id==='wald')labels[3]='Frühmorgen'
 if(id==='canyon')labels[3]='Sonnenuntergang'
 labels.forEach((s,i)=>lightChoice.options[i].textContent=s)
 selectRecords()
 prepare(false,laps,level);rebuildMap();changed=true
}
// A license attempt borrows a stock vehicle and a course, and has no lap
// checkpoints. Re-entering the overview always restores the player's garage.
function overview(task){
 if(run){
  clearMarkers()
  run=null
  $('examResult').hidden=$('examGuide').hidden=$('hud').hidden=$('overlay').hidden=true
  $('hud').classList.remove('training')
  $('hud').inert=false
  paused=started=false
  useVehicle(owned);switchCar(owned);motorChanged()
  applyCourse(homeCourse);homeCourse=null
 }
 home.close()
 keys.clear();changed=true;waitForRelease=true;prevTS=accum=0
 audioFrame(true,cam)
 school.show(task)
}
function resetExam(task=run.task){
 run=createRun(task)
 $('examResult').hidden=true
 restart(true,false)
 reset(task.start)
 Object.assign(race.me,{s:car.s,dist:0,next:Infinity})
 follow=car.yaw;lagPitch=car.grade
 $('toast').className=''
 $('examGuide').hidden=false
 $('hud').classList.add('training')
}
school.init({
 book:licenses,workshop,sound,overview,retry:()=>resetExam(),
 leave:()=>{home.focusSchool();toGarage()},
 drive(task,loan){
  homeCourse=course.id
  applyCourse(task.route.id)
  useVehicle(task.car,loan);switchCar(task.car);motorChanged()
  $('hud').hidden=false;cam=0;orbit=0;look=false
  placeMarkers(task,scene);resetExam(task)
 }
})
calendar.init({
 book:career,licenses,workshop,save,sound,
 get owned(){return owned},
 leave:()=>{home.focusCareer();toGarage()},
 school(tier,event){
  backEvent=event
  overview(exams.find(e=>e.tier===tier&&!licenses[e.code]))
 },
 dealer(event,id){
  backEvent=event
  openDealer(id)
 },
 drive(attempt,v){
  homeCourse=course.id
  entry=attempt
  applyCourse(entry.leg.route.id)
  careerHud(entry)
  drive(v.id,false,false,v)
 }
})
home.init({
 career:()=>showCalendar(),
 get stars(){return countStars(career)+' / 60'},
 school:()=>overview(),
 get licenses(){return classes.filter((c,i)=>completed(licenses,i)===4).map(c=>c.id).join(' · ')||'–'},
 get owned(){return owned},get records(){return Object.fromEntries(vehicles.map(v=>[v.id,recordsFor(v)[v.id]]))},paints,stats,commit,workshop,unlocked,
 change(action,key){
  if(!changeSetup(workshop,owned,action,key))return false
  installBuild(owned,installed(workshop[owned]))
  refreshModel(vehicle);selectRecords();save()
  return true
 },
 test(preview){
  tuneTest=true;sound();drive(owned,true,true,preview)
 },
 select(id){applyCourse(id);save()},
 race(trial){sound();drive(owned,trial,false)},
 dealer(){openDealer()},
 settings(){pause(true,'EINSTELLUNGEN')}
})
$('toHome').onclick=()=>run?overview(run.task):toGarage()
$('finishHome').onclick=$('gridHome').onclick=toGarage
function connection(){
 $('padname').textContent=gamepad?'Xbox aktiv':'Xbox verbinden'
 $('connect').classList.toggle('connected',!!gamepad)
 $('connection').textContent=gamepad?'Controller aktiv · '+gamepad.id.slice(0,64)+' · LT im Stand halten zum Rückwärtsfahren.':disabled?'Gamepad-Zugriff blockiert. Datei in Chrome oder Edge öffnen und den Zugriff erlauben.':'Xbox-Controller per USB oder Bluetooth verbinden und eine Taste drücken. LT oder S im Stand halten zum Rückwärtsfahren.'
 hints(!!gamepad);shop.controls(!!gamepad);home.controls(!!gamepad);school.controls(!!gamepad);calendar.controls(!!gamepad)
}
connection()
function pause(on,title='PAUSE'){
 if(calendar.open||school.open||school.result||shop.open||race.phase==='finish')return
 if(on){
  $('tractionMode').parentElement.hidden=!vehicle.engine.blower
  $('small').textContent=course.name+'  /  '+vehicle.name+' '+vehicle.model+' · '+vehicle.litres
  $('shopPause').firstChild.textContent=race.test?'Testfahrt beenden ':race.phase==='grid'?'Fahrzeughändler ':'Fahrt beenden und zum Händler '
  $('otherMode').hidden=!!race.test||home.open
  for(const id of ['toHome','shopPause','restart'])$(id).hidden=home.open
  lightChoice.parentElement.hidden=!!entry
  $('toHome').textContent=entry||backEvent?'Zur Karriere':run?'Zur Fahrschule':'Zur Garage'
  if(run||entry)$('shopPause').hidden=$('otherMode').hidden=true
  $('otherMode').textContent=race.trial?'Rennen':'Zeitfahren'
  $('setupFields').hidden=race.trial||home.open||!!entry
  $('lapChoice').value=String(laps);$('aiChoice').value=String(level)
  $('restart').textContent='Neustart'
  $('continue').textContent=race.phase==='grid'?'Zurück':'Weiterfahren'
 }else if(!entry&&!home.open&&paused&&!race.trial&&race.phase==='grid'){
  applyOptions()
  if(race.laps!==laps||race.level!==level)prepare(false,laps,level)
 }
 changed=true
 $('hud').inert=on; $('home').inert=on
 paused=on;$('overlay').hidden=!on;$('dialogtitle').textContent=title
 resetFPS()
 keys.clear();prevTS=0;accum=0;audioFrame(paused||home.open,listener())
 if(on){
  const el=$(title==='RENNOPTIONEN'?'lapChoice':'continue')
  $('panel').scrollTop=0;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})
 }
 else {document.activeElement?.blur();waitForRelease=true}
}
function applyOptions(){
 if(entry)return
 laps=Number($('lapChoice').value);level=Number($('aiChoice').value)
 save()
}
// Preview is independent of the saved vehicle. Only an explicit selection
// commits it. A test has its own lap timing and never updates either record.
function openDealer(preview){
 if(entry||calendar.open||run||school.open)return
 if(tuneTest){toGarage();return}
 if(!ready||shop.open||race.phase==='finish')return
 if(paused&&!race.trial)applyOptions()
 const fromTest=race.test
 restoreStrip()
 if(!fromTest)shopOrigin=home.open||backEvent?'home':paused?'pause':'grid'
 if(home.open)home.close()
 if(fromTest)preview=vehicle.id
 if(!paused&&race.phase!=='grid'&&!fromTest)return
 $('hud').hidden=true;$('overlay').hidden=true
 keys.clear();changed=true;accum=0;prevTS=0
 audioFrame(true,cam)
 const featured=vehicles.find(v=>!unlocked(v)&&workshop.balance>=v.price)||vehicles.find(v=>!unlocked(v))||vehicles.find(v=>v.id!==owned)
 shop.show(owned,preview||lastViewed||featured.id,shopOrigin==='home',workshop,unlocked)
}
function drive(id,trial,test=trial,preview=null){
 home.close();$('hud').hidden=false
 useVehicle(id,preview);switchCar(id);motorChanged()
 selectRecords();cam=0;orbit=0;look=false
 waitForRelease=true
 restart(trial,test)
}
function exitShop(action){
 if(!shop.open)return
 const chosen=vehicles.find(v=>v.id===shop.id)
 if(action==='pick'&&!unlocked(chosen)){
   if(!shop.confirming){shop.confirm();return}
   if(!purchase(workshop,chosen))return
   shop.cancel()
 }
 const id=lastViewed=shop.id
 shop.close();$('hud').hidden=false
 changed=true;prevTS=0;accum=0;keys.clear()
 if(action==='vmax'&&chosen.activeAero){
   stripOrigin=course.id
   applyCourse('vmax')
   drive(id,true)
 }else if(action==='test'){
   drive(id,true)
 }else if(shopOrigin==='home'){
   if(action==='pick')commit(id)
   toGarage()
 }else if(action==='pick'){
   owned=id;save();drive(id,false)
   toast(vehicle.name+' '+vehicle.model+' · Ausgewählt',1600)
 }else if(shopOrigin==='pause'&&!race.test){
   pause(true)
 }else if(race.test)drive(owned,false)
 else waitForRelease=true
}
$('showDealer').onclick=$('shopPause').onclick=$('driveBar').onclick=()=>openDealer()
$('leaveShop').onclick=()=>exitShop()
$('cancelDeal').onclick=()=>shop.cancel()
$('confirmDeal').onclick=()=>exitShop('pick')
$('vmaxTest').onclick=()=>exitShop('vmax')
$('tryCar').onclick=()=>exitShop('test')
$('selectCar').onclick=()=>exitShop('pick')
function restart(trial=race.trial,test=race.test&&trial){
 $('hud').inert=false
 if(paused&&!race.trial)applyOptions()
 $('results').hidden=true
 prepare(trial,entry?.leg.laps??laps,entry?.leg.level??level)
 race.test=!!test
 $('driveBar').hidden=!race.test
 $('driveBar').firstChild.textContent=tuneTest?'Zur Werkstatt ':'Zum Händler '
 started=false;paused=false;accum=0;prevTS=0;follow=car.yaw;lagPitch=car.grade;changed=true
 $('toast').className=''
 pause(false)
 if(course.straight)toast('Costa Sol · Vmax-Test',1800)
 else if(test)toast('Testfahrt · '+vehicle.name+' '+vehicle.model,1900)
 else if(trial&&!run)toast('Zeitfahren · Freie Runden',1600)
}
function recover(){
 if(course.straight){restart(true,true);return}
 if(run){resetExam();return}
 if(!['run','trial'].includes(race.phase))return
 recoverCar();follow=car.yaw;lagPitch=car.grade;changed=true;toast('Zurück auf der Strecke',1050)
}
function startRace(){
 if(!ready||calendar.open||home.open||shop.open||paused||race.phase!=='grid')return
 document.activeElement?.blur()
 sound();launch();started=true;prevTS=0;accum=0;changed=true
}
function changeCam(){
 cam=(cam+1)%(vehicle.id==='briston'?5:4)
 changed=true;toast(['Verfolger','Verfolger · Nah','Motorhaube','Frontkamera','Cockpit'][cam],850)
}
const listener=()=>look?4:cam===4?5:cam
$('pause').onclick=()=>pause(true)
$('connect').onclick=()=>pause(true,'STEUERUNG')
$('audio').onclick=()=>{sound('toggle');$('audio').blur()}
$('close').onclick=$('continue').onclick=()=>pause(false)
$('restart').onclick=()=>run?resetExam():restart()
$('start').onclick=startRace
$('setup').onclick=()=>pause(true,'RENNOPTIONEN')
$('otherMode').onclick=()=>restart(!race.trial)
$('toGrid').onclick=()=>restart(false)
$('again').onclick=()=>{
 if(!entry){restart(false);startRace();return}
 const next=entry.index+1<entry.event.legs.length
 showCalendar(next?entry.event:undefined)
 if(next)calendar.start()
}
function pendingOptions(){
 const pending=Number($('lapChoice').value)!==race.laps||Number($('aiChoice').value)!==race.level
 $('restart').textContent=pending?'Übernehmen':'Neustart'
}
$('lapChoice').onchange=$('aiChoice').onchange=pendingOptions
addEventListener('pointerdown',e=>{if(e.target.closest('#audio')===null)sound()})
addEventListener('keydown',e=>{
 if(!ready)return
 if(calendar.open){calendar.keyboard(e);return}
 if(school.open||school.result){school.keyboard(e);return}
 if(shop.open){
   if(e.code==='Tab')return
   if(shop.confirming){
    if(e.repeat){e.preventDefault();return}
    if(e.code.startsWith('Arrow')){e.preventDefault();shop.toggle()}
    if(e.code==='NumpadEnter'){e.preventDefault();document.activeElement.click()}
    return
   }
   if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return
   e.preventDefault()
   if(e.repeat)return
   if(['Escape','KeyH'].includes(e.code))exitShop()
   else if(e.code==='KeyT')exitShop('test')
   else if(e.code==='KeyV'&&shop.id==='veloce')exitShop('vmax')
   else if(e.code==='Enter'||e.code==='NumpadEnter'){
    if(['tryCar','vmaxTest','leaveShop','prevCar','nextCar'].includes(document.activeElement?.id))document.activeElement.click()
    else exitShop('pick')
   }
   else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    shop.step(e.code==='ArrowLeft'?-1:1);shop.focusAction()
   }else if(e.code==='KeyA'||e.code==='KeyD')keys.add(e.code)
   return
 }
 if(home.open&&!paused){
   if(e.code==='KeyH'&&home.section==='menu'&&!e.repeat)openDealer()
   else home.keyboard(e)
   return
 }
 if(e.repeat)return
 if(e.code==='KeyH'&&!home.open&&(race.phase==='grid'||race.test||paused)){e.preventDefault();openDealer();return}
 if(race.phase==='finish'){
   if(e.code==='Escape')toGarage()
   return
 }
 if(!paused&&e.code==='Enter'&&race.phase==='grid'&&document.activeElement?.tagName!=='BUTTON'){
   e.preventDefault();startRace();return
 }
 if(e.code==='Escape'&&!paused&&race.phase==='grid'){e.preventDefault();toGarage();return}
 if(e.code==='Escape'||e.code==='KeyP'){
  e.preventDefault()
  pause(!paused,entry?'KARRIERE':home.open?'EINSTELLUNGEN':race.phase==='grid'?'RENNOPTIONEN':'PAUSE')
  return
 }
 if(e.code==='KeyM'){sound('toggle');return}
 if(paused)return
 if(run&&e.code==='KeyQ'){overview(run.task);return}
 if(e.code==='KeyL'){if(!entry)nextLight();return}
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
 const controls=['continue','toHome','lapChoice','aiChoice','otherMode','restart','shopPause',
  'lighting','mirror','antiAlias','showFps','dead','sensitivity','volume','tractionMode','assist','rumble'].map($).filter(el=>!el.closest('[hidden]'))
 const active=controls.indexOf(document.activeElement)
 if(edge(1)){pause(false);return}
 if(edge(12)||edge(13)){
  const next=controls[active<0?0:wrap(active+(edge(13)?1:-1),controls.length)]
  next.focus();next.scrollIntoView({block:'center'});return
 }
 const el=controls[active]
 if(!el){if(edge(0))controls[0].focus();return}
 if(edge(14)||edge(15)){
  const dir=edge(15)?1:-1
  if(el.tagName==='BUTTON'){
   const buttons=controls.filter(el=>el.tagName==='BUTTON')
   buttons[wrap(buttons.indexOf(el)+dir,buttons.length)].focus()
  }else if(el.tagName==='SELECT'){
   el.selectedIndex=wrap(el.selectedIndex+dir,el.options.length);el.onchange()
  }else if(el.type==='range'){
   el.value=Number(el.value)+dir*Number(el.step);el.oninput()
  }else el.click()
 }else if(edge(0)){
  if(el.tagName==='SELECT')$(el.closest('#setupFields')?'restart':'continue').focus()
  else if(el.type==='range')controls[wrap(active+1,controls.length)].focus()
  else el.click()
 }
}
function poll(dt){
 let pad=null
 try{
  const pads=Array.from(navigator.getGamepads()).filter(p=>p&&p.connected&&p.buttons.length>=10)
  pad=pads.find(p=>p.index===gamepad?.index)||pads.find(p=>p.mapping==='standard')||pads[0]||null
 }catch{if(!disabled){disabled=true;connection()}}
 if((pad?.index??-1)!==(gamepad?.index??-1)){
  const lost=gamepad&&!pad
  gamepad=pad;connection()
  // The press which exposes a newly connected pad to the browser must not launch a race.
  buttons=pad?pad.buttons.map(b=>b.pressed):[]
  waitForRelease=true
  if(lost&&!home.open&&!shop.open){pause(true,'CONTROLLER GETRENNT');toast('Verbindung getrennt')}
  if(pad&&!home.open&&!shop.open){toast('Controller verbunden');if(paused)$('dialogtitle').textContent='PAUSE'}
 }else gamepad=pad
 const val=i=>pad?.buttons[i]?.value||0,down=i=>!!pad?.buttons[i]?.pressed
 const screen=calendar.open?'career':school.open?'school':school.result?'score':shop.confirming?'purchase':shop.open?'shop':paused?'pause':home.open?home.section:race.phase
 const direction=navigate(pad,dt,screen)
 const previous=buttons
 buttons=pad?pad.buttons.map(b=>b.pressed):[]
 const edge=i=>i>=12&&i<=15?direction===i:down(i)&&!previous[i]
 const key=(a,b)=>keys.has(a)||keys.has(b)
 let x=clamp(pad?.axes[0]||0,-1,1)
 x=Math.sign(x)*max(0,(abs(x)-cfg.dead)/(1-cfg.dead))
 let steering=Number(key('KeyD','ArrowRight'))-Number(key('KeyA','ArrowLeft'))
 input.stick=steering||x;input.analog=!steering&&!!pad
 input.hand=Number(down(0)||keys.has('Space'))
 input.rt=key('KeyW','ArrowUp')?1:val(7)
 input.lt=key('KeyS','ArrowDown')?1:val(6)
 if(calendar.open){calendar.controller(edge);return}
 if(school.open||school.result){school.controller(edge);return}
 if(shop.open){
  if(shop.confirming){
   if(edge(1))shop.cancel()
   else if(direction)shop.toggle()
   else if(edge(0))($('confirmDeal')===document.activeElement?exitShop('pick'):shop.cancel())
   return
  }
  const rs=pad?.axes[2]||0,rotation=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+(abs(rs)>.15?rs:0)
  if(rotation)shop.rotate(rotation*dt*2.35)
  if(edge(1)||edge(9))exitShop()
  else if(edge(2))exitShop('test')
  else if(edge(3)&&shop.id==='veloce')exitShop('vmax')
  else if(edge(0))exitShop('pick')
  else if(edge(14)||edge(4)||edge(12))shop.step(-1)
  else if(edge(15)||edge(5)||edge(13))shop.step(1)
  return
 }
 if(home.open&&!paused){
  if(waitForRelease&&max(val(6),val(7))<.08)waitForRelease=false
  home.controller(edge,pad?.axes||[],waitForRelease?0:val(6),waitForRelease?0:val(7),dt)
  return
 }
 if(race.phase==='finish'){
  const choices=[$('finishHome'),$('toGrid'),$('again')].filter(el=>!el.hidden)
  const active=choices.indexOf(document.activeElement)
  if(edge(1))toGarage()
  else if(direction)choices[wrap(active+([12,14].includes(direction)?-1:1),choices.length)].focus()
  else if(edge(0)&&active!==-1)choices[active].click()
  return
 }
 if(!home.open&&(edge(5)&&(paused||race.phase==='grid'||race.test)||edge(1)&&race.test&&!paused)){
  openDealer();return
 }
 if(run&&!paused&&edge(1)){overview(run.task);return}
 if(edge(9)){pause(!paused);return}
 if(paused){
  menuInput(edge)
  if(!paused)return
  let left=Math.round(input.lt*100)+'%',right=Math.round(input.rt*100)+'%'
  $('ltval').textContent=left;$('rtval').textContent=right;$('stval').textContent=Math.round(input.stick*100)+'%'
  $('leftbar').style.width=left;$('rightbar').style.width=right
  $('steerbar').style.width=abs(input.stick)*50+'%';$('steerbar').style.left=min(50,50+input.stick*50)+'%'
  return
 }
 if(waitForRelease){
  if(val(6)>.08||val(7)>.08||down(0))input.rt=input.lt=input.hand=0
  else waitForRelease=false
 }
 if(input.rt<.023)input.rt=0;if(input.lt<.023)input.lt=0
 if(race.phase==='grid'){
  if(edge(1)){toGarage();return}
  if(edge(2)){pause(true,entry?'KARRIERE':'RENNOPTIONEN');return}
  if(edge(0)){waitForRelease=true;startRace();return}
 }
 if(edge(3))changeCam()
 if(edge(2))recover()
 if(edge(8))sound('toggle')
 if(!started&&(input.hand!==car.brake)){car.brake=input.hand;changed=true}
 let back=down(4)||keys.has('KeyV')
 let spin=pad?.axes[2]||0,angle=abs(spin)>.17?(spin-Math.sign(spin)*.17)/.83*PI*.72:0
 if(back!==look||orbit!==angle)changed=true
 look=back;orbit=angle
 if(!started){
  if(race.trial&&(input.rt||(!run&&input.lt))){started=true;sound()}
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
 if(run){
   const outcome=assess(run,race.me.dist,race.time,car)
   if(outcome){
    started=false;changed=true;keys.clear();$('hud').inert=true
    const score=record(licenses,run.task,outcome.reason?0:outcome.ms)
    if(score.pb){
     score.pay=award(workshop,score.pay)
     save()
    }
    startTone(!!score.rank)
    school.finish(outcome,score)
   }
   return
 }
 for(const event of race.events){
  if(event.kind==='light')startTone(event.value===6)
  if(event.kind==='lap'){
    if(race.test){toast('Testfahrt · Runde '+event.lap+' · '+clock(event.time),2500);continue}
    let pb=race.trial?(!best||event.time<best):event.best
    let bonus=''
    if(race.trial){
      if(pb)best=records[vehicle.id]=event.time
      bonus='  +'+credits(award(workshop,prize(race,length)))
      save()
    }
    if(race.phase!=='finish')toast((pb?'Neue Bestzeit':'Runde '+event.lap)+' · '+clock(event.time)+bonus,2500)
  }
  if(event.kind==='finish'){
    // Settle all seven rivals before persisting a championship classification.
    // The limit also bounds work if a driver gets stuck on the circuit.
    if(entry?.event.cup)for(let i=0;i<200*race.laps&&!race.complete;i++)postRace(.1)
    const report=entry&&finish(career,workshop,entry,{order:race.order.map(d=>d.id),ms:Math.round(race.me.finished*1000)})
    const pay=award(workshop,prize(race,length))
    $('payout').textContent='+'+credits(pay+(report?.bonus||0)+(report?.extra||0))
    stats.races++
    if(race.me.rank<=3)stats.podium++
    if(race.me.rank===1)stats.wins++
    const saved=save()
    started=false;changed=true;keys.clear();$('hud').inert=true;results()
    if(report)careerResult(entry,report,saved)
  }
 }
 race.events.length=0
}
function draw(dt){
 let c=car,sp=min(1,abs(c.u)/68)
 updateCar(dt)
 // In a slide, follow the velocity vector so the exit stays visible
 // over the outside shoulder. Bonnet and bumper remain chassis-fixed.
 const slip=vehicle.drift?clamp(atan2(c.v,max(c.u,5)),-.62,.62)*clamp((c.u-4)/8,0,1):0
 const heading=c.yaw+.84*slip
 const delta=atan2(sin(heading-follow),cos(heading-follow))
 follow=heading-clamp(delta*Math.exp(-dt*8),-.26,.26)
 const ahead=at(c.s+clamp(c.u*.4,-6,19),c.d)
 lagPitch=damp(lagPitch,c.grade*.76+ahead.grade*.24,11,dt)
 let chase=cam<2||look||abs(orbit)>.01,near=cam===1
 let yaw=(chase?follow:c.yaw)+(look?PI:orbit)
 const open=vehicle.id==='briston',cockpit=open&&cam===4&&!chase
 root.visible=chase||cam===2||cockpit
 if(cockpit)driverCamera(root,camera)
 else{
  let dist=chase?(open?(near?4.28:5.55):near?5.12:6.52)+sp*.53:cam===2?(open?-.19:c.blower?-.33:vehicle.id==='velora'?-.7:-.97):open?-1.77:c.blower?-2.59:vehicle.id==='velora'?-2.28:-2.44
  let elev=chase?(open?(near?1.59:1.99):near?1.87:2.27):cam===2?(open?.965:c.blower?1.73:vehicle.id==='velora'?1.16:1.26):open?.54:.71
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
  camera.fov=(chase?51:66)+sp*8+max(0,1-camera.aspect)*35
 }
 camera.updateProjectionMatrix()
 light(c,race,entry?.leg.light??lighting,pixelBudget)
 const rear=mirror&&!look&&!race.signal&&race.wrong<.9&&race.phase!=='finish'
 $('hud').classList.toggle('rearView',rear)
 renderViews(race.time,pixelBudget,rear,cockpit||chase&&!look&&abs(orbit)<1.55,changed)
}
function frame(now){
 requestAnimationFrame(frame)
 let dt=prevTS?clamp((now-prevTS)/1000,0,.1):0;prevTS=now
 poll(dt)
 if(calendar.open){audioFrame(true,cam);return}
 if(school.open){school.paint(changed);changed=false;audioFrame(true,cam);return}
 if(school.result){audioFrame(true,cam);return}
 if(shop.open){shop.paint(changed);changed=false;audioFrame(true,cam);return}
 if(home.open){home.paint(changed);changed=false;audioFrame(true,cam);return}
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
 if(changed||race.phase!=='count'||race.signal!==lastSignal){
  draw(paused?0:dt)
  if(graphics.fps&&started&&!paused&&race.phase!=='count'){
   const fps=measure(now)
   if(fps!==null)$('fpsValue').textContent=fps===0?'<1':String(fps)
  }
 }
 lastSignal=race.signal;hud(camera,best)
 if(run)school.hud(run,started)
 changed=false
 }
 audioFrame(paused||school.result||race.phase==='finish',listener())
}
loadTrackside().then(()=>Promise.all([loadGarage(),loadStudio(),loadBlender(),ensureWorld(initial),
 previewRoute&&ensureWorld(previewRoute.id)])).then(()=>{
 applyCourse(previewRoute?.id||initial)
 for(const v of vehicles)if(paints[v.id])applyColour(v.id)
 home.show()
 ready=true;follow=car.yaw;lagPitch=car.grade
 if(!previewCar&&query.has('karriere'))showCalendar()
 else if(!previewCar&&query.has('lizenz')){
   overview(exams.find(e=>e.code===query.get('lizenz')?.toUpperCase()))
 }
 if(previewCar){
   if(previewRoute)$('dealerClass').textContent='Testfahrt · '+previewRoute.name
   openDealer(previewCar.id)
 }
 frame(performance.now())
 $('loading').hidden=true
 window.ready=true
}).catch(e=>{
 console.error(e);$('loading').textContent='Fehler beim Laden der 3D-Modelle. Bitte im aktuellen Chrome oder Edge öffnen. '+e.message
})
