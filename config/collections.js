import {sets,slots,totals,rating} from './armory.js'
import {heirlooms} from './realms.js'
import {regalia} from './wild.js'

// Group ids 0–2 are reforgeable, 3–6 are a permanent origin, 7 is the job pair.
// The same piece can legitimately count towards two different bonuses.
export const wardrobe=job=>[
 ...sets.map((x,i)=>({...x,icon:i,kind:'通用',parts:slots.map((_,n)=>n)})),
 ...regalia.map((x,i)=>({...x,icon:i+4,kind:'界域',parts:slots.map((_,n)=>n)})),
 {name:heirlooms[job][0],two:heirlooms[job][1],icon:3,kind:'职业',parts:[7,8]}
]
export const thresholds=i=>i===7?[2]:[2,4,6]
export function sizeOf(mask){
 let n=0
 for(let x=mask&4095;x;x&=x-1)n++
 return n
}
export const belongs=(x,i)=>!!x&&(i<3?x.set===i:i===7?!!x.lineage:x.origin===i-3)
export function recordSets(b){
 let h=b.setHistory
 if(!h){
  h=b.setHistory=Array(8).fill(0)
  // Older codices retained identity and quality only. Import what is known,
  // never infer an old random secondary family from the current roll.
  for(const key of Object.keys(b.codex||{})){
   const a=/^([ws])([0-3])-(1[01]|[0-9])$/.exec(key)
   if(a&&(a[1]==='w'||a[2]!=='3'))h[+a[2]+(a[1]==='w'?3:0)]|=1<<a[3]
   else if(/^c[012]$/.test(key))h[+key[1]]|=1<<11
   else if(/^a[0-3]$/.test(key))h[3+ +key[1]]|=1<<(10+key[1]%2)
   else if(/^d[0-7]$/.test(key))h[3+(key[1]>>1)]|=1<<(10+key[1]%2)
   else if(/^h[78]$/.test(key))h[7]|=1<<key[1]
  }
 }
 for(const x of b.items){
  if(!x)continue
  if(x.set>=0&&x.set<3)h[x.set]|=1<<x.slot
  if(x.origin!=null)h[3+x.origin]|=1<<x.slot
  if(x.lineage)h[7]|=1<<x.slot
 }
}
export function completion(b,i){
 let worn=0,held=0
 for(const x of b.items)if(belongs(x,i)){
  held|=1<<x.slot
  if(b.worn[x.slot]===x.uid)worn|=1<<x.slot
 }
 const seen=(b.setHistory?.[i]||0)|held,have=sizeOf(held),on=sizeOf(worn),next=thresholds(i).find(n=>n>on)
 return {worn,held,seen,have,on,next,known:sizeOf(seen)}
}
export function familyOf(row){
 const k=row.id[0],n=+row.id[1]
 return k==='s'||k==='c'?n:k==='w'||k==='a'?n+3:k==='d'?(n>>1)+3:k==='h'?7:-1
}
// Pick the next attainable threshold only. Keep every contributor already on,
// prefer vacant slots, then the best net power gain (including lost bonuses).
export function planKit(b,job,i){
 const {worn,on,next,have}=completion(b,i)
 if(!next||have<next)return
 const chosen=b.worn.slice(),before=totals(b),changes=[]
 const focus=i<3?i:b.focus
 const score=()=>totals({...b,worn:chosen,focus})
 let pool=b.items.filter(x=>belongs(x,i)&&!(worn&1<<x.slot))
 while(changes.length<next-on){
  let top,best=-Infinity
  for(const x of pool){
   const old=chosen[x.slot]
   chosen[x.slot]=x.uid
   const power=rating(job,score())+(old?0:10000)+x.tier/100+x.level/10000
   chosen[x.slot]=old
   if(power>best){best=power;top=x}
  }
  if(!top)return
  changes.push({old:b.items.find(x=>x.uid===chosen[top.slot]),item:top})
  chosen[top.slot]=top.uid
  pool=pool.filter(x=>x.slot!==top.slot)
 }
 const after=score()
 return {chosen,changes,focus,next,delta:rating(job,after)-rating(job,before),before,after,
  signature:[...b.worn,'to',...chosen,focus,rating(job,before),rating(job,after)].join('.')}
}
