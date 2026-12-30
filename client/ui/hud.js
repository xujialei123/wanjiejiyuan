import {echoHelp,echoes} from '/config/reprise.js'
import {fieldName,fieldHelp} from './frontier.js'
import {attacks} from '/config/foes.js'
import {instruction} from '../../core/realm.js'
import {stages,branches,finisher,jobs,skills,monsters,routes,barSkills} from '/config/game.js'
export function text(c,s,x,y,n=16,color='#fff',align='center',family='Microsoft YaHei'){
 c.save();c.fillStyle=color;c.textAlign=align;c.font='bold '+n+'px '+family
 c.shadowColor='#03081f';c.shadowBlur=5;c.shadowOffsetY=2;c.fillText(s,x,y);c.restore()
}
const gold='#ffe0a6'
export function bar(c,x,y,width,h,fraction,color){
 c.fillStyle='#061127d9';c.fillRect(x-2,y-2,width+4,h+4)
 c.fillStyle=color;c.fillRect(x,y,width*Math.min(1,Math.max(0,fraction)),h)
 c.fillStyle='#ffffff55';c.fillRect(x,y,width*fraction,2)
}
export function hud(c,s,p){
 if(document.body.classList.contains('touch')){
  if(p.cast&&skills[p.cast.id].charge&&p.cast.t===11){
   text(c,'蓄力 '+Math.round(100*p.cast.charge/skills[p.cast.id].charge)+'%',640,215,32,gold)
   bar(c,530,233,220,10,p.cast.charge/skills[p.cast.id].charge,'#ffb84c')
  }
  return
 }
 const g=s.game,j=jobs[p.job],boss=g.mobs.find(m=>m.kind==='gate')
 c.fillStyle='#071329cf';c.fillRect(22,20,288,91)
 text(c,'✦  '+p.name+'   /   '+(routes[p.route]?.name||j.name),38,47,18,gold,'left')
 bar(c,40,59,252,13,p.hp/p.max,'#ec5766');bar(c,40,84,252,9,p.mp/100,'#39c9df')
 text(c,p.hp+' / '+p.max,286,71,13,'white','right')
 text(c,(p.ward?'盾 '+p.ward+'   ':'')+(p.job==='tech'?'热量 '+p.heat+'   ':'')+j.resource+'  '+p.mp,286,94,12,'white','right')
 let y=138
 for(const q of s.players)if(q.id!==p.id&&(!g.wild||q.band===p.band)){
  text(c,q.name+(q.online?'':' · 已断开'),40,y,15,'#fff','left')
  bar(c,40,y+8,137,6,q.hp/q.max,'#4de2c4');y+=46
 }
 if(g.training){
  const base=p.job==='blade'
  text(c,'星港练习场',1240,47,24,gold,'right','KaiTi')
  text(c,'T  盾反训练　·　R  重置',1240,75,15,'#fff','right')
  c.fillStyle='#061631cc';c.fillRect(340,20,600,94)
  text(c,'0  基础　　 1  '+routes[branches(p.job)[0]].name+'　　 2  '+routes[branches(p.job)[1]].name,640,47,18,gold)
  text(c,g.spar?'盾反 '+g.parries+' 次　·　'+(p.reversal?'现在按 J 追击！':g.mobs[0]?.warn?.t<=10?'现在按 F！':'面向敌人，等它挥击再按 F'):p.riposte?'极限闪避 · J 反击':(p.star===100&&!p.route?'星能已满 · 按 V 释放'+skills[finisher(p)].name+'　｜　':'')+(routes[p.route]?.tip||j.tip||(base?'K → 空格 → 空中 J → L 坠星斩':'K 冻结敌人后，按 L 引爆冰印。')),640,75,15)
  text(c,(routes[p.route]?.passive||'按数字键试用转职')+'　　 总伤害 '+p.damage+'　　 最高连击 '+p.best,640,100,14,'#9bfbf2')
 }else{
  text(c,g.wild?'野外讨伐　'+p.kills:g.reprise?'回响 · '+echoes[g.map].name+'　/　0'+(g.wave+1):stages[g.map||0].name+'　/　0'+(g.wave+1)+'　',1254,46,21,gold,'right','KaiTi')
  text(c,echoHelp(g)||(g.wild?fieldHelp(p):g.map===8?instruction(g,p):boss?stages[g.map].tip:'消灭守军   '+g.mobs.filter(m=>!m.hp).length+' / '+g.mobs.length),1234,75,16,'white','right')
 }
 if(p.hits>1){
  text(c,p.hits+'  HIT',1234,153,34,gold,'right','Georgia')
  bar(c,1118,164,116,3,p.comboWindow/80,'#ffd688')
 }
 if(p.cast&&skills[p.cast.id].charge&&p.cast.t===11){
  text(c,p.cast.charge===skills[p.cast.id].charge?'满蓄 · '+skills[p.cast.id].name:'蓄力中',640,531,20,gold)
  bar(c,545,543,190,7,p.cast.charge/skills[p.cast.id].charge,'#ffb84c')
 }
 if(boss){
  text(c,(g.wild?fieldName(g):stages[g.map||0].boss)+'    '+(boss.phase===1?'Ⅰ':'Ⅱ'),640,47,24,gold,'center','KaiTi')
  bar(c,390,60,500,13,boss.hp/boss.max,'#dc4357')
  bar(c,390,81,500,5,boss.poise/(boss.maxPoise||monsters.gate.poise),'#edc269')
  text(c,boss.break?'破韧！集中攻击':attacks[boss.warn?.id]?.name||(boss.phase===2?'狂暴 · 注意预警':'击破金色韧性条'),640,111,15,gold)
 }
 const shade=c.createLinearGradient(0,565,0,720)
 shade.addColorStop(0,'#03081b00');shade.addColorStop(1,'#03081bf9');c.fillStyle=shade;c.fillRect(0,565,1280,155)
 text(c,g.wild?'W A S D　自由移动　 空格　跳跃':'W A S D　移动换线　　 空格　跳跃',36,674,16,'#e1ebff','left')
 text(c,p.brace?'正面守势':p.guardCD?'格挡恢复 '+(p.guardCD/60).toFixed(1)+' 秒':'F  格挡 · 迎击瞬间盾反',36,640,16,p.brace?'#ffe890':'#9febff','left')
 text(c,g.training?'练习模式　 ·　 不消耗装备':p.route?'X / C  专属技　 ·　 Esc  离开':'红色预警区可跳避　 ·　 Esc  离开',1240,674,15,'#e1ebff','right')
 const ready=p.star>=100
 text(c,p.reversal?'精准盾反  ·  J 追击 ×1.5':p.riposte?'极限闪避  ·  J 反击':'V   '+skills[finisher(p)].name+'   '+(ready?'就绪':p.star+'%'),640,581,17,p.riposte?'#85fffb':ready?gold:'#f4dcff')
 bar(c,497,592,286,4,p.star/100,ready?'#ffe89a':'#ab83ff')
 const cards=barSkills(p).map(k=>skills[k]).concat({name:'闪避',cost:0,cd:52})
 cards.forEach((v,i)=>{
  const dodge=i===cards.length-1
  const cost=Math.ceil(v.cost*(p.gear?.sets?.[1]>=4?.8:1))
  const x=591+(i-(cards.length-1)/2)*104,cool=dodge?p.dodge:p.cd[i],low=p.mp<cost
  c.fillStyle='#0a1a34ee';c.fillRect(x,617,98,80)
  c.strokeStyle=cool||low?'#8590ab':gold;c.strokeRect(x,617,98,80)
  c.fillStyle=cool?'#495a7bba':'#1f476287'
  c.fillRect(x,617,98,cool?80*cool/v.cd:31)
  text(c,cool?(Math.ceil(cool/6)/10).toFixed(1):dodge?'Shift':'JKLXC'[i],x+49,640,20,cool?'white':gold,'center','Georgia')
  text(c,i===0&&p.riposte?'反击':i===2&&p.job==='blade'&&p.h?'坠星斩':v.name,x+49,670,18,low?'#abb5cb':'white')
  text(c,i===0?'回复 +14':dodge?'短暂无敌':(v.styleName?v.styleName+' · ':'消耗 ')+cost,x+49,689,12,low?'#ff8b89':j.color)
 })
 if(!p.hp)text(c,'已倒下　·　等待队友完成试炼',640,260,26,gold)
}
