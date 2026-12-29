import test from 'node:test'
import assert from 'node:assert/strict'
import {Frontier} from '../server/frontier.js'
import {createBag,change,syncGear} from '../server/armory.js'
import {atlas,terrain,clearRay,same,free,cell,slide,distance,fits,safe} from '../config/atlas.js'
import {control} from '../core/character.js'
import {strike,inBox,fly} from '../core/skill.js'
import {skills} from '../config/game.js'
import {mkdirSync,writeFileSync} from 'node:fs'

function team(area,n=2){
 const field=new Frontier(area,()=>{},()=>{},()=>.4)
 for(let id=1;id<=n;id++){
  const p={job:'tech',id,online:true},bag=createBag('tech')
  change(bag,p.job,'build',undefined,0);syncGear(p,bag)
  bag.last={dust:0,recycled:0}
  field.enter({p,bag,taps:new Set(),r:{band:id,inputs:new Map()},ws:{bufferedAmount:0}})
 }
 return field
}
const data=[]
function place(s,q){Object.assign(s.p,{x:q.x,z:q.z,transit:0,grace:0,stun:0})}
for(const a of atlas)test(a.name+' · walk all edges, ecology, doors, encounter, return',()=>{
 const field=team(a.zone>>1,1),s=field.seats.get(1),p=s.p
 p.zone=a.zone
 assert.ok(safe(p))
 for(const [key,axis,sign] of [['w','z',-1],['s','z',1],['d','x',1],['a','x',-1]]){
  const v=structuredClone(p)
  for(let i=0;i<80;i++)control(v,[key])
  assert.ok((v[axis]-p[axis])*sign>430)
 }
 const queue=[a.point('S')],seen=new Set([p.x+','+p.z]),route=new Map()
 let edges=0,walls=0
 for(const q of queue){
  for(const [dx,dz,key] of [[1,0,'d'],[-1,0,'a'],[0,1,'s'],[0,-1,'w']]){
   const x=q.x+dx*cell,z=q.z+dz*cell,k=x+','+z
   const walker={...p,x:q.x,z:q.z}
   slide(walker,dx*cell,dz*cell)
   if(!free(p,x,z)){
    assert.ok(distance(q,walker)<cell/2&&fits(walker,walker.x,walker.z))
    assert.ok(!clearRay({...p,x:q.x,z:q.z},{...p,x,z}))
    walls++;continue
   }
   assert.deepEqual([walker.x,walker.z],[x,z])
   edges++
   if(seen.has(k))continue
   seen.add(k);queue.push({x,z})
   route.set(k,[...(route.get(q.x+','+q.z)||[]),{x,z,key}])
  }
 }
 assert.equal(queue.length,a.rows.join('').replaceAll('#','').length)
 assert.ok(edges/2>=queue.length)
 const king=a.point('B')
 for(let i=0;i<32;i++)assert.ok(fits(p,king.x+Math.cos(i*.2)*185,king.z+Math.sin(i*.2)*185))
 field.action(s,'cross');assert.equal(p.zone,a.zone)
 const target=a.zone^1
 place(s,a.point('G'));field.action(s,'cross');assert.equal(p.zone,target)
 field.action(s,'cross');assert.equal(p.zone,target)
 for(let i=0;i<49;i++)field.step()
 field.action(s,'cross');assert.equal(p.zone,a.zone)
 const h=a.point('H')
 place(s,h);p.x-=36;p.ax=1;p.az=0
 field.action(s,'cross');assert.equal(p.pocket,0)
 for(let i=0;i<2;i++){field.breakSeal(p,skills.slash);field.tick+=12}
 field.action(s,'cross');assert.equal(p.pocket,1)
 assert.ok(field.mobs.some(m=>same(p,m)&&m.rare))
 const chest=terrain(p).sites.find(q=>q.key==='C'),before=s.bag.items.length
 place(s,chest);field.action(s,'cross');field.action(s,'cross')
 assert.equal(s.bag.items.length,before+1)
 assert.ok(a.slots.includes(s.bag.items.at(-1).slot))
 place(s,terrain(p).sites.find(q=>q.key==='X'));field.action(s,'cross');assert.equal(p.pocket,0)
 place(s,a.point('T'))
 if([3,5,7].includes(a.zone)){
  const hp=p.hp;field.tick=238;field.step();assert.equal(hp-p.hp,36)
  p.h=52;field.tick=478;field.step();assert.equal(hp-p.hp,36)
 }
 field.action(s,'cross');assert.equal(p.pocket,2)
 p.transit=0;field.action(s,'cross');assert.equal(p.pocket,0)
 p.transit=0;field.action(s,'cross');field.tick=5399;field.step();assert.equal(p.pocket,0)
 p.transit=0;field.action(s,'cross');assert.equal(p.pocket,0)
 for(const kind of ['mob','elite','boss']){
  const m=field.mobs.find(m=>same(p,m)&&(kind==='boss'?m.world!=null:kind==='elite'?m.elite:!m.elite&&m.world==null))
  place(s,m);p.z+=66;p.ax=0;p.az=-1
  assert.ok(inBox(p,m,skills.slash))
  assert.ok(!inBox(p,{...m,zone:target},skills.slash))
  field.random=()=>0
  const n=s.bag.items.length
  strike(field,p,m,{power:99999,poise:500});field.step()
  assert.equal(m.hp,0);assert.equal(s.bag.items.length,n+1)
  assert.ok(s.bag.fieldXP>0)
  field.tick=m.until-1;field.step();assert.ok(field.mobs.find(v=>v.id===m.id).hp>0)
 }
 const path=route.get(king.x+','+king.z)
 const group=team(a.zone>>1,4),boss=group.mobs.find(m=>m.zone===a.zone&&m.world!=null)
 for(const player of group.players)player.zone=a.zone
 // Real movement and ability input from camp, independent of teleport fixtures above.
 for(let i=0;i<6800&&boss.hp;i++){
  for(const seat of group.seats.values()){
   const q=seat.p,cmd=[]
   if(q.down)seat.index=0
   seat.index??=0
   const waypoint=path[seat.index]
   if(waypoint&&distance(q,waypoint)<9)seat.index++
   const next=path[seat.index]
   const closest=group.mobs.filter(m=>m.hp&&same(q,m)&&distance(m,q)<370&&clearRay(q,m)).sort((l,r)=>distance(l,q)-distance(r,q))[0]
   if(!safe(q)&&closest&&(!next||distance(closest,q)<280||closest===boss))cmd.push('v','l','k','j')
   else{
    const goal=next||boss
    if(Math.abs(q.x-goal.x)>6)cmd.push(q.x<goal.x?'d':'a')
    if(Math.abs(q.z-goal.z)>6)cmd.push(q.z<goal.z?'s':'w')
   }
   seat.r.inputs.set(q.id,cmd)
  }
  group.step()
 }
 assert.equal(boss.hp,0,'party boss hp '+boss.hp)
 assert.ok([...group.seats.values()].some(s=>s.bag.trophies?.includes(a.zone>>1)))
 data.push({zone:a.zone,cells:queue.length,edges:edges/2,walls,steps:path.length,ticks:group.tick})
 console.log(a.name,queue.length,edges/2,walls,group.tick)
})
test('no cross-layer duel, pile claim, projectile or attack through solid corners',()=>{
 const f=team(0),[p,q]=f.players,s=f.seats.get(1)
 const wall=atlas[0].rows[0].indexOf('#')*cell
 p.x=wall-25;p.z=240;p.pk=true
 q.x=p.x+44;q.z=240;q.zone=1
 const hp=q.hp
 f.duel(p,skills.slash,1);assert.equal(q.hp,hp)
 f.piles.push({zone:1,pocket:0,x:p.x,z:p.z})
 f.action(s,'pickup');assert.equal(f.piles.length,1)
 f.bolts.push({x:p.x,z:p.z,h:0,zone:0,pocket:0,owner:p.id,face:1,ax:1,az:0,left:380})
 for(let i=0;i<4;i++)fly(f)
 assert.equal(f.bolts.length,0)
 control(p,['d','shift']);assert.ok(p.x<=wall-22)
 q.zone=0;q.x=p.x+57;q.z=505;p.z=452
 assert.ok(!clearRay(p,q));f.duel(p,{...skills.slash,depth:160},1);assert.equal(q.hp,hp)
})
test('write atlas verification only after every region passed',()=>{
 assert.equal(data.length,8)
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});writeFileSync(process.env.SHOTS+'/checks.json',JSON.stringify(data))}
})
