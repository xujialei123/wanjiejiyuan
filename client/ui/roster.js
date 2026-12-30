import {jobs,routes,skills,branches} from '/config/game.js'
import {order,choices,design,pack,swatches,maxRoles,nickname} from '/config/identity.js'
import {echoNumber} from '/config/reprise.js'
import {destination} from '/config/unlocks.js'
import {preview,wardrobe} from '../animation/actors.js'
import {frameSize} from '../animation/framing.js'
import {paintFace} from '../animation/visage.js'
import {say,silence} from '../audio/dialogue.js'
import {listHeroes,chosenHero,chooseHero,draft,writeDraft,legacyName,isGuest} from './characters.js'

const $=s=>document.querySelector(s)
const star='<img src="client/ui/star.svg" alt="">'
const label={body:'性别',face:'脸型',hair:'发型',color:'发色',iris:'瞳色',tone:'肤色',build:'体型',dress:'服饰',dye:'染色'}
const badge='<canvas class="likeness" width="144" height="144" aria-hidden="true"></canvas>'
const replay=(id,key,name)=>'<button id="'+id+'" data-voice="'+key+'" data-label="'+name+'" aria-label="重听'+name+'" aria-pressed="false">▷ '+name+'</button>'
const btn=(id,name,cls='')=>'<button id="'+id+'" class="'+cls+'">'+name+'</button>'
const title=h=>routes[h.route]?.name||jobs[h.job].name
const codeBox='<div class="codeBox"><label for="code">房间号</label><input id="code" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="6" placeholder="输入六位房间号"></div>'
const primary=(id,name)=>btn(id,name+'<i aria-hidden="true">❯</i>','embark')
const localTitle=h=>h.name||'未命名的'+jobs[h.job].name
const scrollTo=(container,element)=>{
 if(!element)return
 const top=element.offsetTop,bottom=top+element.offsetHeight
 if(top<container.scrollTop)container.scrollTop=Math.max(0,top-2)
 else if(bottom>container.scrollTop+container.clientHeight)container.scrollTop=bottom-container.clientHeight+2
}

function roster(){
 const heroes=listHeroes()
 if(!heroes.length)return '<section class="firstLight"><div class="prologue">'+star+'<h3>初抵星港</h3></div><p>穿过星门，寻找失落的界器。<br>你的第一段旅程从这里开始。</p>'+
  primary('go','创建第一位角色')+btn('join','加入队伍','linkButton')+'</section>'
 return '<div class="roleList" aria-label="已有角色">'+heroes.map((h,i)=>
  '<button class="role" id="slot'+i+'" data-hero="'+i+'" style="--flame:'+jobs[h.job].color+'" aria-pressed="'+(h===chosenHero())+'"><span class="medal">'+badge+'</span>'+
  '<span class="roleText"><b>'+localTitle(h)+'</b><small>'+title(h)+(h.power?'<em>战力 '+h.power+'</em>':'')+'</small></span>'+
  (i===0?'<span class="lastPlayed">上次游玩</span>':'')+'<i aria-hidden="true"></i></button>').join('')+'</div>'+
  (heroes.length<maxRoles?btn('go','<span aria-hidden="true">＋</span> 新建角色','addRole'):'<p class="fullRoster">角色栏已满</p>')
}
function options(hero){
 const spec=design(hero.job,hero.look)
 return Object.keys(choices).map(k=>
  '<div class="option" role="group" aria-label="'+label[k]+'"><span>'+label[k]+'</span><div>'+choices[k].map((name,i)=>
  '<button id="pick-'+k+'-'+i+'" data-opt="'+k+'" data-val="'+i+'" aria-pressed="'+(spec[k]===i)+'" aria-label="'+name+'" title="'+name+'"'+
  (swatches[k]?' class="pigment"'+(i?' style="--pigment:'+swatches[k][i]+'"':''):'')+'>'+(swatches[k]?i?'':'原':name)+'</button>').join('')+'</div></div>').join('')
}
function studio(hero,editing){
 const picks=order.map(k=>'<button class="jobCard" id="'+k+'" style="--flame:'+jobs[k].color+'" aria-pressed="'+(k===hero.job)+'">'+
  '<span class="medal">'+badge+'</span><span><b>'+jobs[k].name+'</b><small>'+jobs[k].style+'</small></span></button>').join('')
 return (editing?'':'<div class="tailorTabs">'+btn('pickJobs','职业')+btn('pickLook','外观')+btn('pickRoutes','转职')+'</div>')+
  '<div class="tailorGrid">'+(editing?'':'<div class="chooseJobs"><div class="jobCards">'+picks+'</div><div class="disciplines"></div></div><div class="pathPreview" hidden></div>')+
  '<div class="palette" aria-label="自定义外观"><div class="lensBar"><button id="headOn" aria-label="对照角色头像，转回正面"><canvas width="128" height="128" aria-hidden="true"></canvas>转回正面</button><span>拖动旋转</span><button id="closer" aria-pressed="false">近看面容</button></div>'+options(hero)+'</div></div>'+
  '<div class="nameBox"><label for="name">角色名</label><input id="name" maxlength="20" autocomplete="off" spellcheck="false" placeholder="1 至 10 个字，可留空">'+
  (editing&&legacyName(hero)?'<button id="useOldName">沿用本机旧名</button>':'')+
  '<small id="nameHint"></small></div>'
}
function paths(job,route){
 return '<div class="pathNote">转职预览<span>创建后通过导师试炼解锁</span></div>'+
  branches(job).map(k=>{
   const r=routes[k]
   return '<button class="pathCard" id="path-'+k+'" data-route="'+k+'" aria-pressed="'+(k===route)+'"><b>'+r.name+
    '</b><strong>▷ '+skills[r.skill].name+'</strong><span>'+r.passive+'</span><small>'+r.tip+'</small></button>'
  }).join('')
}
function describe(h){
 const job=jobs[h.job]
 return '<div><b>'+job.name+'</b><span>'+job.skills.map(id=>skills[id].name).join(' · ')+'</span></div>'+
 '<p>'+(job.tip||(h.job==='blade'?'挑空后追跳，空中连斩再用坠星斩收尾。':'先用冰环冻结敌人，再用灼界引爆。'))+'</p>'+
 '<small>转职　'+branches(h.job).map(k=>routes[k].name).join('　/　')+'</small>'
}
function shell(mode,h){
 const create=mode==='create',edit=mode==='edit',size=listHeroes().length
 const head=create?'新建角色':edit?'更改外观':size?'选择角色':'万界纪元'
 const toolbar='<div class="recite">'+replay('titleVoice','start','开场')+replay('jobVoice',h.job,'台词')+'</div>'
 const heading='<header class="rollTitle">'+(create||edit?btn('back','‹ 返回'):star)+'<h1>'+head+'</h1>'+
  (!create&&!edit&&size?'<span class="counter"><b>'+size+'</b> / '+maxRoles+'</span>':'')+'</header>'
 const canvas='<div class="turntable"><canvas id="portrait" width="'+frameSize.width+'" height="'+frameSize.height+'" role="button" tabindex="0" aria-label="左右拖动或按左右键旋转，轻点或按回车试招"></canvas></div>'
 return '<article class="casting '+mode+(size?'':' newAccount')+'">'+canvas+toolbar+
  '<div class="roll">'+heading+(mode==='list'?roster():studio(h,edit))+'</div>'+
  '<div class="castIdentity" aria-live="polite"></div>'+
  '<div class="castTools"></div><div class="castActions"></div>'+
  '<div class="rotateHint" aria-hidden="true"><span>⟲</span> 拖动旋转　·　轻点试招</div></article>'
}

export function characterMenu({scene,launch,notify}){
 let mode,hero,mannequin,page,joining=false,tuning=false,observer,busy=false,submitting,route
 const fresh=()=>!!submitting?.fresh
 const live=()=>!!page?.isConnected
 function unlock(){
  busy=false;submitting=null
  if(!live())return
  page.inert=false
  page.removeAttribute('aria-busy')
 }
 function hydrate(){
  observer?.disconnect()
  if(mode==='list'){
   const at=chosenHero()
   const cards=$('.roleList')
   if(!cards)return
   const paint=card=>paintFace(card.querySelector('canvas'),listHeroes()[Number(card.dataset.hero)])
   if('IntersectionObserver' in window){
    observer=new IntersectionObserver(entries=>{
     for(const entry of entries)if(entry.isIntersecting){
      if(entry.target.isConnected)paint(entry.target)
      observer.unobserve(entry.target)
     }
    },{root:cards,rootMargin:'100px'})
   }
   for(const card of cards.children){
    if(!observer)paint(card)
    else observer.observe(card)
   }
   scrollTo(cards,cards.children[listHeroes().indexOf(at)])
  }else if(mode==='create'){
   for(const job of order)paintFace($('#'+job+' canvas'),job===hero.job?hero:{job})
  }
 }
 function update(){
  const job=jobs[hero.job],list=mode==='list',edit=mode==='edit'
  page.style.setProperty('--flame',job.color)
  $('#jobVoice').dataset.voice=hero.job
  mannequin.update(route?{...hero,route,demo:true}:hero)
  if(list){
   const cards=$('.roleList')
   if(cards){
    const i=listHeroes().indexOf(hero)
    for(const card of cards.children)card.setAttribute('aria-pressed',Number(card.dataset.hero)===i)
    scrollTo(cards,cards.children[i])
   }
  }else{
   if(!edit){
    $('#pickJobs').setAttribute('aria-pressed',String(!tuning&&!route))
    $('#pickLook').setAttribute('aria-pressed',String(tuning))
    $('#pickRoutes').setAttribute('aria-pressed',String(!!route))
    $('.pathPreview').hidden=!route
    if(route)$('.pathPreview').innerHTML=paths(hero.job,route)
    for(const k of order){
     $('#'+k).setAttribute('aria-pressed',String(k===hero.job))
     $('#'+k).classList.toggle('chosen',k===hero.job)
    }
    $('.chooseJobs').hidden=tuning||!!route
    $('.disciplines').innerHTML=describe(hero)
   }
   const palette=$('.palette')
   palette.hidden=!tuning
   if(tuning)paintFace($('#headOn canvas'),hero)
   const spec=design(hero.job,hero.look)
   for(const b of palette.querySelectorAll('[data-opt]'))b.setAttribute('aria-pressed',Number(b.dataset.val)===spec[b.dataset.opt])
   const input=$('#name')
   if(input.value!==hero.name)input.value=hero.name
   if(edit)input.placeholder='留空保留原名'
   hint()
  }
  const saved=list&&chosenHero()
  $('.castIdentity').innerHTML=route?'<strong>'+routes[route].name+'</strong><span>'+job.name+' · 转职预览</span>':saved?'<strong>'+localTitle(hero)+'</strong><span>'+title(hero)+(hero.power?'<em>战力 '+hero.power+'</em>':'')+'</span><small>'+(hero.progress===8?'归星回响　'+echoNumber(hero)+' / 8':destination(hero.progress))+'</small>':
   '<strong>'+title(hero)+'</strong><span>'+job.style+'</span>'
 }
 function hint(){
  const use=$('#useOldName')
  if(use)use.hidden=!!hero.name
  const n=hero.name.trim(),el=$('#nameHint')
  el.textContent=n!==nickname(n)?'仅限 1–10 个文字、数字、短横线或下划线':n?[...n].length+' / 10':mode==='edit'?'留空保留原名':'留空自动取名'
  el.classList.toggle('warn',n!==nickname(n))
 }
 function actions(){
  const tools=$('.castTools'),area=$('.castActions')
  if(mode==='edit'){
   tools.innerHTML=btn('restoreStyle','还原外观')
   area.innerHTML=primary('saveLook','保存修改')
   return
  }
  if(mode==='list'&&!chosenHero())return
  const newRole=mode==='create'
  tools.innerHTML=joining?'':(newRole?'':btn('editHero','改名换装'))+btn('practice','练习场')+btn('prepare','装备工坊')
  page.classList.toggle('joining',joining)
  area.innerHTML=joining?codeBox+btn('cancelJoin','取消')+primary('enter',newRole?'创建并加入':'加入房间'):
   btn('join','加入队伍')+primary('create',newRole?'创建并进入':'进入游戏')
  if(joining){
   $('#code').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'')}
   $('#code').onkeydown=e=>{if(e.key==='Enter')$('#enter')?.click()}
  }
 }
 function render(next,join=false){
  unlock()
  mode=next;joining=join;tuning=next==='edit';route=null
  hero=mode==='create'?draft():mode==='edit'?{...chosenHero()}:chosenHero()||{job:'blade',look:0}
  scene(mode==='list'?'roster':'atelier',shell(mode,hero))
  page=$('.casting')
  mannequin=preview(hero.job,hero)
  if(mode!=='list'){
   $('#name').oninput=e=>{hero.name=e.target.value;writeDraft(hero);hint()}
   $('#name').onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){
     if(joining)$('#code').focus()
     else $('#name').blur()
    }
   }
  }
  actions();update();hydrate()
 }
 function save(name){
  if(name===nickname(name))return true
  notify('名字可以用 1 至 10 个文字、数字、短横线或下划线')
  $('#name')?.focus();return false
 }
 async function submit(id){
  const edit=id==='saveLook',newRole=mode==='create',training=id==='practice'
  let name=mode==='list'?'':hero.name.trim()
  if(!save(name))return
  if(newRole&&!name){
   let i=1
   while(listHeroes().some(h=>h.name==='旅者'+i))i++
   name='旅者'+i
  }
  if(edit&&name===chosenHero()?.name)name=''
  const code=$('#code')?.value.trim()
  if(id==='enter'&&!/^\d{6}$/.test(code)){
   notify('请输入六位房间号');$('#code')?.focus();return
  }
  const current=page
  busy=true;page.inert=true;page.setAttribute('aria-busy','true')
  silence()
  if(!edit)await wardrobe
  if(!busy||page!==current||!live())return
  submitting={job:hero.job,name,code,training,...(newRole?{fresh:true,look:hero.look,request:hero.request}:
   isGuest()?{save:hero.save,oldName:chosenHero()?.name}:{role:hero.role})}
  if(edit&&hero.look!==chosenHero().look)submitting.look=hero.look
  if(!launch(edit?'dress':id==='enter'?'join':'create',submitting,id))unlock()
 }
 function act(b){
  if(!live()||!page.contains(b))return false
  if(busy)return true
  const id=b.id
  if(b.hasAttribute('data-hero')){
   chooseHero(Number(b.dataset.hero));hero=chosenHero();update();say(hero.job)
  }else if(id==='go'||(id==='join'&&!chosenHero()&&mode==='list')){
   render('create',id==='join');say('start')
  }else if(id==='editHero'){silence();render('edit')}
  else if(id==='back'){silence();render('list')}
  else if(id==='join'||id==='cancelJoin'){joining=id==='join';actions();if(joining)$('#code').focus()}
  else if(id==='titleVoice'||id==='jobVoice')say(b.dataset.voice,true)
  else if(id==='headOn')mannequin.focus(true,true)
  else if(id==='closer')mannequin.focus(b.getAttribute('aria-pressed')!=='true')
  else if(id==='pickLook'||id==='pickJobs'||id==='pickRoutes'){
   mannequin.focus(false)
   tuning=id==='pickLook';route=id==='pickRoutes'?branches(hero.job)[0]:null
   update();$('.tailorGrid').scrollTop=0
   if(route)mannequin.strike()
  }else if(b.dataset.route&&branches(hero.job).includes(b.dataset.route)){
   route=b.dataset.route;update();mannequin.strike()
   $('#path-'+route)?.focus({preventScroll:true})
  }
  else if(id==='restoreStyle'){hero.look=chosenHero().look;update()}
  else if(id==='useOldName'){hero.name=legacyName(hero);update();$('#name').focus()}
  else if(order.includes(id)&&mode==='create'){
   hero=draft(id);update();say(id)
  }else if(b.hasAttribute('data-opt')){
   const settings=design(hero.job,hero.look)
   settings[b.dataset.opt]=Number(b.dataset.val)
   hero.look=pack(hero.job,settings);writeDraft(hero);update()
   const close=['face','hair','color','iris','tone'].includes(b.dataset.opt)
   if(close!==($('#closer').getAttribute('aria-pressed')==='true'))mannequin.focus(close)
   if(mode==='create')paintFace($('#'+hero.job+' canvas'),hero)
  }else if(['create','enter','saveLook','practice','prepare'].includes(id))submit(id)
  return true
 }
 addEventListener('resize',()=>{
  if(!live())return
  mannequin.fit()
  // Keep the selected card visible when orientation changes the row height.
  const cards=page.querySelector('.roleList')
  if(cards)scrollTo(cards,cards.querySelector('[aria-pressed=true]'))
 })
 addEventListener('keydown',e=>{
  if(!live()||busy||e.isComposing||$('dialog[open]'))return
  if(e.key==='Escape'){
   if(document.activeElement?.tagName==='INPUT')document.activeElement.blur()
   else if(joining)$('#cancelJoin').click()
   else $('#back')?.click()
  }
 })
 return {show:()=>render('list'),act,unlock,fresh}
}
