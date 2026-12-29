import {paintSets} from './sets.js'
import {familyOf} from '/config/collections.js'
import {catalog,imprint,sourceLabel} from '/config/codex.js'
import {denLimit} from '/config/hunt.js'
import {emblem} from '../animation/treasure.js'
import {jobs} from '/config/game.js'
import {towns} from '/config/realms.js'
import {slots,qualities,colors} from '/config/armory.js'
import {lockReason} from '/config/unlocks.js'
const groups=['全部','专属','圣物','界域','通用','秘藏']
export const bookTab=target=>({group:'全部',mode:0,slot:-1,choice:target,term:''})
const button=(key,value,label,active='')=>'<button type="button" data-'+key+'="'+value+'" class="'+active+'">'+label+'</button>'
export function paintBook(pane,model,bag,hero,session,dispatch,close,back,inspect){
 const repaint=()=>paintBook(pane,model,bag,hero,session,dispatch,close,back,inspect)
 if(Number.isInteger(model.set))return paintSets(pane,model,bag,hero,dispatch,close,back,inspect,id=>{
  Object.assign(model,bookTab(id),{set:null,part:null,only:false})
  repaint()
 })
 const job=hero.job,rows=catalog(job),seen=bag.codex||{}
 const collected=r=>Object.hasOwn(seen,r.id)
 const count=group=>rows.filter(r=>group==='全部'||r.group===group)
 const present=new Map()
 for(const x of bag.items){
  const k=imprint(x),old=present.get(k)
  if(!old||bag.worn.includes(x.uid)||!bag.worn.includes(old.uid)&&old.tier<x.tier)present.set(k,x)
 }
 const show=r=>model.mode===0||[true,!collected(r),collected(r),present.has(r.id),r.id===bag.target][model.mode]
 const old=pane.querySelector('.bookShelf')?.scrollTop||0
 const done=rows.filter(collected).length
 const state=r=>!collected(r)?'未收录':!present.has(r.id)?'已收录':bag.worn.includes(present.get(r.id).uid)?'已穿戴':'在包裹'
 const tier=r=>seen[r.id]>=0?seen[r.id]:r.tier
 const icon=r=>emblem({...r,tier:tier(r)},job)
 const groupButtons=groups.map(g=>{
  const part=count(g)
  return button('group',g,g+' <small>'+part.filter(collected).length+'/'+part.length+'</small>',model.group===g?'picked':'')
 }).join('')
 pane.innerHTML='<header class="bookTop"><strong>装备图鉴</strong><span>'+jobs[job].name+'</span><b>✦ '+done+' / '+rows.length+'</b><progress aria-label="收集进度" value="'+done+'" max="'+rows.length+'"></progress>'+button('book','sets','套装图鉴','bookSets')+button('book','back','包裹')+button('book','close','关闭')+'</header>'+
 '<div class="bookNav">'+groupButtons+'</div><div class="bookBody"><div class="bookList"><div class="bookFilter">'+
 '<input type="search" aria-label="查找装备" maxlength="24" placeholder="名称、套装或怪物">'+
 '<select aria-label="部位筛选">'+['全部部位',...slots].map((s,i)=>'<option value="'+(i-1)+'">'+s+'</option>').join('')+'</select>'+
 '<select aria-label="收录筛选">'+['全部状态','未收录','已收录','持有中','追踪中'].map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select>'+
 '</div><div class="bookShelf"></div></div><div class="bookEntry"></div></div><footer>按角色收录，分解或掉落后保留记录。图鉴不会增加战力。</footer>'
 const shelf=pane.querySelector('.bookShelf'),detail=pane.querySelector('.bookEntry')
 const input=pane.querySelector('input'),[type,mode]=pane.querySelectorAll('select')
 input.value=model.term;type.value=model.slot;mode.value=model.mode
 function render(reset){
  const visible=count(model.group).filter(r=>show(r)&&(model.slot<0||model.slot===r.slot)&&[r.name,r.family,r.source,slots[r.slot],towns[r.area].name].some(s=>s.includes(model.term.trim())))
  const choice=visible.find(x=>x.id===model.choice)||visible[0]
  model.choice=choice?.id
  const top=reset?0:shelf.scrollTop
  shelf.innerHTML=visible.map(r=>button('item',r.id,icon(r)+'<span>'+r.name+'<small>'+(r.id===bag.target?'★ ':'')+state(r)+'</small></span>',(r.id===choice?.id?'picked ':'')+(collected(r)?'owned':'missing'))).join('')||
   '<div class="bookBlank">没有匹配的装备<br>'+button('book','reset','清除筛选')+'</div>'
  shelf.scrollTop=top
  detail.scrollTop=0
  if(!choice){
   detail.innerHTML='<div class="bookBlank">已收录 '+done+' / '+rows.length+'<p>试试选择其他部位或套装。</p></div>'
   return
  }
  const r=choice,held=present.get(r.id),target=r.id===bag.target
  const family=rows.filter(q=>q.family===r.family)
  const map=r.target==='wild'?r.area*2:r.target==='npc2'?8:+r.target.slice(4)
  const why=session&&lockReason(session,map)
  const canGo=session?.stage==='lobby'&&!session.gate&&!why&&(hero.id===session.host||r.area===session.area&&r.target==='npc2')
  const history=seen[r.id]>=0?'最高 · '+qualities[seen[r.id]]:collected(r)?'已收录':'尚未收录'
  const color=collected(r)?colors[tier(r)]:'#ddba86'
  detail.innerHTML='<div class="bookIdentity" style="--shine:'+color+'">'+icon(r)+'<div><small>'+r.family+' · '+slots[r.slot]+'</small><h3>'+r.name+'</h3><span>'+history+(held?'　'+state(r):'')+'</span></div></div>'+
   '<div class="bookActions">'+button('book','pin',target?'取消追踪':'☆ 追踪',target?'picked':'')+(held?button('book','inspect','查看实物'):'')+
   (canGo?button('book','go',r.area===session.area?'前往入口':'切换城镇','primary'):'')+'</div>'+
   '<h4>获取途径　·　'+sourceLabel(r)+'</h4><p>'+r.source+'</p>'+
   (r.hunt!=null?'<p class="gold">本角色保底还需 '+(denLimit-(bag.huntPity?.[r.hunt]||0))+' 次讨伐 · 请预留背包空间</p>':'')+
   (why?'<p class="blocked">未开放　'+why+'</p>':canGo?'':'<p>返回城镇后，队长可带队前往。</p>')+
   (familyOf(r)>=0?button('book','family','查看套装与缺件　›','seeSet'):'')+
   '<h4>'+r.family+(family.length>1?'　'+family.filter(collected).length+' / '+family.length:'')+'</h4><p>'+r.detail+'</p>'+
   (family.length>1?'<div class="bookSet">'+family.map(q=>button('item',q.id,(collected(q)?'✓ ':'')+(q.group==='圣物'?'圣物':slots[q.slot]),q.id===r.id?'picked':collected(q)?'known':'')).join('')+'</div>':'')
  detail.onclick=e=>{
   const action=e.target.closest('button')?.dataset.book
   if(action==='inspect'&&held){e.stopPropagation();return inspect(held.uid)}
   if(action==='pin')dispatch('armory',{op:'pin',key:target?null:r.id})
   if(action==='go'&&canGo){
    close()
    if(r.area!==session.area)dispatch('area',{area:r.area})
    else document.getElementById(r.target)?.click()
   }
  }
 }
 function filter(){
  model.term=input.value;model.slot=+type.value;model.mode=+mode.value
  render(true)
 }
 input.oninput=filter;type.onchange=mode.onchange=filter
 pane.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const {group,item,book}=b.dataset
  if(book==='sets'||book==='family'){
   const family=familyOf(rows.find(q=>q.id===model.choice)||{id:''})
   model.set=book==='family'?family:bag.pinSet??(family>=0?family:0)
   model.part=book==='family'?rows.find(q=>q.id===model.choice)?.slot:null
   return repaint()
  }
  if(book==='close')return close()
  if(book==='back')return back()
  if(book==='reset'||group){
   Object.assign(model,bookTab(null),{group:group||'全部'})
   return paintBook(pane,model,bag,hero,session,dispatch,close,back,inspect)
  }
  if(item){
   const familyClick=detail.contains(b)
   if(familyClick){Object.assign(model,bookTab(item));return paintBook(pane,model,bag,hero,session,dispatch,close,back,inspect)}
   model.choice=item
   render(false)
  }
 }
 render(false)
 shelf.scrollTop=old
 const current=pane.querySelector('.bookNav .picked')
 if(current)current.parentElement.scrollLeft=Math.max(0,current.offsetLeft-current.parentElement.clientWidth/2+current.clientWidth/2)
 const chosen=shelf.querySelector('.picked')
 if(chosen&&(chosen.offsetTop<shelf.scrollTop||chosen.offsetTop+chosen.offsetHeight>shelf.scrollTop+shelf.clientHeight))shelf.scrollTop=Math.max(0,chosen.offsetTop-5)
}
