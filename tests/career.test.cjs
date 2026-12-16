const {test}=require('node:test')
const assert=require('node:assert/strict')
const path=require('node:path')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{
 contents:"export * from './career'; export * from './licenses'; export * from './tuning'; export * from './physics'; export {player} from './race'",
 resolveDir:path.resolve(__dirname,'../src')
},bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const data={exports:{}}
new Function('module','exports',js)(data,data.exports)
const {events,tiers,enter,finish,classifyCup,nextEvent,requirement,readCareer,countStars,maxStars,trophies,cupCount,choices,player,
 readWorkshop,ownsCar,readLicenses,exams,previewBuild,changeSetup,courses,grantCar}=data.exports

const all=readLicenses(Object.fromEntries(exams.map(t=>[t.code,t.marks[0]])))
const event=id=>events.find(e=>e.id===id)
const fresh=()=>({w:readWorkshop(),b:readCareer()})
function heat(rank,ms=98452){
 const order=[0,1,2,3,4,6,7]
 order.splice(rank-1,0,player)
 return {order,ms}
}
function play({w,b},id,rank=1,ms){
 const e=event(id)
 const choice=choices(b,w,e)[0]
 assert.ok(choice,id+' has a car')
 const entry=enter(b,all,w,e,choice)
 assert.ok(entry,id+' is unlocked')
 const score=finish(b,w,entry,heat(rank,ms))
 assert.equal(finish(b,w,entry,heat(rank,ms)),null,'no duplicate payment')
 return score
}

test('Karriere · 25 Veranstaltungen und 35 Läufe sind von der Startgarage aus erreichbar',()=>{
 const s=fresh()
 assert.equal(events.length,25)
 assert.equal(new Set(events.map(e=>e.id)).size,25)
 const legs=events.flatMap(e=>e.legs)
 assert.equal(legs.length,35)
 assert.deepEqual(new Set(legs.map(l=>l.route)),new Set(courses))
 for(const e of events){
  assert.equal(nextEvent(s.b,all,s.w),e)
  for(const leg of e.legs){
   assert.ok(leg.route?.length>2000&&[1,2,3,5].includes(leg.laps))
   assert.ok([0,1,2].includes(leg.level)&&[0,1,2,3].includes(leg.light))
   assert.equal(play(s,e.id).rank,1)
   const loaded=readCareer(JSON.parse(JSON.stringify(s.b)),s.w,all)
   assert.deepEqual(loaded,s.b)
   s.b=loaded
  }
  assert.equal(s.b.results[e.id].rank,1)
 }
 assert.equal(maxStars(),75)
 assert.equal(countStars(s.b),maxStars())
 assert.equal(cupCount,6)
 assert.equal(trophies(s.b),cupCount)
 for(const i of tiers.keys())assert.equal(countStars(s.b,i),maxStars(i))
 assert.equal(s.w.balance,45000+15*(500+800+1200+1500+2000))
 assert.ok(ownsCar(s.w,'kairo')&&ownsCar(s.w,'falken'))
})

// Alle Veranstaltungen des bisherigen Kalenders, ohne die neuen Rennen.
function veteran(){
 const w=readWorkshop({balance:0,falkenPurchased:true,kairoPurchased:true})
 const results={}
 for(const prefix of 'CBAIS')for(let n=1;n<=4;n++)results[prefix+n]={rank:1,ms:100000+n}
 return {w,b:readCareer({results},w,all)}
}
test('Karriere · 60 bisherige Sterne und der vierte Lauf des Weltfinales bleiben erhalten',()=>{
 const s=veteran()
 assert.equal(countStars(s.b),60)
 assert.equal(trophies(s.b),5)
 assert.equal(nextEvent(s.b,all,s.w).id,'C5')
 const saved={...s.b,series:{S4:{car:'orsini',parts:[],heats:[heat(2),heat(1),heat(1)]}}}
 s.b=readCareer(saved,s.w,all)
 assert.deepEqual(s.b,saved)
 const e=nextEvent(s.b,all,s.w)
 const entry=enter(s.b,all,s.w,e,choices(s.b,s.w,e)[0])
 assert.equal(e.id,'S4')
 assert.equal(entry.leg.route.id,'costa')
 assert.equal(entry.index,3)
 assert.equal(finish(s.b,s.w,entry,heat(1)).bonus,0)
 assert.equal(s.w.balance,0)
 assert.deepEqual(s.b.results.S4,{rank:1,ms:100004})
})

test('Karriere · beide Elitepokale öffnen bei vier Sternen und speichern getrennte Zwischenstände',()=>{
 const s=veteran()
 for(const id of ['S1','S2','S3','S4'])delete s.b.results[id]
 play(s,'S1')
 for(const id of ['S4','S5'])assert.equal(requirement(s.b,all,event(id)).target.id,'S2')
 play(s,'S2',6)
 play(s,'S4',2)
 play(s,'S5')
 const saved=JSON.parse(JSON.stringify(s.b))
 grantCar(s.w,'veloce')
 s.w.balance=50000
 assert.ok(changeSetup(s.w,'veloce','fit','turbo'))
 s.b=readCareer(saved,s.w,all)
 assert.deepEqual(s.b,saved)
 assert.deepEqual(choices(s.b,s.w,event('S5')).map(v=>v.parts),[[]])
 assert.equal(enter(s.b,all,s.w,event('S5'),previewBuild('veloce',['turbo'])),null)
 play(s,'S5')
 assert.deepEqual(s.b.series,{S4:saved.series.S4})
 assert.deepEqual(s.w.veloce.setups[0],['turbo'])
 assert.equal(nextEvent(s.b,all,s.w).id,'S4')
})

test('Karriere · Canyon-Sterne öffnen den Clubpokal, nur dessen Abschluss zählt für den Aufstieg',()=>{
 const s=fresh()
 assert.deepEqual(choices(s.b,s.w,event('C5')).map(v=>v.id),['velora','orsini'])
 play(s,'C1');play(s,'C5')
 assert.equal(requirement(s.b,all,event('B1')).target.id,'C4')
 play(s,'C4')
 s.b=readCareer(s.b,s.w,all)
 assert.ok(s.b.series.C4)
 play(s,'C4')
 assert.equal(requirement(readCareer(s.b,s.w,all),all,event('B1')),null)
})

test('Karriere · Leihwagen sind auf ihren Einsatz und auf Serienteile beschränkt',()=>{
 const s=veteran()
 for(const [id,car,route] of [['B5','briston','nero'],['A5','akari','tokyo'],['I5','venom','canyon'],['S5','veloce','silver']]){
  const e=event(id),options=choices(s.b,s.w,e)
  assert.deepEqual(options.map(v=>[v.id,v.parts]),[[car,[]]])
  assert.equal(enter(s.b,all,s.w,e,options[0]).leg.route.id,route)
  assert.equal(enter(s.b,all,s.w,e,previewBuild(car,['turbo'])),null)
  assert.equal(enter(s.b,all,s.w,e,previewBuild('velora',[])),null)
  assert.equal(enter(s.b,all,s.w,event('S3'),options[0]),null)
  play(s,id)
  assert.equal(ownsCar(s.w,car),false)
 }
 grantCar(s.w,'venom')
 for(const id of ['B3','I3'])assert.deepEqual(choices(s.b,s.w,event(id)).map(v=>v.id),['orsini','falken'])
})

test('Karriere · Westpokal behält Leihwagen oder eigenes Setup über beide Läufe',()=>{
 const e=event('S5')
 for(const owned of [false,true]){
  const s=veteran()
  if(owned){
   grantCar(s.w,'veloce');s.w.balance=50000
   assert.ok(changeSetup(s.w,'veloce','fit','turbo'))
  }
  const {w,b}=s,balance=w.balance
  assert.equal(play(s,'S5').next.route.id,'canyon')
  assert.equal(w.balance,balance)
  const parts=owned?['turbo']:[]
  assert.deepEqual(b.series.S5.parts,parts)
  w.veloce.active=1
  s.b=readCareer(b,w,all)
  assert.deepEqual(choices(s.b,w,e).map(v=>v.parts),[parts])
  const bad={...b,series:{S5:{...b.series.S5,car:'venom'}}}
  assert.deepEqual(readCareer(bad,w,all).series,{})
  if(!owned){
   const tuned={...b,series:{S5:{...b.series.S5,parts:['turbo']}}}
   assert.deepEqual(readCareer(tuned,w,all).series,{})
  }
  assert.equal(play(s,'S5').bonus,6000)
  assert.equal(ownsCar(w,'veloce'),owned)
  assert.equal(trophies(s.b),6)
  assert.deepEqual(w.veloce.setups[1],[])
 }
})

test('Karriere · vier Sterne, Abschluss, sechs Sterne und Lizenz sind getrennte Hürden',()=>{
 const s=fresh(),{w,b}=s,v=previewBuild('velora',[])
 play(s,'C1')
 assert.equal(enter(b,{},w,event('C4'),v),null)
 play(s,'C2',7)
 assert.ok(enter(b,{},w,event('C4'),v))
 assert.equal(enter(b,all,w,event('B1'),v),null)
 play(s,'C4',7);play(s,'C4',6)
 assert.equal(countStars(b),5)
 assert.equal(enter(b,all,w,event('B1'),v),null)
 play(s,'C3',5)
 assert.equal(requirement(b,{},event('B1')).school,0)
 assert.equal(enter(b,{},w,event('B1'),v),null)
 assert.ok(enter(b,all,w,event('B1'),v))
})

test('Karriere · Sterne zählen nur einmal und bei gleichem Rang bleibt die kürzere Zeit',()=>{
 const s=fresh()
 assert.equal(play(s,'C1',6).bonus,500)
 assert.equal(play(s,'C1',3).bonus,500)
 assert.equal(play(s,'C1',2,95000).bonus,0)
 assert.equal(play(s,'C1',2,98000).bonus,0)
 assert.equal(play(s,'C1',7,90000).bonus,0)
 assert.deepEqual(s.b.results.C1,{rank:2,ms:95000})
 assert.equal(play(s,'C1',1).bonus,500)
 assert.equal(s.w.balance,46500)
 assert.equal(countStars(s.b),3)
})

test('Karriere · Preisauto oder Kaufpreis beim ersten Gesamtpodium, auch nach Neustart',()=>{
 for(const owned of [false,true]){
  const s=fresh()
  s.w.falkenPurchased=owned
  for(const id of ['C1','C2','C4','C4','B1','B2'])play(s,id)
  play(s,'B4',4);play(s,'B4',4)
  assert.equal(ownsCar(s.w,'falken'),owned)
  play(s,'B4',3)
  const result=play(s,'B4',3)
  assert.equal(result.car?.id,owned?undefined:'falken')
  assert.equal(result.extra,owned?42000:0)
  s.w=readWorkshop(s.w);s.b=readCareer(s.b,s.w,all)
  assert.equal(ownsCar(s.w,'falken'),true)
  const balance=s.w.balance
  play(s,'B4');play(s,'B4')
  assert.equal(s.w.balance-balance,800)
 }
})

test('Karriere · Zulassung, unveränderte Garage und festes Auto nach Setupwechsel',()=>{
 const s=fresh(),{w,b}=s
 assert.equal(changeSetup(w,'velora','fit','turbo'),true)
 const tuned=previewBuild('velora',['turbo'])
 assert.equal(enter(b,all,w,event('C1'),tuned),null)
 assert.equal(enter(b,all,w,event('C3'),tuned),null)
 assert.equal(enter(b,all,w,event('C1'),previewBuild('falken',[])),null)
 assert.equal(choices(b,w,event('I1')).length,0)
 assert.deepEqual(choices(b,w,event('C3'))[0].parts,[])
 assert.deepEqual(w.velora.setups[0],['turbo'])
 play(s,'C1');play(s,'C2');play(s,'C4')
 assert.deepEqual(b.series.C4.parts,['turbo'])
 w.velora.active=1
 const loaded=readCareer(b,w,all)
 assert.deepEqual(choices(loaded,w,event('C4'),'orsini').map(v=>v.ps),[tuned.ps])
 assert.equal(enter(loaded,all,w,event('C4'),previewBuild('velora',[])),null)
 assert.equal(enter(loaded,all,w,event('C4'),previewBuild('orsini',[])),null)
 assert.deepEqual(w.velora.setups[1],[])
})

test('Karriere · unvollständige Spielstände und beschädigte Meisterschaften',()=>{
 const s=fresh(),{w,b}=s
 assert.deepEqual(readCareer(undefined,w,{}),{results:{},series:{}})
 play(s,'C1');play(s,'C2');play(s,'C4')
 for(const damage of [
  {parts:['turbo']},{car:'kairo'},{car:'__proto__'},{heats:[]},{heats:[heat(1),heat(2)]},
  {heats:[{ms:70000,order:[5,5,0,2,3,4,6,7]}]},{heats:[heat(1,Infinity)]}
 ]){
  assert.deepEqual(readCareer({...b,series:{C4:{...b.series.C4,...damage}}},w,all).series,{})
 }
 assert.deepEqual(readCareer({results:{C1:{rank:9,ms:1},C4:{rank:1,ms:90000},S4:{rank:1,ms:89000}}},w,all),fresh().b)
})
test('Karriere · Punktgleichheit nach Siegen, dann nach dem letzten Lauf auflösen',()=>{
 const rows=classifyCup([heat(1),{order:[2,0,5,1,3,4,6,7]}])
 assert.equal(rows[0].id,player)
 assert.equal(rows[0].score,16)
 assert.equal(rows[1].score,16)
 assert.equal(classifyCup([heat(1),heat(2)])[0].id,0)
 assert.equal(classifyCup([heat(2),heat(1)])[0].id,player)
})
