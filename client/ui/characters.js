import {jobs} from '/config/game.js'

// Confirmed names come from the server. In-progress edits are tab-local and
// tied to the name they were based on, so old tabs cannot undo a later rename.
const selection='wj.character.form'
const valid=k=>typeof k==='string'&&Object.hasOwn(jobs,k)
const read=s=>{try{return JSON.parse(s)||{}}catch{return {}}}
const localKey=job=>'wj.local.name.'+job
let scope,heroes={},drafts={},legacy,chosen
function remember(){
 sessionStorage.setItem(selection,JSON.stringify({scope,job:chosen,drafts}))
}
export function clearSelection(){
 sessionStorage.removeItem(selection)
 scope=chosen=legacy=null;heroes={};drafts={}
}
export const loaded=()=>!!scope
export function loadHeroes(msg){
 const online=msg.type==='account'
 scope=online?'account.'+msg.name:'local'
 heroes={};drafts={};legacy=null
 if(online){
  for(const {job,name} of msg.heroes||[])if(valid(job))heroes[job]=name
 }else{
  for(const k of Object.keys(jobs)){
   const save=localStorage['save_'+k],item=read(localStorage.getItem(localKey(k)))
   if(save)heroes[k]=save===item.save&&typeof item.name==='string'?item.name:''
  }
 }
 // Old clients kept a single unscoped nickname. Never automatically apply
 // it to an account. Offer it only for a matching existing slot on a browser
 // with a single matching film history. A shared browser gets no suggestion.
 const old=localStorage.job,value=localStorage.explorer
 if(valid(old)&&value&&!heroes[old]&&Object.hasOwn(heroes,old)){
  const history=Object.keys(localStorage).filter(k=>k.startsWith('intro1.'))
  if(!online)heroes[old]=value
  else if(history.length&&history.every(k=>k.startsWith('intro1.'+msg.name+'.')))legacy=old
 }
 const form=read(sessionStorage.getItem(selection))
 if(form.scope===scope)for(const job of Object.keys(jobs)){
  const entry=form.drafts?.[job]
  if(typeof entry?.value==='string'&&entry.base===(heroes[job]||''))drafts[job]=entry
 }
 const latest=online?msg.heroes?.[0]?.job:old
 chosen=form.scope===scope&&valid(form.job)?form.job:valid(latest)?latest:'blade'
 remember()
 return chosen
}
export function acceptHero(msg){
 const job=msg.job
 if(!valid(job))return
 delete drafts[job]
 if(!msg.training){
  const name=msg.name||''
  heroes[job]=name
  const priorLocal=msg.save&&localStorage.job===job
  if(msg.save){
   localStorage.setItem('save_'+job,msg.save)
   localStorage.setItem(localKey(job),JSON.stringify({save:msg.save,name}))
   localStorage.job=job
  }
  if(name&&(legacy===job||priorLocal)){
   localStorage.removeItem('explorer');legacy=null
  }
 }
 chosen=job
 remember()
}
export function fillHero(job){
 chosen=job;remember()
 const input=document.querySelector('#name'),hint=document.querySelector('#nameHint')
 const useOld=document.querySelector('#useOldName')
 const saved=heroes[job]||''
 input.value=drafts[job]?.value??saved
 if(saved)input.placeholder='留空保留「'+saved+'」'
 for(const [id,name] of Object.entries(heroes)){
  const btn=document.getElementById(id)
  if(!btn)continue
  if(name){
   const sub=btn.querySelector('small')
   sub.textContent=name
   sub.classList.add('heroName')
   btn.title=jobs[id].style+' · '+name
  }
 }
 function update(){
  const changed=input.value!==saved&&input.value.trim()
  hint.textContent=changed?'进城、入队或进入工坊后保存':saved?(scope==='local'?'已存档':'已随账号保存'):Object.hasOwn(heroes,job)?'已有存档 · 待命名':'按职业保存'
  if(saved&&!input.value.trim())hint.textContent='将保留原名'
  useOld.hidden=legacy!==job||!!input.value
  if(!useOld.hidden)input.placeholder='可填写新名字'
 }
 input.oninput=()=>{
  if(input.value===saved||saved&&!input.value.trim())delete drafts[job]
  else drafts[job]={base:saved,value:input.value}
  update();remember()
 }
 useOld.onclick=()=>{
  if(legacy!==job)return
  input.value=(localStorage.explorer||'').slice(0,10)
  input.oninput();input.focus()
 }
 update()
}
// Don't resubmit a prefilled cloud name as a rename. If another device has
// changed it, an untouched name field should resolve to the server's value.
export function submittedName(job,value){
 return scope!=='local'&&value===heroes[job]?'':value
}
