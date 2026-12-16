const {test}=require('node:test')
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{contents:`
 export * from './src/physics'
 export * from './src/tuning'
 export * from './src/race'
 export {Engine,TwinTurbo,Supercharger,beltPressure,beltTorque} from './src/motor'
`,resolveDir:process.cwd()},bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const data={exports:{}}
new Function('module','exports',js)(data,data.exports)
const sim=data.exports
const {parts,part,readWorkshop,changeSetup,installed,prize,award,previewBuild,installBuild}=sim

test('30 verschiedene Teile passen auf alle acht Verbrenner und ändern Fahrwerte',()=>{
 assert.equal(parts.length,30)
 assert.equal(new Set(parts.map(p=>p.id)).size,30)
 for(const stock of sim.vehicles.filter(v=>!v.engine.electric)){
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
 for(const {id} of sim.vehicles.filter(v=>!v.engine.electric)){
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

test('Kairo · bestehender Spielstand, einmaliger Autokauf und fünf eigene Teile',()=>{
 const stock=previewBuild('kairo',[])
 const w=readWorkshop({balance:45000,velora:{owned:['turbo'],setups:[['turbo']]}})
 assert.equal(stock.price,65000)
 assert.equal(w.kairoPurchased,false)
 assert.equal(sim.purchase(w,stock),false)
 assert.equal(changeSetup(w,'kairo','fit','ecu'),false)
 assert.equal(w.balance,45000)
 award(w,20000)
 assert.ok(sim.purchase(w,stock))
 assert.equal(w.balance,0)
 award(w,120000)
 assert.equal(sim.purchase(w,stock),false)
 const buy=sim.catalogue('kairo').filter(p=>p.tile!==undefined)
 assert.deepEqual(buy.map(p=>p.id),['ecu','turbo','intake','headers','diff'])
 for(const p of buy)assert.ok(changeSetup(w,'kairo','fit',p.id))
 assert.equal(w.balance,120000-50100)
 assert.deepEqual(installed(w.velora),['turbo'])
 assert.equal(sim.catalogue('velora').find(p=>p.id==='turbo').price,18500)
 assert.deepEqual(readWorkshop(JSON.parse(JSON.stringify(w))),w)
})

test('Kairo · getrennte Turbinen, Ansprechzeit, Druckabbau und Umluftventil',()=>{
 const v=previewBuild('kairo',[]),p=v.engine
 assert.equal(v.ps,320)
 assert.equal(v.mass,1480)
 assert.deepEqual(p.order,[1,5,3,6,2,4])
 assert.deepEqual(p.banks,[[1,2,3],[4,5,6]])
 const turbo=new sim.TwinTurbo(p.twins)
 const dt=1/120
 const run=(n,rpm,gas)=>{for(let i=0;i<n;i++)turbo.step(dt,rpm,gas,!gas)}
 run(120,1000,1)
 assert.equal(turbo.boost,0)
 run(12,4200,1)
 assert.ok(turbo.boost>0&&turbo.boost<.25)
 assert.ok(turbo.energy[0]>turbo.energy[1])
 run(210,4200,1)
 assert.ok(turbo.boost>.49&&turbo.boost<=.5)
 run(1,4200,0)
 assert.ok(turbo.dump>.49)
 function vent(dump){
  const m=new sim.Engine(p,48000)
  const l=new Float32Array(9600),r=new Float32Array(l.length)
  m.control(4200,0,true,0,turbo.boost,dump)
  m.render(l,r)
  assert.ok(l.every(Number.isFinite)&&r.every(Number.isFinite))
  return l
 }
 assert.notDeepEqual(vent(turbo.dump),vent(0))
 run(100,3000,0)
 assert.ok(turbo.boost<.001&&turbo.dump<.001)
 const extreme=previewBuild('kairo',parts.slice(0,10).map(p=>p.id))
 assert.ok(Math.abs(extreme.ps-900)<3)
 assert.ok(extreme.engine.twins.bar>2&&extreme.engine.twins.cooling>p.twins.cooling)
 assert.equal(p.twins.bar,.5)
})

test('Kairo · variabler Vorderachsantrieb und Entkopplung mit Handbremse',()=>{
 sim.useCourse('tokyo');sim.useVehicle('kairo')
 const drive=(rt,hand=0)=>sim.tick(1/120,{rt,lt:0,stick:0,hand,analog:true})
 const c=sim.car
 function start(parts){
  installBuild('kairo',parts)
  sim.reset()
  const coast=c.split
  for(let i=0;i<35;i++)drive(1)
  assert.ok(c.split>coast&&c.frontDrive>0&&c.rearDrive>0)
  return c.split
 }
 const stock=start([])
 assert.ok(stock<=.45)
 const active=start(['diff'])
 assert.ok(active>stock&&active<=.5)
 drive(1,1)
 assert.equal(c.frontDrive,0)
 sim.reset()
 assert.equal(c.turbo.boost,0)
 installBuild('kairo',[]);sim.useVehicle('velora');sim.reset()
 drive(1)
 assert.equal(c.frontDrive,0)
 assert.equal(c.turbo,null)
 sim.useCourse('costa')
})

test('S92 · Kauf neben Kairo, bestehende Garage, Setups und 8.400-U/min-Limit',()=>{
 const stock=previewBuild('falken',[])
 assert.equal(stock.price,42000)
 assert.equal(stock.ps,425)
 assert.equal(stock.nm,396)
 assert.equal(stock.engine.order.length,8)
 assert.equal(stock.engine.twins,undefined)
 assert.equal(stock.engine.boost,undefined)
 const state=readWorkshop({kairoPurchased:true,kairo:{owned:['diff'],setups:[['diff']]}})
 assert.equal(sim.ownsCar(state,'falken'),false)
 assert.equal(changeSetup(state,'falken','fit','diff'),false)
 assert.ok(sim.purchase(state,stock))
 assert.equal(state.balance,3000)
 assert.ok(sim.ownsCar(state,'kairo')&&sim.ownsCar(state,'falken'))
 assert.deepEqual(installed(state.kairo),['diff'])
 award(state,50000)
 assert.equal(sim.purchase(state,stock),false)
 assert.ok(changeSetup(state,'falken','fit','ecu'))
 assert.equal(state.balance,48800)
 const tuned=previewBuild('falken',installed(state.falken))
 assert.equal(tuned.engine.limit,8400)
 assert.ok(tuned.ps>stock.ps&&tuned.up<8400)
 assert.deepEqual(readWorkshop(JSON.parse(JSON.stringify(state))),state)
 const newbie=readWorkshop()
 assert.ok(sim.purchase(newbie,stock))
 assert.ok(!sim.ownsCar(newbie,'kairo'))
})

test('Seven · alter Spielstand, eigener R4, unabhängige Teile und drei Setups',()=>{
 const v=previewBuild('briston',[])
 const w=readWorkshop({kairoPurchased:true,falkenPurchased:true,velora:{owned:['turbo'],setups:[['turbo']]}})
 assert.equal(sim.ownsCar(w,v.id),false)
 assert.ok(!changeSetup(w,v.id,'fit','ecu'))
 const lowered=previewBuild('briston',['springs']),adjustable=previewBuild('briston',['coilovers'])
 assert.ok(adjustable.roll<lowered.roll&&lowered.roll<v.roll)
 assert.ok(adjustable.transfer<lowered.transfer&&lowered.transfer<v.transfer)
 assert.equal(v.mass,565)
 assert.equal(v.ps,221)
 assert.equal(v.nm,202)
 assert.deepEqual(v.engine.order,[1,3,4,2])
 assert.equal(v.engine.limit,8600)
 assert.ok(sim.purchase(w,v))
 assert.ok(!sim.purchase(w,v))
 assert.equal(w.balance,7500)
 assert.ok(changeSetup(w,v.id,'select',2))
 assert.ok(changeSetup(w,v.id,'fit','headers'))
 const loaded=readWorkshop(JSON.parse(JSON.stringify(w)))
 assert.deepEqual(installed(loaded.briston),['headers'])
 assert.deepEqual(installed(loaded.velora),['turbo'])
 assert.equal(loaded.briston.setups[0].length,0)
 assert.ok(loaded.falkenPurchased&&loaded.kairoPurchased&&loaded.bristonPurchased)
 const tuned=previewBuild(v.id,['headers','ecu','carbon'])
 assert.equal(tuned.mass,543)
 assert.equal(tuned.engine.limit,8600)
 assert.deepEqual(tuned.engine.headersMM,[540,540,540,540])
 assert.ok(tuned.ps>v.ps)
})

test('Akari · Kauf, Wankel-Teile und Drehzahllimit über alle drei Setups',()=>{
 const stock=previewBuild('akari',[])
 assert.deepEqual([stock.mass,stock.ps,stock.nm],[1090,290,222])
 assert.equal(stock.engine.limit,9500)
 assert.equal(stock.centreHeight,.385)
 const save=readWorkshop({bristonPurchased:true,briston:{owned:['head'],setups:[['head']]}})
 assert.equal(sim.ownsCar(save,'akari'),false)
 assert.ok(sim.purchase(save,stock))
 assert.equal(save.balance,1000)
 assert.equal(sim.purchase(save,stock),false)
 const list=sim.catalogue('akari')
 assert.equal(list.length,30)
 assert.equal(list.filter(o=>o.rotorTile!==undefined).length,5)
 assert.ok(list.every(o=>!/Kolben|Nockenwelle|Zylinderkopf/i.test(o.name)))
 save.balance=75000
 assert.ok(changeSetup(save,'akari','select',1))
 for(const id of ['pistons','ecu','cams','head','headers'])assert.ok(changeSetup(save,'akari','fit',id))
 const loaded=readWorkshop(JSON.parse(JSON.stringify(save)))
 assert.deepEqual(installed(loaded.briston),['head'])
 const tuned=previewBuild('akari',installed(loaded.akari))
 assert.equal(tuned.engine.limit,9500)
 assert.ok(tuned.ps>stock.ps&&tuned.nm>stock.nm)
 assert.ok(tuned.engine.inlet.open<stock.engine.inlet.open)
 assert.ok(tuned.engine.outlet.areaMM2>stock.engine.outlet.areaMM2)
 assert.deepEqual(tuned.engine.headersMM,[630,630])
 assert.deepEqual(loaded.akari.setups[0],[])
 assert.deepEqual(loaded.akari.setups[2],[])
})

test('Veloce · Kauf, aktive Anbauteile und Schaltzeiten bleiben pro Setup getrennt',()=>{
 const stock=previewBuild('veloce',[])
 assert.deepEqual([stock.mass,stock.ps,stock.nm],[1280,633,540])
 assert.deepEqual([stock.shiftUp,stock.shiftDown,stock.engine.limit],[.055,.07,9200])
 assert.ok(Math.abs(stock.load-.42)<.001)
 const old={akariPurchased:true,akari:{owned:['head'],setups:[['head']]}}
 const save=readWorkshop(old)
 assert.equal(sim.purchase(save,stock),false)
 save.balance=213000
 assert.ok(sim.purchase(save,stock))
 assert.equal(save.balance,65000)
 assert.equal(sim.purchase(save,stock),false)
 assert.ok(changeSetup(save,'veloce','select',2))
 for(const id of ['wing','clutch','carbon','headers'])assert.ok(changeSetup(save,'veloce','fit',id))
 const loaded=readWorkshop(JSON.parse(JSON.stringify(save)))
 assert.ok(sim.ownsCar(loaded,'akari')&&sim.ownsCar(loaded,'veloce'))
 assert.deepEqual(installed(loaded.akari),['head'])
 const tuned=previewBuild('veloce',installed(loaded.veloce))
 assert.equal(previewBuild('veloce',['carbon']).mass,1244)
 assert.deepEqual([tuned.shiftUp,tuned.shiftDown,tuned.mass],[.035,.049,1244+3])
 assert.ok(tuned.activeAero.wingArea>stock.activeAero.wingArea)
 assert.deepEqual(tuned.engine.headersMM,Array(10).fill(510))
 assert.deepEqual(loaded.veloce.setups.slice(0,2),[[],[]])
})

test('Venom · Kauf, getrennte Setups, Ladeluftkühlung und Übersetzung am Riemen',()=>{
 const stock=previewBuild('venom',[])
 assert.deepEqual([stock.mass,stock.ps,stock.nm],[1820,876,1020])
 assert.equal(stock.engine.limit,6600)
 const save=readWorkshop({velocePurchased:true,balance:132000})
 assert.equal(sim.ownsCar(save,'venom'),false)
 assert.ok(sim.purchase(save,stock))
 assert.equal(save.balance,50000)
 assert.equal(sim.purchase(save,stock),false)
 assert.ok(changeSetup(save,'venom','select',1))
 for(const id of ['turbo','intake','headers'])assert.ok(changeSetup(save,'venom','fit',id))
 const loaded=readWorkshop(JSON.parse(JSON.stringify(save)))
 assert.ok(sim.ownsCar(loaded,'veloce')&&sim.ownsCar(loaded,'venom'))
 assert.deepEqual(loaded.venom.setups[0],[])
 const list=sim.catalogue('venom')
 assert.equal(list.length,30)
 assert.deepEqual(list.filter(p=>p.venomTile!=null).map(p=>p.venomTile),[0,1,2,3,4])
 const tuned=previewBuild('venom',installed(loaded.venom))
 assert.equal(stock.engine.blower.ratio,2.36)
 assert.equal(tuned.engine.blower.ratio,2.69)
 assert.ok(tuned.engine.blower.cooling>stock.engine.blower.cooling)
 assert.ok(tuned.ps>stock.ps&&tuned.nm>stock.nm)
 assert.deepEqual(tuned.engine.headersMM,Array(8).fill(780))
})

test('Venom · mechanischer Antrieb, Bypass und zwei getrennte Abgasstränge',()=>{
 const p=previewBuild('venom',[]).engine
 const b=new sim.Supercharger(p)
 const full=sim.beltPressure(p,3600,1)
 assert.ok(full>.7&&full<.9&&full>sim.beltPressure(p,1200,1))
 b.step(1/120,3600,1,false)
 assert.ok(b.boost>0&&b.boost<full)
 for(let i=0;i<60;i++)b.step(1/120,3600,1,false)
 assert.ok(Math.abs(b.boost-full)<1e-5)
 assert.equal(b.rpm,3600*p.blower.ratio)
 assert.ok(b.loss>90&&b.loss>sim.beltTorque(p.blower,3600,0))
 for(let i=0;i<10;i++)b.step(1/120,3600,0,false)
 assert.ok(b.boost<.01&&b.loss<10&&b.rpm===3600*p.blower.ratio)
 for(const fs of [44100,48000]){
  const m=new sim.Engine(p,fs),l=new Float32Array(fs/5),r=new Float32Array(fs/5)
  m.control(3600,1,false,0,full)
  m.render(l,r)
  assert.ok(m.rightBank&&m.rear!==m.rightBank)
  assert.ok(l.every(Number.isFinite)&&r.every(Number.isFinite))
  assert.ok(l.some((v,i)=>Math.abs(v-r[i])>.001))
 }
})

test('Luma E · altes Profil, Kauf und drei unabhängige Setups',()=>{
 const w=readWorkshop({velora:{owned:['turbo'],setups:[['turbo']]}})
 const car=previewBuild('luma',[])
 assert.deepEqual([car.ps,car.nm],[136,245])
 assert.deepEqual(installed(w.velora),['turbo'])
 assert.equal(sim.ownsCar(w,'luma'),false)
 assert.ok(sim.purchase(w,car))
 assert.equal(sim.purchase(w,car),false)
 assert.equal(w.balance,21000)
 assert.ok(changeSetup(w,'luma','select',1))
 assert.ok(changeSetup(w,'luma','fit','ecu'))
 assert.equal(changeSetup(w,'luma','fit','turbo'),false)
 const loaded=readWorkshop(JSON.parse(JSON.stringify(w)))
 assert.deepEqual(loaded.luma.setups,[[],['ecu'],[]])
 const tuned=previewBuild('luma',installed(loaded.luma))
 assert.deepEqual([tuned.ps,tuned.nm],[156,265])
 assert.equal(sim.catalogue('luma').length,15)
 for(const p of sim.catalogue('luma')){
  const {parts,...build}=previewBuild('luma',[p.id])
  const {parts:empty,...stock}=car
  assert.notDeepEqual(build,stock,p.name)
 }
})
