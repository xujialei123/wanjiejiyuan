import {npcX} from './realms.js'
// Time comes from the same lobby epoch for every party member. No path packets.
const trips=[
 [665,5,4,91,'核对船单'],[1295,10,3,68,'巡看炉火'],[2515,7,5,82,'巡视界门'],[3145,3,4,102,'采集药草']
]
export function itinerary(n,elapsed,area=0){
 const home=npcX[n], [end,rest,visit,pace,task]=trips[n]
 const to=end+(n%2?1:-1)*area*18,dir=Math.sign(to-home),len=Math.abs(to-home),duration=len/pace+.45
 const period=duration*2+rest+visit,local=Math.max(0,elapsed)%period
 let distance=0,speed=0,face=n>1?-1:1,work='',away=false
 const stop=local-rest-duration
 if(local>=rest){
  const back=stop>=visit
  if(stop>=0&&!back){distance=len;work=task;away=true;face=-dir}
  else{
   const t=back?stop-visit:local-rest,ramp=Math.max(0,Math.min(t,duration-t))
   speed=Math.min(1,ramp/.45)
   const d=(ramp<.45?ramp*ramp/.9:ramp-.225)*pace
   distance=t<duration/2?d:len-d
   if(back)distance=len-distance
   face=back?-dir:dir
  }
 }
 return {x:home+dir*distance,y:514+Math.sin(Math.PI*distance/len)*(n%2?-18:16),
  face,speed,step:distance/90*Math.PI*2*face*dir,away,work}
}
export const chapters=[
 {title:'迟到一天的船',npc:0,well:1,map:0,prop:'归航铜铃',gift:'渡鸥',dust:22,
  intro:'我妹妹澜汐掌舵的那艘船，昨天在界门里沉了。可今早我在签收簿上看见她的笔迹，日期是明天。去东街听一下那口泉，别错过第三声铃。',
  clue:'第三声响起时，整个船坞静了一瞬。水上倒映着一艘满载乘客的船，船长正用手语数数。四十七，四十八。她指向舱底，还有一个人。',
  rescue:'铜铃里传来孩子的敲击声。有人还在船上。',end:'那孩子叫小砾，在风哨驿站长大。他把一枚铜车票塞进了铃铛。背面刻着铎恩的名字。你拿去问问他，我留在这儿守着灯。'},
 {title:'空车的重量',npc:1,well:0,map:3,prop:'回声秤砣',gift:'蓝晶',dust:30,
  intro:'那是我儿子的票。矿车从前只载石头，灾变那天我把孩子们藏了进去。如今每晚空车过磅，都比车皮重三十一斤。一斤也没变。',
  clue:'风车停了，泉面却泛起一圈圈车轮印。水底一块旧秤盘上，小砾正抱着膝盖等人。车票的齿孔和矿井里那台秤的刻度一模一样。',
  rescue:'三十一斤。秤杆落下，荒废的铁轨亮了。',end:'听，矿车在唱！那是小砾用扳手敲的摇篮曲。我知道他在哪儿了。顺着这根从昨天长出来的树根走，它连着青叶庭。'},
 {title:'借一场春天',npc:3,well:1,map:5,prop:'暮春种荚',gift:'萤火',dust:38,
  intro:'这棵树每长一圈年轮，就忘掉一个名字。昨晚它开了四十九朵花，只剩一朵没落。我想让它记住那些乘客，哪怕只多记一刻。',
  clue:'泉中映出四十九盏灯。每盏都拴着一根线，线的另一头缠在夜航堡的钟摆上。你解开一根，林间就多出一道孩子的脚印。',
  rescue:'种子裂开，一座长满白花的钟楼浮出树海。',end:'这是最后一朵花结出的种子。请交给朔白。守钟人每晚都要把世界拨回沉船前的一刻，他已经替那艘船守了三百年。'},
 {title:'第十三声钟',npc:2,well:0,map:7,prop:'逆时钟芯',gift:'晨星',dust:60,
  intro:'纪元崩坏那天，我把沉船的那一刻锁在了两次钟响之间。虚蚀便从缝里渗了进来。三百年了，今晚我终于能放开这只手。',
  clue:'水中有两条航道。一条通往今天的星港，一条通往崩坏前的旧城。澜汐把灯挂上船头，等你决定向哪一边鸣钟。',
  rescue:'四十九扇舷窗依次亮起。船长举起了灯。',end:'钟芯已经停下。两岸只能亮起一盏引航灯。让他们在今天靠岸，或把船送回他们出发的那一夜。'}
]
export const endings=[
 ['点亮今天的星港','四十九人依次下船。铎恩抱起三十一斤重的孩子，半天也没松手。澜汐把一封信交给姐姐。信纸上只有一行字，明天一起吃早饭吧。','归航灯'],
 ['驶回崩坏前夜','老港口的灯火在云海下亮起。小砾在过去长成了修桥匠。第二天，四座城的断桥上都多了一块署着他名字的铜牌，桥的另一头通往第五座城。','旧日桥']
]
export const current=j=>chapters[j?.voyage?.chapter??0]
export const canRing=(j,map)=>j?.voyage?.phase===2&&current(j)?.map===map
export const signKey=['blade','ice','jade','gold']
