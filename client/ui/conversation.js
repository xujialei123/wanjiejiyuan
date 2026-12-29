import {say,talking,expression,silence} from '../audio/dialogue.js'
import {animate} from '../animation/rig.js'
import {drawModel} from '../animation/models.js'
import {wardrobe} from '../animation/actors.js'
import {cast} from '/config/cast.js'
let raf,session
export function endConversation(){
 cancelAnimationFrame(raf)
 if(session)silence()
 session=null
}
export function converse(pane,n,initial){
 const canvas=pane.querySelector('.speaker canvas')
 if(!canvas)return
 const c=canvas.getContext('2d')
 if(session?.n!==n||session.initial!==initial){
  endConversation()
  session={n,initial,rig:{},last:0}
  say(initial)
 }
 const active=session
 cancelAnimationFrame(raf)
 function draw(now){
  if(session!==active||!canvas.isConnected||!pane.open)return
  raf=requestAnimationFrame(draw)
  if(document.hidden||now-active.last<(talking()?39:83))return
  active.last=now
  const key=talking(),speaks=cast[key]?.who===n
  const feeling=speaks?expression(key,undefined,key.startsWith('hi')?[.9,.86,-.42,-.34][n]:key.startsWith('reply')?[.66,.84,.18,.52][n]:-.46):expression('',0,.18)
  const p={job:n,preview:true,citizen:true,hp:1,h:0,walk:false,step:0,speed:0,away:true,dialogue:true,gesture:.21+.21*Math.sin(now*.003),nod:feeling.accent,face:1,inTown:true,feeling}
  const r=animate(p,now*.06,active.rig)
  r.yaw=.75+.06*Math.sin(now*.001);r.gaze+=.05*feeling.accent
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,256,256);c.translate(120,674);c.scale(3.43,3.43)
  drawModel(c,r,p,false)
 }
 wardrobe.then(()=>{if(session===active&&canvas.isConnected)raf=requestAnimationFrame(draw)})
}
