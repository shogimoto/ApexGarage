import {vehicles,wrap} from './physics'
import {displayCar,thumbnails} from './showroom'
import {$} from './hud'
const choices=[...document.querySelectorAll('#dealer .choice')]
let fromHome,selected,model=0,angle=2.31,anchor=null,changed=true
export const shop={
 get open(){return !$('dealer').hidden},
 get id(){return vehicles[model].id},
 show(current,preview,home){
  fromHome=home
  selected=current
  $('dealer').hidden=false
  this.choose(vehicles.findIndex(v=>v.id===preview))
  $('selectCar').focus({preventScroll:true})
 },
 choose(index){
  model=wrap(index,vehicles.length);angle=2.31;changed=true
  const v=vehicles[model]
  for(const [tag,value] of Object.entries({marque:v.name,variant:v.model,litres:v.litres,power:v.ps,
   torque:v.nm,mass:v.mass.toLocaleString('de-DE'),description:v.description,
   carNumber:'0'+(model+1)+' / 0'+vehicles.length,selectLabel:v.id===selected?(fromHome?'Zur Garage':'Zur Startaufstellung'):'Auswählen'}))$(tag).textContent=value
  for(const btn of choices){
   btn.setAttribute('aria-pressed',String(btn.dataset.car===v.id))
   btn.classList.toggle('inUse',btn.dataset.car===selected)
   btn.title=btn.dataset.car===selected?'Aktives Fahrzeug':'Vorschau'
  }
 },
 step(dir){this.choose(model+dir)},
 rotate(dx){angle+=dx;changed=true},
 paint(force){
  if(changed||force){thumbnails();displayCar(this.id,angle);changed=false}
 },
 controls(pad){
  for(const [id,value] of Object.entries({dealerKey:pad?'RB':'H',backKey:pad?'B':'Esc',driveKey:pad?'X':'T',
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
