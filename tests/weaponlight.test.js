import test from 'node:test'
import assert from 'node:assert/strict'
import {animate} from '../client/animation/rig.js'
import {skills} from '../config/game.js'
import {actions} from '../tools/motion-audit.js'
import {socket,sweepPath} from '../client/animation/weaponlight.js'
test('both luminous edges touch their own grip and tip through depth, turns and contact stops',()=>{
 let measured=0
 for(const [job,route,id] of actions()){
  if(!['blade','shade','saint'].includes(job)||route==='trapper')continue
  const p={job,route,face:1,combo:0,hp:1,h:0},cache={}
  const s=skills[id]
  for(let i=0;i<2*s.end;i++){
   const t=i*.5
   p.face=t<s.frames[0]?1:-1
   p.cast={id,t,ultimate:!!s.ultimate}
   const r=animate(p,3+t,cache)
   const check=animate(p,3+t,cache)
   assert.ok(r.swing.length<=22)
   if(!t)continue
   assert.equal(check.swing.length,r.swing.length)
   const length=Math.hypot(r.tip[0]-r.arm[2][0],r.tip[1]-r.arm[2][1])
   for(const other of [false,true]){
    const path=sweepPath(r,other,3.8,13),end=path.at(-1),start=socket(r,0,other),tip=socket(r,length,other)
    assert.equal(path.length,14)
    assert.ok(path.every(v=>Object.values(v).every(Number.isFinite)))
    assert.ok(Math.hypot(end.x-start.x,end.y-start.y)<1e-6,id+' base at '+t)
    assert.ok(Math.hypot(end.X-tip.x,end.Y-tip.y)<1e-6,id+' tip at '+t)
    assert.deepEqual(sweepPath(check,other,3.8,13),path)
    measured++
   }
  }
  p.cast=null
  animate(p,s.end+4,cache)
  assert.equal(cache.swing,null)
 }
 assert.ok(measured>3000)
})
test('a late sample, hit-stop, combo change and short replay never bridge two strokes',()=>{
 const cache={},p={job:'blade',route:'twin',face:1,combo:0,hp:1,h:0}
 let clock=0
 const frame=t=>{p.cast={id:'slash',t};return animate(p,clock+=.05,cache)}
 let last
 for(let i=0;i<220;i++){
  const r=frame(i*.04)
  assert.ok(r.swing.length<=22)
  if(i===41)last=r
 }
 const snapshot=JSON.stringify(last.swing)
 for(let i=0;i<90;i++)frame(9)
 assert.equal(JSON.stringify(last.swing),snapshot)
 assert.ok(cache.swing.points.length>16)
 assert.equal(frame(15).swing.length,1)
 assert.equal(frame(1).swing.length,1)
 assert.equal(frame(2).swing.length,2)
 p.combo=1
 assert.equal(frame(3).swing.length,1)
 p.stun=8
 assert.equal(frame(4).swing,undefined)
 assert.equal(cache.swing,null)
})
test('the orb, bore and bolt are projected from the hand through an entire camera revolution',()=>{
 for(const [job,route,id,d] of [['mage',null,'spark',61],['soul',null,'sigil',33],['tech',null,'shot',111.4],['shade','trapper','quarrel',107]]){
  const p={job,route,hp:1,h:0,combo:0,face:1},cache={}
  for(let t=0;t<skills[id].end;t++){
   p.cast={id,t}
   const r=animate(p,t,cache)
   assert.equal(r.swing,undefined)
   const [x,y,z]=r.stock||r.arm[2]
   if(job==='tech'||route==='trapper'){
    assert.ok(r.stock)
    assert.ok(Math.abs(Math.hypot(x-r.arm[2][0],y-r.arm[2][1])-r.gripLift)<1e-6)
    assert.ok(Math.hypot(x+d*Math.cos(r.a)-r.tip[0],y+d*Math.sin(r.a)-r.tip[1])<1e-6)
   }
   for(let i=0;i<48;i++){
    const a=r.yaw=i*Math.PI/24
    const q=socket(r,d)
    assert.ok(Math.abs(q.x-((x+d*Math.cos(r.a))*Math.cos(a)-z*Math.sin(a)))<1e-6)
    assert.ok(Math.abs(q.y-y-d*Math.sin(r.a))<1e-6)
   }
  }
 }
})
