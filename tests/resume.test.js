import test from 'node:test'
import assert from 'node:assert/strict'
import {partyService} from '../server/party.js'
function session(){
 const room=partyService(()=>{})
 const client=(id=undefined)=>({account:{id},readyState:1,bufferedAmount:0,close(code){this.code=code;this.readyState=3},send(raw){const m=JSON.parse(raw);this[m.type]=m}})
 const act=(ws,type,data={})=>room.message(ws,{type,...data})
 const a=client()
 act(a,'create',{job:'blade'})
 return {room,act,a,client}
}
test('town reload preserves position and facing, old socket close cannot evict new seat',()=>{
 const {room,act,a,client}=session()
 act(a,'walk',{x:2250,y:585,face:-1})
 const b=client(),bad=client('b'),token=a.identity.token
 act(bad,'resume',{token});assert.ok(bad.reset);assert.ok(a.seat)
 act(b,'resume',{token});room.close(a)
 assert.equal(a.code,4001);assert.equal(b.seat.p.online,true)
 assert.notEqual(b.identity.token,token)
 assert.deepEqual(b.state.street[0],{type:'walk',id:b.identity.id,x:2250,y:585,face:-1})
 const stale=client();act(stale,'resume',{token});assert.ok(stale.reset)
 room.close(b);b.seat.until=Date.now()-1
 const expired=client();act(expired,'resume',{token:b.identity.token});assert.ok(expired.reset)
})
test('disconnect in hidden field pocket restores both axes, same avatar, state and no stale movement',()=>{
 const {room,act,a,client}=session()
 act(a,'walk',{x:2710,y:550,arrive:true});act(a,'fieldGate');act(a,'start')
 const p=a.seat.p,f=a.seat.field
 f.travel(p,1,1,'X')
 p.x-=100;p.z-=33;p.hp-=15
 const expected=[p.id,p.zone,p.pocket,p.x,p.z,p.hp]
 act(a,'keys',{keys:['w','d']})
 room.close(a)
 for(let i=0;i<180;i++)room.step()
 const b=client();act(b,'resume',{token:a.identity.token})
 const q=b.state.players[0]
 assert.deepEqual([q.id,q.zone,q.pocket,q.x,q.z,q.hp],expected)
 assert.deepEqual(b.seat.r.inputs.get(q.id),[])
 act(b,'fieldAction',{op:'return'});assert.deepEqual(b.state.street,[])
})
