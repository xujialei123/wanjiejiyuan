import test from 'node:test'
import assert from 'node:assert/strict'
import {partyService} from '../server/party.js'
test('authority, capacity, ready, disconnect, resume, host change',()=>{
 const room=partyService(()=>{})
 const client=()=>({readyState:1,bufferedAmount:0,close(){this.readyState=3},send(x){const m=JSON.parse(x);this[m.type]=m}})
 const [a,b,c,d,e]=Array.from({length:5},client)
 const act=(ws,type,data={})=>room.message(ws,{type,...data})
 act(e,'create',{job:{toString:0}});assert.ok(e.error);delete e.error
 act(a,'create',{job:'mage'})
 for(const w of [b,c,d,e])act(w,'join',{code:a.state.code,job:'blade'})
 assert.ok(e.error);assert.equal(a.state.players.length,4)
 assert.ok(!JSON.stringify(a.state).includes(b.identity.token))
 act(a,'start');assert.equal(a.state.stage,'lobby')
 act(a,'walk',{x:137,y:550});act(a,'gate',{map:0})
 for(const w of [b,c,d])act(w,'ready')
 act(b,'start');assert.equal(b.state.stage,'lobby')
 act(a,'start');act(a,'keys',{keys:['d'],damage:1e6,hp:1})
 room.step();room.step()
 assert.equal(a.state.players[0].hp,300);assert.ok(a.state.players[0].x>325)
 assert.deepEqual(a.state,b.state)
 act(a,'keys',{keys:['j']});act(a,'keys',{keys:[]});room.step();room.step()
 assert.equal(a.state.players[0].cast.id,'spark')
 room.close(b);act(e,'resume',{token:b.identity.token})
 assert.equal(e.identity.id,b.identity.id)
 act(a,'leave');assert.equal(e.state.host,e.identity.id)
})
