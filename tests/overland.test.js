import test from 'node:test'
import assert from 'node:assert/strict'
import {Frontier} from '../server/frontier.js'
import {createBag,change,syncGear} from '../server/armory.js'
import {crossing,north,span} from '../config/wild.js'

function team(area,n=2){
 const field=new Frontier(area,()=>{},()=>{})
 for(let id=1;id<=n;id++){
  const p={job:'tech',id,online:true},bag=createBag('tech')
  change(bag,p.job,'build',undefined,0);syncGear(p,bag)
  bag.last={dust:0,recycled:0}
  field.enter({p,bag,taps:new Set(),r:{band:id,inputs:new Map()},ws:{bufferedAmount:0}})
 }
 return field
}
for(let area=0;area<4;area++)test('overland '+area+' traversal, shared boss and rewards via normal inputs',()=>{
 const field=team(area,4)
 let top=0,battle=false
 while(field.tick<16500&&field.mobs.at(-1).hp){
  for(const s of field.seats.values()){
   const p=s.p,cmd=[]
   if(!p.hp)continue
   const m=field.mobs.filter(m=>m.hp>0&&m.x<north).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
   if(!m)break
   const dx=m.x-p.x,dz=m.z-p.z,close=Math.abs(dx)<465
   if(m.world!=null&&close)battle=true
   if(!close||p.x<=670||p.x>=3880&&p.x<=4520)cmd.push('d')
   else{
    if(dx*p.face<0||Math.abs(dx)>249)cmd.push(dx>0?'d':'a')
    if(Math.abs(dz)>14)cmd.push(dz>0?'s':'w')
    if(Math.abs(dx)<420&&Math.abs(dz)<42)cmd.push('v','l','k','j')
    if(m.warn?.t<=16&&m.warn.t>10)cmd.push(' ')
   }
   top=Math.max(top,p.x)
   s.r.inputs.set(p.id,cmd)
  }
  field.step()
 }
 console.log('zone',area,'tick',field.tick,'furthest',Math.round(top),'boss hp',field.mobs.at(-1).hp)
 assert.ok(battle)
 assert.equal(field.mobs.at(-1).hp,0)
 assert.ok([...field.seats.values()].some(s=>s.bag.trophies?.includes(area)))
})
test('ridge crossing has a cooldown and does not teleport from a distance',()=>{
 const g=team(0,1),s=g.seats.get(1),p=s.p
 g.action(s,'cross');assert.equal(p.x,320)
 p.x=1740;g.action(s,'cross');assert.ok(p.x>north)
 g.action(s,'cross');assert.ok(p.x>north)
 for(let i=0;i<91;i++)g.step()
 g.action(s,'cross');assert.equal(p.x,1740);assert.equal(p.extent,span)
})
