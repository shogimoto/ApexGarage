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
const {events,enter,finish,classifyCup,nextEvent,requirement,readCareer,countStars,trophies,choices,player,
 readWorkshop,ownsCar,readLicenses,exams,previewBuild,changeSetup}=data.exports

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

test('Karriere · 20 Veranstaltungen und 29 Läufe sind von der Startgarage aus erreichbar',()=>{
 const s=fresh()
 assert.equal(events.length,20)
 assert.equal(new Set(events.map(e=>e.id)).size,20)
 assert.equal(events.flatMap(e=>e.legs).length,29)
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
 assert.equal(countStars(s.b),60)
 assert.equal(trophies(s.b),5)
 assert.equal(s.w.balance,45000+12*(500+800+1200+1500+2000))
 assert.ok(ownsCar(s.w,'kairo')&&ownsCar(s.w,'falken'))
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

test('Luma E · Frontantrieb erfüllt weder Heck- noch Allradpflicht',()=>{
 const v=previewBuild('luma',[])
 assert.equal(data.exports.eligible({rear:true},v),false)
 assert.equal(data.exports.eligible({awd:true},v),false)
 assert.equal(data.exports.eligible({stock:true,limit:150},v),true)
})
