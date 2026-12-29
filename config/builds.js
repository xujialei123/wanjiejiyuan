// Three exclusive stances per path, keyed by the equipped set family.
export const builds={
 blade:[['裂空','rise','shock'],['流锋','chain','wind'],['铁衣','stab','shield']],
 heavy:[['崩山','crush','quake'],['回岚','rise','wind'],['镇岳','crush','fort']],
 twin:[['落樱','dance','shock'],['飞燕','chain','flash'],['镜花','dance','drain']],
 mage:[['焰潮','burn','shock'],['星轨','spark','wind'],['霜衣','ice','shield']],
 ruin:[['熔星','melt','quake'],['余烬','burn','flash'],['霜焰','melt','fort']],
 orbit:[['潮汐','vortex','shock'],['连星','spark','flash'],['星幕','vortex','heal']],
 tech:[['扩散','vent','shock'],['快装','shot','wind'],['堡垒','pet','shield']],
 cannon:[['裂核','rail','quake'],['蓄能','vent','heat'],['反冲','rail','fort']],
 legion:[['集火','pet','shock'],['蜂群','pet','wind'],['战地','pet','heal']],
 soul:[['灵火','pet','shock'],['唤风','sigil','wind'],['同命','pet','heal']],
 union:[['撕裂','claw','quake'],['共舞','claw','flash'],['血契','claw','drain']],
 flock:[['兽潮','pack','shock'],['野性','pet','flash'],['林佑','pack','fort']],
 shade:[['血月','pop','shock'],['疾行','mark','wind'],['暮影','pop','drain']],
 nightblade:[['断影','back','quake'],['残月','ambit','flash'],['夜饮','back','drain']],
 trapper:[['连弩','quarrel','shock'],['罗网','pet','wind'],['雪猎','ice','fort']],
 saint:[['震荡','judgment','shock'],['晨光','hammer','wind'],['圣约','bless','fort']],
 guard:[['盾击','aegis','quake'],['回响','ward','flash'],['长城','ward','fort']],
 priest:[['星罚','pet','shock'],['祈愿','bless','wind'],['春晖','pet','heal']]
}
export const when={chain:'连击第 3 击起',burn:'火术命中',ice:'冰冻命中',melt:'融爆',vent:'消耗热量的攻击命中',pet:'召唤物命中',pop:'破印',mark:'施加印记',back:'背击',ward:'持盾命中'}
export const effects={shock:'220 范围追击 36',quake:'追击 70，削韧 45',wind:'技能冷却减 0.8 秒',flash:'回复 18 星能',heat:'回收 38 热量',shield:'获得 38 护盾',fort:'附近全队加 24 护盾',heal:'附近全队回复 16 生命',drain:'追击 24，回复 20 生命'}
export const internal=108
