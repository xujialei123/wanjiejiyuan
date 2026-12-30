import {errands,routesOfPost,stateOf,lockNote,stepLabel,sideFocus} from '/config/errands.js'
import {cards,postalCount,letter,rewardSlots,equipmentName,prizes,cardLimit} from '/config/post.js'
import {completion} from '/config/collections.js'
import {residents,towns} from '/config/realms.js'
import {capacity} from '/config/armory.js'
import {jobs} from '/config/game.js'
import {lockReason} from '/config/unlocks.js'
import {voiceButton,say} from '../audio/dialogue.js'
import {converse} from './conversation.js'
import {ask} from './prompt.js'
import {sigil} from './sigil.js'
import {openBag} from './armory.js'
import {colors,qualities} from '/config/armory.js'
import {emblem} from '../animation/treasure.js'

const states={ready:'可交付',active:'进行中',done:'已完成',new:'可接取',locked:'未解锁'}
const button=(key,value,label,style='',disabled=false)=>'<button data-'+key+'="'+value+'" class="'+style+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
const action=(value,label,style,disabled)=>button('desk',value,label,style,disabled)
const row=(q,j)=>'<small>第 '+(q.part+1)+' 封　·　'+states[stateOf(j,q)]+'</small><strong>'+q.title+'</strong>'
const completed=(j,i)=>errands.filter(q=>(i==null||q.area===i)&&stateOf(j,q)==='done').length
const rewards=q=>'<div class="rewards">'+sigil(14)+'<div>'+prizes(q).map(g=>'<span>'+g+'</span>').join('')+'</div></div>'
const voice=(q,reply=false)=>(reply?'reply':'post')+q.id
const deskTabs=['side','sideTalk','stamp','mail','compose']
export function commission(j,area,n){
 const q=errands.find(q=>q.area===area&&q.npc===n&&['ready','active','new'].includes(stateOf(j,q)))
 if(!q)return ''
 return button('commission',q.id,sigil(8+area)+'<span><small>支线　·　'+routesOfPost[area].name+'</small><strong>'+q.title+'</strong></span><b>'+states[stateOf(j,q)]+'　›</b>','commission')
}
export function sideHome(j,area){
 return (sideFocus(j)||errands.find(q=>q.area===area&&['ready','active','new'].includes(stateOf(j,q)))||errands[area*4]).id
}
const objectives=(j,q)=>{
 const s=j.errands?.[q.id]
 return '<div class="objectives">'+q.steps.map(([k,n,name])=>{
  const count=s?.[k]||0,done=count>=n
  return '<div class="'+(done?'met':'')+'"><i>'+(done?'✓':'◇')+'</i>'+name+'<b>'+count+'/'+n+'</b></div>'
 }).join('')+'</div>'
}
export function deskUI(pane,show,dismiss){
 let order='',filter=0,picked=-1,card=0,to='',prev='',scroll=0
 function reset(){prev='';order='';filter=0;picked=-1;card=0;to='';scroll=0}
 function paint(tab,n,context,b){
  if(!deskTabs.includes(tab)){pane.classList.remove('postDesk');reset();return false}
  const {me,state,send,walk,host}=context,j=b.journal,box=j.inbox||{},area=state.area,job=me.job
  const stamp=tab==='stamp',talk=tab==='sideTalk',reading=tab==='mail',compose=tab==='compose'
  const q=errands[n],arc=q&&routesOfPost[q.area],status=q&&stateOf(j,q),id=tab+'-'+n
  const returning=status==='ready'||status==='done'
  const change=prev!==id
  if(change){order='';picked=-1}
  prev=id
  const y=change?0:pane.querySelector('.deskDetail')?.scrollTop||0
  const oldList=pane.querySelector('.deskList')
  if(oldList?.offsetHeight)scroll=oldList.scrollTop
  const yList=scroll
  if((talk||stamp)&&(!q||q.area!==area)){dismiss();return true}
  let town=tab==='side'||talk?q.area:area,title='',tools='',tabs='',list='',body='',actions='',help='',icon=13,showList=false,rootClass=tab==='side'?'sideLetters':tab
  const next=()=>action('next','下一封','primary')
  const go=()=>{
   if(status==='done')return action('receipt','查看回信','primary')+(q.part<3?next():action('all','支线目录'))
   const target=q.part===2&&status==='active'?q.map:q.area*2,why=lockReason(state,target)
   if(status==='locked'||why)return '<small>'+(status==='locked'?lockNote(j,q):why)+'</small>'+action('areas','查看航线')
   if(area!==q.area)return action('region',host?'前往'+towns[q.area].name:'等待队长带队','primary',!host)
   const visible=state.gate?'回到入口':status==='new'||status==='ready'?'找'+residents[q.npc][1]:q.part===0?'前往调查':q.part===2?'前往副本':'前往野外'
   return action('go',visible,'primary')
  }
  if(tab==='side'){
   title='四城来信';tools='<b>'+completed(j)+' / 16</b>'+action('box','邮箱')
   help='支线 · 进度随角色保留，交付后到邮箱取回谢礼'
   tabs=towns.map((town,i)=>button('city',i,town.name+' <small>'+completed(j,i)+'/4</small>',i===q.area?'chosen':'')).join('')
   list=errands.slice(q.area*4,q.area*4+4).map(t=>button('story',t.id,'<span>'+row(t,j)+'</span>'+ (j.pinnedErrand===t.id?'<b>✦</b>':'<i>›</i>'),(q.id===t.id?'chosen ':'')+stateOf(j,t))).join('')
   body='<div class="station">'+sigil(8+q.area)+'<div><small>'+arc.name+'　/　'+(q.part+1)+' · 4</small><h3>'+q.title+'</h3></div></div>'
   if(status==='locked'){
    body+='<p class="deskNote">下一封来信还在路上。'+lockNote(j,q)+'，再来找'+residents[q.npc][1]+'。</p>'
   }else{
    body+='<div class="noteText"><b>'+residents[q.npc][1]+'</b>　'+q.intro+' '+voiceButton(voice(q))+'</div>'
    if(status==='done')body+='<div class="noteText"><b>交付时</b>　'+q.answer+' '+voiceButton(voice(q,true))+'</div>'
    body+='<p class="placeName">◇ '+q.place+'</p>'+objectives(j,q)
    if(status!=='done')body+='<p class="deskNote">'+q.tip+'</p>'
   }
   body+=rewards(q)
   actions=(status==='active'||status==='ready'?action('pin',j.pinnedErrand===n?'取消追踪':'追踪'):'')+go()
  }else if(talk){
   title=residents[q.npc].slice(0,2).join(' · ')
   icon=q.area+8
   tools=action('all','支线手记')
   help=arc.name+'　/　'+(q.part+1)+'　·　'+states[status]
   body='<div class="speaker"><canvas width="256" height="256"></canvas><div><h3>'+q.title+'</h3><span>'+(returning?q.answer:q.intro)+'</span> '+voiceButton(voice(q,returning))+'</div></div>'
   if(status==='done'){
    body+='<div class="signed">'+sigil(12)+'<div><b>回信已送达</b><p>'+q.letter+'</p></div></div>'
    actions=go()
   }else{
    body+='<p class="placeName">◇ '+q.place+'</p>'+objectives(j,q)+rewards(q)
    if(status==='new')actions=action('take','接取支线','primary')
    else if(status==='ready'){
     if(q.part===3){
      body+='<p>选择你想留下的话，将改变这封回信的结尾。</p>'
      actions=arc.reply.map((s,i)=>button('reply',i,s,i?'':'primary')).join('')
     }else actions=action('report','交付委托','primary')
    }else actions=go()
   }
  }else if(stamp){
   title=arc.object;icon=8+area;tools=action('all','支线手记')
   help='与刻文相符的印记会唤醒旧日邮路'
   if(status==='active'){
    body='<div class="stampFace">'+sigil(icon)+'<p>'+arc.clue+'</p></div>'+
     '<div class="sequence">'+[0,1,2].map(i=>'<b>'+(order[i]||'◇')+'</b>').join('<i>·</i>')+'</div><div class="stamps">'+arc.keys.map(k=>button('stamp',k,k,order.includes(k)?'used':'',order.includes(k))).join('')+'</div>'
    actions=action('undo','重排')+action('solve','按下邮戳','primary',order.length!==3)
   }else{
    body='<div class="stampFace">'+sigil(12)+'<h3>邮路已接通</h3><p>从深处传来一阵短促的回声。该把印纹带给'+residents[q.npc][1]+'了。</p></div>'
    actions=go()
   }
  }else if(compose){
   icon=area+8;title='写明信片'
   const crew=state.players.filter(x=>x.id!==me.id&&x.online)
   if(!crew.some(p=>p.id===to))to=crew[0]?.id||''
   tools=action('box','收件箱')
   help='仅同队在线可寄 · 每 30 秒 1 张 · 不携带物品'
   body='<div class="station">'+sigil(icon)+'<div><small>来自'+towns[area].name+'</small><h3>'+cards[card][0]+'</h3></div></div><p class="noteText">'+cards[card][1]+'</p><div class="choices">'+cards.map(([name],i)=>button('card',i,name,i===card?'chosen':'')).join('')+'</div>'+
    (crew.length?'<p class="placeName">收件人</p><div class="choices">'+crew.map(p=>button('recipient',p.id,p.name+' · '+jobs[p.job].name,p.id===to?'chosen':'')).join('')+'</div>':'<p class="deskNote">邀请一位同伴加入房间，就可以寄出这座城的明信片。</p>')
   actions=action('mute',j.muteCards?'允许收卡':'拒收卡片')+action('send','寄给队友','primary',!to)
  }else if(reading){
   icon=12;title='星港邮局'
   const {unread,due}=postalCount(j),items=Object.entries(box).reverse().sort((a,b)=>b[1].at-a[1].at)
   const delivery=items.filter(([key,s])=>filter===3?s.archived:!s.archived&&(filter===0||filter===1&&!s.taken&&!key.startsWith('card')||filter===2&&s.star))
   const row=box[n],open=row&&delivery.some(([k])=>k===n)
   showList=!open
   const cardsReceived=items.filter(([id])=>id.startsWith('card')).length
   tools=action('compose','明信片')+action('bulk','一键领取','primary',!due)
   tabs=['收件箱'+(unread?' '+unread:''),'附件'+(due?' '+due:''),'星标','归档'].map((name,i)=>button('filter',i,name,i===filter?'chosen':'')).join('')
   help='随角色保存　·　明信片 '+cardsReceived+' / '+cardLimit+'　·　'+(j.muteCards?'已拒收':'可接收')
   list=delivery.map(([key,s])=>{
    const l=letter(key,s,job)
    if(!l)return ''
    return button('mail',key,sigil(l.icon)+'<span><small>'+(s.star?'★ ':'')+l.sender+'</small><strong>'+l.title+'</strong></span>'+(l.prize&&!s.taken?'<b>礼</b>':''),(key===n?'chosen ':'')+(s.read?'':'unread'))
   }).join('')||'<p class="emptyList">这里还没有信件</p>'
   list+='<div class="readAll">'+action('allRead','全部已读','',!unread)+'</div>'
   if(open){
    const l=letter(n,row,job),pending=l.prize&&!row.taken,g=l.prize?.gear,choice=g==='choose'||g==='echo'
    town=l.area
    const date=new Date(row.at).toLocaleDateString('zh-CN',{month:'long',day:'numeric'})
    body='<div class="station">'+sigil(l.icon)+'<div><small>'+l.sender+'　·　'+date+'</small><h3>'+l.title+'</h3></div>'+action('star',row.star?'★ 已星标':'☆ 星标',row.star?'chosen':'')+'</div>'+
     '<p class="noteText">'+l.body+'</p>'
    if(l.prize){
     body+=rewards(l)
     if(g&&pending){
      const held=completion(b,3+l.area).held
      body+='<p class="deskNote">'+(choice?'自选一件 · ':'')+'自动收藏，保留界域归属，通用属性随机</p><div class="choices">'+rewardSlots(l.area,g).map(slot=>button('pick',slot,equipmentName(job,l.area,slot)+' <small>'+(held&1<<slot?'已持有':'缺件')+'</small>',!choice||picked===slot?'chosen':'',!choice)).join('')+'</div>'
      if(b.items.length>=capacity)body+='<p class="fullBag">包裹已满。腾出一个空位后再来领取，附件不会消失。</p>'
     }
     if(row.taken){
      const gift=row.uid&&b.items.find(x=>x.uid===row.uid&&x.slot===row.slot&&x.origin===l.area)
      body+='<p class="met">✓ 已领取'+(row.slot!=null?'　'+equipmentName(job,l.area,row.slot):'')+'</p>'
      if(gift)body+='<div class="letterGear" style="--tier:'+colors[gift.tier]+'">'+emblem(gift,job)+'<span>'+qualities[gift.tier]+' · '+gift.name+'</span>'+action('inspect','查看装备 ›')+'</div>'
     }
    }else body+='<p class="deskNote">来自'+towns[l.area].name+'的队友明信片</p>'
    actions=action('list','信件列表','mailBack')+(pending?action('collect',choice?'确认选择':'领取附件','primary',choice&&picked===-1||g&&b.items.length>=capacity):(l.card&&!row.star?action('discard','移除'):'')+action('archive',row.archived?'移回收件箱':'归档'))
   }else{
    body='<div class="mailRest">'+sigil(12)+'<h3>'+(delivery.length?'选择一封信':'静候来信')+'</h3><p>'+unread+' 封未读　·　'+due+' 封待领取</p><p>通关界域、完成支线和收集套装都能收到回信。</p>'+action('stories','查看支线')+'</div>'
   }
  }
  pane.classList.add('postDesk')
  pane.dataset.stamp=town
  const layout=!!list
  pane.innerHTML='<header>'+sigil(icon)+'<strong>'+title+'</strong>'+tools+'<button id="dismiss">返回</button></header>'+
   (tabs?'<nav class="postTabs">'+tabs+'</nav>':'')+
   '<section class="letters '+rootClass+(layout?' split':'')+(showList?' showList':'')+'">'+
   (layout?'<div class="deskList">'+list+'</div>':'')+
   '<div class="deskPage"><div class="deskDetail">'+body+'</div>'+(actions?'<div class="deskActions">'+actions+'</div>':'')+'</div></section><footer aria-live="polite">'+help+'</footer>'
  if(!pane.open)pane.showModal()
  if(talk)converse(pane,q.npc,voice(q,returning))
  pane.querySelector('.deskDetail').scrollTop=y
  const sideBar=pane.querySelector('.deskList')
  if(sideBar){
   sideBar.scrollTop=yList
   const active=sideBar.querySelector('.chosen')
   if(change&&sideBar.offsetHeight&&active&&sideBar.scrollHeight>sideBar.clientHeight){
    const y=active.getBoundingClientRect(),box=sideBar.getBoundingClientRect()
    if(y.top<box.top)sideBar.scrollTop+=y.top-box.top-5
    else if(y.bottom>box.bottom)sideBar.scrollTop+=y.bottom-box.bottom+5
   }
  }
  const resend=(op,extra={})=>send('post',{op,id:n,...extra})
  const request=(op,extra={})=>send('side',{op,id:n,...extra})
  const home=()=>{picked=-1;show('mail')}
  const read=key=>{
   if(!box[key])return
   if(!box[key].read)send('post',{op:'read',id:key})
   if(box[key].archived)filter=3
   show('mail',key)
  }
  pane.oncancel=e=>{e.preventDefault();dismiss()}
  pane.onclick=async e=>{
   const el=e.target.closest('button')
   if(!el||el.disabled)return
   if(el.id==='dismiss')return dismiss()
   const d=el.dataset,k=d.desk
   if(d.voice)return say(d.voice,true)
   if(d.story)return show('side',+d.story)
   if(d.city!=null){
    const a=+d.city
    return show('side',errands.find(q=>q.area===a&&['active','ready','new'].includes(stateOf(j,q)))?.id??a*4)
   }
   if(d.reply!=null)return request('report',{reply:+d.reply})
   if(d.stamp&&order.length<3&&!order.includes(d.stamp))order+=d.stamp
   else if(k==='undo')order=''
   else if(k==='solve'){
    request('stamp',{answer:order});order=''
   }else if(k==='all')return show('side',n)
   else if(k==='take'||k==='report'||k==='pin')return request(k)
   else if(k==='stories')return show('side',sideHome(j,area))
   else if(k==='next')return show('side',n+1)
   else if(k==='areas')return show('areas')
   else if(k==='inspect'){
    dismiss()
    return openBag(me,send,state,false,box[n].uid)
   }
   else if(k==='box'){filter=0;return home()}
   else if(k==='region'){dismiss();return send('area',{area:q.area})}
   else if(k==='go'){
    if(state.gate)return show('gate')
    dismiss()
    if(status==='new'||status==='ready')walk(0,()=>show('sideTalk',n),q.npc)
    else if(!q.part)walk(arc.x,()=>show('stamp',n))
    else document.getElementById(q.part===2?'gate'+q.map:'wild').click()
    return
   }else if(k==='receipt'){filter=0;return read('side'+q.id)}
   else if(d.mail)return read(d.mail)
   else if(k==='list')return home()
   else if(d.filter!=null){filter=+d.filter;scroll=0;if(sideBar)sideBar.scrollTop=0;return home()}
   else if(k==='compose')return show('compose')
   else if(d.card!=null)card=+d.card
   else if(d.recipient)to=d.recipient
   else if(k==='send'){
    const recipient=state.players.find(p=>p.id===to)
    if(recipient&&await ask('寄出明信片','将「'+cards[card][0]+'」寄给同队的'+recipient.name+'？','确认寄出')&&el.isConnected)resend('send',{card,to})
    return
   }else if(k==='discard'){
    if(await ask('移除明信片','移除后无法恢复。要保留它，可以将它加入星标。','移除',true)&&el.isConnected)resend(k)
    return
   }else if(['star','archive','mute'].includes(k))return resend(k)
   else if(k==='allRead')return resend('readAll')
   else if(k==='bulk')return resend('collectAll')
   else if(d.pick!=null)picked=+d.pick
   else if(k==='collect'){
    if(picked!==-1&&(!await ask('领取自选装备','选取「'+equipmentName(job,letter(n,box[n],job).area,picked)+'」后不能改选。','确认领取')||!el.isConnected))return
    return resend('collect',{slot:picked})
   }else return
   paint(tab,n,context,b)
  }
  return true
 }
 return {reset,paint}
}
