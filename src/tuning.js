// Persistent IDs belong to the save format. A slot can hold one part per setup.
// The catalogue is common to both cars, ownership and fitment are car-specific.
export const groups=['Motor','Gaswechsel','Antrieb','Fahrwerk','Bremsen & Reifen','Leichtbau & Aero']
const catalog=[
 [
  ['ecu','Sportsteuergerät',4200,'Präzisere Zündung und 240 U/min mehr Spielraum bis zum Begrenzer.'],
  ['pistons','Schmiedekolben',6800,'Höhere Verdichtung für mehr Drehmoment über das gesamte Drehzahlband.'],
  ['cams','Sportnockenwellen',5900,'Längere Ventilöffnung für mehr Spitzenleistung auf schnellen Strecken.'],
  ['head','Sportzylinderkopf',7400,'Größere Ventilquerschnitte verbessern die Zylinderfüllung bei hoher Drehzahl.'],
  ['turbo','Twin-Scroll-Turbo',18500,'Ladedruck ab mittlerer Drehzahl. Bringt viel Leistung und 24 kg Zusatzgewicht.']
 ],[
  ['filter','Sportluftfilter',1200,'Weniger Druckverlust beim Ansaugen. Der Motor atmet unter Last freier.'],
  ['intake','Carbon-Airbox',3300,'Kürzere Ansaugwege und ein größerer Sammler verändern Leistung und Ansaugklang.'],
  ['headers','Fächerkrümmer',4900,'Gleich lange Primärrohre verändern den Klang und senken den Abgasgegendruck.'],
  ['cat','Sportkatalysator',2400,'Ein durchlässigerer Metallkern erleichtert den Gaswechsel bei hoher Last.'],
  ['exhaust','Titan-Abgasanlage',5600,'Größere Endrohre und weniger Dämpfung für einen kräftigeren Klang. Spart 12 kg.']
 ],[
  ['diff','Sperrdifferenzial',5400,'Mehr Traktion beim Herausbeschleunigen aus engen Kurven.'],
  ['short','Kurze Achse',2700,'12 % kürzer übersetzt. Mehr Zugkraft am Rad, früher am Drehzahllimit.','axle'],
  ['long','Lange Achse',2700,'10 % längere Übersetzung für niedrigere Drehzahlen auf Geraden. Weniger Antritt.','axle'],
  ['clutch','Rennkupplung',3900,'Verkürzt die Zugkraftunterbrechung beim Hochschalten von 170 auf 85 ms.'],
  ['flywheel','Leichtes Schwungrad',2800,'Weniger rotierende Masse. Der Motor dreht schneller hoch und reagiert direkter.']
 ],[
  ['springs','Sportfedern',2300,'20 mm tiefer. Weniger Wanken und eine ruhigere Gewichtsverlagerung.','suspension'],
  ['coilovers','Gewindefahrwerk',6800,'35 mm tiefer. Weniger Wanken und mehr Seitenführung, härter auf Randsteinen.','suspension'],
  ['frontbar','Stabilisator vorn',1900,'Stützt die Vorderachse ab. Der Wagen reagiert direkter auf Lenkimpulse.'],
  ['rearbar','Stabilisator hinten',1900,'Reduziert Wankbewegungen und macht das Heck in Wechselkurven agiler.'],
  ['rack','Sportlenkgetriebe',3100,'Kürzerer Lenkweg mit direkterer Reaktion. Die Stick-Einstellung bleibt erhalten.']
 ],[
  ['pads','Sportbremsbeläge',1600,'Mehr Bremsmoment für kürzere Bremswege bei gleicher Pedalstellung.'],
  ['ceramic','Keramikbremse',8500,'Höheres Bremsmoment und 9 kg weniger ungefederte Masse. Mit Sportbelägen kombinierbar.'],
  ['sport','Sportreifen',2900,'Mehr Haftung auf trockenen und feuchten Fahrbahnen.','tyres'],
  ['slick','Rennslicks',5800,'Maximaler Trockengrip. Auf dem nassen Asphalt von Neo Tokyo deutlich weniger Haftung.','tyres'],
  ['rain','Regenreifen',4700,'Stark auf nassem Asphalt. Die weiche Mischung verliert im Trockenen an Haftung.','tyres']
 ],[
  ['carbon','Carbon-Karosserie',9700,'Leichtere Karosserieteile reduzieren Masse und Gierträgheit.'],
  ['rims','Schmiedefelgen',4600,'Bronzefarbene Leichtmetallräder reduzieren rotierende und ungefederte Masse.'],
  ['splitter','Frontsplitter',3300,'Mehr Anpressdruck auf der Vorderachse. Der Luftwiderstand steigt leicht.'],
  ['floor','Heckdiffusor',4200,'Der geformte Unterboden erzeugt Abtrieb und verringert den Luftwiderstand.'],
  ['wing','GT-Heckflügel',6100,'Mehr Stabilität in schnellen Kurven. Der zusätzliche Abtrieb kostet Endgeschwindigkeit.']
 ]
]
export const parts=catalog.flatMap((rows,group)=>rows.map(([id,name,price,description,slot=id],index)=>
 ({id,name,price,description,slot,group,index})))
// Same installation slots, model-dependent equipment, pricing and illustrations.
const r6=[
 ['ecu','Ladedrucksteuerung',6700,'Hebt den Solldruck um 0,23 bar und den Begrenzer um 240 U/min an.'],
 ['turbo','Renn-Biturbo',26700,'Zwei größere Turbolader. Bis zu 1,96 bar ohne Zusatzsteuerung, späteres Ansprechen.'],
 ['intake','Ladeluftkühler',4300,'Kühlere, dichtere Ladeluft und schnellerer Druckaufbau. Besonders wirksam mit Renn-Biturbo.'],
 ['headers','Twin-Downpipes',5200,'Zwei größere Abgasrohre nach den Turbinen. Der volle Ladedruck liegt 280 U/min früher an.'],
 ['diff','Aktives Mittendifferenzial',7200,'Verteilt das Drehmoment schneller und leitet bis zu 50 % an die Vorderachse.']
]
const kairoParts=parts.map(p=>{
 const tile=r6.findIndex(o=>o[0]===p.id)
 if(tile<0)return p
 const [,name,price,description]=r6[tile]
 return {...p,name,price,description,tile}
})
export const catalogue=id=>id==='kairo'?kairoParts:parts
const byId=new Map(parts.map(p=>[p.id,p]))
export const part=id=>byId.get(id)
export const credits=n=>n.toLocaleString('de-DE')+' Cr.'
export const setupName=i=>'ABC'[i]
export const installed=bay=>bay.setups[bay.active]
export function fitted(ids,id){
 const p=part(id)
 if(!p)return ids
 return [...ids.filter(other=>part(other).slot!==p.slot),id]
}
function valid(value,max){
 return Number.isSafeInteger(value)&&value>=0&&value<=max
}
export function readWorkshop(raw){
 const state={kairoPurchased:raw?.kairoPurchased===true,balance:valid(raw?.balance,999999999)?raw.balance:45000}
 for(const id of ['velora','orsini','kairo']){
  const data=raw?.[id]
  const owned=Array.isArray(data?.owned)?[...new Set(data.owned.filter(key=>byId.has(key)))]:[]
  const setups=[0,1,2].map(n=>{
   const ids=data?.setups?.[n]
   if(!Array.isArray(ids))return []
   return ids.filter(key=>owned.includes(key)).reduce(fitted,[])
  })
  state[id]={owned,setups,active:valid(data?.active,2)?data.active:0}
 }
 return state
}
export function purchase(state,car){
 if(car.id!=='kairo'||state.kairoPurchased||!Number.isSafeInteger(car.price)||car.price<=0||state.balance<car.price)return false
 state.balance-=car.price
 state.kairoPurchased=true
 return true
}
export function changeSetup(state,id,action,key){
 const bay=state[id]
 if(!bay?.setups||id==='kairo'&&!state.kairoPurchased)return false
 const ids=installed(bay)
 if(action==='select'){
  if(!valid(key,2))return false
  bay.active=key
 }else if(action==='reset')bay.setups[bay.active]=[]
 else{
  const p=catalogue(id).find(o=>o.id===key)
  if(!p)return false
  if(action==='remove'){
   if(!ids.includes(key))return false
   bay.setups[bay.active]=ids.filter(i=>i!==key)
  }else if(action==='fit'){
   if(!bay.owned.includes(key)){
    if(state.balance<p.price)return false
    state.balance-=p.price
    bay.owned.push(key)
   }
   bay.setups[bay.active]=fitted(ids,key)
  }else return false
 }
 return true
}
export function prize(race,metres){
 if(race.test)return 0
 const distance=metres/2530
 const amount=race.trial?1700:race.laps*(3400+800*(8-race.me.rank))*[.85,1,1.25][race.level]
 return Math.round(amount*distance/100)*100
}
export function award(state,amount){
 const paid=Math.min(999999999-state.balance,amount)
 state.balance+=paid
 return paid
}
