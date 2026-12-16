import {classes,exams,medalNames,medal,completed,available,recommended} from './licenses'
import {previewBuild,wrap} from './physics'
import {ensureWorld} from './coupe'
import {renderGarage,defaultAngle} from './garage3d'
import {credits} from './tuning'
import {$} from './hud'

const lock='<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/></svg>'
const check='<svg viewBox="0 0 24 24"><path stroke-width="3" d="m3 12 6 6L21 6"/></svg>'
const miss='<svg class="miss" viewBox="0 0 40 40"><path d="M20 2 36 8V21Q34 32 20 38Q6 32 4 21V8Z M14 13l12 12M26 13 14 25"/></svg>'
const format=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(ms%1000).padStart(3,'0')
const metres=n=>Math.max(0,Math.ceil(n)).toLocaleString('de-DE')+' m'
const timeGap=ms=>(ms/1000).toFixed(3).replace('.',',')+' s'
function icon(rank){
 return '<svg class="badge level'+rank+'" viewBox="0 0 40 48" aria-hidden="true">'+
  '<path d="M5 1h11l10 17-11 5ZM24 1h11L25 20l-7-6Z" opacity=".8"/>'+
  '<circle cx="20" cy="29" r="17" opacity="'+(rank?1:.35)+'"/><circle cx="20" cy="29" r="14" fill="#121e31"/>'+
  '<circle cx="20" cy="29" r="12" opacity=".23"/>'+
  '<path d="M9 35 19 22h5l7 13h-6l-4-8-6 8Zm8 0 4-5 3 5Z"/></svg>'
}
function marks(task){
 return [3,2,1].map(n=>'<div class="level'+n+'">'+icon(n)+'<span><small>'+medalNames[n]+'</small><b>'+format(task.marks[n-1])+'</b></span></div>').join('')
}
let api,task,loan,pad=false,dirty=false,loading=false
const unlocked=()=>available(api.book,task.tier)
const best=t=>medal(t,api.book[t.code])
const chosen=()=>exams.indexOf(task)
function button(parent,html,fn){
 const b=document.createElement('button')
 b.innerHTML=html;b.onclick=fn
 $(parent).append(b)
 return b
}
function hints(){
 const keys=pad?['B','LB RB','LS / D-Pad','A','X']:['Esc','← →','↑ ↓','Enter','R']
 $('leaveSchool').lastElementChild.textContent=keys[0]
 $('schoolKeys').innerHTML=['Lizenzklasse','Prüfung','Starten'].map((s,i)=>'<span><kbd>'+keys[i+1]+'</kbd>'+s+'</span>').join('')+
  '<b>'+credits(api.workshop.balance)+'</b>'
 $('resetExam').textContent='Neustart · '+keys[4]
 $('leaveExam').textContent='Übersicht · '+(pad?'B':'Q')
 if(!task)return
 $('examStart').disabled=loading||!unlocked()
 $('examStart').textContent=loading?'Strecke lädt …':unlocked()?'Prüfung starten':'Gesperrt'
 if(!loading&&unlocked())$('examStart').insertAdjacentHTML('beforeend','<kbd>'+keys[3]+'</kbd>')
}
function select(next){
 if(loading)return
 task=next
 const k=task.tier,group=classes[k],n=completed(api.book,k)
 loan=previewBuild(task.car,[])
 dirty=true
 $('bookSummary').innerHTML='<strong>'+Object.keys(api.book).length+' / '+exams.length+'</strong>'+
  [3,2,1].map(rank=>icon(rank)+exams.filter(e=>best(e)===rank).length).join('')
 $('className').textContent=group.name
 $('classProgress').textContent=n===4?'Lizenz erteilt':n+' / 4 bestanden'
 $('classTabs').replaceChildren()
 classes.forEach((c,i)=>{
  const closed=!available(api.book,i)
  const b=button('classTabs',c.id+(closed?lock:completed(api.book,i)===4?check:''),()=>chooseClass(i))
  b.setAttribute('aria-pressed',String(k===i))
  b.classList.toggle('locked',closed)
  b.setAttribute('aria-label',c.id+' · '+c.name+(closed?' · gesperrt':''))
 })
 $('examList').replaceChildren()
 for(const e of exams.filter(e=>e.tier===k)){
  const b=button('examList','<strong>'+e.code+'</strong><div><b>'+e.title+'</b><small>'+e.route.name+' · '+
    (e.full?'1 Runde':metres(e.metres))+'</small></div>'+(unlocked()?icon(best(e)):lock),()=>select(e))
  if(e===task)b.setAttribute('aria-current','true')
  b.setAttribute('aria-label',b.innerText+' · '+(unlocked()?medalNames[best(e)]:'Gesperrt'))
 }
 $('classRule').textContent=!unlocked()?'Erst alle vier Prüfungen der Klasse '+classes[k-1].id+' mit mindestens Bronze bestehen.':
  n===4?'Lizenz '+group.id+' erteilt · Bonus erhalten':'Viermal Bronze oder besser · Lizenzbonus '+credits(group.bonus)
 $('loanCar').textContent=loan.name+' '+loan.model+'  /  '+loan.ps+' PS  /  Serie'
 $('examTitle').textContent=task.title
 $('examTip').textContent=task.tip
 $('examMarks').innerHTML=marks(task)
 $('examBest').textContent=best(task)?format(api.book[task.code]):'--:--.---'
 hints()
}
function chooseClass(i){
 const list=exams.filter(e=>e.tier===i)
 select(list.find(e=>!best(e))||list[0])
}
async function start(){
 if(loading||!unlocked())return
 api.sound()
 loading=true;hints()
 const selected=task
 try{
  await ensureWorld(selected.route.id)
 }catch(err){
  if(loading&&task===selected){
   loading=false;hints()
   $('examTip').textContent='Strecke konnte nicht geladen werden. Bitte öffne das Spiel erneut.'
  }
  console.error(err);return
 }
 if(!loading||task!==selected)return
 loading=false
 $('school').hidden=true
 api.drive(selected,loan)
}
function back(){
 loading=false
 $('school').hidden=true
 api.leave()
}
function chooseResult(dir){
 const actions=Array.from($('awardActions').children).filter(b=>!b.hidden)
 const i=actions.indexOf(document.activeElement)
 actions[wrap(i+dir,actions.length)].focus()
}
function command(key){
 if(school.result){
  if(key==='back')api.overview(task)
  if(key==='retry')api.retry()
  if(key==='confirm'){
   const active=document.activeElement
   if($('awardActions').contains(active))active.click()
   else $('examAgain').click()
  }
  if(key==='up'||key==='left')chooseResult(-1)
  if(key==='down'||key==='right')chooseResult(1)
  return
 }
 if(key==='back'){back();return}
 if(loading)return
 if(key==='confirm'){start();return}
 const dir=['up','left'].includes(key)?-1:1
 if(key==='left'||key==='right')chooseClass(wrap(task.tier+dir,classes.length))
 if(key==='up'||key==='down')select(exams[task.tier*4+wrap(chosen()%4+dir,4)])
}
function nextTask(){
 return recommended(api.book)
}
export const school={
 get open(){return !$('school').hidden},
 get result(){return !$('examResult').hidden},
 init(callbacks){
  api=callbacks
  $('examStart').onclick=start
  $('leaveSchool').onclick=back
  $('examBack').onclick=$('leaveExam').onclick=()=>api.overview(task)
  $('examAgain').onclick=$('resetExam').onclick=api.retry
  $('examNext').onclick=()=>api.overview(nextTask())
 },
 show(next){
  $('school').hidden=false
  select(next||recommended(api.book))
  document.activeElement?.blur()
 },
 controls(connected){pad=connected;hints()},
 keyboard(e){
  if(e.code==='Tab')return
  if(e.repeat&&this.result){e.preventDefault();return}
  const key={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',KeyQ:'left',KeyE:'right',ArrowUp:'up',ArrowDown:'down',
   ArrowLeft:'left',ArrowRight:'right',Enter:'confirm',Space:'confirm',NumpadEnter:'confirm',Escape:'back',KeyR:'retry'}[e.code]
  if(!key)return
  if(key==='confirm'&&this.open&&$('school').contains(document.activeElement)&&document.activeElement.matches('button:focus-visible'))return
  e.preventDefault()
  if(!e.repeat||['up','down','right','left'].includes(key))command(key)
 },
 controller(edge){
  for(const [i,key] of [[1,'back'],[0,'confirm'],[2,'retry'],[12,'up'],[13,'down'],[14,'left'],[15,'right'],[4,'left'],[5,'right']]){
   if(edge(i)){command(key);break}
  }
 },
 paint(force){
  if(!force&&!dirty)return
  renderGarage(task.car,loan.color,defaultAngle,1.53,.95,false,loan,task.route)
  dirty=false
 },
 finish(outcome,score){
  const {ms,reason}=outcome
  const {rank,old,pb,pay,diploma}=score
  $('awardTask').textContent=task.code+'  /  '+task.title+'  /  '+task.route.name
  $('awardIcon').innerHTML=rank?icon(rank):miss
  $('awardTitle').textContent=rank?medalNames[rank]:'Nicht bestanden'
  $('awardTime').textContent=format(ms)
  let feedback=reason
  if(reason){
   if(reason==='Zeitlimit überschritten')feedback+=' · Bronze bis '+format(task.marks[0])
   const tip=reason==='Zu früh angehalten'?'Bremse etwas später. Gib bis zu den drei Hütchen je Seite Vollgas.':
    reason==='Über die Haltezone hinaus'?'Bremse früher. Lass das Gas los und halte die Bremse ganz gedrückt.':task.tip
   feedback+='\n'+tip
  }else{
   feedback=pb?(old?'Neue Bestzeit!':'Prüfung bestanden!'):'Prüfung bestanden.'
   if(rank<3)feedback+=' Noch '+timeGap(ms-task.marks[rank])+' bis '+medalNames[rank+1]+'.'
   if(diploma)feedback+='\nLizenz '+classes[task.tier].id+' erteilt! '+(task.tier<3?'Klasse '+classes[task.tier+1].id+' ist jetzt frei.':'Alle vier Lizenzen erworben!')
   else if(exams.every(e=>best(e)===3))feedback+=' Alle 16 Goldmedaillen gesammelt!'
  }
  $('examFeedback').textContent=feedback
  $('awardMarks').innerHTML=marks(task)
  $('awardStats').innerHTML='<span>Bestzeit '+(best(task)?format(api.book[task.code]):'--:--.---')+'</span><b>'+
   (pay?'+'+credits(pay)+(diploma?' inkl. Lizenzbonus':''):credits(api.workshop.balance)+' Guthaben')+'</b>'
  const proceed=rank&&nextTask()!==task
  $('examNext').hidden=!proceed
  $('examAgain').classList.toggle('schoolGo',!proceed)
  $('examNext').classList.add('schoolGo')
  $('examNext').textContent='Weiter · '+nextTask().code
  $('examResult').hidden=false
  $(proceed?'examNext':'examAgain').focus({preventScroll:true})
 },
 hud(run,started){
  const e=run.task,d=run.distance,g=e.gates[run.passed]
  const ms=Math.round(run.time*1000),i=ms<=e.marks[2]?2:ms<=e.marks[1]?1:0
  $('mode').textContent='LIZENZ '+e.code
  $('lap').textContent=e.full?'1 RUNDE':e.gates.length?run.passed+' / '+e.gates.length+' TORE':metres(e.metres)
  $('time').textContent=format(ms)
  $('bestLabel').textContent=medalNames[i+1].toUpperCase()
  $('best').textContent=format(e.marks[i])
  $('examMeter').firstElementChild.style.transform='scaleX('+Math.min(1,Math.max(0,d/e.metres))+')'
  const braking=e.zone&&d>=e.brake-9&&d<e.metres
  let step='Ziel in '+metres(e.metres-d),message='Auf der Strecke bleiben'
  if(g){
   step='Tor '+(run.passed+1)+' · '+metres(g.metres-d)
   message=g.offset<0?'← Linke Seite':'Rechte Seite →'
  }
  if(e.zone){
   if(d>=e.metres){step='Haltezone · '+metres(e.metres+e.zone-d);message='Bis zum Stillstand bremsen'}
   else if(braking){step='Jetzt bremsen!';message=(pad?'LT':'S')+' halten · Haltezone in '+metres(e.metres-d)}
   else {step='Bremspunkt in '+metres(e.brake-d);message='Zwischen den Hütchenreihen anhalten'}
  }
  if(!started){
   message=g?step+' · '+(g.offset<0?'links':'rechts'):step
   step='Start mit '+(pad?'RT':'W')+' · '+e.title
  }
  $('examStep').textContent=step
  $('examInstruction').textContent=message
 }
}
