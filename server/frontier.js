import {span,north,end,crossing,throne,wilds,safe,camp,canFight} from '../config/wild.js'
import {breeds} from '../config/expedition.js'
import {capacity} from '../config/armory.js'
import {monsterInfo} from '../config/expedition.js'
import {monsters} from '../config/game.js'
import {spawn,control,limit} from '../core/character.js'
import {think,enemy} from '../core/monster.js'
import {follow} from '../core/companions.js'
import {playSkill,strike,fly,inBox} from '../core/skill.js'
import {wildDrop,drop,syncGear} from './armory.js'

export function forfeit(b,red,rng=Math.random){
 if(rng()>=(red?.5:.2))return
 const list=b.items.filter(x=>!x.lock&&!x.relic&&!x.lineage&&x.set>=0)
 if(!list.length)return
 const chosen=list[Math.floor(rng()*list.length)]
 b.items.splice(b.items.indexOf(chosen),1)
 for(const arr of [b.worn,...b.presets])if(arr)for(let i=0;i<arr.length;i++)if(arr[i]===chosen.uid)arr[i]=0
 b.found=b.found.filter(k=>k!==chosen.uid)
 return chosen
}
export class Frontier{
 constructor(area,send,save,rng=Math.random){
  this.area=area;this.send=send;this.save=save;this.random=rng
  this.width=end;this.wild=true;this.map=area*2;this.zone=wilds[area]
  this.seats=new Map();this.players=[];this.units=[];this.bolts=[];this.events=[];this.piles=[]
  this.tick=0;this.serial=0;this.mobs=[]
  const xs=[1120,1470,2050,2290,2930,3300,4920,5250,5740,6100,6620,6890,11520,11820,12360,12730,13260,13500,14000,14320,throne]
  xs.forEach((x,i)=>this.populate(i,x))
 }
 populate(i,x){
  const boss=x===throne,elite=i===5||i===11||i===14||i===17||i===19
  const m=enemy([boss?'gate':'shell',x,i%3*49-49],i,1)
  m.home=x;m.elite=elite;m.skin=this.zone.skin;m.credits=new Map()
  if(boss){
   m.world=this.area;m.crown=[11,3,4,7][this.area];m.max=3400+this.area*1400
   m.poise=345;m.z=0;m.blast=165
  }else{
   m.breed=this.zone.pool[(i+Math.floor(i/5))%5]
   if(x>north)m.breed=[[11,2,5,8],[3,4,0,1],[9,10,7,6],[12,14,15,17]][this.area][i%4]
   m.skin=Math.floor(m.breed/3)
   const d=breeds[m.breed]
   m.max=Math.round(d.hp*(1.15+this.area*.21)*(elite?2.45:1))
   m.poise=d.poise+(elite?38:0)
   if(d.ai==='healer')m.mend=120
  }
  m.hp=m.max;this.mobs[i]=m
 }
 emit(type,m,value,by,extra){
  this.events.push({n:++this.serial,type,x:m.x,z:m.z,h:m.h||0,face:m.face||1,value,by,...extra})
 }
 enter(s){
  const {p,bag:b}=s
  this.seats.set(p.id,s);this.players.push(p)
  spawn(p,0)
  Object.assign(p,{band:s.r.band,extent:span,x:320,red:Math.max(0,Math.ceil(((b.redUntil||0)-Date.now())*.06)),pk:false,grace:0,kills:0})
  s.field=this;s.taps.clear()
  this.send(s.ws,{type:'bag',bag:b})
 }
 remove(s){
  const {p}=s
  this.seats.delete(p.id);this.players=this.players.filter(q=>q!==p)
  for(const key of ['band','extent','pk','red','grace','kills','edge','transit'])delete p[key]
  this.units=this.units.filter(u=>u.owner!==p.id);this.bolts=this.bolts.filter(u=>u.owner!==p.id)
  s.field=null;s.lastFoe=null
 }
 notice(s,text){this.send(s.ws,{type:'fieldNotice',text})}
 sync(s){this.save(s);this.send(s.ws,{type:'bag',bag:s.bag})}
 attackable(p,m){return p.online&&p.hp>0&&!safe(p.x)&&!safe(m.x)&&!p.grace&&Math.abs(p.x-m.x)<950}
 record(p,m,n){m.credits.set(p.id,(m.credits.get(p.id)||0)+n)}
 duel(p,skill,factor){
  if(!skill.power||safe(p.x)||p.grace)return
  for(const q of this.players){
   if(!canFight(p,q)||q.safe||!inBox(p,q,skill))continue
   const s=this.seats.get(p.id)
   if(!q.red){
    if(!p.red||p.red<10500){p.red=10800;s.bag.redUntil=Date.now()+180000;this.save(s)}
   }
   if(q.block){this.emit('格挡',q,0,q.id);continue}
   const damage=Math.min(Math.ceil(q.max*.19),Math.ceil(skill.power*p.atk*factor*.35))
   const hp=Math.max(0,damage-q.ward)
   q.ward=Math.max(0,q.ward-damage)
   if(!hp)continue
   q.hp=Math.max(0,q.hp-hp);q.safe=14;q.flash=7
   if(!q.hp)this.seats.get(q.id).lastFoe=p.id
   this.emit('hurt',q,hp,q.id);this.emit('hit',q,hp,p.id,{element:'blood',weight:2,dir:p.face})
   if(!skill.cost&&!skill.ultimate)p.mp=Math.min(100,p.mp+11)
   if(!skill.ultimate)p.star=Math.min(100,p.star+7)
  }
 }
 action(s,op){
  const p=s.p
  if(op==='cross'&&p.hp&&!p.transit){
   const path=crossing(p.x)
   if(!path)return
   p.x=path[1];p.z=0;p.cast=null;p.buffer=null;p.dash=0;p.knock=0;p.transit=90
   p.edge=p.x>=north?north+45:45;p.extent=p.x>=north?end:span
   this.units=this.units.filter(u=>u.owner!==p.id);this.bolts=this.bolts.filter(u=>u.owner!==p.id)
   return
  }
  if(op==='mode'&&p.hp){
   p.pk=!p.pk
   this.notice(s,p.pk?'自由攻击已开 · 攻击白名会红名 180 秒':'和平模式 · 仍可反击红名')
  }
  if(op==='pickup'&&p.hp&&!safe(p.x)){
   const b=s.bag,i=this.piles.findIndex(v=>Math.abs(p.x-v.x)<=112&&Math.abs(p.z-v.z)<85)
   if(i<0)return this.notice(s,'请靠近掉落装备')
   if(b.items.length>=capacity)return this.notice(s,'包裹已满')
   const item=this.piles.splice(i,1)[0].item
   item.uid=++b.serial
   b.items.push(item);b.found.push(item.uid);this.sync(s)
   this.notice(s,'拾取成功 · '+item.name)
  }
 }
 defeat(s){
  const {p,bag}=s
  const item=safe(p.x)?null:forfeit(bag,p.red,this.random)
  p.down=1;p.cast=null;p.pk=false
  if(item){
   this.piles.push({x:p.x,z:p.z,item,until:this.tick+2700})
   syncGear(p,bag);this.sync(s)
  }
  const who=this.seats.get(s.lastFoe)?.p.name||'野兽'
  s.lastFoe=null
  this.notice(s,'被'+who+'击败 · '+(item?'掉落 '+item.name+'，45 秒内可拾取':'没有掉落装备'))
 }
 award(m){
  const boss=m.world!=null,total=m.max
  const credits=[...m.credits].filter(([id])=>this.seats.has(id)).sort((a,b)=>b[1]-a[1])
  const winner=this.seats.get(credits[0]?.[0])?.p
  if(!winner)return
  for(const s of this.seats.values()){
   const {p,bag:b}=s
   if(!p.online||Math.abs(p.x-m.x)>1050||safe(p.x))continue
   if(boss?(m.credits.get(p.id)||0)<Math.ceil(total*.02):p.band!==winner.band)continue
   p.kills++
   const dust=boss?42:m.elite?6:1
   b.dust+=dust;b.last.dust+=dust
   let x
   if(boss||m.elite||this.random()<.14)x=wildDrop(b,p.job,this.area,boss?'world':m.elite?'elite':'mob',this.random)
   else if(this.random()<.2)x=drop(p,b,'wing',this.map,this.random)
   if(m.elite||boss){
    b.ore??=[0,0,0,0];b.ore[this.area]+=boss?3:1
    this.send(s.ws,{type:'ore',index:this.area,n:boss?3:1,x:m.x,z:m.z})
   }
   if(x)this.send(s.ws,{type:'drop',x:m.x,z:m.z,slot:x.slot,job:p.job,name:x.name,tier:x.tier,unique:boss||m.elite,origin:x.origin})
   if(boss)this.notice(s,this.zone.boss+' 已讨伐 · '+(x?x.name:'背包已满，转为星砂'))
   this.sync(s)
  }
 }
 step(){
  this.tick++
  this.piles=this.piles.filter(v=>v.until>this.tick)
  if(!this.players.length){this.events=[];return}
  for(const s of this.seats.values()){
   const p=s.p
   if(p.red>0)p.red--
   if(!p.online)continue
   if(!p.hp){
    if(!p.down)this.defeat(s)
    else if(++p.down>=300){
     const x=camp(p.x)
     spawn(p,0);p.x=x;p.extent=span;p.edge=45;p.transit=0;p.grace=90;s.taps.clear()
    }
    continue
   }
   if(p.grace>0)p.grace--
   if(p.transit>0)p.transit--
   const keys=s.r.inputs.get(p.id)||[]
   const pressed=s.taps.size?[...new Set([...keys,...s.taps])]:keys
   s.taps.clear();if(p.ack!==s.seq){p.ack=s.seq;p.ackTick=this.tick}
   if(control(p,pressed))playSkill(this,p,pressed)
   if(safe(p.x)){
    if(this.tick%30===0){p.hp=Math.min(p.max,p.hp+Math.ceil(p.max*.12));p.mp=Math.min(100,p.mp+15)}
   }else if(this.tick%60===0)p.mp=Math.min(100,p.mp+2)
  }
  fly(this);follow(this,strike)
  const living=this.players.filter(p=>p.online&&p.hp&&!safe(p.x)&&!p.grace)
  for(const [i,m] of this.mobs.entries()){
   if(!m.hp&&m.until){if(this.tick>=m.until)this.populate(i,m.home);continue}
   if(m.hp&&m.ember&&!--m.ember){
    const p=this.seats.get(m.igniter)?.p
    if(p)strike(this,p,m,{assist:true,power:21,poise:6,burst:true})
   }
   if(!m.hp){m.until=this.tick+(m.world!=null?9000:m.elite?2700:1080);this.award(m);continue}
   const boss=m.world!=null
   const targets=living.filter(p=>Math.abs(p.x-m.home)<(boss?920:597)&&Math.abs(p.x-m.x)<(boss?1050:746))
   const left=m.home>north?north+55:m.home<3880?700:4550,right=m.home>north?end-55:m.home<3880?3850:span-55
   if(!targets.length){
    const rest=m.home+(boss?66:m.elite?138:95)*Math.sin(this.tick*.013+i*3)
    m.warn=null;m.recoil=0;m.flash=0;m.jog=Math.abs(m.x-rest)>3
    if(m.jog){m.face=Math.sign(rest-m.x);m.x+=m.face*Math.min(3,Math.abs(rest-m.x))}
    m.z+=(Math.sin(this.tick*.012+i)*55-m.z)*.04
    if(m.hp<m.max&&this.tick%60===0){
     m.hp=Math.min(m.max,m.hp+Math.ceil(m.max*.035))
     if(m.hp===m.max){m.credits.clear();m.phase=1;m.poise=monsterInfo(m,monsters).poise}
    }
    m.h=m.vy=m.break=m.stun=m.ice=0
   }else think(this,m,targets)
   m.x=limit(m.x,Math.max(left,m.home-(boss?760:510)),Math.min(right,m.home+(boss?760:510)))
  }
  for(const s of this.seats.values())if(!s.p.hp&&!s.p.down)this.defeat(s)
  if(this.tick%3===0){
   for(const s of this.seats.values())this.broadcast(s)
   this.events=[]
  }
 }
 broadcast(s){
  if(!s.p.online||s.ws.bufferedAmount>=24000)return
  const {r,p}=s,near=e=>Math.abs(e.x-p.x)<1460
  const king=this.mobs.at(-1)
  const others=this.players.filter(q=>q!==p&&near(q)&&q.online).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x)).slice(0,11)
  const game={wild:true,area:this.area,map:this.map,wave:0,room:0,tick:this.tick,width:p.extent,start:p.edge>45?north:0,elites:this.mobs.filter(m=>m.elite&&m.hp).map(m=>Math.round(m.x)),online:this.players.filter(q=>q.online).length,
   bossHp:Math.ceil(king.hp*100/king.max),respawn:king.hp?0:Math.ceil((king.until-this.tick)/60),
   events:this.events.filter(near),units:this.units.filter(near),bolts:this.bolts.filter(near),hazards:[],
   piles:this.piles.filter(near).map(v=>({x:v.x,z:v.z,name:v.item.name,tier:v.item.tier,ttl:Math.ceil((v.until-this.tick)/60)})),
   mobs:this.mobs.filter(m=>m.hp&&near(m)).map(({credits,...m})=>m)}
  this.send(s.ws,{type:'state',area:r.area,map:this.map,stage:'fight',code:r.code,host:r.host,players:[p,...others],game})
 }
}
