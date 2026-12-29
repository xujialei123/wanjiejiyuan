// Interpolate adjacent server samples without advancing simulated combat.
const mix=(a,b,t)=>a+(b-a)*t
export function tween(a,b,t){
 if(!a||a.id!==b.id||a.kind!==b.kind)return b
 const v={...b}
 for(const k of ['x','z','h','vy','travel','land','dodge','stun','down']){
  if(typeof a[k]==='number'&&typeof b[k]==='number'&&Math.abs(a[k]-b[k])<(k==='dodge'||k==='stun'?5:65))v[k]=mix(a[k],b[k],t)
 }
 if(b.cast&&a.cast?.id===b.cast.id&&b.cast.t>=a.cast.t){
  v.cast={...b.cast,t:mix(a.cast.t,b.cast.t,t)}
 }
 return v
}
let before,current,arrived
export function resetPlayback(){before=current=null}
export function receive(s,now){
 before=current;current=s;arrived=now
}
export function frameState(now){
 const s=current
 if(!before||before.game.room!==s.game.room||before.game.wave!==s.game.wave)return s
 const a=before.game,b=s.game,delta=b.tick-a.tick
 if(delta<=0||delta>6)return s
 const t=Math.max(0,Math.min(1,(now-arrived)*.06/delta))
 const blend=(old,list)=>list.map(v=>tween(old.find(x=>x.id===v.id),v,t))
 return {...s,players:blend(before.players,s.players),game:{...b,tick:mix(a.tick,b.tick,t),units:blend(a.units||[],b.units||[]),mobs:blend(a.mobs,b.mobs)}}
}
