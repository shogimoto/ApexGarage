export function lightNames(id){
 if(id==='tokyo')return ['Dynamisch','Blaue Stunde','Violette Nacht','Mitternacht']
 return ['Dynamisch','Mittag','Abendsonne',id==='canyon'?'Sonnenuntergang':'Dämmerung']
}

export function readGraphics(rec,maxSamples){
 const aa=['off','fxaa','msaa'].includes(rec?.aa)?rec.aa:'msaa'
 return {aa:aa==='msaa'&&maxSamples<2?'fxaa':aa,fps:rec?.fps===true}
}

// Count complete main views, not physics ticks or individual mirror passes.
// Use unbounded wall time so slow frames are not mistaken for 10 FPS.
export function frameRate(){
 let start=null,frames=0
 return now=>{
  if(now==null||start===null||now<start){
   start=now??null
   frames=0
   return null
  }
  frames++
  const elapsed=now-start
  if(elapsed<500)return null
  const fps=1000*frames/elapsed
  start=now
  frames=0
  return Math.round(fps)
 }
}
