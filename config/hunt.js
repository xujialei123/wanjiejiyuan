// Indexed by the eight field zones. Each den contains one named guardian.
// The signature wind-up and the follow-up are both server-controlled.
export const denChance=.2,denLimit=6
export const hunts=[
 ['沉锚卫·沉舟',16,'断缆航铃','poise',13,'破韧 +13%',0x68e8ff,0,
  ['拖锚截流','line',322,56,52,224,14,'bash','ice']],
 ['雾缚女王·结丝',4,'白雾留痕','haste',6,'冷却 −6%',0xc7abff,2,
  ['织雾锁足','target',96,77,49,-54,22,'bind','mage']],
 ['矿心兽·熔鬃',13,'井底余温','atk',8,'攻击 +8%',0xff9842,3,
  ['熔轨突钻','line',348,49,56,271,-31,'crack','fire']],
 ['守冢司·无言',14,'无字誓简','star',5,'星能获取 +5',0xebbf75,10,
  ['缄口祭','target',117,90,54,0,45,'curse','gold']],
 ['碧镰·听泉',6,'泉眼新芽','life',52,'生命 +52',0x80e98d,7,
  ['千叶返刃','self',162,96,44,37,48,'twirl','jade']],
 ['月轮剑侍·弦',11,'迟月刻盘','poise',16,'破韧 +16%',0xaba7ff,8,
  ['回声拔刀','line',295,44,39,212,7,'draw','mage']],
 ['哨塔翼将·陨',15,'逆风哨笛','haste',7,'冷却 −7%',0xff6fa2,12,
  ['裂空掠袭','line',372,53,48,291,70,'swoop','blood']],
 ['狱犬长·蚀冠',17,'焚尽之冠','atk',9,'攻击 +9%',0xff5532,15,
  ['烬冠噬魂','self',176,132,59,12,56,'drain','void']]
].map(([name,breed,prize,stat,amount,bonus,color,follow,attack],zone)=>({
 name,breed,prize,stat,amount,bonus,color,follow,attack,zone,slot:10+zone%2
}))
export function huntingMark(bag){
 let bits=0
 for(const x of bag.items){
  if(x?.hunt!=null&&bag.worn[x.slot]===x.uid)bits|=1<<x.hunt
 }
 return bits<<20
}
