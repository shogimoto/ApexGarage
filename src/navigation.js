// Standard Gamepad indices. Return a single direction even for diagonal sticks.
// A held direction must be released after changing screens.
export function createNavigator(){
 let active=0,repeat=0,screen=null
 return (pad,dt,context)=>{
  const x=pad?.axes[0]||0,y=pad?.axes[1]||0
  let next=[12,13,14,15].find(i=>pad?.buttons[i]?.pressed)||0
  if(!next&&Math.max(Math.abs(x),Math.abs(y))>(active ? .32 : .55)){
   next=Math.abs(y)>=Math.abs(x)?(y<0?12:13):(x<0?14:15)
  }
  if(context!==screen){
   if(active)repeat=Infinity
   screen=context
  }
  if(!next){active=0;repeat=0;return 0}
  if(next!==active){
   active=next;repeat=.38
   return next
  }
  repeat-=dt
  if(repeat>0)return 0
  repeat=.125
  return next
 }
}
