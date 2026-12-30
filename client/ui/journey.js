import {commission,deskUI,sideHome} from './dispatch.js'
import {errands,stateOf} from '/config/errands.js'
import {routeCard,gateCard,partyBeacon} from './beacons.js'
import {converse,endConversation} from './conversation.js'
import {say,voiceButton,silence} from '../audio/dialogue.js'
import {playFilm} from './cinema.js'
import {atlas} from '/config/atlas.js'
import {wilds,regalia} from '/config/wild.js'
import {partyLimit,lockReason,destination} from '/config/unlocks.js'
import {callout,logbook} from './voyage.js'
import {current,canRing} from '/config/voyage.js'
import {branches,routes,skills,stages} from '/config/game.js'
import {chronicle} from '/config/expedition.js'
import {heirlooms,towns,quests,residents,relics,regionFor,npcX,gateX} from '/config/realms.js'
import {inventory} from './armory.js'
const pane=document.createElement('dialog')
pane.id='journey'
document.body.append(pane)
let context,tab,member=-1
const btn=(id,label,primary=false)=>'<button id="'+id+'" class="'+(primary?'primary':'')+'">'+label+'</button>'
export const dismiss=()=>{endConversation();silence();pane.close();desk.reset();pane.classList.remove('postDesk');tab='';member=-1}
const desk=deskUI(pane,showJourney,dismiss)
export function journeyNotice(msg){
 if(!pane.open)return false
 if(tab==='compose'&&msg.sent)showJourney('mail')
 return journeyError(msg.text)
}
export function showJourney(which,n=-1){
 if(pane.open&&tab!==which)pane.querySelector('section').scrollTop=0
 if(which!==tab||member!==n){endConversation();silence()}
 tab=which;member=n
 repaint()
}
export function visit(state,id,send,walk,refresh){
 const me=state.players.find(p=>p.id===id)
 context={state,me,send,walk,refresh,host:state.host===id}
 if(state.gate)showJourney('gate')
 else if(tab==='gate')dismiss()
 else if(pane.open)repaint()
}
export function journeyError(text){
 if(!pane.open)return false
 pane.querySelector('footer').textContent=text;return true
}
export function journalUpdate(){
 if(document.querySelector('#port'))context?.refresh()
 if(pane.open)repaint()
}
export function marker(j,n,area){
 if(!j)return ''
 if(n===2&&j.claims.length)return '◆ '
 const status=errands.filter(q=>q.area===area&&q.npc===n).map(q=>stateOf(j,q))
 if(status.includes('ready'))return '◆ '
 const related=quests.flatMap((q,i)=>q.npc===n&&visible(j,q,i)?[i]:[])
 return related.some(i=>j.active[i]>=quests[i].goal)?'◆ ':related.some(i=>j.active[i]==null)?'！':status.includes('new')?'✦ ':''
}
const visible=(j,q,i)=>!j.done.includes(i)&&(q.prev<0||j.done.includes(q.prev))
function repaint(){
 const {state,me,send,walk,host}=context
 const j=inventory()?.journal
 if(!j)return
 if(desk.paint(tab,member,context,inventory()))return
 let title='',html='',help='点击返回继续探索',n=member
 const npc=tab==='npc',area=state.area,offset=pane.querySelector('section')?.scrollTop||0
 const story=['船坞的铜铃响了三次。一封从明天寄来的信，提醒你去暮风平原寻找坠毁的航船。','矿工最后的账本只写了一句话。所有蓝晶都在向东生长，指向一棵从未见过的巨树。','水面浮现一座倒悬的天文台。被封存的月亮在它的穹顶下，等待最后一名守钟人。','守钟人在最后一页留下四个字，星港未沉。你听见最初出海时的铜铃声。']
 const quest=current(j),v=j.voyage,limit=partyLimit(state)
 const guide=()=>limit===8?routeCard(state,j,host):'<div class="letter routeGuide"><b>'+('下一关　'+destination(limit))+'</b>　'+(regionFor(limit)===area?btn('navigate','前往入口',true):host?btn('nextArea','前往'+towns[regionFor(limit)].name,true):'等待队长带队前往')+'</div>'
 if(tab==='voyage'){
  title='失时航线　·　'+Math.min(4,v?.chapter||0)+' / 4'
  const target=quest&&(area!==v?.chapter?(v?.chapter||0)*2:v?.phase===2?quest.map:null)
  html=target!=null&&lockReason(state,target)?'<div class="letter">'+quest.title+'　·　'+lockReason(state,target)+'</div>'+guide():logbook(j,area,host)
  help='探索者协会　/　剧情进度随角色保存'
 }else if(tab==='library'){
  const found=j.memories||[]
  title='纪元残页　'+found.length+' / 8'
  html=chronicle.map((row,i)=>'<h4>'+towns[i].region+'　/　'+towns[i].name+'</h4>'+[0,1].map(n=>'<article><div><b>'+row[n*2]+'</b><p>'+(found.includes(i*2+n)?(n?story[i]:row[3]):'未收录 · 探访'+(n?'东':'西')+'街记忆泉')+'</p></div></article>').join('')).join('')
  help='四座城的时间相隔一夜。是谁把明天的信寄回了星港？'
 }else if(tab==='memory'){
  const history=chronicle[area],collected=j.memories||[]
  title=history[n*2]+'　·　记忆泉'
  html='<div class="gateView"><small>纪元残页　/　'+(area*2+n+1)+'</small><h3>'+towns[area].region+'</h3><p>'+(n?story[area]:history[3])+'</p><p>已收录 '+collected.length+' / 8　·　首次发现 +12 星砂</p></div>'
  if(v?.phase===2&&v.chapter===area&&quest.well===n)html+='<div class="letter"><b>'+quest.title+'</b><p>'+quest.clue+'</p>'+btn('voyage','下一步',true)+'</div>'
  help='沿街道寻找每座城镇东西两端的记忆泉'
 }else if(tab==='field'||tab==='gate'&&state.outdoor){
  const w=wilds[area],gear=regalia[area],waiting=state.players.filter(q=>q.id!==state.host&&!q.ready)
  title=atlas[area*2].name+'　⇄　'+atlas[area*2+1].name
  const enter=tab==='field'?'<small>由队长带队前往野外哨站</small>':host?btn('start',waiting.length?'等待队员就绪':'确认风险并出发',true):btn('ready',me.ready?'取消准备':'了解风险 · 就绪',true)
  html='<div class="frontierInfo" style="--region:'+area*100/3+'%;--wild:'+w.color+'"><strong>'+atlas[area*2].boss+'</strong><span>世界首领　·　'+gear.name+'套装　/　'+gear.artifact+'</span></div>'+
   '<div class="riskBox"><b>营地外允许玩家攻击，死亡可能掉落已穿戴装备</b><br>普通 20%　·　红名 50%　·　每次最多一件。收藏、专武和职业传承饰品受保护。掉落后任何人可拾取，45 秒后消失。</div>'+
   '<div class="fieldStart">'+enter+' <span>'+state.players.filter(q=>q.ready||q.id===state.host).length+' / '+state.players.length+' 就绪</span></div>'+
   '<details><summary>区域故事、支路和掉落规则</summary><p>'+w.story+'</p><p>'+atlas[area*2].story+'</p><p>点上方地区名展开地图。摇杆或 WASD 自由移动。靠近紫色界门前往下一区域，攻击裂纹两次可以进入密室。</p><p>和平模式仅可反击红名，其他玩家仍可攻击你。自由攻击白名将红名 180 秒。同队免伤。倒下 5 秒后回营地。走近掉落装备按「拾取」。</p><p>精英必掉区域装备。首领每 150 秒重生，个人伤害达 2% 且在场可获奖励，首次掉落 '+gear.artifact+'。包满会转为星砂，请先留空位。</p></details>'
  help='公共地图　·　同服共享首领　·　营地绿圈内免战回血'
 }else if(tab==='gate'){
  const stage=stages[state.map],exam=state.exam
  title=stage.name
  const ready=state.players.filter(q=>q.online&&(q.id===state.host||q.ready)).length
  const choice=state.map<8&&state.players.some(q=>q.progress>=8)
  html=choice?gateCard(state,j,me,host):'<div class="gateView"><small>'+towns[area].region+'　/　副本入口</small><h3>'+stage.boss+'</h3><p>'+stage.tip+'</p>'+
   (exam?'<p>'+routes[exam].name+'　·　第一波内'+relics[exam][2]+'<br>试用技能　'+skills[routes[exam].skill].name+'　/　'+routes[exam].tip+'</p>':'')+
   '<p>'+(state.map===9?'无尽试炼 · 最高 '+j.best+' 波':exam?'两波挑战　·　首领必掉装备':'三个房间　·　留意上路的紫色封印')+'</p>'+
   (state.map>=2&&state.map<=7?'<small>专属掉落　'+heirlooms[me.job][0]+'·'+(state.map%2?'戒指':'项链')+'</small>':'')+
   '<p>就绪 '+ready+' / '+state.players.length+'　'+state.players.map(q=>q.name+(!q.online?' 离线':q.ready||q.id===state.host?' ✓':' …')).join('　')+'</p>'+
   (host?btn('start','进入副本',true):btn('ready',me.ready?'取消准备':'准备就绪',true))+'</div>'
  if(canRing(j,state.map))html+='<div class="letter">失时航线　·　第二间的下方，击响'+quest.prop+'两次并通关。</div>'
  help=state.reprise?'金环合拢前迎向箭头格挡，可反射攻击':host?'队员就绪后可带领队伍进入':'等待队长带领队伍进入'
 }else if(tab==='areas'){
  title='界域航线　·　'+(state.players.length>1?'小队 ':'')+limit+' / 8'
  html=guide()+'<div class="islands">'+towns.map((t,i)=>{
   const why=lockReason(state,t.gates[0])
   const label=why?'封锁':i===area?'当前':i*2<limit-1?'已通关':'已开放'
   const detail=why||t.gates.map(k=>(k<limit?'✓ ':k===limit?'◆ ':'锁 ')+stages[k].name).join('　')
   return '<button id="area'+i+'" '+(why?'class="sealed" ':'')+(host&&!why?'':'disabled')+' style="--hue:'+t.tint+';background-image:linear-gradient(90deg,#06162aec,#06162a51),url(client/media/'+['harbor','frontier','grove','rift'][i]+'.webp?v=040)"><small>'+t.region+'　·　'+label+'</small><strong>'+t.name+'</strong>'+detail+'</button>'
  }).join('')+'</div>'
  help=limit===8?'✦ 亮起的入口可挑战回响　·　无尽试炼在夜航堡找澜音':state.players.length>1?'按队伍中进度最低的角色开放，由队长切换城镇':'◆ 当前挑战　　通关两座副本后开放下一座城镇'
 }else{
  title=npc?residents[n][0]+' · '+residents[n][1]:'探索手记　'+j.done.length+' / '+quests.length
  if(npc){
   html='<div class="speaker"><canvas width="256" height="256"></canvas><div>'+residents[n][2]+' '+voiceButton('hi'+n)+'<p>'+
    (n===0?btn('travel','界域航线')+(area===3&&host?(lockReason(state,9)?'<small>无尽试炼 · '+lockReason(state,9)+'</small>':btn('abyss','无尽试炼',true)):''):n===1?btn('smith','装备工坊',true):'')+'</p></div></div>'
   html+=commission(j,area,n)+callout(j,area,n)
   if(n===2){
    html+='<h4>转职试炼　·　单人</h4>'
    if(!me.cleared)html+='<p>首次通关任意普通副本后，回星港找我。</p>'
    else if(area!==0)html+='<p>转职试炼入口在星港，请先返回星港。</p>'
    else if(!host||state.players.length>1)html+='<p>试炼需要独自完成，请单独创建房间。</p>'
    for(const k of branches(me.job)){
     const [item,perk,goal]=relics[k],known=j.routes.includes(k)
     html+='<article><div><b>'+routes[k].name+(j.proof.includes(k)?'　✓ 已通过':'')+'</b><p>'+goal+'<br>专武 · '+item+'　'+perk+'</p></div><div>'+
      (j.claims.includes(k)?btn('prize_'+k,'领取专武',true):'')+
      (me.cleared&&area===0&&host&&state.players.length===1?btn('exam_'+k,'发起试炼',!known):'')+
      (known?btn('path_'+k,me.route===k?'已转职':'切换路线'):'')+'</div></article>'
    }
    if(me.route)html+=btn('path_','恢复基础职业')
   }
  }
  const lines=quests.map((q,i)=>{
   if(npc&&q.npc!==n||!visible(j,q,i))return ''
   const value=j.active[i],done=value>=q.goal
   const target=q.map<0?'任意副本':towns[regionFor(q.map)].name+' · '+stages[q.map].name
   const action=npc?done?btn('claim'+i,'领取奖励',true):value==null?btn('take'+i,'接受任务',true):'<small>进行中</small>':btn('track'+q.npc,done?'交给'+residents[q.npc][1]:'找'+residents[q.npc][1],done)
   const note=q.map>=0&&!done&&lockReason(state,q.map)
   return '<article><div><b>'+(i<7?'主线':'支线')+'　'+q.title+'</b><p>'+q.story+' '+voiceButton('task'+i)+'</p><small>'+target+(note?'（'+note+'）':'')+'　'+(value??0)+' / '+q.goal+'　✦ '+q.dust+' 星砂</small></div>'+action+'</article>'
  }).join('')
  if(!npc)html+='<div class="extraTasks">'+btn('sideTab','四城来信 · 支线 '+Object.values(j.errands||{}).filter(x=>x.done).length+'/16',true)+btn('mailTab','邮箱')+'</div>'
  html+=lines||(!npc?'<p>已完成全部委托。</p>':'')
  if(!npc)html+=btn('replayFilm','重温入城')+'　'+btn('voyage','失时航线')+'　'+btn('library','纪元残页　'+(j.memories?.length||0)+' / 8')+'<h4>已完成</h4><p>'+j.done.map(i=>quests[i].title).join('　')+'</p>'
  help='◆ 可领奖　　！可接取　　无尽试炼在夜航堡找澜音'
 }
 pane.innerHTML='<header><strong>'+title+'</strong>'+btn('dismiss',tab==='gate'&&host?'离开入口':'返回')+'</header><section>'+html+'</section><footer>'+help+'</footer>'
 if(!pane.open){pane.showModal();pane.querySelector('section').scrollTop=0}
 else pane.querySelector('section').scrollTop=offset
 if(npc)converse(pane,n,'hi'+n)
 pane.oncancel=e=>{e.preventDefault();pane.querySelector('#dismiss').click()}
 pane.onclick=e=>{
  const voice=e.target.closest('[data-voice]')?.dataset.voice
  if(voice)return say(voice,true)
  const id=e.target.closest('button')?.id
  if(id==='echoGate'||id==='ordinaryGate'){
   if((id==='echoGate')!==!!state.reprise)send('reprise',{map:state.map,enabled:id==='echoGate',ticket:state.ticket})
   return
  }
  if(id==='followEcho'&&host){
   const k=partyBeacon(state)
   if(k<8){
    dismiss()
    if(area===regionFor(k))document.getElementById('gate'+k).click()
    else send('area',{area:regionFor(k)})
   }
   return
  }
  if(id==='sideTab')return showJourney('side',sideHome(j,area))
  if(id==='mailTab')return showJourney('mail')
  const call=e.target.closest('[data-commission]')
  if(call)return showJourney('sideTalk',+call.dataset.commission)
  if(!id)return
  const i=+id.at(-1)
  if(id==='replayFilm'){dismiss();playFilm(area,me,true);return}
  if(id==='dismiss'){
   if(tab==='gate'&&host)send('cancelGate')
   dismiss()
  }else if(id==='voyage')showJourney('voyage')
  else if(id==='sail'||id.startsWith('anchor')){
   send('voyage',{op:id==='sail'?'begin':'finish',choice:id==='anchor'?undefined:i})
   showJourney('voyage')
  }
  else if(id==='nextArea'){dismiss();send('area',{area:regionFor(limit)})}
  else if(id==='navigate'){dismiss();document.getElementById('gate'+limit).click()}
  else if(id==='trace'||id==='trail'){
   dismiss();document.getElementById(id==='trail'?'gate'+quest.map:quest.well?'east':'west').click()
  }
  else if(id==='library')showJourney('library')
  else if(id==='travel')showJourney('areas')
  else if(id==='smith'){dismiss();document.querySelector('#gearBag').click()}
  else if(id.startsWith('area')){dismiss();send('area',{area:i})}
  else if(id.startsWith('track')){dismiss();document.querySelector('#npc'+i).click()}
  else if(id.startsWith('take')||id.startsWith('claim'))send('quest',{id:i,op:id.slice(0,-1)})
  else if(id.startsWith('prize_'))send('redeem',{id:id.slice(6)})
  else if(id.startsWith('exam_'))send('gate',{map:8,id:id.slice(5)})
  else if(id==='abyss')send('gate',{map:9})
 }
}
