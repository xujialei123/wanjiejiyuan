import {control} from '../../core/character.js'
import {playSkill} from '../../core/skill.js'
// Estimate lunge length from read-only silhouettes. Hits, cooldown display,
// HP, drops and remote entities are always read from authoritative snapshots.
const tick=1000/60
const noop=()=>{}
const visual=['x','z','h','vy','walk','ax','az','face','travel','land','cast','combo','brace','dash','dodge']
export function prediction(){
 let contacts=[],pending=[],held=[],seq=0,age=0,received=0,last=null,lastTime=0,base=null
 function input(keys,now){
  pending.push({keys,at:now,seq:++seq})
  if(pending.length>48)pending.shift()
  return seq
 }
 function receive(p,frame,now,mobs=[]){
  contacts=mobs
  if(!p||p.zone!==base?.zone||p.pocket!==base?.pocket||p.hp<=0||base&&p.route!==base.route||now-received>600&&base){
   last=null;pending=[];held=[];age=0
  }
  received=now;base=p
  while(pending.length&&pending[0].seq<=p.ack){
   const cmd=pending.shift()
   held=cmd.keys
   if(cmd.seq===p.ack){
    const sample=Math.max(0,Math.min(190,now-cmd.at-(frame-p.ackTick)*tick))
    age=age===0?sample:age*.72+sample*.28
   }
  }
 }
 function display(auth,v){
  const out={...auth}
  for(const name of visual)out[name]=v[name]
  return out
 }
 function paint(auth,now){
  if(!base||!auth.hp||auth.stun||auth.knock){last=null;return auth}
  const dt=Math.max(0,now-received)
  // Hold the most recent pose during a network stall. Replaying a rolling
  // window from a stale position would undo a released move or a dash.
  if(dt>240)return last?display(auth,last):auth
  const origin=Math.min(received-age,pending[0]?.at??Infinity)
  const horizon=Math.min(now,origin+13*tick)
  if(now>horizon&&last&&lastTime>=horizon)return display(auth,last)
  // Until the first ack, the first pending edge defines the replay horizon.
  const steps=(horizon-origin)/tick
  const n=Math.max(0,Math.min(13,pending.length?Math.ceil(steps):Math.round(steps)))
  const v={...base,cast:base.cast&&{...base.cast},buffer:base.buffer&&{...base.buffer},cd:base.cd.slice()}
  const g={contacts,mobs:[],bolts:[],emit:noop}
  let idx=0,k=held
  for(let i=n-1;i>=0;i--){
   let taps=null
   while(idx<pending.length&&pending[idx].at<=origin+(n-i)*tick){
    const next=pending[idx++].keys
    if(!taps)taps=[]
    for(const key of next)if(!k.includes(key))taps.push(key)
    k=next
   }
   const cmd=taps?.length?[...new Set([...k,...taps])]:k
   if(control(v,cmd))playSkill(g,v,cmd)
  }
  // Limit abrupt corrections from a late snapshot. Never carry a correction
  // across a reset, hit reaction, or a discontinuity in the server timeline.
  if(last&&now>lastTime&&now-lastTime<90){
   const frames=(now-lastTime)/tick
   for(const axis of ['x','z','h']){
    const delta=v[axis]-last[axis]
    const max=(axis==='h'?15:v.dash||last.dash||v.cast?19:v.zone!=null?8:axis==='z'?4.1:6)*frames
    if(Math.abs(delta)<110&&Math.abs(delta)>max)v[axis]=last[axis]+Math.sign(delta)*(max+.27*(Math.abs(delta)-max))
   }
  }
  last=v;lastTime=now
  return display(auth,v)
 }
 return {input,receive,paint}
}
