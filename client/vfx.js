import {skills} from '/config/game.js'
import {text} from './ui/hud.js'
import {tone} from './audio/sound.js'
let effects=[],shake=0
function burst(c,e,u){
 const k=e.type,ice=k==='frost'||k==='storm'&&e.value===1
 const reach=skills[k].reach
 c.scale(e.face,1)
 c.globalCompositeOperation='lighter'
 c.globalAlpha*=Math.sin(Math.PI*u)**.7
 if(k==='vortex'){
  c.translate(212,55)
  const impact=e.value===2
  c.save();c.scale(1,.34)
  for(let i=0;i<5;i++){
   c.rotate(u*2.7+i)
   c.strokeStyle=['#a980ff','#7c58fd','#ffc5ff'][i%3]
   c.lineWidth=i===0?6:1.6
   c.beginPath();c.arc(0,0,(impact?u:1-u)*110+38,i,i+4.9);c.stroke()
  }
  c.restore()
  if(impact){
   const y=-420*Math.max(0,1-3*u)
   c.fillStyle='#b05afc73';c.beginPath();c.moveTo(-70,y);c.lineTo(0,-510);c.lineTo(70,y);c.fill()
   c.fillStyle='#f9deff';c.beginPath();c.moveTo(0,y);c.lineTo(-27,y-52);c.lineTo(0,y-248);c.lineTo(27,y-52);c.fill()
  }
  return
 }
 const heavy=k==='crush'
 const count=heavy?9:13
 for(let i=0;i<count;i++){
  const t=Math.max(0,Math.min(1,(u-i*.019)*1.35)),x=reach*(i+.33)/count
  const h=(heavy?92:143)*(1.2+.45*Math.sin(i*17.2))*Math.sin(Math.PI*t)**.54
  const w=h*.17
  if(!h)continue
  c.save();c.translate(x,76+(i%3-1)*11);c.rotate(.19*Math.sin(i*4)+.22)
  const grad=c.createLinearGradient(0,0,0,-h)
  grad.addColorStop(0,ice?'#2aa6ff':'#ff6238')
  grad.addColorStop(1,ice?'#6ae5ff70':'#f8310810')
  c.fillStyle=grad;c.beginPath();c.moveTo(-w,0)
  if(ice||heavy){c.lineTo(-w*.8,-h*.46);c.lineTo(w*.44,-h);c.lineTo(w,-h*.38)}
  else{c.bezierCurveTo(-w*2,-h*.6,w*1.6,-h*.53,-w*.35,-h);c.quadraticCurveTo(w*1.8,-h*.56,w,-h*.27)}
  c.lineTo(w,0);c.fill()
  c.fillStyle=ice?'#b9ffffb8':'#ffd070b8';c.beginPath();c.moveTo(-w*.74,-3);c.lineTo(0,-h*.78);c.lineTo(w*.23,0);c.fill()
  c.restore()
 }
}
function sparks(c,t,red,seed){
 c.save();c.globalCompositeOperation='lighter'
 for(let i=0;i<14;i++){
  const a=i*2.4+seed,r=t*(70+(i%4)*67)
  c.save();c.rotate(a);c.translate(r,0)
  c.fillStyle=red?'#ff7854':i%2?'#fff5cd':'#75eaff'
  c.beginPath();c.moveTo(26*(1-t),0);c.lineTo(-5,2*(1-t));c.lineTo(-11,0);c.lineTo(-5,-2*(1-t));c.fill()
  c.restore()
 }
 c.restore()
}
export function clearFx(){effects=[];shake=0}
export function events(list,id){
 for(const e of list){
  tone(e.type)
  if(e.by===id&&['hit','hurt','融爆'].includes(e.type))shake=e.type==='hurt'?8:4
  effects.push({...e,mine:id===e.by,born:performance.now()})
 }
 effects=effects.slice(-65)
}
export function tremor(){shake*=.76;return (Math.random()-.5)*shake}
export function paintFx(c,time){
 effects=effects.filter(e=>time-e.born<780)
 for(const e of effects){
  const t=Math.max(0,(time-e.born)/780),k=e.type,s=skills[k]
  c.save();c.translate(e.x,480+e.z-e.h-73)
  if(s||k==='swing'){
   if(t<.67&&['crush','storm','frost','flare','vortex'].includes(k))burst(c,e,t/.67)
   if(k==='swing'&&t<.32){
    c.globalAlpha=1-t/.32;c.strokeStyle='#ffae87';c.lineWidth=7*(1-t/.32)
    c.beginPath();c.ellipse(0,52,59+220*t,21+t*50,0,0,6.29);c.stroke()
   }
  }else{
   const col=k==='hurt'?'#ff7669':k==='hit'?'#fff':'#ffe086'
   c.globalAlpha=Math.min(1,(1-t)*2)
   if(e.value||k==='death'){
    sparks(c,t,k==='hurt',e.n)
   }
   if(!e.mine&&k==='hit'){c.restore();continue}
   if(k!=='death')text(c,(k==='hit'||k==='hurt'?'':k+' ')+(e.value||''),e.n*39%92-46,-26-133*t-(e.n%3)*15,23+7*(1-t),col)
  }
  c.restore()
 }
}
