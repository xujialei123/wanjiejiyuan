import {remotePaints} from './budget.js'
import {turntable} from './kinetics.js'
import {previewFrame} from './framing.js'
import {performancePose} from './balance.js'
import {progressVoice} from '../audio/dialogue.js'
import {talking,expression} from '../audio/dialogue.js'
import {faceReady} from './visage.js'
import {fabrics} from './mesh.js'
export const wardrobe=Promise.all([fabrics,faceReady])
import {jobs,routes,skills} from '/config/game.js'
import {beast} from './bestiary.js'
import {animate} from './rig.js'
import {drawModel} from './models.js'
import {trail} from './trails.js'
const tracks=new Map()
// Draw the whole rig once in a small software surface. Avoid filtering every
// arm, hair and armour path separately on a full-screen GPU canvas.
function surface(){
 const canvas=document.createElement('canvas')
 canvas.width=430;canvas.height=328
 const context=canvas.getContext('2d',{willReadFrequently:true})
 context.translate(205,302)
 return {canvas,context}
}
function stamp(ctx,slot){
 const box=slot.box
 if(box)ctx.drawImage(slot.canvas,box[0],box[1],box[2],box[3],box[0]-205,box[1]-302,box[2],box[3])
 else ctx.drawImage(slot.canvas,-205,-302)
}
function assemble(cache,p,rig,clock,low){
 const slot=cache.layer??=surface()
 const q=slot.context
 if(slot.box)q.clearRect(slot.box[0]-205,slot.box[1]-302,slot.box[2],slot.box[3])
 else q.clearRect(-205,-302,430,328)
 slot.box=drawModel(q,rig,p,low,true)
 if((p.dash||p.cast&&['dance','eclipse','execute','claw','ambush','reprisal','nova','ambush','ambit','ult_nightblade','ult_twin','night'].includes(p.cast.id)&&p.cast.t<33)&&(!cache.ghosts.length||clock-cache.ghosts.at(-1).at>2)){
  const image=cache.pool.pop()||surface()
  image.context.clearRect(-205,-302,430,328)
  stamp(image.context,slot)
  cache.ghosts.push({at:clock,x:p.x,y:p.z-p.h,face:p.face,image})
 }
 return slot.canvas
}
export function resetActors(){tracks.clear()}
export const art={}
export function loadArt(id){
 if(!art[id].src)art[id].src='client/media/'+id+'.webp?v='+(['soil','overland'].includes(id)?'092':'040')
 return art[id]
}
for(const id of ['overland','soil','legends','faces','wilds','vista','blade','mage','enemies','bridge','heroes','harbor','inferno','wardens','frontier','grove','rift','residents','nightmares','wanderers','wharf','market','shrine','citadel','sanctum','items']){
 const img=new Image()
 img.decoding='async'
 img.fetchPriority=id==='wharf'?'high':['soil','overland','vista'].includes(id)?'auto':'low'
 if(['bridge','vista'].includes(id))img.src='client/media/'+id+'.webp?v=021'
 if(id==='wharf')img.src='client/media/wharf.webp?v=040'
 art[id]=img
}
export function planCostumes(players,id,time,quality,frame,visible){
 return remotePaints(players,id,time,quality,tracks,frame,visible)
}
export function actor(c,p,time,clock,throttle=false,plan=null){
 c.save()
 if(p.job!=null){
  if(!tracks.has(p.id))tracks.set(p.id,{ghosts:[],pool:[]})
  const cache=tracks.get(p.id),rig=animate(p,clock,cache)
  cache.seen=time
  if(tracks.size>32)for(const [id,q] of tracks)if(time-(q.seen??q.at)>4500)tracks.delete(id)
  while(cache.ghosts.length&&clock-cache.ghosts[0].at>=8)cache.pool.push(cache.ghosts.shift().image)
  for(const q of cache.ghosts){
   c.save();c.translate(q.x-p.x,q.y-p.z+p.h)
   c.globalAlpha*=.28*(1-(clock-q.at)/8)
   c.drawImage(q.image.canvas,-205,-302);c.restore()
  }
  trail(c,p,rig)
  if(!p.hp)c.globalAlpha*=.65
  // Reuse the most recent costume between remote animation samples.
  // Position, facing and trails still update on every paint.
  const due=plan?plan.has(p.id):time-cache.drawn>=(p.citizen?48:41)||p.dash||cache.action!==p.cast?.id||Math.abs(rig.yaw-(cache.yaw??0))>.12
  if(!throttle||!cache.layer||due){
   assemble(cache,p,rig,clock,throttle||p.light)
   cache.drawn=time;cache.yaw=rig.yaw;cache.action=p.cast?.id;cache.face=p.face
  }
  stamp(c,cache.layer)
 }else{
  const id='mob:'+p.id
  if(!tracks.has(id))tracks.set(id,{})
  beast(c,p,tracks.get(id),time,throttle)
 }
 c.restore()
}
export function preview(job,style={}){
 const canvas=document.querySelector('#portrait'),c=canvas.getContext('2d')
 const camera=previewFrame()
 let currentRig,slotId=style.role||style.save
 const cache={},me={job,look:style.look||0,signet:style.signet||0,route:style.route,hp:1,h:0,face:1,inTown:true,preview:true,combo:0,
  frame(ctx,...bounds){
   camera(ctx,...bounds)
   if(me.cast){
    ctx.save()
    ctx.globalAlpha=.88
    trail(ctx,me,currentRig)
    ctx.restore()
   }
  }
 }
 let dressed=false
 wardrobe.then(()=>{dressed=true})
 let yaw=.94,goal=yaw,drag=null,cast=-1e4,last=0,moved=0
 const mobile=matchMedia('(pointer:coarse)')
 const fit=()=>{me.compact=mobile.matches&&canvas.getBoundingClientRect().width<396}
 let frames=0,paintCost=0
 fit()
 const strike=()=>{cast=performance.now();me.combo=(me.combo+1)%3}
 canvas.onkeydown=e=>{
  if(e.key==='ArrowRight')goal+=.48
  else if(e.key==='ArrowLeft')goal-=.48
  else if(e.key==='Enter'||e.key===' ')strike()
  else return
  e.preventDefault()
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  drag=e.clientX;moved=0
 }
 canvas.onpointermove=e=>{
  if(!e.isPrimary||drag==null)return
  const dx=e.clientX-drag
  drag=e.clientX;moved+=Math.abs(dx);goal+=dx*5/canvas.getBoundingClientRect().width
 }
 canvas.onpointerup=e=>{
  if(!e.isPrimary)return
  if(drag!=null&&moved<6)strike()
  drag=null
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
 function paint(now){
  if(!canvas.isConnected)return
  requestAnimationFrame(paint)
  if(document.hidden||now-last<(drag==null&&now-cast>700?30:14))return
  const start=performance.now(),delta=Math.min(65,now-last)
  last=now
  yaw+=(goal-yaw)*(1-Math.exp(-delta/43))
  if(!dressed){
   c.clearRect(0,0,canvas.width,canvas.height);c.fillStyle='#ffdfa8';c.font='20px "Microsoft YaHei"';c.textAlign='center'
   c.fillText('✦　正在装配衣甲　✦',279,332);return
  }
  canvas.dataset.ready='true'
  const special=me.route&&(me.demo||me.combo===1)
  const id=special?routes[me.route].skill:me.route==='trapper'?'quarrel':job==='blade'&&me.combo===2?'stab':jobs[job].skills[0]
  const spec=skills[id],elapsed=(now-cast-100)*.046
  const charge=spec.charge?Math.max(0,Math.min(16,elapsed-spec.hold)):0
  const t=elapsed-charge
  me.cast=t>=0&&t<spec.end?{id,t,charge:charge*spec.charge/16||0}:null
  const speaking=talking()===job
  const cue=speaking?performancePose(job,progressVoice()):0
  me.salute=(me.salute||0)+(cue-(me.salute||0))*(1-Math.exp(-delta/65))
  me.feeling=speaking?expression(job,undefined,job==='mage'||job==='tech'?.78:-.22):null
  const r=animate(me,now*.06,cache)
  turntable(cache,r,yaw+.032*Math.sin(now*.0018)+.032*(me.feeling?.accent||0)+.17*me.salute,delta)
  c.clearRect(0,0,canvas.width,canvas.height);c.save()
  currentRig=r
  camera.prepare(id,t,skills[id].end,r.yaw,delta)
  drawModel(c,r,me,false);c.restore()
  if(!me.compact&&mobile.matches){
   paintCost+=performance.now()-start
   if(++frames===24){
    if(paintCost/frames>15)me.compact=true
    frames=paintCost=0
   }
  }
 }
 requestAnimationFrame(paint)
 return {strike,fit,rotate:d=>{goal+=d},update(hero){
  if(hero.job!==job||slotId!==(hero.role||hero.save)||hero.route!==me.route){
   slotId=hero.role||hero.save
   job=me.job=hero.job
   cast=-1e4;me.combo=0;me.salute=0
   for(const k in cache)delete cache[k]
  }
  me.demo=!!hero.demo;me.route=hero.route;me.signet=hero.signet||0;me.look=hero.look||0
  last=0
 }}
}
