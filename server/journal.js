import {branches,routes} from '../config/game.js'
import {quests,relics} from '../config/realms.js'
import {capacity} from '../config/armory.js'
import {generate} from './armory.js'
export function migrate(b,p){
 b.journal??={active:{},done:[],routes:p.cleared?branches(p.job):[],proof:[],best:0,claims:[]}
 return b.journal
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
