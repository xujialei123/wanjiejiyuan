import {paths,incidents,breeds} from '/config/expedition.js'
import {text} from '../ui/hud.js'
import {star,glow,seal} from './astral.js'
const {sin,cos,PI}=Math
export function monsterSprite(c,art,m,now){
 const k=m.breed%9,img=m.breed<9?art.wanderers:art.nightmares
 if(!img.naturalWidth)return false
 const w=img.naturalWidth/3,size=m.elite?192:147
 const ai=breeds[m.breed].ai
 const air=ai==='orb'||ai==='fly',wave=now*.008+m.breed
 if(air)c.translate(0,-17+sin(wave)*13)
 if(m.elite)glow(c,0,-70,147,122,'gold',.63)
 if(m.warn&&ai==='orb')seal(c,-41,-117,34,'void',now*.007)
 if(m.warn&&ai==='rush')c.translate(13*sin(PI*m.warn.t/m.warn.total),3)
 if(m.jog&&!air){c.translate(0,-6*Math.abs(sin(wave*2.7)));c.rotate(.057*cos(wave*2.7))}
 const row=Math.floor(k/3)
 const top=[0,.97,1.98][row],height=[.96,1,.999][row]
 c.drawImage(img,k%3*w+1,w*top,w-2,w*height,-size*.5,-size*.91,size,size*height)
 return true
}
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
 const msg=g.open?(p.id===g.exit?'向右前进  ▸  '+(clue||(g.secret?'已获星藏印与 32 星砂':'进入下一间')):'跟随带队成员进入下一间'):g.secret?'消灭守卫，夺回星藏印':event?event[0]+'　'+event[1]:clue
 if(elapsed<12){
  c.fillStyle='rgba(4,12,34,'+(1-elapsed/12)+')';c.fillRect(0,0,1280,720)
 }
 if(!g.open&&elapsed>176)return
 const mobile=document.body.classList.contains('touch')
 const y=mobile?206:151
 const line=(g.secret?'隐藏房间':(g.wave===2?'首领':g.wave===1?'精英':'探索')+'  '+(g.wave+1)+' / 3')+'　'+name
 c.fillStyle='#07152cde';c.fillRect(398,y-31,484,msg?77:43)
 c.fillStyle=g.open?'#8cf8ff':'#f3d288';c.fillRect(398,y-31,484,2)
 text(c,line,640,y,24,'#ffde92')
 if(msg)text(c,msg,640,y+33,21,g.open?'#a1fff1':event?.[2]||'#e4edff')
}
