import {install,artslot} from './specialties.js'
export const rules={hz:60,width:1840,depth:95,speed:5.7,gravity:0.72,jump:14,dash:13,dashCd:52,party:4,grace:120}
export const jobs={
 soul:{name:'灵契师',ultimate:'spirit',counter:'mirror',resource:'灵契',hp:325,color:'#63ffca',style:'召唤 · 灵兽协战',skills:['sigil','fox','eagle'],tip:'召炎狐追敌，雷鹰俯冲追击。'},
 tech:{name:'星械师',ultimate:'barrage',counter:'mirror',resource:'能量',hp:340,color:'#ffbe5e',style:'远程 · 热量炮台',skills:['shot','sentry','laser'],tip:'炮台支援，贯穿光束消耗热量增伤。'},
 shade:{name:'影猎者',ultimate:'night',counter:'reprisal',resource:'暗能',hp:315,color:'#ff8dad',style:'突袭 · 印记引爆',skills:['fang','ambush','execute'],tip:'短刃叠印，突袭再以处决引爆。'},
 saint:{name:'圣愈者',ultimate:'glory',counter:'reprisal',resource:'圣辉',hp:395,color:'#ffe996',style:'守护 · 治疗重锤',skills:['hammer','bless','judgment'],tip:'圣祷治疗附近队友，裁决震碎护甲。'},
 blade:{name:'星刃使',ultimate:'eclipse',counter:'reprisal',resource:'战意',hp:360,color:'#7eeeff',style:'近战 · 挑空追击',skills:['slash','rise','nova']},
 mage:{name:'元素织法者',ultimate:'supernova',counter:'mirror',resource:'共鸣',hp:300,color:'#d4acff',style:'远程 · 霜火引爆',skills:['spark','frost','flare']}
}
export const routes={
 flock:{job:'soul',name:'万灵召唤师',skill:'pack',passive:'同心 · 灵兽攻击间隔缩短',tip:'X 唤冰鹿、岩兽协战，配合炎狐冻结敌群。'},
 union:{job:'soul',name:'契约共鸣者',skill:'merge',passive:'共生 · 融合时普攻变成双爪并吸血',tip:'X 进入融合形态，靠近目标连续爪击。'},
 legion:{job:'tech',name:'机甲统御者',skill:'drone',passive:'壁垒 · 部署时获得护盾',tip:'X 派出跟随无人机，和固定炮台交叉射击。'},
 cannon:{job:'tech',name:'魔导炮师',skill:'rail',passive:'超导 · 热量提高蓄力炮伤害',tip:'按住 X 蓄力，松开消耗热量打出贯穿炮。'},
 nightblade:{job:'shade',name:'夜刃',skill:'ambit',passive:'背袭 · 背击伤害提高 40%',tip:'K 掠影穿过敌人时回身背袭，X 追魂叠印，接断命引爆。'},
 trapper:{job:'shade',name:'魔痕猎手',skill:'snare',passive:'猎弩 · 普攻替换为射出印记的猎弩',tip:'X 布设陷阱，敌人靠近时冻结并叠印。'},
 guard:{job:'saint',name:'神圣守卫',skill:'aegis',passive:'盾反 · 格挡伤害并反击',tip:'X 举盾迎击，为附近队友提供护盾。'},
 priest:{job:'saint',name:'星辉祭司',skill:'sanctuary',passive:'祈愿 · 治疗量提升 40%',tip:'X 放置光域，持续治疗、净化并强化队友。'},
 heavy:{job:'blade',name:'破军武者',skill:'crush',passive:'重锋 · 韧伤 +50%',tip:'按住 X 蓄力，松开震地。满蓄伤害翻倍。'},
 twin:{job:'blade',name:'星影剑舞',skill:'dance',passive:'迅影 · 普攻加速，闪避回战意',tip:'X 突进五连击。命中时用闪避取消收招。'},
 ruin:{job:'mage',name:'元素灾厄',skill:'storm',passive:'熔核 · 融爆返还 18 共鸣',tip:'先用 K 冻结，再按 X 引发霜火交替。'},
 orbit:{job:'mage',name:'星界咏者',skill:'vortex',passive:'星轨 · 星火命中缩短 X 冷却',tip:'X 吸附小怪后坠星，首段前被敌人打断可返还一半消耗并减半剩余冷却。'}
}
export const branches=job=>Object.keys(routes).filter(k=>routes[k].job===job)
export const finisher=p=>routes[p.route]?.ultimate||jobs[p.job].ultimate
export function barSkills(p){
 const slots=[...jobs[p.job].skills]
 if(p.route==='trapper')slots[0]='quarrel'
 if(p.job==='soul'&&p.fusion)slots[0]='claw'
 if(p.route)slots.push(routes[p.route].skill,artslot(p))
 return slots
}
// Times are simulation frames. Each hit has its own active frame.
function move(name,frames,end,cd,cost,reach,depth,power,poise,extra={}){
 return {name,frames,end,cd,cost,reach,depth,power,poise,advance:0,lift:0,freeze:0,...extra}
}
export const skills={
 sigil:move('灵符',[8],21,21,0,412,45,24,10,{fx:'jade',clip:'summon'}),
 fox:move('炎狐',[11],28,238,18,390,68,31,16,{fx:'jade',clip:'summon',summon:['fox']}),
 eagle:move('雷鹰',[10,18],32,186,34,457,81,52,24,{fx:'storm',clip:'summon',summon:['eagle']}),
 pack:move('兽群',[13],32,298,32,458,90,42,18,{fx:'jade',clip:'summon',summon:['deer','rock']}),
 merge:move('灵合',[9],25,367,24,300,77,64,28,{fx:'jade',clip:'rise',fusion:270}),
 claw:move('兽爪',[4,9],15,15,0,225,65,21,12,{fx:'jade',clip:'reverse',advance:12}),
 shot:move('铳击',[5],16,16,0,485,42,20,9,{fx:'gun',clip:'firearm',heat:12}),
 sentry:move('炮台',[10],26,264,16,448,65,27,17,{fx:'gun',clip:'deploy',summon:['turret']}),
 laser:move('贯星束',[13,17,21],36,185,32,580,68,34,18,{fx:'beam',clip:'firearm',vent:true}),
 drone:move('巡航机',[9],26,300,26,471,78,40,22,{fx:'gun',clip:'deploy',summon:['drone']}),
 rail:move('裂核炮',[17],39,236,36,618,84,108,58,{fx:'beam',clip:'railgun',vent:true,charge:40,hold:11}),
 fang:move('钩月',[4,9],17,17,0,166,45,13,6,{fx:'shadow',clip:'ambush',mark:true,advance:14}),
 quarrel:move('穿痕',[6],17,17,0,458,43,23,10,{fx:'arrow',clip:'firearm',mark:true}),
 ambush:move('掠影',[6,12],23,100,15,214,58,27,15,{fx:'shadow',clip:'ambush',mark:true,advance:120}),
 execute:move('断命',[10],28,150,30,315,79,80,40,{fx:'shadow',clip:'thrust',detonate:true,advance:47}),
 ambit:move('追魂',[4,8,12,16],28,175,25,216,64,26,10,{fx:'shadow',clip:'dance',advance:70,mark:true}),
 snare:move('猎阱',[8],24,196,22,360,68,31,18,{fx:'shadow',clip:'deploy',summon:['trap']}),
 hammer:move('辉锤',[9],25,25,0,183,52,35,22,{fx:'holy',clip:'smite',advance:19}),
 bless:move('圣祷',[14],31,230,20,324,78,43,16,{fx:'heal',clip:'prayer',heal:52}),
 judgment:move('裁决',[15,22],37,179,35,362,79,64,42,{fx:'holy',clip:'smite',advance:46}),
 aegis:move('誓盾',[5],23,222,28,234,70,53,28,{fx:'holy',clip:'block',block:92,ward:65}),
 sanctuary:move('光域',[14],32,338,34,372,89,54,23,{fx:'heal',clip:'prayer',summon:['field']}),
 eclipse:move('天隙断界',[14,22,30,46],65,0,0,403,99,39,19,{advance:82,ultimate:true,finish:3.6,height:210}),
 supernova:move('群星葬仪',[16,27,42],64,0,0,535,104,48,20,{ultimate:true,finish:3.25,height:210,pull:266,burn:true}),
 reprisal:move('回锋',[5,11],25,0,0,254,78,52,29,{advance:52,counter:true}),
 mirror:move('镜返',[7],22,0,0,462,82,86,39,{counter:true,freeze:48}),
 plunge:move('坠星斩',[9],29,234,40,245,88,146,58,{advance:74,height:195}),
 crush:move('震岳',[16],40,235,30,275,90,116,75,{advance:39,hold:11,charge:45}),
 dance:move('星影乱舞',[6,10,14,18,23],35,201,30,199,70,37,12,{advance:77}),
 storm:move('霜火劫',[11,21,31],46,265,36,416,90,61,23,{burn:true}),
 vortex:move('引星坠',[12,24,39],53,300,32,456,102,25,18,{pull:212}),
 slash:move('弧光',[6],19,18,0,158,45,24,12,{advance:24}),
 stab:move('贯星',[8],26,25,0,194,41,39,23,{advance:40}),
 rise:move('挑星',[10],30,138,15,192,60,55,34,{advance:43,lift:11}),
 nova:move('裂空斩',[9,15,22],37,234,40,248,81,44,21,{advance:105}),
 spark:move('星火',[9],24,24,0,475,42,26,10,{bolt:19}),
 frost:move('冰环',[15],34,174,15,368,83,44,32,{freeze:78}),
 flare:move('灼界',[20,28],44,228,40,514,70,62,27,{burn:true})
}
// A finisher keeps its own targeting, active frames, animation and secondary effect.
const endings=[
 ['spirit','灵海潮生','jade',{summon:['fox','eagle']}],
 ['barrage','天穹弹幕','beam',{vent:true}],
 ['night','绯月裂空','shadow',{detonate:true}],
 ['glory','圣辉降临','holy',{heal:96}],
 ['heavy','万军崩界','earth',{lift:10,advance:55}],
 ['twin','星河无影','shadow',{advance:109,multi:true}],
 ['ruin','五相天灾','storm',{burn:true,elements:true}],
 ['orbit','万界星陨','void',{pull:256}],
 ['flock','万灵降世','jade',{summon:['fox','deer','rock','eagle']}],
 ['union','万灵真身','jade',{fusion:390,ward:42,advance:72}],
 ['legion','星械军团','gun',{summon:['turret','drone'],ward:65}],
 ['cannon','星核歼灭','beam',{vent:true,charged:true}],
 ['nightblade','千影葬月','shadow',{multi:true,detonate:true,advance:89}],
 ['trapper','万痕猎场','arrow',{mark:true,summon:['trap'],freeze:68}],
 ['guard','不灭圣誓','holy',{block:133,ward:105}],
 ['priest','群星赐福','heal',{heal:115,summon:['field']}]
]
for(const [id,name,fx,extra] of endings){
 const route=routes[id],job=route?.job||Object.keys(jobs).find(k=>jobs[k].ultimate===id)
 const key=route?'ult_'+id:id
 if(route)route.ultimate=key
 const blade=job==='shade'||job==='blade',frames=extra.multi?[9,14,19,24,29,34,46]:blade?[14,22,30,46]:[16,27,42]
 skills[key]=move(name,frames,blade?65:64,0,0,blade?421:535,105,extra.multi?25:blade?39:45,21,
  {fx,clip:blade?'eclipse':'supernova',ultimate:true,finish:extra.charged?4.3:3.3,height:212,...extra})
}
install(routes,skills,move)
export const monsters={
 wing:{name:'晶翼',hp:82,speed:2.4,reach:94,depth:38,wind:32,damage:16,poise:36},
 shell:{name:'拾荒傀',hp:142,speed:1.55,reach:117,depth:53,wind:44,damage:27,poise:56},
 prism:{name:'棱镜哨卫',hp:108,speed:1.65,reach:356,depth:36,wind:57,damage:22,poise:44},
 gate:{name:'折光 · 星门守卫',hp:760,speed:2.1,reach:176,depth:65,wind:48,damage:38,poise:195}
}
export const waves=[[['wing',755,0],['shell',985,32],['prism',1170,-35]],[['gate',1320,0]]]
import {places} from './realms.js'
export const stages=[
 {name:'星门试炼',boss:monsters.gate.name,waves,tip:'击破守卫韧性，跳过震地。'},
 {name:'熔心铸场',boss:'烬王 · 熔心督铸者',waves:[[['shell',653,-28],['wing',787,48],['wing',928,-43]],[['prism',1060,-49],['shell',1220,33],['prism',1400,48]],[['gate',1450,0]]],tip:'熔岩封锁整条横道，及时换线或跳起。'},...places
]
export const drops=[
 {id:'edge',name:'晨星残片',atk:4,life:18,weight:62},
 {id:'echo',name:'回响晶簇',atk:7,life:24,weight:30},
 {id:'crown',name:'折光之冠',atk:12,life:36,weight:8}
]
