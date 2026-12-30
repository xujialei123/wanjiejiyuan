import {echoNumber} from '../config/reprise.js'
import {errands,routesOfPost,stateOf,stepLabel} from '../config/errands.js'
import {letter,cards,cardLimit,equipmentName,rewardSlots} from '../config/post.js'
import {sizeOf,planKit} from '../config/collections.js'
import {capacity} from '../config/armory.js'
import {generate} from './armory.js'

function offer(j,id,details={}){
 const box=j.inbox??={}
 if(!Object.hasOwn(box,id))box[id]={at:Date.now(),...details}
}
export function syncPost(b){
 const j=b.journal
 if(!j)return
 offer(j,'welcome')
 for(let i=0;i<echoNumber(j);i++)offer(j,'echo'+i)
 for(let i=0;i<4;i++)if(j.progress>=i*2+2)offer(j,'chapter'+i)
 for(let i=0;i<8;i++){
  const n=sizeOf(b.setHistory?.[i])
  if(i===7){if(n>=2)offer(j,'set7-2');continue}
  if(n>=4)offer(j,'set'+i+'-4')
  if(n>=6)offer(j,'set'+i+'-6')
 }
}
// The only callers are actual dungeon/field rewards and validated interactions.
export function advanceSide(b,key,where){
 const j=b.journal
 if(!j?.errands)return
 const battle=key==='win'||key==='elite'
 for(const id in j.errands){
  const q=errands[id],s=j.errands[id]
  if(!q||s.done||(battle?q.map:q.zone)!==where)continue
  const goal=q.steps.find(([k])=>k===key)?.[1]
  if(!goal||s[key]>=goal)continue
  s[key]=(s[key]||0)+1
  return q.title+' · '+stepLabel(j,q)
 }
}
export function side(b,m,area,talking,nearby){
 const j=b.journal,q=Number.isInteger(m.id)&&errands[m.id]
 if(!q)throw Error('未找到这项委托')
 const state=stateOf(j,q),arc=routesOfPost[q.area]
 if(m.op==='pin'&&(state==='active'||state==='ready')){
  j.pinnedErrand=j.pinnedErrand===q.id?null:q.id
  return j.pinnedErrand==null?'已取消追踪':'正在追踪 · '+q.title
 }
 if(area!==q.area)throw Error('请先前往委托所在城镇')
 if(m.op==='stamp'&&state==='active'&&q.part===0){
  if(!nearby(arc.x))throw Error('请靠近'+arc.object)
  if(m.answer!==arc.answer)throw Error('印纹没有亮起，再读一次刻文吧')
  return advanceSide(b,'seal',q.zone)
 }
 if(!talking(q.npc))throw Error('请走近本次委托人')
 if(m.op==='take'&&state==='new'){
  const list=j.errands??={}
  list[q.id]={}
  j.pinnedErrand=q.id
  return '接取支线 · '+q.title
 }
 if(m.op==='report'&&state==='ready'){
  if(q.part===3&&m.reply!==0&&m.reply!==1)throw Error('请选择你的回信')
  const note=q.part===3?{reply:m.reply}:{}
  Object.assign(j.errands[q.id],note,{done:true})
  if(j.pinnedErrand===q.id)j.pinnedErrand=null
  offer(j,'side'+q.id,note)
  return '委托完成 · 回信与谢礼已寄往邮箱'
 }
 throw Error('委托状态已更新，请检查目标')
}
function collect(b,job,id,slot,rng){
 const row=b.journal.inbox[id],q=letter(id,row,job)
 if(!q?.prize||row.taken)throw Error('这封信没有待领附件')
 const {dust,ore,gear}=q.prize
 let item
 if(gear){
  if(b.items.length>=capacity)throw Error('包裹已满，附件仍保留在信中')
  const options=rewardSlots(q.area,gear)
  if(gear==='fixed')slot=options[0]
  if(!options.includes(slot))throw Error('请在信件中选一件装备')
  item=generate(b,job,'elite',rng,{slot,tier:gear==='echo'?6:gear==='choose'?5:4})
  item.name=equipmentName(job,q.area,slot)
  item.lock=true;item.origin=q.area
  b.items.push(item);b.found.push(item.uid)
  row.slot=slot;row.uid=item.uid
 }
 b.dust+=dust
 if(ore){b.ore??=[0,0,0,0];b.ore[q.area]+=ore}
 row.read=row.taken=true
 return item?'收到 '+item.name+' · 已收藏':'附件已收入包裹'
}
export function post(b,job,m,rng=Math.random){
 const j=b.journal,box=j.inbox,id=m.id
 if(m.op==='mute'){
  j.muteCards=!j.muteCards
  return j.muteCards?'已拒收队友明信片':'可以接收队友明信片'
 }
 if(m.op==='readAll'){
  for(const row of Object.values(box))row.read=true
  return '全部信件已读'
 }
 if(m.op==='collectAll'){
  let count=0,pick=0,full=0
  for(const [key,row] of Object.entries(box)){
   if(row.taken||row.archived)continue
   const gift=letter(key,row,job)?.prize
   if(!gift)continue
   if(gift.gear==='choose'||gift.gear==='echo'){pick++;continue}
   if(gift.gear&&b.items.length>=capacity){full++;continue}
   collect(b,job,key,undefined,rng);count++
  }
  return '已领 '+count+' 封'+(pick?' · '+pick+' 封待选择':'')+(full?' · 满包留存 '+full+' 封':'')
 }
 if(typeof id!=='string'||!Object.hasOwn(box,id))throw Error('未找到这封信')
 const row=box[id]
 if(m.op==='read'){row.read=true;return}
 if(m.op==='collect')return collect(b,job,id,m.slot,rng)
 if(m.op==='star'){row.star=!row.star;return}
 if(m.op==='archive'){
  if(!row.taken&&!id.startsWith('card'))throw Error('请先领取附件')
  row.read=true;row.archived=!row.archived
  return row.archived?'信件已归档':'已移回收件箱'
 }
 if(m.op==='discard'&&id.startsWith('card')&&!row.star){
  delete box[id];return '明信片已移除'
 }
 throw Error('无效的信箱操作')
}
export function postcard(j,from,area,card){
 if(j.muteCards)throw Error('这位队友关闭了明信片')
 if(!Number.isInteger(card)||!cards[card])throw Error('请重新挑选明信片')
 const received=Object.keys(j.inbox).filter(id=>id.startsWith('card'))
 if(received.length>=cardLimit)throw Error('对方明信片已满，请提醒队友清理旧卡片')
 j.cardSerial=(j.cardSerial||0)+1
 offer(j,'card'+j.cardSerial,{card,area,from})
}
export function setKit(b,job,m){
 if(!Number.isInteger(m.index)||m.index<0||m.index>7)throw Error('未知套装')
 if(m.op==='pin'){
  b.pinSet=b.pinSet===m.index?null:m.index
  if(b.pinSet!=null)b.target=null
  return b.pinSet==null?'取消套装追踪':'已追踪套装'
 }
 const plan=m.op==='wear'&&planKit(b,job,m.index)
 if(!plan||plan.signature!==m.signature)throw Error('配装已变化，请重新预览')
 b.worn=plan.chosen;b.focus=plan.focus
 return '换装完成 · '+plan.next+' 件效果已激活'
}
