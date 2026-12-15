import {vehicles,wrap,clamp} from './physics'
import {$,clock} from './hud'
import {renderGarage,defaultAngle} from './garage3d'

export const finishes=[
 ['Werkslack',null],['Alpinweiß','#ecf2f6'],['Graphit','#323941'],
 ['Sonnengelb','#ffb911'],['Smaragd','#008566'],['Bordeaux','#b91c3e']
]
export function colourOf(id,index){
 return finishes[index][1]||(id==='velora'?'#ff3606':'#008de2')
}
const entries=Array.from($('mainMenu').children)
const garage=$('home'),view=$('garageView')
let api,section='menu',cursor=0,car=0,paint=0,pad=false,dirty=true
let free=false,angle=defaultAngle,height=1.56,zoom=1,drag=null
const current=()=>vehicles[car]
function hints(){
 const detail=section!=='menu',paintShop=section==='paint'
 const labels=[
  [pad?'LS / D-Pad':'↑ ↓','Navigieren'],
  [pad?'A':'Enter','Auswählen','face'],
  [pad?'LB RB':'Q E','Fahrzeug'],
  [pad?'RS':'Ziehen','Kamera'],
  [pad?'LT RT':'Mausrad','Zoom']
 ]
 labels.push([pad?'Y':'F','Freie Ansicht','face panorama'])
 if(free){
  labels.splice(0,3,[pad?'B':'Esc','Zurück','face back'])
  labels.pop()
  if(section!=='stats')labels.splice(1,0,[pad?'LB RB':'Q E',paintShop?'Lack':'Fahrzeug'])
  labels.push([pad?'RS drücken':'R','Kamera zurücksetzen'])
 }
 else if(pad&&!detail)labels.push(['X','Fahrzeugdaten','face inspect'])
 if(detail&&!free){
  labels[0]=[pad?'LS / D-Pad':'← →',paintShop?'Lack':'Fahrzeug']
  labels[1][1]=paintShop?'Speichern':'Übernehmen'
  if(section==='stats')labels.splice(0,2)
  labels[section==='stats'?0:2]=[pad?'B':'Esc','Zurück','face back']
 }
 $('garageHints').innerHTML=labels.map(([key,text,cls])=>
  '<span><kbd class="'+(pad&&cls||'')+'">'+key+'</kbd>'+text+'</span>').join('')
 $('garagePad').textContent=pad?'Xbox verbunden':'Xbox · Taste drücken'
 $('garagePad').classList.toggle('online',pad)
}
function select(i){
 cursor=wrap(i,entries.length)
 entries.forEach((b,k)=>{
  if(k===cursor)b.setAttribute('aria-current','true')
  else b.removeAttribute('aria-current')
 })
}
function stats(rows){
 $('garageStats').replaceChildren()
 for(const [label,value] of rows){
  const row=document.createElement('div'),b=document.createElement('b')
  b.textContent=value;row.append(label,b);$('garageStats').append(row)
 }
}
function refresh(){
 const v=current(),menu=section==='menu',painting=section==='paint',profile=section==='stats'
 $('garageName').innerHTML=v.name+' <em>'+v.model+'</em>'
 $('garageSpecs').innerHTML=v.litres+'<i></i>'+v.ps+' PS<i></i>'+v.mass.toLocaleString('de-DE')+' kg'
 $('garageSection').textContent=menu?'Hauptmenü':({paint:'Werkstatt  /  Lackierung',cars:'Meine Fahrzeuge',stats:'Fahrerprofil'})[section]
 $('mainMenu').hidden=!menu;$('garageDetails').hidden=menu
 $('garagePrev').hidden=$('garageNext').hidden=painting||profile
 $('swatches').hidden=!painting
 $('garageConfirm').hidden=profile
 $('garageConfirm').textContent=painting?'Speichern':'Übernehmen'
 if(painting){
  $('garageTitle').textContent=finishes[paint][0]
  stats([['Fahrzeug',v.name+' '+v.model],['Aktueller Lack',finishes[api.paints[v.id]][0]]])
  Array.from($('swatches').children).forEach((btn,i)=>{
   btn.setAttribute('aria-pressed',String(i===paint))
   btn.style.background=colourOf(v.id,i)
  })
 }else if(section==='cars'){
  $('garageTitle').textContent=v.name+' '+v.model
  stats([['Motor',v.litres],['Leistung',v.ps+' PS'],['Drehmoment',v.nm+' Nm'],['Gewicht',v.mass.toLocaleString('de-DE')+' kg'],['Antrieb','Heckantrieb']])
 }else if(profile){
  $('garageTitle').textContent='Costa Sol'
  stats([['Rennen beendet',api.stats.races],['Siege',api.stats.wins],['Podestplätze',api.stats.podium],
    ...vehicles.map(v=>[v.name+' '+v.model+' · Zeitfahren',api.records[v.id]?clock(api.records[v.id]):'–'])])
 }
 dirty=true;hints()
}
function toggleView(){
 free=!free;dirty=true
 garage.classList.toggle('free',free)
 $('garagePanel').hidden=$('garageCar').hidden=free
 $('freeView').setAttribute('aria-pressed',String(free))
 $('freeView').ariaLabel=$('freeView').title=free?'Zurück (Esc)':'Freie Ansicht (F)'
 hints()
}
function show(next='menu'){
 if(free)toggleView()
 section=next
 car=vehicles.findIndex(v=>v.id===api.owned)
 paint=api.paints[current().id]
 garage.hidden=false
 select(cursor);refresh()
}
function confirm(){
 if(section==='paint')api.commit(current().id,paint)
 if(section==='cars')api.commit(current().id)
 show()
}
function activate(){
 if(section!=='menu'){confirm();return}
 document.activeElement?.blur()
 switch(entries[cursor].id){
  case 'raceMenu':api.race(false);break
  case 'timeMenu':api.race(true);break
  case 'carsMenu':show('cars');break
  case 'dealerMenu':api.dealer();break
  case 'paintMenu':show('paint');break
  case 'statsMenu':show('stats');break
  case 'settingsMenu':api.settings();break
 }
}
function step(n){
 if(section==='stats')return
 if(section==='paint')paint=wrap(paint+n,finishes.length)
 else{
  car=wrap(car+n,vehicles.length)
  if(section==='menu')api.commit(current().id)
 }
 refresh()
}
function orbit(dx,dy,dz=0){
 angle+=dx;height=clamp(height+dy,.79,3.24);zoom=clamp(zoom+dz,.82,1.26)
 dirty=true
}
function resetCamera(){
 angle=defaultAngle;height=1.56;zoom=1;dirty=true
}
function command(key){
 if(key==='view'||free&&['confirm','back'].includes(key)){toggleView();return}
 if(key==='confirm')activate()
 if(key==='back'&&section!=='menu')show()
 if(key==='settings')api.settings()
 if(key==='reset')resetCamera()
 if(key==='inspect')show(section==='cars'?'menu':'cars')
 if(key==='up'||key==='down'){
  const dir=key==='up'?-1:1
  if(free)return
  if(section==='menu')select(cursor+dir)
  else step(dir)
 }
 if(key==='left'||key==='right')step(key==='left'?-1:1)
}
export const home={
 get open(){return !garage.hidden},
 get section(){return section},
 init(callbacks){
  api=callbacks
  entries.forEach((btn,i)=>{
   btn.onpointermove=btn.onfocus=()=>select(i)
   btn.onclick=()=>{select(i);activate()}
  })
  $('freeView').onclick=toggleView
  $('garagePrev').onclick=()=>step(-1)
  $('garageNext').onclick=()=>step(1)
  $('garageBack').onclick=()=>show()
  $('garageConfirm').onclick=confirm
  finishes.forEach(([name],i)=>{
   const b=document.createElement('button')
   b.title=name;b.ariaLabel=name;b.onclick=()=>{paint=i;refresh()}
   $('swatches').appendChild(b)
  })
  view.onpointerdown=e=>{drag=[e.clientX,e.clientY];view.setPointerCapture(e.pointerId)}
  view.onpointermove=e=>{
   if(!drag)return
   orbit((drag[0]-e.clientX)*5/innerWidth,(e.clientY-drag[1])*4/innerHeight)
   drag=[e.clientX,e.clientY]
  }
  view.onlostpointercapture=()=>drag=null
  view.onwheel=e=>orbit(0,0,-Math.sign(e.deltaY)*.045)
  view.ondblclick=resetCamera
 },
 show(){resetCamera();show()},
 close(){garage.hidden=true;drag=null;document.activeElement?.blur()},
 controls(connected){pad=connected;hints()},
 keyboard(e){
  const cmd={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
   KeyW:'up',KeyS:'down',KeyQ:'left',KeyE:'right',KeyA:'left',KeyD:'right',KeyP:'settings',
   KeyR:'reset',KeyF:'view',Escape:'back',Enter:'confirm',NumpadEnter:'confirm',Space:'confirm'}[e.code]
  if(!cmd)return
  if(cmd==='confirm'&&garage.contains(document.activeElement)&&document.activeElement.matches('button:focus-visible'))return
  e.preventDefault()
  if(!e.repeat||['up','down','right','left'].includes(cmd)){
   document.activeElement?.blur();command(cmd)
  }
 },
 controller(edge,axes,lt,rt,dt){
  const stick=x=>Math.sign(x||0)*Math.max(0,Math.abs(x||0)-.16)/.84
  const dx=stick(axes[2]),dy=stick(axes[3]),dz=stick(rt-lt)
  if(dx||dy||dz)orbit(dt*dx*2.35,-dt*dy*1.86,dt*dz*.43)
  for(const [button,key] of [[1,'back'],[0,'confirm'],[9,'settings'],[2,'inspect'],[3,'view'],[11,'reset'],
   [12,'up'],[13,'down'],[14,'left'],[15,'right'],[4,'left'],[5,'right']]){
   if(edge(button)){document.activeElement?.blur();command(key);break}
  }
 },
 paint(force){
  if(!force&&!dirty)return
  const id=current().id
  renderGarage(id,colourOf(id,section==='paint'?paint:api.paints[id]),angle,height,zoom,free)
  dirty=false
 }
}
