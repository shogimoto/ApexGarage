import {vehicles,course,wrap,previewBuild} from './physics'
import {torqueAt,beltPressure} from './motor'
import {catalogue,part,groups,credits,setupName,installed,fitted} from './tuning'
import {$} from './hud'

let api,leave,pose,pad=false,group=0,index=0,preview=null,modal=null
const model=()=>vehicles.find(v=>v.id===api.owned)
const bay=()=>api.workshop[api.owned]
const categories=()=>api.owned==='luma'?['Antrieb & Gewicht',groups[3],groups[4]]:groups
const item=()=>catalogue(api.owned)[group*5+index]
const buttons=id=>Array.from($(id).querySelectorAll('button'))
const number=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2})
const visibleFace=id=>['wing','floor','exhaust'].includes(id)

function plot(current,next){
 const top=1.07*Math.max(current.ps,next.ps)
 const scale=Math.ceil(Math.max(current.engine.limit,next.engine.limit)/1000)*1000
 $('rpmMid').textContent=number(scale/2)
 $('rpmEnd').textContent=number(scale)+' U/min'
 $('powerChart').setAttribute('aria-label','Leistung über Drehzahl von 0 bis '+number(scale)+' Umdrehungen pro Minute')
 const path=v=>{
  let d=''
  for(let rpm=600;rpm<=v.engine.limit;rpm+=75){
   const ps=torqueAt(v.dyno,rpm,1)*rpm*Math.PI/30/735.499
   d+=(d?'L':'M')+(rpm*299/scale).toFixed(1)+' '+(82-78*ps/top).toFixed(1)
  }
  return d
 }
 const nextLine=path(next)
 $('curveNow').setAttribute('d',path(current))
 $('curveNext').setAttribute('d',nextLine)
 $('curveFill').setAttribute('d',nextLine+'V82H'+(600*299/scale).toFixed(1)+'Z')
}
function metrics(before,after,p){
 const fields=[
  ['Leistung','PS',v=>v.ps],['Drehmoment','Nm',v=>v.nm],['Gewicht','kg',v=>v.mass,-1]
 ]
 const percent=n=>Math.round(n*100)
 const fourth={
  diff:['Traktion','%',v=>percent(v.traction)],
  axle:['Achsübersetzung','',v=>v.final,0],
  clutch:['Schaltzeit','ms',v=>v.shiftUp*1000,-1],
  flywheel:['Schwungmasse','%',v=>percent(v.flywheel),-1],
  suspension:['Tieferlegung','mm',v=>v.drop*1000,0],
  frontbar:['Einlenken','%',v=>percent(v.turnIn)],
  rearbar:['Wanken','%',v=>percent(v.roll),-1],
  rack:['Lenkansprache','%',v=>percent(v.steering)],
  pads:['Bremskraft','%',v=>percent(v.braking)],
  ceramic:['Bremskraft','%',v=>percent(v.braking)],
  tyres:[course.wet?'Nassgrip':'Trockengrip','%',v=>percent(course.wet?v.wet:v.dry)],
  aero:[before.activeAero?'Kurve · 180 km/h':'Abtrieb bei 180','kg',v=>{
    const a=v.activeAero
    return Math.round((v.aero*v.mass+(a?.5*1.225*(a.wingArea+a.flapArea):0))*2500/9.81)
  }]
 }
 if(before.engine.blower){
  fourth.turbo=['Druck bei 6.000','bar',v=>beltPressure(v.engine,6000,1)]
  fourth.intake=['Kühlwirkung','%',v=>percent(v.engine.blower.cooling)]
 }
 if(before.awd){
  fourth.diff=['Allrad vorn max.','%',v=>percent(v.awd.maxFront)]
  fourth.turbo=fourth.ecu=['Ladedruck','bar',v=>v.engine.twins.bar]
  fourth.headers=['Volldruck','U/min',v=>v.engine.twins.full,-1]
  fourth.intake=['Kühlwirkung','%',v=>percent(v.engine.twins.cooling)]
 }
 fields.push(fourth[p.slot]||(['wing','floor','splitter'].includes(p.id)?fourth.aero:['Leistungsgewicht','kg/PS',v=>v.mass/v.ps,-1]))
 $('metrics').innerHTML=fields.map(([label,unit,read,sign=1])=>{
   const a=read(before),b=read(after)
   const change=number(a)===number(b)?0:Math.sign((b-a)*sign)
   return '<div><small>'+label+'</small><div><span>'+number(a)+'</span> <i>›</i> <b class="'+(change>0?'plus':change<0?'minus':'')+'">'+number(b)+'</b> <em>'+unit+'</em></div></div>'
 }).join('')
}
function keycap(key,cls=''){
 return '<kbd class="'+(pad&&cls?'face '+cls:'')+'">'+key+'</kbd>'
}
function hints(){
 $('testPart').firstElementChild.textContent=pad?'X':'T'
 $('testPart').firstElementChild.className=pad?'face inspect':''
 $('fitPart').firstElementChild.textContent=pad?'A':'↵'
 $('fitPart').firstElementChild.className=pad?'face accept':''
 $('returnStock').firstElementChild.textContent=pad?'RS':'R'
 $('tuneHelp').innerHTML=[
  [pad?'B':'Esc','Zurück','back'],['↑ ↓','Teil'],[pad?'LB RB':'← →','Kategorie'],[pad?'Y':'F','Setup','panorama'],[pad?'RS':'Ziehen','Kamera']
 ].map(([key,label,cls])=>'<span>'+keycap(key,cls)+label+'</span>').join('')
}
function refresh(){
 const p=item(),v=model(),b=bay(),active=installed(b),parts=catalogue(v.id)
 const on=active.includes(p.id),has=b.owned.includes(p.id)
 const other=active.map(part).find(o=>o.slot===p.slot&&!on)
 preview=on?v:previewBuild(v.id,fitted(active,p.id))
 $('benchCar').innerHTML=v.name+' <em>'+v.model+'</em>'
 $('benchBalance').textContent=credits(api.workshop.balance)
 $('partIndex').textContent='Teil '+String(group*5+index+1).padStart(2,'0')+' / '+parts.length
 $('shelf').textContent=b.owned.length+' im Besitz  ·  '+active.length+' eingebaut'
 $('previewLabel').textContent=on?'Eingebaut':'Vorschau'
 $('previewCourse').textContent=course.name
 buttons('categories').forEach((el,i)=>{
  el.hidden=i>=categories().length
  el.textContent=categories()[i]||''
  el.setAttribute('aria-pressed',String(i===group))
 })
 buttons('parts').forEach((el,i)=>{
  const o=parts[group*5+i],using=active.includes(o.id),stored=b.owned.includes(o.id)
  el.dataset.part=o.id
  el.setAttribute('aria-pressed',String(i===index))
  el.classList.toggle('mounted',using)
  const tile=o.venomTile!==undefined?'thumb v8':o.rotorTile!==undefined?'thumb rotor':o.tile===undefined?'thumb':'thumb r6'
  el.innerHTML='<i class="'+tile+'" style="background-position:'+(o.venomTile??o.rotorTile??o.tile??o.index)*25+'% '+o.group*20+'%"></i><b>'+o.name+'</b><span>'+(using?'✓ Eingebaut':stored?'Im Lager':credits(o.price))+'</span>'
 })
 buttons('tuneSlots').forEach((el,i)=>{
  el.setAttribute('aria-pressed',String(i===b.active))
  el.ariaLabel='Setup '+setupName(i)+' · '+b.setups[i].length+' Teile'
 })
 $('returnStock').disabled=!active.length
 $('partContext').textContent=on?'Setup '+setupName(b.active)+'  /  Eingebaut':other?'Ersetzt '+other.name:has?'Im Lager  /  Einbau kostenlos':'Vorschau  /  '+categories()[group]
 $('partTitle').textContent=p.name
 $('partNotes').textContent=p.description
 $('fitPart').disabled=!has&&api.workshop.balance<p.price
 $('fitPart').lastElementChild.textContent=on?'Ausbauen':has?'Einbauen':$('fitPart').disabled?credits(p.price-api.workshop.balance)+' fehlen':'Kaufen  ·  '+credits(p.price)
 plot(v,preview);metrics(v,preview,p)
 pose(visibleFace(p.id))
}
function commit(action,key){
 if(api.change(action,key))refresh()
}
function ask(action){
 const b=bay(),p=item(),balance=api.workshop.balance
 const reset=action==='reset'
 if(reset&&!installed(b).length||!reset&&$('fitPart').disabled)return
 modal=action
 $('benchScreen').inert=true
 $('benchAsk').hidden=false
 $('askTag').textContent=model().name+' '+model().model+'  /  Setup '+setupName(b.active)
 $('askTitle').textContent=reset?'Zurück zur Serie?':p.name+' kaufen?'
 $('askInfo').textContent=reset?'Alle Teile in diesem Setup ausbauen? Die Teile bleiben im Lager. Die anderen Setups bleiben unverändert.':'Kaufen und in Setup '+setupName(b.active)+' einbauen. Dein Guthaben sinkt von '+credits(balance)+' auf '+credits(balance-p.price)+'.'
 $('confirmPart').textContent=reset?'Auf Serie setzen':'Kaufen · '+credits(p.price)
 $('confirmPart').focus({preventScroll:true})
}
function dismiss(ok){
 const action=modal
 modal=null
 $('benchAsk').hidden=true
 $('benchScreen').inert=false
 document.activeElement?.blur()
 if(ok&&action)commit(action,item().id)
}
function choose(){
 const p=item()
 if(installed(bay()).includes(p.id))commit('remove',p.id)
 else if(bay().owned.includes(p.id))commit('fit',p.id)
 else ask('fit')
}
function browse(i){
 group=wrap(i,categories().length)
 index=0;refresh()
}
function move(i){
 index=wrap(i,5)
 refresh()
}
function command(key){
 if(modal){
  if(key==='back')dismiss(false)
  if(key==='confirm')dismiss(document.activeElement!==$('cancelPart'))
  if(['left','right','up','down'].includes(key)){
    (document.activeElement===$('confirmPart')?$('cancelPart'):$('confirmPart')).focus()
  }
  return
 }
 switch(key){
  case 'back':leave();break
  case 'confirm':choose();break
  case 'up':case 'down':move(index+(key==='up'?-1:1));break
  case 'left':case 'right':browse(group+(key==='left'?-1:1));break
  case 'inspect':api.test(preview);break
  case 'view':commit('select',(bay().active+1)%3);break
  case 'reset':ask('reset');break
 }
}
export const bench={
 get preview(){return preview},
 get modal(){return !!modal},
 init(callbacks,close,camera){
  api=callbacks;leave=close;pose=camera
  for(const [i,name] of groups.entries()){
    const btn=document.createElement('button')
    btn.textContent=name;btn.onclick=()=>browse(i)
    $('categories').appendChild(btn)
  }
  for(const el of document.querySelectorAll('[data-cycle]'))el.onclick=()=>browse(group+Number(el.dataset.cycle))
  for(let i=0;i<5;i++){
    const btn=document.createElement('button')
    btn.onclick=()=>move(i)
    $('parts').appendChild(btn)
  }
  buttons('tuneSlots').forEach((el,i)=>el.onclick=()=>commit('select',i))
  $('fitPart').onclick=choose
  $('testPart').onclick=()=>command('inspect')
  $('leaveBench').onclick=leave
  $('returnStock').onclick=()=>ask('reset')
  $('confirmPart').onclick=()=>dismiss(true)
  $('cancelPart').onclick=()=>dismiss(false)
 },
 show(resume){
  if(!resume){group=0;index=0}
  refresh();hints()
 },
 controls(connected){pad=connected;hints()},
 command
}
