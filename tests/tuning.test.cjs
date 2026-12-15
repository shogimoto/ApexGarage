const {test}=require('node:test')
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{contents:`
 export * from './src/physics'
 export * from './src/tuning'
 export * from './src/race'
 export {Engine} from './src/motor'
`,resolveDir:process.cwd()},bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const data={exports:{}}
new Function('module','exports',js)(data,data.exports)
const sim=data.exports
const {parts,part,readWorkshop,changeSetup,installed,prize,award,previewBuild,installBuild}=sim

test('30 verschiedene Teile passen auf beide Fahrzeuge und ändern Fahrwerte',()=>{
 assert.equal(parts.length,30)
 assert.equal(new Set(parts.map(p=>p.id)).size,30)
 for(const stock of sim.vehicles){
  const before=JSON.stringify(stock)
  const {id}=stock
  const values=new Set()
  for(const p of parts){
   const {parts:ids,...tuned}=previewBuild(id,[p.id])
   const {parts:blank,...baseline}=stock
   assert.deepEqual(ids,[p.id])
   assert.notDeepEqual(tuned,baseline,p.name)
   assert.ok(tuned.mass>0&&tuned.dyno.flat().every(Number.isFinite))
   if(p.group<2)assert.notDeepEqual(tuned.dyno,stock.dyno)
   values.add(JSON.stringify(tuned))
  }
  assert.equal(values.size,30)
  assert.equal(JSON.stringify(stock),before)
 }
})

test('Kauf, Ausbauen, Wiedereinbau und freie Setups sind fahrzeuggebunden',()=>{
 const w=readWorkshop()
 const set=(op,key)=>changeSetup(w,'velora',op,key)
 assert.equal(w.balance,45000)
 assert.ok(set('fit','rain'))
 const balance=w.balance
 assert.ok(set('remove','rain'))
 assert.ok(set('fit','rain'))
 assert.ok(set('select',1))
 assert.deepEqual(installed(w.velora),[])
 assert.ok(set('fit','rain'))
 assert.equal(w.balance,balance)
 assert.ok(set('fit','slick'))
 assert.deepEqual(installed(w.velora),['slick'])
 assert.deepEqual(w.velora.setups[0],['rain'])
 assert.ok(set('reset'))
 assert.equal(w.velora.owned.length,2)
 assert.deepEqual(w.orsini.owned,[])
 assert.deepEqual(readWorkshop(JSON.parse(JSON.stringify(w))),w)
 w.balance=part('turbo').price-1
 const before=JSON.stringify(w)
 assert.equal(set('fit','turbo'),false)
 assert.equal(set('fit','invalid'),false)
 assert.equal(set('select',-1),false)
 assert.equal(JSON.stringify(w),before)
})

test('Alternativen schließen einander aus und defekte Speicherstände bleiben spielbar',()=>{
 const w=readWorkshop({balance:-3,velora:{active:29,owned:['rain','slick','x','rain'],setups:[['rain','slick','ecu','x']]}})
 assert.equal(w.balance,45000)
 assert.deepEqual(installed(w.velora),['slick'])
 w.balance=2000000
 for(const p of parts)assert.ok(changeSetup(w,'velora','fit',p.id))
 const all=installed(w.velora)
 assert.equal(all.length,26)
 assert.ok(!all.includes('short')&&!all.includes('springs')&&!all.includes('slick'))
 assert.equal(w.velora.owned.length,30)
 assert.equal(new Set(all.map(id=>part(id).slot)).size,26)
})

test('Prämien hängen von Strecke, Runden, Klasse und Ergebnis ab, Probefahrten bleiben neutral',()=>{
 const w=readWorkshop(),r={level:1,laps:1,me:{rank:1}}
 const cash=()=>prize(r,2530)
 const win=cash()
 assert.ok(prize(r,4200)>win)
 r.me.rank=8
 assert.ok(win>cash()&&cash()>0)
 r.me.rank=1;r.level=2
 assert.ok(cash()>win)
 r.laps=3
 assert.ok(cash()>win*3)
 r.trial=true
 assert.equal(award(w,cash()),1700)
 r.test=true
 assert.equal(cash(),0)
 assert.equal(w.balance,46700)
})

test('Tuning wirkt auf Beschleunigung, Bremsweg, Nasshaftung und Motorakustik',()=>{
 const h=1/120
 const run=(rt,lt)=>sim.tick(h,{rt,lt,stick:0,hand:0,analog:true})
 for(const {id} of sim.vehicles){
   sim.useVehicle(id)
   function sprint(ids){
     installBuild(id,ids);sim.reset(0)
     let t=0
     while(sim.car.u<100/3.6&&t<12){run(1,0);t+=h}
     return t
   }
   function brake(ids){
     installBuild(id,ids);sim.reset(0);sim.car.u=100/3.6;sim.car.gear=3
     for(let i=0;i<600&&sim.car.u>.1;i++)run(0,1)
     return sim.car.s
   }
   sim.useCourse('costa')
   const normal=sprint([]),upgraded=sprint(['turbo','diff','clutch','carbon','slick'])
   assert.ok(upgraded<normal-.3)
   assert.ok(brake(['pads','ceramic'])<brake([])-1)
   assert.ok(brake(['slick'])<brake(['rain']))
   sim.useCourse('tokyo')
   assert.ok(brake(['rain'])<brake(['slick']))
   const samples=ids=>{
    const v=previewBuild(id,ids)
    const motor=new sim.Engine(v.engine,48000)
    const left=new Float32Array(14400),right=new Float32Array(14400)
    motor.control(5250,.91,false,0)
    motor.render(left,right)
    assert.ok(left.every(Number.isFinite)&&right.every(Number.isFinite))
    return left
   }
   assert.notDeepEqual(samples([]),samples(['headers','exhaust']))
   assert.ok(samples(parts.slice(0,10).map(p=>p.id)).some(x=>Math.abs(x)>.01))
   installBuild(id,[])
 }
})
