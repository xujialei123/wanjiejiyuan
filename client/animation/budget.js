// Frame cost changes with the number of nearby heroes. Drop one tier early
// after sustained long frames, then wait for a stable recovery before raising it.
export function frameBudget(){
 let quality=0,count=0,misses=0,fast=0,pressure=0
 const reset=()=>{count=misses=fast=pressure=0}
 return (elapsed,startParty=false)=>{
  // On touch displays, let a crowded dungeon open at 1024 × 576 instead
  // of resizing twice in the first few frames. Stable play can rise to full.
  if(startParty&&quality===0){quality=1;reset()}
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
export function remotePaints(players,id,time,tier,tracks,frame,visible,elapsed=33,software=false){
 if(!tier||players.length<3)return null
 const due=[]
 for(const p of players){
  if(p.id===id||!visible(p))continue
  const last=tracks.get(p.id),age=time-(last?.drawn??-1e4)
  const strike=!!p.cast&&last?.action!==p.cast.id
  const priority=strike?95:p.dash||last?.face!==p.face?45:p.cast?20:p.walk?10:0
  if(age>=(priority?31:65)||strike)due.push({id:p.id,score:age+priority})
 }
 due.sort((a,b)=>b.score-a.score)
 // At 45-60 fps, one new ally per frame keeps three companions moving at
 // 15-20 fps. Pick up a second when two strikes or old samples coincide.
 const catchUp=elapsed>=25||due.length>1&&due[1].score>90
 // With no hardware depth buffer, catching up on a long frame can
 // itself stall the next frame. Spend that time on the local attack.
 const budget=software?1:tier===1?2:1+(catchUp?frame&1:0)
 return new Set(due.slice(0,budget).map(q=>q.id))
}
// Use a continuous phase for each monster instead of starting all their
// animation timers on the spawn frame. Warning and recoil transitions are
// immediate. Hit boxes, motion and telegraphs still run every frame.
export function sampleEnemy(cache,time,id,low,warning,hit,boss=false){
 if(cache.at==null||cache.warning!==warning||hit>cache.impact||time<cache.at)return true
 const period=warning||hit?1000/30:low&&!boss?80:50
 const age=time-cache.at
 if(age<period*.34)return false
 const phase=cache.beat??=(Number(id?.slice(1))||0)*.381966%1
 return Math.floor(time/period+phase)>Math.floor(cache.at/period+phase)
}
// Keep the nearest walkers animated without redrawing the entire crowd in
// a single tick. Actors still advance their positions and joint clocks on
// every paint. Age wins over priority after a short wait.
export function crowdPaints(visible,time,tracks,quality,moving){
 const pool=[]
 for(const [id,priority] of visible){
  const cached=tracks.get(id)
  if(cached?.drawn==null)continue
  const age=time-cached.drawn
  const period=priority>=2?32:priority?44:62
  if(age>=period)pool.push([id,age+priority*12])
 }
 pool.sort((a,b)=>b[1]-a[1])
 const count=!moving?3:quality===2?1:2
 const extra=pool[count]?.[1]>116?1:0
 return new Set(pool.slice(0,count+extra).map(e=>e[0]))
}
