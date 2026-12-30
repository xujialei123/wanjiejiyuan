import test from 'node:test'
import assert from 'node:assert/strict'
import {order} from '../config/identity.js'
import {skills} from '../config/game.js'
import {guides} from '../client/animation/materials.js'
import {act,intent} from '../client/animation/acting.js'
import {sculpt,cuts,faceUnit,faceY} from '../client/animation/features.js'
import {coiffure} from '../client/animation/coiffure.js'
import {positionImpact} from '../client/animation/impact.js'
import {animate} from '../client/animation/rig.js'
import {wardrobeBank} from '../client/animation/bank.js'
const ids=Array.from({length:12},(_,i)=>i)
const rig=id=>({stance:1,clock:87+id*46})
test('12 identities keep the portrait eye-to-lip distance, including on low detail',()=>{
 for(const id of ids){
  const [x,y,,eye]=guides[id]
  assert.ok(cuts[id][0]>y&&x>0)
  assert.ok(Math.abs(.926*(faceY(id,y)-faceY(id,eye))-.899*(y-eye)*faceUnit)<1e-9)
  for(const shape of [0,1,2])for(const low of [false,true]){
   const [face]=sculpt(id,low,shape)
   for(const row of [y,eye-1]){
    const v=face.points.find(p=>p[2]===0&&p[4]===row/192)
    assert.equal(v[3],x/192)
    assert.equal(v[1],faceY(id,row))
   }
  }
 }
})
test('lids, gaze and speech use only the dirty window and never change the avatar',()=>{
 for(const id of ids){
  const texels=Uint32Array.from({length:192**2},(_,i)=>0xff000000|((i*29)&0xffffff))
  const src={n:192,texels:texels.slice()},p={job:order[id%6],hp:10,inTown:true,detail:true}
  const f=intent(rig(id),{...p,feeling:{jaw:.67,wide:.7,accent:.4,mood:.31,blink:.3}},id)
  const changed=act(src,id,f),version=changed.version
  assert.notEqual(changed,src)
  assert.equal(act(src,id,f),changed)
  assert.equal(changed.version,version)
  const [l,t,r,b]=changed.window
  let eyes=0,lip=0
  for(let i=0;i<texels.length;i++){
   if(texels[i]===changed.texels[i])continue
   const u=i%192,v=Math.floor(i/192)
   assert.ok(l<=u&&u<r&&t<=v&&v<b)
   if(v>=guides[id][1]-5)lip++
   else eyes++
  }
  assert.ok(eyes>42&&lip>62)
  const neutral={jaw:0,track:0,blink:0,tension:0}
  const blink=act(src,id,{...neutral,blink:1})
  assert.equal(blink.version,version+1)
  assert.deepEqual(blink.texels.slice(192*(guides[id][1]-5)),texels.slice(192*(guides[id][1]-5)))
  assert.equal(act(src,id,neutral),src)
  assert.deepEqual(src.texels,texels)
 }
})
test('ready stance and the last part of a blink keep the lower iris visible',()=>{
 for(const id of ids){
  const [,,left,y,right]=guides[id]
  const texels=new Uint32Array(192*192).fill(0xffa6cff4)
  for(const x of [left,right])for(let d=-3;d<=3;d++)texels[(y+2)*192+x+d]=0xff331717
  for(const expression of [{blink:.1,tension:0},{tension:1,blink:0}]){
   const img=act({n:192,texels},id,{jaw:0,track:0,...expression})
   for(const x of [left,right])for(let d=-3;d<=3;d++){
    assert.equal(img.texels[(y+2)*192+x+d],0xff331717)
   }
  }
 }
})
test('release keeps the eyes open, guard and hurt have different expressions',()=>{
 for(const id of ids){
  const p={job:order[id%6],hp:4}
  const r=rig(id)
  const guard=intent(r,{...p,brace:true},id),hurt=intent(r,{...p,stun:8},id)
  assert.ok(hurt.blink>=.8&&guard.blink<.4&&guard.tension>0)
  for(const low of [true,false]){
   for(let clock=0;clock<290;clock++){
    const f=intent({clock},{...p,cast:{id:'eclipse',t:skills.eclipse.frames[0]+1,ultimate:true}},id,low)
    assert.ok(f.blink<.001&&f.jaw>.25&&f.jaw<=1)
    if(low)assert.equal(f.look,null)
   }
  }
 }
})
test('hair caps and moving locks stay inside the vertex and texture limits',()=>{
 for(const id of ids)for(const low of [true,false]){
  let count=0
  const m={surface({points,indices},map,q){
   assert.ok(points.length>0&&points.length<=256)
   assert.ok(indices.length&&indices.length%3===0&&indices.every(i=>i>=0&&i<points.length))
   for(const v of points){
    assert.ok(v.every(Number.isFinite))
    const uv=map.temple?v.slice(10,12):v.slice(3,5)
    assert.ok(uv.length===2&&uv.every(k=>k>=0&&k<=1),id+' '+uv.join(','))
   }
   assert.equal(q.time,rig(id).clock)
   count++
  }}
  coiffure(m,rig(id),{},{id},{cut:{}},{cut:{},weft:{temple:true}},low)
  assert.ok(count>=4)
 }
})
test('each boot stays fixed during mid-stance in either direction, walking and running',()=>{
 for(const job of order)for(const face of [-1,1])for(const stroll of [false,true]){
  const size=stroll?90:148,release=stroll?.56:.38
  const cache={},last=[],steps=[0,0]
  for(let n=0;n<=300;n++){
   const phase=n/100,travel=phase*size
   const r=animate({job,face,hp:10,h:0,walk:true,stroll,inTown:stroll,travel},travel/(stroll?2.2:5.7),cache)
   for(const [i,leg] of [r.front,r.back].entries()){
    const u=(phase+.5*i)%1
    const z=(i?-1:1)*8.49-r.sway[2]*.32
    const x=leg[2][0]*Math.cos(r.yaw)-z*Math.sin(r.yaw)+travel*face
    if(n>=200&&u>.095&&u<release-.1){
     assert.ok(Math.abs(x-last[i])<.002,job+' '+stroll+' '+u)
     steps[i]++
    }
    last[i]=x
   }
  }
  assert.ok(steps.every(q=>q>=17))
 }
})
test('multi-hit text selects stable independent lanes and follows the original facing',()=>{
 const events=Array.from({length:5},(_,i)=>({x:200,z:177,h:0,value:189+i,power:2}))
 const placed=[]
 for(const e of events){
  positionImpact(e,0,{x:60,z:177},placed)
  const a=placed.at(-1)
  for(const b of placed.slice(0,-1))assert.ok(Math.abs(a.X-b.X)>=a.w||Math.abs(a.Y-b.Y)>=a.h)
 }
 const offset=placed.map(q=>[q.x,q.y,q.side])
 events.forEach((e,i)=>{
  const [x,y]=positionImpact(e,.75,{x:325,z:102},[])
  assert.deepEqual([e.path.x,e.path.y,e.path.side],offset[i])
  assert.ok(x>e.path.x&&y<e.path.y-28)
 })
})
test('clusters of 1–4 targets avoid the caster and telegraph across consecutive hits',()=>{
 const field={left:15,right:1265,top:119,bottom:567,blocks:[{left:416,right:503,top:264,bottom:400,mine:true},{left:529,right:675,top:193,bottom:235,warning:true}]}
 for(const n of [1,2,3,4]){
 const active=[],hero={x:461,z:0,h:0,face:1}
 let collisions=0,max=0,body=0,warn=0,stack=0
 for(let frame=0;frame<=100;frame++){
  if(frame<65&&frame%6===0){
   for(let i=0;i<n;i++)active.push({x:540+i*93+(frame%4)*3,z:-16+i*11,h:0,value:37+11*i,power:frame===60?2:1,start:frame})
   if(frame===12)active.push({type:'破韧',x:551,z:-25,h:0,start:frame})
  }
  const boxes=[]
  for(const e of active){
   let t=(frame-e.start)/32
   if(t>=.98||e.type&&t>=.52)continue
   positionImpact(e,t,hero,boxes,field)
   if(t>.81)continue
   const b=e.path,y=407+b.Y
   for(const q of boxes.slice(0,-1))
     if(Math.abs(q.X-b.X)<(q.w+b.w)*.5-7 &&Math.abs(q.Y-b.Y)<(q.h+b.h)*.5-4)collisions++
   for(const r of field.blocks){
    if(b.X+b.w*.5<=r.left||b.X-b.w*.5>=r.right||y-b.h*.5>=r.bottom||y+b.h*.5<=r.top)continue
    if(r.mine)body++;else warn++
   }
   stack++
  }
  max=Math.max(boxes.length,max)
 }
  assert.ok(stack>250&&max>=6)
  assert.equal(body+warn+collisions,0,'layers at '+n+' simultaneous targets')
 }
})
test('mixed portrait and cloth pages pin this draw and evict every stale alias',()=>{
 const bank=wardrobeBank(2),cloth=Array.from({length:8},()=>({n:96})),face={n:192}
 bank.begin()
 const full=bank.use(face)
 const small=cloth.slice(0,4).map(c=>bank.use(c))
 assert.equal(new Set(small.map(q=>q.slot)).size,4)
 assert.ok(small.every(q=>q.layer!==full.layer&&q.x<=96&&q.y<=96))
 assert.throws(()=>bank.use(cloth[4]))
 bank.begin()
 for(const [i,c] of cloth.slice(0,4).entries())assert.equal(bank.use(c),small[i])
 for(const c of cloth.slice(4))assert.equal(bank.use(c).layer,full.layer)
 bank.begin()
 const next=bank.use(face)
 assert.notEqual(next,full)
 assert.equal(next.stamp,-1)
 const all=cloth.map(c=>{bank.begin();return bank.use(c)})
 assert.ok(all.every(e=>e.map.n===96))
 assert.throws(()=>bank.use({n:193}))
})
