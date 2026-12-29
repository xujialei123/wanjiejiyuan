import {chapters,signKey} from '/config/voyage.js'
import {paths,incidents} from '/config/expedition.js'
import {text} from '../ui/hud.js'
import {star,glow,seal} from './astral.js'
const {sin,cos,PI}=Math
function arch(c,x,z,lit,key,now){
 c.save();c.translate(x,z)
 c.fillStyle='#061023a0';c.beginPath();c.ellipse(0,0,105,19,0,0,7);c.fill()
 if(lit){
  glow(c,0,-92,95,156,key,.75)
  seal(c,0,-94,72,key,now*.0008)
  for(let i=0;i<8;i++)star(c,57*sin(i*7+now*.002),-((i*27+now*.06)%202),5+i%4,key,i+now*.001)
 }
 for(const s of [-1,1]){
  c.save();c.scale(s,1);c.fillStyle='#102039';c.strokeStyle=lit?'#ffe9ae':'#817c84';c.lineWidth=3
  c.beginPath();c.moveTo(73,0);c.lineTo(99,0);c.lineTo(87,-136);c.lineTo(109,-191);c.lineTo(0,-235);c.lineTo(0,-211);c.lineTo(69,-165);c.closePath();c.fill();c.stroke()
  c.fillStyle=lit?'#8cf8ff':'#876673';c.fillRect(83,-130,4,112)
  c.restore()
 }
 star(c,0,-223,24,lit?key:'blood',now*.001)
 c.restore()
}
export function contents(c,g,time,camera){
 if(!g.room)return
 if(g.wave<2&&camera>265){
  arch(c,1717,485,g.open,'blade',time)
  text(c,g.open?'前往下一区域':'封锁中',1717,233,20,g.open?'#9ffff8':'#ffb4a1')
 }
 const b=g.chime
 if(b&&g.wave===1&&!g.secret){
  const k=g.map>>1,key=signKey[k],u=(g.tick-(b.at||0))/60
  c.save();c.translate(b.x,480+b.z)
  if(b.hp){
   seal(c,0,0,62,key,time*.001,.27)
   c.translate(0,-60+6*sin(time*.004))
   glow(c,0,0,68,79,key)
   c.rotate(.17*sin(time*.005));c.fillStyle='#774526';c.strokeStyle='#ffde88';c.lineWidth=3
   c.beginPath();c.moveTo(-32,14);c.bezierCurveTo(-11,6,-34,-38,0,-41);c.bezierCurveTo(34,-38,11,6,32,14);c.closePath();c.fill();c.stroke()
   star(c,0,19,10,key,time*.004);star(c,0,-13,15,'gold',0)
   c.rotate(-.17*sin(time*.005))
   text(c,chapters[k].prop+'  '+('◆'.repeat(b.hp)),0,-64,21,'#ffe899')
  }else if(u<3){
   c.globalAlpha=Math.min(1,3-u)
   for(let i=0;i<4;i++)seal(c,0,0,20+((u+i*.45)%2)*107,key,u*.5,.34)
   for(let i=0;i<17;i++)star(c,115*sin(i*8+u),-((u*152+i*55)%348),7,key,u+i)
  }
  c.restore()
 }
 const a=g.crystal
 if(a){
  const x=a.x,y=480+a.z
  if(a.hp){
   c.save();c.translate(x,y)
   seal(c,0,0,57,'mage',time*.001,.29)
   c.translate(0,-54+sin(time*.003)*7)
   glow(c,0,0,61,83,'void')
   c.fillStyle='#663ab9';c.strokeStyle='#ffdcff';c.lineWidth=2.5
   c.beginPath();c.moveTo(0,-51);c.lineTo(26,-8);c.lineTo(0,41);c.lineTo(-26,-8);c.closePath();c.fill();c.stroke()
   c.fillStyle='#dea4ff';c.beginPath();c.moveTo(0,-44);c.lineTo(-18,-8);c.lineTo(4,21);c.fill()
   star(c,0,-4,15,'gold',time*.003)
   text(c,'封印  '+('◆'.repeat(a.hp)),0,-68,19,'#ffecff')
   c.restore()
  }else{
   arch(c,x,y,g.open,'mage',time)
   text(c,'隐星宝库',x,y-243,20,'#ebc4ff')
  }
 }
}
export function roomNotice(c,g,p){
 if(!g.room)return
 const name=g.secret?'隐星宝库':paths[g.map][g.wave],elapsed=g.tick-g.since
 const event=incidents[g.event]
 const clue=g.crystal?(g.crystal.hp?'上路击碎紫晶可探索密室':'走入上路紫门探索密室'):''
 const bell=g.wave===1&&!g.secret&&g.chime
 const line2=bell?(bell.hp?'下路击响'+chapters[g.map>>1].prop+' · 全队加盾':g.tick-bell.at<167?chapters[g.map>>1].rescue:''):''
 const msg=(line2&&(!g.open||!bell.hp)?line2:'')|| (g.open?(p.id===g.exit?'向右前进  ▸  '+(clue||(g.secret?'已获星藏印与 32 星砂':'进入下一间')):'跟随带队成员进入下一间'):g.secret?'消灭守卫，夺回星藏印':event?event[0]+'　'+event[1]:clue)
 if(elapsed<12){
  c.fillStyle='rgba(4,12,34,'+(1-elapsed/12)+')';c.fillRect(0,0,1280,720)
 }
 if(!g.open&&elapsed>176&&!(line2&&!bell.hp))return
 const mobile=document.body.classList.contains('touch')
 const y=mobile?206:151
 const line=(g.secret?'隐藏房间':(g.wave===2?'首领':g.wave===1?'精英':'探索')+'  '+(g.wave+1)+' / 3')+'　'+name
 c.fillStyle='#07152cde';c.fillRect(372,y-31,536,msg?77:43)
 c.fillStyle=g.open?'#8cf8ff':'#f3d288';c.fillRect(372,y-31,536,2)
 text(c,line,640,y,24,'#ffde92')
 if(msg)text(c,msg,640,y+33,msg.length>24?17:20,g.open?'#a1fff1':event?.[2]||'#e4edff')
}
