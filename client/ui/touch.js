import {echoHelp,echoes} from '/config/reprise.js'
import {fieldHelp,fieldName} from './frontier.js'
import {instruction} from '../../core/realm.js'
import {stages,finisher,jobs,routes,branches,barSkills,skills,monsters} from '/config/game.js'
const $=s=>document.querySelector(s)
const icons={
 f:'M16 2 28 7V14Q27 24 16 30Q5 24 4 14V7Z M16 6V25 M9 13H23',
 v:'M16 1 20 11 30 16 20 20 16 31 12 20 2 16 12 11Z M16 9 19 16 16 23 13 16Z M4 4 9 9 M23 23 28 28 M4 28 9 23 M23 9 28 4',
 j:'M4 28 9 23 M4 18 14 28 M10 20 24 4 29 3 28 9 13 23Z',
 k:'M15 29 7 19 13 18 9 12 16 3 24 13 20 13 25 21Z M16 11V25',
 l:'M2 25 13 13 8 12 27 3 19 16 26 15 10 29 13 22Z',
 c:'M16 2 29 10 24 24 16 30 8 24 3 10Z M16 6 20 15 16 25 12 15Z M4 10 12 15 M28 10 20 15',
 x:'M16 1 20 12 31 16 20 20 16 31 12 20 1 16 12 12Z M6 6 10 10 M26 6 22 10',
 shift:'M3 10H13 M1 16H11 M5 22H13 M14 6 24 16 14 26 M22 6 31 16 22 26',
 jump:'M5 18 16 6 27 18 M16 6V25 M5 28H27'
}
const active=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0||new URLSearchParams(location.search).has('touch')
export const touch=active
export const townStick={x:0,y:0,power:0}
function recenter(){townStick.x=townStick.y=townStick.power=0}
const keys=['j','k','l','x','shift','jump','v','c','f']
export function controller(sync,command){
 const idle={keys:()=>[],reset(){},update(){}}
 if(!active)return idle
 document.body.classList.add('touch')
 const root=$('#pad')
 root.innerHTML='<div class="readout"><strong></strong><div><i></i></div><div><i></i></div><small></small></div>'+
 '<div class="objective"></div><div class="team"></div><button id="leavePad">离开</button>'+
 '<div class="switches"><button>基础</button><button></button><button></button><button>重置</button><button>盾反</button></div>'+
 '<div id="stick" aria-label="移动摇杆"><i></i></div><div id="moves">'+keys.map(k=>'<button data-move="'+k+'"><svg viewBox="0 0 32 32"><path d="'+icons[k]+'"/></svg><span></span><b></b></button>').join('')+'</div><div class="touchHelp"></div>'
 const stick=$('#stick'),knob=$('#stick i'),pointers=new Map()
 const actions=[...root.querySelectorAll('[data-move]')]
 const nav=[...root.querySelectorAll('.switches button')]
 let current,bounds
 function stickAt(e){
  const r=bounds??stick.getBoundingClientRect(),rx=e.clientX-r.left-r.width/2,ry=e.clientY-r.top-r.height/2
  const d=Math.hypot(rx,ry),q=Math.min(1,r.width*.36/Math.max(1,d))
  knob.style.transform='translate('+rx*q+'px,'+ry*q+'px)'
  const power=Math.max(0,Math.min(1,(d/r.width-.075)/.28))
  townStick.power=power;townStick.x=power*rx/(d||1);townStick.y=power*ry/(d||1)
  const aim=[]
  if(d>r.width*.09){
   if(Math.abs(rx)>.38*d)aim.push(rx<0?'a':'d')
   if(Math.abs(ry)>.38*d)aim.push(ry<0?'w':'s')
  }
  return aim
 }
 function down(e){
  const el=e.currentTarget
  if(el===stick&&[...pointers.values()].some(p=>p.el===stick))return
  if(el===stick)bounds=stick.getBoundingClientRect()
  e.preventDefault();el.setPointerCapture(e.pointerId)
  const k=el.dataset.move
  pointers.set(e.pointerId,{el,keys:el===stick?stickAt(e):[k==='jump'?' ':k]})
  el.classList.add('held');sync()
 }
 function up(e){
  const p=pointers.get(e.pointerId)
  if(!p)return
  pointers.delete(e.pointerId)
  if(p.el===stick){recenter();knob.style.transform=''}
  if(![...pointers.values()].some(q=>q.el===p.el))p.el.classList.remove('held')
  sync()
 }
 for(const el of [stick,...actions]){
  el.addEventListener('pointerdown',down)
  for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,up)
 }
 stick.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId)
  if(!p)return
  const next=stickAt(e)
  if(next.join()!==p.keys.join()){p.keys=next;sync()}
 })
 function reset(){
  recenter();pointers.clear();knob.style.transform=''
  for(const el of [stick,...actions])el.classList.remove('held')
 }
 function release(){reset();sync()}
 document.addEventListener('pointerdown',e=>{
  if(e.target.closest('#stick')||!document.querySelector('#port'))return
  reset()
 },true)
 root.oncontextmenu=e=>e.preventDefault()
 $('#leavePad').onclick=()=>{release();command('exit')}
 nav.forEach((btn,i)=>btn.onclick=()=>{
  release()
  if(i===4)command('spar')
  else if(i===3)command('resetPractice')
  else command('route',{id:branches(current.job)[i-1]||null})
 })
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 const label=actions.map(btn=>btn.querySelector('span')),reading=actions.map(btn=>btn.querySelector('b'))
 function update(s,id){
  const p=s.players.find(q=>q.id===id),g=s.game,job=jobs[p.job],spec=routes[p.route]
  current=p
  const slots=barSkills(p),boss=g.mobs.find(a=>a.kind==='gate')
  if($('.switches').hidden!==!g.training)$('.switches').hidden=!g.training
  if(g.training){nav[4].classList.toggle('chosen',!!g.spar);set(nav[4],g.spar?'结束':'盾反')}
  nav.slice(0,3).forEach((el,i)=>{
   const kind=branches(p.job)[i-1]||null
   set(el,routes[kind]?.name||'基础');el.classList.toggle('chosen',kind===(p.route||null))
  })
  set($('.readout strong'),(spec?.name||job.name)+'　'+p.hp+' / '+p.max+'　'+job.resource+' '+p.mp)
  const bars=root.querySelectorAll('.readout i')
  bars[0].style.width=100*p.hp/p.max+'%';bars[1].style.width=p.mp+'%'
  set($('.readout small'),[(p.hits>1?p.hits+' 连击':''),p.ward?'盾 '+p.ward:'',p.job==='tech'?'热 '+p.heat:'',p.fusion?'灵合':''].filter(Boolean).join('　'))
  set($('.team'),s.players.filter(q=>q.id!==id&&(!g.wild||p.band===q.band)).map(q=>q.name+'　'+(q.online?Math.ceil(q.hp/q.max*100)+'%':'断开')).join('\n'))
  set($('.objective'),g.wild?(boss?fieldName(g).split(' · ')[1]+' '+Math.ceil(100*boss.hp/boss.max)+'%':'讨伐 '+p.kills):g.training?'总伤害 '+p.damage:boss?stages[g.map].boss.split(' ')[0]+' '+Math.ceil(100*boss.hp/boss.max)+'%  ·  '+(boss.break?'已破韧':'韧性 '+Math.ceil(boss.poise*100/(boss.maxPoise||monsters.gate.poise))+'%'):(g.secret?'宝库 ':g.reprise?'回响·'+echoes[g.map].name+' ':g.map===9?'第 '+(g.wave+1)+' 波 ':stages[g.map].name+' ')+g.mobs.filter(m=>!m.hp).length+' / '+g.mobs.length)
  set($('.touchHelp'),g.spar?'盾反 '+g.parries+' 次 · '+(p.reversal?'点普攻追击！':g.mobs[0]?.warn?.t<=10?'现在格挡！':'面向敌人，在命中前点格挡'):g.wild?fieldHelp(p):g.chime?.hp&&g.wave===1&&!g.secret?'下路攻击金铃两次 · 剧情目标':g.open?(p.id===g.exit?g.crystal?(g.crystal.hp?'上路紫晶 · 攻击两次':'上路紫门 · 走近探索'):'向右走进传送门':'等待带队成员前进'):!p.hp?'已倒下，等待队友':g.secret?'绕后攻击赤盾禁卫，优先处理血翼魔':g.map===8?instruction(g,p):p.reversal?'精准盾反 · 点普攻追击':p.riposte?'极限闪避 · 按普攻反击':g.reprise?echoHelp(g):g.training&&spec?skills[slots[4]].name+' · '+skills[slots[4]].tip:p.star===100?'星能已满 · 点亮起的 '+skills[finisher(p)].name:g.training?job.tip||(p.job==='blade'?'挑星 → 跳跃 → 空中普攻 → 坠星斩':'冰环冻结后，灼界引爆'):stages[g.map].tip)
  actions.forEach((btn,i)=>{
   const slot=i===7?4:i<4?i:-1
   const s=skills[slots[slot]]
   if((i===3||i===7)&&btn.hidden!==!s)btn.hidden=!s
   const cd=i===8?p.guardCD:i===4?p.dodge:p.cd[slot]||0
   set(label[i],i===8?'格挡':i===6?(p.star===100?skills[finisher(p)].name:'星能 '+p.star):i===0?(p.riposte?'反击':s?.name||'普攻'):i===2&&p.job==='blade'&&p.h?'坠星斩':i===4?'闪避':i===5?'跳跃':s?.name||'')
   set(reading[i],cd&&i!==0?(Math.ceil(cd/6)/10).toFixed(1):'')
   if(i===8)btn.classList.toggle('awaken',!!p.brace)
   if(i===7)btn.classList.toggle('imprinted',!!s?.styleName)
   if(i===6||i===0)btn.classList.toggle('awaken',i===6?p.star===100:!!p.riposte)
   btn.classList.toggle('low',!!s&&Math.ceil(s.cost*(p.gear?.sets?.[1]>=4?.8:1))>p.mp)
   if(btn.getAttribute('aria-label')!==label[i].textContent)btn.setAttribute('aria-label',label[i].textContent)
  })
 }
 return {keys:()=>[...pointers.values()].flatMap(p=>p.keys),reset,update}
}
