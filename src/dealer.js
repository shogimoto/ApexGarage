import {credits} from './tuning'
import {vehicles,wrap} from './physics'
import {displayCar,thumbnails} from './showroom'
import {$} from './hud'
const choices=[...document.querySelectorAll('#dealer .choice')]
let fromHome,selected,wallet,available,model=0,angle=2.31,anchor=null,changed=true
export const shop={
 get open(){return !$('dealer').hidden},
 get id(){return vehicles[model].id},
 get confirming(){return $('purchase').open},
 confirm(){
  const v=vehicles[model]
  if(available(v)||wallet.balance<v.price)return
  $('dealTitle').textContent=v.name+' '+v.model+' kaufen?'
  $('dealText').textContent='Du zahlst '+credits(v.price)+'. Nach dem Kauf hast du noch '+credits(wallet.balance-v.price)+'.'
  $('confirmDeal').textContent='Kaufen · '+credits(v.price)
  $('purchase').showModal()
  $('confirmDeal').focus()
 },
 cancel(){ $('purchase').close() },
 toggle(){ (document.activeElement===$('confirmDeal')?$('cancelDeal'):$('confirmDeal')).focus() },
 show(current,preview,home,state,unlocked){
  wallet=state;available=unlocked
  fromHome=home
  selected=current
  $('dealer').hidden=false
  this.choose(vehicles.findIndex(v=>v.id===preview))
  this.focusAction()
 },
 focusAction(){ ($('selectCar').disabled?$('tryCar'):$('selectCar')).focus({preventScroll:true}) },
 choose(index){
  model=wrap(index,vehicles.length);angle=2.31;changed=true
  const v=vehicles[model]
  if(!$('dealerClass').textContent.startsWith('Testfahrt'))$('dealerClass').textContent=v.fwd?'Elektro-Kleinwagen':v.id==='venom'?'Muscle Car':v.id==='veloce'?'Supersportwagen':v.id==='briston'?'Roadster':'Sportcoupé'
  $('vmaxTest').hidden=!v.activeAero
  $('transmission').textContent=v.engine.electric?'1 Gang':(v.gears.length-1)+' Gänge'
  const locked=!available(v),missing=v.price-wallet.balance
  $('offer').hidden=!locked
  $('offer').innerHTML=locked?'<b>'+credits(v.price)+'</b> Guthaben '+credits(wallet.balance):''
  $('selectCar').disabled=locked&&missing>0
  for(const [tag,value] of Object.entries({marque:v.name,variant:v.model,litres:v.litres,layout:v.fwd?'Frontantrieb':v.awd?'Allrad':'Heckantrieb',power:v.ps,
   torque:v.nm.toLocaleString('de-DE'),mass:v.mass.toLocaleString('de-DE'),description:v.description,
   carNumber:'0'+(model+1)+' / 0'+vehicles.length,selectLabel:locked?(missing>0?credits(missing)+' fehlen':'Kaufen'):v.id===selected?(fromHome?'Zur Garage':'Zur Startaufstellung'):'Auswählen'}))$(tag).textContent=value
  for(const btn of choices){
   btn.setAttribute('aria-pressed',String(btn.dataset.car===v.id))
   btn.classList.toggle('inUse',btn.dataset.car===selected)
   const option=vehicles.find(o=>o.id===btn.dataset.car)
   btn.title=option.id===selected?'Aktives Fahrzeug':available(option)?'In deiner Garage':credits(option.price)
  }
 },
 step(dir){this.choose(model+dir)},
 rotate(dx){angle+=dx;changed=true},
 paint(force){
  if(changed||force){thumbnails();displayCar(this.id,angle);changed=false}
 },
 controls(pad){
  for(const [id,value] of Object.entries({dealerKey:pad?'RB':'H',backKey:pad?'B':'Esc',driveKey:pad?'X':'T',vmaxKey:pad?'Y':'V',
    pickKey:pad?'A':'↵',returnKey:pad?'B':'H',spinHelp:pad?'RS · Drehen':'Ziehen zum Drehen'}))$(id).textContent=value
  $('shopPause').lastChild.textContent=pad?'RB':'H'
 },
 close(){anchor=null;$('dealer').hidden=true;document.activeElement?.blur()}
}
for(const btn of choices)btn.onclick=()=>shop.choose(vehicles.findIndex(v=>v.id===btn.dataset.car))
$('prevCar').onclick=()=>shop.step(-1)
$('nextCar').onclick=()=>shop.step(1)
const spin=$('spin')
spin.onpointerdown=e=>{anchor=e.clientX;spin.setPointerCapture(e.pointerId)}
spin.onpointermove=e=>{if(anchor!==null){shop.rotate((e.clientX-anchor)*5.5/spin.clientWidth);anchor=e.clientX}}
spin.onlostpointercapture=()=>anchor=null
