import {skills} from '/config/game.js'
import {text} from './ui/hud.js'
import {tone} from './audio/sound.js'
let effects=[],shake=0
export function clearFx(){effects=[];shake=0}
export function events(list,id){
 for(const e of list){
  tone(e.type)
  if(e.by===id)shake=e.type==='hurt'?8:4
  effects.push({...e,born:performance.now()})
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
   if(t<.42&&(k==='frost'||k==='flare'||k==='swing')){
    const u=t/.42,r=s?.reach||122
    c.scale(e.face||1,1);c.globalAlpha=1-u
    const color=k==='flare'?'#ff8b3c':s?'#64eeff':'#ff4141'
    c.shadowColor=color;c.shadowBlur=14
    if(k==='frost'||k==='flare'){
     for(let i=0;i<8;i++){
      const x=r*(i+.4)/8,h=125*Math.sin(i+u)**2+36
      c.fillStyle=color;c.beginPath();c.moveTo(x-25,78);c.lineTo(x+21,78);c.lineTo(x+42,75-h);c.fill()
     }
    }else{
     c.scale(1,.66);c.rotate(k==='rise'?.9-u*2:-1.1+u*2)
     for(const [w,col] of [[17,color],[5,'#fff']]){
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r*(.77+.2*u),-1.1,1.1);c.stroke()
     }
    }
   }
  }else{
   const col=k==='hurt'?'#ff7669':k==='hit'?'#fff':'#ffe086'
   c.globalAlpha=Math.min(1,(1-t)*2)
   if(e.value||k==='death'){
    for(let i=0;i<12;i++){
     const a=i*2.4,r=t*(70+(i%4)*67)
     c.fillStyle=i%2?col:'#ffd78a';c.fillRect(Math.sin(a)*r,Math.cos(a)*r+t*t*110,6*(1-t),4*(1-t))
    }
   }
   if(k!=='death')text(c,(k==='hit'||k==='hurt'?'':k+' ')+(e.value||''),e.n*19%57-28,-48-88*t,26+7*(1-t),col)
  }
  c.restore()
 }
}
