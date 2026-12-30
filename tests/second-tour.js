// From a blank save to the final beacon via regular party messages.
// No stat fixtures, health resets, direct equipment edits or stage skips.
import {partyService} from '../server/party.js'
import {gateX} from '../config/realms.js'
import {rewardSlots} from '../config/post.js'
import {pilot} from './pilot.js'
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/tour')
mkdirSync(out,{recursive:true})
const saves=mkdtempSync(out+'/profiles-')
let game=partyService(()=>{},saves)
const group=process.argv.includes('--party'),roster=group?['tech','soul','shade','saint']:['tech']
const members=roster.map((job,i)=>({
 job,name:'信标'+(i+1),readyState:1,bufferedAmount:0,
 close(){this.readyState=3},
 send(raw){
  const m=JSON.parse(raw)
  if(m.type==='error')throw Error(this.name+' '+m.text)
  if(m.type==='bag')this.b=m.bag
  if(m.type==='state')this.s=m
  if(m.type==='identity'){this.id=m.id;this.save=m.save;this.token=m.token}
 }
}))
const leader=members[0],send=(q,type,data)=>game.message(q,{type,...data})
const enter=()=>{
 for(const [i,q] of members.entries())send(q,i?'join':'create',{job:q.job,name:q.name,code:leader.s?.code,save:q.save})
}
function fit(q){
 const arm=(op,uid,index)=>send(q,'armory',{op,uid,index})
 for(let slot=0;slot<12;slot++){
  const rank=x=>x.tier*3+x.level*8+(x.affix===0?2:0)+(x.lineage?3:0)
  const best=q.b.items.filter(x=>x.slot===slot).sort((a,b)=>rank(b)-rank(a))[0]
  if(best&&best.uid!==q.b.worn[slot])arm('wear',best.uid)
 }
 if(q.b.items.length>66)for(const x of q.b.items)if(!x.lock&&x.tier<4&&!q.b.worn.includes(x.uid))arm('salvage',x.uid)
 while(q.b.dust>=3){
  const x=q.b.items.filter(h=>q.b.worn.includes(h.uid)&&h.level<7).sort((a,b)=>a.level-b.level)[0]
  if(!x)break
  arm('enhance',x.uid)
 }
}
enter()
const stats=[]
for(const reprise of [false,true])for(let map=0;map<8;map++){
 if(leader.s.area!==(map>>1))send(leader,'area',{area:map>>1})
 for(const q of members){
  send(q,'post',{op:'collectAll'});fit(q)
 }
 send(leader,'walk',{x:gateX(map),y:556,arrive:true})
 send(leader,'gate',{map})
 if(reprise)send(leader,'reprise',{map,enabled:true})
 const ticket=leader.s.ticket
 for(const q of members.slice(1))send(q,'ready',{ticket})
 send(leader,'start',{ticket})
 let risk=0,tick=0
 const secret=map===2||map===5
 while(leader.s.stage==='fight'&&tick<18000){
  const g=leader.s.game
  if(g.runes?.length)risk++
  if(tick%3===0)for(const q of members)send(q,'keys',{keys:pilot(leader.s.players.find(p=>p.id===q.id),g,secret)})
  if(group&&reprise&&tick===180){
   const q=members[1];game.close(q)
   const peer=members[1]={job:q.job,name:q.name,close:q.close,send:q.send,readyState:1,bufferedAmount:0}
   send(peer,'resume',{token:q.token});assert.equal(peer.id,q.id);assert.ok(peer.s.reprise)
  }
  game.step();tick++
 }
 const g=leader.s.game
 const result={mode:reprise?'归星':'普通',map,rooms:g.room,tick,risk,returns:g.returns||0,hp:leader.s.players.map(p=>p.hp),wins:leader.s.stage}
 stats.push(result);console.log(JSON.stringify(result))
 assert.equal(leader.s.stage,'won')
 assert.equal(g.room,secret?4:3)
 assert.equal(risk>0,reprise)
 send(leader,'town')
 for(const q of members){
  const j=q.b.journal
  assert.equal(j.progress,reprise?8:map+1)
  if(!reprise)continue
  assert.equal(j.echoes,map+1)
  const id='echo'+map
  assert.ok(j.inbox[id])
  assert.equal(j.beacons[map][group?'team':'solo'],tick)
  const slot=map%2?rewardSlots(map>>1,'echo')[2]:undefined
  send(q,'post',{op:'collect',id,slot})
  if(slot!==undefined)assert.ok(q.b.items.some(x=>x.origin===map>>1&&x.slot===slot&&x.tier===6&&x.lock))
 }
}
for(const q of members)send(q,'leave')
game=partyService(()=>{},saves)
enter()
for(const q of members){
 assert.equal(q.b.journal.progress,8);assert.equal(q.b.journal.echoes,8)
 for(let n=0;n<8;n++)assert.ok(q.b.journal.inbox['echo'+n].taken)
 assert.equal(q.s.players.find(p=>p.id===q.id).name,q.name)
}
writeFileSync(out+'/results.json',JSON.stringify(stats,null,2))
console.log('PASS fresh to full second voyage, restart, retained rewards, party',members.length)
