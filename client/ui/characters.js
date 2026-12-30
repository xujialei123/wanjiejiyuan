import {jobs,routes} from '/config/game.js'
import {order,safeLook,nickname,maxRoles} from '/config/identity.js'
import {echoNumber} from '/config/reprise.js'
import {trial} from '/config/realms.js'

// Cloud characters are rebuilt from the authenticated list. Only drafts,
// selection and the one-use creation request ID survive in a tab.
const selection='wj.character.form'
const localList='wj.local.roles.v2'
const valid=k=>typeof k==='string'&&Object.hasOwn(jobs,k)
const read=s=>{try{return JSON.parse(s)||{}}catch{return {}}}
const uuid=s=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s)
const request=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('')
const slot=h=>h?.role||h?.save
const localKey=job=>'wj.local.name.'+job
let scope,heroes=[],legacy,form={},guest
function remember(){
 sessionStorage.setItem(selection,JSON.stringify(form))
}
function summary(h){
 return {job:h.job,name:nickname(h.name),route:routes[h.route]?.job===h.job?h.route:null,look:safeLook(h.look),
  signet:Number.isInteger(h.signet)?h.signet:0,power:Math.max(0,Number(h.power)||0),
  progress:Math.max(0,Math.min(trial,Math.floor(h.progress)||0)),echoes:echoNumber(h),
  ...(guest?{save:h.save}:{role:h.role})}
}
function localHeroes(){
 const stored=read(localStorage.getItem(localList))
 const list=Array.isArray(stored)?stored.filter(h=>valid(h?.job)&&uuid(h.save)).map(summary):[]
 for(const job of order){
  const save=localStorage['save_'+job],item=read(localStorage.getItem(localKey(job)))
  if(!uuid(save)||list.some(q=>q.save===save))continue
  list.push(summary({job,save,name:save===item.save?item.name:''}))
 }
 return list.slice(0,maxRoles)
}
function keepLocal(){
 localStorage.setItem(localList,JSON.stringify(heroes))
 const h=chosenHero()
 if(!h)return
 localStorage.setItem('save_'+h.job,h.save)
 localStorage.setItem(localKey(h.job),JSON.stringify({save:h.save,name:h.name}))
 localStorage.job=h.job
}
export function clearSelection(){
 sessionStorage.removeItem(selection)
 scope=legacy=null;heroes=[];form={}
}
export function loadHeroes(msg){
 guest=msg.type==='local'
 scope=guest?'local':'account.'+msg.name
 heroes=guest?localHeroes():(msg.heroes||[]).filter(h=>valid(h?.job)&&uuid(h.role)).map(summary)
 const old=localStorage.job,value=nickname(localStorage.explorer)
 const matches=heroes.filter(h=>h.job===old)
 legacy=null
 if(value&&matches.length===1&&!matches[0].name){
  const history=Object.keys(localStorage).filter(k=>k.startsWith('intro1.'))
  if(guest)matches[0].name=value
  else if(history.length&&history.every(k=>k.startsWith('intro1.'+msg.name+'.')))legacy=matches[0].role
 }
 const prior=read(sessionStorage.getItem(selection))
 form={scope,job:'blade',drafts:{}}
 if(prior.scope===scope){
  if(valid(prior.job))form.job=prior.job
  if(heroes.some(h=>slot(h)===prior.key))form.key=prior.key
  for(const job of order){
   const d=prior.drafts?.[job]
   if(typeof d?.value==='string'&&typeof d?.request==='string'&&/^[a-f0-9]{32}$/.test(d.request))
    form.drafts[job]={value:d.value.slice(0,20),look:safeLook(d.look),request:d.request}
  }
 }
 if(!guest)for(const h of msg.heroes||[]){
  if(h.receipt&&form.drafts[h.job]?.request===h.receipt){
   delete form.drafts[h.job]
   form.key=h.role
  }
 }
 if(!form.key)form.key=slot(heroes[0])
 remember()
}
export const listHeroes=()=>heroes
export const chosenHero=()=>heroes.find(h=>slot(h)===form.key)||heroes[0]
export const isGuest=()=>guest
export const legacyName=h=>legacy&&legacy===slot(h)?nickname(localStorage.explorer):''
export function chooseHero(i){
 if(!heroes[i])return
 form.key=slot(heroes[i]);remember()
}
export function draft(job=form.job){
 const d=form.drafts[job]??={value:'',look:0,request:request()}
 form.job=job;remember()
 return {job,look:d.look,name:d.value,request:d.request}
}
export function writeDraft(h){
 if(!h.request||h.request!==form.drafts[h.job]?.request)return
 form.drafts[h.job]={value:h.name,look:h.look,request:h.request};remember()
}
export function updateList(msg){
 if(!guest&&Array.isArray(msg.heroes)){
  heroes=msg.heroes.filter(h=>valid(h?.job)&&uuid(h.role)).map(summary)
  if(!heroes.some(h=>slot(h)===form.key))form.key=slot(heroes[0])
 }else if(guest&&msg.hero&&chosenHero()){
  updateHero({...msg.hero,save:chosenHero().save},false)
 }
 remember()
}
function updateHero(h,latest){
 if(!valid(h?.job)||!uuid(slot(h)))return
 const item=summary(h)
 const i=heroes.findIndex(a=>slot(a)===slot(item))
 if(latest||i<0){
  if(i>=0)heroes.splice(i,1)
  heroes.unshift(item)
 }else heroes[i]=item
 form.key=slot(item)
 if(guest)keepLocal()
 if(item.name&&(legacy===form.key||guest&&localStorage.job===item.job)){
  localStorage.removeItem('explorer');legacy=null
 }
 remember()
}
export function acceptOutfit(msg){
 updateHero({...msg.hero,...(guest?{save:chosenHero()?.save}:{})},false)
}
export function acceptHero(msg,fresh=false){
 if(!valid(msg.job)||msg.training)return
 if(fresh)delete form.drafts[msg.job]
 updateHero({...msg.hero,save:msg.save},true)
}
