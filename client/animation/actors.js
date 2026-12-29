import {monsterSprite} from './rooms.js'
import {animate} from './rig.js'
import {drawRig} from './costume.js'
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
function assemble(cache,p,rig,clock){
 const slot=cache.layer??=surface()
 const q=slot.context
 q.clearRect(-205,-302,430,328)
 drawRig(q,rig,p,art[p.job]||art.heroes)
 if((p.dash||p.cast&&['dance','eclipse','execute','claw','ambush','reprisal','nova','ambush','ambit','ult_nightblade','ult_twin','night'].includes(p.cast.id)&&p.cast.t<33)&&(!cache.ghosts.length||clock-cache.ghosts.at(-1).at>2)){
  const image=cache.pool.pop()||surface()
  image.context.clearRect(-205,-302,430,328)
  image.context.drawImage(slot.canvas,-205,-302)
  cache.ghosts.push({at:clock,x:p.x,y:p.z-p.h,face:p.face,image})
 }
 return slot.canvas
}
export function resetActors(){tracks.clear()}
export const art={}
export function loadArt(id){
 if(!art[id].src)art[id].src='client/media/'+id+'.webp?v=040'
 return art[id]
}
for(const id of ['vista','blade','mage','enemies','bridge','heroes','harbor','inferno','wardens','frontier','grove','rift','residents','nightmares','wanderers','wharf','market','shrine','citadel','sanctum']){
 const img=new Image()
 img.decoding='async'
 img.fetchPriority=id==='heroes'||id==='harbor'||id==='bridge'||id==='enemies'?'low':'auto'
 if(['blade','mage','enemies','bridge','vista'].includes(id))img.src='client/media/'+id+'.webp?v=021'
 art[id]=img
}
// Source rect, pivot x from sheet origin, foot baseline.
const portraits={soul:[0,0,590,581,306,569],tech:[622,0,632,582,931,573],shade:[0,583,620,670,308,1220],saint:[637,563,617,690,955,1231],blade:[10,0,470,490,262,459],mage:[10,0,470,490,248,450]}
const foundry={
 wing:[0,0,600,569,263,495,.245],shell:[602,82,652,428,936,499,.325],
 prism:[40,573,481,530,291,1062,.26],gate:[524,550,730,658,890,1188,.446]
}
const creatures={
 wing:[0,0,596,578,255,484,.226],shell:[623,0,620,560,920,525,.297],
 prism:[0,600,470,640,272,1190,.222],gate:[471,590,783,664,963,1204,.415]
}
function sprite(c,img,[x,y,w,h,px,py],s){
 if(!img.naturalWidth)return
 const ratio=img===art.enemies||img===art.inferno?img.naturalWidth/1254:1
 c.drawImage(img,x*ratio,y*ratio,w*ratio,h*ratio,(x-px)*s,(y-py)*s,w*s,h*s)
}
export function actor(c,p,time,clock,throttle=false){
 const wave=Math.sin(time*.005+p.x*.03)
 c.save()
 if(p.job){
  if(!tracks.has(p.id))tracks.set(p.id,{ghosts:[],pool:[]})
  const cache=tracks.get(p.id),rig=animate(p,clock,cache)
  while(cache.ghosts.length&&clock-cache.ghosts[0].at>=8)cache.pool.push(cache.ghosts.shift().image)
  for(const q of cache.ghosts){
   c.save();c.translate(q.x-p.x,q.y-p.z+p.h);c.scale(q.face,1)
   c.globalAlpha*=.28*(1-(clock-q.at)/8)
   c.drawImage(q.image.canvas,-205,-302);c.restore()
  }
  c.scale(p.face,1)
  trail(c,p,rig)
  if(!p.hp)c.globalAlpha*=.65
  // Reuse the most recent costume between remote animation samples.
  // Position, facing and trails still update on every paint.
  if(!throttle||!cache.layer||time-cache.drawn>=31||p.dash||cache.action!==p.cast?.id){
   assemble(cache,p,rig,clock)
   cache.drawn=time;cache.action=p.cast?.id
  }
  c.drawImage(cache.layer.canvas,-205,-302)
 }else{
  c.scale(-p.face,1)
  const hot=p.forge&&art.inferno.naturalWidth
  const rect=(hot?foundry:creatures)[p.kind]
  if(p.breed==null&&p.kind!=='shell')c.translate(0,-18+wave*7)
  if(p.break)c.rotate(-.25)
  if(p.flash>0){
   const f=p.flash/7,force=-(p.impact||1)*p.face*(p.kind==='gate'?.42:1)
   c.translate(5*force*f,-3*f);c.rotate(force*f*.105);c.scale(1-.12*f,1+.065*f)
  }
  else if(p.warn){
   const f=1-p.warn.t/p.warn.total
   c.translate(13*Math.sin(f*3.14),-Math.sin(f*3.14)*(p.warn.slam?45:5))
   c.rotate(.23*Math.sin(f*3.14)-.17*f**8)
  }else if(p.recoil){c.translate(-p.recoil*2.7,0);c.rotate(-p.recoil*.015)}
  if(p.ice)c.filter='brightness(1.35) hue-rotate(155deg)'
  if(p.breed!=null&&monsterSprite(c,art,p,time)){c.restore();return}
  if(p.kind==='gate'&&p.skin!=null&&art.wardens.naturalWidth){
   const sheet=art.wardens,i=p.skin,w=sheet.naturalWidth/3,h=sheet.naturalHeight
   const top=i<3?0:h*.465,fh=i<3?h*.464:h*.532
   c.drawImage(sheet,(i%3)*w+1,top,w-2,fh,-150,-(i<3?267:295),300,i<3?273:303)
  }else sprite(c,hot?art.inferno:art.enemies,rect,rect[6])
 }
 c.restore()
}
export async function preview(id){
 const img=art[id]||loadArt('heroes')
 const canvas=document.querySelector('#portrait')
 await img.decode()
 if(canvas!==document.querySelector('#portrait'))return
 const c=document.querySelector('#portrait')?.getContext('2d')
 if(c){c.clearRect(0,0,580,600);c.save();c.translate(290,520);sprite(c,img,portraits[id],art[id]?1.13:id==='tech'?.88:.785);c.restore()}
}
