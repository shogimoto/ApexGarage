import * as T from 'three'
import {vehicle,length,locate,clamp,sin,cos,wrap} from './physics'

// Two guard rows make bilinear filtering continuous between adjacent tiles,
// including between the last bend and the next lap. Only upload changed tiles.
const W=256,rows=256,count=79,ht=rows+2,total=rows*count
const dx=14.254/W
const ink=new Uint8Array(W*ht*count)
export const treadMap=new T.DataArrayTexture(ink,W,ht,count)
treadMap.format=T.RedFormat
treadMap.minFilter=treadMap.magFilter=T.LinearFilter
treadMap.needsUpdate=true
export const sampleTraces=`
  float trackTile=fract(vLap.y)*${count}.;
  float uvRow=(fract(trackTile)*${rows}.+1.)/${ht}.;
  float fresh=texture(trackTrace,vec3(vLap.x,uvRow,floor(trackTile))).r;
  fresh*=1.-smoothstep(.26,.9,fw.y);
  used=mix(used,1.,fresh*.96);
`
let owner,last=null
const dirty=new Set()
function stroke(a,b){
  const ds=length/total
  const u=b.d-a.d,v=wrap(b.s-a.s+length*.5,length)-length*.5
  const square=u*u+v*v
  if(square<.000005||square>49)return false
  const radius=.176
  const left=Math.max(0,Math.floor((Math.min(a.d,b.d)-radius+7.127)/dx))
  const right=Math.min(W-1,Math.floor((Math.max(a.d,b.d)+radius+7.127)/dx))
  const bottom=Math.floor((a.s+Math.min(0,v)-radius)/ds)
  const top=Math.floor((a.s+Math.max(0,v)+radius)/ds)
  if(left>right)return false
  for(let y=bottom;y<=top;y++){
    const rel=(y+.5)*ds-a.s,row=wrap(y,total)
    const sheet=Math.floor(row/rows),line=row%rows
    const base=(sheet*ht+line+1)*W
    let changed=false
    for(let i=left;i<=right;i++){
      const side=(i+.5)*dx-7.127-a.d
      const t=clamp((side*u+rel*v)/square,0,1)
      const off=Math.sqrt((side-u*t)**2+(rel-v*t)**2)
      if(off>radius)continue
      const depth=clamp((radius-off)*15,0,1)*(.78+.18*Math.min(1,Math.abs(off-.062)*28))
      const weight=depth*(a.strength*(1-t)+b.strength*t)
      const idx=base+i
      const amount=Math.round(weight*232)
      if(amount>ink[idx]){ink[idx]=amount;changed=true}
    }
    if(!changed)continue
    dirty.add(sheet);treadMap.addLayerUpdate(sheet)
    if(line===0||line===rows-1){
      const other=wrap(sheet+(line===0?-1:1),count)
      ink.copyWithin((other*ht+(line===0?ht-1:0))*W,base,base+W)
      dirty.add(other);treadMap.addLayerUpdate(other)
    }
  }
  return true
}
export function recordTraces(c,session){
 if(owner!==session){
   owner=session
   last=null
   if(dirty.size){
     for(const i of dirty){ink.fill(0,i*W*ht,(i+1)*W*ht);treadMap.addLayerUpdate(i)}
     dirty.clear();treadMap.needsUpdate=true
   }
 }
 const hardBrake=clamp((c.brake-.76)/.24,0,1)
 const strength=clamp((Math.abs(c.u)-5)/11,0,1)*Math.max(hardBrake*.42,clamp((c.skid-.13)*1.43,0,1))
 if(!(strength>.016)||Math.abs(c.d)>8.95){last=null;return}
 const f=sin(c.yaw),r=cos(c.yaw)
 const half=(vehicle.rearTrack??1.73)/2
 const pair=[-half,half].map(x=>{
   const p=locate(c.x-f*vehicle.rear+r*x,c.z+r*vehicle.rear+f*x,c.s)
   return {d:p.d,s:p.s,strength}
 })
 if(last){
   const left=stroke(last[0],pair[0]),right=stroke(last[1],pair[1])
   if((left||right)&&treadMap.layerUpdates.size)treadMap.needsUpdate=true
 }
 last=pair
}

