// Replays actual rewards in memory. Movement, combat time and shop choices
// are deliberately excluded to measure set acquisition per eligible kill.
import {writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {Frontier} from '../server/frontier.js'
import {atlas,safe} from '../config/atlas.js'
import {regalia} from '../config/wild.js'
import {order} from '../config/identity.js'
import {fieldChance,capacity,ancientReserve,totals} from '../config/armory.js'
import {createBag,drop} from '../server/armory.js'

let seed=20261229
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const n=300
const report=['# 装备长测 · 两张野外地图如何凑出一套','',
 '用 node tools/gear-cycle.js 重建。固定掉落序列种子 20261229，每条路线模拟 '+n+' 名角色，六职业轮换。通过 Frontier.award 计算符合条件的普通怪击杀，包含野外掉落失败后的通用装备判定。计数不含赶路、抢怪、精英、首领、活动与交易。','',
 '表中每格为第一次凑齐不同部位所需的击杀数，依次为中位数和第 90 百分位数。前区指两张图中序号靠前的一张，后区指第二张。深处采用服务器标记的远端刷怪点。为减少偶然性，交替路线按每十只切一次图计算。','',
 '|套装|刷取方式|两件|四件|六件|','|---|---|---:|---:|---:|']
const quantile=(values,p)=>values.slice().sort((a,b)=>a-b)[Math.ceil(p*values.length)-1]
const show=v=>v.length?quantile(v,.5)+' / '+quantile(v,.9):'该路线不足六个部位'
let total=0
function setup(job){
 const b=createBag(job)
 b.last={recycled:0,dust:0}
 return b
}
for(const [area,set] of regalia.entries()){
 const f=new Frontier(area,()=>{},()=>{},rng)
 const groups=[area*2,area*2+1]
 const mob=(i,deep)=>f.mobs.find(m=>m.zone===groups[i]&&!m.pocket&&!m.elite&&m.world==null&&!safe(m)&&m.deep===deep)
 const pair=[mob(0,true),mob(1,true)]
 for(const m of [...pair,mob(0,false),mob(1,false)])m.credits.set('test',1)
 assert.equal(new Set(groups.flatMap(z=>atlas[z].slots)).size,10)
 for(const [label,pool] of [
  [atlas[groups[0]].name+'近处',[mob(0,false)]],
  [atlas[groups[1]].name+'深处',[pair[1]]],
  ['前后区深处交替',pair]
 ]){
  const tally=[[],[],[]]
  const target=Math.min(6,new Set(pool.flatMap(m=>atlas[m.zone].slots)).size)
  for(let i=0;i<n;i++){
   const job=order[i%order.length],b=setup(job),p={id:'test',online:true,job,kills:0,pocket:0}
   const obtained=new Set()
   f.seats.set(p.id,{bag:b,p})
   for(let j=0;obtained.size<target;j++){
    assert.ok(j<1200,'unreachable '+area+' '+label)
    const m=pool[Math.floor(j/10)%pool.length]
    Object.assign(p,{x:m.x,z:m.z,zone:m.zone})
    const count=b.items.length
    f.award(m);total++
    assert.equal(b.dust,24+b.last.dust)
    if(b.items.length===count)continue
    const x=b.items.at(-1)
    if(x.origin!==area||obtained.has(x.slot))continue
    assert.ok(atlas[m.zone].slots.includes(x.slot))
    b.worn[x.slot]=x.uid
    obtained.add(x.slot)
    if(!(obtained.size%2)){
     assert.equal(totals(b).heritage[area],obtained.size)
     tally[obtained.size/2-1].push(p.kills)
    }
   }
  }
  report.push('|'+[set.name,label,...tally.map(show)].join('|')+'|')
 }
}
report.push('','前区普通怪的区域掉落池只有四个部位。后区有六个，和前区合起来覆盖十个部位。想凑六件时，可以带着前区已有的不同部位转往后区。','',
 '## 长时间刷取与满包','',
 '每名角色保留六件初始装备，连续击杀一万只副本普通怪，不做分解。物品栏达到 '+capacity+' 件后仅接纳远古，最多再收 '+ancientReserve+' 件。星砂包括击杀所得和溢出转化所得。','',
 '|职业|入包总数（含初始）|远古留存|自动转化|星砂增量|','|---|---:|---:|---:|---:|')
const {jobs}=await import('../config/game.js')
for(const job of order){
 const b=setup(job)
 for(let i=0;i<10000;i++){
  drop({job},b,'shell',0,rng)
  assert.equal(b.dust-24,b.last.dust)
  assert.ok(b.items.length<=capacity+ancientReserve)
 }
 assert.equal(b.last.recycled+b.items.length,b.serial)
 assert.equal(b.found.length,b.items.length-6)
 assert.equal(new Set(b.found).size,b.found.length)
 assert.ok(b.items.slice(capacity).every(x=>x.tier===7))
 report.push('|'+[jobs[job].name,b.items.length,b.items.filter(x=>x.tier===7).length,b.last.recycled,b.last.dust].join('|')+'|')
}
report.push('','## 概率口径','',
 '副本普通怪单次击杀掉落远古的概率为 24% × 0.1% = 0.024%。野外普通怪的区域装备分支按深度依次有 '+[0,1,2].map(n=>Math.round(fieldChance(n)*100)+'%').join('、')+' 的概率产生一次区域掉落，其中 0.1% 为远古。区域分支未命中时，还有 20% 概率进入副本普通掉落判定。','',
 '此次共模拟 '+total+' 次野外普通怪奖励与 60,000 次副本普通怪奖励。没有更改正式服掉率或保底。这些样本用于复查进度与转化记录，单个角色的实际结果会有波动。','')
writeFileSync('docs/装备长测.md',report.join('\n'))
console.log('PASS',total,'field kills, 60,000 dungeon kills, no duplicated or uncredited conversions')
