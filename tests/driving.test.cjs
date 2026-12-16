const assert = require('node:assert/strict')
const { test, before } = require('node:test')
const { buildSync } = require('esbuild')
const path = require('node:path')

// Bundle the actual game modules once, without starting a browser or an audio device.
let sim
before(async () => {
  const bundle = buildSync({
    stdin: {
      contents: "export * from './race.js'; export {wake,updateWake} from './drift.js'; export * from './physics.js'; export {Engine} from './motor.js'",
      resolveDir: path.resolve(__dirname, '../src')
    },
    bundle: true, platform: 'node', format: 'esm', write: false
  }).outputFiles[0].contents
  sim = await import('data:text/javascript;base64,' + Buffer.from(bundle).toString('base64'))
})

const fullThrottle = { rt: 1, lt: 0, hand: 0, stick: 0, analog: true }
const dt = 1 / 120
const angle = a => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x))

function run(input, seconds) {
  for (let i = 0; i < Math.round(seconds / dt); ++i) sim.simulateRace(dt, input)
}

// Deterministic driver with a look-ahead target near the centreline.
function steer() {
  const { car, at } = sim
  const p = at(car.s + 8 + car.u * .4)
  const error = angle(Math.atan2(p.x - car.x, car.z - p.z) - car.yaw)
  const curve = angle(at(car.s + 34).a - at(car.s + 8).a) / 26
  const target = Math.min(43, Math.sqrt(8 / Math.max(.0001, Math.abs(curve))))
  return {
    ...fullThrottle, stick: clamp(error * 5, -1), rt: clamp((target - car.u) * .7),
    lt: clamp((car.u - target) * .5)
  }
}

for (const [id, units] of [['velora', 6], ['orsini', 8], ['kairo', 6], ['falken', 8], ['briston', 4], ['akari', 2], ['veloce', 10], ['venom', 8]]) {
  test(id + ' · Motorprofil, Beschleunigung und Audio', () => {
    sim.useVehicle(id)
    sim.prepare(true)
    const { car, engineProfile, vehicle } = sim
    assert.equal(vehicle.id, id)
    assert.equal(engineProfile.order.length, units)
    assert.equal(car.rpm, engineProfile.idle)
    assert.equal(sim.race.rivals.length, 0)
    run(fullThrottle, 5)
    assert.ok(car.u * 3.6 > 100)
    assert.ok(car.gear > 1)
    const engine = new sim.Engine(engineProfile, 48000)
    const left = new Float32Array(512), right = new Float32Array(512)
    let energy = 0
    for (let rpm = 900; rpm < engineProfile.limit; rpm += 50) {
      engine.control(rpm, .72, false, 0)
      engine.render(left, right)
      for (let i = 0; i < left.length; i++) energy += left[i] ** 2 + right[i] ** 2
    }
    assert.ok(Number.isFinite(energy) && energy > 0)
  })

  test(id + ' · Startampel, sieben KI-Gegner und Zielwertung', () => {
    sim.useVehicle(id)
    sim.prepare(false, 1, 1)
    const { race } = sim
    assert.equal(race.rivals.length, 7)
    assert.equal(race.me.rank, 6)
    const initial = race.me.dist
    sim.launch()
    run(fullThrottle, 3)
    assert.equal(race.signal, 5)
    assert.equal(sim.car.inlet, fullThrottle.rt)
    if(id==='venom'){
      assert.ok(sim.car.blower.boost>.7)
      assert.equal(sim.car.blower.rpm,sim.car.rpm*sim.engineProfile.blower.ratio)
      assert.equal(sim.car.wheelSlip,0)
    }
    assert.equal(race.me.dist, initial)
    run(fullThrottle, .65)
    assert.equal(race.signal, 6)
    for (let i = 0; i < 180 * 60 && race.phase !== 'finish'; i++) run(steer(), 1 / 60)
    assert.equal(race.phase, 'finish')
    assert.equal(race.me.times.length, 1)
    assert.equal(race.me.rank, 1 + race.rivals.filter(b => b.finished !== null && b.finished < race.me.finished).length)
    assert.equal(race.events.filter(e => e.kind === 'finish').length, 1)
  })
}

test('Zurücksetzen und Rückwärtsfahrt zählen keine zusätzliche Runde', () => {
  sim.useVehicle('velora')
  sim.prepare(true)
  run(fullThrottle, 3.55)
  assert.equal(sim.race.me.next, sim.length)
  sim.recoverCar()
  run({ ...fullThrottle, lt: 1, rt: 0 }, 4)
  assert.ok(sim.race.me.dist < 0)
  run(fullThrottle, 5)
  assert.ok(sim.race.me.dist > 0)
  assert.equal(sim.race.me.times.length, 0)
  assert.equal(sim.race.me.next, sim.length)
})

for (const [id,name,metres,height,tunnels] of [
  ['nero','Passo Nero',4234,145,2], ['tokyo','Neo Tokyo',3793,28,1],
  ['silver','Silver Valley',5774,94,1], ['canyon','Red Canyon',4800,95,0],
  ['wald','Schwarzwaldring',6800,185,0]
]) test(name+' · Höhenprofil, neun Fahrzeuge, Tunnel und Wechsel zurück', () => {
  const coast=sim.length
  sim.useCourse(id)
  assert.ok(Math.abs(sim.length-metres)<1)
  assert.ok(Math.abs(Math.max(...sim.track.map(p=>p.y))-height)<.001)
  assert.equal(sim.track.length,sim.N)
  assert.equal(sim.at(0).z,sim.at(sim.length).z)
  for(const carId of ['velora','orsini','kairo','falken','briston','akari','veloce','venom','luma']){
    sim.useVehicle(carId)
    sim.prepare(false,1,1)
    sim.launch()
    const {race}=sim
    const visited=new Set()
    run(fullThrottle,3.65)
    for(let i=0;i<(carId==='luma'&&id==='wald'?320:240)*60 && race.phase!=='finish';i++){
      run(steer(),1/60)
      for(const t of sim.course.tunnels)if(sim.car.s>t.start&&sim.car.s<t.end)visited.add(t.name)
      assert.ok(Number.isFinite(sim.car.y)&&Math.abs(sim.car.d)<10.45)
    }
    assert.equal(visited.size,tunnels)
    assert.equal(race.phase,'finish')
    assert.equal(race.me.times.length,1)
    assert.equal(race.rivals.length,7)
    for(let i=0;i<2400&&!race.complete;i++)sim.postRace(.1)
    assert.ok(race.rivals.every(b=>b.finished>0))
  }
  sim.useCourse('costa')
  sim.prepare(false,3,1)
  assert.equal(sim.length,coast)
  assert.ok(sim.race.rivals.every(b=>b.speed.length===sim.N))
})

test('S92 · ausgewogene Achslasten, direktes Einlenken und abfangbares Übersteuern am Passo Nero',()=>{
  const {car,cfg}=sim
  const previous={vehicle:sim.vehicle.id,course:sim.course.id,assist:cfg.assist}
  try{
    sim.useCourse('nero')
    cfg.assist=false
    function enter(id){
      sim.useVehicle(id)
      sim.reset(0)
      Object.assign(car,{u:18,gear:2,rpm:4800})
      for(let i=0;i<18;i++)sim.tick(dt,{...fullThrottle,stick:.65,rt:.19})
      return car.w
    }
    const gt=enter('orsini')
    assert.ok(enter('falken')>gt)
    const v=sim.vehicle
    assert.equal(v.load,.5)
    assert.equal(v.front,v.rear)
    assert.equal(v.engine.limit,8400)
    assert.equal(v.awd,undefined)
    const rearSlip=()=>Math.abs(Math.atan2(car.v-v.rear*car.w,car.u))*180/Math.PI
    for(let i=18;i<87;i++)sim.tick(dt,{...fullThrottle,stick:.65,rt:i<29?.19:1})
    assert.ok(rearSlip()>6&&rearSlip()<11)
    assert.ok(car.rearDrive>0&&car.frontDrive===0)
    for(let i=87;i<164;i++)sim.tick(dt,{...fullThrottle,stick:i<128?-.4:0,rt:.1})
    assert.ok(rearSlip()<1&&Math.abs(car.w)<.06)
    assert.ok(Math.abs(car.d)<7&&car.impact===0)
  }finally{
    cfg.assist=previous.assist
    sim.useCourse(previous.course)
    sim.useVehicle(previous.vehicle)
    sim.reset()
  }
})

test('Silver Valley · KI nutzt die lange Gerade und bremst vor der Bergkehre',()=>{
  const saved=sim.course.id
  try{
    sim.useCourse('silver')
    let previous=0
    for(const level of [0,1,2]){
      sim.prepare(false,3,level)
      const speeds=sim.race.rivals.map(rival=>{
        const target=s=>rival.speed[Math.round(s/sim.step)]
        assert.ok(target(150)>target(1900)*2)
        assert.ok(target(1740)>target(1880))
        assert.ok(target(2810)>target(3300))
        return target(150)
      })
      const fastest=Math.max(...speeds)
      assert.ok(fastest>previous)
      if(level===1)assert.ok(fastest*3.6>210)
      previous=fastest
    }
  }finally{
    sim.useCourse(saved)
    sim.prepare(false,3,1)
  }
})

test('Seven · schnelle Lenkung, kontrollierter Kraftschluss und Leistungsübersteuern ohne Hilfe',()=>{
 const {cfg,car}=sim
 const previous={car:sim.vehicle.id,course:sim.course.id,assist:cfg.assist}
 function corner(id,assist,gas){
  sim.useVehicle(id);sim.reset(0);cfg.assist=assist
  Object.assign(car,{u:18,gear:2,rpm:4800})
  for(let i=0;i<18;i++)sim.tick(dt,{...fullThrottle,stick:.65,rt:.19})
  const entry=car.w
  for(let i=0;i<67;i++)sim.tick(dt,{...fullThrottle,stick:.46,rt:gas})
  return {entry,yaw:car.w,slip:Math.abs(car.v),skid:car.skid}
 }
 try{
  sim.useCourse('costa')
  const s92=corner('falken',false,1)
  const aided=corner('briston',true,1)
  const gentle=corner('briston',false,.19)
  const power=corner('briston',false,1)
  assert.ok(power.entry>s92.entry*1.25)
  assert.ok(power.yaw>aided.yaw*1.6&&power.slip>aided.slip*1.75)
  assert.ok(power.skid>gentle.skid+.35)
  assert.equal(car.frontDrive,0)
  assert.ok(!sim.vehicle.awd)
 }finally{
  cfg.assist=previous.assist
  sim.useCourse(previous.course);sim.useVehicle(previous.car);sim.prepare(false,3,1)
 }
})

test('Akari · sechs Arbeitskammern, 3:1-Übersetzung und zwei Zündungen je Wellenumdrehung',()=>{
 const profile=sim.previewBuild('akari',[]).engine
 const engine=new sim.Engine(profile,48000)
 const {chambers,headers,inlets}=engine.net
 assert.equal(chambers.length,6)
 assert.equal(headers.length,2)
 assert.equal(inlets.length,2)
 const g=chambers[0].g
 assert.equal(g.cycle,1080)
 assert.equal(Math.round(g.swept*1e6),655)
 assert.ok(Math.abs(g.vol[g.steps/4]/g.vol[0]-profile.compression)<1e-8)
 assert.equal(g.vol[0],g.vol[g.steps/2])
 const timing=chambers.map(c=>c.phase*g.cycle/g.steps).sort((a,b)=>a-b)
 assert.deepEqual(timing,[0,180,360,540,720,900])
 // The three moving spaces inside a housing have constant total volume.
 for(let i=0;i<g.steps/3;i++){
   const indices=[i,i+g.steps/3,i+g.steps*2/3]
   const sum=indices.reduce((s,j)=>s+g.vol[j],0)
   assert.ok(Math.abs(sum-3*(g.vol[0]+g.swept/2))<1e-12)
   for(const port of [g.inlet,g.outlet])assert.ok(indices.filter(j=>port[j]>0).length<=1)
 }
 assert.throws(()=>new sim.Engine({...profile,rotary:{...profile.rotary,radiusMM:37}},48000))
 let work=0
 for(let i=0;i<4800;i++){
   if(i===2400)work=0
   work+=engine.net.advance(6000,101325,false)
 }
 assert.ok(work>0)
 for(const c of chambers){
   assert.ok(c.p>0&&c.mass>0&&c.charge>0)
   assert.ok(c.cycles===3||c.cycles===4)
 }
})

test('Akari · Zündunterbrechung, Schalldruck und Rückkehr vom Begrenzer',()=>{
 const p=sim.previewBuild('akari',['cams','head','headers','ecu']).engine
 for(const fs of [44100,48000]){
   const e=new sim.Engine(p,fs),a=new Float32Array(fs/5),b=new Float32Array(fs/5)
   for(const rpm of [9350,9500,5800]){
     e.control(rpm,.96)
     e.render(a,b)
     assert.equal(e.cut,rpm===9500)
     assert.ok(a.every(Number.isFinite)&&b.every(Number.isFinite))
     assert.ok(a.some((x,i)=>Math.abs(x-b[i])>.001))
     assert.ok(e.cut?e.averageWork<0:e.averageWork>0)
   }
 }
})

test('Akari · dosierbarer Heckschlupf auf nassem Asphalt und Rückkehr zum Geradeauslauf',()=>{
 const {cfg,car}=sim,previous={car:sim.vehicle.id,course:sim.course.id,assist:cfg.assist}
 function slide(assist,direction){
   cfg.assist=assist
   sim.reset(0)
   Object.assign(car,{u:19,gear:2,rpm:6050})
   const states=[]
   for(let i=0;i<180;i++){
     const t=i/120,hand=t>=.2&&t<.39
     const stick=direction*(t<.39?.72:t<1.24?-.45:0)
     const rt=t<.2?.25:hand?0:t<.92?.84:.12
     sim.tick(dt,{...fullThrottle,rt,hand,stick})
     assert.ok(!car.impact&&car.rpm<=9500)
     states.push({beta:-direction*Math.atan2(car.v,car.u)*180/Math.PI,slip:car.wheelSlip,u:car.u})
   }
   return states
 }
 try{
   sim.useCourse('tokyo');sim.useVehicle('akari')
   const assisted=slide(true,1)
   for(const dir of [-1,1]){
     const free=slide(false,dir)
     assert.ok(free[95].beta>12&&free[95].beta<25)
     assert.ok(free[95].slip>1&&assisted[95].slip===0)
     assert.ok(free[95].beta>assisted[95].beta+6)
     assert.ok(Math.abs(free.at(-1).beta)<5&&free.at(-1).u>12)
   }
 }finally{
   cfg.assist=previous.assist
   sim.useCourse(previous.course);sim.useVehicle(previous.car);sim.prepare(false,3,1)
 }
})

test('Veloce · V10, Sprintzeiten, siebter Gang und Luftbremse auf der Küstenbrücke',()=>{
 sim.useCourse('vmax');sim.useVehicle('veloce')
 try{
  sim.prepare(true)
  const {car,race,engineProfile:p}=sim
  assert.ok(p.midEngine&&!p.twins)
  assert.deepEqual(p.firingDegrees,p.order.map((_,i)=>72*i))
  assert.equal(new Set(p.order).size,10)
  assert.ok(p.order.every((n,i)=>(n<=5)===(i%2===0)))
  assert.equal(car.aero.angle,0)
  run(fullThrottle,4)
  assert.equal(car.aero.mode,'ABTRIEB')
  run(fullThrottle,100)
  assert.equal(car.gear,7)
  assert.ok(car.rpm<=9200)
  assert.ok(car.u*3.6>320&&car.u*3.6<345)
  assert.equal(car.aero.mode,'VMAX')
  assert.ok(car.aero.angle<2)
  const sprint=race.sprint
  assert.ok(sprint.peak>=car.u*3.6)
  assert.equal(sprint.times.length,4)
  for(const [i,t] of [3.06,7.88,21.97,31.65].entries())assert.ok(Math.abs(sprint.times[i]-t)<.13)
  assert.ok(car.s>8000&&Math.abs(car.s+car.z)<1e-6)
  assert.deepEqual(race.me.times,[])
  assert.deepEqual(race.events,[])
  const drag=car.aero.drag
  run({...fullThrottle,rt:0,lt:1},.32)
  assert.equal(car.aero.angle,59)
  assert.ok(car.aero.drag>drag*10)
  assert.equal(car.aero.mode,'LUFTBREMSE')
  assert.ok(sprint.peak>car.u*3.6+20)
  sim.prepare(true)
  assert.deepEqual(race.sprint,{peak:0,times:[]})
 }finally{
  sim.useCourse('costa');sim.prepare(true)
  assert.equal(sim.race.sprint,null)
  assert.equal(sim.courses.length,6)
 }
})

test('Veloce · Abtrieb in Kurven und geringerer Bremsweg mit aktiven Flächen',()=>{
 sim.useCourse('vmax')
 const stock=sim.previewBuild('veloce',[])
 const braking=active=>{
   sim.useVehicle('veloce',active?stock:{...stock,activeAero:null})
   sim.prepare(true)
   Object.assign(sim.car,{u:70,gear:6})
   for(let n=0;n<1200&&sim.car.u>.2;n++)sim.tick(dt,{...fullThrottle,rt:0,lt:1})
   return sim.car.s
 }
 try{
  assert.ok(braking(true)<braking(false)-5)
  sim.useVehicle('veloce');sim.prepare(true)
  Object.assign(sim.car,{u:70,gear:6})
  run(fullThrottle,1)
  const low=sim.car.aero.downforce
  run({...fullThrottle,stick:.32},.55)
  assert.equal(sim.car.aero.mode,'ABTRIEB')
  assert.ok(sim.car.aero.downforce>low*3)
 }finally{
  sim.useCourse('costa');sim.prepare(true)
 }
})

test('Venom · Traktionsstufen regeln den Schlupf der Hinterräder unabhängig von der Stabilitätshilfe',()=>{
 const {cfg,car}=sim,previous={...cfg}
 sim.useCourse('vmax');sim.useVehicle('venom')
 try{
  cfg.assist=false
  const launch=mode=>{
   cfg.tractionMode=mode
   sim.reset()
   let slip=0,trim=0
   for(let i=0;i<360;i++){
    sim.tick(dt,fullThrottle)
    slip+=car.tc.slip/360
    trim=Math.max(trim,car.tc.reduction)
   }
   assert.ok(car.blower.rpm>0&&car.u>0)
   return {slip,trim,speed:car.u}
  }
  const [street,sport,off]=[0,1,2].map(launch)
  assert.ok(street.slip<.09&&sport.slip>street.slip&&sport.slip<.20)
  assert.ok(off.slip>sport.slip*2&&off.speed<street.speed)
  assert.ok(street.trim>0&&sport.trim>0&&off.trim===0)
  sim.useVehicle('falken');sim.reset()
  assert.equal(car.tc,null)
  assert.equal(car.blower,null)
 }finally{Object.assign(cfg,previous);sim.useCourse('costa')}
})

test('Venom · abruptes Lupfen in der Kurve verstärkt die Gierbewegung',()=>{
 const {cfg,car}=sim,previous={...cfg}
 sim.useCourse('vmax');sim.useVehicle('venom')
 try{
  cfg.assist=false;cfg.tractionMode=0
  const corner=pedal=>{
   sim.reset(0)
   Object.assign(car,{u:30,gear:3,rpm:4000})
   const gas=rt=>sim.tick(dt,{...fullThrottle,rt,stick:.3})
   for(let i=0;i<60;i++)gas(.43)
   for(let i=1;i<=40;i++)gas(pedal(i/40))
   return {yaw:car.w,slip:Math.abs(car.v),braking:car.tc.braking}
  }
  const held=corner(()=>.43),gradual=corner(t=>.43*(1-t)),lift=corner(()=>0)
  assert.ok(lift.yaw>gradual.yaw*1.1&&gradual.yaw>held.yaw)
  assert.ok(lift.slip>gradual.slip&&lift.braking>held.braking)
 }finally{Object.assign(cfg,previous);sim.useCourse('costa')}
})

for(const [id,count,stars] of [['canyon',16,3],['wald',32,5]]){
 const routeName=id==='wald'?'Schwarzwaldring':'Red Canyon'
 test(routeName+' · '+count+' Kurven, Schwierigkeit und ebene Startaufstellung',()=>{
  const route=sim.courses.find(c=>c.id===id)
  assert.equal(route.difficulty,stars)
  assert.equal(route.turns,count)
  const {track,step,N}=route
  let turns=0,previous=0
  for(let i=0;i<N;i++){
    const s=i*step
    // Wie die KI über 20 m mitteln, damit Übergänge keine eigenen Kurven zählen.
    const delta=angle(track[(i+5)%N].a-track[(i+N-5)%N].a)
    const direction=Math.abs(delta)>.06?Math.sign(delta):0
    if(direction&&direction!==previous)turns++
    previous=direction
    if(s<50||s>route.length-50||id==='canyon'&&(s<440||s>4620||s>2500&&s<2970))assert.ok(Math.abs(delta)<.001)
    if(s<50||s>route.length-50)assert.equal(track[i].y,0)
  }
  assert.equal(turns,route.turns)
 })
}

test('Schwarzwaldring · Blindkuppe, Kompression, Bodenwellen und Gefälle',()=>{
  const {track,step}=sim.courses.find(c=>c.id==='wald')
  const segment=(a,b)=>track.slice(Math.round(a/step),Math.round(b/step))
  assert.equal(Math.min(...track.map(p=>p.y)),0)
  assert.ok(segment(540,665).some(p=>p.bend<-.0017))
  assert.ok(segment(4830,5000).some(p=>p.bend>.0017))
  assert.ok(segment(3450,4000).some(p=>p.grade<-.13))
  // Auf der gleichmäßig ansteigenden Rampe verändert die Oberfläche die Radlast.
  const ramp=segment(1040,1370)
  assert.ok(ramp.some(p=>p.bend>.001)&&ramp.some(p=>p.bend<-.001))
})

test('Red Canyon · Sand nur an fahrenden Rädern auf dem Seitenstreifen',()=>{
  const previous=sim.course.id,model=sim.vehicle.id
  try{
    sim.useCourse('canyon')
    for(const v of sim.vehicles){
      sim.useVehicle(v.id)
      sim.prepare(true)
      const {car,race,wake,updateWake}=sim
      car.d=9
      updateWake(car,race.me,.1)
      assert.equal(wake.visible,false)
      car.d=0;car.u=28
      updateWake(car,race.me,.1)
      assert.equal(wake.visible,false)
      car.d=7.8
      updateWake(car,race.me,.1)
      assert.ok(wake.visible)
      const {centre,state}=wake.geometry.attributes
      for(let i=0;i<wake.geometry.instanceCount;i++){
        assert.ok(centre.getX(i)>0)
        assert.equal(state.getW(i),1)
      }
      car.d=0
      for(let i=0;i<16;i++)updateWake(car,race.me,.1)
      assert.equal(wake.visible,false)
    }
    sim.useCourse('costa')
    sim.prepare(true)
    Object.assign(sim.car,{d:9,u:30})
    sim.updateWake(sim.car,sim.race.me,.1)
    assert.equal(sim.wake.visible,false)
  }finally{
    sim.useVehicle(model);sim.useCourse(previous);sim.prepare(false,3,1)
  }
})

test('Akari · Staub, Reifenrauch und Gischt bleiben beim Kurswechsel getrennt',()=>{
  const previous=sim.course.id,model=sim.vehicle.id
  try{
    sim.useVehicle('akari')
    for(const [id,d,dust,wet] of [['canyon',-7.9,1,0],['canyon',0,0,0],['tokyo',0,0,1],['costa',0,0,0]]){
      sim.useCourse(id)
      sim.prepare(true)
      Object.assign(sim.car,{d,u:32,skid:1})
      sim.updateWake(sim.car,sim.race.me,.1)
      const {geometry,material}=sim.wake
      assert.ok(geometry.instanceCount>0)
      assert.equal(material.uniforms.wet.value,wet)
      for(let i=0;i<geometry.instanceCount;i++){
        assert.equal(geometry.attributes.state.getW(i),dust)
        if(dust)assert.ok(geometry.attributes.centre.getX(i)<0)
      }
    }
  }finally{
    sim.useVehicle(model);sim.useCourse(previous);sim.prepare(false,3,1)
  }
})

test('Luma E · Ampel, Frontantrieb, Rekuperation, Rückwärtsfahrt und Getriebegeräusch',()=>{
 const previous=sim.course.id,model=sim.vehicle.id
 try{
  sim.useVehicle('luma')
  sim.useCourse('costa')
  sim.prepare(false,1,1)
  sim.launch()
  run(fullThrottle,1)
  assert.equal(sim.car.rpm,0)
  sim.useCourse('vmax')
  sim.reset()
  const {car,vehicle}=sim
  const motor=new sim.Engine(vehicle.engine,48000)
  const left=new Float32Array(4096),right=left.slice()
  motor.control(0,1,false,0)
  motor.render(left,right)
  assert.ok(left.every(x=>x===0))
  let sprint
  for(let i=1;i<=3600;i++){
   sim.tick(dt,fullThrottle)
   if(!sprint&&car.u>=100/3.6)sprint=i*dt
   assert.equal(car.gear,1)
   assert.equal(car.rearDrive,0)
   assert.ok(car.frontDrive>0)
  }
  assert.ok(sprint>9&&sprint<10)
  assert.ok(car.u*3.6>143&&car.u*3.6<146)
  motor.control(car.rpm,.8,false,0)
  motor.render(left,right)
  assert.ok(left.every(Number.isFinite)&&left.some(x=>Math.abs(x)>.001))
  const speed=car.u
  for(let i=0;i<120;i++)sim.tick(dt,{...fullThrottle,rt:0})
  assert.ok(car.u<speed-1&&car.motorKW<0&&car.frontDrive<0)
  sim.reset()
  for(let i=0;i<120;i++)sim.tick(dt,{...fullThrottle,rt:0,lt:1})
  assert.ok(car.gear===-1&&car.u<0&&car.motorKW>0)
 }finally{
  sim.useCourse(previous)
  sim.useVehicle(model)
  sim.reset()
 }
})
