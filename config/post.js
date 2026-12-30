import {echoes} from './reprise.js'
import {materials,slots,weapons} from './armory.js'
import {towns,residents} from './realms.js'
import {regalia,gearNames} from './wild.js'
import {errands,routesOfPost} from './errands.js'
import {wardrobe,thresholds} from './collections.js'

export const cards=[
 ['请收下这束星光','刚才的援护我记住了。下一次背靠背，换我来挡这一击。'],
 ['约好再出发','这条路还没走完。等钟声再响的时候，一起去找那扇暗门吧。'],
 ['分你一点好运','听说带着这枚邮戳出发的人，会捡到一直没出过的那一件。祝你好运！'],
 ['平安抵达','武器修好了，行囊也装满了。别忘了在下一次出发前，好好睡上一觉。']
]
export const cardLimit=18
export const equipmentName=(job,area,slot)=>regalia[area].brand+'·'+(slot?gearNames[slot]:weapons[job])
export const rewardSlots=(area,gear)=>gear==='fixed'?[[4,1,6,2][area]]:gear==='choose'?[[0,2,7,9],[0,3,5,8],[0,1,4,8],[0,3,6,7]][area]:
 gear==='echo'?[[1,3,5,10],[2,4,6,11],[2,3,7,10],[1,4,8,11]][area]:[]
export function prizes(q){
 const p=q.prize
 if(!p)return []
 const gifts=['星砂 ×'+p.dust]
 if(p.ore)gifts.push(materials[q.area][0]+' ×'+p.ore)
 if(p.gear)gifts.push(regalia[q.area].brand+(p.gear==='echo'?' · 神话四选一':p.gear==='choose'?' · 传说四选一':' · 史诗'+slots[rewardSlots(q.area,p.gear)[0]]))
 return gifts
}
const news=[
 '飞桥恢复了通航。风哨的第一批旅人带来一件新鲜事，废矿井里，每夜都多开一班车。',
 '路牌上已经刻好你的名字。经过青叶庭的时候，记得替我捎一朵小白花回来。',
 '树冠下的雾散了。海的另一头，夜航堡的灯已经三天没有亮过。',
 '最后一盏灯亮起来了。谢谢你让四座城的回信，终于能在同一片星空下相遇。'
]
// The save holds a small receipt only. Content and loot are always resolved
// from this closed list and cannot be supplied by a client.
export function letter(id,row,job){
 if(id==='welcome')return {title:'欢迎登上星港',sender:'星港邮局',body:'随信附上一小袋星砂。这只信箱跟着你走遍四座城。路上遇见盖着金色邮戳的委托，别忘了回来读一读他们的回信。',icon:12,area:0,prize:{dust:12}}
 if(/^side(\d|1[0-5])$/.test(id)){
  const q=errands[+id.slice(4)],arc=routesOfPost[q.area]
  return {title:q.title,sender:residents[q.npc][1],body:q.letter+(q.part===3?'\n'+arc.result[row.reply]:''),icon:8+q.area,area:q.area,prize:q.prize}
 }
 if(/^echo[0-7]$/.test(id)){
  const i=+id.at(-1),{title,body,area,npc,dust,ore,gear}=echoes[i]
  return {title:'归星 '+(i+1)+' · '+title,sender:residents[npc][1],body,icon:8+area,area,prize:{dust,ore,gear}}
 }
 if(/^chapter[0-3]$/.test(id)){
  const a=+id.at(-1)
  return {title:towns[a].name+'的谢礼',sender:towns[a].name+'驿站',body:news[a],icon:8+a,area:a,prize:{dust:18+4*a,ore:2}}
 }
 if(/^set[0-6]-[46]$|^set7-2$/.test(id)){
  const i=+id[3],g=wardrobe(job)[i],n=+id[5]
  if(!thresholds(i).includes(n))return
  return {title:g.name+' · '+n+' 件收录',sender:'星港典藏馆',body:'已在图鉴登记「'+g.name+'」的 '+n+' 个不同部位。即便此后交出装备，这一页也会保留。穿上相应部位才会激活套装效果。',icon:g.icon,area:i<3||i===7?0:i-3,prize:{dust:n===4?15:30,...(n!==4&&i>=3&&i<7?{ore:2}:{})}}
 }
 if(/^card\d+$/.test(id)&&cards[row.card]){
  const [title,body]=cards[row.card]
  return {title,sender:row.from,body,icon:8+row.area,area:row.area,card:true}
 }
}
export function postalCount(j){
 let unread=0,due=0,total=0
 for(const [id,q] of Object.entries(j?.inbox||{})){
  if(q.archived)continue
  total++
  if(!q.read)unread++
  if(!q.taken&&!id.startsWith('card'))due++
 }
 return {unread,due,total}
}
