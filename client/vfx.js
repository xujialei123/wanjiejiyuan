import {beaconBurst} from './animation/beacon.js'
import {positionImpact} from './animation/impact.js'
import {awakening,guardAura,parryFx,artImpact} from './animation/apotheosis.js'
import {hostile,wake} from './animation/burst.js'
import {arts} from './animation/familiars.js'
import {invocation,aftermath} from './animation/signatures.js'
import {materials} from '/config/armory.js'
import {treasure} from './animation/treasure.js'
import {skills} from '/config/game.js'
import {text} from './ui/hud.js'
import {tone} from './audio/sound.js'
import {clamp,glow,school,palette,seal,star,shards,meteor,crescent,cut,eruption} from './animation/astral.js'
const {min,max,sin,cos,PI}=Math
let effects=[],strikeAt=-1000,force=0,axis=1
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function clearFx(){effects=[];strikeAt=-1000;force=0}
export function events(list,id){
 const now=performance.now(),played=new Set()
 for(const e of list){
  const mine=id===e.by,impact=e.type==='hit'||e.type==='融爆'||e.type==='hurt'
  const power=e.type==='hurt'?2:e.weight||1
  const sound=e.type==='loot'&&(e.unique||e.tier>=5)?'bounty':impact&&power===3?'impact':e.type
  if(!played.has(sound)&&(mine||!e.by||skills[e.type])){tone(sound,mine?0:max(-.5,min(.5,(e.x-720)/1400)));played.add(sound)}
  if(mine&&impact&&(!reduced.matches)&&(now-strikeAt>70||force<=power*3)){
   strikeAt=now;force=power*3;axis=e.dir||1
  }
  if(e.type==='awaken'&&!mine)continue
  // Coalesce stacked hits on pulled enemies without dropping impact sparks.
  if(e.type==='破韧'){
   const last=effects.findLast(q=>q.type==='破韧'&&q.born===now&&Math.abs(q.x-e.x)<258&&Math.abs(q.z-e.z)<131)
   if(last){
    last.count=(last.count||1)+1
    last.x+=(e.x-last.x)/last.count;last.z+=(e.z-last.z)/last.count
    continue
   }
  }
  const stacked=effects.findLast(q=>q.born===now&&q.type===e.type&&q.by===e.by&&Math.abs(q.x-e.x)<80&&Math.abs(q.z-e.z)<78)
  if(stacked&&impact&&mine){
   stacked.value+=e.value;stacked.count=(stacked.count||1)+1
  }else if(!stacked||e.type!=='破韧')effects.push({...e,mine,born:now,impact,power})
 }
 effects=effects.slice(-54)
}
export function tremor(time,vertical=false){
 const t=clamp((time-strikeAt)/167)
 return force*(1-t)**2*(vertical?.58*cos(19*t):axis*sin(23*t+1))
}
function backlight(c,p,low){
 if(p.brace)guardAura(c,p)
 const a=p.cast
 if(!a)return
 const k=a.id,s=skills[k],t=a.t,level=clamp(t/9)*clamp((s.end-t)/14)
 const key=school(k,0,p.route)
 c.save();c.translate(p.x,480+p.z-p.h);c.scale(p.face,1)
 c.globalAlpha*=level
 if(a.ultimate){
  awakening(c,p,s,low)
  c.restore();return
 }
 if(!low)invocation(c,p,s,key,low)
 if(!low&&s.cost>0){
  const progress=clamp(t/s.frames[0]),pulse=sin(progress*PI)
  const tint=palette[key][1]
  c.strokeStyle=tint;c.lineWidth=2
  for(let i=0;i<3;i++){
   const angle=i*2.094+t*.079,d=48+65*pulse+i*8
   const x=cos(angle)*d,y=-90+sin(angle)*d*.82
   c.beginPath();c.ellipse(0,-90,d,d*.82,0,angle-.93,angle);c.stroke()
   star(c,x,y,6+7*pulse,key,angle)
  }
  if(p.gear?.relic&&p.gear.relic===p.route){
   c.save()
   c.globalCompositeOperation='lighter'
   const span=1+.1*sin(t*.17)
   for(const side of [-1,1]){
    c.save();c.translate(-5,-91);c.scale(side*span,1);c.rotate(-.16*sin(t*.16))
    for(let i=0;i<6;i++){
     const x=172-i*16,y=-127+i*30,z=12+i*4
     c.beginPath();c.moveTo(0,z*.2);c.quadraticCurveTo(x*.63,y-5,x,y)
     c.quadraticCurveTo(x*.67,y+34,8,z);c.closePath()
     c.fillStyle=tint+'52';c.fill();c.strokeStyle='#ffebb9ab';c.lineWidth=1.35;c.stroke()
     star(c,x,y,4+4*sin(i+t*.1),key,t*.04)
    }
    c.restore()
   }
   c.restore()
  }
 }
 if(p.job==='mage'&&k!=='spark'){
  const x=s.pull||s.reach*.55
  seal(c,x,0,s.reach*.52,key,.038*t,.27)
  if(k==='vortex'&&t<39){
   const u=clamp((t-24)/15),h=(1-u*u)*272
   meteor(c,x+.44*h,-73-h,22+t*.6,key,t*.06)
  }
 }else if(k==='crush'){
  seal(c,0,0,74+a.charge*2,'gold',.08*t+a.charge*.04,.3)
  glow(c,0,-103,126,180,'gold',a.charge/60)
 }
 c.restore()
}
// Draw world illumination before enemy telegraphs so red attack lanes stay visible.
export function setupFx(c,players,p,camera,low,time=performance.now()){
 const a=p.cast
 if(a?.ultimate){
  c.save();c.globalAlpha=clamp(a.t/9)*clamp((skills[a.id].end-a.t)/15)
  c.fillStyle='#070629a8';if(p.zone!=null)c.fillRect(camera-60,p.z-300,1870,1600);else c.fillRect(camera-12,-12,1304,744)
  c.restore()
 }
 for(const q of players){
  if(q===p||!q.cast&&!q.brace)continue
  c.save();c.globalAlpha=.35;backlight(c,q,true);c.restore()
 }
 backlight(c,p,low)
 // Wide luminous strokes frame the silhouettes. Weapon glints, contact
 // flecks, parries and numbers stay in front and are never replayed.
 let heavy=0
 for(const e of effects){
  const s=skills[e.type]
  if(!s||!e.mine&&heavy>=5||e.x<camera-550||e.x>camera+1830)continue
  const u=max(0,time-e.born)/duration(e,s)
  if(u>=1)continue
  const cheap=low||!e.mine||heavy>5
  c.save();c.translate(e.x,480+e.z-e.h-73)
  c.globalAlpha=clamp((1-u)*1.75)*(e.mine?.94:.37)
  if(e.zone!=null&&e.az)c.rotate(Math.atan2(e.az*e.face,e.ax*e.face))
  if(e.zone!=null&&!cheap&&u<.68){
   const key=school(e.type,e.value,e.route),reach=min(s.reach,365)
   for(const side of [-1,1])cut(c,e.face*reach*(.32+.51*u),side*(10+31*u),reach*(.43-u*.43),side*.16,key,.72*(1-u))
  }
  skill(c,e,u,cheap);heavy++
  c.restore()
 }
}
function duration(e,s){
 const k=e.type
 if(s?.ultimate)return e.value===s.frames.length-1?503:226
 if(s)return k==='dance'?169:['slash','spark','nova','stab','reprisal'].includes(k)?222:420
 return k==='ore'?1540:k==='loot'?2380:k==='link'?185:e.impact?535:680
}
// The last sword stroke splits the sky along a single vanishing line.
function skybreak(c,x,u,low){
 const a=1-(1-u)**3
 c.save();c.translate(x,0);c.rotate(-.63)
 const length=350+112*a,width=27*(1-u)
 c.fillStyle='#061335de';c.beginPath()
 c.moveTo(-length,0);c.lineTo(-64,-width);c.lineTo(97,-width*.79)
 c.lineTo(length,0);c.lineTo(48,width*.84);c.lineTo(-93,width);c.fill()
 cut(c,0,0,length,0,'blade',1.33*(1-u))
 for(const sign of [-1,1]){
  c.save();c.scale(sign,sign)
  for(let i=0;i<(low?3:7);i++){
   const off=i*58-165
   const gap=(9+(i*79)%81)*a+width
   c.fillStyle=i%3?'#5aefff':'#fff3bb'
   c.beginPath();c.moveTo(off,gap);c.lineTo(off+53,gap+sin(i)*10);c.lineTo(off+18,gap+4);c.fill()
   if(!low){
    c.fillStyle=i%2?'#3589dd9c':'#b2f6ffc2'
    c.beginPath();c.moveTo(off+3,gap+6);c.lineTo(off+50,gap+9);c.lineTo(off+12,gap+17+13*sin(i));c.fill()
   }
  }
  c.restore()
 }
 c.restore()
 cut(c,x,0,292,.56,'gold',1.15*(1-u))
 star(c,x,0,85*(1-u),'blade',-.63)
}
function skill(c,e,u,low){
 const k=e.type,i=e.value,s=skills[k],key=school(k,i,e.route)
 const large=s.ultimate&&i===s.frames.length-1
 const arc=1-(1-u)**3
 c.scale(e.face,1)
 c.globalAlpha*=clamp((1-u)*1.56)
 if(s.art){
  artImpact(c,s,e,u,key,low)
  return
 }
 wake(c,s,e,u,key,low)
 if(!low||s.ultimate)aftermath(c,s,e,u,key,low)
 if(s.fx&&arts(c,s,i,u,low,key))return
 if(large||k==='vortex'&&i===2){
  const x=s.pull||198,w=s.reach*.6
  glow(c,x,0,w*1.35,256,key,.85)
  if(k==='eclipse'||s.fx==='shadow'||s.fx==='earth')skybreak(c,x,u,low)
  else{
   cut(c,x,0,w*1.49,0,'gold',1.8-1.6*u)
   cut(c,x,0,w*1.22,-1.16,key,2.4-2*u)
   star(c,x,0,112*(1-u),key,.13)
  }
  c.save();c.translate(x,0);shards(c,u,key,e.n,low?12:34,1.55);c.restore()
  if(k!=='eclipse'&&!low)for(let j=0;j<2;j++)crescent(c,x,0,w*(.5+.7*arc),73+54*arc,j*1.05+.6*arc,j===1?'gold':key,j===0)
 }else if(['storm','flare','frost','crush','plunge','mirror'].includes(k)){
  c.translate(0,73)
  eruption(c,u,key,s.reach,low)
  if(k==='plunge'||k==='crush'){
   cut(c,102,-68,179,.91,key,1.65*(1-u))
   c.translate(140,-23);shards(c,u,key,e.n,low?8:20,1.2)
  }
 }else if(k==='vortex'||k==='supernova'){
  const x=s.pull
  for(let j=0;j<2;j++)crescent(c,x,0,208*(1-.5*arc),72+30*arc,2.5*arc+j*PI,j?'mage':key,false)
  star(c,x,0,60*(1-u),key,.2+u)
 }else if(k==='spark'||k==='stab'){
  cut(c,113,0,k==='spark'?62:139,0,key,.75*(1-u))
 }else{
  const side=k==='rise'||k==='slash'&&e.combo===1||i%2===1
  const tilt=k==='rise'?-1.03:(side?-.49:.45)*(1.28-.62*arc)
  const reach=s.reach*(.66+.39*arc)
  crescent(c,43+arc*15,-11,reach*.92,46+arc*43,tilt,key,side)
  if(k!=='slash')cut(c,reach*.56,-7,reach*.79,tilt,key,.75*(1-u))
  if(!low&&(k==='dance'&&i===s.frames.length-1||k==='eclipse'||k==='nova')){
   c.globalAlpha*=.67
   crescent(c,43,-5,reach*.78,33+37*arc,-tilt,k==='eclipse'?'gold':key,!side)
  }
 }
}
// A fast spray travels away from the point of contact. Precomputed
// orientation from the hit event keeps its direction through a reversal.
function impactSparks(c,e,key,t,size){
 const [,mid,hot]=palette[key],u=clamp(1.21*t)
 c.save();c.scale(e.dir,1)
 c.globalAlpha*=1-u*u
 for(let i=0;i<8;i++){
  const speed=(124+52*sin(i*3.47+e.n))*size
  const h=.78*sin(i*4.21+e.n*.13)-.19
  const step=speed*u*(1.72-.86*u)
  const dx=cos(h)*step,dy=sin(h)*step+52*u*u
  const tail=(1-u)*(6+(i%3)*12)
  c.fillStyle=i%3===0?mid:hot
  c.beginPath();c.moveTo(dx,dy-1.33);c.lineTo(dx+6,dy)
  c.lineTo(dx-tail*cos(h),dy-tail*(sin(h)+.49*u))
  c.closePath();c.fill()
 }
 c.restore()
}
const placed=[]
function number(c,e,t,player,field){
 const big=e.power>1,damage=e.type==='hurt',fire=e.type==='融爆'
 const [x,y]=positionImpact(e,t,player,placed,field)
 c.translate(x,y)
 c.transform(1,0,-.17,1,0,0)
 const pop=1+sin(clamp(t*5)*PI)*.241
 c.scale(pop,pop)
 c.font='900 '+(big?37:26)+'px Georgia';c.textAlign='center'
 c.lineWidth=5;c.strokeStyle='#120e2b';c.lineJoin='round'
 c.textBaseline='middle'
 const label=String(e.value)
 c.strokeText(label,0,0)
 c.fillStyle=damage?'#ff8b79':fire?'#ffa261':big?'#ffe386':'#ffffff'
 c.fillText(label,0,0)
 if(fire||e.count){
  const note=fire?'融 爆':e.count+' 体'
  c.lineWidth=3;c.font='bold 15px "Microsoft YaHei"'
  c.strokeText(note,0,-31)
  text(c,note,0,-31,15,'#ffe8ba')
 }
}
export function paintFx(c,time,low,camera,player,field){
 let active=0,heavy=0
 placed.length=0
 for(const e of effects){
  const age=max(0,time-e.born),k=e.type,s=skills[k]
  const life=duration(e,s)
  if(age>=life)continue
  effects[active++]=e
  if(s)continue
  if(k!=='lava'&&(e.x<camera-550||e.x>camera+1830))continue
  const u=age/life,cheap=low||!e.mine||heavy>5
  c.save();c.translate(e.x,480+e.z-e.h-73)
  c.globalAlpha=clamp((1-u)*1.95)
  if(k==='ore'){
   const col=materials[e.index][4]
   c.translate(74,-98*u)
   for(let j=0;j<3;j++){
    const dx=j*9-9,dy=(j%2?-13:0)+10*sin(j*2+u*5)
    c.fillStyle=col;c.beginPath();c.moveTo(dx,dy-14);c.lineTo(dx+6,dy);c.lineTo(dx,dy+7);c.lineTo(dx-6,dy);c.fill()
    c.strokeStyle='#fffded';c.lineWidth=1.6;c.stroke()
   }
   text(c,materials[e.index][0]+' ×'+e.n,0,-36,19,col)
  }else if(k==='loot'){
   treasure(c,e,u,cheap,camera)
  }else if(k==='beacon'){
   beaconBurst(c,e,u,low)
  }else if(k==='rupture'){
   c.translate(0,73);c.fillStyle=e.color;c.strokeStyle='#fff7d9'
   for(let j=0;j<7;j++){
    const x=(j-3)*34,h=(145+Math.cos(j*2.7)*75)*sin(u*PI)
    c.beginPath();c.moveTo(x-20,0);c.lineTo(x*1.6,-h);c.lineTo(x+19,0);c.fill();c.stroke()
   }
  }else if(k==='lava'){
   c.translate(camera,73)
   for(let j=0;j<12;j++)cut(c,j*117,-24,119*(1-u),1.46,'fire',1.8*(1-u))
  }else if(k==='link'){
   const dx=e.tx-e.x,dy=e.ty-e.z+e.h
   cut(c,dx/2,dy/2+17,Math.hypot(dx,dy)*.56,Math.atan2(dy,dx),e.kind==='return'?'gold':e.kind==='trap'?'blood':'jade',.65*(1-u))
  }else if(k==='echo')cut(c,0,0,112,-.5,'blade',1-u)
  else if(k==='aid'){
   glow(c,0,0,56,95,'jade',.5)
   text(c,(e.shield?'护盾 +':'+')+e.value,0,-108-84*u,23,'#88ffc0')
  }else if(e.impact||k==='death'){
   const v=clamp(age/(e.power===3?410:287))
   if(v<1&&(e.mine||heavy<4)){
    const key=k==='hurt'?'fire':e.element||'gold'
    const size=.54+.267*e.power
    c.save();c.globalAlpha*=e.mine?1:.56
    if(v<.67&&!e.fin){
     star(c,0,0,66*size*(1-v*1.45),key,e.n*.21)
     if(!cheap)cut(c,0,0,88*size*(1-v),e.n*1.7,key,.49)
    }
    shards(c,v,key,e.n,cheap?5:11,size*.82)
    if(e.mine&&e.dir&&v<.83&&!cheap)impactSparks(c,e,key,v,size)
    c.restore();heavy++
   }
   if(e.mine&&e.value)number(c,e,u,player,field)
  }else if(k==='背袭'||k==='返星'){
   if(e.mine)text(c,k==='背袭'?'背袭  ×1.4':'返星  +'+e.value,0,-103-51*u,22,k==='背袭'?'#ffadc8':'#bdeaff')
  }else if(k==='盾反'||k==='守势'){
   c.save();c.scale(e.face,1);parryFx(c,u,k==='盾反',cheap);c.restore()
   if(e.mine)text(c,k==='盾反'?'精准盾反  ·  追击 ×1.5':'格挡  −'+e.value,0,-133-48*u,23,k==='盾反'?'#ffeb9e':'#afffff')
  }else if(k==='awaken'){
   if(u<.84){
    c.globalAlpha*=clamp((.84-u)*6)
    glow(c,0,-156,164,43,'gold')
    text(c,skills[e.skill].name,0,-148-9*u,31,'#fff5cd','center','KaiTi')
   }
  }else if(k==='swing'){
   c.save()
   if(e.az)c.rotate(Math.atan2(e.az*e.face,e.ax*e.face))
   hostile(c,e,u,low);c.restore()
   if(u<.4){c.strokeStyle='#ffae87';c.lineWidth=6*(1-u*2);c.beginPath();c.ellipse(0,52,59+220*u,21+u*50,0,0,PI*2);c.stroke()}
  }else if(k==='perfect'){
   seal(c,0,0,126,'blade',u*2)
   text(c,'极限闪避',0,-121-48*u,24,'#a8fcff')
  }else if(k==='破韧'){
   if(u<.52){
    const [x,y]=positionImpact(e,u,player,placed,field)
    c.textBaseline='middle'
    const label=e.count?k+' ×'+e.count:k
    c.font='bold 21px "Microsoft YaHei"';c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#322035'
    c.textAlign='center';c.strokeText(label,x,y)
    text(c,label,x,y,21,'#ffe086')
   }
  }else text(c,k,0,-143-74*u,21,'#ffe086')
  c.restore()
 }
 effects.length=active
}
