import {wardrobe,completion,thresholds,familyOf,planKit,belongs} from '/config/collections.js'
import {catalog} from '/config/codex.js'
import {slots,qualities,rating,totals} from '/config/armory.js'
import {builds} from '/config/builds.js'
import {skills} from '/config/game.js'
import {specialties} from '/config/specialties.js'
import {prizes,letter} from '/config/post.js'
import {emblem} from '../animation/treasure.js'
import {sigil} from './sigil.js'
import {fitting} from './fitting.js'

const button=(key,value,label,cls='')=>'<button data-'+key+'="'+value+'" class="'+cls+'">'+label+'</button>'
const kit=(value,label,cls='')=>button('kit',value,label,cls)
const signed=n=>n>0?'+'+n:String(n)
const value=(t,i)=>i===7?t.heir||0:i<3?t.sets[i]:t.heritage[i-3]
function breaks(groups,p){
 return groups.flatMap((g,i)=>thresholds(i).flatMap(n=>value(p.before,i)>=n&&value(p.after,i)<n?[g.name+' '+n+' 件']:[]))
}
export function paintSets(pane,model,bag,hero,dispatch,close,back,inspect,showItem){
 const job=hero.job,groups=wardrobe(job),rows=catalog(job)
 const current=groups.map((_,i)=>completion(bag,i))
 const old=pane.querySelector('.setSpine')?.scrollTop||0
 let index=model.set
 function show(i,part){
  const keep=pane.querySelector('.setPage'),top=part!=null&&keep?keep.scrollTop:0
  index=model.set=i
  const g=groups[i],v=current[i],plan=planKit(bag,job,i),pin=bag.pinSet===i
  const missing=g.parts.filter(n=>!(v.held&1<<n))
  const slot=g.parts.includes(part)?part:missing[0]??g.parts[0]
  model.part=slot
  const places=rows.filter(row=>familyOf(row)===i),mine=bag.items.filter(q=>belongs(q,i))
  const held=n=>mine.filter(q=>q.slot===n).sort((a,b)=>(bag.worn[n]===b.uid)-(bag.worn[n]===a.uid)||b.tier-a.tier||b.level-a.level)[0]
  const detail=held(slot),found=places.filter(x=>x.slot===slot)
  const partName=n=>v.worn&1<<n?'穿戴':v.held&1<<n?'持有':v.seen&1<<n?'收录':'缺件'
  const color=['#f5af64','#6fe4eb','#82b2ff','#70dcfa','#f6ac61','#8be7b2','#cc9af6','#b0e8c3'][i]
  const gifts=(i===7?[2]:[4,6]).map(n=>{
   const id='set'+i+'-'+n,row=bag.journal.inbox?.[id]
   return row&&!row.taken&&document.getElementById('port')?button('letter',id,n+' 件 · 去邮箱领取 ›','earned'):'<span class="'+(row?'earned':'')+'">'+n+' 件 · '+(row?.taken?'已领取':row?'邮箱待领':prizes(letter(id,{},job)).join('，'))+'</span>'
  }).join('')
  const build=i<3&&builds[hero.route||job]?.[i]
  const skill=build&&hero.route&&skills[specialties[hero.route][i]]
  const target=v.next?(v.have>=v.next?'可穿至 '+v.next+' 件':'距 '+v.next+' 件还缺 '+(v.next-v.have)+' 个部位'):'全部效果已激活'
  const collection=groups.map((q,k)=>{
   const a=current[k]
   return button('family',k,sigil(q.icon)+'<span><strong>'+(bag.pinSet===k?'★ ':'')+q.name+'</strong><small>收录 '+a.known+'/'+q.parts.length+'　穿 '+a.on+'</small></span>',(i===k?'picked ':'')+(a.on>=2?'setLive':''))
  }).join('')
  const tile=n=>{
   const candidate=held(n),example=candidate||places.find(x=>x.slot===n)
   return button('part',n,emblem(example,job)+'<span>'+slots[n]+'<small>'+partName(n)+'</small></span>',
    (n===slot?'picked ':'')+(candidate?bag.worn[n]===candidate.uid?'setLive':'inBag':v.seen&1<<n?'memory':'missing'))
  }
  const stat=(value,label)=>'<b>'+value+'</b> '+label
  const note=mine.length>v.have?' · 同部位只计一次':''
  const origin=found.map(x=>'<div class="from"><span><b>'+x.name+'</b>　'+x.source+'</span>'+button('source',x.id,'查掉落 ›')+'</div>').join('')
  const grade=detail?'<div class="from ownedPiece"><span>'+qualities[detail.tier]+' · '+detail.name+(detail.level?' +'+detail.level:'')+'　'+(bag.worn[slot]===detail.uid?'已穿戴':'包裹中')+'</span>'+kit('inspect','查看实物')+'</div>':''
  const focus=skill?'<p class="jobRule">'+(v.on>=4&&bag.focus===i?'✦ 已改形':'四件并激活流派')+' · '+skill.styleName+'　'+skill.detail+'</p>':''
  const prev=pane.querySelector('.setSpine')?.scrollTop??old
  pane.innerHTML='<header class="bookTop setTop"><strong>套装图鉴</strong><b>战力 '+rating(job,totals(bag))+'</b>'+kit('single','单件图鉴')+kit('back','包裹')+kit('close','关闭')+'</header>'+
   '<div class="setLayout" style="--shine:'+color+'"><div class="setSpine">'+collection+'</div><div class="setPage">'+
   '<div class="setIdentity">'+kit('preview',sigil(g.icon)+'<small>预览</small>','badgePeek')+'<div class="setLabel"><small>'+g.kind+'套装'+(build?' · '+build[0]:'')+'</small><h3>'+g.name+'</h3><span>'+stat(v.known+'/'+g.parts.length,'收录')+'　'+stat(v.have,'持有')+'　'+stat(v.on,'穿戴')+'</span></div>'+
   '<div class="kitActions">'+kit('pin',pin?'★ 已追踪':'☆ 追踪',pin?'picked':'')+(plan?kit('wear','穿至 '+v.next+' 件 '+signed(plan.delta),'primary'):'')+'</div></div>'+
   '<div class="bonusList">'+thresholds(i).map(n=>'<div class="'+(v.on>=n?'bonusOn':'')+'"><b>'+(v.on>=n?'✓ ':'')+n+' 件</b><span>'+g[['two','four','six'][n/2-1]]+'</span></div>').join('')+'</div>'+focus+
   '<div class="setRule"><h4>部位一览</h4><span>'+target+note+'</span>'+ (missing.length?kit('missing',model.only?'显示全部':'只看缺件'):'')+'</div>'+
   '<div class="setParts">'+(model.only&&missing.length?missing:g.parts).map(tile).join('')+'</div>'+
   '<div class="setDetails"><div class="setRule"><h4>'+slots[slot]+'</h4><span>'+(detail?'持有 '+mine.filter(x=>x.slot===slot).length+' 件':v.seen&1<<slot?'曾有此部位，当前未持有':'尚未收录')+'</span></div>'+grade+origin+'</div>'+
   '<div class="setGifts">'+sigil(14)+'<b>收录礼</b>'+gifts+'</div></div></div><footer>收录按不同部位累计。通用与界域可同时计入，穿戴后才触发加成。收录礼通过邮箱发放。</footer>'
  const menu=pane.querySelector('.setSpine'),active=menu.querySelector('.picked')
  menu.scrollTop=prev
  if(active.offsetTop<menu.scrollTop||active.offsetTop+active.offsetHeight>menu.scrollTop+menu.clientHeight)menu.scrollTop=Math.max(0,active.offsetTop-5)
  pane.querySelector('.setPage').scrollTop=top
  pane.onclick=async e=>{
   const el=e.target.closest('button')
   if(!el)return
   const d=el.dataset,k=d.kit
   if(d.family!=null){model.only=false;return show(+d.family)}
   if(d.part!=null){
    show(i,+d.part)
    const details=pane.querySelector('.setDetails')
    if(details.getBoundingClientRect().bottom>pane.querySelector('.setPage').getBoundingClientRect().bottom)details.scrollIntoView({block:'nearest'})
    return
   }
   if(d.source)return showItem(d.source)
   if(k==='missing'){model.only=!model.only;return show(i,model.only?missing[0]:slot)}
   if(k==='close')return close()
   if(k==='back')return back()
   if(k==='single')return showItem(null)
   if(k==='inspect')return inspect(detail.uid)
   if(k==='preview')return fitting(hero,bag,index)
   if(d.letter){
    close()
    dispatchEvent(new CustomEvent('open-letter',{detail:d.letter}))
    return
   }
   if(k==='pin')return dispatch('setKit',{op:'pin',index})
   if(k==='wear'&&plan){
    const warnings=breaks(groups,plan)
    if(await fitting(hero,bag,i,plan,warnings)&&el.isConnected)dispatch('setKit',{op:'wear',index,signature:plan.signature})
   }
  }
 }
 show(index,model.part)
}
