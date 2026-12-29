import test from 'node:test'
import assert from 'node:assert/strict'
import {partyService} from '../server/party.js'
import {forfeit,Frontier} from '../server/frontier.js'
import {createBag,wildDrop,change} from '../server/armory.js'
import {transfer,forgeKeys,safe,canFight} from '../config/wild.js'
import {totals} from '../config/armory.js'
import {attacks,style,denStart} from '../config/foes.js'
import {enemy,think} from '../core/monster.js'
import {strike} from '../core/skill.js'
import {skills} from '../config/game.js'
function session(){
 const room=partyService(()=>{})
 const client=()=>({readyState:1,bufferedAmount:0,send(raw){const m=JSON.parse(raw);this[m.type]=m}})
 const act=(ws,type,data)=>room.message(ws,{type,...data})
 const enter=(a,b)=>{
  act(a,'create',{job:'blade'})
  if(b)act(b,'join',{job:'tech',code:a.state.code})
  act(a,'fieldGate');assert.ok(a.error);assert.ok(!a.state.gate)
  act(a,'walk',{x:2710,y:550,arrive:true});act(a,'fieldGate')
  if(b){act(a,'start');assert.ok(!a.seat.field);act(b,'ready')}
  act(a,'start')
  return a.seat.field
 }
 return {room,client,act,enter}
}
test('shared safe camp, same-party immunity, hostile flag, equipped loss, pickup and respawn',()=>{
 const {room,client,act,enter}=session(),a=client(),b=client(),c=client()
 const f=enter(a,b);assert.equal(enter(c),f)
 const p=a.seat.p,q=c.seat.p,r=b.seat.p,bag=c.seat.bag
 assert.equal(f.players.length,3);assert.ok(safe(p))
 act(a,'fieldAction',{op:'mode'})
 assert.equal(canFight(p,q),false)
 p.x+=412;q.x+=451;r.x+=451
 assert.ok(!canFight(p,r));assert.ok(!canFight(q,p));assert.ok(canFight(p,q))
 const uid=bag.items[0].uid;bag.worn[0]=uid;bag.presets[0]=bag.worn.slice()
 f.random=()=>0;q.hp=1;f.duel(p,skills.slash,1);room.step()
 assert.equal(q.hp,0);assert.ok(p.red);assert.equal(f.piles.length,1);assert.equal(bag.worn[0],0);assert.equal(bag.presets[0][0],0)
 assert.equal(bag.items.length,5);assert.equal(a.seat.bag.items.length,6)
 act(a,'fieldAction',{op:'pickup'});act(a,'fieldAction',{op:'pickup'})
 assert.equal(a.seat.bag.items.length,7);assert.equal(new Set(a.seat.bag.items.map(x=>x.uid)).size,7)
 assert.equal(f.piles.length,0)
 for(let i=0;i<305;i++)room.step()
 assert.ok(q.hp&&safe(q))
 assert.equal(c.state.game.wild,true);assert.ok(!JSON.stringify(c.state).includes('presets'))
 act(a,'fieldAction',{op:'return'});assert.equal(b.state.stage,'lobby');assert.equal(f.players.length,1)
 act(c,'fieldAction',{op:'return'});assert.equal(f.players.length,0);assert.equal(c.seat.bag.items.length,5)
})
test('unclaimed gear expires, bound items stay, monster deaths roll 20% or 50%',()=>{
 const b=createBag('blade')
 for(const q of b.items)q.lock=true
 assert.equal(forfeit(b,true,()=>0),undefined)
 b.items[0].lock=false;b.items[0].relic='heavy'
 assert.equal(forfeit(b,true,()=>0),undefined)
 b.items[2].lock=false
 assert.equal(forfeit(b,false,()=>.2),undefined)
 assert.equal(forfeit(b,true,()=>.5),undefined)
 assert.ok(forfeit(b,true,()=>.499))
 const {room,client,enter}=session(),a=client(),f=enter(a)
 f.random=()=>.19;a.seat.p.x=1700;a.seat.p.hp=0;room.step()
 assert.equal(f.piles.length,1);f.tick+=2700;room.step();assert.equal(f.piles.length,0)
})
test('boss shares HP across rooms, awards to participants only, no double claim, timed respawn',()=>{
 const {room,client,enter}=session(),a=client(),b=client(),c=client(),f=enter(a)
 enter(b);enter(c)
 const king=f.mobs.find(m=>m.zone===0&&m.world!=null)
 for(const s of f.seats.values())Object.assign(s.p,{x:king.x-60,z:king.z})
 strike(f,a.seat.p,king,{power:1200,poise:30})
 strike(f,b.seat.p,king,{power:4000,poise:30})
 room.step();room.step();room.step()
 assert.equal(king.hp,0);assert.equal(a.state.game.bossHp,0)
 for(const s of [a.seat,b.seat]){
  assert.equal(s.bag.items.length,7);assert.equal(s.bag.items.at(-1).artifact,0)
 }
 assert.equal(c.seat.bag.items.length,6)
 f.tick=king.until-1;room.step();assert.ok(f.mobs.find(m=>m.id===king.id).hp>0)
})
test('all breeds and guardians use their own moves, valid timings and impact events',()=>{
 const ids=new Set()
 for(let n=0;n<attacks.length;n++){
  const m=enemy([n>=21&&n<denStart?'gate':n===18?'wing':n===20?'prism':'shell',153,0],0,1)
  if(n<18)m.breed=n
  const k=Math.floor((n-21)/2)
  if(n>=denStart){m.warden=n-denStart;m.turn=0}
  else{
   if(k>=9)m.world=k-9
   if(k>=0)m.turn=(n-21)%2
  }
  m.cd=0
  const events=[],g={map:k,emit:x=>events.push(x),mobs:[m]}
  const p={x:121,z:0,h:0,hp:500,mp:50,star:40,ward:0}
  const move=style(m,k);ids.add(move);assert.equal(move,n)
  think(g,m,[p]);assert.ok(m.warn,attacks[n].name)
  for(let i=0;i<attacks[n].frames;i++)think(g,m,[p])
  assert.ok(events.includes('swing'));assert.equal(m.move,n)
 }
 assert.equal(ids.size,attacks.length)
})
test('forging transfers without cloning, rebinding or overwriting unique effects',()=>{
 const b=createBag('tech'),a=b.items[0],x=b.items[2]
 x.slot=a.slot
 Object.assign(a,{level:8,gem:1,enchant:2,roll:6,core:1})
 b.last={dust:0,recycled:0}
 const key=it=>forgeKeys.map(k=>it[k])
 const before=key(a),after=key(x);x.origin=2
 change(b,'tech','inherit',x.uid,a.uid)
 assert.deepEqual(key(x),before);assert.deepEqual(key(a),after);assert.equal(x.origin,2)
 assert.throws(()=>transfer(x,x));assert.throws(()=>transfer(x,b.items[1]))
 a.lock=true;assert.throws(()=>change(b,'tech','inherit',x.uid,a.uid))
 for(let i=0;i<4;i++){
  const gift=wildDrop(b,'tech',i,'world',()=>.5);assert.equal(gift.artifact,i)
  b.worn[gift.slot]=gift.uid
  assert.ok(totals(b).artifacts.includes(i))
 }
})
