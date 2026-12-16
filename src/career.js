import {courses,vehicles,previewBuild} from './physics'
import {classes,completed} from './licenses'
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
const v8={label:'V8-Motor',cars:['orsini','falken']}
const leg=(track,laps,level,light)=>({route:courses.find(c=>c.id===track),laps,level,light})
const event=(id,title,cover,rule,legs,gift)=>({id,title,cover,rule,legs,gift,cup:legs.length>1})
export const tiers=[
 {name:'Clubrennen',bonus:500,events:[
  event('C1','Küstendebüt','coast',stock,[leg('costa',1,0,1)]),
  event('C2','Über die Schlucht','bridge',rear,[leg('silver',1,0,1)]),
  event('C3','Pass der Einsteiger','alpine',cap(400),[leg('nero',1,0,2)]),
  event('C4','Clubpokal','sunset',open,[leg('costa',1,0,2),leg('silver',1,0,2)])]},
 {name:'Regionalserie',bonus:800,events:[
  event('B1','Velora Sprint','alpine',model('velora',true),[leg('nero',1,1,1)]),
  event('B2','Stadtlichter','city',cap(450),[leg('tokyo',1,0,1)]),
  event('B3','V8 am Meer','sunset',v8,[leg('costa',2,1,2)]),
  event('B4','Alpenpokal','summit',rear,[leg('silver',1,1,1),leg('nero',1,1,2)],'falken')]},
 {name:'Sportwagen',bonus:1200,events:[
  event('A1','Gipfeljagd','summit',model('falken'),[leg('nero',2,1,1)]),
  event('A2','Sierra Express','bridge',model('orsini'),[leg('silver',2,1,2)]),
  event('A3','Nachtschicht','neon',stock,[leg('tokyo',2,1,3)]),
  event('A4','Pazifikpokal','city',cap(500),[leg('silver',1,1,0),leg('costa',2,1,2),leg('tokyo',2,1,2)],'kairo')]},
 {name:'International',bonus:1500,events:[
  event('I1','Allrad bei Nacht','neon',{label:'Allradantrieb',awd:true},[leg('tokyo',2,2,2)]),
  event('I2','Leichtfüßig am Pass','alpine',{label:'Max. 1.400 kg',mass:1400},[leg('nero',2,2,0)]),
  event('I3','Langer Atem','valley',v8,[leg('silver',3,1,3)]),
  event('I4','Kontinentalpokal','coast',rear,[leg('costa',2,2,1),leg('nero',2,2,2),leg('silver',2,2,0)])]},
 {name:'Elite',bonus:2000,events:[
  event('S1','Mitternachtslauf','city',cap(500),[leg('tokyo',3,2,3)]),
  event('S2','König der Kehren','summit',stock,[leg('nero',3,2,2)]),
  event('S3','Küstenmarathon','sunset',open,[leg('costa',5,2,0)]),
  event('S4','Apex-Weltfinale','valley',open,[leg('silver',3,2,1),leg('nero',3,2,0),leg('tokyo',3,2,3),leg('costa',3,2,2)])]}
]
export const events=tiers.flatMap(({events},tier)=>events.map(e=>Object.assign(e,{tier})))
export const points=[10,8,6,5,4,3,2,1]
export const stars=rank=>!rank?0:rank===1?3:rank<=3?2:1
export const countStars=(book,tier)=>events.reduce((sum,e)=>
 sum+(tier===undefined||e.tier===tier?stars(book.results[e.id]?.rank):0),0)
export const trophies=book=>events.filter(e=>e.cup&&book.results[e.id]?.rank===1).length

export function requirement(book,licenses,e){
 const i=e.tier
 if(i){
  const prev=tiers[i-1],cup=prev.events[3]
  if(!book.results[cup.id])return {target:cup,text:cup.title+' abschließen'}
  if(countStars(book,i-1)<6)return {target:prev.events.find(x=>stars(book.results[x.id]?.rank)<3),text:'6 Sterne in „'+prev.name+'“ holen'}
  if(completed(licenses,i-1)<4)return {school:i-1,text:'Lizenz '+classes[i-1].id+' erwerben'}
 }
 if(e.cup&&countStars(book,i)<4)return {target:tiers[i].events.find(x=>!book.results[x.id])||tiers[i].events[0],text:'4 Sterne in „'+tiers[i].name+'“ holen'}
 return null
}
export function eligible(rule,v){
 return (!rule.stock||!v.parts.length)&&(!rule.id||v.id===rule.id)&&(!rule.cars||rule.cars.includes(v.id))
  &&(!rule.awd||!!v.awd)&&(!rule.rear||(!v.awd&&!v.fwd))&&(!rule.limit||v.ps<=rule.limit)&&(!rule.mass||v.mass<=rule.mass)
}
export function choices(book,workshop,e,preferred){
 const current=book.series[e.id]
 if(current)return [previewBuild(current.car,current.parts)]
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
 return vehicles.some(v=>v.id===s?.car)&&ownsCar(workshop,s.car)&&Array.isArray(s.parts)
  &&s.parts.length<=workshop[s.car].owned.length&&s.parts.every(k=>workshop[s.car].owned.includes(k))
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
