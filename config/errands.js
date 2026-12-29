import {towns,residents} from './realms.js'
import {atlas} from './atlas.js'
import {stages} from './game.js'
import {hunts} from './hunt.js'

// The postmarks form four independent stories. Use stable ids for saves.
// Every occurrence is an event the server can witness, never a client count.
export const routesOfPost=[
 {name:'回信的海',object:'停摆的潮钟',x:1086,clue:'先点起灯，再扬起帆。等潮水退去，船才靠岸。',keys:['潮','灯','帆'],answer:'灯帆潮',
  relic:'铜浮标',dx:760,dz:0,stamp:'潮声',reply:['先把信交给家人','先挂到码头公示'],
  result:['小砾把信读完，拆了一截鞋带，替他父亲绑好那只旧邮袋。','一夜过去，码头挂满了写着收信人名字的纸船。有些人等到了回信。']},
 {name:'空轨的刻度',object:'逆行的道岔',x:3236,clue:'响铃让矿工退后，闸门关拢，最后一车才可下井。',keys:['车','闸','铃'],answer:'铃闸车',
  relic:'计重铜牌',dx:822,dz:0,stamp:'炉火',reply:['将铜牌铸成路标','将铜牌留给学徒'],
  result:['巡路人把新路标立在旧井口，下面刻着每一位推过车的矿工的名字。','学徒按铜牌的尺寸打了把小扳手。今天他第一次独自修好了矿车。']},
 {name:'最后一瓣雪',object:'闭合的花匣',x:572,clue:'雨落进土里，幼芽拱出地面，第三天，花开了。',keys:['芽','花','雨'],answer:'雨芽花',
  relic:'树脂封书',dx:0,dz:-735,stamp:'春芽',reply:['把种荚埋在药圃','把种荚送给旅人'],
  result:['药圃开出了没有药性的白花。苔露说，偶尔开一朵没用的花也很好。','迁徙的商队带走了种荚。下一场春雨，陌生的营地也会开花。']},
 {name:'向第五座城',object:'断弦的望远镜',x:3275,clue:'先在天上认出星，再用镜子折光。光落下的地方，就是桥。',keys:['桥','星','镜'],answer:'星镜桥',
  relic:'失焦棱镜',dx:-755,dz:0,stamp:'晨星',reply:['将航线刻在灯塔上','把航线放入漂流瓶'],
  result:['守夜人每晚都照亮那条线。第三天，有人从云海彼岸闪了三下灯。','一只更旧的瓶子漂了回来。瓶里的航线从另一岸出发，恰好接上你画的那一笔。']}
]
const stories=[
 ['未寄出的海风',0,'潮钟停了，逆流里却漂来一百封信。你能帮我对一对钟上的暗号吗？','前半句轻快，发现反常时放轻，最后好奇地询问。','钟里刻着一行小字，寄给每个等过船的人。那枚缺角的邮戳，我在海上见过。'],
 ['谁收走了浮标',1,'你听，铃声打陆地上传来了。去找找那个铜浮标，顺手赶走啃缆绳的家伙。','熟人间低声指路，最后带一点打趣。','铜浮标能浮在云里，唯独那一袋信沉得像块铁。原来每个信封里都有一枚钥匙。'],
 ['门内的邮差',2,'邮差用最后一把钥匙关上了星门。进门去，把守卫手里的邮袋拿回来。','沉着布置行动，说到邮差时有一点敬意。','袋底的隔层里只有一张船票。邮差本来也有座位，他把它换给了一个孩子。'],
 ['潮线上的名字',0,'我认得那枚船票。沉舟守着最后一封信，你替我问问他，愿不愿意回家。','强忍住激动，回家两字轻柔有力。','那封信的收件人写着“下一个接班的人”。从今天起，星港的潮钟会多响一声。'],
 ['夜班的第七车',1,'每晚只准发六车。可你看，这枚章上怎么刻了个七？去东街看看那副道岔。','爽快开场，压低嗓音质疑数字七。','道岔里夹着一封调令。第七车走的那条轨道，早在三十年前就拆了。'],
 ['失重的货签',0,'矿区还有一枚计重铜牌。上面的刻痕，应该能告诉我们，空车运的是什么。','冷静推断，末尾留一丝不安。','铜牌背面全是孩子留下的指印。他们把害怕的事写在纸上，请矿工送去最深的地方。'],
 ['井底有风',3,'井底的风里有纸张翻动的声音。请你关掉采掘机，让我再听一次。','小声倾听，后半段拜托熟人，带一点期待。','机器安静下来的一刻，我听见有人在笑。每一张纸的背面，矿工都画了个鬼脸。'],
 ['铁轨的终点',1,'熔鬃和我打了一辈子交道。去暗井找它，替我取回第七车的车铃。','豪迈带笑，像说起脾气不好的老朋友。','铃声里夹着一小段口哨。那辆空车一直替孩子们运着噩梦，这一班它总算能歇了。'],
 ['不该落下的雪',3,'刚才飘下来的，其实是花瓣。西街那只花匣，好像还记得开花的顺序。','开头轻声纠正，慢慢明亮起来。','花匣中有一张空白的药方，纸面温热。迎着风看，水印是一个正在发芽的名字。'],
 ['写给春天',2,'沿着古树向北走。取回树脂封住的信，别让林里的影兽闻到它的味道。','像领队交代侦察路线，最后一句压低。','信里的笔迹和树皮上的纹路相同。写信的那年，这片森林还有一位园丁。'],
 ['守林人的约定',0,'园丁走前，托森王看住一株草。三百年了，它一步都没离开过。去替它换班吧。','三百年时顿一下，语气由惊叹转温柔。','森王俯下头。你从它角上摘下一张卷皱的值班表，下一行是苔露的名字。'],
 ['一场小小的春天',3,'听泉总在水边磨它的镰刀。去根下灵泉找它，等最后一声落下，就能采种了。','柔和有韵律，像在教人听辨水声。','我数过了，一共四十九颗。每一颗都有两个芽尖，一个朝着过去，一个朝着明天。'],
 ['不亮的灯塔',2,'望远镜的弦断了。按守夜人的次序校准它，看看那边的城墙还在不在。','警觉干练，最后带一点谨慎的希望。','镜里有一座陌生的城。每当你眨眼，它就在云海上多出一扇窗。'],
 ['守夜人的盲点',3,'有人把棱镜埋在峡谷西边。请帮我挖出来，我怕那束光再也折不回来了。','担忧而真挚，语尾微微发紧。','棱镜里藏着一丁点没有落下的日光。用它照亮城墙，砖缝里有一座桥的影子。'],
 ['黑日背面',1,'桥的另一头卡在了黑日后面。替我去趟深渊，把那枚碍事的铆钉敲下来。','豪迈地交代难事，说铆钉时略带笑意。','虚蚀散开时那枚铆钉轻得像羽毛。两边的桥匠各打了一半，连锤印都对得上。'],
 ['收件人未详',2,'哨塔的翼将认得那条航线。替我赢下这场决斗，问问他，桥那头有谁在等。','前句简短坚定，最后一句长出一口气。','翼将交给你一只印匣。印面四个字，明日签收。留给下一位远行者的信已经写好了。']
]
// The return conversation happens before a decision and before the
// sealed letter is opened. Do not speak the original request twice.
const returns=[
 ['听！潮钟响了。咦，这枚邮戳怎么缺了个角？','先惊喜地招呼同伴听钟，稍停一下，凑近了小声发问。'],
 ['嚯，浮标找回来了！来，搭把手，这袋信可真够沉的。','先叫好，后半句像弯腰扛起重物，末尾有点喘。'],
 ['邮袋收到了。缝线刚补过，里头还有一层。','简短确认，像拆开袋子仔细检查，尾音带些疑惑。'],
 ['这封信，小砾等了太久了。你说，咱们先交给谁？','开头心疼孩子，叫小砾时放慢，轻声向同伴征求意见。'],
 ['道岔扳回来了！等会儿，铁缝里怎么卡了张调令？','爽快叫好，忽然瞥见旧纸，将信将疑。'],
 ['铜牌给我瞧瞧。你看，这些指印，怎么这么小？','先如常说话，看到指印后惊讶，语速稍慢。'],
 ['嘘……听见了吗？井底好像有孩子在笑。','贴近说话，屏息细听，最后一句带着惊喜。'],
 ['好久没听见这铃声喽。这块铜牌，你想怎么用？','感慨地笑起来，转头问熟悉的学徒。'],
 ['花匣开了！你摸摸，这张纸还是暖的。','带着笑意轻呼，后半句像发现一个小秘密。'],
 ['把信举高一点。对，和树皮上的纹路一模一样。','清晰引导，发现吻合时惊讶，语气转为确认。'],
 ['森王总算肯睡一觉了。快看，下一班轮到谁了？','开头轻柔，生怕吵醒森王，后面忍不住笑着发问。'],
 ['一颗都没落下。你想让它们在哪儿发芽呢？','开头如释重负，末尾轻柔又期待。'],
 ['别眨眼。看那座城，刚才有这么多窗户吗？','前句很短，随后压低声音，难掩吃惊。'],
 ['棱镜里还有一点光。借我一下，我想照照那面墙。','语气从不确定到雀跃，急切借用却很有礼貌。'],
 ['嘿，这锤印我认得！快，把另一半拼上试试。','兴奋认出故人的手艺，催促着同伴，爽朗有力。'],
 ['明日签收……好。那这条航线，我们留在哪儿？','像刚读完一行字，释然地答应，最后郑重征询。']
]
export const errands=stories.map(([title,npc,intro,direction,letter],id)=>{
 const area=id>>2,part=id%4,zone=area*2,arc=routesOfPost[area],map=[0,3,4,7][area],den=hunts[zone]
 const steps=[
  [['seal',1,'依次按下邮戳 · '+arc.object]],
  [['find',1,'调查'+arc.relic],['wild',area+2,'击败当地野怪']],
  [['elite',1,'击败精英'],['win',1,'击败'+stages[map].boss+'并通关']],
  [['den',1,'击败'+den.name]]
 ][part]
 const place=[(arc.x<1280?'西街':'东街')+' · '+arc.object,atlas[zone].name,stages[map].name,atlas[zone].hidden][part]
 const tip=[
  '靠近街上的金色信标，按刻文提示排列三枚印章。',
  '小地图上「信」标记邮具，靠近后点「调查」。队伍野外奖励范围内的击杀计入任务。',
  '第二间有精英。按普通路线通关，重试保留精英进度。',
  '前往「'+atlas[zone].name+'」的裂纹晶石，攻击两次进入密室。按野外奖励归属结算。'
 ][part]
 const [answer,delivery]=returns[id]
 return {id,area,part,title,npc,intro,direction,letter,answer,delivery,zone,place,tip,map,steps,
  prev:part?id-1:null,requires:part===2?map:zone,
  prize:[{dust:14+area*4,ore:1},{dust:20+area*4,gear:'fixed'},{dust:28+area*5,gear:'choose'},{dust:48+area*6,ore:3}][part]}
})
export function stateOf(j,q){
 const s=j?.errands?.[q.id]
 if(s?.done)return 'done'
 if(s)return q.steps.every(([k,n])=>s[k]>=n)?'ready':'active'
 if(q.prev!=null&&!j?.errands?.[q.prev]?.done||!(j?.progress>=q.requires))return 'locked'
 return 'new'
}
export function sideFocus(j){
 const q=errands[j?.pinnedErrand]
 return q&&['active','ready'].includes(stateOf(j,q))?q:null
}
export function stepLabel(j,q){
 const s=j?.errands?.[q.id]||{}
 if(stateOf(j,q)==='ready')return '交给'+residents[q.npc][1]
 const [k,n,label]=q.steps.find(([k,n])=>!(s[k]>=n))||q.steps.at(-1)
 return label+' '+(s[k]||0)+'/'+n
}
export function lockNote(j,q){
 if(q.prev!=null&&!j?.errands?.[q.prev]?.done)return '先完成「'+errands[q.prev].title+'」'
 return j?.progress<q.requires?'先通关「'+stages[q.requires-1].name+'」':'前往'+towns[q.area].name
}
export function relay(zone){
 const a=atlas[zone],arc=routesOfPost[zone>>1]
 if(!a||zone%2!==0)return null
 const s=a.point('S')
 return {zone,pocket:0,x:s.x+arc.dx,z:s.z+arc.dz,object:arc.relic}
}
export function waypoint(j,p){
 if(!j?.errands||p.pocket||p.zone%2)return
 const i=p.zone*2,q=errands[i+1],active=j.errands[i+1]
 if(active&&!active.done&&!active.find)return relay(q.zone)
 const challenge=j.errands[i+3]
 if(challenge&&!challenge.done&&!challenge.den)return {...atlas[p.zone].point('H'),hidden:true,object:atlas[p.zone].hidden}
}
