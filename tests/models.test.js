import test from 'node:test'
import assert from 'node:assert/strict'
import {animate} from '../client/animation/rig.js'
import {skills,routes} from '../config/game.js'
import {order} from '../config/identity.js'
import {cervical} from '../client/animation/skull.js'
import {footwork} from '../client/animation/tailoring.js'
import {appearance} from '../client/animation/materials.js'
import {ascendant,worn,trade,routeColors} from '../client/animation/adornment.js'
import {sentinel,membrane,flyerBody,reaper,toadstool,leviathan,crownPiece,eliteMark} from '../client/animation/creatures.js'
import {kiteWing} from '../client/animation/wildlife.js'
import {defeatSpan,defeatPose,collectFallen} from '../client/animation/defeat.js'

function recorder(limit){
 const log=[]
 const finite=a=>assert.ok(a.every(Number.isFinite),'non-finite '+a)
 const tile=id=>assert.ok(Number.isInteger(id)&&id>=0&&id<limit,'tile '+id)
 const span=(nodes,n)=>{
  assert.ok(nodes.length>=2&&nodes.length*n<=256&&nodes.length<=68,'buffer overflow')
  for(const p of nodes){finite(p.slice(0,4));if(p[4]!=null)finite([p[4]]);assert.ok(p[3]>=0)}
  log.push(nodes.map(p=>p.slice(0,4).map(Math.round)))
 }
 return {log,
  loft:(nodes,c,N=7)=>{finite([c]);span(nodes,N)},
  cloth:(nodes,id,N=10)=>{tile(id);span(nodes,N)},
  ball:(...a)=>{finite(a);log.push(a.map(Math.round))},
  crystal:(...a)=>{finite(a);log.push(a.map(Math.round))},
  panel(rows,id){
   tile(id)
   assert.ok(rows.length*rows[0].length<=256)
   for(const row of rows){
    assert.equal(row.length,rows[0].length)
    for(const p of row){finite(p);assert.ok(p[3]>=0&&p[3]<=1&&p[4]>=0&&p[4]<=1)}
   }
   log.push(rows.flat().map(p=>p.slice(0,3).map(Math.round)))
  }}
}

test('every advanced route has its own regalia that fits the mesh buffer',()=>{
 assert.deepEqual(Object.keys(routeColors).sort(),Object.keys(routes).sort())
 const seen=new Set()
 for(const [route,{job,ultimate}] of Object.entries(routes))for(const low of [false,true]){
  const p={job,route,hp:1,h:0,combo:0,face:1},cache={}
  for(const t of [-1,5,skills[ultimate].frames[0],skills[ultimate].end-1]){
   p.cast=t<0?null:{id:ultimate,t,ultimate:true}
   const r=animate(p,t+10,cache),m=recorder(80)
   ascendant(m,r,p,low)
   assert.ok(m.log.length,route)
   if(t<0&&!low)seen.add(JSON.stringify(m.log))
   const none=recorder(80)
   ascendant(none,r,{...p,warden:1},low);ascendant(none,r,{...p,detail:true},low)
   assert.equal(none.log.length,0)
  }
 }
 assert.equal(seen.size,12)
})

test('equipment slots and resident trades add visible parts',()=>{
 for(const [theme,job] of order.entries())for(const low of [false,true]){
  const p={job,hp:1,h:0,combo:0,face:1,walk:true,travel:40},r=animate(p,60,{}),spec=appearance(p),hip=spec.bodySize[2]
  const count=signet=>{
   const m=recorder(80),q={...p,signet}
   worn(m,r,q,theme,cervical(r),hip,0xffcc66,low)
   footwork(m,r,q,theme,spec,hip,!!spec.body,low,low?8:12)
   return m.log.length
  }
  const bare=count(0)
  for(const bit of [2,0x400,0x800,...(theme===3?[]:[4]),...(low?[]:[8,64])])assert.ok(count(bit)>bare,job+' slot '+bit)
  count(0xfff|5<<12)
 }
 const looks=new Set()
 for(let job=0;job<4;job++)for(const low of [false,true]){
  const r=animate({job,citizen:true,step:1,speed:1,hp:1,h:0,face:1,walk:true},30,{}),m=recorder(80)
  trade(m,r,job,15,low,false)
  assert.ok(m.log.length)
  if(!low)looks.add(JSON.stringify(m.log))
 }
 assert.equal(looks.size,4)
})

test('new creature bodies and guardian regalia stay valid in every pose',()=>{
 const head=()=>{}
 for(const low of [false,true])for(const [wind,hit,run] of [[0,0,0],[1,0,0],[0,1,0],[.3,.2,1]])for(const forge of [false,true]){
  const d={t:1.7,wind,hit,run,low,forge,light:0x88ccff,dark:0x222244,plate:0x6677aa,stagger:0,hurt:0,air:0}
  const m=recorder(96)
  for(const k of ['lens','orb','wisp','eye'])sentinel(m,{...d,k})
  for(const k of ['wasp','bat','kite'])flyerBody(m,{...d,k},0,-77)
  for(const z of [-10,10]){membrane(m,{...d,k:'bat'},0,-77,z,wind*2-1);kiteWing(m,{...d,k:'kite'},0,-77,z,wind*2-1)}
  reaper(m,{...d,k:'mantis'},head);toadstool(m,{...d,k:'cap'});leviathan(m,{...d,k:'soarer',boss:true,rage:forge},head)
  eliteMark(m,{...d,k:'scrap'},0,-92)
  for(const k of ['lion','engine','stag','fox','wraith','knight','paladin','smith']){
   const before=m.log.length
   crownPiece(m,{...d,k,boss:true,rage:forge},-20,-120)
   assert.ok(m.log.length>before,k)
  }
  for(let world=1;world<8;world++)crownPiece(m,{...d,k:'knight',world,boss:true,rage:forge},-20,-120)
 }
})

test('defeat poses play once for a fresh kill and fade out',()=>{
 for(const f of ['float','wing','biped','crawler','beast']){
  for(let u=0;u<=1;u+=.05)assert.ok(Object.values(defeatPose(f,u,-20)).every(Number.isFinite))
  assert.equal(defeatPose(f,0).alpha,1)
  assert.equal(defeatPose(f,1).alpha,0)
 }
 const mob={id:'e1',kind:'shell',hp:5},tracks=new Map([['mob:e1',{mob,seen:1000,scene:'a'}]])
 const yes=()=>true
 assert.equal(collectFallen(tracks,[mob],1010,'a',yes).length,0)
 assert.equal(collectFallen(tracks,[],1020,'a',yes).length,1)
 assert.equal(collectFallen(tracks,[],1020+defeatSpan(false),'a',yes).length,0)
 assert.equal(collectFallen(tracks,[],2000,'a',yes).length,0)
 for(const [time,scene,visible] of [[1010,'b',yes],[1500,'a',yes],[1010,'a',()=>false]]){
  tracks.set('mob:e1',{mob,seen:1000,scene:'a'})
  assert.equal(collectFallen(tracks,[],time,scene,visible).length,0)
 }
})
