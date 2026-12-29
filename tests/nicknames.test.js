import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {partyService} from '../server/party.js'
import {nickname} from '../server/progress.js'
const client=id=>({account:id?{id}:null,readyState:1,bufferedAmount:0,close(){this.readyState=3},send(raw){const m=JSON.parse(raw);this[m.type]=m}})
function setup(){
 const files=new Map()
 const auth={enabled:true,
  fileFor(id,job,create=true){
   const key=id+':'+job
   if(!files.has(key)&&create)files.set(key,randomUUID())
   return files.get(key)
  },
  heroFiles(id){return [...files].filter(([k])=>k.startsWith(id+':')).map(([k,file])=>({job:k.split(':')[1],file}))}
 }
 return partyService(()=>{},undefined,auth)
}
test('name survives resume, leaving and reopening a household save, even with no client nickname',()=>{
 const room=partyService(()=>{}),a=client(),b=client(),c=client(),d=client()
 room.message(a,{type:'create',job:'mage',name:'星渡'})
 room.message(b,{type:'resume',token:a.identity.token})
 assert.equal(b.state.players[0].name,'星渡')
 room.message(b,{type:'leave'})
 room.message(c,{type:'create',job:'mage',save:b.identity.save})
 assert.equal(c.state.players[0].name,'星渡')
 room.message(c,{type:'leave'})
 room.message(d,{type:'create',job:'mage',save:b.identity.save,name:'新星渡'})
 assert.equal(d.state.players[0].name,'新星渡')
})
test('practice, rejected joins and incorrect owner guesses cannot rename a hero',()=>{
 const room=setup(),a=client(1),b=client(2)
 room.message(a,{type:'create',job:'blade',name:'小月'})
 room.message(a,{type:'armory',op:'pin',key:'rheavy'})
 room.message(a,{type:'leave'})
 room.message(a,{type:'create',job:'blade',training:true,name:'练习场'})
 assert.equal(a.state.players[0].name,'练习场')
 room.message(a,{type:'leave'})
 room.message(a,{type:'join',job:'blade',name:'不会改名',code:'000000'})
 assert.match(a.error.text,/房间号/)
 room.message(b,{type:'create',job:'blade',name:'新星',owner:1})
 assert.deepEqual(room.roster(1),[{job:'blade',name:'小月'}])
 room.message(a,{type:'join',job:'blade',name:'',code:b.state.code})
 assert.equal(a.bag.bag.target,'rheavy')
 assert.equal(a.state.players[1].name,'小月')
 assert.equal(a.identity.save,null)
 assert.ok(!JSON.stringify(b.state).includes('playedAt'))
 assert.ok(!JSON.stringify(a.state).includes('rheavy'))
})
test('existing characters rename immediately and never share names between jobs or accounts',()=>{
 const app=setup(),a=client(1),b=client(2)
 for(const [job,name] of [['mage','初名'],['mage','霜月'],['blade','剑影'],['blade','  '],['mage','']]){
  app.message(a,{type:'create',job,name})
  app.message(a,{type:'leave'})
 }
 assert.deepEqual(app.roster(1).sort((a,b)=>a.job.localeCompare(b.job)),[{job:'blade',name:'剑影'},{job:'mage',name:'霜月'}])
 assert.deepEqual(app.roster(2),[])
 app.message(b,{type:'create',job:'blade',name:''})
 assert.equal(b.state.players[0].name,'旅者1')
 assert.equal(b.identity.name,'')
 assert.deepEqual(app.roster(2),[{job:'blade',name:''}])
})
test('names are safe for lobby markup, preserve uncommon CJK letters and reject empty symbols',()=>{
 assert.equal(nickname(undefined),'')
 assert.equal(nickname('</strong>镜-花_9'),'strong镜-花_')
 assert.equal(nickname('𠮷'.repeat(12)),'𠮷'.repeat(10))
 const a=client(1),app=setup()
 app.message(a,{type:'create',job:'soul',name:'✨'})
 assert.ok(a.error)
 assert.deepEqual(app.roster(1),[])
})
