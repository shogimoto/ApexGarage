const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readGraphics,frameRate}=require('../src/display.js')

test('Grafik · alte Profile behalten Kantenglättung und starten ohne FPS-Anzeige',()=>{
  assert.deepEqual(readGraphics(undefined,4),{aa:'msaa',fps:false})
  assert.deepEqual(readGraphics({aa:'unbekannt',fps:'true'},4),{aa:'msaa',fps:false})
  for(const aa of ['off','fxaa','msaa']){
    const saved={aa,fps:true}
    assert.deepEqual(readGraphics(JSON.parse(JSON.stringify(saved)),4),saved)
  }
})

test('Grafik · ohne Mehrfachabtastung ersetzt FXAA nur die MSAA-Auswahl',()=>{
  assert.deepEqual(readGraphics({aa:'msaa',fps:true},0),{aa:'fxaa',fps:true})
  assert.deepEqual(readGraphics({aa:'off'},0),{aa:'off',fps:false})
  assert.deepEqual(readGraphics(null,2),{aa:'msaa',fps:false})
})

test('FPS · zählt gezeichnete Bilder und misst auch lange Frames in Echtzeit',()=>{
  const measure=frameRate()
  for(let i=0;i<30;i++)assert.equal(measure(i*1000/60),null)
  assert.equal(measure(500),60)
  assert.equal(measure(750),null)
  assert.equal(measure(1000),4)
  assert.equal(measure(2000),1)
  measure(null)
  assert.equal(measure(60000),null)
  for(let i=1;i<72;i++)assert.equal(measure(60000+i*1000/144),null)
  assert.equal(measure(60500),144)
})

test('Schwarzwaldring · Frühnebel lichtet sich und bleibt auf den Waldkurs beschränkt',()=>{
  const {buildSync}=require('esbuild')
  const js=buildSync({stdin:{resolveDir:require('node:path').resolve('src'),
    contents:"export * from './lighting'; export {at, courses, useCourse} from './physics'"},
    bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
  const mod={exports:{}}
  new Function('module','exports',js)(mod,mod.exports)
  const {courses,useCourse,at,loadProbes,selectLighting,weather,illuminate}=mod.exports
  const scene={fog:{color:weather.sunlight.value.clone()}}
  function select(id){
    useCourse(id)
    loadProbes(new ArrayBuffer(8),courses.find(c=>c.id===id),1,1)
    selectLighting()
  }
  function mist(time,mode){
    illuminate(scene,{...at(0),s:0,yaw:0,steer:0,brake:0},{laps:1,time},mode)
    return weather.mist.value.x
  }
  select('wald')
  assert.equal(mist(0,0),1)
  assert.ok(mist(10,0)>0&&mist(10,0)<1)
  assert.equal(mist(30,0),0)
  assert.equal(mist(0,1),0)
  assert.equal(mist(150,3),1)
  select('canyon')
  assert.equal(mist(0,3),0)
  assert.equal(weather.canyon.value,1)
})
