import test from 'node:test'
import assert from 'node:assert/strict'
import {partyService} from '../server/party.js'
import {migrate} from '../server/journal.js'
import {gateX,regionFor} from '../config/realms.js'
function session(){
 const room=partyService(()=>{})
 const client=()=>({readyState:1,bufferedAmount:0,send(raw){const m=JSON.parse(raw);this[m.type]=m}})
 const a=client(),b=client()
 const act=(type,opts,ws=a)=>room.message(ws,{type,...opts})
 act('create',{job:'tech',progress:8,cleared:true})
 const gate=map=>{
  act('walk',{x:gateX(map),y:530,arrive:true})
  act('gate',{map})
 }
 function clear(map,win=true){
  gate(map);assert.ok(a.state.gate)
  if(b.seat)act('ready',{},b)
  act('start');assert.equal(a.state.stage,'fight')
  const g=a.seat.r.game
  g.result=win?'won':'lost'
  room.step()
  assert.equal(a.state.stage,g.result)
  act('town')
 }
 return {a,b,client,room,act,gate,clear}
}
test('only sequential victories open one next dungeon, including after reload',()=>{
 const {a,act,clear,gate}=session()
 assert.equal(a.bag.bag.journal.progress,0)
 clear(0,false);assert.equal(a.bag.bag.journal.progress,0)
 for(let k=0;k<8;k++){
  const area=regionFor(k)
  act('area',{area});assert.equal(a.state.area,area)
  if(k%2===0){gate(k+1);assert.equal(a.state.gate,false)}
  if(area===3){gate(9);assert.equal(a.state.gate,false)}
  clear(k);assert.equal(a.bag.bag.journal.progress,k+1)
  assert.equal(a.bag.bag.last.unlocked,k+1)
  clear(k);assert.equal(a.bag.bag.journal.progress,k+1)
  assert.equal(a.bag.bag.last.unlocked,undefined)
  const save=a.identity.save
  act('leave');act('create',{job:'tech',save})
  assert.equal(a.state.players[0].progress,k+1)
 }
 act('area',{area:3});gate(9);assert.equal(a.state.gate,true)
})
test('newcomer cannot join ahead, skip through an open gate or travel with a veteran',()=>{
 const {a,b,act,clear,gate}=session()
 const join=()=>act('join',{code:a.state.code,job:'blade',progress:8},b)
 clear(0);gate(1);join();assert.ok(!b.seat)
 act('cancelGate');clear(1);act('area',{area:1});join();assert.ok(!b.seat)
 act('area',{area:0});join();assert.ok(b.seat)
 act('area',{area:1});assert.equal(a.state.area,0)
 gate(1);assert.equal(a.state.gate,false)
 clear(0);assert.equal(a.bag.bag.journal.progress,2);assert.equal(b.bag.bag.journal.progress,1)
 clear(1);act('area',{area:1});assert.equal(b.state.area,1)
})
test('legacy saves infer progress from clear flags and completed objectives, never uncompleted tasks',()=>{
 const infer=(cleared,j)=>migrate({journal:{done:[],active:{},...j}},{cleared}).progress
 assert.equal(infer(false,{}),0)
 assert.equal(infer(true,{active:{6:0}}),1)
 assert.equal(infer(true,{done:[0,7]}),2)
 assert.equal(infer(true,{active:{3:1}}),5)
 assert.equal(infer(true,{voyage:{chapter:2,phase:3}}),6)
 assert.equal(infer(true,{best:4}),8)
 assert.equal(infer(true,{progress:2,best:4}),2)
})
