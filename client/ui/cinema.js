import {expression,silence} from '../audio/dialogue.js'
import {prologue} from '/config/prologue.js'
import {chapters} from '/config/voyage.js'
import {towns} from '/config/realms.js'
import {muted} from '../audio/sound.js'
import {airship} from '../animation/street.js'
import {drawModel} from '../animation/models.js'
import {animate} from '../animation/rig.js'
import {glow,star,seal,clamp} from '../animation/astral.js'
import {loadArt,wardrobe} from '../animation/actors.js'
import {districts} from '/config/expedition.js'
const {cos,sin,PI}=Math,tau=2*PI
const pane=document.createElement('dialog')
pane.id='chronicle'
pane.setAttribute('aria-label','失时航线 · 入城演出')
pane.innerHTML='<canvas width="1120" height="630"></canvas><div class="filmTop"><small></small><div><button id="speech">人声</button><button id="cut">跳过 »</button></div></div><div class="filmText"><b></b><p aria-live="polite"></p><button id="advance">下一句 ▸</button></div><i></i>'
document.body.append(pane)
const $=s=>pane.querySelector(s),c=$('canvas').getContext('2d',{alpha:false})
let current,owner='local',actorKey=''
const saveKey=i=>'intro1.'+owner+'.'+actorKey+i
export function filmOwner(name){owner=name;actorKey=''}
export function filmRole(msg,fresh){
 // A newly created character starts its own story. Older saves inherit any
 // previously watched regional introductions from this account and device.
 if(msg.training)return
 const role=msg.hero?.role||msg.save
 actorKey=role?role+'.':''
 if(actorKey&&!fresh)for(let i=0;i<towns.length;i++){
  if(localStorage.getItem('intro1.'+owner+'.'+i)&&!localStorage.getItem(saveKey(i)))localStorage.setItem(saveKey(i),'1')
 }
}
export function stopFilm(mark=false){
 if(!current)return
 if(mark)localStorage.setItem(saveKey(current.area),'1')
 current.voice.pause();cancelAnimationFrame(current.raf)
 clearTimeout(current.timer);pane.close();current=null
}
function line(scene,index){
 if(current!==scene)return
 const {lines,area,voice}=scene
 clearTimeout(scene.timer);voice.pause()
 if(index>=lines.length){stopFilm(true);return}
 scene.index=index;scene.start=performance.now();scene.cache={}
 const [speaker,words]=lines[index]
 $('b').textContent=speaker;$('p').textContent=words
 $('#advance').textContent=index===lines.length-1?'进入'+towns[area].name+' ▸':'下一句 ▸'
 const next=()=>{if(current===scene&&scene.index===index)line(scene,index+1)}
 const fallback=()=>{if(current===scene&&scene.index===index){
  clearTimeout(scene.timer);scene.timer=setTimeout(next,Math.max(3000,words.length*270))
 }}
 voice.onended=()=>{clearTimeout(scene.timer);scene.timer=setTimeout(next,420)}
 voice.onerror=fallback
 voice.src='client/media/line'+area+'-'+index+'.mp3?v=11'
 scene.timer=setTimeout(next,14500)
 voice.play().then(()=>{if(current===scene&&scene.index===index)scene.label()}).catch(err=>{
  if(current!==scene||scene.index!==index)return
  if(err.name==='NotAllowedError')$('#speech').textContent='点此播放'
  fallback()
 })
}
function cameo(c,i,t){
 c.save();c.translate(927,266)
 const gold='#ffdc96'
 glow(c,0,0,244,218,i===2?'jade':i===3?'mage':'gold',.54)
 seal(c,0,0,153,i===2?'jade':i===3?'mage':'gold',t*.13)
 c.lineWidth=3;c.strokeStyle=gold;c.fillStyle='#192439'
 if(i===0){
  c.translate(0,-91);c.rotate(.19*sin(t*3))
  c.beginPath();c.arc(0,9,13,0,tau);c.fill();c.stroke()
  const bell=new Path2D('M-65 132 Q-42 109 -41 62 C-39 6 39 6 41 62 Q42 109 65 132 Q0 151 -65 132Z')
  const bronze=c.createLinearGradient(-53,0,57,0)
  ;['#6a342a','#fec371','#8c5030','#482239','#ebb156'].forEach((col,j)=>bronze.addColorStop(j*.25,col))
  c.fillStyle=bronze;c.fill(bell);c.stroke(bell)
  c.beginPath();c.ellipse(0,134,64,10,0,0,tau);c.fillStyle='#301c22';c.fill();c.stroke()
  c.fillStyle=gold;c.beginPath();c.arc(12*sin(t*3),143,12,0,tau);c.fill()
  star(c,0,77,32,'gold',0)
 }else if(i===1){
  c.rotate(-t*.21)
  for(let j=0;j<20;j++){
   c.rotate(tau/20);c.fillRect(-8,88,16,19);c.strokeRect(-8,88,16,19)
  }
  const steel=c.createLinearGradient(-90,-100,84,86)
  ;["#161f37","#ac643b","#f1d59a","#854018","#302239"].forEach((col,j)=>steel.addColorStop(j*.25,col))
  c.fillStyle=steel
  for(const r of [92,72,23]){c.fillStyle=r===72?"#101931":steel;c.beginPath();c.arc(0,0,r,0,tau);c.fill();c.stroke()}
  for(let j=0;j<8;j++){c.rotate(tau/8);c.fillStyle=gold;c.fillRect(-3,24,6,47)}
  star(c,0,0,20,'gold')
 }else if(i===2){
  c.rotate(-t*.16)
  for(let j=0;j<12;j++){
   c.rotate(tau/12);c.save();c.scale(1,(j%2?.77:1)+.08*sin(t*2+j))
   c.fillStyle=j%2?'#b4e7e7e0':'#fff8e9ed'
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-40,-63,-18,-98,0,-109);c.bezierCurveTo(32,-74,26,-32,0,0);c.fill();c.stroke();c.restore()
  }
  star(c,0,0,52,'gold',t*.3)
 }else{
  c.beginPath();c.arc(0,0,111,0,tau);c.fill();c.stroke()
  for(let j=0;j<60;j++){c.rotate(tau/60);c.fillStyle=gold;c.fillRect(-1,-106,j%5?2:5,j%5?6:15)}
  for(const [length,angle] of [[88,-.93+t*.13],[57,.48-t*.05]]){
   c.save();c.rotate(angle);c.fillRect(-2,-length,5,length);c.restore()
  }
  star(c,0,0,22,'gold')
 }
 c.restore()
}
function paint(now){
 const scene=current
 if(!scene)return
 scene.raf=requestAnimationFrame(paint)
 if(document.hidden||now-scene.last<32)return
 scene.last=now
 const {area:i,index,hero,voice}=scene,t=(now-scene.start)/1000,total=(now-scene.epoch)/1000
 const elapsed=Number.isFinite(voice.currentTime)&&!voice.paused?voice.currentTime:t
 const f=clamp(elapsed/(voice.duration||5)),speaker=scene.lines[index][0],wide=index===0
 $('i').style.width=100*(index+f)/scene.lines.length+'%'
 const img=wide?scene.far:scene.near
 c.setTransform(.875,0,0,.875,0,0)
 c.fillStyle='#0a1630';c.fillRect(0,0,1280,720)
 if(img.naturalWidth){
  const k=1.09+.075*f
  c.drawImage(img,0,0,img.naturalWidth,img.naturalHeight*(wide&&i?.496:1),-70*f,-57,1280*k,720*k)
 }
 const shade=c.createLinearGradient(0,0,0,720)
 shade.addColorStop(0,'#03081bcf');shade.addColorStop(.4,wide?'#08122e40':'#06122e91');shade.addColorStop(1,'#020617e8')
 c.fillStyle=shade;c.fillRect(0,0,1280,720)
 if(wide){
  if(!i){c.save();c.translate(935-41*t,224+11*sin(t*1.6));c.scale(-1.5,1.5);airship(c,t);c.restore()}
  c.save();c.translate(126+f*28,305)
  c.fillStyle='#ffde9d';c.font='bold 26px Microsoft YaHei';c.fillText('失 时 航 线     /     0'+(i+1),0,-82)
  c.font='bold 76px KaiTi,serif';c.fillStyle='#fff5db';c.shadowColor='#080a20';c.shadowBlur=14
  c.fillText(chapters[i].title,0,0);c.fillStyle='#f0cb87';c.fillRect(0,32,260*clamp(t*1.6),2);c.restore()
  if(i)cameo(c,i,total)
 }else{
  const actor=speaker==='引航录'?hero.job:[0,1,3,2][i]
  const npc=typeof actor==='number'
  const gesture=.18+.82*sin(PI*clamp(f*1.23))**2,nod=sin(PI*f)*(.6-.4*cos(t*4))
  const feeling=npc?expression('line'+i+'-'+index,elapsed,[[0,0,.36,.91],[0,-.18,-.93],[0,-.4,-.79],[0,-.58,-.34]][i][index]):expression('',0,-.26)
  const p={look:npc?0:hero.look,signet:npc?0:hero.signet,feeling,gesture:gesture+.07*feeling.accent,nod:nod+feeling.accent*.55,job:actor,preview:true,citizen:npc,hp:1,h:0,walk:false,step:0,speed:0,away:true,dialogue:true,greet:false,face:1,inTown:true}
  const r=animate(p,now*.06,scene.cache)
  r.yaw=(npc?.81:.87)+.15*f-.16*gesture;r.gaze+=.033*sin(t*5)+nod*(i===1?.17:.072)
  const zoom=npc?(index===1?4.25:4.85)+f*.28:3.18+f*.23
  glow(c,345,324,415,414,i===2?'jade':'gold',.29)
  c.save();c.translate(356+f*40,139+191*zoom);c.scale(zoom,zoom)
  drawModel(c,r,p,false);c.restore()
  cameo(c,i,total)
 }
 for(let j=0;j<32;j++){
  const h=(j*171+total*(19+7*(j%3)))%630
  star(c,(j*291+31*sin(j+total))%1280,635-h,2+j%5,'gold',j+total)
 }
 c.fillStyle='rgba(2,7,20,'+(.82*(1-clamp(t*2.9)))+')';c.fillRect(0,0,1280,720)
}
export function playFilm(area,hero,repeat=false){
 if(current||!repeat&&localStorage.getItem(saveKey(area)))return
 silence()
 const voice=new Audio(),epoch=performance.now()
 const scene=current={area,hero,voice,epoch,lines:prologue[area],last:0,far:loadArt(['vista','frontier','grove','rift'][area]),near:loadArt(districts[area])}
 voice.muted=muted||localStorage.narration==='off'
 const label=scene.label=()=>$('#speech').textContent=voice.muted?'开启人声':'人声开'
 $('#speech').onclick=()=>{voice.muted=voice.paused?false:!voice.muted;localStorage.narration=voice.muted?'off':'on';label();if(voice.paused)line(scene,scene.index)}
 label()
 $('small').textContent='0'+(area+1)+'　/　'+towns[area].name+'　·　'+towns[area].region
 dispatchEvent(new Event('pause-input'))
 pane.showModal()
 line(scene,0)
 wardrobe.then(()=>{if(current===scene)paint(performance.now())})
}
$('#advance').onclick=()=>line(current,current.index+1)
$('#cut').onclick=()=>stopFilm(true)
pane.oncancel=e=>{e.preventDefault();stopFilm(true)}
pane.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)$('#advance').click()}}
