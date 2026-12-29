import {randomUUID,randomInt} from 'node:crypto'
import {jobs,rules} from '../config/game.js'
import {Dungeon} from '../core/dungeon.js'
export function partyService(log){
 const rooms=new Map(),sessions=new Map()
 const send=(ws,data)=>{if(ws.readyState===1)ws.send(JSON.stringify(data))}
 function broadcast(r){
  const payload=JSON.stringify({type:'state',code:r.code,host:r.host,stage:r.stage,players:r.players,game:r.game?.snapshot()})
  for(const s of r.seats.values())if(s.p.online&&s.ws.readyState===1&&s.ws.bufferedAmount<150000)s.ws.send(payload)
 }
 function leave(s){
  const {r,p}=s
  sessions.delete(s.token);r.seats.delete(p.id);r.inputs.delete(p.id)
  r.players.splice(r.players.indexOf(p),1)
  s.ws.seat=null
  if(!r.players.length){rooms.delete(r.code);return}
  if(r.host===p.id)r.host=(r.players.find(q=>q.online)||r.players[0]).id
  broadcast(r)
 }
 function bind(s,ws){
  if(s.ws&&s.ws!==ws){s.ws.seat=null;s.ws.close()}
  s.ws=ws;ws.seat=s;s.p.online=true;s.taps=new Set();s.r.inputs.set(s.p.id,[])
  send(ws,{type:'identity',id:s.p.id,token:s.token})
  broadcast(s.r)
 }
 function message(ws,m){
  const error=text=>send(ws,{type:'error',text})
  if(!m||typeof m!=='object')return
  if(!ws.seat){
   if(m.type==='resume'){
    const s=sessions.get(m.token)
    if(!s||s.p.online)return send(ws,{type:'reset'})
    return bind(s,ws)
   }
   if(!['create','join'].includes(m.type)||typeof m.job!=='string'||!Object.hasOwn(jobs,m.job))return error('请重新选择职业')
   let r
   if(m.type==='create'){
    let code
    do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
    r={code,stage:'lobby',seats:new Map(),players:[],inputs:new Map()}
    rooms.set(code,r);log('create',code)
   }else{
    r=rooms.get(m.code)
    if(!r)return error('房间号无效，请确认连接的是同一台主机')
    if(r.stage!=='lobby'||r.players.length>=rules.party)return error('队伍已满或已进入副本')
   }
   const name=typeof m.name==='string'?m.name.replace(/[^\p{L}\p{N}_-]/gu,'').slice(0,10):''
   const p={id:randomUUID().slice(0,8),name:name||'旅者'+(r.players.length+1),job:m.job,ready:false,pity:0}
   const s={r,p,token:randomUUID()}
   r.host??=p.id;r.players.push(p);r.seats.set(p.id,s);sessions.set(s.token,s)
   bind(s,ws);return
  }
  const s=ws.seat,{r,p}=s
  if(m.type==='leave'){leave(s);return send(ws,{type:'reset'})}
  if(m.type==='keys'){
   if(r.stage==='fight'&&Array.isArray(m.keys)){
    const keys=m.keys.slice(0,9).filter(k=>['w','a','s','d',' ','shift','j','k','l'].includes(k))
    for(const k of keys)if(!r.inputs.get(p.id).includes(k))s.taps.add(k)
    r.inputs.set(p.id,keys)
    s.last=Date.now()
   }
   return
  }
  if(r.stage==='fight')return
  if(m.type==='equip'&&p.reward){p.gear=p.reward;p.reward=null}
  else if(m.type==='ready'&&p.id!==r.host)p.ready=!p.ready
  else if(m.type==='start'&&p.id===r.host){
   if(r.players.some(q=>!q.online||q.id!==r.host&&!q.ready))return error('请等待队员就绪')
   for(const q of r.players){q.ready=false;r.inputs.set(q.id,[])}
   r.game=new Dungeon(r.players);r.stage='fight';log('start',r.code,r.players.length)
  }else return error('当前无法执行此操作')
  broadcast(r)
 }
 function close(ws){
  const s=ws.seat
  if(!s)return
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
   if(r.stage!=='fight'||!r.players.some(p=>p.online))continue
   const frame=new Map(r.inputs)
   for(const s of r.seats.values())if(s.taps.size){
    frame.set(s.p.id,[...frame.get(s.p.id),...s.taps]);s.taps.clear()
   }
   r.game.step(frame)
   if(r.game.result){r.stage=r.game.result;log('finish',r.code,r.stage)}
   if(r.game.tick%2===0||r.game.result)broadcast(r)
  }
 }
 return {message,close,step}
}
