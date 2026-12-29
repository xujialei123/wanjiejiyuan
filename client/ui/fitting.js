import {signet} from '/config/identity.js'
import {slots,rating} from '/config/armory.js'
import {wardrobe} from '/config/collections.js'
import {turntable} from '../animation/kinetics.js'
import {animate} from '../animation/rig.js'
import {drawModel} from '../animation/models.js'
import {wardrobe as dressed} from '../animation/actors.js'
import {ask} from './prompt.js'
import {sigil} from './sigil.js'

const stats=[['atk','攻击','%'],['life','生命',''],['poise','破韧','%'],['haste','冷却','%'],['star','星能','']]
const badge=(code,i)=>code===8?i===7:code!==0&&(code-1)%8===i
const signed=n=>n>0?'+'+n:String(n)
function lookup(code){
 return code===8?7:(code-1)%8
}
// Preview the very same visible mask the server will send to the party.
// The display-only demo never fabricates items in the player's inventory.
export function fitting(hero,bag,i,plan,warnings=[]){
 const groups=wardrobe(hero.job),group=groups[i],actual=signet(bag)
 const final=plan?signet({...bag,worn:plan.chosen}):((actual&0x0fffffff)|((i===7?8:i+9)<<28))>>>0
 const code=final>>>28,crest=code?groups[lookup(code)]:null
 const body=document.createElement('div')
 body.className='fitView'
 const delta=plan?stats.map(([k,label,unit])=>{
  const n=plan.after[k]-plan.before[k]
  return n?'<span class="'+(n>0?'gain':'cost')+'">'+label+' '+signed(n)+unit+'</span>':''
 }).join(''):''
 const silhouette='<div class="turnPose"><canvas width="440" height="504" aria-label="左右拖动旋转试衣模型" tabindex="0"></canvas>'+
  '<div class="fitKeys"><button data-look="live">当前</button><button data-look="try" class="selected">'+(plan?'试穿':'满套徽记')+'</button></div></div>'
 const note=!plan?'仅展示徽记在衣甲上的样子，不会添加装备或改变属性。':
  crest?'显示'+crest.name+'徽记。'+(badge(code,i)?'':'已有更高优先级的套装，效果仍可同时生效。'):'通用和界域套装穿满四件后点亮胸章。'
 const summary=plan?'<div class="fitRating">战力 '+rating(hero.job,plan.before)+' → '+rating(hero.job,plan.after)+'</div><div class="fitStats">'+delta+'</div>'+
  plan.changes.map(({old,item})=>'<div class="fitItem"><b>'+slots[item.slot]+'</b><span>'+(old?.name||'空位')+' → '+item.name+'</span></div>').join('')+
  (i<3?'<p>切换至'+group.name+'流派</p>':'')+(warnings.length?'<p class="cost">将失效　'+warnings.join('、')+'</p>':'')+
  '<p>原装备保留在包裹，已有配装方案不会被覆盖。</p>':
  '<div class="fitBadge">'+sigil(group.icon)+'<b>'+group.name+'</b></div><p>'+(i===7?'穿齐职业双件后会佩戴专属徽记。':'穿齐四件点亮胸章，六件展开金翼与坠晶。')+'</p><p>同时满足多套条件时，优先显示六件，其次是四件，同档优先展示界域套装。</p>'
 body.innerHTML=silhouette+'<div class="fitText">'+summary+'<p class="fitNote">'+note+'</p></div>'
 const cv=body.querySelector('canvas'),ctx=cv.getContext('2d')
 const seen=matchMedia('(prefers-reduced-motion: reduce)').matches
 const cache={},model={job:hero.job,look:hero.look||0,route:hero.route,hp:1,h:0,inTown:true,preview:true,studio:true,face:1,signet:final}
 const touch=matchMedia('(pointer:coarse)').matches
 model.compact=touch&&innerWidth<550
 let yaw=1.38,angle=yaw,drag=null,at=0,dirty=true,tick=51
 for(const btn of body.querySelectorAll('button'))btn.onclick=()=>{
  model.signet=btn.dataset.look==='live'?actual:final
  for(const other of body.querySelectorAll('button'))other.classList.toggle('selected',other===btn)
  dirty=true
 }
 cv.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  cv.setPointerCapture(e.pointerId)
  drag=e.clientX
 }
 cv.onpointermove=e=>{
  if(!e.isPrimary||drag==null)return
  angle+=(e.clientX-drag)*5.5/cv.getBoundingClientRect().width
  drag=e.clientX;dirty=true
 }
 cv.onpointerup=cv.onlostpointercapture=cv.onpointercancel=()=>{drag=null}
 cv.onkeydown=e=>{
  if(e.key==='ArrowRight')angle+=.47
  else if(e.key==='ArrowLeft')angle-=.47
  else return
  dirty=true;e.preventDefault()
 }
 model.frame=(c,L,T,R,B)=>{
  const size=Math.min(2.28,420/(R-L),465/Math.max(1,-T))
  const center=Math.min(430-R*size,Math.max(10-L*size,220))
  c.translate(center,475)
  c.scale(size,size)
 }
 function paint(now){
  if(!cv.isConnected||!cv.closest('dialog[open]'))return
  requestAnimationFrame(paint)
  if(document.hidden||seen&&!dirty||!dirty&&now-at<(drag===null?42:16))return
  const ms=Math.min(now-at,60)
  at=now;dirty=false
  if(!seen)tick+=ms*.06
  yaw=seen?angle:yaw+(angle-yaw)*(1-Math.exp(-ms/45))
  const rig=animate(model,tick,cache)
  turntable(cache,rig,yaw,ms)
  ctx.clearRect(0,0,440,504);ctx.save()
  const start=performance.now()
  drawModel(ctx,rig,model,false)
  if(touch&&performance.now()-start>22)model.compact=true
  ctx.restore()
  cv.dataset.visible=String(model.signet)
 }
 const request=ask(group.name+' · '+(plan?'穿至 '+plan.next+' 件':'徽记预览'),body,plan?'确认穿戴':'返回图鉴',false,!plan)
 dressed.then(()=>requestAnimationFrame(paint))
 return request
}
