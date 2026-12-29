import {jobs} from './game.js'
import {hunts} from './hunt.js'
export function rating(job,g){
 const hp=jobs[job].hp+(g?.life||0)
 if(!g)return 700+hp
 return Math.round((g.artifacts?.length||0)*105+(g.heritage||[]).reduce((sum,n)=>sum+Math.min(3,n>>1)*65,0)+(g.heir===2?130:0)+700+hp+g.atk*13+(g.haste||0)*9+(g.poise||0)*4+(g.star||0)*5+(g.classMod?90:0)+(g.sets||[]).reduce((s,n)=>s+Math.min(3,Math.floor(n/2))*55,0))
}
export const slots=['武器','头盔','上衣','下装','肩甲','手套','鞋子','项链','戒指Ⅰ','戒指Ⅱ','特殊Ⅰ','特殊Ⅱ']
export const qualities=['普通','优秀','稀有','精良','史诗','传说','神话','远古']
export const colors=['#d0d6df','#81f9bb','#78cfff','#bf98fa','#ffa775','#ffd361','#ff8294','#8dfff5']
export const weapons={blade:'星刃',mage:'法杖',soul:'契环',tech:'铳炮',shade:'钩刃',saint:'圣锤'}
export const classMods={blade:'剑气扩展纵深并追斩',mage:'火术引燃并延时爆裂',soul:'灵兽协击追加一击',tech:'炮火追加贯穿脉冲',shade:'引爆印记可连锁',saint:'治疗溢出转化为盾'}
export const sets=[
 {name:'破晓',theme:'强袭',two:'技能伤害 +10%',four:'每次主动攻击命中追加一道余波',six:'对破韧目标伤害再增 30%'},
 {name:'流光',theme:'连携',two:'基础冷却缩短 12%',four:'主动技能消耗降低 20%',six:'职业特性生效，普攻额外回复 6'},
 {name:'磐星',theme:'守御',two:'生命 +55',four:'受击减伤 18%',six:'每次主动技能命中获得 8 点护盾'}
]
export const affixes=['强攻','坚毅','迅捷','破甲','凝星']
export const gems=['赤曜 · 攻击','苍玉 · 生命','紫晶 · 破韧']
export const enchants=['锋锐 · 攻击','守护 · 生命','灵巧 · 冷却']
export const weights={common:[40.9,29,15,8,4,2,1,.1],elite:[10,23,26,20,12,6,2,1],boss:[0,7,23,25,23,14,6,2]}
export function value(item){
 const level=item.level||0,k=item.roll||0
 const stats={atk:item.atk+level+(item.affix===0?k:0)+(item.gem===0?3:0)+(item.enchant===0?2:0),
 life:item.life+level*3+(item.affix===1?k*6:0)+(item.gem===1?20:0)+(item.enchant===1?14:0),
 haste:(item.affix===2?k:0)+(item.enchant===2?3:0),poise:(item.affix===3?k*2:0)+(item.gem===2?8:0),star:item.affix===4?k:0}
 const seal=hunts[item.hunt]
 if(seal)stats[seal.stat]+=seal.amount
 if(materials[item.core])stats[materials[item.core][2]]+=[5,9,36,3][item.core]
 return stats
}
export function equipped(bag){
 return bag.worn.map(id=>bag.items.find(x=>x.uid===id))
}
export function totals(bag){
 const out={atk:0,life:0,poise:0,haste:0,star:0,sets:[0,0,0],heritage:[0,0,0,0],artifacts:[],classMod:false,quality:-1}
 for(const x of equipped(bag)){
  if(!x)continue
  for(const [key,n] of Object.entries(value(x)))out[key]+=n
  if(x.set>=0)out.sets[x.set]++
  if(x.origin!=null)out.heritage[x.origin]++
  if(x.artifact!=null)out.artifacts.push(x.artifact)
  if(x.relic)out.relic=x.relic
  if(x.lineage)out.heir=(out.heir||0)+1
  if(x.slot===0){out.classMod=true;out.quality=x.tier}
 }
 if(Number.isInteger(bag.focus)&&out.sets[bag.focus]>=2)out.focus=bag.focus
 if(out.sets[1]>=2)out.haste+=12
 if(out.sets[1]>=6)out.classMod=true
 if(out.sets[2]>=2)out.life+=55
 const [sea,ore,tree,night]=out.heritage
 if(sea>=2)out.atk+=6
 if(ore>=2)out.poise+=12
 if(tree>=2)out.life+=60
 if(night>=2)out.haste+=6
 if(out.artifacts.includes(0))out.star+=3
 out.haste=Math.min(38,out.haste)
 return out
}
export const costs={enhance:3,enchant:3,gem:4,roll:2,reforge:5}
export const capacity=84,ancientReserve=8
export const fieldChance=depth=>.14+depth*.06
export const fieldTier=(rank,u)=>rank==='elite'?
 (u<.005?7:u<.04?6:u<.22?5:4):(u<.001?7:u<.004?6:u<.02?5:u<.1?4:3)

export const materials=[
 ['浮港铜芯','星港','atk','攻击 +5%','#ffa371'],
 ['苍蓝晶簇','风哨驿站','poise','破韧 +9%','#77dcff'],
 ['树心琥珀','青叶庭','life','生命 +36','#75ffbc'],
 ['黑日碎片','夜航堡','star','星能 +3','#e9a1ff']
]
export const temperCost=3
