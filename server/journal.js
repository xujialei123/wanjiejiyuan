import {echoes,echoNumber} from '../config/reprise.js'
import {branches,routes} from '../config/game.js'
import {chapters} from '../config/voyage.js'
import {quests,relics,trial} from '../config/realms.js'
import {capacity} from '../config/armory.js'
import {generate} from './armory.js'
export function migrate(b,p){
 b.journal??={active:{},done:[],routes:p.cleared?branches(p.job):[],proof:[],best:0,claims:[]}
 const j=b.journal
 // Pre-0.7.1 saves have a first-clear flag but no per-map history.
 if(!Number.isInteger(j.progress)){
  let n=p.cleared?1:0
  for(const [i,q] of quests.entries()){
   if(q.map>=0&&q.map<trial&&(j.done.includes(i)||j.active[i]>=q.goal))n=Math.max(n,q.map+1)
  }
  const v=j.voyage
  if(v)for(const ch of chapters.slice(0,v.chapter+(v.phase===3?1:0)))n=Math.max(n,ch.map+1)
  j.progress=j.best>0?trial:n
 }
 return j
}
// Only a resolved, numbered dungeon can light a beacon. Faster times
// and repeat rewards never advance past a missing first clear.
export function completeEcho(b,game){
 const j=b.journal,level=echoNumber(j),map=game.map
 if(!game.reprise||game.result!=='won'||j.progress!==trial||!Number.isInteger(map)||map<0||map>level||map>=trial)return level
 const first=map===level
 if(first)j.echoes=level+1
 const logs=j.beacons??={}
 const record=logs[map]??={visits:0}
 const mode=game.crew>1?'team':'solo'
 const improved=!record[mode]||record[mode]>game.tick
 if(improved)record[mode]=game.tick
 record.visits++
 const bonus=echoes[map].bonus
 b.dust+=bonus;b.last.dust+=bonus
 b.last.reprise={first,bonus,improved,mode,best:record[mode]}
 return j.echoes
}
export function quest(b,id,op){
 const j=b.journal,q=quests[id]
 if(!Number.isInteger(id)||!q||j.done.includes(id)||q.prev>=0&&!j.done.includes(q.prev))throw Error('委托尚未开放或已完成')
 if(op==='take'&&j.active[id]===undefined){j.active[id]=0;return}
 if(op!=='claim'||!(j.active[id]>=q.goal))throw Error('请先完成目标')
 delete j.active[id];j.done.push(id);b.dust+=q.dust
}
export function count(b,map,n=1){
 const j=b.journal
 for(const k of Object.keys(j.active)){
  const q=quests[k]
  if(map===q.map)j.active[k]=Math.min(q.goal,map===9?Math.max(n,j.active[k]):j.active[k]+n)
 }
}
export function certify(b,id){
 const j=b.journal
 if(!j.routes.includes(id))j.routes.push(id)
 if(!j.proof.includes(id)){j.proof.push(id);j.claims.push(id)}
}
export function redeem(b,job,id){
 const i=b.journal.claims.indexOf(id)
 if(i<0||routes[id]?.job!==job)throw Error('没有待领取的专武')
 if(b.items.length>=capacity)throw Error('请先腾出一个包裹空位，专武将为你保留')
 const x=generate(b,job,'boss',Math.random,{tier:5,slot:0,set:branches(job)[0]===id?0:1})
 x.relic=id;x.name=relics[id][0];x.atk+=5;x.lock=true
 b.items.push(x);b.found.push(x.uid);b.journal.claims.splice(i,1)
}
