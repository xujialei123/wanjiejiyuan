import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {errands,relay,routesOfPost,stateOf,waypoint} from '../config/errands.js'
import {letter,postalCount,cardLimit,rewardSlots} from '../config/post.js'
import {planKit,completion,wardrobe,familyOf} from '../config/collections.js'
import {archive,catalog} from '../config/codex.js'
import {capacity,totals} from '../config/armory.js'
import {order,signet,setMark} from '../config/identity.js'
import {gateX} from '../config/realms.js'
import {itinerary} from '../config/voyage.js'
import {fits,camp,slide,clearRay,safe,atlas} from '../config/atlas.js'
import {partyService} from '../server/party.js'
import {postcard,post,side,syncPost,advanceSide,setKit} from '../server/post.js'
import {createBag,generate} from '../server/armory.js'
import {Frontier} from '../server/frontier.js'

function bag(progress=0){
 const b={...createBag('soul'),last:{dust:0,recycled:0},journal:{progress}}
 syncPost(b)
 return b
}
const act=(b,id,op,options={},a=id>>2)=>side(b,{id,op,...options},a,()=>true,()=>true)
const get=(b,id,slot)=>post(b,'soul',{id,op:'collect',slot})
function complete(b,q,reply=0){
 act(b,q.id,'take')
 const a=routesOfPost[q.area]
 if(!q.part)act(b,q.id,'stamp',{answer:a.answer})
 else for(const [key,n] of q.steps)for(let i=0;i<n;i++)advanceSide(b,key,q.part===2?q.map:q.zone)
 assert.equal(stateOf(b.journal,q),'ready')
 act(b,q.id,'report',{reply})
}
test('four complete, sequential local arcs with two outcomes and voiced letters',()=>{
 assert.equal(errands.length,16)
 for(const reply of [0,1]){
  const b=bag(8),j=b.journal
  for(const q of errands){
   const {id,part,area}=q
   if(part<3)assert.equal(stateOf(j,errands[id+1]),'locked')
   assert.equal(stateOf(j,q),'new')
   assert.throws(()=>act(b,id,'take',{},area^1))
   complete(b,q,reply)
   assert.throws(()=>act(b,id,'report',{reply}))
   const key='side'+id,row=j.inbox[key],qLetter=letter(key,row,'soul')
   assert.equal(qLetter.prize.dust,q.prize.dust)
   if(part===3)assert.ok(qLetter.body.endsWith(routesOfPost[area].result[reply]))
   assert.equal(stateOf(j,q),'done')
   const slot=rewardSlots(area,q.prize.gear)[0]
   get(b,key,slot)
   if(q.prize.gear){
    const x=b.items.at(-1)
    assert.equal(row.uid,x.uid);assert.equal(x.origin,area);assert.ok(x.lock);assert.equal(x.slot,slot)
    assert.equal(x.tier,part===1?4:5)
   }
  }
  assert.equal(Object.keys(j.errands).length,16)
 }
})
test('chapter locks, NPC checks, wrong code, forged counts, wrong map and overcount',()=>{
 const b=bag()
 for(const n of [1,4,8,12,16,'0','constructor',-1])assert.throws(()=>act(b,n,'take'))
 assert.throws(()=>side(b,{id:0,op:'take'},0,()=>false,()=>true))
 act(b,0,'take')
 assert.throws(()=>side(b,{id:0,op:'stamp',answer:routesOfPost[0].answer},0,()=>true,()=>false))
 assert.throws(()=>act(b,0,'stamp',{answer:'abc'}))
 assert.throws(()=>act(b,0,'report',{seal:99}))
 act(b,0,'stamp',{answer:routesOfPost[0].answer});act(b,0,'report')
 act(b,1,'take');advanceSide(b,'find',1);advanceSide(b,'win',0)
 for(let i=0;i<5;i++)advanceSide(b,'wild',0)
 assert.deepEqual(b.journal.errands[1],{wild:2})
 assert.equal(stateOf(b.journal,errands[1]),'active')
})
test('every field relay is walkable from camp and only actionable nearby, in the correct zone',()=>{
 for(let z=0;z<8;z+=2){
  const dest=relay(z),p={...dest,...camp(dest)}
  assert.ok(clearRay(p,dest)&&fits(p,dest.x,dest.z,48)&&!safe(dest))
  assert.ok(atlas[z].sites.every(t=>Math.hypot(t.x-dest.x,t.z-dest.z)>240))
  const b=bag(8),f=new Frontier(z>>1,()=>{},()=>{},()=>.95)
  complete(b,errands[z*2]);act(b,z*2+1,'take')
  const s={p:{id:'a',online:true,job:'soul'},bag:b,r:{band:'solo'},taps:new Set()}
  f.enter(s);assert.deepEqual(waypoint(b.journal,s.p),dest)
  f.action(s,'investigate');assert.ok(!b.journal.errands[z*2+1].find)
  slide(s.p,dest.x-p.x,dest.z-p.z)
  assert.ok(Math.hypot(s.p.x-dest.x,s.p.z-dest.z)<1)
  s.p.stun=1;f.action(s,'investigate');assert.ok(waypoint(b.journal,s.p))
  s.p.stun=0;f.action(s,'investigate');assert.ok(!waypoint(b.journal,s.p))
  const m=f.mobs.find(m=>m.zone===z&&!m.pocket&&!m.elite&&!safe(m))
  Object.assign(s.p,{x:m.x,z:m.z});f.record(s.p,m,10)
  for(let n=0;n<errands[z*2+1].steps[1][1];n++)f.award(m)
  act(b,z*2+1,'report');complete(b,errands[z*2+2]);act(b,z*2+3,'take')
  assert.ok(waypoint(b.journal,s.p).hidden)
  const rare=f.mobs.find(m=>m.warden===z)
  Object.assign(s.p,{x:rare.x,z:rare.z,pocket:1})
  f.award(rare);assert.equal(stateOf(b.journal,errands[z*2+3]),'active')
  f.record(s.p,rare,70);f.award(rare)
  assert.throws(()=>act(b,z*2+3,'report',{reply:99}))
  act(b,z*2+3,'report',{reply:1})
 }
})
test('full bags keep entire rewards, bulk claim skips choices and cannot mint a duplicate',()=>{
 const b=bag()
 for(const q of errands.slice(0,3))complete(b,q)
 while(b.items.length<capacity)b.items.push(generate(b,'soul'))
 const before=structuredClone(b)
 assert.throws(()=>get(b,'side1'))
 assert.deepEqual(before,b)
 for(const id of ['__proto__','toString','side999','chapter2',0])assert.throws(()=>get(b,id))
 assert.throws(()=>post(b,'soul',{op:'archive',id:'side1'}))
 const text=post(b,'soul',{op:'collectAll'})
 assert.match(text,/满包留存 1/);assert.match(text,/1 封待选择/)
 assert.equal(b.dust,before.dust+12+14)
 b.items.splice(-2)
 post(b,'soul',{op:'collectAll'})
 assert.equal(b.items.length,capacity-1)
 assert.throws(()=>get(b,'side2',11))
 get(b,'side2',7);assert.throws(()=>get(b,'side2',7))
 const claimed=b.dust
 post(b,'soul',{op:'archive',id:'side2'});syncPost(b)
 post(b,'soul',{op:'collectAll'})
 assert.equal(b.dust,claimed);assert.equal(postalCount(b.journal).due,0)
})
test('legacy history counts canonical parts once and tracks both families after salvage',()=>{
 const b=bag()
 delete b.setHistory
 b.items=[];b.codex={'w0-0':4,'w0-1':2,d0:5,a0:6,'s2-11':5,c2:6,h7:5,rbogus:6}
 archive(b)
 assert.equal(completion(b,3).known,3)
 assert.equal(completion(b,2).known,1)
 assert.equal(completion(b,7).known,1)
 const x=generate(b,'soul','elite',Math.random,{slot:3,set:0})
 x.origin=0
 b.items.push(x,{...x,uid:++b.serial});archive(b);syncPost(b)
 assert.equal(completion(b,3).have,1);assert.equal(completion(b,0).have,1)
 assert.ok(b.journal.inbox['set3-4'])
 get(b,'set3-4');b.items=[];archive(b);syncPost(b)
 assert.equal(completion(b,3).known,4)
 assert.throws(()=>get(b,'set3-4'))
})
test('every job has complete set sources, and the kit preview matches 2/4/6-piece combat effects',()=>{
 for(const job of order){
  const rows=catalog(job)
  wardrobe(job).forEach(({parts},i)=>{
   const b=bag()
   for(const slot of parts){
    assert.ok(rows.some(r=>familyOf(r)===i&&r.slot===slot))
    const x=generate(b,job,'elite',Math.random,{tier:5,slot,set:i<3?i:1})
    if(i===7)x.lineage=job
    else if(i>=3)x.origin=i-3
    b.items.push(x)
   }
   for(const n of i===7?[2]:[2,4,6]){
    const p=planKit(b,job,i)
    assert.equal(p.next,n);assert.equal(p.changes.length,2)
    assert.throws(()=>setKit(b,job,{op:'wear',index:i,signature:'stale'}))
    setKit(b,job,{op:'wear',index:i,signature:p.signature})
    const t=totals(b)
    assert.equal(i===7?t.heir:i<3?t.sets[i]:t.heritage[i-3],n)
    assert.deepEqual(t,p.after)
   }
   assert.equal(planKit(b,job,i),undefined)
  })
 }
})
const client=()=>({readyState:1,bufferedAmount:0,close(){},send(x){const m=JSON.parse(x);this[m.type]=m}})
test('only online teammates can receive cards, never rewards or private inventory',()=>{
 const service=partyService(()=>{}),a=client(),b=client(),c=client()
 service.message(a,{type:'create',name:'星星',job:'mage'})
 service.message(c,{type:'create',job:'soul'})
 service.message(b,{type:'join',job:'tech',code:a.state.code})
 const msg={type:'post',op:'send',to:b.identity.id,card:2,prize:{dust:9999},from:'假名'}
 service.message(c,msg);assert.ok(c.error)
 service.message(a,msg)
 const j=b.bag.bag.journal
 assert.equal(j.inbox.card1.from,'星星');assert.ok(!j.inbox.card1.prize)
 assert.ok(!a.bag.bag.journal.inbox.card1)
 assert.ok(!JSON.stringify(a.state).includes('inbox'))
 service.message(a,msg);assert.ok(a.error)
 service.message(b,{type:'post',op:'collect',id:'card1'});assert.ok(b.error)
 assert.equal(b.bag.bag.dust,24)
 for(let i=1;i<cardLimit;i++)postcard(j,'旅人',0,1)
 assert.throws(()=>postcard(j,'旅人',0,1))
 j.muteCards=true;delete j.inbox.card1;assert.throws(()=>postcard(j,'旅人',0,1))
})
test('a failed atomic rename cannot acknowledge, lose, or duplicate a claim across reconnects',()=>{
 const dir=mkdtempSync(join(tmpdir(),'wj-letter-'))
 try{
  const service=partyService(()=>{},dir),a=client(),b=client()
  service.message(a,{type:'create',job:'mage'})
  const msg={type:'post',op:'collect',id:'welcome'}
  const bad=join(dir,a.identity.save+'.json.tmp')
  mkdirSync(bad);service.message(a,msg)
  assert.ok(a.error);assert.equal(a.seat.bag.dust,24)
  assert.ok(!a.seat.bag.journal.inbox.welcome.taken)
  rmSync(bad,{recursive:true})
  service.message(a,msg);assert.equal(a.bag.bag.dust,36)
  service.message(a,{type:'leave'})
  service.message(b,{type:'create',job:'mage',save:a.identity.save})
  service.message(b,msg);assert.ok(b.error);assert.equal(b.seat.bag.dust,36)
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('changing rooms cannot reset the sender timer or bypass a mute',()=>{
 const service=partyService(()=>{}),a=client(),b=client(),rejoined=client()
 service.message(a,{type:'create',name:'星星',job:'mage'})
 service.message(b,{type:'join',job:'soul',code:a.state.code})
 const msg={type:'post',op:'send',to:b.identity.id,card:3}
 service.message(b,{type:'post',op:'mute'});service.message(a,msg)
 assert.match(a.error.text,/关闭/);assert.ok(!b.seat.bag.journal.inbox.card1)
 service.message(b,{type:'post',op:'mute'});service.message(a,msg)
 const save=a.identity.save
 service.message(a,{type:'leave'})
 service.message(rejoined,{type:'join',code:b.state.code,job:'mage',save})
 service.message(rejoined,msg)
 assert.match(rejoined.error.text,/稍等/)
 assert.ok(b.seat.bag.journal.inbox.card1);assert.ok(!b.seat.bag.journal.inbox.card2)
})
test('crest bits remain unsigned and independent from weapon, profession and den insignia',()=>{
 for(const job of order){
  const b=createBag(job)
  for(const x of b.items){b.worn[x.slot]=x.uid;x.origin=3;x.set=2}
  const sword=b.items[0];sword.level=10;sword.tier=7
  const den=generate(b,job,'elite',()=>.21,{tier:7,slot:11,set:0})
  den.hunt=7;b.items.push(den);b.worn[11]=den.uid
  const stamp=JSON.parse(JSON.stringify(signet(b)))
  assert.ok(stamp>0);assert.equal(stamp>>>28,15);assert.equal(stamp>>>20&255,128)
  assert.equal(stamp>>>15&31,10);assert.equal(stamp>>>12&7,7)
  const before=stamp&0x0fffffff
  for(const x of b.items)delete x.origin
  assert.equal(setMark(b),11)
  assert.equal(signet(b)&0x0fffffff,before)
  for(const x of b.items)x.set=-1
  assert.equal(setMark(b),0)
  for(const slot of [7,8]){
   const x=generate(b,job,'elite',()=>.1,{slot,set:1})
   x.lineage=job;b.items.push(x);b.worn[slot]=x.uid
  }
  assert.equal(setMark(b),8)
 }
})
test('ordinary dungeon play resolves each commission only in its assigned location and persists the letter',()=>{
 const service=partyService(()=>{}),hero=client(),other=client()
 const send=(type,data={})=>service.message(hero,{type,...data})
 send('create',{job:'soul'})
 service.message(other,{type:'join',code:hero.state.code,job:'mage'})
 const npc=n=>send('walk',{x:itinerary(n,hero.state.townTime,hero.state.area).x,y:565,arrive:true,npc:n})
 for(const q of errands.filter(x=>x.part===2)){
  const {id,npc:n,map,area}=q
  // Only past chapter unlocks and the first two errands are pre-completed.
  for(const s of [hero.seat,other.seat])s.p.progress=s.bag.journal.progress=8
  const j=hero.seat.bag.journal
  j.errands??={};j.errands[id-1]={done:true}
  send('area',{area});npc(n)
  send('side',{op:'take',id});assert.equal(stateOf(hero.seat.bag.journal,q),'active')
  send('walk',{x:gateX(map),y:560,arrive:true})
  send('gate',{map});service.message(other,{type:'ready'});send('start')
  assert.equal(hero.state.stage,'fight')
  const g=hero.seat.r.game
  assert.equal(g.map,map)
  // Traverse each real room; dispatch lethal damage to shorten the test.
  // Spawn, drop accounting, exit, settlement and save all run normally.
  for(let room=0;room<3;room++){
   assert.equal(g.wave,room);assert.equal(g.secret,false)
   if(room===1)assert.ok(g.mobs.some(m=>m.elite))
   for(const m of g.mobs)m.hp=0
   service.step()
   if(room<2)assert.equal(g.open,true)
   if(room===1)assert.equal(hero.seat.bag.journal.errands[id].elite,1)
   if(room===2)break
   hero.seat.p.x=1740;hero.seat.p.z=0
   for(let i=0;i<20&&g.wave===room;i++)service.step()
  }
  for(let i=0;i<70&&hero.seat.r.stage==='fight';i++)service.step()
  assert.equal(hero.state.stage,'won')
  assert.equal(stateOf(hero.seat.bag.journal,q),'ready')
  assert.ok(!other.seat.bag.journal.errands?.[id])
  send('town');npc(n);send('side',{op:'report',id})
  assert.ok(hero.bag.bag.journal.inbox['side'+id])
  assert.ok(!other.bag.bag.journal.inbox['side'+id])
  const p=rewardSlots(area,'choose')[0]
  send('post',{op:'collect',id:'side'+id,slot:p})
  const x=hero.bag.bag.items.at(-1)
  assert.ok(x.lock);assert.equal(x.origin,area);assert.equal(x.slot,p);assert.equal(x.tier,5)
  assert.ok(!hero.error)
 }
})
