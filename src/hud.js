import {race,levels,drivers,player,line} from './race'
import {Vector3} from 'three'
import {cfg,course,vehicle,engineProfile,length,track,car,at,wrap,PI,abs,sin,cos,min,max,clamp} from './physics'
export const $=id=>document.getElementById(id)
const accent='#ffda24',white='#ffffff',pad=n=>String(n).padStart(2,'0')
export const clock=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t)%60)+'.'+String(Math.floor(t*1000)%1000).padStart(3,'0')
let timer
export function toast(txt,time=2000){
 $('toast').textContent=txt;$('toast').className='show'
 clearTimeout(timer);timer=setTimeout(()=>$('toast').className='',time)
}
let summit,circuit,scale,originX,originY,profilePos=-1
const mapX=p=>originX-p.z*scale,mapY=p=>originY+p.x*scale
const plotY=h=>33-28*h/summit
export function rebuildMap(){
 if(course.straight)return
 profilePos=-1
 $('location').childNodes[1].textContent=course.name.toUpperCase()
 $('dist').textContent=(length/1000).toFixed(2).replace('.',',')+' KM'
// Elevations refer to the timing line, so the profile cursor and the
// lap clock cross the start together. Keep the SVG outline static.
summit=course.rise
const outline=Array.from({length:193},(_,i)=>(i?'L':'M')+(4+i)+' '+plotY(at(line+i*length/192).y).toFixed(2)).join('')
$('hillLine').setAttribute('d',outline)
$('hillArea').setAttribute('d',outline+'L196 35L4 35Z')
 const x=track.map(p=>p.x),z=track.map(p=>p.z)
 const left=min(...x),right=max(...x),top=min(...z),bottom=max(...z)
 scale=min(540/(bottom-top),336/(right-left))
 originX=300+(bottom+top)*.5*scale;originY=198-(left+right)*.5*scale
 circuit=new Path2D()
 for(const p of track)circuit.lineTo(mapX(p),mapY(p))
 circuit.closePath()
}
rebuildMap()
function drawHills(){
 const x=4+192*(race.me.dist<0&&abs(car.y)<.01?0:wrap(car.s-line,length)/length)
 const grade=Math.round(100*Math.tan(car.grade)*cos(car.yaw-car.a))
 write($('grade'),(grade>0?'+':grade<0?'−':'')+abs(grade)+' %')
 write($('elevation'),Math.round(car.y)+' m')
 if(abs(x-profilePos)<.08)return
 profilePos=x
 $('hillDistance').setAttribute('width',x.toFixed(2))
 $('hillDot').setAttribute('cx',x.toFixed(2))
 $('hillDot').setAttribute('cy',plotY(car.y).toFixed(2))
}

const map=$('map').getContext('2d'),g=$('tach').getContext('2d')
let lastMap=-2,lastDial=''
function drawMap(){
 if(race.trial&&abs(lastMap-car.s)<.4&&abs(car.u)>1)return
 lastMap=car.s
 map.clearRect(0,0,600,396)
 map.lineJoin='round'
 map.lineWidth=27;map.strokeStyle='#11192699';map.stroke(circuit)
 map.lineWidth=13;map.strokeStyle='#ffffff';map.stroke(circuit)
 const flag=at(line),fx=mapX(flag),fy=mapY(flag)
 map.lineWidth=6;map.beginPath();map.moveTo(fx,fy-20);map.lineTo(fx,fy+21);map.stroke()
 for(let j=0;j<3;j++)for(let k=0;k<4;k++){
 map.fillStyle=(j+k)%2?'#111926':'white';map.fillRect(fx+1+k*7,fy-24+j*7,7,7)
 }
 for(const b of race.rivals){
   if(b.finished!==null)continue
   map.beginPath();map.arc(mapX(b),mapY(b),10,0,2*PI)
   map.fillStyle=b.color;map.fill();map.lineWidth=4;map.strokeStyle='#0c1522';map.stroke()
 }
 map.save();map.translate(mapX(car),mapY(car));map.rotate(car.yaw)
 map.beginPath();map.moveTo(29,0);map.lineTo(-18,20);map.lineTo(-11,0);map.lineTo(-18,-20);map.closePath()
 map.strokeStyle='#1b1b21';map.lineWidth=9;map.stroke();map.fillStyle=accent;map.fill();map.restore()
}
const a0=-PI*1.12,span=1.24*PI
function arc(r,f,t,w,c){
 g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.arc(0,0,r,a0+span*f,a0+span*t);g.stroke()
}
function label(txt,x,y,size,c=white,w=700,it=true){
 g.fillStyle=c;g.font=(it?'italic ':'')+w+' '+size+'px barlow-condensed';g.fillText(txt,x,y)
}
function bar(x,y,w,bg,amt,fg){
 g.fillStyle=bg;g.fillRect(x,y,w,8);g.fillStyle=fg;g.fillRect(x,y,w*amt,8)
}
function drawDial(){
 const scale=Math.ceil(vehicle.engine.limit/1000)*1000,ticks=scale/200
 let v=Math.round(Math.hypot(car.u,car.v)*3.6),rpm=Math.min(1,car.rpm/scale)
 const drift=vehicle.drift&&car.u>4?Math.round(-Math.atan2(car.v,car.u)*180/PI):0
 const shaft=Math.round(car.rpm/10)*10
 const key=[vehicle.id,v,Math.round(car.motorKW),car.blower?.boost.toFixed(2),car.tc&&cfg.tractionMode,Math.round((car.tc?.reduction??0)*100),car.aero?.mode,Math.round(car.aero?.angle??0),drift,vehicle.drift?shaft:0,Math.round(rpm*500),car.gear,car.gas,car.brake,Math.round(car.split*100),car.turbo?.boost.toFixed(2)].join()
 if(key===lastDial)return
 lastDial=key
 g.setTransform(2,0,0,2,360,360);g.clearRect(-180,-180,360,288)
 let shade=g.createRadialGradient(0,0,10,0,0,177)
 shade.addColorStop(0,'#090f1a94');shade.addColorStop(.8,'#0c142061');shade.addColorStop(1,'#0c142000')
 g.fillStyle=shade;g.fillRect(-180,-180,360,275)
 arc(153,0,1,7,'#ffffff50');arc(153,vehicle.up/scale,1,7,'#ff4534');arc(153,0,rpm,8,accent)
 for(let i=0;i<=ticks;i++){
 let k=i/ticks,a=a0+k*span,r=i%5?137:128
 g.beginPath();g.moveTo(145*cos(a),145*sin(a));g.lineTo(r*cos(a),r*sin(a));g.lineWidth=i%5?1.8:3.5;g.strokeStyle=i>=Math.floor(vehicle.up/200)?'#ff5448':i%5?'#ffffffbc':white;g.stroke()
 if(i%5===0){g.textAlign='center';label(i/5,111*cos(a),111*sin(a)+7,21,i>=Math.floor(vehicle.up/200)?'#ff6458':white)}
 }
 g.save();g.rotate(a0+span*rpm)
 g.beginPath();g.moveTo(164,0);g.lineTo(120,-4);g.lineTo(118,4);g.closePath();g.fillStyle=accent;g.fill();g.restore()
 g.textAlign='center'
 g.save();g.translate(0,-65);g.transform(1,0,-.1,1,0,0);g.fillStyle=accent;g.beginPath();g.roundRect(-18,-17,36,35,5);g.fill();label(car.gear<0?'R':vehicle.engine.electric?'D':car.gear,0,12,34,'#0d1624',700,false);g.restore()
 label(v,-3,40,107,white,800)
 label('KM/H',0,67,19,'#fffeff')
 $('telemetry').hidden=!car.turbo&&!vehicle.drift&&!car.aero&&!car.blower&&!vehicle.engine.electric
 if(vehicle.engine.electric){
   $('telemetry').ariaLabel='Radleistung und Rekuperation'
   write($('boost'),Math.abs(Math.round(car.motorKW))+' kW')
   write($('split'),car.motorKW<-.5?'REKUPERATION':'FRONTANTRIEB')
 }
 $('telemetry').classList.toggle('limiting',(car.tc?.reduction??0)>.015)
 if(car.blower){
   $('telemetry').ariaLabel='Kompressordruck und Eingriff der Traktionskontrolle'
   const trim=Math.round(car.tc.reduction*100)
   write($('boost'),car.blower.boost.toFixed(2).replace('.',',')+' BAR')
   write($('split'),'TCS '+['STRASSE','SPORT','AUS'][cfg.tractionMode]+(trim>1?' −'+trim+' %':''))
 }
 if(car.aero){
   $('telemetry').ariaLabel='Aktive Aerodynamik und Flügelwinkel'
   write($('boost'),car.aero.mode==='RUHE'?'AERO':car.aero.mode)
   write($('split'),'FLÜGEL '+Math.round(car.aero.angle)+'°')
 }
 if(vehicle.drift){
   $('telemetry').ariaLabel='Drehzahl und Driftwinkel'
   write($('boost'),shaft.toLocaleString('de-DE')+' U/MIN')
   write($('split'),'DRIFT  '+(drift>0?'› ':drift<0?'‹ ':'')+abs(drift)+'°')
 }
 if(car.turbo){
   $('telemetry').ariaLabel='Ladedruck und Allradverteilung vorn zu hinten'
   const f=Math.round(car.split*100)
   write($('boost'),car.turbo.boost.toFixed(2).replace('.',',')+' BAR')
   write($('split'),'AWD  '+f+' / '+(100-f))
 }
 g.save();g.transform(1,0,-.22,1,0,0)
 bar(13,83,-82,'#ffffff48',car.brake,'#ff5142');bar(23,83,82,'#ffffff48',car.gas,'#62edb9')
 g.restore()
 label('LT',-99,93,15,'#ffffffc0');label('RT',107,93,15,'#ffffffc0')
}
export function hints(pad){
 $('startKey').textContent=pad?'A / RT':'W'
 $('gridKey').textContent=pad?'B':'Esc'
 $('setupKey').textContent=pad?'X':'P'
 $('padHelp').hidden=!pad
 $('hint').innerHTML=(pad?[['RT','Gas'],['LT','Bremse'],['LS','Lenken'],['Y','Kamera']]:[['W','Gas'],['S','Bremse'],['A D','Lenken'],['C','Kamera']]).map(([a,b])=>'<div>'+a.split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')+b+'</div>').join('')
}
const lights=Array.from($('signals').querySelectorAll('i'))
const tags=new Map(),rows=[]
function entry(parent,cls,markup){
 const el=document.createElement('div')
 el.className=cls;el.innerHTML=markup;$(parent).appendChild(el)
 return el
}
for(let i=0;i<5;i++)rows.push(entry('board','driver','<b></b><i></i><span></span><em></em>'))
for(let i=0;i<drivers.length;i++){
 if(i===player)continue
 const tag=entry('markers','marker','<b style="background:'+drivers[i][1]+'"></b><span>'+drivers[i][0]+'</span>')
 tag.hidden=true;tags.set(i,tag)
}
function write(el,s){
 s=String(s)
 if(el.textContent!==s)el.textContent=s
}
const worldPoint=new Vector3()
function markers(camera){
 const placed=[]
 const candidates=[]
 for(let b of race.rivals){
   const el=tags.get(b.id)
   el.hidden=true
   if(!b.visible||b.finished!==null)continue
   const pt=worldPoint
   const distance=worldPoint.set(b.x,b.y,b.z).distanceTo(camera.position)
   if(distance<6.2||distance>51)continue
   pt.set(b.x,b.y+1.64,b.z).project(camera)
   if(pt.z<0||pt.z>1||abs(pt.x)>.81||abs(pt.y)>.68)continue
   const x=(pt.x+1)*innerWidth/2,y=(1-pt.y)*innerHeight/2
   if((x<innerWidth*.24&&y<innerHeight*.47)||(x>innerWidth*.77&&y<innerHeight*.32))continue
   if($('hud').classList.contains('rearView')&&abs(x-innerWidth/2)<innerWidth*.19+62&&y<innerHeight*.18+46)continue
   candidates.push({el,x,y,b,distance})
 }
 for(const item of candidates.sort((a,b)=>a.distance-b.distance)){
   const {el,x,y,b,distance}=item
   if(placed.some(p=>abs(p.x-x)<128&&abs(p.y-y)<34)||placed.length>=3)continue
   el.hidden=false;write(el.firstChild,b.rank)
   el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-145%) scale('+clamp(1.23-distance*.011,.72,1)+')'
   placed.push(item)
 }
}
const sprintTimes=$('sprintBox').querySelectorAll('span')
export function hud(camera,best){
 const r=race,me=r.me,grid=r.phase==='grid'
 const time=me.next>0?(me.finished??r.time)-me.lapStart:0
 $('hud').classList.toggle('racing',!r.trial)
 $('hud').classList.toggle('live',r.phase==='run')
 $('gridAction').hidden=!grid
 $('signals').hidden=!grid&&!r.signal
 $('wrongway').hidden=r.wrong<.9
 $('hint').style.opacity=abs(car.u)>4||r.phase==='count'?'0':'1'
 $('mapblock').hidden=!!r.sprint
 $('sprintBox').hidden=!r.sprint
 if(r.sprint){
   write($('mode'),'VMAX-TEST')
   write($('lap'),Math.round(car.s).toLocaleString('de-DE')+' m')
   write($('time'),clock(r.time));write($('bestLabel'),'VMAX')
   write($('best'),r.sprint.peak.toFixed(1).replace('.',',')+' km/h')
   sprintTimes.forEach((span,i)=>write(span,r.sprint.times[i]?r.sprint.times[i].toFixed(2).replace('.',',')+' s':'–'))
 }else if(r.trial){
   write($('mode'),r.test?'TESTFAHRT':'ZEITFAHREN');write($('lap'),'RUNDE '+pad(me.times.length+1));write($('time'),clock(time));write($('best'),r.test?vehicle.name+' '+vehicle.model:best?clock(best):'--:--.---');write($('bestLabel'),r.test?'MODELL':vehicle.parts.length?'TUNING':'BESTZEIT')
 }else{
   write($('rank'),me.rank);write($('lapNo'),min(me.times.length+1,r.laps))
   write($('lapsMax'),' / '+r.laps)
   write($('difficulty'),levels[r.level].toUpperCase())
   write($('currentLap'),clock(max(0,time)))
   write($('raceClock'),clock(me.finished??r.time))
   write($('raceBest'),r.lapBest?clock(r.lapBest):'--:--.---')
   let first=clamp(me.rank-3,0,3)
   for(let j=0;j<rows.length;j++){
     let a=r.order[first+j],el=rows[j]
     const gap=a.dist-me.dist
     el.classList.toggle('self',a===me)
     write(el.children[0],a.rank);el.children[1].style.background=a.color
     write(el.children[2],a.name)
     const rounded=abs(gap)<10?abs(gap).toFixed(1).replace('.',','):Math.round(abs(gap))
     write(el.children[3],a===me?'—':a.finished!==null?'ZIEL':abs(gap)>=length?Math.floor(abs(gap)/length)+' Rd.':(gap>0?'−':'+')+rounded+' m')
   }
   for(let i=0;i<5;i++)lights[i].className=r.signal===6?'go':r.signal>i?'lit':''
   write($('go'),r.signal===6?'LOS!':'')
   markers(camera)
 }
 if(!r.sprint){drawMap();drawHills()}
 drawDial()
}
export function results(){
 const r=race,me=r.me
 $('finishMeta').textContent=course.name.toUpperCase()+'  /  '+r.laps+(r.laps===1?' RUNDE':' RUNDEN')+'  /  '+levels[r.level].toUpperCase()
 $('outcome').textContent=me.rank===1?'SIEG!':me.rank+'. PLATZ'
 $('totalResult').textContent=clock(me.finished)
 $('bestResult').textContent=clock(r.lapBest)
 standings()
 $('lapList').textContent=me.times.map((t,i)=>'R'+(i+1)+' · '+clock(t)).join('     /     ')
 $('results').hidden=false
 $('again').focus({preventScroll:true})
 $('finishPanel').scrollTop=0
}
export function standings(){
 const r=race,me=r.me
 $('resultsList').replaceChildren()
 for(const a of r.order){
   const t=a.finished===null?Math.ceil(r.laps*length-a.dist)+' m übrig':clock(a.finished)
   const pb=a.times.length?clock(min(...a.times)):'—'
   entry('resultsList','resultLine'+(a===me?' self':''),'<b>'+a.rank+'</b><i style="background:'+a.color+'"></i><span>'+a.name+'</span><em>'+pb+'</em><em>'+t+'</em>')
 }
}
