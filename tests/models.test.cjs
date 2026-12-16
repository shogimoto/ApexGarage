const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {buildSync}=require('esbuild')
const js=buildSync({entryPoints:['src/trim.js'],bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const data={exports:{}}
new Function('module','exports',js)(data,data.exports)
const {makeTrim,fitTrim}=data.exports

async function load(id,source){
  if(source)assert.ok(fs.statSync('blender/'+source+'.blend').size>0)
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const file=fs.readFileSync('assets/models/'+id+'.glb')
  const gltf=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
  return gltf.scene
}
function geometry(scene,name){
  const g=scene.getObjectByName(name)?.geometry
  assert.ok(g?.attributes.position.count>=3,name)
  return g
}
test('Blender-Exporte enthalten Händlerstudio, Startampel, sieben Fahrer und Rückspiegel',async()=>{
  const studio=await load('Showroom','Showroom')
  for(const name of ['01_StudioDeck','02_Battens','03_Brand','04_PearlLight'])geometry(studio,name)
  const grid=await load('Trackside','Rennbetrieb')
  for(const name of ['SignalBody','SignalRings','SignalVisors','CentreGlass','CentreRim','CentreEdge','FarWheel','Contact','SkyDome'])geometry(grid,name)
  for(let i=0;i<5;i++)geometry(grid,'Signal'+i)
  for(const i of [0,1,2,3,4,6,7])for(const part of ['Board','Name','Band'])geometry(grid,part+i)
  // After glTF export the canvas texture must reach V=1 at the top.
  for(const name of ['GrassCluster','FirCrown']){
    const {position,uv}=geometry(grid,name).attributes
    for(let i=0;i<position.count;i++)assert.equal(uv.getY(i),position.getY(i),name)
  }
})
for(const [name,source] of [['Velora','Velora-GT-S'],['Orsini','Orsini-500R'],['Kairo','Kairo-R34-X'],['Falken','Falken-S92']]){
  test(name+' wechselt zwischen Serie und Blender-Anbauteilen an Karosserie und allen vier Rädern',async()=>{
    const [scene,kit]=await Promise.all([load(name,source),load('Fitments','Anbauteile')])
    const root=scene.getObjectByName(name),body=root.getObjectByName('Coachwork')
    const wheels=['FL','FR','RL','RR'].map(s=>root.getObjectByName('Wheel'+s))
    root.traverse(o=>{if(o.isMesh)o.userData.finish=o.material.name})
    const materials={}
    kit.traverse(o=>{if(o.isMesh)materials[o.material.name]=o.material})
    const model={root,body,wheels}
    makeTrim(model,name.toLowerCase(),materials,kit)
    const stock=[],added=[]
    root.traverse(o=>{
      if(o.userData.kit)added.push(o)
      if(o.userData.stockRim||o.userData.stockBrake||o.userData.stockTyre)stock.push(o)
    })
    for(const slot of ['splitter','wing','floor','exhaust']){
      assert.ok(added.some(o=>o.parent===body&&o.userData.kit===slot&&o.name.startsWith(name.toLowerCase()+'_')),slot)
    }
    const spoiler=root.getObjectByName('DeckSpoiler')
    if(name!=='Orsini')assert.ok(spoiler)
    for(const [i,wheel] of wheels.entries()){
      for(const slot of ['ceramic','rims','rain','sport','slick']){
        assert.ok(added.some(o=>o.parent===wheel&&o.userData.kit===slot),slot)
      }
      assert.ok(stock.some(o=>o.parent===wheel&&o.userData.stockRim))
      assert.ok(stock.some(o=>o.parent===wheel&&o.userData.stockBrake))
      const caliper=model.calipers[i]
      assert.deepEqual(caliper.position.toArray(),wheel.position.toArray())
      assert.equal(caliper.parent,root)
      assert.ok(added.some(o=>o.parent===caliper&&o.userData.finish==='Ceramic'))
    }
    for(const tyre of ['sport','rain','slick']){
      const parts=['splitter','wing','floor','exhaust','ceramic','rims',tyre]
      fitTrim(root,{parts,drop:.03})
      for(const o of added)assert.equal(o.visible,parts.includes(o.userData.kit),o.name)
      assert.ok(stock.every(o=>!o.visible))
      if(spoiler)assert.equal(spoiler.visible,false)
      assert.equal(body.position.y,-.03)
    }
    fitTrim(root,{parts:[],drop:0})
    assert.ok(stock.every(o=>o.visible))
    assert.ok(added.every(o=>!o.visible))
    if(spoiler)assert.equal(spoiler.visible,true)
    assert.ok(body.position.y===0)
  })
}

test('S92 · Carbon-Dach ist lackunabhängig, Radstand entspricht dem Fahrwerk',async()=>{
  const car=(await load('Falken','Falken-S92')).getObjectByName('Falken')
  const roof=new Set()
  car.getObjectByName('CarbonRoof').traverse(o=>{if(o.isMesh)roof.add(o.material.name)})
  assert.deepEqual(roof,new Set(['Carbon','Weave']))
  for(const s of ['L','R']){
    const f=car.getObjectByName('WheelF'+s),r=car.getObjectByName('WheelR'+s)
    assert.ok(Math.abs(Math.abs(f.position.z-r.position.z)-2.76)<.001)
  }
})

test('Silver Valley · Fahrbahn, Brücke und Tunnel stimmen mit den Streckendaten überein',async()=>{
  const {execFileSync}=require('node:child_process')
  const route=JSON.parse(execFileSync(process.execPath,['tools/route.cjs','silver']))
  const world=await load('SilverValley','SilverValley')
  for(const name of ['Sierra_suspension_bridge','Echo_lining','Silver_Lake','Tunnel_gates','Race_control']){
    geometry(world,name)
  }
  const {position,uv}=geometry(world,'Silver_Asphalt').attributes
  const samples=new Set()
  for(let i=0;i<position.count;i++){
    if(uv.getX(i)!==.5)continue
    const index=Math.round(uv.getY(i)*route.N)
    const p=route.track[index%route.N]
    assert.ok(Math.hypot(position.getX(i)-p.x,position.getY(i)-p.y,position.getZ(i)-p.z)<.001,'Punkt '+index)
    if(index*route.step>=2700&&index*route.step<=3156)assert.equal(position.getY(i),32)
    samples.add(index)
  }
  assert.equal(samples.size,route.N+1)
  assert.equal(fs.statSync('assets/silver-probes.bin').size,192*96*48*4)
  for(let i=0;i<3;i++){
    const far=geometry(world,'DistantAspen'+i),near=geometry(world,'Quaking_aspen_'+i)
    assert.ok(far.index.count<near.index.count/4)
    assert.ok(far.attributes.color)
  }
})
