import {stages} from './game.js'
import {towns,trial} from './realms.js'

// The signal is heard in the same eight places. Its timing and safe
// routes change at each gate, including on repeat visits and treasure rooms.
export const echoes=[
 ['双潮','金纹锁定脚下，离开后别急着折返。','一盏迟到的灯',0,
  '昨夜我收到了你的入港信号。奇怪的是，你的船就停在我身边。把两次钟声叠起来听，第二声里像是有人在喊我的名字。帮我去铸场找一找，那儿还有一台旧收报机。'],
 ['炉脉','两侧炉壁先合拢，再沿中间喷发。','铜壳下的刻痕',1,
  '收报机里塞了一卷铜带，每个孔眼都盖着星港的旧戳。我按着它敲了几下，炉火竟往风哨的方向倒了过去。给你打的这件行装，也用了铜带上的花纹。'],
 ['回风','横风扫过当前一线，再从另一线折返。','风里的脚印',2,
  '营地有两串足迹，一串向东，一串往西。两双靴子的左跟，都缺了同一个角。我认得这双鞋。十七年前，有人穿着它替我们引开了猎团。'],
 ['落晶','晶刺从落脚点沿前进方向依次升起。','末班矿车',1,
  '那班空车终于到站了。车斗里只有一枚压扁的铜哨，还有半张去青叶庭的车票。铜哨内壁刻着八座灯塔，第五座正好落在古鹿的角上。'],
 ['轮枝','藤蔓先缠脚下，随后在两侧扎根。','树心的年轮',3,
  '我把铜哨放在树根底下，听见好多年前的雨声。树心里住着一位摆渡人。他说，他一直替没来得及回家的人记着路。'],
 ['萤火','灵火左右交替，最后在脚下汇合。','第九只纸船',3,
  '孩子们放走了八只纸船，逆流回来一只。船上写着一行小字，等最后一座灯塔亮起，请替我告诉澜音，回家的航线一直都在。'],
 ['折镜','先避开脚下的纵切，再躲横扫。','镜里的人',2,
  '镜子裂开时，我终于看清了那个人。他把自己留在那一夜，替我们一次又一次推开界门。最后一盏灯，要从黑日的影子里点亮。'],
 ['日食','先避开十字金纹，再离开中央落点。','归星',0,
  '我认出了那枚铜哨。以前每次父亲回港，总会隔着雾吹两声。今夜我也吹了两声。星海里，八座灯塔一盏接一盏亮了起来。谢谢你，领航员。']
].map(([name,tip,title,npc,body],map)=>({
 name,tip,title,npc,body,area:map>>1,
 dust:36+6*map,ore:3+(map>>1),bonus:12+map*2,gear:map%2?'echo':undefined
}))

export const echoNumber=j=>j?.progress>=trial&&Number.isInteger(j.echoes)?Math.min(trial,Math.max(0,j.echoes)):0
export const nextBeacon=i=>i>=trial?'八座灯塔已点亮':towns[i>>1].name+' · '+stages[i].name
export function echoLock(players,map){
 if(!Number.isInteger(map)||map<0||map>=trial)return '归星回响仅在八座普通副本入口开放'
 for(const p of players){
  const who=players.length>1?p.name+'需':''
  if(p.progress<trial)return who+'先通关普通「'+stages[trial-1].name+'」'
  if(echoNumber(p)<map)return who+'先完成回响「'+stages[map-1].name+'」'
 }
 return ''
}
export function echoHelp(g){
 if(!g.reprise||g.open)return ''
 const mark=g.runes?.[0]
 if(!mark)return echoes[g.map].tip
 return (mark.dir<0?'面向左':'面向右')+' · '+(mark.ttl<=8?'现在格挡！':'金环合拢时格挡，或离开金纹')
}
