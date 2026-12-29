import {pose,skeleton} from './rig.js'
import {skills} from '/config/game.js'
function ribbon(c,points,width,color){
 c.beginPath()
 for(const q of points)c.lineTo(...q.tip)
 for(const q of points.slice().reverse()){
  const [x,y]=q.tip,k=q.fade*width
  c.lineTo(x+(q.arm[2][0]-x)*k,y+(q.arm[2][1]-y)*k)
 }
 c.closePath();c.fillStyle=color;c.fill()
}
export function trail(c,p,r){
 if(!p.cast)return
 const {t,id}=p.cast,s=skills[id]
 if(r.mage){
  const [x,y]=r.tip,level=Math.min(1,t/s.frames[0])
  if(t>s.frames.at(-1)+5)return
  c.save();c.translate(x,y);c.rotate(t*.14);c.scale(.48+level*.52,.48+level*.52)
  c.globalCompositeOperation='lighter'
  c.lineWidth=1.5;c.strokeStyle=id==='flare'?'#ff8b38':id==='frost'?'#42dfff':'#c488ff'
  for(let i=0;i<2;i++){
   c.beginPath();c.arc(0,0,20+i*6,0,6.29);c.stroke()
   c.rotate(Math.PI*.25);c.strokeRect(-14,-14,28,28)
  }
  c.restore();return
 }
 if(s.charge&&p.cast.charge&&t===s.hold){
  c.save();c.translate(...r.arm[2]);c.rotate(r.clock*.11)
  const amount=p.cast.charge/s.charge
  c.strokeStyle='#ffe0a2';c.lineWidth=3;c.beginPath();c.arc(0,0,24,0,Math.PI*2*amount);c.stroke()
  c.restore()
 }
 const dt=t-s.frames.reduce((a,b)=>Math.abs(t-a)<Math.abs(t-b)?a:b)
 if(dt< -2||dt>6)return
 c.save();c.globalAlpha*=Math.min(1,(6-dt)/4)
 c.globalCompositeOperation='lighter'
 if(r.clip==='thrust'){
  c.translate(...r.tip)
  for(const z of [-1,1]){
   c.fillStyle='#98edff';c.beginPath();c.moveTo(20,0);c.lineTo(-115,z*15);c.lineTo(-47,z*3);c.fill()
  }
 }else{
  const path=[]
  for(let i=0;i<=12;i++){
   const tt=t-(12-i)*.32
   if(tt<0)continue
   const player={...p,cast:{...p.cast,t:tt}}
   const q=skeleton(player,pose(player,r.clock))
   q.fade=Math.sin(Math.PI*i/14);path.push(q)
  }
  ribbon(c,path,.76,p.route==='heavy'?'#ff53087c':p.route==='twin'?'#991bff7d':'#006dfa70')
  ribbon(c,path,.36,p.route==='heavy'?'#ffb44caa':'#24c7ffa0')
  ribbon(c,path,.064,'#eeffff')
 }
 c.restore()
}
