export const rules={hz:60,width:1840,depth:95,speed:5.7,gravity:0.72,jump:14,dash:13,dashCd:52,party:4,grace:45}
export const jobs={
 blade:{name:'星刃使',resource:'战意',hp:360,color:'#7eeeff',style:'近战 · 挑空追击',skills:['slash','rise','nova']},
 mage:{name:'元素织法者',resource:'共鸣',hp:300,color:'#d4acff',style:'远程 · 霜火引爆',skills:['spark','frost','flare']}
}
// Times are simulation frames. Each hit has its own active frame.
function move(name,frames,end,cd,cost,reach,depth,power,poise,extra={}){
 return {name,frames,end,cd,cost,reach,depth,power,poise,advance:0,lift:0,freeze:0,...extra}
}
export const skills={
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
