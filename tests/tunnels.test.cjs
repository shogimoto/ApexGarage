const assert = require('node:assert/strict')
const { test } = require('node:test')
const { acoustics, lateField, decayTime } = require('../src/acoustics.js')
const { buildSync } = require('esbuild')
const js = buildSync({entryPoints:[require.resolve('../src/physics.js')],bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const data = {exports:{}}
new Function('module','exports',js)(data,data.exports)
const [coast,alps,city,silver] = data.exports.courses

test('Portale blenden kontinuierlich ein und aus, offene Strecken bleiben trocken', () => {
  for (const route of data.exports.courses) {
    assert.equal(acoustics(route, 0, 0),null)
    for (const t of route.tunnels) {
      assert.equal(acoustics(route,t.start-12,0),null)
      assert.equal(acoustics(route,t.end+12,0),null)
      for (let d=-11;d<13;d++) {
        const a=acoustics(route,t.start+d,0)
        const b=acoustics(route,t.end-d,0)
        assert.equal(a.mix,b.mix)
        assert.ok(a.mix<acoustics(route,t.start+d+1,0).mix)
      }
    }
  }
  assert.equal(acoustics(coast,1450,0),null)
  assert.equal(acoustics(alps,720,0),null)
  for(const route of data.exports.courses.filter(c=>!c.tunnels.length)){
    for(let s=0;s<route.length;s+=route.step)assert.equal(acoustics(route,s,0),null)
  }
})

test('Seitlicher Versatz ändert Laufzeit und Pegel der Wandreflexionen', () => {
  for (const route of [alps,city,silver]) for (const t of route.tunnels) {
    const s=(t.start+t.end)/2
    const centre=acoustics(route,s,0),left=acoustics(route,s,-6),right=acoustics(route,s,6)
    assert.equal(centre.delays[0],t.width/343)
    assert.equal(centre.delays[0],centre.delays[1])
    assert.equal(left.delays[0],right.delays[1])
    assert.ok(left.delays[0]<left.delays[1] && left.gains[0]>left.gains[1])
    assert.equal(centre.delays[2],2*(t.height-1.05)/343)
  }
})

test('Geometrie bestimmt die Nachhallzeit und die Stereo-Impulsantwort klingt ab', () => {
  const [a,b]=alps.tunnels
  assert.ok(decayTime(a)>decayTime(b) && decayTime(b)>decayTime(coast.tunnels[0]))
  const [l,r]=lateField(a,48000)
  const energy=x=>x.reduce((sum,value)=>sum+value*value,0)
  assert.equal(energy(l.subarray(0,3200)),0)
  assert.ok(Math.abs(energy(l)-1)<1e-5)
  assert.ok(energy(l.subarray(l.length*.8))<.001)
  assert.notDeepEqual(l.subarray(5000,5100),r.subarray(5000,5100))
})
