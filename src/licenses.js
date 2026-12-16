// Fixed stock cars keep the marks comparable across workshop setups.
// Distances use the same 3D arc lengths as the circuit and driving model.
import {courses} from './physics'

export const classes=[
 {id:'B',name:'Grundlagen',bonus:2000},
 {id:'A',name:'Fahrtechnik',bonus:3000},
 {id:'I',name:'International',bonus:5000},
 {id:'S',name:'Superlizenz',bonus:10000}
]
const gate=(metres,offset,width=3.1)=>({metres,offset,width})
const slalom=(count,spacing,side)=>Array.from({length:count},(_,i)=>
 gate((i+1)*spacing,(i%2?-1:1)*side*3.35,2.85))
function exam(code,title,routeId,car,start,metres,marks,tip,gates=[],zone=0,brake=0){
 const route=courses.find(r=>r.id===routeId)
 return {code,title,route,car,start,metres:metres||route.length,full:!metres,marks,tip,gates,zone,brake,
   tier:classes.findIndex(c=>c.id===code[0])}
}
// Bronze, silver and gold in integer milliseconds. Gate widths are the
// permissible deviations of the car centre, separate from the cone radius.
export const exams=[
 exam('B1','Der perfekte Start','costa','velora',-70,150,[10500,8000,7300],
  'Gib aus dem Stand Vollgas. Halte den Wagen gerade und fahre zwischen den doppelten Hütchen durchs Ziel.'),
 exam('B2','Punktlandung','silver','velora',45,245,[21000,14700,11750],
  'Bremse bei den drei Hütchen auf jeder Seite kräftig ab. Halte zwischen den Hütchenreihen an.',[],26,190),
 exam('B3','Der Scheitelpunkt','costa','orsini',50,300,[24000,16100,12800],
  'Fahre durch die drei Hütchentore. Beginne links, lenke rechts zum Scheitelpunkt und öffne die Lenkung am Ausgang.',
  [gate(75,-2.8),gate(165,3.35),gate(255,-2.6)]),
 exam('B4','Rhythmus im Slalom','silver','velora',55,395,[34500,21400,15200],
  'Fahre durch die fünf Hütchentore im Wechsel. Beginne links und behalte das nächste Tor im Blick.',slalom(5,67,-1)),
 exam('A1','Die erste Kehre','nero','falken',455,395,[30800,22100,18100],
  'Bremse vor der engen Linkskehre. Lenke erst ein, wenn der Wagen stabil ist, und beschleunige zum Ausgang.'),
 exam('A2','Bremsen bei Nässe','tokyo','kairo',1670,302,[21000,15900,13300],
  'Bremse auf der nassen Brücke bei den drei Hütchen je Seite. Bleib gerade und halte zwischen den Hütchenreihen an.',[],18,231),
 exam('A3','Brückensprint','silver','orsini',2810,805,[46000,33500,27300],
  'Nutze den Schwung der Brücke. Bremse vor dem langen Rechtsbogen und verbinde die drei Hütchentore zu einer weiten Linie.',
  [gate(338,-2.6),gate(556,3.35),gate(733,-2.6)]),
 exam('A4','Küstenpassage','costa','velora',310,815,[55000,39200,32700],
  'Verbinde die Kurven über der Küste. Bremse vor der Kuppe und halte den Wagen in der abschüssigen Galerie ruhig.'),
 exam('I1','Nachtslalom','tokyo','kairo',1530,453,[31800,21600,16900],
  'Sechs Hütchentore auf nasser Fahrbahn. Beginne rechts und nimm vor jedem Richtungswechsel etwas Gas zurück.',slalom(6,64,1)),
 exam('I2','Bremsen im Gefälle','nero','falken',2290,751,[40500,30600,25400],
  'Fahre aus dem Tunnel auf der linken Seite an die Rechtskehre heran. Plane im Gefälle einen längeren Bremsweg ein.',
  [gate(320,-2.9),gate(492,3.5),gate(633,-2.7)]),
 exam('I3','Über den Gipfel','silver','falken',1150,1440,[83000,61000,50500],
  'Beschleunige im Echo-Rock-Tunnel. Nimm vor der Kuppe Tempo heraus und bleib in den beiden Kehren nahe der Ideallinie.'),
 exam('I4','Lichter der Stadt','tokyo','orsini',2380,1430,[94000,70000,57900],
  'Meistere vom Minato-Tunnel aus den letzten Stadtsektor. Gib am Kurvenausgang behutsam Gas, damit das Heck ruhig bleibt.'),
 exam('S1','Küstenrunde','costa','velora',31,0,[158000,113000,91500],
  'Fahre eine vollständige Runde. Die engen Kurven hinter der Galerie verlangen Geduld am Gas.'),
 exam('S2','Gipfelrunde','nero','falken',31,0,[244000,182000,146000],
  'Fahre eine Runde über den Pass. Nutze den V8 am Berg und bremse vor den Kehren bergab früh.'),
 exam('S3','Mitternachtsrunde','tokyo','kairo',31,0,[231000,176000,141000],
  'Fahre eine Runde auf nassem Asphalt. Beschleunige erst wieder voll, wenn die Vorderräder gerade stehen.'),
 exam('S4','Das große Finale','silver','orsini',31,0,[292000,219000,179000],
  'Fahre eine vollständige Runde. Nutze die langen Geraden und bereite den Ausgang der letzten Kurve sorgfältig vor.')
]

export const medalNames=['Offen','Bronze','Silber','Gold']
export const medalPay=[0,600,1000,1600]
export function medal(task,ms){
 if(!Number.isSafeInteger(ms)||ms<task.metres*5)return 0
 return task.marks.filter(limit=>ms<=limit).length
}
export const completed=(book,tier)=>exams.filter(e=>e.tier===tier&&medal(e,book[e.code])).length
export const earned=(book,tier)=>classes[tier]!==undefined&&exams.every(e=>e.tier!==tier||medal(e,book[e.code]))
export const available=(book,tier)=>tier===0||earned(book,tier-1)
export const recommended=book=>exams.find(e=>!book[e.code])||exams.find(e=>medal(e,book[e.code])<3)||exams[0]
export function readLicenses(saved){
 const book={}
 for(const task of exams){
  const ms=saved?.[task.code]
  if(available(book,task.tier)&&medal(task,ms))book[task.code]=ms
 }
 return book
}
export function record(book,task,ms){
 const old=book[task.code],rank=medal(task,ms)
 const result={rank,old,pb:false,pay:0,diploma:false}
 if(!available(book,task.tier)||!rank||old&&old<=ms)return result
 book[task.code]=ms
 result.pb=true
 result.diploma=!old&&earned(book,task.tier)
 result.pay=medalPay[rank]-medalPay[medal(task,old)]+(result.diploma?classes[task.tier].bonus:0)
 return result
}
export function createRun(task){
 return {task,distance:0,peak:0,time:0,d:0,passed:0,held:0,done:null}
}
// Called at 120 Hz. Both the line and gate crossings are interpolated,
// including when a section crosses the circuit's lap seam.
export function assess(run,dist,time,c){
 if(run.done)return run.done
 const t=run.task,from=run.distance,then=run.time,side=run.d
 const fraction=s=>dist>from?Math.min(1,Math.max(0,(s-from)/(dist-from))):1
 run.distance=dist;run.time=time;run.d=c.d;run.peak=Math.max(run.peak,dist)
 const finish=(reason='',elapsed=time)=>{
  const ms=Math.max(1,Math.round(elapsed*1000))
  return run.done={ms,reason:reason||(ms>t.marks[0]?'Zeitlimit überschritten':'')}
 }
 if(c.impact>0)return finish('Leitplanke berührt')
 if(Math.abs(c.d)>8.15)return finish('Strecke verlassen')
 if(dist<run.peak-4)return finish('Falsche Fahrtrichtung')
 const g=t.gates[run.passed]
 if(g&&dist>=g.metres){
  const offset=side+(c.d-side)*fraction(g.metres)-g.offset
  if(Math.abs(offset)>g.width)return finish('Tor '+(run.passed+1)+' verfehlt · zu weit '+(offset>0?'rechts':'links'))
  run.passed++
 }
 if(t.zone){
  if(dist>t.metres+t.zone)return finish('Über die Haltezone hinaus')
  run.held=dist>12&&Math.hypot(c.u,c.v)<.48?run.held+time-then:0
  if(run.held>=.15)return finish(dist<t.metres?'Zu früh angehalten':'')
 }else if(dist>=t.metres){
  return finish('',then+(time-then)*fraction(t.metres))
 }
 if(Math.round(time*1000)>t.marks[0])return finish('Zeitlimit überschritten')
}
