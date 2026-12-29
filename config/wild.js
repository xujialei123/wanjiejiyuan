// The outer roads are part of the corresponding city's unlock, not a way
// around the dungeon campaign. Coordinates use the same units as combat.
export const span=8640,trailhead=2710,throne=7900
export const north=10800,end=14900
export const crossings=[[1740,11180],[6430,14520],[11180,1740],[14520,6430]]
export const crossing=x=>crossings.find(([a])=>Math.abs(a-x)<145)
export const ridge=['天穹断桥','废弃缆车道','雾花古径','亡者栈桥']
export const safe=x=>x<=670||x>=3880&&x<=4520
export const camp=x=>x<3880?320:4200
export const wilds=[
 ['断环云海','坠锚草甸','失重渡口','海天环廊','负星巨兽 · 昼鲸',[2,5,8,1,6],6,'#82eaff','浮港下方是一片倒流的海。纪元崩坏前，负星兽以背鳍托住环城。如今虚蚀穿透了它的锚链，断环正一寸寸下沉。'],
 ['暮风铜脊','风帆高地','空轨矿道','千轮机井','巡矿巨像 · 铸日',[0,1,3,4,5],1,'#ffd281','迁徙的矿工把记忆保存在铜片里。旧王朝的巡矿机仍在寻找早已消失的矿脉，把人的记忆当成矿石熔炼。'],
 ['万籁树海','鸣泉浅滩','逆生长谷','千年心室','荒庭圣兽 · 春烬',[6,7,8,9,10],2,'#83ffbd','四十九名乘客留下的影子在树下生根。每个新生的影子都带走旧世界的一年，守林圣兽开始反向生长。'],
 ['夜蚀王庭','灰烬石阶','无主战场','蚀日高座','无冕皇帝 · 永夜',[12,13,14,16,17],5,'#ff879f','黑日遮住了第四片天空。诸界战争里失踪的王座在这里重新出现，王冠内的星图还标着未曾抵达的七个界域。']
].map(([name,near,far,arena,boss,pool,skin,color,story])=>({name,near,far,arena,boss,pool,skin,color,story}))
export function landmark(area,x){
 const w=wilds[area]
 if(x>=north)return ridge[area]
 return safe(x)?(x<670?'前哨营地':'守望营地'):x<3880?w.near:x<7000?w.far:w.arena
}
export const regalia=[
 ['引潮航团','星海罗盘','攻击 +6%','技能命中回 6 点能量','终结技伤害 +22%','命中时额外获得 3 星能','潮纹'],
 ['铸日先民','千轮擒纵','破韧 +12%','对破韧目标增伤 20%','破韧时所有技能冷却减 2 秒','基础破韧 ≥20 的攻击破韧 +25%','铜骨'],
 ['年轮守誓','初春种子','生命 +60','命中第 5 连击时回复 12 生命','连击回复时同时获得 12 护盾','每 10 连击回复 18 生命','青萤'],
 ['无冕禁军','蚀日王印','冷却 −6%','对低于半血目标增伤 14%','对首领增伤 22%','击杀时回复 12 星能','暮烬']
].map(([name,artifact,two,four,six,power,brand])=>({name,artifact,two,four,six,power,brand}))
export const gearNames=['锋','冠','战袍','胫衣','披肩','护手','踏靴','坠','指环','印戒','圣物','符印']
export const forgeKeys=['level','gem','enchant','affix','roll','core','set']
export function transfer(base,target){
 if(!base||!target||base.uid===target.uid||base.slot!==target.slot)throw Error('请选择另一件同部位装备')
 if(base.lock||target.lock)throw Error('请先取消两件装备的收藏')
 if(base.set<0||target.set<0)throw Error('旧版界器无法继承')
 for(const k of forgeKeys){
  const t=target[k]
  target[k]=base[k];base[k]=t
 }
}
export const canFight=(p,q)=>p.id!==q.id&&p.band!==q.band&&p.online&&q.online&&p.hp>0&&q.hp>0&&!safe(p.x)&&!safe(q.x)&&!p.grace&&!q.grace&&(p.pk||q.red>0)
export function wildTitle(g,p){
 const w=wilds[g.area]
 if(p.x>=north)return '东侧界碑 → '+Math.abs(Math.round((14520-p.x)/10))+'m'
 return g.bossHp>0?w.boss.split(' · ')[1]+' '+g.bossHp+'%  ·  '+(p.x>throne?'◀ ':'▶ ')+Math.round(Math.abs(p.x-throne)/10)+'m':'首领再临 '+g.respawn+'s'
}
export function risk(p){return p.red?'红名 '+Math.ceil(p.red/60)+' 秒 · 死亡 50% 爆装':'非安全区 · 死亡 20% 爆装'}
