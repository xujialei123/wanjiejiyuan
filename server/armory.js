import {signet} from '../config/identity.js'
import {hunts,denChance,denLimit} from '../config/hunt.js'
import {archive} from '../config/codex.js'
import {transfer,regalia,gearNames} from '../config/wild.js'
import {heirlooms} from '../config/realms.js'
import {materials,temperCost,affixes,ancientReserve,fieldTier,capacity,costs,sets,slots,totals,weapons,weights} from '../config/armory.js'
export function generate(bag,job,source='boss',random=Math.random,template){
 let n=random()*100
 let tier=weights[source].findIndex(x=>(n-=x)<0)
 if(source==='boss'&&!template){
  if(bag.dry>=4)tier=Math.max(tier,5)
  bag.dry=tier>=5?0:bag.dry+1
 }
 const slot=template?.slot??Math.floor(random()*slots.length)
 const set=template?.set??Math.floor(random()*3)
 tier=template?.tier??tier
 const base=1+Math.floor(tier/2)
 const x={uid:++bag.serial,slot,set,tier,level:0,atk:slot===0?base+3:base,life:base*(slot>0&&slot<7?5:3),
  affix:Math.floor(random()*affixes.length),roll:1+Math.floor(random()*(2+tier*.55)),gem:-1,enchant:-1}
 x.name=sets[set].name+'·'+(slot===0?weapons[job]:slots[slot])
 return x
}
export function createBag(job,legacy){
 const b={items:[],worn:Array(12).fill(0),presets:[null,null,null],serial:0,dust:24,dry:0,found:[]}
 if(legacy){
  const x={...legacy,uid:++b.serial,slot:10,tier:3,level:0,affix:-1,set:-1,roll:0,gem:-1,enchant:-1}
  b.items.push(x);b.worn[10]=x.uid
 }
 // A starter weapon and two pieces from each family for trying builds.
 for(const [slot,set] of [[0,0],[1,0],[5,1],[6,1],[2,2],[4,2]]){
  const x=generate(b,job,'common',Math.random,{slot,set,tier:1})
  b.items.push(x)
 }
 archive(b)
 return b
}
export function syncGear(p,b){
 p.signet=signet(b)
 const kit=totals(b)
 const first=b.items.find(x=>b.worn.includes(x.uid))
 p.gear=first?{...kit,name:first.name+' 等 '+b.worn.filter(Boolean).length+' 件'}:null
}
function deposit(b,x){
 if(b.items.length>=capacity+(x.tier===7?ancientReserve:0)){
  const dust=x.tier+2
  b.dust+=dust
  if(b.last){b.last.dust+=dust;b.last.recycled++}
  return false
 }
 b.items.push(x);b.found.push(x.uid);archive(b);return true
}
export function harvest(b,m,map){
 if(map<0||map>7)return
 const n=m.kind==='gate'?2:m.elite?1:0
 if(!n)return
 const i=map>>1
 b.ore??=[0,0,0,0];b.ore[i]+=n
 b.last.material=i;b.last.count=(b.last.count||0)+n
 return {type:'ore',index:i,n,x:m.x,z:m.z}
}
export function drop(p,b,kind,map,random=Math.random){
 if(kind==='cache'){
  const gift=generate(b,p.job,'elite',random,{slot:11,set:Math.floor(random()*3),tier:random()<.2?5:4})
  gift.name='星藏·'+sets[gift.set].name+'印'
  if(deposit(b,gift))return gift
  return
 }
 const boss=kind==='gate',elite=kind==='prism'
 const dust=(boss?5:elite?2:1)+(map===1?1:0)
 b.last.dust+=dust;b.dust+=dust
 if(!boss&&random()>=(elite?.72:.24))return
 // Regional bosses can roll one of the job's two heirlooms.
 const special=boss&&map>=2&&map<=7
 const slot=map%2?8:7
 const unique=special&&(!b.items.some(x=>x.lineage&&x.slot===slot)||random()<.28)
 const x=generate(b,p.job,boss?'boss':elite?'elite':'common',random)
 if(unique){
  const tier=Math.max(4,x.tier),name=heirlooms[p.job][0]
  Object.assign(x,{lineage:p.job,name:name+(slot===7?'·项链':'·戒指'),slot,tier,atk:3+Math.floor(tier/2),life:13+tier,lock:true})
 }
 if(!deposit(b,x))return
 return x
}
export function wildDrop(b,job,area,rank,random=Math.random,slots){
 const royal=rank==='world',set=regalia[area]
 const artifact=royal&&(!(b.trophies||[]).includes(area)||random()<.23)
 const tier=royal?(random()<.08?7:random()<.3?6:5):fieldTier(rank,random())
 const slot=artifact?10+area%2:slots?slots[Math.floor(random()*slots.length)]:Math.floor(random()*10)
 const x=generate(b,job,royal?'boss':'elite',random,{slot,tier})
 x.origin=area;x.name=set.brand+'·'+(slot===0?weapons[job]:gearNames[slot])
 if(artifact){x.artifact=area;x.name=set.artifact;x.lock=true}
 if(!deposit(b,x))return
 if(artifact){b.trophies??=[];if(!b.trophies.includes(area))b.trophies.push(area)}
 return x
}
// A den prize is additional to the regular elite drop. If inventory is
// full, reserve the guaranteed roll, without granting a discovery or dust.
export function denPrize(b,job,zone,rng=Math.random){
 const h=hunts[zone]
 if(!h)return
 const progress=b.huntPity??=Array(hunts.length).fill(0)
 if(progress[zone]<denLimit-1&&rng()>=denChance){progress[zone]++;return}
 if(b.items.length>=capacity){progress[zone]=denLimit-1;return null}
 const tier=rng()<.06?7:rng()<.25?6:5
 const x=generate(b,job,'elite',rng,{tier,slot:h.slot})
 Object.assign(x,{name:h.prize,hunt:zone,origin:zone>>1,lock:true})
 if(!deposit(b,x))return null
 progress[zone]=0
 return x
}
export function change(b,job,op,uid,index){
 const fail=msg=>{throw Error(msg)}
 if(op==='build'||op==='outfit'){
  const required=op==='outfit'?4:2
  if(!Number.isInteger(index)||!sets[index])fail('流派不存在')
  const worn=b.worn.slice(),slots=new Set()
  const rank=q=>(worn[q.slot]===q.uid?1e4:!worn[q.slot]?1e3:0)+q.tier*11+q.level
  for(const x of b.items.filter(q=>q.set===index).sort((a,b)=>rank(b)-rank(a))){
   if(slots.has(x.slot))continue
   slots.add(x.slot);worn[x.slot]=x.uid
   if(slots.size===required){b.worn=worn;b.focus=index;return}
  }
  fail('需持有同套装 '+required+' 个不同部位，可用重铸更换套装')
 }
 if(op==='store'||op==='load'){
  if(!Number.isInteger(index)||index<0||index>=3)fail('方案编号无效')
  b.styles??=[null,null,null]
  if(op==='store'){b.presets[index]=b.worn.slice();b.styles[index]=b.focus??null}
  else if(b.presets[index]){b.worn=b.presets[index].slice();b.focus=b.styles[index]}
  else fail('请先保存方案')
  return
 }
 const x=b.items.find(q=>q.uid===uid)
 if(!x)fail('装备不存在')
 if(op==='inherit'){
  const source=b.items.find(q=>q.uid===index)
  transfer(source,x)
  for(const item of [source,x])if(!item.relic&&!item.lineage&&item.origin==null&&!item.name.startsWith('星藏'))item.name=sets[item.set].name+'·'+(item.slot===0?weapons[job]:slots[item.slot])
  return
 }
 if(op==='wear'){b.worn[x.slot]=uid;return}
 if(op==='remove'){if(b.worn[x.slot]===uid)b.worn[x.slot]=0;return}
 if(op==='temper'){
  if(!Number.isInteger(index)||!materials[index])fail('请选择区域材料')
  if(x.core===index)fail('已经嵌入这种核心')
  if(!(b.ore?.[index]>=temperCost))fail('材料不足，在'+materials[index][1]+'的普通副本击败精英和首领获得')
  b.ore[index]-=temperCost;x.core=index;return
 }
 if(op==='lock'){x.lock=!x.lock;return}
 if(op==='salvage'){
  if(x.lock||b.worn.includes(uid)||b.presets.some(a=>a?.includes(uid)))fail('已收藏、已穿戴或方案中的装备不能分解')
  b.dust+=2+x.tier+x.level;b.items.splice(b.items.indexOf(x),1)
  b.found=b.found.filter(id=>id!==uid);return
 }
 if(!Object.hasOwn(costs,op))fail('无效操作')
 if(b.dust<costs[op])fail('星砂不足，挑战试炼可获得')
 if(op==='enhance'){
  if(x.level>=10)fail('已强化至上限')
  x.level++
 }else if(op==='roll'){
  x.affix=(x.affix+1+Math.floor(Math.random()*4))%5
  x.roll=1+Math.floor(Math.random()*(3+x.tier*.6))
 }else{
  if(!Number.isInteger(index)||index<0||index>=3)fail('请选择属性')
  const prop=op==='reforge'?'set':op
  if(x[prop]===index)fail('已具备该属性')
  x[prop]=index
  if(prop==='set'&&!x.relic&&!x.lineage&&x.origin==null&&!x.name.startsWith('星藏'))x.name=sets[index].name+'·'+(x.slot===0?weapons[job]:slots[x.slot])
 }
 b.dust-=costs[op]
}
