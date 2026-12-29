export const rules={hz:60,width:1840,depth:95,speed:5.7,gravity:0.72,jump:14,dash:13,dashCd:52,party:4,grace:45}
export const jobs={
 blade:{name:'星刃使',ultimate:'eclipse',counter:'reprisal',resource:'战意',hp:360,color:'#7eeeff',style:'近战 · 挑空追击',skills:['slash','rise','nova']},
 mage:{name:'元素织法者',ultimate:'supernova',counter:'mirror',resource:'共鸣',hp:300,color:'#d4acff',style:'远程 · 霜火引爆',skills:['spark','frost','flare']}
}
export const routes={
 heavy:{job:'blade',name:'破军武者',skill:'crush',passive:'重锋 · 韧伤 +50%',tip:'按住 X 蓄力，松开震地。满蓄伤害翻倍。'},
 twin:{job:'blade',name:'星影剑舞',skill:'dance',passive:'迅影 · 普攻加速，闪避回战意',tip:'X 突进五连击。命中时用闪避取消收招。'},
 ruin:{job:'mage',name:'元素灾厄',skill:'storm',passive:'熔核 · 融爆返还 18 共鸣',tip:'先用 K 冻结，再按 X 引发霜火交替。'},
 orbit:{job:'mage',name:'星界咏者',skill:'vortex',passive:'星轨 · 星火命中缩短 X 冷却',tip:'X 将前方小怪吸入星核，延迟坠星。'}
}
export const branches=job=>Object.keys(routes).filter(k=>routes[k].job===job)
export function barSkills(p){
 const slots=[...jobs[p.job].skills]
 if(p.route)slots.push(routes[p.route].skill)
 return slots
}
// Times are simulation frames. Each hit has its own active frame.
function move(name,frames,end,cd,cost,reach,depth,power,poise,extra={}){
 return {name,frames,end,cd,cost,reach,depth,power,poise,advance:0,lift:0,freeze:0,...extra}
}
export const skills={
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
export const monsters={
 wing:{name:'晶翼',hp:82,speed:2.4,reach:94,depth:38,wind:32,damage:16,poise:36},
 shell:{name:'拾荒傀',hp:142,speed:1.55,reach:117,depth:53,wind:44,damage:27,poise:56},
 prism:{name:'棱镜哨卫',hp:108,speed:1.65,reach:356,depth:36,wind:57,damage:22,poise:44},
 gate:{name:'折光 · 星门守卫',hp:760,speed:2.1,reach:176,depth:65,wind:48,damage:38,poise:195}
}
export const waves=[[['wing',755,0],['shell',985,32],['prism',1170,-35]],[['gate',1320,0]]]
export const drops=[
 {id:'edge',name:'晨星残片',atk:4,life:18,weight:62},
 {id:'echo',name:'回响晶簇',atk:7,life:24,weight:30},
 {id:'crown',name:'折光之冠',atk:12,life:36,weight:8}
]
