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
for(const [name,source] of [['Velora','Velora-GT-S'],['Orsini','Orsini-500R'],['Kairo','Kairo-R34-X'],['Falken','Falken-S92'],['Briston','Briston-Seven'],['Akari','Akari-RX-8R'],['Veloce','Scuderia-Veloce'],['Venom','Detroit-Venom']]){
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
      const mount=name==='Veloce'&&slot==='wing'?body.getObjectByName('WingPivot'):body
      assert.ok(added.some(o=>o.parent===mount&&o.userData.kit===slot&&o.name.startsWith(name.toLowerCase()+'_')),slot)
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
      fitTrim(root,{id:name.toLowerCase(),parts,drop:.03})
      for(const o of added)assert.equal(o.visible,parts.includes(o.userData.kit),o.name)
      assert.ok(stock.every(o=>!o.visible))
      if(spoiler)assert.equal(spoiler.visible,false)
      assert.equal(body.position.y,-.03)
    }
    fitTrim(root,{id:name.toLowerCase(),parts:[],drop:0})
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

test('Briston · offene Radträger, Gelenke und Arme folgen Lenkung und Federweg',async()=>{
 const {Vector3,PerspectiveCamera}=await import('three')
 const code=buildSync({entryPoints:['src/roadster.js'],bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
 const road={exports:{}}
 new Function('module','exports',code)(road,road.exports)
 const root=(await load('Briston','Briston-Seven')).getObjectByName('Briston')
 const get=name=>root.getObjectByName(name)
 const body=get('Coachwork'),names=['FL','FR','RL','RR']
 const wheels=names.map(id=>get('Wheel'+id)),calipers=names.map(id=>get('Upright'+id))
 for(const [i,id] of names.entries()){
  assert.ok(get('CycleWing'+id).parent===calipers[i])
  assert.equal(get('Caliper'+id).parent,calipers[i])
  assert.equal(wheels[i].parent,root)
  assert.ok(Math.abs(wheels[i].position.y-.297)<.00001)
 }
 assert.ok(get('Aeroscreen').material.transparent)
 assert.ok(Math.abs(wheels[2].position.z-wheels[0].position.z-2.29)<1e-5)
 const links=root.children.filter(o=>o.userData.axle)
 assert.equal(links.length,22)
 const v={front:1.185,rear:1.105}
 for(const turn of [-.5,0,.21,.53]){
  body.position.y=-.035
  body.rotation.set(.019,0,.037)
  road.exports.steerRoadster({body,wheels,calipers},{steer:turn,ay:6,rpm:6000,u:33,v:1},v)
  root.updateMatrixWorld(true)
  for(const o of links){
   const {mount,joint,rest,axle}=o.userData
   const begin=new Vector3(...mount).applyMatrix4(body.matrix)
   const end=new Vector3(...joint).applyMatrix4(get('Upright'+axle).matrix)
   assert.ok(begin.distanceTo(o.position)<1e-6,o.name)
   assert.ok(end.distanceTo(new Vector3(0,0,-rest).applyMatrix4(o.matrix))<1e-6,o.name)
  }
  for(const i of [0,1])assert.equal(wheels[i].rotation.y,calipers[i].rotation.y)
  assert.equal(wheels[2].rotation.y,0)
  if(turn)assert.ok(Math.abs(wheels[turn>0?1:0].rotation.y)>Math.abs(wheels[turn>0?0:1].rotation.y))
  for(const side of ['L','R']){
   const glove=get('Glove'+side)
   assert.ok(Math.abs(glove.position.distanceTo(get('Steering').position)-.146)<1e-6)
   for(const name of ['Sleeve','Forearm'])assert.ok(Math.abs(get(name+side).scale.z-1)<.01)
  }
 }
 assert.ok(Math.abs(get('TachNeedle').rotation.z+.454)<1e-5)
 assert.ok(Math.abs(get('SpeedNeedle').rotation.z-(2.27-4.54*Math.hypot(33,1)*3.6/250))<1e-5)
 const camera=new PerspectiveCamera()
 assert.ok(get('Helmet').visible)
 road.exports.driverCamera(root,camera)
 assert.ok(!get('Helmet').visible)
 assert.ok(camera.position.toArray().every(Number.isFinite))
})

test('Akari · Radstand, Spiegel und Kontaktflächen stimmen mit dem Fahrwerk überein',async()=>{
 const root=(await load('Akari','Akari-RX-8R')).getObjectByName('Akari')
 const wheel=id=>root.getObjectByName('Wheel'+id).position
 assert.ok(Math.abs(wheel('RL').z-wheel('FL').z-2.67)<1e-5)
 assert.ok(Math.abs(wheel('RR').x-wheel('RL').x-1.66)<1e-5)
 assert.ok(Math.abs(wheel('FL').y-.329)<1e-5)
 const finishes=new Set()
 root.getObjectByName('Canopy').traverse(o=>{if(o.isMesh)finishes.add(o.material.name)})
 assert.ok(finishes.has('Polished')&&finishes.has('Smoked'))
 assert.ok(fs.statSync('blender/Akari-Teile.blend').size>0)
})

test('Veloce · beide Flügel, Aktuatoren und Fahrbahn stammen aus den Blender-Szenen',async()=>{
 const root=(await load('Veloce','Scuderia-Veloce')).getObjectByName('Veloce')
 const body=root.getObjectByName('Coachwork'),pivot=body.getObjectByName('WingPivot')
 assert.ok(body.getObjectByName('CarbonCell'))
 assert.equal(body.getObjectByName('DeckSpoiler').parent,pivot)
 const {poseAero,stowed}=await import('../src/aero.js')
 poseAero(body,{angle:59,raise:.196,flaps:1})
 assert.ok(Math.abs(pivot.position.y-1.118)<1e-5)
 assert.ok(Math.abs(pivot.rotation.x+59*Math.PI/180)<1e-5)
 assert.ok(body.getObjectByName('WingRams').scale.y>2)
 assert.ok(body.getObjectByName('FrontFlaps').rotation.x<0)
 poseAero(body,stowed())
 assert.equal(pivot.position.y,pivot.userData.restHeight)
 const span=await load('Strada','CostaSol-Vmax')
 const road=span.getObjectByName('Ponte').getObjectByName('Tarmac').geometry
 road.computeBoundingBox()
 assert.equal(road.boundingBox.max.z-road.boundingBox.min.z,384)
 assert.equal(road.boundingBox.max.y,0)
 assert.equal(fs.statSync('assets/vmax-probes.bin').size,96*96*48*4)
})

test('Fahrschule · orange-weißes Hütchen mit zwei Bändern, Gummifuß und ohne Eigenleuchten',async()=>{
 const grid=await load('Trackside','Rennbetrieb')
 for(const name of ['ConeFoot','ConeBody','ConeBands']){
  const g=geometry(grid,name)
  g.computeBoundingBox()
  const {color,emissive}=grid.getObjectByName(name).material
  assert.equal(emissive.getHex(),0)
  if(name==='ConeFoot'){
   assert.equal(g.boundingBox.min.y,0)
   assert.ok(color.r<.05)
  }else if(name==='ConeBody'){
   assert.ok(color.r>.9&&color.g>.05&&color.g<.25&&color.b<.02)
   assert.ok(Math.abs(g.boundingBox.max.y-.9)<1e-6)
  }else{
   assert.ok(Math.min(color.r,color.g,color.b)>.85)
   const y=g.attributes.position
   const heights=Array.from({length:y.count},(_,i)=>y.getY(i))
   assert.ok(heights.some(h=>h<.42)&&heights.some(h=>h>.56))
   assert.ok(heights.every(h=>h<.42||h>.56))
  }
 }
})

test('Venom · Kompressor mit beweglichen Klappen und Riemenscheibe, Radstand und Spur',async()=>{
 const root=(await load('Venom','Detroit-Venom')).getObjectByName('Venom')
 const body=root.getObjectByName('Coachwork')
 for(const name of ['DrivePulley','IntakePlates','Blower','Canopy']){
  assert.ok(body.getObjectByName(name),name)
 }
 const pos=id=>root.getObjectByName('Wheel'+id).position
 assert.ok(Math.abs(pos('RL').z-pos('FL').z-2.91)<1e-5)
 assert.ok(Math.abs(pos('RR').x-pos('RL').x-1.742)<1e-5)
 assert.ok(Math.abs(pos('FR').y-.357)<1e-5)
})

test('Red Canyon · Fahrbahnbreite, Lap-UVs, Felstore, Boxenschild und Panoramen',async()=>{
  const {execFileSync}=require('node:child_process')
  const route=JSON.parse(execFileSync(process.execPath,['tools/route.cjs','canyon']))
  const world=await load('RedCanyon','RedCanyon')
  for(const name of ['Sunrise_Arch','Needle_Arch','Double_Rim','Timing_gantry','Red_Canyon','Chevrons','Canyon_Kerbs']){
    assert.ok(geometry(world,name).attributes.color)
  }
  for(const kind of ['Gas','Motel']){
    for(const part of ['court','sign']){
      const models=world.children.filter(o=>o.name.startsWith(kind+'_'+part))
      assert.equal(models.length,2,kind+' '+part)
      for(const model of models)assert.ok(model.geometry.attributes.color)
    }
  }
  for(let i=0;i<route.N;i+=100)geometry(world,'Rail_'+String(i).padStart(4,'0'))
  geometry(await load('Garage','Garage'),'Canyon_sign_Ink')
  checkRoad(world,'Canyon_Asphalt',route)
})

test('Schwarzwaldring · Fahrbahn, Leitplanken, Tribünen, Wald und Boxenschild',async()=>{
  const {execFileSync}=require('node:child_process')
  const route=JSON.parse(execFileSync(process.execPath,['tools/route.cjs','wald']))
  const world=await load('Schwarzwaldring','Schwarzwaldring')
  checkRoad(world,'Wald_Asphalt',route)
  for(const name of ['Wald_Kerbs','Schwarzwaldring','Zeitnahme','Uhrenhaus','Streckenabschnitte','Bremsmarken','Waldgrund']){
    assert.ok(geometry(world,name).attributes.color)
  }
  geometry(await load('Garage','Garage'),'Wald_sign_Ink')
  for(let i=0;i<route.N;i+=96)geometry(world,'Armco_'+String(i).padStart(4,'0'))
  assert.equal(world.children.filter(o=>o.name.startsWith('Tribüne_')).length,3)
  const trees=world.children.filter(o=>o.material.name==='Firs')
  assert.ok(trees.length>12000)
  assert.equal(new Set(trees.map(o=>o.geometry)).size,3)
})

function checkRoad(world,name,route){
  const {position,uv}=geometry(world,name).attributes
  const samples=new Set()
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i),j=Math.round(v*route.N)
    assert.ok([0,.5,1].includes(u)&&Math.abs(v-j/route.N)<1e-6)
    const p=route.track[j%route.N],d=(u-.5)*14.254
    assert.ok(Math.hypot(position.getX(i)-p.x-d*Math.cos(p.a),position.getY(i)-p.y,
      position.getZ(i)-p.z-d*Math.sin(p.a))<.001,'Querschnitt '+j)
    samples.add(3*j+2*u)
  }
  assert.equal(samples.size,3*(route.N+1))
  assert.equal(fs.statSync('assets/'+route.id+'-probes.bin').size,192*96*48*4)
}

test('Red Canyon · geschlossene Felsen, korrekte Flächenrichtung und Bodenkontakt der Fundamente',async()=>{
  const {Vector3,Ray,Triangle}=await import('three')
  const world=await load('RedCanyon','RedCanyon')
  world.updateMatrixWorld(true)
  function triangles(mesh,visit){
    const {index,attributes:{position}}=mesh.geometry
    const points=Array.from({length:position.count},(_,i)=>
      new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld))
    for(let i=0;i<index.count;i+=3)visit(points[index.getX(i)],points[index.getX(i+1)],points[index.getX(i+2)])
  }

  // Bucket the terrain so vertical rays only test nearby triangles.
  const cells=new Map(),cell=x=>Math.floor(x/32),normal=new Vector3()
  triangles(world.getObjectByName('Painted_desert'),(a,b,c)=>{
    assert.ok(Triangle.getNormal(a,b,c,normal).y>0,'Umgedrehte Bodenfläche')
    for(let x=cell(Math.min(a.x,b.x,c.x));x<=cell(Math.max(a.x,b.x,c.x));x++){
      for(let z=cell(Math.min(a.z,b.z,c.z));z<=cell(Math.max(a.z,b.z,c.z));z++){
        const key=x+','+z
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push([a,b,c])
      }
    }
  })
  const ray=new Ray(new Vector3(),new Vector3(0,1,0)),hit=new Vector3()
  function buried(p){
    ray.origin.copy(p)
    return cells.get(cell(p.x)+','+cell(p.z))?.some(([a,b,c])=>ray.intersectTriangle(a,b,c,false,hit))
  }
  const rocks={Mesa:0,Scree:0}
  world.traverse(mesh=>{
    if(!mesh.isMesh)return
    // At the motels and fuel stations the terrain can dip between corners.
    if(/^(Motel_court|Gas_court|Grandstand|Race_control|Water_tower|Marshal_post)/.test(mesh.name)){
      mesh.geometry.computeBoundingBox()
      const floor=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld).min.y
      let found=false
      triangles(mesh,(a,b,c)=>{
        if([a,b,c].some(p=>p.y!==floor))return
        found=true
        for(const [p,q] of [[a,b],[b,c],[c,a]]){
          const steps=Math.ceil(p.distanceTo(q)*2)
          for(let i=0;i<steps;i++)assert.ok(buried(p.clone().lerp(q,i/steps)),mesh.name+' · Lücke unter der Bodenplatte')
        }
      })
      assert.ok(found,mesh.name+' · fehlende Bodenplatte')
      return
    }
    const kind=['Mesa','Scree'].find(name=>mesh.name.startsWith(name))
    if(!kind&&mesh.material.name!=='Sandstone')return
    // The GLB splits vertices at colour and shading seams. Match by position.
    const edges=new Set(),base=new Set()
    let volume=0
    triangles(mesh,(a,b,c)=>{
      volume+=a.dot(normal.crossVectors(b,c))/6
      const ids=[a,b,c].map(p=>p.toArray().join(','))
      for(let i=0;i<3;i++){
        const edge=ids[i]+'>'+ids[(i+1)%3]
        assert.ok(!edges.has(edge),mesh.name+' · doppelte Kantenrichtung')
        edges.add(edge)
      }
      if(kind&&a.y===b.y&&b.y===c.y&&Triangle.getNormal(a,b,c,normal).y<0){
        base.add(a).add(b).add(c)
      }
    })
    for(const edge of edges)assert.ok(edges.has(edge.split('>').reverse().join('>')),mesh.name+' · offene Kante')
    assert.ok(volume>0,mesh.name+' · umgedrehte Außenflächen')
    if(kind){
      assert.ok(base.size,mesh.name+' · fehlende Grundfläche')
      for(const p of base)assert.ok(buried(p),mesh.name+' · schwebender Fuß bei '+p.toArray())
      rocks[kind]++
    }
  })
  assert.ok(rocks.Mesa&&rocks.Scree)
})

test('Red Canyon · Streckengebäude, Tankstellen und Aufstandspunkte der geparkten Fahrzeuge',async()=>{
  const {Raycaster,Vector3}=await import('three')
  const world=await load('RedCanyon','RedCanyon')
  world.updateMatrixWorld(true)
  const find=name=>world.children.filter(o=>o.name.replace(/[0-9]+$/,'')===name)
  const counts={Grandstand:1,Race_control:1,Water_tower:1,Marshal_post:2,Fuel_island:2,
    Canopy_lights:2,Market_letters:2,Pickup:4,Sedan:6,Caravan:2}
  for(const [name,count] of Object.entries(counts))assert.equal(find(name).length,count,name)
  const pavement=[...find('Gas_court'),...find('Motel_court')]
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.1)
  for(const model of [...find('Pickup'),...find('Sedan'),...find('Caravan')]){
    const g=model.geometry,p=new Vector3(),contacts=new Set()
    g.computeBoundingBox()
    for(let i=0;i<g.attributes.position.count;i++){
      p.fromBufferAttribute(g.attributes.position,i)
      if(p.y>g.boundingBox.min.y+.0001)continue
      ray.ray.origin.copy(p).applyMatrix4(model.matrixWorld)
      ray.ray.origin.y+=.05
      const hit=ray.intersectObjects(pavement,false)[0]
      assert.ok(hit&&Math.abs(hit.distance-.05)<.001,model.name)
      contacts.add(p.toArray().join(','))
    }
    assert.ok(contacts.size>=8,model.name+' · vier Reifen mit jeweils zwei Kontaktpunkten')
  }
})

test('Luma E · Lack, Leuchten, Spiegel und Spurweite',async()=>{
 const root=(await load('Luma','Luma-E')).getObjectByName('Luma')
 const body=root.getObjectByName('Coachwork')
 const wheels=['FL','FR','RL','RR'].map(s=>root.getObjectByName('Wheel'+s))
 assert.ok(Math.abs(wheels[2].position.z-wheels[0].position.z-2.59)<1e-5)
 for(const [i,w] of wheels.entries()){
  assert.ok(Math.abs(w.position.x-(i%2?.75:-.75))<1e-5)
  assert.ok(Math.abs(w.position.y-.319)<1e-5)
 }
 const finishes=name=>{
  const result=[]
  body.getObjectByName(name).traverse(o=>{if(o.isMesh)result.push(o.material.name)})
  return result
 }
 assert.ok(finishes('Luma_Shell').includes('Mint'))
 const lights=finishes('Optics')
 for(const finish of ['Daylight','Ruby','Brake'])assert.ok(lights.includes(finish))
 const mirrors=body.getObjectByName('Canopy').children.filter(o=>o.material?.name==='Polished')
 assert.equal(mirrors.length,1)
 // Die Spiegelprojektion in mirrors.js verwendet die lokalen Scheitelpunkte.
 const pos=mirrors[0].geometry.attributes.position
 const sides=new Set()
 for(let i=0;i<pos.count;i++){
  sides.add(Math.sign(pos.getX(i)))
  assert.ok(Math.abs(Math.abs(pos.getX(i))-.966)<=.10301)
  assert.ok(Math.abs(pos.getY(i)-1.071)<=.04801)
 }
 assert.equal(sides.size,2)
})

test('Luma E · Bremssättel folgen der Lenkung, Reifen und Bremsen sind getrennt rückrüstbar',async()=>{
 const root=(await load('Luma','Luma-E')).getObjectByName('Luma')
 const body=root.getObjectByName('Coachwork')
 const wheels=['FL','FR','RL','RR'].map(s=>root.getObjectByName('Wheel'+s))
 const kit=await load('Fitments','Anbauteile'),materials={}
 kit.traverse(o=>{if(o.isMesh)materials[o.material.name]=o.material})
 root.traverse(o=>{if(o.isMesh)o.userData.finish=o.material.name})
 const model={root,body,wheels}
 makeTrim(model,'luma',materials,kit)
 for(const parts of [['sport'],['sport','ceramic'],['ceramic'],[]]){
  const sport=parts.includes('sport'),ceramic=parts.includes('ceramic')
  fitTrim(root,{id:'luma',parts,drop:0})
  for(const [i,wheel] of wheels.entries()){
   const key=wheel.name.slice(-2)
   const upright=model.calipers[i]
   assert.equal(upright.name,'Upright'+key)
   assert.equal(upright.parent,root)
   assert.deepEqual(upright.position.toArray(),wheel.position.toArray())
   assert.equal(upright.getObjectByName('Caliper'+key).visible,!ceramic)
   assert.equal(upright.children.find(o=>o.userData.kit==='ceramic').visible,ceramic)
   assert.equal(wheel.getObjectByName('Bremse'+key).visible,!ceramic)
   assert.equal(wheel.children.find(o=>o.userData.finish==='Gunmetal').visible,!ceramic)
   assert.equal(wheel.children.find(o=>o.userData.stockTyre).visible,!sport)
   assert.equal(wheel.children.find(o=>o.userData.kit==='sport').visible,sport)
  }
 }
})
