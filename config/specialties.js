// Authoritative second skills. Each row gives the neutral move and the three
// alternative four-piece imprints in 破晓 / 流光 / 磐星 order.
const book={
 heavy:['断岳斩','下劈破韧，震起前方目标',[13],32,192,22,295,75,105,66,{fx:'earth',advance:33,lift:7},
  ['裂陆','追加地裂波',{frames:[13,21],power:72,reach:410,poise:38}],
  ['回锋','命中回战意 16，震岳减 1 秒',{refund:16,reset:60}],
  ['磐石','起势格挡 0.6 秒',{guard:36}]],
 twin:['折光步','穿过敌人后反身回斩',[6,14],26,155,16,228,70,43,16,{fx:'shadow',advance:115,turnBack:true},
  ['弧月','回斩再追一剑',{frames:[6,14,18],power:37,depth:102}],
  ['逐影','命中回 22 星能并缩短闪避 0.5 秒',{chargeStar:22,evade:30}],
  ['踏雪','穿行中短暂无敌',{veil:14}]],
 ruin:['焰冰轮','先冻后燃，触发融爆',[9,19],33,230,25,412,72,48,17,{fx:'storm',elements:true,burn:true},
  ['燎原','融爆后再落火雨',{frames:[9,19,24],power:41,depth:108}],
  ['余烬','命中时冰环立即就绪',{resetK:180}],
  ['霜甲','获得冰盾 36，扩大冻结范围',{ward:36,depth:106}]],
 orbit:['星轨逆','牵引敌人，后撤拉开距离',[10,20],34,200,20,482,90,44,21,{fx:'void',pull:170,advance:-56},
  ['重力','聚拢后追加星爆',{frames:[10,20,25],power:39,pull:126}],
  ['回环','命中使引星坠冷却减少 2 秒',{reset:120}],
  ['星幕','撤步时无敌，落地展开护盾',{veil:12,ward:29}]],
 flock:['炎羽令','双灵集火，召唤炎狐和雷鹰',[12],30,330,32,458,90,58,27,{fx:'jade',summon:['fox','eagle']},
  ['灼羽','炎羽环爆并引燃',{frames:[12,20],burn:true,power:45}],
  ['鹰眼','命中回灵契 20，加快兽群冷却',{refund:20,reset:72}],
  ['岩巢','额外召唤岩兽并护佑附近队友',{summon:['fox','eagle','rock'],ward:26}]],
 union:['灵牙扑','扑击并在短时间内进入灵合',[6,11,17],29,221,22,216,62,32,12,{fx:'jade',fusion:142,advance:98},
  ['焰爪','最后追加横扫并引燃',{frames:[6,11,17,21],depth:94,burn:true}],
  ['雷翼','命中延长灵合并回灵契 12',{prolong:90,refund:12}],
  ['鹿鸣','扑击治疗周围队友 32',{heal:32}]],
 legion:['交叉火','布设炮台并发射两轮炮火',[10,19],32,245,21,488,69,36,17,{fx:'gun',summon:['turret'],heat:14},
  ['齐射','追加第三轮穿甲弹',{frames:[10,19,24],poise:24}],
  ['蜂群','同时部署巡航机',{summon:['turret','drone']}],
  ['铁壁','两翼展开护盾 36',{ward:36}]],
 cannon:['升压弹','连射积累 40 热量，供裂核炮消耗',[7,14],28,178,16,522,58,38,19,{fx:'beam',heat:40},
  ['裂核','压缩成单发重弹，破韧增强',{frames:[14],power:108,poise:72,depth:87}],
  ['蓄能','额外增加 25 热量，命中减少裂核炮冷却',{heat:65,reset:70}],
  ['反冲','后撤并获得护盾 25',{advance:-65,ward:25}]],
 nightblade:['月下葬','向前刺击，引爆印记',[8],24,163,19,265,76,73,28,{fx:'shadow',advance:49,detonate:true},
  ['断影','先叠两印再引爆',{prime:2}],
  ['残月','命中回暗能 14，突袭冷却归零',{resetK:110,refund:14}],
  ['夜饮','命中回复自身 28 生命',{leech:28}]],
 trapper:['缚星矢','三连追射，冻结并叠印',[7,12,17],28,191,22,497,57,29,9,{fx:'arrow',mark:true,freeze:41},
  ['连弩','四箭贯穿，射界加宽',{frames:[7,12,17,21],depth:90}],
  ['罗网','箭下追加一枚猎阱',{summon:['trap']}],
  ['雪猎','后撤并延长冻结',{advance:-52,freeze:88}]],
 guard:['圣盾击','冲锋格挡，近身击飞敌人',[11],29,203,21,238,84,86,52,{fx:'holy',guard:24,lift:8,advance:71},
  ['晨钟','落盾后再震击一次',{frames:[11,18],power:59,poise:36}],
  ['裁决','命中时重置圣祷并回圣辉 10',{refund:10,resetK:240}],
  ['守夜','为周围队友分发护盾 44',{ward:44}]],
 priest:['净星祷','两次光爆，治疗附近队友并解控',[11,21],35,276,28,383,95,36,18,{fx:'heal',heal:36,cleanse:true},
  ['曙光','追加第三次灼光',{frames:[11,21,26],burn:true}],
  ['礼赞','命中回 25 星能并加快光域冷却',{chargeStar:25,reset:80}],
  ['盈辉','治疗同时施加 35 点护盾',{ward:35}]]
}
export const specialties={}
export function install(routes,skills,move){
 for(const [route,[name,tip,frames,end,cd,cost,reach,depth,power,poise,extra,...mods]] of Object.entries(book)){
  const id='art_'+route
  routes[route].second=id
  const base=skills[id]=move(name,frames,end,cd,cost,reach,depth,power,poise,{...extra,clip:id,art:route,tip})
  const variants=mods.map(([title,detail,patch],i)=>{
   const key=id+'_'+i
   skills[key]={...base,...patch,style:i,styleName:title,detail}
   return key
  })
  specialties[route]=variants
 }
}
export function artslot(p){
 const i=p.gear?.focus
 return p.gear?.sets?.[i]>=4?specialties[p.route][i]:'art_'+p.route
}
