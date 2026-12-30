import {remotePaints,crowdPaints} from './budget.js'
import {turntable} from './kinetics.js'
import {previewFrame} from './framing.js'
import {performancePose,portraitAngle,facing} from './balance.js'
import {progressVoice} from '../audio/dialogue.js'
import {talking,expression} from '../audio/dialogue.js'
import {faceReady,headReady} from './visage.js'
import {fabrics} from './mesh.js'
export const wardrobe=Promise.all([fabrics,faceReady])
import {jobs,routes,skills} from '/config/game.js'
import {beast,fallen} from './bestiary.js'
import {collectFallen} from './defeat.js'
import {animate} from './rig.js'
import {studioDevice} from './studio.js'
import {drawModel} from './models.js'
import {trail} from './trails.js'
const tracks=new Map()
// Use a GPU-backed 2D layer only while the shared WebGL target is active.
function surface(hardware=false){
 const canvas=document.createElement('canvas')
 canvas.width=430;canvas.height=328
 const context=canvas.getContext('2d',{willReadFrequently:!hardware})
 canvas.addEventListener('contextrestored',()=>context.setTransform(1,0,0,1,205,302))
 context.translate(205,302)
 return {canvas,context,hardware}
}
function stamp(ctx,slot){
 const box=slot.box
 if(box)ctx.drawImage(slot.canvas,box[0],box[1],box[2],box[3],box[0]-205,box[1]-302,box[2],box[3])
 else ctx.drawImage(slot.canvas,-205,-302)
}
const echoSkills=new Set(['dance','eclipse','execute','claw','ambush','reprisal','nova','ambit','ult_nightblade','ult_twin','night'])
function afterimage(cache,p,clock,hardware){
 if(!p.dash&&!(p.cast&&p.cast.t<33&&echoSkills.has(p.cast.id)))return
 if(cache.ghosts.length&&clock-cache.ghosts.at(-1).at<=2)return
 let image=cache.pool.pop()
 if(!image||image.hardware!==hardware||image.context.isContextLost?.())image=surface(hardware)
 image.context.clearRect(-205,-302,430,328)
 cache.ghosts.push({at:clock,x:p.x,y:p.z-p.h,image})
 return image.context
}
function assemble(cache,p,rig,clock,low,hardware){
 let slot=cache.layer
 if(!slot||slot.hardware!==hardware||slot.context.isContextLost?.())cache.layer=slot=surface(hardware)
 const q=slot.context
 if(slot.box)q.clearRect(slot.box[0]-205,slot.box[1]-302,slot.box[2],slot.box[3])
 else q.clearRect(-205,-302,430,328)
 slot.box=drawModel(q,rig,hardware?{...p,studio:true}:p,low,!hardware)
 const echo=afterimage(cache,p,clock,hardware)
 if(echo)stamp(echo,slot)
}
export function resetActors(){tracks.clear()}
let scene=null
// Defeated monsters collapse beneath the living fighters.
export function remains(c,g,time,visible,low){
 scene=[g.wild?1:0,g.area,g.zone,g.pocket,g.map,g.room,g.wave].join()
 for(const cache of collectFallen(tracks,g.mobs,time,scene,visible)){
  c.save();c.translate(cache.mob.x,480+cache.mob.z)
  fallen(c,cache.mob,cache,time,low);c.restore()
 }
}
export const art={}
export function loadArt(id){
 if(!art[id].src)art[id].src='client/media/'+id+'.webp?v='+(id==='stations'?'130':['soil','overland'].includes(id)?'092':'040')
 return art[id]
}
for(const id of ['stations','overland','soil','legends','faces','wilds','vista','blade','mage','enemies','bridge','heroes','harbor','inferno','wardens','frontier','grove','rift','residents','nightmares','wanderers','wharf','market','shrine','citadel','sanctum','items']){
 const img=new Image()
 img.decoding='async'
 img.fetchPriority=id==='wharf'?'high':['soil','overland','vista'].includes(id)?'auto':'low'
 if(['bridge','vista'].includes(id))img.src='client/media/'+id+'.webp?v=021'
 if(id==='wharf')img.src='client/media/wharf.webp?v=040'
 art[id]=img
}
export function planCostumes(players,id,time,quality,frame,visible,elapsed){
 return remotePaints(players,id,time,quality,tracks,frame,visible,elapsed,quality>0&&players.length>=3&&!studioDevice())
}
export function streetCostumes(visible,time,quality,moving){
 return crowdPaints(visible,time,tracks,quality,moving)
}
// A push-off leaves a short, shallow fan of dust where the toe just
// released. Evaluate from stride distance so the effect never accumulates.
function pushOff(c,r,p){
 if(r.clip!=='run'||p.stroll||!p.hp||p.h||p.cast)return
 const u=(r.phase+.62)%.5
 if(u>.298)return
 const t=u/.298,x=-(28+u*148)*p.face
 c.save();c.translate(x,0);c.scale(p.face,1)
 c.globalAlpha*=.51*(1-t*t);c.fillStyle='#e0ddff'
 c.beginPath();c.ellipse(-4-10*t,0,4+20*t,1.76+1.82*t,0,0,6.29);c.fill()
 const color=jobs[p.job]?.color||'#e8e2fc'
 for(let i=0;i<5;i++){
  const a=(8+i*5.98)*t,b=(3+i%3*6.04)*Math.sin(t*Math.PI*.88)
  c.fillStyle=i===2?color:'#fceccc'
  c.beginPath();c.moveTo(-a,-b)
  c.lineTo(-a-3-7.32*t,-b-2.15);c.lineTo(-a+1,-b-1.67);c.fill()
 }
 c.restore()
}
export function actor(c,p,time,clock,throttle=false,plan=null,local=false,team=false){
 c.save()
 if(p.job!=null){
  if(!tracks.has(p.id))tracks.set(p.id,{ghosts:[],pool:[]})
  const cache=tracks.get(p.id),rig=animate(p,clock,cache)
  cache.seen=time
  if((local||p.inTown&&!throttle)&&!p.light)pushOff(c,rig,p)
  if(tracks.size>32)for(const [id,q] of tracks)if(time-(q.seen??q.at)>4500)tracks.delete(id)
  // The hero in town has neither afterimages nor attacks. Composite the
  // mesh directly at its world transform to avoid an extra readback.
  if(p.inTown&&p.studio&&!p.citizen){
   drawModel(c,rig,p,!!p.light)
   c.restore()
   return
  }
  while(cache.ghosts.length&&clock-cache.ghosts[0].at>=8)cache.pool.push(cache.ghosts.shift().image)
  for(const q of cache.ghosts){
   c.save();c.translate(q.x-p.x,q.y-p.z+p.h)
   c.globalAlpha*=.28*(1-(clock-q.at)/8)
   c.drawImage(q.image.canvas,-205,-302);c.restore()
  }
  trail(c,p,rig,throttle||p.light)
  if(!p.hp)c.globalAlpha*=.65
  // A dungeon shares one depth target across its four heroes. Retain
  // only the final 2D layers for allies, and at most one local snapshot
  // every three ticks for dodge trails. Open fields may have eleven peers.
  // Sample walkers into their own small layer from the same depth
  // target as the local hero. There is still only one WebGL context.
  const wantsLayer=p.crowd||!p.inTown&&!p.citizen&&(local||team)
  const hardware=!!(wantsLayer&&headReady(p)&&studioDevice())
  if(local&&hardware){
   const echo=afterimage(cache,p,clock,true)
   drawModel(c,rig,{...p,studio:true,echo},!!p.light)
   c.restore()
   return rig
  }
  // Reuse the most recent costume between remote animation samples.
  // Position, facing and trails still update on every paint.
  const due=plan?plan.has(p.id):time-cache.drawn>=(p.citizen?48:41)||p.dash||cache.action!==p.cast?.id||Math.abs(rig.yaw-(cache.yaw??0))>.12
  if(!throttle||!cache.layer||cache.layer.hardware!==hardware||cache.layer.context.isContextLost?.()||due){
   assemble(cache,p,rig,clock,throttle||p.light,hardware)
   cache.drawn=time;cache.yaw=rig.yaw;cache.action=p.cast?.id;cache.face=p.face
  }
  stamp(c,cache.layer)
  c.restore()
  return rig
 }else{
  const id='mob:'+p.id
  if(!tracks.has(id))tracks.set(id,{})
  const cache=tracks.get(id)
  cache.scene=scene
  beast(c,p,cache,time,throttle)
 }
 c.restore()
}
// Give the raised weapon and the face their own space on first selection.
// Keep the drag angle while comparing clothes or branches of the same hero.
export function preview(job,style={}){
 const canvas=document.querySelector('#portrait'),c=canvas.getContext('2d')
 const camera=previewFrame()
 let currentRig,slotId=style.role||style.save
 const cache={},me={job,look:style.look||0,signet:style.signet||0,route:style.route,hp:1,h:0,face:1,inTown:true,preview:true,studio:true,combo:0,
  frame(ctx,...bounds){
   camera(ctx,...bounds)
   if(near>.001){
    const t=near*near*(3-2*near)
    const {neck,yaw}=currentRig
    const scale=1+1.58*t
    const targetX=neck[0]*Math.cos(yaw)
    ctx.translate(-targetX*t*scale,-109+12*t)
    ctx.scale(scale,scale)
    ctx.translate(0,109-(neck[1]+109)*t)
   }
   if(me.cast){
    ctx.save()
    ctx.globalAlpha=.88
    trail(ctx,me,currentRig,me.compact)
    ctx.restore()
   }
  }
 }
 let dressed=false
 wardrobe.then(()=>{dressed=true})
 let yaw=facing[job]??.978,goal=yaw,drag=null,cast=-1e4,last=0,moved=0,stood=0,near=0,priorYaw=null
 const mobile=matchMedia('(pointer:coarse)')
 const fit=()=>{me.compact=mobile.matches&&canvas.getBoundingClientRect().width<328}
 let frames=0,paintCost=0
 fit()
 const strike=()=>{cast=performance.now();me.combo=(me.combo+1)%3;focus(false)}
 function focus(on,headOn=false){
  if(on&&!me.closeUp)priorYaw=goal
  else if(!on&&priorYaw!=null){
   goal=priorYaw+Math.round((yaw-priorYaw)/(2*Math.PI))*Math.PI*2
   priorYaw=null
  }
  me.closeUp=!!on
  if(on){
   const face=Math.PI*(headOn?.5:.476)
   goal=face+Math.round((yaw-face)/(Math.PI*2))*Math.PI*2
   cast=-1e4
  }
  canvas.dataset.detail=String(!!on)
  const lens=document.querySelector('#closer')
  if(lens){
   lens.textContent=on?'查看全身':'近看面容'
   lens.setAttribute('aria-pressed',String(!!on))
  }
 }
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
  near+=((me.closeUp?1:0)-near)*(1-Math.exp(-delta/86))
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
  if(!stood||me.cast||now-stood>120000)stood=now
  me.restAge=(now-stood)*.06
  const speaking=talking()===job
  const cue=speaking?performancePose(job,progressVoice()):0
  me.salute=(me.salute||0)+(cue-(me.salute||0))*(1-Math.exp(-delta/65))
  me.feeling=speaking?expression(job,undefined,job==='mage'||job==='tech'?.78:-.22):null
  me.detail=near>.874
  me.pocket=mobile.matches
  me.rotating=drag!=null
  me.lens=near*near*(3-2*near)
  const r=animate(me,now*.06,cache)
  turntable(cache,r,portraitAngle(me,yaw,now),delta)
  c.clearRect(0,0,canvas.width,canvas.height);c.save()
  currentRig=r
  camera.prepare(id,t,skills[id].end,r.yaw,delta)
  drawModel(c,r,me,false);c.restore()
  if(canvas.dataset.renderer!==me.renderer)canvas.dataset.renderer=me.renderer
  if(near>.06){
   c.save();c.globalCompositeOperation='destination-in'
   const fade=c.createLinearGradient(0,420,0,585)
   fade.addColorStop(0,'#000');fade.addColorStop(1,'rgba(0,0,0,'+(1-near)+')')
   c.fillStyle=fade;c.fillRect(0,0,canvas.width,canvas.height);c.restore()
  }
  if(!me.detail&&!me.compact&&mobile.matches){
   paintCost+=performance.now()-start
   if(++frames===24){
    if(paintCost/frames>15)me.compact=true
    frames=paintCost=0
   }
  }
 }
 requestAnimationFrame(paint)
 return {strike,fit,focus,rotate:d=>{goal+=d},update(hero){
  if(hero.job!==job||slotId!==(hero.role||hero.save)||hero.route!==me.route){
   if(hero.job!==job||slotId!==(hero.role||hero.save)){
    focus(false);near=0;drag=null
    yaw=goal=facing[hero.job]??.978
   }
   slotId=hero.role||hero.save
   job=me.job=hero.job
   cast=-1e4;me.combo=0;me.salute=0;stood=0
   for(const k in cache)delete cache[k]
  }
  me.demo=!!hero.demo;me.route=hero.route;me.signet=hero.signet||0;me.look=hero.look||0
  last=0
 }}
}
