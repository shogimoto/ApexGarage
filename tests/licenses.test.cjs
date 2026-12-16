const {test}=require('node:test')
const assert=require('node:assert/strict')
const path=require('node:path')
const {buildSync}=require('esbuild')
const js=buildSync({stdin:{
  contents:"export * from './physics';export * from './race';export * from './licenses';export {coneLayout} from './trainingTrack'",
  resolveDir:path.resolve(__dirname,'../src')
},bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const data={exports:{}}
new Function('module','exports',js)(data,data.exports)
const sim=data.exports
const {exams,classes,medal,available,record,readLicenses,createRun,assess}=sim

test('Lizenzen · Medaillengrenzen, Prämien nur einmal, keine Abkürzung zur nächsten Klasse',()=>{
  let book=readLicenses({B1:'7200',B2:-1,B3:NaN,B4:98765432,A3:26200,S4:151000})
  assert.deepEqual(book,{})
  assert.equal(record(book,exams[4],17000).pay,0)
  assert.deepEqual(book,{})
  let total=0
  for(const t of exams){
    assert.ok(available(book,t.tier))
    assert.equal(medal(t,t.marks[0]+1),0)
    for(const [i,ms] of t.marks.entries()){
      assert.equal(medal(t,ms),i+1)
      const score=record(book,t,ms)
      const end=t.code.endsWith('4')&&i===0
      assert.equal(score.diploma,end)
      assert.equal(score.pay,[600,400,600][i]+(end?classes[t.tier].bonus:0))
      total+=score.pay
      assert.equal(record(book,t,ms).pay,0)
      assert.equal(record(book,t,t.marks[0]).pay,0)
      assert.equal(book[t.code],ms)
      book=readLicenses(book)
      assert.equal(book[t.code],ms)
    }
    if(t.tier<3)assert.equal(available(book,t.tier+1),t.code.endsWith('4'))
  }
  assert.equal(total,45600)
  assert.equal(Object.keys(book).length,16)
})

test('Lizenzen · der letzte fehlende Nachweis öffnet die nächste Klasse unabhängig von der Reihenfolge',()=>{
  const book=readLicenses({B1:7215,B3:20000,B4:29000})
  assert.equal(sim.recommended(book).code,'B2')
  const result=record(book,exams[1],11683)
  assert.equal(result.diploma,true)
  assert.equal(result.pay,3600)
  assert.equal(sim.recommended(book).code,'A1')
})

test('Lizenzen · Tore und Ziellinie werten die interpolierte Überfahrt, Fehler sind endgültig',()=>{
  const c={d:0,u:20,v:0,impact:0}
  const run=createRun(exams[0])
  assess(run,149,7.2,c)
  assert.deepEqual(assess(run,151,7.4,c),{ms:7300,reason:''})
  const slalom=createRun(exams[3])
  assess(slalom,66,2,{...c,d:-2})
  assert.equal(assess(slalom,68,2.1,{...c,d:0}),undefined)
  assert.equal(slalom.passed,1)
  const miss=assess(slalom,135,4.1,c)
  assert.match(miss.reason,/Tor 2.*links/)
  assert.equal(assess(slalom,400,15,c),miss)
  assert.match(assess(createRun(exams[1]),272,11,c).reason,/hinaus/)
  assert.match(assess(createRun(exams[1]),205,11,{...c,u:0}).reason,/früh/)
  assert.match(assess(createRun(exams[0]),80,4,{...c,d:8.2}).reason,/verlassen/)
  assert.match(assess(createRun(exams[0]),80,4,{...c,impact:1}).reason,/Leitplanke/)
  assert.match(assess(createRun(exams[0]),-5,2,c).reason,/Falsche Fahrtrichtung/)
  assert.match(assess(createRun(exams[0]),10,10.501,c).reason,/Zeitlimit/)
})

// Drive each lesson with gas, brake and steering only. The test driver
// estimates corner speed from the gate line, then plans braking backwards.
function pilot(task){
  const {at,clamp,car}=sim
  const road=s=>{
    let prev={offset:0,metres:0}
    for(const g of task.gates){
      if(s<=g.metres){
        const u=clamp((s-prev.metres)/(g.metres-prev.metres),0,1)
        const offset=prev.offset+(g.offset-prev.offset)*(.5-.5*Math.cos(Math.PI*u))
        return at(task.start+s,offset*.835)
      }
      prev=g
    }
    return at(task.start+s,prev.offset*.83)
  }
  const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const heading=s=>{
    const a=road(s-6),b=road(s+6)
    return Math.atan2(b.x-a.x,a.z-b.z)
  }
  const speeds=new Float32Array(Math.ceil(task.metres/3)+1),grip=(task.route.grip||1)*.76
  for(let i=speeds.length-1;i>=0;i--){
    const s=i*3,radius=18/Math.abs(angle(heading(s+9)-heading(s-9)))
    speeds[i]=Math.min(67,Math.sqrt(grip*10.4*radius),Math.sqrt((speeds[i+1]??80)**2+6*7.9*grip))
  }
  return distance=>{
    const goal=road(distance+6+car.u*.42)
    const error=angle(Math.atan2(goal.x-car.x,car.z-goal.z)-car.yaw)
    const target=speeds[Math.min(speeds.length-1,Math.floor((distance+car.u*.14)/3))]
    const rt=task.zone?Number(distance<task.brake):clamp((target-car.u)*.7,0,1)
    const lt=task.zone?1-rt:clamp((car.u-target)*.56,0,1)
    return {stick:clamp(error*5.2,-1,1),rt,lt,analog:true,hand:0}
  }
}
for(const t of exams)test('Lizenz '+t.code+' · Gold mit Serienauto auf '+t.route.name,()=>{
  sim.useCourse(t.route.id)
  sim.useVehicle(t.car,sim.previewBuild(t.car,[]))
  sim.prepare(true)
  sim.reset(t.start)
  Object.assign(sim.race.me,{s:sim.car.s,dist:0,next:Infinity})
  const drive=pilot(t),run=createRun(t)
  for(let n=0;n<360*120&&!run.done;n++){
    sim.simulateRace(1/120,drive(run.distance))
    assess(run,sim.race.me.dist,sim.race.time,sim.car)
  }
  assert.equal(run.done.reason,'')
  assert.equal(run.passed,t.gates.length)
  assert.equal(medal(t,run.done.ms),3)
  assert.deepEqual(sim.race.events,[])
})

test('Fahrschule · Hütchen kennzeichnen die gewerteten Tore und lassen das Ziel frei',()=>{
 for(const t of exams){
  const cones=sim.coneLayout(t)
  assert.ok(cones.every(c=>c.metres>0&&Math.abs(c.offset)+.27<=8.15),t.code)
  assert.equal(new Set(cones.map(c=>[c.metres,c.offset].join())).size,cones.length)
  const offsets=s=>cones.filter(c=>c.metres===s).map(c=>c.offset).sort((a,b)=>a-b)
  for(const g of t.gates){
   const sides=offsets(g.metres)
   assert.equal(sides.length,2)
   assert.ok(Math.abs((sides[0]+sides[1])/2-g.offset)<1e-6)
   assert.ok(Math.abs((sides[1]-sides[0])/2-g.width-1)<1e-6)
  }
  const exit=offsets(t.metres)
  assert.equal(exit.length,4)
  assert.ok(exit[1]<-5&&exit[2]>5)
  if(!t.zone)assert.equal(Math.max(...cones.map(c=>c.metres)),t.metres)
 }
})

test('Fahrschule · drei Hütchen pro Seite am Bremspunkt und zwei Reihen bis zum Ende der Haltezone',()=>{
 const stops=exams.filter(t=>t.zone)
 assert.deepEqual(stops.map(t=>t.code),['B2','A2'])
 for(const t of stops){
  const cones=sim.coneLayout(t),end=t.metres+t.zone
  for(const side of [-1,1]){
   const edge=cones.filter(c=>c.offset*side>5)
   assert.equal(edge.filter(c=>c.metres===t.brake).length,3)
   const row=edge.filter(c=>c.metres>=t.metres).map(c=>c.metres).sort((a,b)=>a-b)
   assert.equal(row[0],t.metres)
   assert.equal(row.at(-1),end)
   assert.ok(row.every((s,i)=>!i||s-row[i-1]<=3.01))
  }
  assert.ok(cones.some(c=>c.metres===end&&c.offset===0))
  assert.ok(cones.every(c=>Math.abs(c.offset)>5||c.metres===end))
 }
})
