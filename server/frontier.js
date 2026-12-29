import {waypoint} from '../config/errands.js'
import {advanceSide} from './post.js'
import {intercept} from '../core/guard.js'
import {canFight} from '../config/wild.js'
import {atlas,terrain,cell,safe,distance,same,clearRay,slide,eventTime,interact} from '../config/atlas.js'
import {breeds} from '../config/expedition.js'
import {capacity,fieldChance} from '../config/armory.js'
import {monsterInfo} from '../config/expedition.js'
import {monsters} from '../config/game.js'
import {spawn,control,limit} from '../core/character.js'
import {think,enemy} from '../core/monster.js'
import {follow} from '../core/companions.js'
import {playSkill,strike,fly,inBox} from '../core/skill.js'
import {wildDrop,drop,syncGear,denPrize} from './armory.js'
import {hunts} from '../config/hunt.js'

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
  this.width=cell*13;this.wild=true;this.map=area*2
  this.chests=new Map();this.seals=new Map()
  this.seats=new Map();this.players=[];this.units=[];this.bolts=[];this.events=[];this.piles=[]
  this.tick=0;this.serial=0;this.mobs=[];this.spawns=[]
  for(const zone of [this.map,this.map+1])for(const pocket of [0,1,2]){
   for(const site of terrain({zone,pocket}).sites){
    if(!'mERB'.includes(site.key))continue
    for(const offset of site.key==='m'?[-93,93]:[0]){
     this.spawns.push({zone,pocket,x:site.x+offset,z:site.z+offset*.48,key:site.key})
     this.populate(this.spawns.length-1)
    }
   }
  }
 }
 populate(i){
  const {zone,pocket,x,z,key}=this.spawns[i],a=atlas[zone]
  const boss=key==='B',elite=key==='E'||key==='R',rare=key==='R'
  const m=enemy([boss?'gate':'shell',x,z],i,1)
  Object.assign(m,{zone,pocket,home:x,homeZ:z,elite,rare,credits:new Map()})
  if(boss){
   m.world=[0,4,1,5,2,6,7,3][zone];m.skin=[6,0,1,7,2,3,4,5][zone]
   m.crown=a.crown;m.max=3400+zone*700;m.poise=345
  }else{
   if(rare)m.warden=zone
   m.breed=rare?hunts[zone].breed:a.pool[i%a.pool.length];m.skin=Math.floor(m.breed/3)
   const d=breeds[m.breed]
   m.max=Math.round(d.hp*(1.15+zone*.115)*(rare?3.5:elite?2.45:1))
   m.poise=d.poise+(elite?38:0)
   if(d.ai==='healer')m.mend=120
  }
  m.deep=!pocket&&distance(m,a.point('S'))>2100
  if(m.deep&&!boss)m.max=Math.ceil(m.max*1.17)
  m.hp=m.max;this.mobs[i]=m
 }
 emit(type,m,value,by,extra){
  this.events.push({n:++this.serial,type,zone:m.zone,pocket:m.pocket,ax:m.ax,az:m.az,x:m.x,z:m.z,h:m.h||0,face:m.face||1,value,by,...extra})
 }
 enter(s){
  const {p,bag:b}=s
  this.seats.set(p.id,s);this.players.push(p)
  spawn(p,0)
  Object.assign(p,{band:s.r.band,zone:this.map,pocket:0,extent:this.width,ax:1,az:0,transit:0,x:atlas[this.map].point('S').x,z:atlas[this.map].point('S').z,rank:Math.min(30,Math.floor((b.fieldXP||0)/100)),red:Math.max(0,Math.ceil(((b.redUntil||0)-Date.now())*.06)),pk:false,grace:0,kills:0})
  s.field=this;s.taps.clear()
  this.send(s.ws,{type:'bag',bag:b})
 }
 remove(s){
  const {p}=s
  for(const m of this.mobs)m.credits.delete(p.id)
  this.seats.delete(p.id);this.players=this.players.filter(q=>q!==p)
  for(const key of ['zone','pocket','ax','az','kx','kz','rank','band','extent','pk','red','grace','kills','edge','transit'])delete p[key]
  this.units=this.units.filter(u=>u.owner!==p.id);this.bolts=this.bolts.filter(u=>u.owner!==p.id)
  s.field=null;s.lastFoe=null
 }
 notice(s,text){this.send(s.ws,{type:'fieldNotice',text})}
 sync(s){this.save(s);this.send(s.ws,{type:'bag',bag:s.bag})}
 attackable(p,m){return p.online&&p.hp>0&&same(p,m)&&!safe(p)&&!safe(m)&&!p.grace&&distance(p,m)<950&&clearRay(p,m)}
 aim(p,s){
  if(safe(p)||!s.power)return
  let d=Math.min(620,s.reach+(s.advance||0)+24),target
  const seal=atlas[p.zone].point('H')
  if(!p.pocket&&distance(p,seal)<Math.min(155,d)&&!(this.seals.get(p.zone)?.until>this.tick))return seal
  for(const q of [...this.players,...this.mobs]){
   if(!q.hp||!same(p,q))continue
   const n=distance(p,q)
   if(n<d&&n>0&&(q.job?canFight(p,q):this.attackable(p,q))){d=n;target=q}
  }
  return target
 }
 breakSeal(p,s){
  if(!s.power||p.pocket||distance(p,atlas[p.zone].point('H'))>70&&!inBox(p,{...atlas[p.zone].point('H'),zone:p.zone,pocket:0,h:0},s))return
  const seal=this.seals.get(p.zone)||{}
  if(seal.until>this.tick||seal.next>this.tick)return
  this.seals.set(p.zone,seal.hp===1?{until:this.tick+3600}:{hp:1,next:this.tick+9})
  this.notice(this.seats.get(p.id),seal.hp===1?'封印出现裂痕 · 再攻击一次':'暗门开启 · 60 秒内可进入')
 }
 travel(p,zone,pocket,key){
  const q=terrain({zone,pocket}).sites.find(v=>v.key===key)
  Object.assign(p,{zone,pocket,x:q.x,z:q.z,cast:null,buffer:null,dash:0,knock:0,h:0,vy:0,transit:48,grace:45})
  this.units=this.units.filter(u=>u.owner!==p.id);this.bolts=this.bolts.filter(u=>u.owner!==p.id)
 }
 chestId(p,q){return [p.zone,p.pocket,q.x,q.z].join('/')}
 opened(p,q){return (this.chests.get(this.chestId(p,q))||0)>this.tick}
 chest(s,q){
  const {p,bag:b}=s
  if(this.opened(p,q))return
  this.chests.set(this.chestId(p,q),this.tick+5400)
  const item=wildDrop(b,p.job,this.area,p.pocket?'elite':'mob',this.random,atlas[p.zone].slots)
  this.reward(s,item,q,true)
  this.notice(s,item?'开启宝箱 · '+item.name:'包裹已满 · 已折为星砂')
  this.sync(s)
 }
 reward(s,x,m,unique){
  if(x)this.send(s.ws,{type:'drop',x:m.x,z:m.z,slot:x.slot,job:s.p.job,name:x.name,tier:x.tier,unique,origin:x.origin,artifact:x.artifact})
 }
 record(p,m,n){m.credits.set(p.id,(m.credits.get(p.id)||0)+n)}
 duel(p,skill,factor,source=p){
  let hit=false
  if(!skill.power||safe(p)||p.grace)return
  for(const q of this.players){
   if(!canFight(p,q)||q.safe||!inBox(source,q,skill))continue
   hit=true
   const s=this.seats.get(p.id)
   if(!q.red){
    if(!p.red||p.red<10500){p.red=10800;s.bag.redUntil=Date.now()+180000;this.save(s)}
   }
   if(q.block){this.emit('格挡',q,0,q.id);continue}
   const damage=intercept(this,q,p,Math.min(Math.ceil(q.max*.19),Math.ceil(skill.power*p.atk*factor*.35)))
   if(!damage)continue
   const hp=Math.max(0,damage-q.ward)
   q.ward=Math.max(0,q.ward-damage)
   if(!hp)continue
   q.hp=Math.max(0,q.hp-hp);q.safe=14;q.flash=7
   if(!q.hp)this.seats.get(q.id).lastFoe=p.id
   this.emit('hurt',q,hp,q.id);this.emit('hit',q,hp,p.id,{element:'blood',weight:2,dir:p.face})
   if(!skill.cost&&!skill.ultimate)p.mp=Math.min(100,p.mp+11)
   if(!skill.ultimate)p.star=Math.min(100,p.star+7)
  }
  return hit
 }
 action(s,op){
  const p=s.p
  if(op==='investigate'&&p.hp>0&&!p.stun&&!p.transit){
   const q=waypoint(s.bag.journal,p)
   if(!q||q.hidden||distance(p,q)>120||!clearRay(p,q))return this.notice(s,'请靠近地图上的金色信标')
   const text=advanceSide(s.bag,'find',p.zone)
   if(text){this.sync(s);this.notice(s,text)}
   return
  }
  if(op==='cross'&&p.hp&&!p.transit){
   const q=interact(p)
   if(!q||p.stun)return
   if(q.key==='C')return this.chest(s,q)
   if(q.key==='G')return this.travel(p,p.zone^1,0,'G')
   if(q.key==='X')return this.travel(p,p.zone,0,p.pocket===1?'H':'T')
   if(q.key==='H'&&this.seals.get(p.zone)?.until>this.tick)return this.travel(p,p.zone,1,'X')
   if(q.key==='T'&&eventTime(this.tick).open)return this.travel(p,p.zone,2,'X')
   return
  }
  if(op==='mode'&&p.hp){
   p.pk=!p.pk
   this.notice(s,p.pk?'自由攻击已开 · 攻击白名会红名 180 秒':'和平模式 · 仍可反击红名')
  }
  if(op==='pickup'&&p.hp&&!safe(p)){
   const b=s.bag,i=this.piles.findIndex(v=>distance(p,v)<=115&&clearRay(p,v))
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
  const item=safe(p)?null:forfeit(bag,p.red,this.random)
  p.down=1;p.cast=null;p.pk=false
  if(item){
   this.piles.push({zone:p.zone,pocket:p.pocket,x:p.x,z:p.z,item,until:this.tick+2700})
   syncGear(p,bag);this.sync(s)
  }
  const who=this.seats.get(s.lastFoe)?.p.name||'野兽'
  s.lastFoe=null
  this.notice(s,'被'+who+'击败 · '+(item?'掉落 '+item.name+'，45 秒内可拾取':'没有掉落装备'))
 }
 award(m){
  const boss=m.world!=null,total=m.max
  const credits=[...m.credits].filter(([id])=>{const p=this.seats.get(id)?.p;return p?.online&&same(p,m)&&distance(p,m)<1050&&!safe(p)}).sort((a,b)=>b[1]-a[1])
  const winner=this.seats.get(credits[0]?.[0])?.p
  if(!winner)return
  for(const s of this.seats.values()){
   const {p,bag:b}=s
   if(!p.online||!same(p,m)||distance(p,m)>1050||safe(p))continue
   if(boss?(m.credits.get(p.id)||0)<Math.ceil(total*.02):p.band!==winner.band)continue
   p.kills++
   const side=advanceSide(b,m.warden===p.zone?'den':'wild',p.zone)
   if(side)this.notice(s,side)
   const deep=m.zone%2+Number(m.deep),bonus=m.pocket===2?2:1
   b.fieldXP=Math.min(3000,(b.fieldXP||0)+bonus*(boss?65:m.rare?40:m.elite?18:5+deep*2))
   p.rank=Math.floor(b.fieldXP/100)
   const dust=bonus*(boss?42:m.rare?18:m.elite?6:1+deep)
   b.dust+=dust;b.last.dust+=dust
   let x
   if(boss||m.elite||this.random()<fieldChance(deep))x=wildDrop(b,p.job,this.area,boss?'world':m.elite?'elite':'mob',this.random,atlas[m.zone].slots)
   else if(this.random()<.2)x=drop(p,b,'wing',this.map,this.random)
   if(m.elite||boss){
    b.ore??=[0,0,0,0];b.ore[this.area]+=boss?3:1
    this.send(s.ws,{type:'ore',index:this.area,n:boss?3:1,x:m.x,z:m.z})
   }
   this.reward(s,x,m,boss||m.elite)
   if(m.warden!=null){
    const prize=denPrize(b,p.job,m.warden,this.random)
    if(prize){
     this.reward(s,prize,{x:m.x+42,z:m.z-23},true)
     this.notice(s,'巢穴秘藏 · '+prize.name+'　'+hunts[m.warden].bonus+' · 已收藏')
    }else if(prize===null)this.notice(s,'背包已满 · 秘藏保底已保留，清出空间再来挑战')
    else this.notice(s,hunts[m.warden].name+' 已讨伐 · 秘藏进度 '+b.huntPity[m.warden]+' / 6')
   }
   if(boss)this.notice(s,atlas[m.zone].boss+' 已讨伐 · '+(x?x.name:'背包已满，转为星砂'))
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
     spawn(p,0);this.travel(p,p.zone,0,'S');p.ax=1;p.az=0;p.transit=0;p.grace=90;s.taps.clear()
    }
    continue
   }
   if(p.pocket===2&&!eventTime(this.tick).open){this.travel(p,p.zone,0,'T');this.notice(s,'星潮消退 · 返回原野')}
   if(p.grace>0)p.grace--
   if(p.transit>0)p.transit--
   const keys=s.r.inputs.get(p.id)||[]
   const pressed=s.taps.size?[...new Set([...keys,...s.taps])]:keys
   s.taps.clear();if(p.ack!==s.seq){p.ack=s.seq;p.ackTick=this.tick}
   if(control(p,pressed))playSkill(this,p,pressed)
   if(!p.pocket&&[3,5,7].includes(p.zone)&&this.tick%240===239&&!p.h&&!p.safe&&!p.grace&&distance(p,atlas[p.zone].point('T'))<158){
    p.hp=Math.max(0,p.hp-36);this.emit('hurt',p,36,p.id)
   }
   if(safe(p)){
    if(this.tick%30===0){p.hp=Math.min(p.max,p.hp+Math.ceil(p.max*.12));p.mp=Math.min(100,p.mp+15)}
   }else if(this.tick%60===0)p.mp=Math.min(100,p.mp+2)
  }
  fly(this);follow(this,strike)
  const living=this.players.filter(p=>p.online&&p.hp&&!safe(p)&&!p.grace)
  for(const [i,m] of this.mobs.entries()){
   if(!m.hp&&m.until){if(this.tick>=m.until)this.populate(i);continue}
   if(m.hp&&m.ember&&!--m.ember){
    const p=this.seats.get(m.igniter)?.p
    if(p)strike(this,p,m,{assist:true,power:21,poise:6,burst:true})
   }
   if(!m.hp){m.until=this.tick+(m.world!=null?9000:m.rare?7200:m.elite?2700:1080);this.award(m);continue}
   const boss=m.world!=null
   if(m.pocket===2&&!eventTime(this.tick).open)continue
   const targets=living.filter(p=>same(p,m)&&Math.hypot(p.x-m.home,p.z-m.homeZ)<(boss?920:595)&&distance(p,m)<(boss?1020:740)&&clearRay(m,p))
   const ox=m.x,oz=m.z
   if(!targets.length){
    const dx=m.home+(boss?66:m.elite?138:95)*Math.sin(this.tick*.013+i*3)-m.x,dz=m.homeZ+Math.sin(this.tick*.012+i)*55-m.z
    m.warn=null;m.recoil=0;m.flash=0;m.jog=Math.hypot(dx,dz)>3
    if(m.jog){if(Math.abs(dx)>2)m.face=Math.sign(dx);slide(m,limit(dx,-3,3),limit(dz,-3,3))}
    if(m.hp<m.max&&this.tick%60===0){
     m.hp=Math.min(m.max,m.hp+Math.ceil(m.max*.035))
     if(m.hp===m.max){m.credits.clear();m.phase=1;if(m.warden!=null)m.turn=0;m.poise=monsterInfo(m,monsters).poise}
    }
    m.h=m.vy=m.break=m.stun=m.ice=0
   }else think(this,m,targets)
   if(safe(m)||Math.hypot(m.x-m.home,m.z-m.homeZ)>(boss?810:555)){m.x=ox;m.z=oz}
  }
  for(const s of this.seats.values())if(!s.p.hp&&!s.p.down)this.defeat(s)
  if(this.tick%3===0){
   for(const s of this.seats.values())this.broadcast(s)
   this.events=[]
  }
 }
 broadcast(s){
  if(!s.p.online||s.ws.bufferedAmount>=24000)return
  const {r,p}=s,near=e=>same(p,e)&&Math.abs(e.x-p.x)<1460&&Math.abs(e.z-p.z)<980
  const king=this.mobs.find(m=>m.zone===p.zone&&m.world!=null)
  const others=this.players.filter(q=>q!==p&&near(q)&&q.online).sort((a,b)=>distance(a,p)-distance(b,p)).slice(0,11)
  const game={wild:true,area:this.area,zone:p.zone,pocket:p.pocket,map:this.map,wave:0,room:0,tick:this.tick,width:this.width,
   opened:terrain(p).sites.filter(q=>q.key==='C'&&this.opened(p,q)).map(q=>q.x+q.z*10000),
   seal:this.seals.get(p.zone)?.until>this.tick,elites:this.mobs.filter(m=>same(p,m)&&m.elite&&m.hp).map(m=>[Math.round(m.x),Math.round(m.z)]),
   online:this.players.filter(q=>q.online&&same(p,q)).length,
   bossHp:Math.ceil(king.hp*100/king.max),respawn:king.hp?0:Math.ceil((king.until-this.tick)/60),
   events:this.events.filter(near),units:this.units.filter(near),bolts:this.bolts.filter(near),hazards:[],
   piles:this.piles.filter(near).map(v=>({x:v.x,z:v.z,name:v.item.name,tier:v.item.tier,ttl:Math.ceil((v.until-this.tick)/60)})),
   mobs:this.mobs.filter(m=>m.hp&&near(m)).map(({credits,...m})=>m)}
  this.send(s.ws,{type:'state',area:r.area,map:this.map,stage:'fight',code:r.code,host:r.host,players:[p,...others],game})
 }
}
