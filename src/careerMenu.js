import {tiers,countStars,maxStars,trophies,cupCount,cupStars,advanceStars,stars,choices,requirement,enter,nextEvent,classifyCup,points} from './career'
import {lightNames} from './display'
import {levels,player} from './race'
import {vehicles,wrap} from './physics'
import {credits,prize,ownsCar} from './tuning'
import {classes} from './licenses'
import {ensureWorld} from './coupe'
import {routeMap} from './courseView'
import {$,clock} from './hud'

const lock='<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/></svg>'
const cup='<svg viewBox="0 0 24 24"><path d="M6 3H18V9a6 6 0 0 1-12 0ZM6 5H2V7Q2 12 7 12M18 5H22V7Q22 12 17 12M12 15V20M7 21H17"/></svg>'
const star='<svg class="crStar" viewBox="0 0 24 24"><path d="m12 1 3.2 7 7.7.9-5.7 5.4 1.5 7.6-6.7-3.8L5.3 22l1.5-7.7L1 8.9 8.7 8Z"/></svg>'
const marks=n=>'<span class="crMarks" aria-label="'+n+' von 3 Sternen">'+star.repeat(n)+'<i>'+star.repeat(3-n)+'</i></span>'
const laps=l=>l.laps+(l.laps===1?' Runde':' Runden')
const light=l=>lightNames(l.route.id)[l.light]
const first=l=>prize({...l,me:{rank:1}},l.route.length)
const info=l=>l.route.name+' · '+laps(l)+' · '+levels[l.level]+' · '+light(l)
const model=v=>v.name+' '+v.model
const key=k=>'<kbd>'+k+'</kbd>'
const metric=(title,val)=>'<div><small>'+title+'</small><b>'+val+'</b></div>'
const status=(e,i)=>e.cup?'Meisterschaft · Lauf '+(i+1)+' / '+e.legs.length:'Einzelrennen'
const cupCovers={costa:'sunset',nero:'summit',silver:'valley',tokyo:'neon',canyon:'canyon'}
function scoreTable(table){
 return '<div class="crTable"><div><span>#</span><span>Gesamtwertung</span><span>Pkt.</span></div>'+
  table.map(({id,name,score},i)=>'<div'+(id===player?' class="mine"':'')+'><span>'+(i+1)+'</span><span>'+name+'</span><b>'+score+'</b></div>').join('')+'</div>'
}
let api,book,workshop,selected,cars,carIndex,gate,pad=false,loading=null,confirm=false
const current=()=>book.series[selected.id]
const check=e=>requirement(book,api.licenses,e)
const best=e=>book.results[e.id]
function rewardFor(e){
 const gift=vehicles.find(v=>v.id===e.gift)
 if(!gift)return ''
 if(best(e)?.rank<=3)return 'Podiumsbonus erhalten'
 return 'Erstes Gesamtpodium · '+(ownsCar(workshop,e.gift)?credits(gift.price):model(gift)+' als Preisauto')
}
function progress(e){
 const group=tiers[e.tier],next=tiers[e.tier+1]
 const locked=check(group.events[0])
 if(locked)return locked.text
 if(e.gift)return rewardFor(e)
 if(countStars(book,e.tier)<cupStars)return cupStars+' Sterne öffnen die Pokalrennen.'
 if(!best(group.final))return group.final.title+' freigeschaltet'
 if(next)return check(next.events[0])?.text||next.name+' freigeschaltet'
 return trophies(book)===cupCount?'Alle '+cupCount+' Pokale gewonnen!':'Gewinne alle '+cupCount+' Meisterschaften.'
}
function setupLabel(v){
 if(!ownsCar(workshop,v.id))return 'Leihwagen · Serie'
 if(current())return 'Festes Setup'
 return v.parts.length?'Tuning':'Serie'
}
const action=()=>key(pad?'A':'Enter')
const cancel=()=>key(pad?'B':'Esc')
function hints(){
 $('leaveCareer').lastElementChild.textContent=pad?'B':'Esc'
 const keys=pad?['LB RB','LS / D-Pad','Y']:['← →','↑ ↓','I']
 document.querySelectorAll('#crDashboard footer kbd').forEach((el,i)=>el.textContent=keys[i])
 if(!selected)return
 const v=cars[carIndex]
 $('crCar').innerHTML=gate?'<span>Gesperrt<b>'+gate.text+'</b></span>':v?
  '<span>'+model(v)+' · '+v.ps+' PS<b>'+setupLabel(v)+' · '+v.mass.toLocaleString('de-DE')+' kg</b></span>'+
  (cars.length>1?key(pad?'X':'F'):''):'<span>Kein passendes Auto<b>Beim Händler erhältlich</b></span>'
 $('crCar').disabled=!!gate||cars.length<2||!!loading
 $('crStart').disabled=!!loading
 const label=gate?.target?'Zur Aufgabe':gate?'Fahrschule':!v?'Zum Händler':current()?'Fortsetzen':'Zum Start'
 $('crStart').innerHTML=loading?'Strecke lädt …':label+action()
 $('crClose').innerHTML=(confirm?'Abbrechen':'Zurück')+cancel()
 $('crReset').hidden=!current()
 $('crReset').innerHTML=confirm?'Serie zurücksetzen'+action():'Serie neu starten'+key(pad?'X':'R')
}
function button(parent,html,fn){
 const b=document.createElement('button')
 b.innerHTML=html;b.onclick=fn
 $(parent).append(b)
 return b
}
function select(e,preferred=api.owned){
 if(loading)return
 selected=e
 gate=check(e);carIndex=0;cars=choices(book,workshop,e,preferred)
 const t=e.tier,group=tiers[t],idx=current()?.heats.length||0,leg=e.legs[idx]
 $('crTotals').innerHTML=star+countStars(book)+' / '+maxStars()+' '+cup+trophies(book)+' / '+cupCount
 $('crBalance').textContent=credits(workshop.balance)
 $('crClass').textContent=group.name
 $('crStars').innerHTML=star+countStars(book,t)+' / '+maxStars(t)
 $('crTabs').replaceChildren()
 tiers.forEach((g,i)=>{
  const closed=check(g.events[0])
  const label=i?classes[i-1].id:'Club'
  const b=button('crTabs',label+(closed?lock:''),()=>chooseTier(i))
  b.setAttribute('aria-pressed',String(t===i))
  b.ariaLabel=g.name+(closed?' · gesperrt':'')
 })
 $('crList').replaceChildren()
 for(const item of group.events){
  const closed=check(item),l=item.legs[0],ongoing=book.series[item.id]
  const detail=ongoing?'Lauf '+(ongoing.heats.length+1)+' / '+item.legs.length+' · Fortsetzen':
   item.cup?'Meisterschaft · '+item.legs.length+' Läufe':l.route.name+' · '+laps(l)
  const thumb=item.legs[ongoing?.heats.length||0].cover||item.cover
  const b=button('crList','<i class="crThumb photo-'+thumb+'"></i><div><b>'+item.title+'</b><small>'+
   (item.cup?cup:'')+detail+'</small></div>'+(closed?lock:marks(stars(best(item)?.rank))),()=>select(item))
  b.ariaLabel=item.title+' · '+detail+(closed?' · Gesperrt':' · '+stars(best(item)?.rank)+' von 3 Sternen')
  b.classList.toggle('locked',!!closed)
  if(item===e)b.setAttribute('aria-current','true')
 }
 $('crRule').textContent=progress(e)
 const cover=leg.cover||(e.cup?cupCovers[leg.route.id]:e.cover)
 $('crPhoto').className='photo-'+cover
 $('crType').textContent=status(e,idx)+'  /  '+e.rule.label
 $('crTitle').textContent=e.title
 $('crLeg').textContent=info(leg)
 $('crMetrics').innerHTML=metric('Laufsieg',credits(first(leg)))+metric('Pro neuem Stern','+'+credits(group.bonus))+
  metric(current()?'Gesamtwertung':'Bisher bestes Ergebnis',current()?
   (classifyCup(current().heats).findIndex(r=>r.id===player)+1)+'. Platz':best(e)?best(e).rank+'. Platz':'–')
 hints()
}
function chooseTier(i){
 const list=tiers[wrap(i,tiers.length)].events
 select(list.find(e=>book.series[e.id])||list.find(e=>!best(e))||list[0])
}
function chooseCar(){
 if(!$('crCar').disabled){carIndex=(carIndex+1)%cars.length;hints()}
}
function details(reset=false){
 if(loading)return
 confirm=reset
 $('crDashboard').inert=true
 $('crDialog').hidden=false
 const e=selected,s=current(),r=best(e)
 const leg=e.legs[s?.heats.length||0]
 const loan=e.rule.loan&&!ownsCar(workshop,e.rule.id)
 $('crDialogType').textContent=reset?'Serie neu starten?':'Regeln & Wertung'
 $('crDialogTitle').textContent=e.title
 const reward=e.gift?'<p class="crGift">'+rewardFor(e)+'</p>':''
 const schedule=e.legs.map((l,i)=>'<div class="crSchedule"><b>0'+(i+1)+'</b><div>'+l.route.name+' <small>'+laps(l)+' · '+levels[l.level]+' · '+light(l)+'</small></div><b>'+
  (s?.heats[i]?(s.heats[i].order.indexOf(player)+1)+'. Platz':credits(first(l)))+'</b></div>').join('')
 const result=r?'<p>Bestes Ergebnis · '+r.rank+'. Platz in '+clock(r.ms/1000)+'</p>':''
 $('crBriefing').innerHTML=reset?'<p>Der laufende Punktestand geht verloren. Deine Bestleistung, Sterne und Prämien bleiben erhalten.</p>':
  '<div class="crColumns"><div><h3>Rennplan &amp; Siegprämien</h3>'+schedule+result+reward+'</div>'+
  (s?scoreTable(classifyCup(s.heats)):'<canvas id="crMini" width="600" height="270"></canvas>')+'</div>'+
  '<p><b>Dein Fahrzeug</b> · '+e.rule.label+(loan?' · Wir leihen dir den Serienwagen kostenlos.':'')+(e.cup?' · Gleiches Auto und Setup für alle Läufe.':'')+'</p>'+
  (leg.tip?'<p><b>Fahrtipp · '+leg.route.name+'</b> · '+leg.tip+'</p>':'')+
  (e.cup?'<p><b>Punkte</b> · '+points.join(' / ')+' von Platz 1 bis 8. Bei Gleichstand zählen zuerst Siege, dann zweite Plätze usw., zuletzt das Finale.</p>':'')+
  '<p><b>'+(e.cup?'Gesamtwertung':'Zieleinlauf')+'</b> · 1 Stern fürs Ankommen, 2 fürs Podium, 3 für den Sieg. Jeder neue Stern bringt '+credits(tiers[e.tier].bonus)+'</p>'+
  (tiers[e.tier+1]?'<p>Für den Aufstieg brauchst du '+advanceStars+' Sterne in dieser Stufe und Lizenz '+classes[e.tier].id+'. Schließe außerdem den '+tiers[e.tier].final.title+' ab.</p>':'')
 if($('crMini'))routeMap($('crMini'),e.legs[0].route)
 hints()
 $('crDialog').firstElementChild.scrollTop=0
}
function closeDetails(){
 if(confirm){details();return}
 $('crDashboard').inert=false
 $('crDialog').hidden=true
}
function resetSeries(){
 if(!current())return
 if(!confirm){details(true);return}
 delete book.series[selected.id]
 api.save();confirm=false;closeDetails();select(selected)
}
function close(){
 loading=null
 $('calendar').hidden=true
 document.activeElement?.blur()
}
async function start(){
 if(loading)return
 if(gate?.target){select(gate.target);return}
 if(gate){close();api.school(gate.school,selected);return}
 const v=cars[carIndex]
 if(!v){close();api.dealer(selected,selected.rule.id||(selected.rule.awd?'kairo':null));return}
 const attempt=enter(book,api.licenses,workshop,selected,v)
 if(!attempt)return
 api.sound();loading=attempt;hints()
 try{await ensureWorld(attempt.leg.route.id)}
 catch(err){
  if(loading===attempt){loading=null;hints();$('crLeg').textContent='Fehler beim Laden der Strecke. Bitte erneut versuchen.'}
  console.error(err);return
 }
 if(loading!==attempt)return
 close();api.drive(attempt,v)
}
function command(k){
 if(!$('crDialog').hidden){
  if(k==='back'||k==='details')closeDetails()
  else if(k==='reset'&&!confirm)resetSeries()
  else if(k==='start')confirm?resetSeries():closeDetails()
  else if(k==='up'||k==='down')$('crDialog').firstElementChild.scrollBy(0,k==='up'?-80:80)
  return
 }
 if(k==='back'){close();api.leave();return}
 if(loading)return
 if(k==='details')details()
 if(k==='start')start()
 if(k==='car')chooseCar()
 if(k==='left'||k==='right')chooseTier(selected.tier+(k==='left'?-1:1))
 if(k==='up'||k==='down'){
  const list=tiers[selected.tier].events
  select(list[wrap(list.indexOf(selected)+(k==='up'?-1:1),list.length)])
 }
}
export const calendar={
 init(options){
  api=options;book=api.book;workshop=api.workshop
  $('leaveCareer').onclick=()=>command('back')
  $('crCar').onclick=chooseCar;$('crStart').onclick=start
  $('crDetails').onclick=()=>details()
  $('crReset').onclick=resetSeries;$('crClose').onclick=closeDetails
 },
 get open(){return !$('calendar').hidden},
 show(e,preferred){
  $('calendar').hidden=false
  select(e||nextEvent(book,api.licenses,workshop),preferred)
 },
 start,
 controls(connected){pad=connected;hints()},
 keyboard(e){
  if(e.code==='Tab')return
  const k={Escape:'back',KeyI:'details',KeyR:'reset',KeyF:'car',ArrowUp:'up',ArrowDown:'down',
   ArrowLeft:'left',ArrowRight:'right',Enter:'start',NumpadEnter:'start',Space:'start'}[e.code]
  if(!k)return
  e.preventDefault()
  if(e.repeat)return
  if(k==='start'&&document.activeElement?.matches('#calendar button:focus-visible')){
   const el=document.activeElement;el.blur();el.click()
  }else command(k)
 },
 controller(edge){
  const cmd={0:'start',1:'back',2:$('crDialog').hidden?'car':'reset',3:'details',4:'left',5:'right',12:'up',13:'down',14:'left',15:'right'}
  for(const id of [1,3,2,4,5,12,13,14,15,0])if(edge(id)){command(cmd[id]);break}
 }
}

export function careerHud(run){
 const active=!!run
 for(const el of ['showDealer','setup','toGrid'])$(el).hidden=active
 $('crRace').hidden=!active
 $('gridHome').title=active?'Zur Karriere (Esc)':'Hauptmenü (Esc)'
 $('gridHome').ariaLabel=$('finishHome').textContent=active?'Karriere':'Garage'
 $('crFinish').hidden=true
 $('again').textContent='Revanche'
 $('finishPanel').classList.remove('championship')
 if(active)$('crRace').textContent=run.event.title+(run.event.cup?' · '+(run.index+1)+'/'+run.event.legs.length:'')
}
export function careerResult(entry,report,saved){
 const e=entry.event
 $('finishPanel').classList.toggle('championship',e.cup)
 $('again').textContent=report.next?'Nächster Lauf':'Weiter'
 $('crFinish').hidden=false
 const award=report.car?'Preisauto · '+model(report.car):report.extra?'Fahrzeugbonus +'+credits(report.extra):''
 const milestone=countStars(book)===maxStars()?'Alle '+maxStars()+' Sterne gewonnen!':e.id==='S4'&&!report.next&&report.rank===1?'Apex-Weltmeister!':''
 const text=report.next?'Weiter in '+report.next.route.name+(saved?' · Zwischenstand gespeichert':''):
  report.added?'+'+report.added+(report.added===1?' Stern':' Sterne')+' · Bonus +'+credits(report.bonus):'Bestleistung bleibt gespeichert'
 const place=e.cup?(report.next?'Zwischenstand':'Gesamtwertung')+' · '+report.rank+'. Platz':e.title
 $('crFinish').innerHTML='<div class="crResultLine"><strong>'+place+'</strong>'+(report.next?'':marks(stars(report.rank)))+'</div>'+
  '<div>'+text+'</div>'+(award||milestone?'<b>'+(award||milestone)+'</b>':'')+
  (saved?'':'<b>Browserspeicher nicht verfügbar. Fortschritt gilt nur bis zum Schließen.</b>')+
  (e.cup?scoreTable(report.table):'')
 if(e.cup)$('finishMeta').textContent=e.title+' / '+(entry.index+1)+' von '+e.legs.length+' · '+entry.leg.route.name
}
