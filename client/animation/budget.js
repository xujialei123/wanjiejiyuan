// Frame cost changes with the number of nearby heroes. Drop one tier early
// after sustained long frames, then wait for a stable recovery before raising it.
export function frameBudget(){
 let quality=0,count=0,misses=0,fast=0,pressure=0
 const reset=()=>{count=misses=fast=pressure=0}
 return elapsed=>{
  if(elapsed>250||elapsed<0){reset();return quality}
  if(elapsed>26)misses++
  pressure=elapsed>36?pressure+1:Math.max(0,pressure-1)
  count++
  if(quality<2&&(pressure>=5||count>=10&&misses>=count*.64)){
   quality++;reset()
  }else if(count>=48){
   fast=misses<3?fast+1:0
   if(misses>=12&&quality<2){quality++;reset()}
   else if(fast>=6&&quality>0){quality--;reset()}
   count=misses=pressure=0
  }
  return quality
 }
}
// Pick remote costumes by time since last paint. Animations, world position,
// damage, trails and the local character continue every frame. This prevents
// every ally becoming due on the same frame once frame time exceeds 41 ms.
export function remotePaints(players,id,time,tier,tracks,frame,visible){
 if(!tier||players.length<3)return null
 const due=[]
 for(const p of players){
  if(p.id===id||!visible(p))continue
  const last=tracks.get(p.id),age=time-(last?.drawn??-1e4)
  const strike=!!p.cast&&last?.action!==p.cast.id
  const priority=strike?95:p.dash||last?.face!==p.face?45:p.cast?20:p.walk?10:0
  if(age>=(priority?31:65)||strike)due.push({id:p.id,score:age+priority})
 }
 const budget=tier===1?2:1+(frame&1)
 return new Set(due.sort((a,b)=>b.score-a.score).slice(0,budget).map(q=>q.id))
}
