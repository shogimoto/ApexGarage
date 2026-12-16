const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readGraphics,frameRate,lightNames}=require('../src/display.js')

test('Licht · die letzte Einstellung passt im Kalender und im freien Rennen zur Strecke',()=>{
  assert.equal(lightNames('canyon')[3],'Sonnenuntergang')
  assert.equal(lightNames('tokyo')[3],'Mitternacht')
  for(const id of ['silver','costa','nero'])assert.equal(lightNames(id)[3],'Dämmerung')
})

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
