import {recordSets} from './collections.js'
import {slots,sets,weapons} from './armory.js'
import {regalia,gearNames} from './wild.js'
import {branches,routes,stages} from './game.js'
import {relics,heirlooms,towns} from './realms.js'
import {atlas} from './atlas.js'
import {hunts,denLimit,denChance} from './hunt.js'
import {breeds} from './expedition.js'
// Identity follows the named equipment, not its mutable affixes or its current owner.
export function imprint(x){
 if(!x)return
 if(x.relic)return 'r'+x.relic
 if(x.lineage)return 'h'+x.slot
 if(x.hunt!=null)return 'd'+x.hunt
 if(x.artifact!=null)return 'a'+x.artifact
 if(x.origin!=null)return 'w'+x.origin+'-'+x.slot
 if(x.name?.startsWith('星藏'))return 'c'+sets.findIndex(q=>x.name==='星藏·'+q.name+'印')
 if(x.set>=0)return 's'+x.set+'-'+x.slot
}
export function archive(b){
 const seen=b.codex??={}
 for(const x of b.items){
  const k=imprint(x)
  if(k&&(seen[k]??-1)<x.tier)seen[k]=x.tier
 }
 // A trophy is issued only after a successful deposit. Its quality was not saved.
 for(const a of b.trophies||[])seen['a'+a]??=-1
 // Clearing a trial alone does not award a weapon. A consumed claim does.
 if(Array.isArray(b.journal?.claims))for(const id of b.journal.proof||[]){
  if(!b.journal.claims.includes(id)&&Object.hasOwn(relics,id))seen['r'+id]=Math.max(5,seen['r'+id]??0)
 }
 recordSets(b)
}
export function catalog(job){
 const rows=[]
 function put(id,name,slot,group,family,source,detail,area,target,tier=4){
  rows.push({id,name,slot,group,family,source,detail,area,target,tier})
 }
 const bonus=s=>'两件　'+s.two+'　 /　四件　'+s.four+'　 /　六件　'+s.six
 for(const k of branches(job)){
  const [name,effect,goal]=relics[k]
  put('r'+k,name,0,'专属',routes[k].name,'星港 · 朔白　/　转职试炼',goal+'，通关后找导师领取。'+effect,0,'npc2',5)
 }
 for(const i of [0,1]){
  const [s,e]=heirlooms[job],maps=[2+i,4+i,6+i]
  put('h'+(7+i),s+(i?'·戒指':'·项链'),7+i,'专属',s,maps.map(n=>stages[n].name+' · '+stages[n].boss).join(' / '),'首领掉落，凑齐两件后'+e,1,'gate'+maps[0])
 }
 regalia.forEach((s,i)=>{
  const pair=atlas.slice(i*2,i*2+2)
  put('a'+i,s.artifact,10+i%2,'圣物',s.name,pair.map(p=>p.name+' · '+p.boss).join(' / '),'参与世界首领战并达到奖励条件。'+s.power,i,'wild',5)
  for(let n=0;n<10;n++){
   const p=pair.find(x=>x.slots.includes(n))
   put('w'+i+'-'+n,s.brand+'·'+(n?gearNames[n]:weapons[job]),n,'界域',s.name,p.name+' · '+p.pool.map(k=>breeds[k].name).join('、')+' 及精英、首领',bonus(s),i,'wild')
  }
 })
 sets.forEach((s,i)=>{
  slots.forEach((name,n)=>put('s'+i+'-'+n,s.name+'·'+(n?name:weapons[job]),n,'通用',s.name,'普通副本 · 小怪、精英、首领，亦可在工坊重铸',bonus(s),0,'gate0',2))
  put('c'+i,'星藏·'+s.name+'印',11,'秘藏',s.name,'副本隐藏房间 · 星藏','寻找紫色封印，开启支路。'+bonus(s),0,'gate0')
 })
 for(const h of hunts){
  const a=atlas[h.zone]
  put('d'+h.zone,h.prize,h.slot,'秘藏',a.hidden,a.name+' · '+a.hidden+' · '+h.name,
   '固有 '+h.bonus+'，属于'+regalia[h.zone>>1].name+'。击破裂纹晶石，进入隐藏巢穴。留意「'+h.attack[0]+'」后的追击。额外掉率 '+denChance*100+'%，第 '+denLimit+' 次必得。',h.zone>>1,'wild',5)
  rows.at(-1).hunt=h.zone
 }
 return rows
}
export function sourceLabel(row){
 return towns[row.area].name+' · '+(row.target==='wild'?'野外哨站':row.target==='npc2'?'转职导师':stages[+row.target.slice(4)].name)
}
