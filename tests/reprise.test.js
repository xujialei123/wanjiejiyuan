import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Dungeon} from '../core/dungeon.js'
import {pulse} from '../core/reprise.js'
import {control} from '../core/character.js'
import {partyService} from '../server/party.js'
import {createBag} from '../server/armory.js'
import {migrate,completeEcho} from '../server/journal.js'
import {profiles} from '../server/progress.js'
import {post,syncPost} from '../server/post.js'
import {echoes,echoNumber,echoLock} from '../config/reprise.js'
import {rewardSlots,letter} from '../config/post.js'
import {capacity} from '../config/armory.js'
import {gateX} from '../config/realms.js'
function room(map=0,reprise=true){
 const p={id:'p',job:'blade',online:true}
 const g=new Dungeon([p],false,map,()=>0,reprise)
 return {g,p,m:g.mobs[0]}
}
test('old and new characters unlock the same eight regular and eight independent gates',()=>{
 const b=createBag('mage'),p={job:'mage',cleared:true}
 const j=migrate(b,p)
 assert.equal(j.progress,1);assert.equal(echoNumber(j),0)
 for(let i=0;i<8;i++){
  assert.ok(echoLock([j],i))
  assert.ok(echoLock([{progress:8,echoes:i},{progress:7}],i))
  assert.equal(echoLock([{progress:8,echoes:i}],i),'')
  if(i>0)assert.ok(echoLock([{progress:8,echoes:i-1}],i))
  assert.equal(echoLock([{progress:8,echoes:8}],i),'')
 }
 for(const bad of [-1,8,9,'1',1.4,NaN])assert.ok(echoLock([{progress:8,echoes:8}],bad))
 j.progress=8
 assert.equal(echoNumber(j),0);assert.equal(echoLock([j],0),'')
})
test('eight distinct patterns and their sources are scoped to a single expedition room',()=>{
 const layouts=new Set()
 for(const [i] of echoes.entries()){
  const {g,p}=room(i),base=room(i,false).g
  assert.ok(g.mobs[0].max>base.mobs[0].max)
  assert.equal(base.runes,undefined)
  g.tick=g.nextPulse;p.x=900
  pulse(g,[p])
  assert.ok(g.runes.length>=2)
  const path=g.runes.map(a=>[a.x,a.z,a.rx,a.rz,a.total])
  assert.ok(path.flat().every(Number.isFinite))
  layouts.add(JSON.stringify(path))
  const caster=g.mobs.find(m=>m.id===g.runes[0].source)
  p.x+=200;caster.x-=500;p.z-=70
  pulse(g,[p]);assert.deepEqual(g.runes.map(a=>[a.x,a.z,a.rx,a.rz,a.total]),path)
  caster.break=25;pulse(g,[p]);assert.equal(g.runes.length,0)
  g.next(1,true);g.tick=g.nextPulse;pulse(g,[p])
  assert.ok(g.runes.length>0)
  g.next(2);assert.deepEqual(g.snapshot().runes,[])
 }
 assert.equal(layouts.size,8)
 for(const map of [8,9])assert.equal(room(map).g.reprise,undefined)
 const training=new Dungeon([{id:'p',job:'soul',online:true}],true,0,()=>0,true)
 assert.equal(training.runes,undefined)
})
function strike(setup,dir=1){
 const {g,p,m}=room()
 g.tick=g.nextPulse;pulse(g,[p])
 const a=g.runes[0];a.ttl=1;a.dir=dir
 setup(p,m,g)
 pulse(g,[p])
 return {g,p,m}
}
test('facing, block, jump, perfect dodge and reflection respect the telegraph, including a crossed caster',()=>{
 let t=strike((p,m)=>{p.face=-1;control(p,['d','f']);m.x=p.x-111})
 assert.equal(t.g.returns,1);assert.equal(t.p.hp,t.p.max)
 assert.equal(t.p.mark,t.m.x);assert.ok(t.p.reversal&&t.p.damage&&t.m.hp<t.m.max)
 assert.ok(t.g.events.some(e=>e.type==='盾反'))
 t=strike(p=>control(p,['a','f']))
 assert.equal(t.g.returns,0);assert.equal(t.p.max-t.p.hp,26)
 t=strike(p=>{p.brace=19});assert.equal(t.p.max-t.p.hp,8)
 for(const fn of [p=>p.h=84,p=>p.x+=157,p=>p.ward=30,p=>p.block=1,(p,m)=>m.hp=0]){
  t=strike(fn);assert.equal(t.p.hp,t.p.max)
 }
 t=strike(p=>{control(p,['shift']);p.x+=175})
 assert.equal(t.p.evades,1);assert.ok(t.p.riposte)
 t=strike(p=>control(p,['a','f']),-1)
 assert.equal(t.g.returns,1)
})
test('the eclipse cross hits once and a later beat can hit again',()=>{
 const {g,p}=room(7)
 g.tick=g.nextPulse;pulse(g,[p])
 g.runes[0].ttl=g.runes[1].ttl=1
 pulse(g,[p]);assert.equal(p.max-p.hp,47)
 assert.equal(g.runes.length,1);assert.equal(g.events.filter(e=>e.type==='hurt').length,1)
 p.safe=0;g.runes[0].ttl=1;pulse(g,[p]);assert.equal(p.max-p.hp,94)
})
test('full pack, forged choice, bulk claim and replay do not duplicate or lose a beacon gift',()=>{
 const b=createBag('soul'),j=migrate(b,{job:'soul'}),game={crew:1,map:1,tick:3060,reprise:true,result:'won'}
 j.progress=8;b.last={dust:0}
 assert.equal(completeEcho(b,game),0)
 assert.equal(completeEcho(b,{...game,map:0,result:'lost'}),0)
 assert.equal(completeEcho(b,{...game,map:0,reprise:false}),0)
 const worn=b.worn.slice()
 for(let i=0;i<8;i++){
  const run={...game,map:i}
  assert.equal(completeEcho(b,run),i+1);assert.equal(b.last.reprise.first,true)
  syncPost(b)
  const id='echo'+i,row=j.inbox[id],gift=letter(id,row,'soul')
  assert.match(gift.title,/归星/)
  const t=row.at
  completeEcho(b,{...run,tick:4300});assert.equal(b.last.reprise.first,false)
  completeEcho(b,{...run,tick:2530,crew:4});syncPost(b)
  assert.equal(j.inbox[id].at,t);assert.equal(j.beacons[i].solo,3060);assert.equal(j.beacons[i].team,2530)
 }
 assert.equal(j.progress,8);assert.deepEqual(b.worn,worn)
 assert.match(post(b,'soul',{op:'collectAll'}),/4 封待选择/)
 for(let a=0;a<4;a++){
  const id='echo'+(2*a+1),choices=rewardSlots(a,'echo')
  assert.ok(choices.every(i=>!rewardSlots(a,'choose').includes(i)))
  assert.throws(()=>post(b,'soul',{op:'collect',id,slot:0}))
  const n=b.items.length,req={op:'collect',id,slot:choices[3]}
  b.items.length=capacity
  assert.throws(()=>post(b,'soul',req));assert.ok(!j.inbox[id].taken)
  b.items.length=n
  post(b,'soul',req);const gear=b.items.at(-1)
  assert.ok(gear.lock&&gear.tier===6&&gear.origin===a&&gear.slot===req.slot)
  assert.throws(()=>post(b,'soul',req))
  syncPost(b);assert.ok(j.inbox[id].taken)
 }
})
test('tickets protect an entire team from stale ready and start packets and survive reconnect',()=>{
 const dir=mkdtempSync(join(tmpdir(),'wj-echo-')),files=profiles(dir)
 const client=()=>({readyState:1,bufferedAmount:0,close(){this.readyState=3},send(x){const m=JSON.parse(x);this[m.type]=m}})
 const service=partyService(()=>{},dir)
 const send=(q,type,data={})=>{delete q.error;service.message(q,{type,...data})}
 function create(leader,progress=8,echoes=0){
  const c=client(),job='blade',{key,data}=files.open(null,job),b=createBag(job)
  Object.assign(migrate(b,data),{progress,echoes})
  files.save(key,data,b);send(c,leader?'join':'create',{job,save:key,code:leader?.state.code})
  return c
 }
 const a=create(),b=create(a),c=create(a,1)
 const mode={enabled:true,map:0}
 send(a,'reprise',mode);assert.ok(a.error)
 send(a,'walk',{x:gateX(0),y:550});send(a,'gate',{map:0})
 send(a,'reprise',mode);assert.match(a.error.text,/深渊核心/)
 send(c,'leave');send(b,'ready');assert.ok(b.state.players[1].ready)
 send(b,'reprise',mode);assert.ok(b.error)
 send(a,'reprise',mode);assert.ok(a.state.reprise)
 const t=a.state.ticket
 assert.equal(b.state.ticket,t);assert.ok(!a.state.players[1].ready)
 const late=create(a,1);assert.ok(late.error)
 send(b,'ready');assert.ok(b.error)
 send(b,'ready',{ticket:t});assert.ok(a.state.players[1].ready)
 send(a,'reprise',{enabled:false,ticket:t,map:0});assert.ok(!b.state.players[1].ready)
 send(a,'reprise',{...mode,ticket:a.state.ticket})
 const ticket=a.state.ticket
 assert.notEqual(ticket,t)
 send(b,'ready',{ticket:t});assert.ok(b.error)
 send(b,'ready',{ticket})
 send(a,'start',{ticket:t});assert.equal(a.state.stage,'lobby')
 send(a,'start',{ticket});assert.equal(a.state.stage,'fight')
 for(let n=0;n<44;n++)service.step()
 assert.ok(a.state.game.runes.length)
 service.close(b);const d=client()
 send(d,'resume',{token:b.identity.token})
 assert.equal(d.state.ticket,ticket)
 assert.deepEqual(d.state.game.runes,a.state.game.runes)
 assert.equal(d.state.players[1].x,b.state.players[1].x)
 assert.equal(d.bag.bag.journal.progress,8)
})
