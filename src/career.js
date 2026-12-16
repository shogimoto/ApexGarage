import {courses,vehicles,previewBuild} from './physics'
import {classes,earned} from './licenses'
import {drivers,player} from './race'
import {installed,fitted,ownsCar,award,grantCar} from './tuning'

// The entry regulations apply to the player's car. A championship uses one
// car and one build throughout, independently of the current garage setup.
const open={label:'Freie Fahrzeugwahl'}
const stock={label:'Serienfahrzeug',stock:true}
const rear={label:'Heckantrieb',rear:true}
const cap=limit=>({label:'Max. '+limit+' PS',limit})
const model=(id,series=false)=>{
 const v=vehicles.find(v=>v.id===id)
 return {label:v.name+' '+v.model+(series?' · Serie':''),id,stock:series}
}
const withLoan=id=>({...model(id),loan:true})
const v8={label:'V8 · Orsini oder Falken',cars:['orsini','falken']}
const leg=(track,laps,level,light,{cover,tip}={})=>({route:courses.find(c=>c.id===track),laps,level,light,cover,tip})
const event=(id,title,cover,rule,legs,gift)=>({id,title,cover,rule,legs,gift,cup:legs.length>1})
const tier=(name,bonus,rounds,final)=>({name,bonus,events:[...rounds,final],final})
export const tiers=[
 tier('Clubrennen',500,[
  event('C1','Küstendebüt','coast',stock,[leg('costa',1,0,1)]),
  event('C2','Über die Schlucht','bridge',rear,[leg('silver',1,0,1)]),
  event('C3','Pass der Einsteiger','alpine',cap(400),[leg('nero',1,0,2)]),
  event('C5','Durch die Felstore','canyon',cap(500),[leg('canyon',1,0,1,{
   tip:'Halte dich am ersten Felstor links. So hast du Platz für die beiden Rechtskurven.'})])],
  event('C4','Clubpokal','sunset',open,[leg('costa',1,0,2),leg('silver',1,0,2)])),
 tier('Regionalserie',800,[
  event('B1','Velora Sprint','alpine',model('velora',true),[leg('nero',1,1,1)]),
  event('B2','Stadtlichter','city',cap(450),[leg('tokyo',1,0,1)]),
  event('B3','V8 am Meer','sunset',v8,[leg('costa',2,1,2)]),
  event('B5','Seven am Pass','briston',withLoan('briston'),[leg('nero',2,1,0,{
   tip:'Der leichte Seven lenkt schnell ein. Bremse vor den Kehren geradeaus und geh am Ausgang sanft ans Gas.'})])],
  event('B4','Alpenpokal','summit',rear,[leg('silver',1,1,1),leg('nero',1,1,2)],'falken')),
 tier('Sportwagen',1200,[
  event('A1','Gipfeljagd','summit',model('falken'),[leg('nero',2,1,1)]),
  event('A5','Wankel bei Nacht','akari',withLoan('akari'),[leg('tokyo',1,1,2,{
   tip:'Auf nassem Asphalt bricht das Heck des Akari leicht aus. Öffne am Kurvenausgang die Lenkung, bevor du Vollgas gibst.'})]),
  event('A2','Sierra Express','bridge',model('orsini'),[leg('silver',2,1,2)]),
  event('A3','Nachtschicht','neon',stock,[leg('tokyo',2,1,3)])],
  event('A4','Pazifikpokal','city',cap(500),[leg('silver',1,1,0),leg('costa',2,1,2),leg('tokyo',2,1,2)],'kairo')),
 tier('International',1500,[
  event('I1','Allrad bei Nacht','neon',{label:'Allradantrieb',awd:true},[leg('tokyo',2,2,2)]),
  event('I2','Leichtfüßig am Pass','alpine',{label:'Max. 1.400 kg',mass:1400},[leg('nero',2,2,0)]),
  event('I3','Langer Atem','valley',v8,[leg('silver',3,1,3)]),
  event('I5','Venom im Canyon','venom',withLoan('venom'),[leg('canyon',2,2,2,{
   tip:'Nutze den Kompressor auf der Bergabgeraden. Bremse den schweren Venom nach dem dritten Felstor früh ab.'})])],
  event('I4','Kontinentalpokal','coast',rear,[leg('costa',2,2,1),leg('nero',2,2,2),leg('silver',2,2,0)])),
 tier('Elite',2000,[
  event('S1','Mitternachtslauf','city',cap(500),[leg('tokyo',3,2,3)]),
  event('S2','König der Kehren','summit',stock,[leg('nero',3,2,2)]),
  event('S3','Küstenmarathon','sunset',open,[leg('costa',5,2,0)]),
  event('S5','V10-Westpokal','veloce',withLoan('veloce'),[
   leg('silver',2,2,1,{cover:'veloce',tip:'Nimm Schwung aus der letzten Kurve mit. Auf der Startgeraden legt der Veloce seinen Heckflügel flach.'}),
   leg('canyon',2,2,3,{cover:'descent',tip:'Bremse vor der doppelten Linkskurve auf dem Asphalt. Im Sand verlieren die Hinterräder Grip.'})])],
  event('S4','Apex-Weltfinale','valley',open,[leg('silver',3,2,1),leg('nero',3,2,0),leg('tokyo',3,2,3),leg('costa',3,2,2)]))
]
export const events=tiers.flatMap(({events},tier)=>events.map(e=>Object.assign(e,{tier})))
export const points=[10,8,6,5,4,3,2,1]
export const stars=rank=>!rank?0:rank===1?3:rank<=3?2:1
export const maxStars=tier=>(tier===undefined?events:tiers[tier].events).length*stars(1)
export const cupCount=events.filter(e=>e.cup).length
export const cupStars=4,advanceStars=6
export const countStars=(book,tier)=>events.reduce((sum,e)=>
 sum+(tier===undefined||e.tier===tier?stars(book.results[e.id]?.rank):0),0)
export const trophies=book=>events.filter(e=>e.cup&&book.results[e.id]?.rank===1).length

export function requirement(book,licenses,e){
 const i=e.tier
 if(i){
  const prev=tiers[i-1],cup=prev.final
  if(!book.results[cup.id])return {target:cup,text:cup.title+' abschließen'}
  if(countStars(book,i-1)<advanceStars)return {target:prev.events.find(x=>stars(book.results[x.id]?.rank)<3),text:advanceStars+' Sterne in „'+prev.name+'“ holen'}
  if(!earned(licenses,i-1))return {school:i-1,text:'Lizenz '+classes[i-1].id+' erwerben'}
 }
 if(e.cup&&countStars(book,i)<cupStars){
  const group=tiers[i]
  const target=group.events.find(x=>!x.cup&&!book.results[x.id])||group.events[0]
  return {target,text:cupStars+' Sterne in „'+group.name+'“ holen'}
 }
 return null
}
export function eligible(rule,v){
 return (!rule.stock||!v.parts.length)&&(!rule.id||v.id===rule.id)&&(!rule.cars||rule.cars.includes(v.id))
  &&(!rule.awd||!!v.awd)&&(!rule.rear||!v.awd)&&(!rule.limit||v.ps<=rule.limit)&&(!rule.mass||v.mass<=rule.mass)
}
export function choices(book,workshop,e,preferred){
 const current=book.series[e.id]
 if(current)return [previewBuild(current.car,current.parts)]
 if(e.rule.loan&&!ownsCar(workshop,e.rule.id))return [previewBuild(e.rule.id,[])]
 const options=[]
 for(const v of vehicles){
  if(!ownsCar(workshop,v.id))continue
  const ids=installed(workshop[v.id])
  const setup=previewBuild(v.id,ids)
  if(eligible(e.rule,setup))options.push(setup)
  if(ids.length){
   const series=previewBuild(v.id,[])
   if(eligible(e.rule,series))options.push(series)
  }
 }
 return options.sort((a,b)=>Number(b.id===preferred)-Number(a.id===preferred))
}
export function nextEvent(book,licenses,workshop){
 const playable=e=>!requirement(book,licenses,e)&&choices(book,workshop,e).length
 return events.find(e=>book.series[e.id])||events.find(e=>!book.results[e.id]&&playable(e))
  ||events.find(e=>!book.results[e.id])||events.find(e=>book.results[e.id].rank>1&&playable(e))||events[0]
}

// Equal totals are decided by wins, then seconds, etc., then the last race.
export function classifyCup(heats){
 const rows=drivers.map(([name],id)=>{
  const places=heats.map(h=>h.order.indexOf(id))
  const score=places.reduce((n,pos)=>n+points[pos],0)
  return {id,name,score,places,counts:points.map((_,p)=>places.filter(n=>n===p).length)}
 })
 return rows.sort((a,b)=>{
  if(a.score!==b.score)return b.score-a.score
  for(let i=0;i<points.length;i++)if(a.counts[i]!==b.counts[i])return b.counts[i]-a.counts[i]
  return a.places[heats.length-1]-b.places[heats.length-1]
 })
}
const validTime=ms=>Number.isSafeInteger(ms)&&ms>0&&ms<=1e12
function validHeat(h){
 return validTime(h?.ms)&&Array.isArray(h.order)&&h.order.length===drivers.length&&drivers.every((_,i)=>h.order.includes(i))
}
function validBuild(workshop,e,s){
 if(!vehicles.some(v=>v.id===s?.car)||!Array.isArray(s.parts))return false
 if(!ownsCar(workshop,s.car))return !!e.rule.loan&&s.car===e.rule.id&&!s.parts.length
 return s.parts.length<=workshop[s.car].owned.length&&s.parts.every(k=>workshop[s.car].owned.includes(k))
  &&s.parts.reduce(fitted,[]).length===s.parts.length&&eligible(e.rule,previewBuild(s.car,s.parts))
}
export function readCareer(saved,workshop,licenses){
 const book={results:{},series:{}}
 if(!saved)return book
 // Walk in calendar order so a corrupt locked result cannot open later cups.
 for(const e of events){
  if(requirement(book,licenses,e))continue
  const r=saved.results?.[e.id]
  if(validTime(r?.ms)&&Number.isInteger(r.rank)&&r.rank>=1&&r.rank<=drivers.length)book.results[e.id]={rank:r.rank,ms:r.ms}
  const s=saved.series?.[e.id]
  if(e.cup&&Array.isArray(s?.heats)&&s.heats.length>0&&s.heats.length<e.legs.length&&s.heats.every(validHeat)&&validBuild(workshop,e,s)){
   book.series[e.id]={car:s.car,parts:s.parts.slice(),heats:s.heats.map(h=>({order:h.order.slice(),ms:h.ms}))}
  }
 }
 return book
}
export function enter(book,licenses,workshop,e,v){
 if(!v||requirement(book,licenses,e))return null
 const s=book.series[e.id],index=s?.heats.length||0
 const build={car:v.id,parts:v.parts.slice()}
 if(!validBuild(workshop,e,build))return null
 if(s&&(s.car!==build.car||s.parts.join()!==build.parts.join()))return null
 return {event:e,index,leg:e.legs[index],...build}
}
export function finish(book,workshop,entry,heat){
 const {event:e,index,car,parts}=entry
 const series=book.series[e.id]||{car,parts,heats:[]}
 if(entry.done||series.heats.length!==index||!validHeat(heat))return null
 entry.done=true
 series.heats.push(heat)
 const table=classifyCup(series.heats)
 const rank=table.findIndex(row=>row.id===player)+1
 const report={rank,table,bonus:0,extra:0,added:0,next:e.legs[index+1]}
 if(report.next){
  book.series[e.id]=series
  return report
 }
 delete book.series[e.id]
 const ms=series.heats.reduce((sum,h)=>sum+h.ms,0)
 const prev=book.results[e.id]
 if(!prev||rank<prev.rank||rank===prev.rank&&ms<prev.ms)book.results[e.id]={rank,ms}
 report.added=stars(rank)-stars(prev?.rank)
 if(report.added>0)report.bonus=award(workshop,tiers[e.tier].bonus*report.added)
 else report.added=0
 if(e.gift&&rank<=3&&!(prev?.rank<=3)){
  const v=vehicles.find(v=>v.id===e.gift)
  if(ownsCar(workshop,e.gift))report.extra=award(workshop,v.price)
  else {grantCar(workshop,e.gift);report.car=v}
 }
 return report
}
