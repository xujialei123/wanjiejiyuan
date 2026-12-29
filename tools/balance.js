import {Dungeon} from '../core/dungeon.js'
import {enemy} from '../core/monster.js'
import {routes} from '../config/game.js'
import {sets} from '../config/armory.js'
import {builds} from '../config/builds.js'
import {createBag,generate,syncGear} from '../server/armory.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Fixed, independent scenarios. Do not mix training-room resource regeneration
// into the encounter, or count time between rooms as time to clear.
function trial(route,set,group,endurance=false,active=false){
 const p={route,job:routes[route].job,id:'test',online:true}
 const bag=createBag(p.job)
 for(let slot=0;slot<6;slot++){
  const x=generate(bag,p.job,'common',()=>.1,{slot,tier:4,set})
  bag.items.push(x);bag.worn[slot]=x.uid
 }
 bag.focus=set
 syncGear(p,bag)
 const g=new Dungeon([p],false,0,()=>.5)
 g.mobs=group?['shell','wing','prism'].map((kind,i)=>enemy([kind,415+60*i,(i-1)*23],i,1)):[enemy(['gate',438,0],0,1)]
 if(!group)g.mobs[0].hp=g.mobs[0].max=1000000
 if(endurance){p.hp+=1000;p.max+=1000}
 const stats={hits:0,loss:0,breaks:0,focus:0,ultimate:0,x:0,c:0,mp:[p.mp],star:[p.star],heat:[0]}
 for(let i=1;i<=1800;i++){
  const target=g.mobs.filter(m=>m.hp>0).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0]
  const dx=target.x-p.x,dz=target.z-p.z,keys=i===1&&['heavy','nightblade'].includes(route)?['k']:['x','l','k','j']
  if(p.cd[3]>0)keys.unshift('c')
  if(p.star===100&&!p.cast)keys.unshift('v')
  if(Math.abs(dx)>95||dx*p.face<0)keys.push(dx>0?'d':'a')
  if(Math.abs(dz)>35)keys.push(dz>0?'s':'w')
  const w=target.warn
  if(active&&w&&!p.dodge&&!p.safe){
   const threatened=Math.abs(p.x-w.x)<=w.rx&&Math.abs(p.z-w.z)<=w.rz
   if(threatened&&w.t<=10){
    // Leave room to finish an existing move, then dodge through the box
    // four simulation ticks before the predicted impact. No future inputs.
    keys.length=0
    if(w.t<=4)keys.push('shift',dx>0?'d':'a')
   }
  }
  g.step(new Map([[p.id,keys]]))
  for(const e of g.events){
   if(e.type==='hit'||e.type==='融爆')stats.hits++
   if(e.type==='hurt')stats.loss+=e.value
   if(e.type==='破韧')stats.breaks++
   if(e.type==='awaken')stats.ultimate++
   if(e.type==='art_'+route+'_'+set&&e.value===0)stats.c++
   if(e.type===routes[route].skill&&e.value===0)stats.x++
   if(e.type===builds[route][set][0])stats.focus++
  }
  g.events.length=0
  for(const k of ['mp','star','heat']){
   assert.ok(p[k]>=0&&p[k]<=100,route+' '+k+' '+p[k])
   if(i%60===0)stats[k].push(p[k])
  }
  if(!p.hp)return {...stats,down:i,damage:p.damage,evades:p.evades,pets:p.petDamage,procs:p.procDamage}
  if(group&&g.mobs.every(m=>!m.hp))return {seconds:(i/60).toFixed(2)}
 }
 return {...stats,damage:p.damage,evades:p.evades,pets:p.petDamage,procs:p.procDamage}
}
const order=['heavy','twin','ruin','orbit','flock','union','legion','cannon','nightblade','trapper','guard','priest']
const report=['# 十二转职 · 36 组配装实测','',
 '每组同为六件史诗，武器至手套，每件同样的攻击词条，启用对应流派。单体场用星门守卫，生命提高到 100 万，角色额外增加 1000 生命以完整记录 30 秒，同时另做一轮原生命值生存测试，保留其主动攻击和破韧恢复。群体场另起一局，对首关三类敌人各一只计时。使用正式战斗逻辑，无练习场自动回能。','',
 '脚本追最近目标，破军和夜刃先按一次 K 测试挑空与穿身，随后所有路线按住 X、L、K、J，在 X 冷却时优先用 C，星能满且收招后再按 V。记录实际结算命中，包括追击和召唤，承伤为实际累计扣血。下表策略不会主动闪避，不额外调整方向追求背击。数字只用于同版回归，不能代表真人操作上限。','',
 '|转职|套装 · 流派|伤害|命中|破韧|承伤|X 起效|C 起效|终结|流派触发|清群秒|原生命值存活秒|',
 '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
const comparison=['','## 同装备主动闪避对照','',
 '左侧是追敌输出，右侧是在敌人预警命中框内、闪避可用时提前 10 帧松开攻击，剩余 4 帧开始尝试向敌人方向穿越。两组都使用 30 秒加生命的单体场。控制器直接读取当前预警，不模拟人类反应时间。若连续击破韧性令敌人无法出招，或技能无法取消，完美闪避可能为零。','',
 '|转职|套装|追敌伤害|闪避伤害|追敌承伤|闪避承伤|完美闪避次数|主动攻击|召唤协击|装备追击|',
 '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|']
const samples=['','## 资源曲线','', '每行从第 0 秒开始每秒采样一次。依次列出职业资源和星能，机械职业加列热量。','']
for(const route of order)for(let k=0;k<3;k++){
 const actual=trial(route,k,false),a=trial(route,k,false,true),b=trial(route,k,true)
 const name=routes[route].name,style=sets[k].name+' · '+builds[route][k][0]
 assert.ok(a.hits&&a.damage&&a.x&&a.c&&a.focus&&a.mp.length===31&&!a.down,name+' '+style+' '+JSON.stringify(a))
 report.push('|'+[name,style,a.damage,a.hits,a.breaks,a.loss,a.x,a.c,a.ultimate,a.focus,b.seconds??'超时',actual.down?(actual.down/60).toFixed(2):30].join('|')+'|')
 const dodge=trial(route,k,false,true,true)
 const direct=dodge.damage-dodge.pets-dodge.procs
 assert.ok(direct>=0&&dodge.pets>=0&&dodge.procs>=0&&!dodge.down)
 if(['flock','legion'].includes(route))assert.ok(dodge.pets>0)
 comparison.push('|'+[name,sets[k].name,a.damage,dodge.damage,a.loss,dodge.loss,dodge.evades,direct,dodge.pets,dodge.procs].join('|')+'|')
 samples.push('### '+name+' · '+style,'',...['mp','star',...((routes[route].job==='tech')?['heat']:[])].map((s,i)=>'- '+['资源','星能','热量'][i]+'　'+a[s].join(' ')),'')
}
writeFileSync('docs/职业循环实测.md',[...report,...comparison,...samples].join('\n'))
