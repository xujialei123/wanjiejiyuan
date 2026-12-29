import {attacks} from '/config/foes.js'
import {cut,glow,palette,shards,star,seal,crescent,clamp} from './astral.js'
const {sin,cos,PI}=Math
export function hostile(c,e,u,low){
 const s=attacks[e.move]
 if(!s||u>.81)return
 const v=u/.81,a=1-(1-v)**3,[ink,mid,hi]=palette[s.key],r=e.rx
 c.save();c.scale(e.face,1)
 c.globalAlpha*=1-v*v
 if(['arrow','leaf','beam','curse','drain'].includes(s.fx)){
  if(s.aim==='target'){
   seal(c,0,66,r*a,s.key,a*1.6,.38)
   cut(c,0,-55,218,PI*.5,s.key,1.35*(1-v))
   for(let i=0;i<5;i++){
    const f=i*2.39+v*5
    star(c,cos(f)*r*(1-v),46-v*151+sin(f)*24,7,s.key,f)
   }
  }else{
   const n=s.fx==='leaf'?3:1
   for(let i=0;i<n;i++)cut(c,0,(i-1)*11,r*(.65+.55*a),(i-(n-1)*.5)*.11,s.key,(s.fx==='beam'?1.66:.73)*(1-v))
   star(c,r*(2*a-1),-10,32*(1-v),s.key,-v*3)
  }
 }else if(['draw','bite','sting','scythe','swoop','rush'].includes(s.fx)){
  const n=s.fx==='bite'?3:s.fx==='scythe'?2:1
  for(let i=0;i<n;i++)crescent(c,0,i*27-24,r*1.22,54+i*11,(i%2?-1:1)*(.95-a*.72),s.key,!!(i%2))
  cut(c,r*.21,4,r*1.38,-.17,s.key,.68*(1-v))
 }else{
  c.translate(0,68)
  seal(c,0,0,r*(.24+.88*a),s.key,a*.8,.31)
  if(s.fx==='twirl'||s.fx==='mend'){
   for(let i=0;i<3;i++)crescent(c,0,-21-i*27,r*a,48,.21*sin(i*3+v*8),s.key,!!(i%2))
  }else for(let i=0;i<(low?5:9);i++){
   const h=sin(clamp((v-i*.017)*1.24)*PI)*(82+85*cos(i*4)**2),x=(i/(low?4:8)-.5)*r*1.94
   c.fillStyle=ink;c.beginPath();c.moveTo(x-16,0);c.lineTo(x+h*.26,-h);c.lineTo(x+18,0);c.fill()
   c.fillStyle=i%3?mid:hi;c.beginPath();c.moveTo(x,0);c.lineTo(x+h*.26,-h);c.lineTo(x+15,0);c.fill()
  }
 }
 if(!low)shards(c,v,s.key,e.move,13,.83)
 c.restore()
}
// Filaments have distinct velocities, then bend and scatter on the last hit.
export function wake(c,s,e,u,key,low){
 if(!s.cost&&!s.ultimate)return
 const last=e.value===s.frames.length-1,hero=s.ultimate&&last
 if(!last||low&&!hero)return
 const [ink,mid,hi]=palette[key]
 const x=s.pull||s.reach*.57,reach=Math.min(275,s.reach*.57)
 c.save();c.translate(x,-28);c.globalAlpha*=(1-u)**.75
 if(hero){
  const k=clamp(u*3.1)
  glow(c,0,0,270,265,key,(1-k)*.64)
  for(const dir of [-1,1]){
   c.save();c.scale(dir,1)
   for(let j=0;j<4;j++){
    const h=(46+j*27)*k,w=reach*(.45+.26*j)*(1-.24*u)
    c.beginPath();c.moveTo(-2,58)
    c.bezierCurveTo(w*.37,15,w*.7,-h*.64,w+40,-h)
    c.quadraticCurveTo(w*.63,-h*.3,w*.47,2)
    c.quadraticCurveTo(w*.44,2,0,63)
    c.fillStyle=j%2?mid+'61':hi+'87';c.fill()
   }
   c.restore()
  }
 }
 for(let i=0;i<(low?4:hero?17:7);i++){
  const step=clamp((u-i*.006)*1.23),a=i*2.399+e.n*.73+step*1.38
  const rad=reach*(hero?.49:.27)*(1+sin(i*1.91)*.43)*Math.sqrt(step)
  const X=cos(a)*rad*1.51,Y=sin(a)*rad*.7+36-step*(hero?179:80)
  c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo(X+Y*.23,Y+27,X*.55,Y+rad*.55)
  c.strokeStyle=i%3?mid+'bc':hi;c.lineWidth=(1-step)*2.1+.1;c.stroke()
  if(!low&&i%3===0)star(c,X,Y,11*sin(PI*step),key,a)
 }
 c.restore()
}
