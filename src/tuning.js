// Persistent IDs belong to the save format. A slot can hold one part per setup.
// The slots are common to all cars. Ownership and fitment are car-specific.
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
const v8Parts=parts.map(p=>{
 if(p.id==='ecu')return {...p,name:'S92 Sportsteuergerät',description:'Mehr Füllung und früherer Zündzeitpunkt. Der Begrenzer bleibt bei 8.400 U/min.'}
 if(p.id==='intake')return {...p,name:'V8 Carbon-Airbox',description:'Acht kürzere Ansaugtrichter und ein größerer Sammler verändern Leistung und Ansaugklang.'}
 if(p.id==='headers')return {...p,name:'V8 Fächerkrümmer',description:'Acht Primärrohre mit je 580 mm Länge für einen gleichmäßigeren Gaswechsel.'}
 if(p.id==='carbon')return {...p,name:'Carbon-Karosserie',description:'Ergänzt das serienmäßige Carbon-Dach um leichtere Karosserieteile. Spart 106 kg.'}
 return p
})
const lightweight=parts.map(p=>{
 if(p.id==='ecu')return {...p,name:'Seven Sportsteuergerät',description:'Frühere Zündung und bessere Füllung. Der Begrenzer bleibt bei 8.600 U/min.'}
 if(p.id==='headers')return {...p,name:'4-2-1-Fächerkrümmer',description:'Vier gleich lange 540-mm-Primärrohre verbessern den Gaswechsel.'}
 if(p.id==='intake')return {...p,name:'R4 Einzeldrosselklappen',description:'Vier kurze Ansaugtrichter bringen mehr Leistung im oberen Drehzahlbereich.'}
 if(p.id==='exhaust')return {...p,name:'Titan-Seitenauspuff',description:'Kurzer, leichter Schalldämpfer mit weniger Gegendruck. Spart 5 kg.'}
 if(p.id==='carbon')return {...p,name:'Carbon-Panelkit',description:'Ersetzt Motorhaube, Seitenverkleidungen und Heckbleche. Spart 22 kg.'}
 if(p.id==='rims')return {...p,description:'Vier leichte Bronzefelgen für die freistehenden Räder. Sparen zusammen 6 kg.'}
 if(p.id==='ceramic')return {...p,description:'Leichte Scheiben und stärkere Sättel. Spart 4 kg an den vier Radträgern.'}
 if(p.id==='clutch')return {...p,description:'Verkürzt die Zugkraftunterbrechung beim Hochschalten von 132 auf 85 ms.'}
 if(p.id==='rack')return {...p,description:'Noch kürzere Lenkübersetzung für schnelle Richtungswechsel. Kleine Stickbewegungen genügen.'}
 return p
})
// Keep the same save slots while fitting rotary-specific hardware.
const rotaryParts=parts.map(p=>{
 switch(p.id){
  case 'ecu':return {...p,name:'Doppelzündungs-ECU',rotorTile:0,description:'Verstellt den Zündzeitpunkt der beiden Kerzen je Rotor. Die Grenze bleibt bei 9.500 U/min.'}
  case 'pistons':return {...p,name:'Hochverdichtungsrotoren',rotorTile:1,description:'Flachere Brennraummulden steigern die Verdichtung von 10,4 auf 11,2 zu 1.'}
  case 'cams':return {...p,name:'Street Port',rotorTile:2,description:'Größere Einlassfenster öffnen vier Grad früher und schließen acht Grad später.'}
  case 'head':return {...p,name:'Sport-Seitenplatten',rotorTile:3,description:'Bearbeitete Kanäle legen die Öffnungen schneller frei. Mehr Querschnitt am Auslass.'}
  case 'headers':return {...p,name:'2-in-1-Krümmer',rotorTile:4,description:'Zwei gleich lange Rohre mit je 630 mm führen die Abgaspulse der beiden Rotoren zusammen.'}
  case 'diff':return {...p,name:'Drift-Sperrdifferenzial',description:'Mehr Traktion an der Hinterachse. Erleichtert den Übergang in einen gleichmäßigen Drift unter Last.'}
  case 'clutch':return {...p,description:'Verkürzt die Zugkraftunterbrechung beim Hochschalten von 135 auf 85 ms.'}
  case 'rack':return {...p,name:'Drift-Lenkgetriebe',description:'Kürzere Lenkübersetzung zum schnellen Gegenlenken bei großen Driftwinkeln.'}
  default:return p
 }
})
const v10Parts=parts.map(p=>{
 switch(p.id){
  case 'ecu':return {...p,name:'V10 Corsa-Steuergerät',description:'Mehr Füllung und früherer Zündzeitpunkt. Der Begrenzer bleibt bei 9.200 U/min.'}
  case 'pistons':return {...p,name:'V10 Schmiedekolben',description:'Zehn leichtere Kolben mit höherer Verdichtung verbessern das Drehmoment.'}
  case 'headers':return {...p,name:'5-in-1-Fächerkrümmer',description:'Zehn gleich lange Rohre mit je 510 mm bündeln die Abgaspulse beider Zylinderbänke.'}
  case 'intake':return {...p,name:'V10 Carbon-Airbox',description:'Kürzere Ansaugwege über dem Mittelmotor verbessern die Füllung bei hoher Drehzahl.'}
  case 'carbon':return {...p,name:'Carbon-Leichtbaupaket',description:'Leichtere Türen, Sitzschalen und Träger ergänzen das Carbon-Monocoque. Spart 36 kg.'}
  case 'clutch':return {...p,name:'Renn-Doppelkupplung',description:'Verkürzt das Hochschalten von 55 auf 35 ms und das Zurückschalten von 70 auf 49 ms.'}
  case 'wing':return {...p,name:'Aktiver Corsa-Flügel',description:'Breiteres Profil für mehr Abtrieb in Kurven und stärkere Luftbremse. Die aktive Verstellung bleibt erhalten.'}
  default:return p
 }
})
const muscleParts=parts.map(p=>{
 switch(p.id){
  case 'ecu':return {...p,venomTile:0,name:'V8 Sportsteuergerät',description:'Passt die Zündung an und erhöht die Zylinderfüllung. Der Begrenzer bleibt bei 6.600 U/min.'}
  case 'turbo':return {...p,venomTile:1,name:'Kompressor-Riemenscheibe',price:6900,description:'Die kleinere Scheibe dreht den Kompressor 2,69-mal statt 2,36-mal pro Kurbelumdrehung. Mehr Ladedruck und höherer Leistungsbedarf am Riemen.'}
  case 'intake':return {...p,venomTile:2,name:'Wasser-Ladeluftkühler',price:4900,description:'Ein größerer Wärmetauscher und kürzere Ansaugwege erhöhen die Luftdichte. Wiegt 4 kg mehr.'}
  case 'headers':return {...p,venomTile:3,name:'V8 Langrohrkrümmer',description:'Acht gleich lange Rohre mit je 780 mm führen in zwei getrennte Sammler.'}
  case 'diff':return {...p,venomTile:4,name:'Lamellen-Sperrdifferenzial',description:'Die Lamellensperre überträgt beim Herausbeschleunigen mehr Drehmoment an die Hinterräder.'}
  case 'exhaust':return {...p,name:'Duplex-Sportauspuff',description:'Zwei getrennte Abgaswege mit weniger Dämpfung und vier Titan-Endrohren. Spart 12 kg.'}
  default:return p
 }
})
const electricParts=['ecu','diff','short','long','carbon'].map(id=>{
 const p=parts.find(o=>o.id===id)
 return id==='ecu'?{...p,name:'Sport-Inverter',description:'Erhöht den Motorstrom für 265 Nm und hebt die Leistungsgrenze auf 115 kW an.'}:p
}).concat(parts.filter(p=>p.group===3||p.group===4))
export const catalogue=id=>id==='luma'?electricParts:id==='venom'?muscleParts:id==='veloce'?v10Parts:id==='akari'?rotaryParts:id==='briston'?lightweight:id==='kairo'?kairoParts:id==='falken'?v8Parts:parts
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
const purchaseFlags=new Map([['kairo','kairoPurchased'],['falken','falkenPurchased'],['briston','bristonPurchased'],['akari','akariPurchased'],['veloce','velocePurchased'],['venom','venomPurchased'],['luma','lumaPurchased']])
export const ownsCar=(state,id)=>!purchaseFlags.has(id)||state[purchaseFlags.get(id)]===true
export function readWorkshop(raw){
 const state={balance:valid(raw?.balance,999999999)?raw.balance:45000}
 for(const flag of purchaseFlags.values())state[flag]=raw?.[flag]===true
 for(const id of ['velora','orsini',...purchaseFlags.keys()]){
  const data=raw?.[id]
  const owned=Array.isArray(data?.owned)?[...new Set(data.owned.filter(key=>catalogue(id).some(p=>p.id===key)))]:[]
  const setups=[0,1,2].map(n=>{
   const ids=data?.setups?.[n]
   if(!Array.isArray(ids))return []
   return ids.filter(key=>owned.includes(key)).reduce(fitted,[])
  })
  state[id]={owned,setups,active:valid(data?.active,2)?data.active:0}
 }
 return state
}
export function grantCar(state,id){
 if(purchaseFlags.has(id))state[purchaseFlags.get(id)]=true
}
export function purchase(state,car){
 if(ownsCar(state,car.id)||!Number.isSafeInteger(car.price)||car.price<=0||state.balance<car.price)return false
 state.balance-=car.price
 grantCar(state,car.id)
 return true
}
export function changeSetup(state,id,action,key){
 const bay=state[id]
 if(!bay?.setups||!ownsCar(state,id))return false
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
