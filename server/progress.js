import {randomUUID} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {nickname,safeLook} from '../config/identity.js'
export {nickname}
// Private save keys never appear in party state.
export function profiles(folder){
 const memory=new Map()
 if(folder)mkdirSync(folder,{recursive:true})
 return {
  open(key,job,owned=false,requireFile=false){
   if(typeof key==='string'&&/^[a-f0-9-]{36}$/.test(key)){
    const path=folder&&join(folder,key+'.json')
    try{
     const data=folder?(existsSync(path)?JSON.parse(readFileSync(path,'utf8')):null):memory.get(key)
     if(data?.job===job)return {key,data}
     if(owned&&data)throw Error('存档职业不匹配')
    }catch(e){if(owned)throw e;console.warn('Save unavailable:',e.message)}
   }
   if(requireFile)throw Error('存档未找到')
   return {key:owned&&key?key:randomUUID(),data:{job,cleared:false,route:null,gear:null,pity:0}}
  },
  save(key,p,bag){
   const {job,cleared,route,gear,pity,playedAt}=p
   const data={job,cleared,route,gear,pity,name:nickname(p.name),look:safeLook(p.look),playedAt,...(bag?{bag}:{})}
   if(!folder){memory.set(key,data);return}
   const file=join(folder,key+'.json')
   writeFileSync(file+'.tmp',JSON.stringify(data))
   renameSync(file+'.tmp',file)
  }
 }
}
