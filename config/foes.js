import {hunts} from './hunt.js'
// Aim, width of the telegraph, depth, time, travel, vertical arc, impact.
// Motion and timing are shared by combat and the renderer.
const book=[
 ['獠牙奔袭','line',230,36,37,187,0,'rush','gold'],
 ['穿草哨箭','line',445,24,46,-52,11,'arrow','gold'],
 ['金针俯刺','target',64,36,29,79,49,'sting','gold'],
 ['掘地破甲','target',88,53,52,98,-29,'crack','fire'],
 ['结晶缚网','target',116,40,44,-18,14,'bind','ice'],
 ['巡灯锁束','target',79,49,56,0,23,'beam','ice'],
 ['剪风双镰','line',193,51,33,125,23,'scythe','jade'],
 ['赤伞孢雾','self',138,68,48,0,12,'mend','jade'],
 ['回身逐叶箭','line',386,29,41,-81,35,'leaf','jade'],
 ['焰尾回旋','self',162,55,34,41,37,'twirl','fire'],
 ['鬼火点灯','target',99,45,58,-20,31,'pyre','mage'],
 ['花影拔刀','line',208,36,35,142,0,'draw','blood'],
 ['噬梦凝视','line',215,39,47,0,18,'drain','void'],
 ['黑曜翻甲','self',148,59,46,19,25,'guard','void'],
 ['失名咒印','target',87,44,55,0,20,'curse','mage'],
 ['赤翼掠空','line',157,32,31,124,69,'swoop','blood'],
 ['禁军盾击','line',168,62,43,82,0,'bash','blood'],
 ['三首撕咬','line',248,53,39,166,32,'bite','fire'],
 ['晶羽突击','line',115,29,32,86,33,'swoop','blade'],
 ['拾荒震锤','self',130,55,50,0,26,'bash','gold'],
 ['棱光照射','line',395,28,57,0,24,'beam','mage'],
 // Two attacks per guardian. The second gains priority on the phase change.
 ['折光横斩','line',239,55,44,87,0,'draw','blade'],['星门坠击','target',158,81,62,148,74,'crack','blade'],
 ['炉心重锤','target',139,71,55,90,54,'bash','fire'],['烬火熔环','self',262,93,67,0,24,'pyre','fire'],
 ['猎王冲阵','line',367,47,45,286,16,'rush','gold'],['逐风咆哮','self',211,74,51,31,33,'twirl','gold'],
 ['钻探贯穿','line',304,48,53,184,-26,'guard','ice'],['钴蓝晶柱','target',112,85,49,0,0,'beam','ice'],
 ['翠角挑击','line',206,53,41,110,28,'scythe','jade'],['森庭缚根','target',106,89,61,-28,31,'bind','jade'],
 ['九尾焚扇','self',218,68,49,0,53,'twirl','mage'],['幻火移形','target',124,53,47,217,72,'pyre','blood'],
 ['虚空收束','target',127,68,56,0,34,'drain','void'],['无面断念','line',350,39,43,-44,17,'curse','void'],
 ['黑日破城','line',298,66,47,169,24,'draw','blood'],['终焉陨落','target',172,83,60,182,89,'crack','fire'],
 ['朔白问心','line',253,34,36,174,0,'draw','ice'],['归鞘剑阵','self',196,75,51,-19,44,'scythe','mage'],
 ['逆流长啸','line',445,61,60,131,43,'beam','blade'],['云海倒悬','target',166,88,64,197,97,'drain','ice'],
 ['重轮碾压','line',384,61,53,281,0,'guard','fire'],['日轮共振','self',253,95,68,0,57,'crack','gold'],
 ['千枝穿心','target',120,84,48,0,35,'bind','jade'],['返春汲取','self',237,79,54,30,61,'drain','jade'],
 ['王座审决','line',419,49,49,306,13,'draw','blood'],['蚀日大葬','target',188,94,64,0,81,'curse','void'],
 ['毒刺扇击','line',322,63,38,227,35,'sting','jade'],['雾巢缠足','target',139,98,58,0,14,'bind','jade'],
 ['封棺敕令','target',132,103,54,93,0,'curse','gold'],['百碑震荡','self',250,186,69,0,45,'crack','gold'],
 ['月轨扫掠','line',372,58,47,181,29,'scythe','ice'],['星盘坠火','target',153,93,60,55,49,'pyre','mage'],
 ['撕界俯冲','line',306,71,41,249,75,'swoop','void'],['黑潮牵引','self',273,185,70,0,8,'drain','void']
]
export const denStart=book.length
export const attacks=[...book,...hunts.map(h=>h.attack)].map(([name,aim,width,depth,frames,travel,arc,fx,key])=>({name,aim,width,depth,frames,travel,arc,fx,key}))
export function style(m,map){
 if(m.warden!=null){
  if(m.turn%3===0)return denStart+m.warden
  if(m.turn%3===1)return hunts[m.warden].follow
 }
 if(m.kind!=='gate')return m.breed??({wing:18,shell:19,prism:20})[m.kind]
 const index=m.world!=null?9+m.world:map===9?2+m.skin:map
 return 21+2*index+(m.turn%2)
}
