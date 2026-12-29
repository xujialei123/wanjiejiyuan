import {jobs,skills,monsters} from '/config/game.js'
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
 const g=s.game,j=jobs[p.job],boss=g.mobs.find(m=>m.kind==='gate')
 c.fillStyle='#071329cf';c.fillRect(22,20,288,91)
 text(c,'✦  '+p.name+'   /   '+j.name,38,47,18,gold,'left')
 bar(c,40,59,252,13,p.hp/p.max,'#ec5766');bar(c,40,84,252,9,p.mp/100,'#39c9df')
 text(c,p.hp+' / '+p.max,286,71,13,'white','right')
 text(c,j.resource+'  '+p.mp,286,94,12,'white','right')
 let y=138
 for(const q of s.players)if(q.id!==p.id){
  text(c,q.name+(q.online?'':' · 已断开'),40,y,15,'#fff','left')
  bar(c,40,y+8,137,6,q.hp/q.max,'#4de2c4');y+=46
 }
 text(c,'星门试炼　/　0'+(g.wave+1)+'　',1254,46,21,gold,'right','KaiTi')
 text(c,boss?'击败星门守卫':'消灭守军   '+g.mobs.filter(m=>!m.hp).length+' / '+g.mobs.length,1234,75,16,'white','right')
 if(boss){
  text(c,monsters.gate.name+'    '+(boss.phase===1?'Ⅰ':'Ⅱ'),640,47,24,gold,'center','KaiTi')
  bar(c,390,60,500,13,boss.hp/boss.max,'#dc4357')
  bar(c,390,81,500,5,boss.poise/monsters.gate.poise,'#edc269')
  text(c,boss.break?'破韧！集中攻击':boss.phase===2?'狂暴 · 留意震地':'击破金色韧性条',640,111,15,gold)
 }
 const shade=c.createLinearGradient(0,565,0,720)
 shade.addColorStop(0,'#03081b00');shade.addColorStop(1,'#03081bf9');c.fillStyle=shade;c.fillRect(0,565,1280,155)
 text(c,'W A S D　移动换线　　 空格　跳跃',36,674,16,'#e1ebff','left')
 text(c,'红色预警区可跳避　 ·　 Esc  离开',1240,674,15,'#e1ebff','right')
 const cards=j.skills.map(k=>skills[k]).concat({name:'闪避',cost:0,cd:52})
 cards.forEach((v,i)=>{
  const x=430+i*111,cool=i===3?p.dodge:p.cd[i],low=p.mp<v.cost
  c.fillStyle='#0a1a34ee';c.fillRect(x,617,98,80)
  c.strokeStyle=cool||low?'#8590ab':gold;c.strokeRect(x,617,98,80)
  c.fillStyle=cool?'#495a7bba':'#1f476287'
  c.fillRect(x,617,98,cool?80*cool/v.cd:31)
  text(c,cool?(Math.ceil(cool/6)/10).toFixed(1):['J','K','L','Shift'][i],x+49,640,20,cool?'white':gold,'center','Georgia')
  text(c,v.name,x+49,670,18,low?'#abb5cb':'white')
  text(c,i===0?'回复 +14':i===3?'短暂无敌':'消耗 '+v.cost,x+49,689,12,low?'#ff8b89':j.color)
 })
 if(!p.hp)text(c,'已倒下　·　等待队友完成试炼',640,260,26,gold)
}
