import {paintBook,bookTab} from './codex.js'
import {hunts} from '/config/hunt.js'
import {ask} from './prompt.js'
import {regalia,wilds} from '/config/wild.js'
import {heirlooms,relics} from '/config/realms.js'
import {art} from '../animation/actors.js'
import {paintFace} from '../animation/visage.js'
import {emblem} from '../animation/treasure.js'
import {builds,effects,when,internal} from '/config/builds.js'
import {specialties} from '/config/specialties.js'
import {jobs,routes,skills} from '/config/game.js'
import {materials,temperCost,rating,slots,qualities,colors,affixes,sets,value,totals,equipped,classMods,gems,enchants,costs,ancientReserve,capacity} from '/config/armory.js'
let book,session
let bag,job,hero,selected,dispatch,filter=-1,view='all'
const pane=document.createElement('dialog')
pane.id='forge'
document.body.append(pane)
export const inventory=()=>bag
export function closeBag(){book=null;pane.close()}
export function acceptBag(data){
 bag=data
 if(pane.open)paint()
}
export function openBag(player,send,state,showBook=false,item=null){
 session=state;book=showBook?{...bookTab(bag?.target),set:bag?.pinSet}:null
 if(!bag)return
 hero=player;job=hero.job;dispatch=send;filter=-1;view='all'
 selected=item||bag.found.at(-1)||bag.items[0]?.uid
 pane.showModal();paint()
 if(item){
  pane.querySelector('.stock .picked')?.scrollIntoView({block:'nearest'})
  if(innerWidth<740)pane.querySelector('.detail')?.scrollIntoView({block:'start'})
 }
}
const signed=n=>n>0?'+'+n:String(n)
const btn=(op,name,cls='')=>'<button data-op="'+op+'" class="'+cls+'">'+name+'</button>'
const select=(op,list)=>'<select aria-label="'+op+'" id="choice-'+op+'">'+list.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select>'
const title=x=>x.name+(x.level?' +'+x.level:'')
function face(){
 paintFace(pane.querySelector('canvas'),hero)
}
const imprint=x=>['强化 +'+x.level,gems[x.gem]||'无宝石',enchants[x.enchant]||'无附魔',(affixes[x.affix]||'无词条')+' '+(x.roll||0),materials[x.core]?.[0]||'无核心',sets[x.set]?.name||'无套装'].join(' · ')
function paint(){
 if(book){
  const back=()=>{book=null;paint()}
  return paintBook(pane,book,bag,hero,session,dispatch,closeBag,back,uid=>{
   selected=uid;filter=-1;view='all';back()
   pane.querySelector('.stock .picked')?.scrollIntoView({block:'nearest'})
   if(innerWidth<740)pane.querySelector('.detail')?.scrollIntoView({block:'start'})
  })
 }
 pane.onclick=armoryAction
 const scroll=[...pane.querySelectorAll('section')].map(e=>e.scrollTop)
 const old=pane.querySelector('.stock')?.scrollTop||0
 const prev=pane.querySelector('.parts')?.scrollTop||0
 const gear=equipped(bag),sum=totals(bag)
 const list=bag.items.filter(q=>(filter===-1||q.slot===filter)&&(view==='all'||view==='fav'&&q.lock||view==='new'&&bag.found.includes(q.uid)))
 const x=list.find(q=>q.uid===selected)||list[0]
 selected=x?.uid
 const worn=bag.worn.includes(selected)
 const current=x&&gear[x.slot]
 const donors=x?bag.items.filter(q=>q.slot===x.slot&&q.uid!==x.uid&&q.set>=0):[]
 const legacy=x&&regalia[x.origin]
 const stats=x&&value(x),other=current&&value(current)
 const tile=q=>'<button class="relic '+(q.uid===selected?'picked':'')+'" data-uid="'+q.uid+'" style="--tier:'+colors[q.tier]+'">'+emblem(q,job)+'<span>'+title(q)+'<small>'+qualities[q.tier]+' · '+slots[q.slot]+'</small></span><em>'+(q.lock?'★ ':'')+(bag.worn.includes(q.uid)?'已穿戴':bag.found.includes(q.uid)?'新':'')+'</em></button>'
 const attr=(name,k,suffix='')=>'<div>'+name+' <b>'+stats[k]+suffix+'</b>'+(worn?'':' <em class="'+(stats[k]<(other?.[k]||0)?'minus':'')+'">'+signed(stats[k]-(other?.[k]||0))+suffix+'</em>')+'</div>'
 const input=(key,label,options)=>'<div class="craft">'+select(key,options)+btn(key,label+' · '+costs[key])+'</div>'
 const power=rating(job,sum)
 const path=routes[hero.route],second=skills[path?.second]
 const manual=path?'<details class="artbook"><summary>专属技 · '+skills[path.skill].name+' / '+second.name+'</summary><p>'+path.passive+'</p><p>'+path.tip+'</p><p>C　'+second.name+' · '+second.tip+'。消耗 '+second.cost+'，基础冷却 '+(second.cd/60).toFixed(1)+' 秒。</p><p>V　'+skills[path.ultimate].name+' · 满星能觉醒</p></details>':'<p>转职后开放第二专属技与四件套改形。</p>'
 const styles=builds[hero.route||job].map(([name,key,mode],i)=>{
  const active=sum.focus===i,label=active?'◆ 激活':bag.focus===i?'补齐':sum.sets[i]>=2?'切换':'穿两件'
  const variant=path&&skills[specialties[hero.route][i]]
  const have=new Set(bag.items.filter(q=>q.set===i).map(q=>q.slot)).size
  const ready=active&&sum.sets[i]>=4
  const note=variant?'<span class="imprint">'+(ready?'✦ ': '四件 · ')+variant.styleName+'　'+variant.detail+'</span>':''
  const quick=variant&&!ready&&have>=4?btn('outfit'+i,'穿齐四件并激活'+variant.styleName,'fullset'):''
  return btn('build'+i,'<b>'+sets[i].name+' · '+name+'　'+label+'</b><br>两件 · '+(when[key]||skills[key].name+'命中')+' · '+effects[mode]+note,active?'style picked':'style')+quick
 }).join('')
 const compare=()=>{const outfit=bag.worn.slice();outfit[x.slot]=worn?0:x.uid;return rating(job,totals({...bag,worn:outfit}))-power}
 const actions=x?'<div class="forgeBtns">'+btn(worn?'remove':'wear',worn?'卸下':'穿戴','primary')+btn('lock',x.lock?'取消收藏':'收藏')+btn('salvage','分解')+'</div>':''
 const detail=!x?'<p>暂无符合条件的装备</p>':'<div class="itemHeader">'+emblem(x,job)+'<h3 style="color:'+colors[x.tier]+'">'+title(x)+'</h3></div><span>'+qualities[x.tier]+' · '+slots[x.slot]+'　'+(worn?'已穿戴':'对比 '+(current?title(current):'空槽'))+'</span>'+
 '<p class="gold">'+(worn?'卸下':'穿戴')+'后战力 '+signed(compare())+'</p>'+actions+'<div class="attributes">'+attr('攻击','atk','%')+attr('生命','life')+attr('冷却','haste','%')+attr('破韧','poise','%')+attr('星能','star')+'</div>'+
 '<p>固有　攻击 +'+x.atk+'% · 生命 +'+x.life+'<br>词条　'+(affixes[x.affix]?affixes[x.affix]+' '+x.roll:'旧版界器')+'<br>'+[gems[x.gem]||'未镶嵌',enchants[x.enchant]||'未附魔'].join('　')+'</p>'+
 (x.hunt!=null?'<p class="gold">巢穴秘藏 · '+hunts[x.hunt].name+'<br>固有 '+hunts[x.hunt].bonus+' · 穿戴后显示腰饰</p>':'')+
 (legacy?'<div class="inherit"><b>'+legacy.name+'　'+sum.heritage[x.origin]+' / 6</b><p>'+wilds[x.origin].name+(x.artifact!=null?'　◆ '+legacy.power:'')+'</p><p class="bonuses">'+[2,4,6].map((n,i)=>'<span class="'+(sum.heritage[x.origin]>=n?'on':'')+'">'+n+' 件　'+legacy[['two','four','six'][i]]+'</span>').join('')+'</p></div>':'')+
 (x.lineage?'<p class="gold">'+jobs[job].name+'专属　'+(sum.heir||0)+' / 2<br>'+heirlooms[job][1]+'</p>':'')+
 (x.relic?'<p class="gold">'+routes[x.relic].name+'专武 · '+(x.relic===hero.route?'已激活':'切至对应转职激活')+'<br>'+relics[x.relic][1]+'</p>':'')+
 (x.slot===0?'<p class="gold">'+classMods[job]+'</p>':'')+
 (x.set>=0?'<p class="bonuses"><b>'+sets[x.set].name+'　'+sum.sets[x.set]+' / 6</b>'+[2,4,6].map((n,i)=>'<span class="'+(sum.sets[x.set]>=n?'on':'')+'">'+n+' 件　'+sets[x.set][['two','four','six'][i]]+'</span>').join('')+'</p>':'')+
 (x.set>=0?'<details class="inherit" '+(donors.length?'open':'')+'><summary>锻造继承　·　同部位互换</summary><p>保留本体、品质、地区套装和专属效果。强化、词条、宝石、附魔、淬炼核心和基础套装整组交换。</p>'+(donors.length?'<select id="choice-inherit">'+donors.map(q=>'<option value="'+q.uid+'">'+title(q)+'　'+qualities[q.tier]+' #'+q.uid+(q.lock?'　收藏':'')+'</option>').join('')+'</select><p id="afterForge"></p>'+btn('inherit','预览并继承','primary'):'<small>还需要另一件同部位装备</small>')+'</details>':'')+
 '<div class="temper"><b>淬炼核心 · '+(materials[x.core]?.[0]||'尚未嵌入')+'</b><br><small>消耗 '+temperCost+' 个同种材料，替换原核心</small><div class="craft">'+select('temper',materials.map(([name,town,key,bonus],i)=>name+' ×'+(bag.ore?.[i]||0)+'　'+bonus))+btn('temper','淬炼')+'</div></div>'+
 '<div class="forgeBtns">'+btn('enhance','强化 · 3')+btn('roll','洗练 · 2')+'</div>'+
 input('gem','镶嵌',gems)+input('enchant','附魔',enchants)+input('reforge','重铸',sets.map(q=>q.name+'套装'))
 pane.innerHTML='<header><strong>战力 '+power+'</strong><span>'+jobs[job].name+'</span><b>✧ 星砂 '+bag.dust+'</b>'+btn('book','装备图鉴')+btn('close','返回')+'</header>'+
 '<div class="parts"><section><div class="profile"><canvas width="140" height="140"></canvas><div><strong>'+hero.name+'</strong><br>'+(routes[hero.route]?.name||jobs[job].name)+' · 生命 '+(jobs[job].hp+sum.life)+'<br><small>破韧 +'+sum.poise+'%　星能 +'+sum.star+'</small></div></div><h4>流派 · 选一　间隔 '+internal/60+' 秒</h4>'+manual+styles+'<h4>已装备 '+gear.filter(Boolean).length+' / 12</h4><div class="gearSlots">'+slots.map((s,i)=>'<button data-slot="'+i+'" class="'+(i===filter?'picked':'')+'">'+(gear[i]?emblem(gear[i],job):'')+'<small>'+s+'</small><span style="color:'+(gear[i]?colors[gear[i].tier]:'#7185a6')+'">'+(gear[i]?title(gear[i]):'空')+'</span></button>').join('')+'</div>'+
 '<p class="total">攻击 +'+sum.atk+'%　生命 +'+sum.life+'　冷却 −'+sum.haste+'%</p>'+
 (sum.heir?'<p class="gold">'+heirlooms[job][0]+'　'+sum.heir+' / 2　'+(sum.heir===2?'已激活':'未激活')+'</p>':'')+
 '<p>'+sets.map((s,i)=>s.name+' '+sum.sets[i]).join('　')+'</p>'+
 '<details class="inherit"><summary>界域套装图鉴 · 远古掉落</summary><p>凑齐不同部位，通用和界域效果可以同时激活。副本普通怪每次击杀有 0.024% 几率出远古。野外普通怪也可掉落远古，越深入机会越高。界域圣物由世界首领掉落。</p>'+regalia.map((q,i)=>'<p class="gold">'+q.name+'　'+sum.heritage[i]+' / 6　·　'+wilds[i].name+'</p><p>2 件 '+q.two+'<br>4 件 '+q.four+'<br>6 件 '+q.six+'<br>◆ '+q.artifact+' · '+q.power+'</p>').join('')+'</details>'+
 '<div class="templates">'+[0,1,2].map(i=>'<div>方案 '+(i+1)+btn('store'+i,'保存')+(bag.presets[i]?btn('load'+i,'应用'):'')+'</div>').join('')+'</div></section>'+
 '<section><h4>包裹　'+Math.min(capacity,bag.items.length)+' / '+capacity+(bag.items.length>capacity?'　溢出 '+(bag.items.length-capacity)+' / '+ancientReserve:'')+'　'+(slots[filter]||'全部部位')+'</h4>'+
 '<div class="forgeBtns">'+[['all','全部'],['fav','收藏'],['new','本局']].map(([key,t])=>btn(key,t,view===key&&filter===-1?'picked':'')).join('')+'</div>'+
 '<div class="stock">'+(list.map(tile).join('')||'<p>暂无装备</p>')+'</div></section>'+
 '<section class="detail">'+detail+'</section></div><footer>'+(bag.last?'本局 '+bag.found.length+' 件 · 星砂 +'+bag.last.dust+(bag.last.recycled?' · 包满转化 '+bag.last.recycled+' 件':''):'试炼掉落自动入包')+'　｜　包满转星砂，远古另留 '+ancientReserve+' 格</footer>'
 face()
 const swap=pane.querySelector('#choice-inherit')
 if(swap){
  swap.onchange=()=>{pane.querySelector('#afterForge').textContent='继承后　'+imprint(donors.find(q=>q.uid===Number(swap.value)))}
  swap.onchange()
 }
 if(pane.querySelector('#choice-temper'))pane.querySelector('#choice-temper').value=String(Math.max(0,materials.findIndex((a,i)=>i!==x.core&&bag.ore?.[i]>=temperCost)))
 pane.querySelectorAll('section').forEach((el,i)=>el.scrollTop=scroll[i]||0)
 pane.querySelector('.stock').scrollTop=old
 pane.querySelector('.parts').scrollTop=prev
}
async function armoryAction(e){
 const b=e.target.closest('button')
 if(!b)return
 const {op,slot,uid}=b.dataset
 if(op==='book'){book=bookTab(bag.target);paint();return}
 if(op==='close')return closeBag()
 if(slot!==undefined){filter=filter===+slot?-1:+slot;view='all';selected=bag.worn[+slot];paint();return}
 if(uid){selected=+uid;paint();if(innerWidth<740)pane.querySelector('.detail').scrollIntoView({block:'start'});return}
 if(['all','fav','new'].includes(op)){view=op;filter=-1;paint();return}
 if(op==='inherit'){
  const source=bag.items.find(q=>q.uid===Number(pane.querySelector('#choice-inherit').value)),target=bag.items.find(q=>q.uid===selected)
  if(source.lock||target.lock)return bagError('请先取消两件装备的收藏')
  if(!await ask('锻造继承','交换两件装备的锻造属性，保留两件装备。\n\n接收 #'+target.uid+' '+target.name+'\n'+imprint(source)+'\n\n来源 #'+source.uid+' '+source.name+'\n'+imprint(target),'确认继承'))return
  if(!pane.open||selected!==target.uid||Number(pane.querySelector('#choice-inherit')?.value)!==source.uid)return
 }
 if(op==='temper'&&bag.items.find(x=>x.uid===selected)?.core!=null&&!await ask('替换核心','将消耗锻造材料，旧核心不会返还。','确认替换',true))return
 if(op==='salvage'&&!await ask('分解装备','将分解「'+title(bag.items.find(x=>x.uid===selected))+'」换取星砂。分解后无法复原。','确认分解',true))return
 if(!op)return
 if(op.startsWith('outfit')||op.startsWith('build')||op.startsWith('store')||op.startsWith('load')){
  const index=Number(op.at(-1))
  if(op.startsWith('outfit')&&!await ask('切换四件套','将优先保留已穿的'+sets[index].name+'装备，再按品质和强化补齐四个部位。原装备留在包裹。','穿戴并激活'))return
  if(op.startsWith('store')&&bag.presets[index]&&!await ask('覆盖配装','用当前装备覆盖方案 '+(index+1)+'，原方案将被替换。','确认覆盖'))return
  dispatch('armory',{op:op.slice(0,-1),index});return
 }
 const index=pane.querySelector('#choice-'+op)?.value
 dispatch('armory',{op,uid:selected,index:index===undefined?undefined:Number(index)})
}
export function bagError(message){
 if(!pane.open)return false
 pane.querySelector('footer').textContent=message
 return true
}
