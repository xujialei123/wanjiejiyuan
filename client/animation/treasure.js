import {qualities,colors} from '/config/armory.js'
import {clamp,glow,star,seal,shards,cut} from './astral.js'
import {loadArt} from './actors.js'
import {text} from '../ui/hud.js'
const bladekey={blade:0,mage:1,soul:2,tech:3,shade:4,saint:5}
const cells=[0,6,7,8,9,10,11,12,13,13,14,15]
const engraving=['heavy','twin','ruin','orbit','flock','union','legion','cannon','nightblade','trapper','guard','priest']
function special(x){
 const key=x.group==='专属'&&x.id?.startsWith('r')?x.id.slice(1):x.relic
 const art=x.group==='圣物'?+x.id.slice(1):x.artifact
 return art==null?engraving.indexOf(key):12+art
}
const icon=(x,job)=>x.slot===0?bladekey[job]:cells[x.slot]??15
export function emblem(x,job){
 const id=special(x),i=id>=0?id:icon(x,job)
 return '<i class="dropIcon'+(id>=0?' engraved':'')+'" aria-hidden="true" style="--tier:'+colors[x.tier]+';--col:'+(i%4*100/3)+'%;--row:'+Math.floor(i/4)*100/3+'%"></i>'
}
export function treasure(c,e,u,cheap,camera){
 const id=special(e),image=loadArt(id>=0?'legends':'items'),i=id>=0?id:icon(e,e.job),s=image.naturalWidth/4,col=colors[e.tier]
 const key=['blade','jade','ice','mage','fire','gold','blood','jade'][e.tier]
 const rare=e.tier>=4||e.unique,land=clamp(u*4.3),t=u*6.28,spread=(i%2?1:-1)*46
 const x=spread*land,y=-Math.sin(land*Math.PI)*108-16*Math.max(0,Math.sin((u-.23)*32))*clamp(2-u*6)
 c.translate(x,68)
 c.fillStyle='#06132aac';c.beginPath();c.ellipse(0,1,37,8,0,0,7);c.fill()
 if(rare){
  const bloom=clamp((u-.17)*3.95)
  c.save();c.globalAlpha*=1-bloom
  c.translate(0,-54)
  if(bloom>0){
   const size=e.tier>=5||e.unique?1.24:.84
   cut(c,0,-17,174*size,Math.PI*.5,key,1.3*(1-bloom))
   cut(c,0,13,121*size,0,'gold',.75)
   shards(c,bloom,key,i,cheap?9:24,size*.75)
   star(c,0,-45,72*Math.sin(Math.PI*bloom),key,t*.21)
  }
  c.restore()
 }
 if(land===1){
  c.save();c.globalAlpha*=.78
  if(rare)seal(c,0,0,64,key,t,.32)
  else{c.strokeStyle=col;c.lineWidth=2;c.stroke()}
  const h=rare?214:123,w=rare?24:12
  const shaft=c.createLinearGradient(0,0,0,-h)
  shaft.addColorStop(0,col+'d4');shaft.addColorStop(.55,col+'45');shaft.addColorStop(1,col+'00')
  c.fillStyle=shaft;c.beginPath();c.moveTo(-w*.5,0);c.lineTo(-w,-h);c.lineTo(w,-h);c.lineTo(w*.5,0);c.fill()
  c.fillRect(-2,-h,4,h);c.restore()
  if(!cheap)for(let j=0;j<(rare?9:4);j++){
   const h=(j*31+u*177)%121
   star(c,33*Math.sin(j*21+t),-h,3+3*Math.sin(j+u),key,t+j)
  }
 }
 c.save();c.translate(0,y-36+5*Math.sin(t*2));c.rotate((1-land)*-3.1)
 const size=rare?82+18*Math.sin(Math.PI*clamp((u-.24)*6)):62
 if(rare&&u>.24){
  c.save();c.rotate(Math.PI*.25)
  c.strokeStyle=col;c.lineWidth=2;c.strokeRect(-34,-34,68,68)
  c.strokeStyle='#fffbddb5';c.lineWidth=1;c.strokeRect(-38,-38,76,76)
  c.restore()
 }
 glow(c,0,0,size*.9,size*.9,key,.79)
 if(s)c.drawImage(image,i%4*s,Math.floor(i/4)*s,s,s,-size/2,-size/2,size,size)
 else star(c,0,0,25,key,t)
 c.restore()
 if(land<.6)return
 const dx=Math.max(-170,Math.min(170,Math.max(camera+122-e.x-x,Math.min(0,camera+1158-e.x-x))))
 c.translate(dx,-93-Math.abs(y)*.6)
 const w=Math.min(172,(e.name.length+4)*9+22)
 c.fillStyle='#070e20ea';c.fillRect(-w,-22,2*w,36)
 c.fillStyle=col;c.fillRect(-w,-22,2*w,2)
 text(c,(e.unique&&e.origin==null?'专属':qualities[e.tier])+' · '+e.name,0,3,18,col)
}
