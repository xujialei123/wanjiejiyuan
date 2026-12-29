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
 drawRig(q,rig,p,art[p.job])
 if(p.dash&&(!cache.ghosts.length||clock-cache.ghosts.at(-1).at>2)){
  const image=cache.pool.pop()||surface()
  image.context.clearRect(-205,-302,430,328)
  image.context.drawImage(slot.canvas,-205,-302)
  cache.ghosts.push({at:clock,x:p.x,y:p.z-p.h,face:p.face,image})
 }
 return slot.canvas
}
export function resetActors(){tracks.clear()}
export const art={}
for(const id of ['vista','blade','mage','enemies','bridge']){
 const img=new Image()
 img.src='client/art/'+id+'.png'
 art[id]=img
}
// Source rect, pivot x from sheet origin, foot baseline.
const playerFrames={
 blade:[[10,0,470,490,262,459],[515,0,470,490,780,446],[1040,0,480,455,1280,405],
 [8,512,465,510,260,996],[485,520,538,502,732,965],[1030,510,490,514,1260,991]],
 mage:[[10,0,470,490,248,450],[525,0,462,475,782,421],[1032,0,490,408,1285,365],
 [5,520,468,500,240,987],[485,515,539,507,731,982],[1030,440,488,584,1292,986]]
}
const creatures={
 wing:[0,0,596,578,255,484,.226],shell:[623,0,620,560,920,525,.297],
 prism:[0,600,470,640,272,1190,.222],gate:[471,590,783,664,963,1204,.415]
}
function sprite(c,img,[x,y,w,h,px,py],s){
 if(img.naturalWidth)c.drawImage(img,x,y,w,h,(x-px)*s,(y-py)*s,w*s,h*s)
}
export function actor(c,p,time,clock){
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
  c.drawImage(assemble(cache,p,rig,clock),-205,-302)
 }else{
  c.scale(-p.face,1)
  const rect=creatures[p.kind]
  if(p.kind!=='shell')c.translate(0,-18+wave*7)
  if(p.break)c.rotate(-.25)
  else if(p.flash>0){c.translate(p.flash*1.6,0);c.rotate(p.flash*.017)}
  else if(p.warn){
   const f=1-p.warn.t/p.warn.total
   c.translate(13*Math.sin(f*3.14),-Math.sin(f*3.14)*(p.warn.slam?45:5))
   c.rotate(.23*Math.sin(f*3.14)-.17*f**8)
  }else if(p.recoil){c.translate(-p.recoil*2.7,0);c.rotate(-p.recoil*.015)}
  if(p.ice)c.filter='brightness(1.35) hue-rotate(155deg)'
  sprite(c,art.enemies,rect,rect[6])
 }
 c.restore()
}
export async function preview(id){
 await art[id].decode()
 const c=document.querySelector('#portrait')?.getContext('2d')
 if(c){c.clearRect(0,0,580,600);c.save();c.translate(290,520);sprite(c,art[id],playerFrames[id][0],1.13);c.restore()}
}
