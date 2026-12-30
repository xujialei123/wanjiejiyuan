import {echoNumber,echoLock} from '../config/reprise.js'
import {syncPost,advanceSide,side,post,postcard,setKit} from './post.js'
import {archive,catalog} from '../config/codex.js'
import {Frontier} from './frontier.js'
import {trailhead} from '../config/wild.js'
import {requirement,lockReason,prerequisite} from '../config/unlocks.js'
import {itinerary,current,canRing} from '../config/voyage.js'
import {accept,investigate,resolveStory} from './voyage.js'
import {randomUUID,randomInt} from 'node:crypto'
import {createBag,change,syncGear,drop,harvest} from './armory.js'
import {migrate,quest,count,certify,redeem,completeEcho} from './journal.js'
import {towns,gateX,regionFor,quests,trial,endless} from '../config/realms.js'
import {profiles,nickname} from './progress.js'
import {safeLook,signet,maxRoles} from '../config/identity.js'
import {rating} from '../config/armory.js'
import {routes,jobs,rules} from '../config/game.js'
import {Dungeon} from '../core/dungeon.js'
export function partyService(log,folder,auth){
 const saves=profiles(folder)
 function persist(s){
  if(s.r.training)return
  archive(s.bag);syncPost(s.bag)
  try{
   const record={...s.p,name:s.name,playedAt:s.playedAt}
   if(s.borrowed)record.route=s.original
   saves.save(s.key,record,s.bag)
   return true
  }catch(e){log('save-error',e.message);send(s.ws,{type:'error',text:'写入存档失败，请检查磁盘'});return false}
 }
 // A public role handle identifies a slot in this account only. Party
 // snapshots never contain the private file key or a role handle.
 function summary(role,job,data){
  const progress=Math.max(0,Math.min(trial,data.bag?.journal?.progress??data.progress??(data.cleared?1:0)))
  return {role,job,name:nickname(data.name),route:routes[data.route]?.job===job?data.route:null,
   progress,...(progress===trial?{echoes:echoNumber(data.bag?.journal||data)}:{}),power:rating(job,data.gear),look:safeLook(data.look),signet:data.bag?signet(data.bag):data.signet||0}
 }
 function roster(owner){
  if(!owner||!auth?.heroFiles)return []
  const result=[]
  for(const {job,file,role,request} of auth.heroFiles(owner)){
   if(!Object.hasOwn(jobs,job))continue
   try{
    const {data}=saves.open(file,job,true)
    if(data.bag||data.name||data.gear||data.cleared){
     const card=role?summary(role,job,data):{job,name:nickname(data.name)}
     // The owner's tab can retire a saved draft even if the acknowledgement was lost.
     if(request)card.receipt=request
     result.push({card,time:data.playedAt||0})
    }
   }catch(e){log('profile-read-error',e.name)}
  }
  return result.sort((a,b)=>b.time-a.time).map(q=>q.card)
 }
 const rooms=new Map(),sessions=new Map(),postalTimes=new Map()
 const occupied=key=>[...sessions.values()].some(q=>!q.r.training&&q.key===key)
 const send=(ws,data)=>{if(ws.readyState===1)ws.send(JSON.stringify(data))}
 const wilds=new Map()
 function inventory(s){
  if(!s.r.training)send(s.ws,{type:'bag',bag:s.bag})
 }
 const townTime=r=>(Date.now()-r.since)/1000
 function broadcast(r){
  if(r.field){for(const s of r.seats.values())r.field.broadcast(s);return}
  const payload=JSON.stringify({type:'state',reprise:r.reprise,ticket:r.ticket,outdoor:r.outdoor,street:r.stage==='lobby'?[...r.seats.values()].filter(q=>q.pos).map(q=>q.pos):undefined,townTime:r.stage==='lobby'?townTime(r):undefined,area:r.area,gate:r.gate,exam:r.exam,map:r.map,code:r.code,host:r.host,stage:r.stage,players:r.players,game:r.game?.snapshot()})
  for(const s of r.seats.values())if(s.p.online&&s.ws.readyState===1&&(s.ws.bufferedAmount<18000||r.stage!=='fight'))s.ws.send(payload)
 }
 function leave(s){
  const {r,p}=s
  if(s.field)s.field.remove(s)
  sessions.delete(s.token);r.seats.delete(p.id);r.inputs.delete(p.id)
  r.players.splice(r.players.indexOf(p),1)
  s.ws.seat=null
  if(!r.players.length){rooms.delete(r.code);return}
  if(r.host===p.id)r.host=(r.players.find(q=>q.online)||r.players[0]).id
  broadcast(r)
 }
 function bind(s,ws){
  if(s.ws&&s.ws!==ws){s.ws.seat=null;s.ws.close(4001)}
  s.ws=ws;ws.seat=s;s.p.online=true;s.taps=new Set();s.seq=0;s.p.ack=0;s.p.ackTick=0;s.r.inputs.set(s.p.id,[])
  send(ws,{type:'identity',id:s.p.id,token:s.token,job:s.p.job,name:s.name,training:s.r.training,save:s.r.training||s.owner?null:s.key,
   hero:summary(s.role,s.p.job,{...s.p,name:s.name})})
  inventory(s);broadcast(s.r)
 }
 function resetInput(r,p){
  const s=r.seats.get(p.id)
  s.taps.clear();r.inputs.set(p.id,[])
  s.seq=p.ack=p.ackTick=0
 }
 function message(ws,m){
  const error=text=>send(ws,{type:'error',text})
  if(!m||typeof m!=='object')return
  if(!ws.seat){
   if(m.type==='resume'){
    const s=sessions.get(m.token)
    if(!s||s.owner!==ws.account?.id||!s.p.online&&s.until<Date.now())return send(ws,{type:'reset'})
    // A refreshed tab can arrive before the prior TCP connection closes.
    sessions.delete(s.token);s.token=randomUUID();sessions.set(s.token,s)
    return bind(s,ws)
   }
   if(m.type==='dress'){
    const owner=ws.account?.id,job=m.job
    if(typeof job!=='string'||!Object.hasOwn(jobs,job))return error('请重新选择职业')
    const row=owner?auth.roleFor?.(owner,m.role):null
    if((auth?.enabled||owner)&&row?.job!==job)return error('请重新选择自己的角色')
    const key=owner?row.file:m.save
    if(!key||occupied(key))return error('角色正在游戏中，请先离开房间')
    if(m.name&&(!nickname(m.name)||nickname(m.name)!==m.name))return error('请输入 1 至 10 个文字、数字、下划线或短横线')
    try{
     const {data}=saves.open(key,job,true,true)
     data.name=nickname(m.name)||nickname(data.name)||(!owner?nickname(m.oldName):'')
     if(m.look!=null)data.look=safeLook(m.look)
     saves.save(key,data,data.bag)
     return send(ws,{type:'outfit',hero:summary(row?.role,job,data)})
    }catch(e){log('outfit-error',e.name);return error('外观保存失败，请稍后重试')}
   }
   if(!['create','join'].includes(m.type)||typeof m.job!=='string'||!Object.hasOwn(jobs,m.job))return error('请重新选择职业')
   let r
   if(m.type==='create'){
    let code
    do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
    r={code,band:randomUUID().slice(0,12),since:Date.now(),map:0,area:0,gate:false,training:m.training===true,stage:'lobby',seats:new Map(),players:[],inputs:new Map()}

   }else{
    r=rooms.get(m.code)
    if(!r)return error('房间号无效，请确认连接的是同一台主机')
    if(r.training||r.exam||r.stage!=='lobby'||r.players.length>=rules.party)return error('队伍已满或已进入副本')
   }
   if(typeof m.name==='string'&&m.name.trim()&&!nickname(m.name))return error('请用文字、数字、下划线或短横线取名')
   const owner=ws.account?.id
   if(auth?.enabled&&!owner)return error('请重新登录')
   const fresh=m.fresh===true
   if(fresh&&m.role!=null)return error('新建角色时不能选择旧存档')
   let row,stored,request=null
   if(owner&&auth.roleFor){
    if(fresh){
     if(m.request!=null){
      if(typeof m.request!=='string'||!/^[-a-zA-Z0-9_]{12,48}$/.test(m.request))return error('请重新打开创建界面')
      request=m.request
      row=auth.requested(owner,request)
     }
    }else if(m.role!=null){
     row=auth.roleFor(owner,m.role)
     if(!row)return error('没有找到这个角色，请重新选择')
    }else{
     // A pre-upgrade client can resume its sole old save, but cannot
     // silently pick one of several characters with the same class.
     const candidates=auth.matching(owner,m.job)
     if(candidates.length>1)return error('此职业有多个角色，请刷新后选择角色')
     row=candidates[0]
    }
    if(row&&row.job!==m.job)return error('存档与职业不符，请重新选择')
    stored=row?.file
   }else if(owner)stored=auth.fileFor(owner,m.job,!r.training)
   else stored=fresh?undefined:m.save
   let opened
   try{opened=saves.open(stored,m.job,!!owner,!!row||!owner&&!!stored)}catch(e){
    log('profile-read-error',e.name);return error(owner?'读取角色失败，请稍后重试':'未能读取存档，请确认已连接到原来的主机')
   }
   const {key,data}=opened
   const {name:previous,playedAt,bag=createBag(m.job,data.gear),...profile}=data
   const name=nickname(fresh&&row?'':m.name)||nickname(previous)||(!owner?nickname(m.oldName):'')
   const p={id:randomUUID().slice(0,8),name:name||'旅者'+(r.players.length+1),job:m.job,ready:false,pity:0}
   if(!r.training){
    if(occupied(key))return error('这个角色已在房间中，请先退出原房间或等待重连席位释放')
    Object.assign(p,profile)
   }
   p.look=safeLook(stored?data.look:m.look)
   p.progress=migrate(bag,p).progress
   if(!r.training){
    if(p.progress===trial)p.echoes=echoNumber(bag.journal)
    if(r.reprise&&echoLock([p],r.map))return error('队伍正在挑战归星回响，'+echoLock([p],r.map))
    const target=r.gate?r.map:towns[r.area].gates[0]
    if(p.progress<requirement(target))return error('队伍位于未解锁区域，请'+prerequisite(target))
    p.cleared=p.progress>0
   }
   if(!r.training)archive(bag)
   syncGear(p,bag)
   const s={r,p,key,role:row?.role,bag,owner,ws,name,playedAt:Date.now(),token:randomUUID()}
   // Save only after the room and progress checks pass. Never acknowledge
   // a new name until its atomic write succeeds, even on an existing save.
   if(!r.training&&owner&&auth.createRole&&!row){
    try{
     const saved=auth.createRole(owner,m.job,request,index=>{
      s.role=index.role;s.key=index.file
      return persist(s)
     })
     if(saved==='full')return error('角色栏已满，每个账号最多保存 '+maxRoles+' 名角色')
     if(saved==='failed')return
    }catch(e){log('role-create-error',e.name);return error('创建失败，请稍后重试')}
   }else if(!r.training&&!persist(s))return
   if(m.type==='create'){rooms.set(r.code,r);log('create',r.code)}
   r.host??=p.id;r.players.push(p);r.seats.set(p.id,s);sessions.set(s.token,s)
   bind(s,ws);return
  }
  const s=ws.seat,{r,p}=s
  if(m.type==='leave'){
   leave(s)
   return send(ws,{type:'reset',heroes:s.owner?roster(s.owner):undefined,
    hero:s.owner||r.training?undefined:summary(undefined,p.job,{...p,name:s.name})})
  }
  if(m.type==='keys'){
   if(r.stage==='fight'&&Array.isArray(m.keys)){
    const keys=m.keys.slice(0,13).filter(k=>['w','a','s','d',' ','shift','j','k','l','x','c','v','f'].includes(k))
    for(const k of keys)if(!r.inputs.get(p.id).includes(k))s.taps.add(k)
    if(Number.isSafeInteger(m.seq)&&m.seq>0)s.seq=m.seq
    r.inputs.set(p.id,keys)
    s.last=Date.now()
   }
   return
  }
  if(m.type==='route'&&(r.training||r.stage!=='fight'&&p.cleared)){
   if(m.id!==null&&(typeof m.id!=='string'||!Object.hasOwn(routes,m.id)||routes[m.id].job!==p.job))return error('这条路线不属于当前职业')
   if(!r.training&&m.id&&!s.bag.journal.routes.includes(m.id))return error('请先到星港找朔白完成转职试炼')
   p.route=m.id;p.ready=false
   if(r.training){resetInput(r,p);r.game=new Dungeon(r.players,true)}
   else persist(s)
   return broadcast(r)
  }
  if(m.type==='spar'&&r.training){
   const on=!r.game.spar
   resetInput(r,p);r.game=new Dungeon(r.players,true)
   if(on){
    Object.assign(r.game,{spar:true,lastParry:0,parries:0})
    r.game.mobs.length=1;p.star=0
   }
   return broadcast(r)
  }
  if(m.type==='resetPractice'&&r.training){
   resetInput(r,p);r.game=new Dungeon(r.players,true);return broadcast(r)
  }
  if(s.field){
   if(m.type==='fieldAction'){
    if(m.op==='return'){
     if(p.id!==r.host)return error('请队长带队回城，或选择离队')
     for(const q of r.seats.values()){
      q.field.remove(q);q.p.ready=false;q.talking=null;q.x=null;q.pos=null;inventory(q)
     }
     r.field=null;r.outdoor=false;r.gate=false;r.stage='lobby';r.since=Date.now();return broadcast(r)
    }
    s.field.action(s,m.op)
   }
   return
  }
  if(r.stage==='fight')return
  if(m.type==='walk'&&r.stage==='lobby'){
   if(!Number.isFinite(m.x)||!Number.isFinite(m.y)||!m.arrive&&Date.now()-s.walk<65)return
   s.walk=Date.now()
   const pos={type:'walk',id:p.id,x:Math.max(68,Math.min(3772,m.x)),y:Math.max(505,Math.min(649,m.y)),face:m.face<0?-1:1}
   s.x=pos.x;s.pos=pos;s.talking=null
   if(m.arrive&&Number.isInteger(m.npc)&&m.npc>=0&&m.npc<4&&Math.abs(itinerary(m.npc,townTime(r),r.area).x-pos.x)<130)s.talking=m.npc
   for(const q of r.seats.values())if(q!==s)send(q.ws,pos)
   return
  }
  const host=r.host===p.id,lobby=r.stage==='lobby'&&!r.training
  const nearby=x=>Number.isFinite(s.x)&&Math.abs(s.x-x)<112
  const talking=n=>n!=null&&(s.talking===n||nearby(itinerary(n,townTime(r),r.area).x))
  function resetStreet(){
   r.since=Date.now()
   for(const q of r.seats.values()){q.x=null;q.pos=null;q.talking=null}
  }
  function resetGate(){
   r.gate=false;r.exam=null;r.outdoor=false;r.reprise=undefined;r.ticket=undefined
   for(const q of r.players)q.ready=false
  }
  if(m.type==='area'&&host&&lobby&&Number.isInteger(m.area)&&towns[m.area]){
   const why=lockReason(r,towns[m.area].gates[0])
   if(why)return error(why)
   resetGate();r.area=m.area
   resetStreet()
   return broadcast(r)
  }
  if(m.type==='fieldGate'&&lobby&&host){
   if(!nearby(trailhead))return error('请先走到野外哨站')
   const why=lockReason(r,r.area*2)
   if(why)return error(why)
   resetGate();r.gate=true;r.outdoor=true;r.map=r.area*2
   return broadcast(r)
  }
  if(m.type==='gate'&&lobby&&host){
   if(!Number.isInteger(m.map)||m.map<0||m.map>endless||regionFor(m.map)!==r.area||!(m.map===trial?talking(2):m.map===endless?talking(0):nearby(gateX(m.map))))return error('请走近本区的副本入口')
   const why=lockReason(r,m.map)
   if(why)return error(why)
   if(m.map===trial){
    if(r.players.length!==1)return error('请单独进入转职试炼')
    if(!p.cleared||typeof m.id!=='string'||routes[m.id]?.job!==p.job)return error('请先通关任意普通副本，再选择本职业路线')
   }
   resetGate();r.gate=true;r.map=m.map;r.exam=m.map===trial?m.id:null
   return broadcast(r)
  }
  // A switch invalidates readiness for all seats. A slow click or an
  // older client cannot approve a different difficulty implicitly.
  if(m.type==='reprise'){
   if(!host||!lobby||!r.gate||r.outdoor||r.exam||r.map>=trial||m.map!==r.map||m.ticket!==r.ticket||typeof m.enabled!=='boolean')return error('请由队长在当前普通副本入口选择难度')
   if(!!r.reprise===m.enabled)return
   if(m.enabled){
    const reason=echoLock(r.players,r.map)
    if(reason)return error(reason)
   }
   r.reprise=m.enabled;r.ticket=randomUUID().slice(0,12)
   for(const q of r.players)q.ready=false
   return broadcast(r)
  }
  if(m.type==='cancelGate'&&lobby&&host){resetGate();return broadcast(r)}
  if(m.type==='town'&&host&&r.stage!=='fight'){
   resetGate();r.stage='lobby';r.game=null;resetStreet()
   return broadcast(r)
  }
  // Receipts, quest state, gear and currency are a single atomic save.
  // Never publish the new bag, or notify a sender, before rename succeeds.
  function commitPrivate(recipient,apply,wear=false){
   const old=recipient.bag,copy=structuredClone(old)
   let text
   try{text=apply(copy)}catch(e){error(e.message);return false}
   recipient.bag=copy
   if(wear)syncGear(recipient.p,copy)
   if(!persist(recipient)){
    recipient.bag=old
    if(wear)syncGear(recipient.p,old)
    if(recipient!==s)error('投递暂时失败，请稍后重试')
    return false
   }
   inventory(recipient)
   if(text)send(recipient.ws,{type:'postNotice',text})
   if(wear){recipient.p.ready=false;broadcast(r)}
   return true
  }
  if(lobby&&m.type==='side')return commitPrivate(s,b=>side(b,m,r.area,talking,nearby))
  if(lobby&&m.type==='post'){
   if(m.op==='send'){
    const recipient=r.seats.get(m.to)
    if(!recipient?.p.online||recipient===s)return error('请重新选择同队在线旅人')
    // Account scope also covers leaving a room or switching characters.
    // Local guest saves have a private file id in lieu of an account.
    const now=Date.now(),sender=s.owner??s.key
    if(postalTimes.get(sender)>now)return error('请稍等片刻再寄明信片')
    if(commitPrivate(recipient,b=>{
     postcard(b.journal,p.name,r.area,m.card)
     return p.name+' 寄来一张明信片'
    })){
     for(const [id,due] of postalTimes)if(due<=now)postalTimes.delete(id)
     postalTimes.set(sender,now+30000)
     send(s.ws,{type:'postNotice',text:'已寄给 '+recipient.p.name,sent:true})
    }
    return
   }
   return commitPrivate(s,b=>post(b,p.job,m))
  }
  if(!r.training&&m.type==='setKit')return commitPrivate(s,b=>setKit(b,p.job,m),m.op==='wear')
  if(lobby&&m.type==='voyage'){
   if(!talking(current(s.bag.journal)?.npc))return error('请找本章的委托人交谈')
   try{accept(s.bag,r.area,m.op,m.choice)}catch(e){return error(e.message)}
   persist(s);return inventory(s)
  }
  if(lobby&&m.type==='discover'){
   const j=s.bag.journal
   const spot=nearby(853)?0:nearby(2980)?1:-1
   if(spot<0)return error('请靠近街区的记忆泉')
   const code=r.area*2+spot
   j.memories??=[]
   const trace=investigate(j,code)
   if(!j.memories.includes(code)){
    j.memories.push(code);s.bag.dust+=12
   }else if(!trace)return
   persist(s);inventory(s)
   return
  }
  if(lobby&&(m.type==='quest'||m.type==='redeem')){
   const npc=m.type==='redeem'?2:Number.isInteger(m.id)?quests[m.id]?.npc:null
   if(!talking(npc))return error('请走到委托人身边交谈')
   try{
    if(m.type==='quest')quest(s.bag,m.id,m.op)
    else if(typeof m.id==='string')redeem(s.bag,p.job,m.id)
    else return
   }catch(e){return error(e.message)}
   persist(s);return inventory(s)
  }
  if((m.type==='ready'||m.type==='start')&&m.ticket!==r.ticket)return error('挑战难度已更改，请重新确认')
  if((m.type==='armory'||m.type==='equip'&&p.reward)&&!r.training){
   const quick=m.type==='equip',op=quick?'wear':m.op,uid=quick?p.reward.uid:m.uid
   if(typeof op!=='string')return
   if(op==='pin'){
    if(m.key!==null&&(typeof m.key!=='string'||!catalog(p.job).some(x=>x.id===m.key)))return error('未知图鉴条目')
    s.bag.target=m.key;if(m.key)s.bag.pinSet=null;persist(s);return inventory(s)
   }
   try{change(s.bag,p.job,op,uid,m.index)}catch(e){return error(e.message)}
   p.ready=false
   if(p.reward?.uid===uid&&(op==='wear'||op==='salvage'))p.reward=null
   syncGear(p,s.bag);persist(s);inventory(s)
  }
  else if(m.type==='ready'&&p.id!==r.host&&r.gate)p.ready=!p.ready
  else if(m.type==='start'&&p.id===r.host){
   if(!r.training&&!r.gate)return error('请先走到副本入口')
   if(!r.training&&lockReason(r,r.map))return error(lockReason(r,r.map))
   if(r.reprise&&echoLock(r.players,r.map))return error(echoLock(r.players,r.map))
   if(r.players.some(q=>!q.online||q.id!==r.host&&!q.ready))return error('请等待队员就绪')
   for(const q of r.players){q.ready=false;resetInput(r,q)}
   for(const seat of r.seats.values()){
    seat.bag.found=[];seat.bag.last={dust:0,recycled:0};seat.prize=null
   }
   if(r.outdoor){
    if(!wilds.has(r.area))wilds.set(r.area,new Frontier(r.area,send,persist))
    r.field=wilds.get(r.area);r.stage='fight';r.gate=false
    for(const seat of r.seats.values())r.field.enter(seat)
    return broadcast(r)
   }
   if(r.exam){s.original=p.route;s.borrowed=true;p.route=r.exam}
   r.game=new Dungeon(r.players,r.training,r.map,Math.random,r.reprise);r.stage='fight'
   if(r.game.explore&&[...r.seats.values()].some(t=>canRing(t.bag.journal,r.map)))r.game.chime={hp:2,x:1020,z:49}
   log('start',r.code,r.players.length)
  }else return error('当前无法执行此操作')
  broadcast(r)
 }
 function close(ws){
  const s=ws.seat
  if(!s||s.ws!==ws||!s.p.online)return
  s.p.online=false;s.p.ready=false;s.until=Date.now()+rules.grace*1000
  s.taps.clear();s.r.inputs.set(s.p.id,[])
  broadcast(s.r)
 }
 function step(){
  const now=Date.now()
  for(const r of rooms.values()){
   for(const s of r.seats.values()){
    if(!s.p.online&&now>s.until)leave(s)
    else if(now-s.last>1200)r.inputs.set(s.p.id,[])
   }
   if(r.field||r.stage!=='fight'||!r.players.some(p=>p.online))continue
   const frame=new Map(r.inputs)
   for(const s of r.seats.values())if(s.taps.size){
    frame.set(s.p.id,[...frame.get(s.p.id),...s.taps]);s.taps.clear()
   }
   for(const s of r.seats.values())if(s.seq!==s.p.ack){
    s.p.ack=s.seq;s.p.ackTick=r.game.tick+1
   }
   r.game.leader=r.host
   r.game.step(frame)
   if(r.game.award){
    for(const s of r.seats.values()){
     s.bag.dust+=r.game.award;s.bag.last.dust+=r.game.award;persist(s)
    }
    r.game.award=0
   }
   if(r.game.drops.length){
    for(const s of r.seats.values()){
     for(const m of r.game.drops){
      if(m.kind!=='cache')count(s.bag,-1)
      if(!r.training&&m.elite&&!r.game.secret){
       const text=advanceSide(s.bag,'elite',r.map)
       if(text)send(s.ws,{type:'postNotice',text})
      }
      const ore=harvest(s.bag,m,r.map)
      if(ore)send(s.ws,ore)
      const x=drop(s.p,s.bag,m.kind,r.map)
      if(m.kind==='gate')s.prize=x
      if(x)send(s.ws,{type:'drop',x:m.x,z:m.z,name:x.name,tier:x.tier,slot:x.slot,set:x.set,job:s.p.job,unique:!!(x.relic||x.lineage)})
     }
     persist(s)
    }
    r.game.drops.length=0
   }
   if(r.map===endless&&r.game.wave!==r.record){
    r.record=r.game.wave
    for(const s of r.seats.values()){
     const j=s.bag.journal
     j.best=Math.max(j.best,r.record);count(s.bag,endless,r.record);persist(s)
    }
   }
   if(r.game.result){
    r.stage=r.game.result
    for(const s of r.seats.values()){
     if(s.borrowed){
      if(r.stage==='won')certify(s.bag,r.exam)
      else s.p.route=s.original
      s.borrowed=false
     }
     if(r.stage==='won'&&!r.training){
      const j=s.bag.journal
      if(r.reprise)s.p.echoes=completeEcho(s.bag,r.game)
      else if(r.map<trial&&r.map===j.progress){
       s.p.progress=++j.progress
       s.bag.last.unlocked=j.progress
       if(j.progress===trial)s.p.echoes=echoNumber(j)
      }
      advanceSide(s.bag,'win',r.map)
      resolveStory(j,r.game);s.p.cleared=true;count(s.bag,r.map)
     }
     s.p.reward=s.prize||null
     persist(s);inventory(s)
    }
    log('finish',r.code,r.stage)
   }
   if(r.game.tick%2===0||r.game.result)broadcast(r)
  }
  for(const field of wilds.values())field.step()
 }
 function pending(owner){
  if(!owner)return
  const valid=[...sessions.values()].filter(s=>s.owner===owner&&!s.p.online&&s.until>=Date.now())
  return (valid.find(s=>!s.r.training)||valid[0])?.token
 }
 return {message,close,step,pending,roster}
}
