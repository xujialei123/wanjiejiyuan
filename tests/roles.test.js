import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {accounts} from '../server/access.js'
import {profiles} from '../server/progress.js'
import {partyService} from '../server/party.js'
import {createBag} from '../server/armory.js'
import {choices,order,design,pack,safeLook,maxRoles,signet} from '../config/identity.js'
process.env.EPOCH_ACCOUNTS='1'
const root=resolve(process.env.SHOTS||'logs','role-fixtures')
mkdirSync(root,{recursive:true})
const client=id=>({account:{id},readyState:1,bufferedAmount:0,close(){this.readyState=3},send(s){const m=JSON.parse(s);this[m.type]=m}})
function fixture(t,old=false){
 const dir=mkdtempSync(join(root,'auth-')),key=randomUUID()
 if(old){
  const db=new DatabaseSync(join(dir,'accounts.sqlite3'))
  db.exec('CREATE TABLE heroes (account INTEGER, job TEXT, file TEXT UNIQUE, PRIMARY KEY(account,job))')
  db.prepare('INSERT INTO heroes(account,job,file) VALUES(?,?,?)').run(1,'blade',key)
  db.close()
  const bag=createBag('blade')
  bag.dust=982
  profiles(dir).save(key,{job:'blade',name:'星渡',route:'heavy',cleared:true},bag)
 }
 const app={dir,key}
 function restart(){
  app.auth?.close()
  app.auth=accounts(dir)
  app.game=partyService(()=>{},dir,app.auth)
 }
 t.after(()=>app.auth.close())
 restart()
 return Object.assign(app,{restart})
}
const start=(name,look=0)=>({type:'create',fresh:true,job:'blade',request:randomUUID(),name,look})
const leave={type:'leave'}
test('the 0.11 schema is indexed once, preserves the original save and never sends its key',t=>{
 const app=fixture(t,true),file=join(app.dir,app.key+'.json'),before=readFileSync(file,'utf8')
 const [a]=app.game.roster(1)
 assert.equal(a.name,'星渡');assert.equal(a.progress,1)
 assert.equal(a.route,'heavy');assert.ok(a.role&&a.role!==app.key)
 assert.equal(a.look,0)
 app.restart()
 assert.deepEqual(app.game.roster(1),[a])
 assert.equal(readFileSync(file,'utf8'),before)
 const ws=client(1)
 app.game.message(ws,{type:'create',role:a.role,job:'blade'})
 assert.equal(ws.bag.bag.dust,982)
 assert.equal(ws.identity.save,null)
 for(const m of [ws.state,ws.identity,app.game.roster(1)])assert.ok(!JSON.stringify(m).includes(app.key))
 assert.ok(!JSON.stringify(ws.state).includes(a.role))
})
test('same class has distinct names, appearances, progress, equipment and tracked target across restarts',t=>{
 const app=fixture(t,true),[old]=app.game.roster(1),a=client(1)
 app.game.message(a,start('第二人',37))
 assert.equal(a.bag.bag.dust,24)
 const newer=a.identity.hero.role
 assert.notEqual(newer,old.role)
 app.game.message(a,{type:'armory',op:'pin',key:'rheavy'})
 app.game.message(a,{type:'armory',op:'wear',uid:1})
 app.game.message(a,leave)
 assert.equal(a.reset.heroes.length,2)
 assert.equal(a.reset.heroes[0].look,37)
 assert.equal(a.reset.heroes[0].progress,0)
 assert.ok(a.reset.heroes[0].signet&1)
 app.restart()
 app.game.message(a,{type:'create',job:'blade',role:old.role})
 assert.equal(a.bag.bag.dust,982)
 assert.ok(!a.bag.bag.target)
 assert.equal(a.state.players[0].name,'星渡')
 app.game.message(a,leave)
 app.game.message(a,{type:'create',job:'blade'})
 assert.match(a.error.text,/多个角色/)
 app.game.message(a,{type:'create',job:'blade',role:newer})
 assert.equal(a.bag.bag.target,'rheavy')
 assert.equal(a.state.players[0].look,37)
 assert.equal(a.bag.bag.worn[0],1)
})
test('a different account, incorrect class or forged handle cannot enter or edit an existing role',t=>{
 const app=fixture(t,true),other=client(2),[old]=app.game.roster(1)
 for(const type of ['create','dress']){
  for(const role of [old.role,app.key,'unknown']){
   app.game.message(other,{type,job:'blade',role,name:'夺取',look:92})
   assert.ok(other.error);assert.ok(!other.identity&&!other.outfit)
  }
  app.game.message(client(1),{type,job:'mage',role:old.role,name:'修改'})
 }
 assert.deepEqual(app.game.roster(1),[old]);assert.deepEqual(app.game.roster(2),[])
})
test('retries, practice and refused rooms never allocate an extra role',t=>{
 const app=fixture(t),a=client(1),msg=start('启程')
 app.game.message(a,{...msg,training:true});app.game.message(a,leave)
 assert.deepEqual(app.game.roster(1),[])
 app.game.message(a,{...msg,type:'join',code:'000000'})
 assert.deepEqual(app.auth.heroFiles(1),[])
 app.game.message(a,msg)
 const initial=a.identity.hero
 app.game.message(a,leave);app.game.message(a,{...msg,name:'重复',look:87})
 assert.deepEqual(a.identity.hero,initial)
 assert.equal(app.game.roster(1).length,1)
})
test('editing one existing appearance keeps equipment, story and name of other roles intact',t=>{
 const app=fixture(t,true),a=client(1),[old]=app.game.roster(1)
 const file=join(app.dir,app.key+'.json'),before=JSON.parse(readFileSync(file,'utf8'))
 app.game.message(a,{type:'dress',job:'blade',name:'新星渡',role:old.role,look:488})
 const after=JSON.parse(readFileSync(file,'utf8'))
 assert.deepEqual(after,{...before,name:'新星渡',look:488})
 app.game.message(a,{type:'create',role:old.role,job:'blade',look:10})
 assert.equal(a.state.players[0].look,488)
 const slot=client(1)
 app.game.message(slot,{type:'dress',role:old.role,job:'blade',look:1})
 assert.match(slot.error.text,/游戏中/)
 assert.equal(app.game.roster(1)[0].look,488)
})
test('reading a missing save with a known handle refuses to overwrite a broken file',t=>{
 const app=fixture(t,true),[old]=app.game.roster(1),a=client(1)
 const file=join(app.dir,app.key+'.json')
 writeFileSync(file,'{')
 app.game.message(a,{type:'create',role:old.role,job:'blade'})
 assert.match(a.error.text,/读取角色失败/)
 assert.equal(readFileSync(file,'utf8'),'{')
})
test('failed registrations roll back and a full account can always replay a previous character',t=>{
 const app=fixture(t),a=client(1)
 assert.equal(app.auth.createRole(1,'tech',randomUUID(),()=>false),'failed')
 assert.equal(app.auth.heroFiles(1).length,0)
 for(let i=0;i<maxRoles;i++){
  app.game.message(a,start('角色'+i));app.game.message(a,leave)
 }
 assert.equal(app.game.roster(1).length,maxRoles)
 app.game.message(a,start('额外角色'))
 assert.match(a.error.text,/已满/)
 const q=app.game.roster(1)[0]
 app.game.message(a,{type:'create',job:q.job,role:q.role})
 assert.equal(a.identity.hero.role,q.role)
})
test('style values round trip for all classes, body types and wardrobe options',()=>{
 for(const job of order){
  assert.equal(pack(job,design(job,0)),0)
  for(const [field,values] of Object.entries(choices))for(const i of values.keys()){
   const settings={...design(job,0),[field]:i}
   assert.deepEqual(design(job,pack(job,settings)),settings)
  }
 }
 for(const v of [null,-2,3.8,{},1e26,'1500'])assert.equal(safeLook(v),0)
 assert.equal(signet(null),0)
})
test('a guest remembers their old local nickname without replacing a server name or creating a blank save',()=>{
 const app=partyService(()=>{}),a=client(0)
 delete a.account
 app.message(a,{type:'create',job:'mage'})
 const save=a.identity.save
 app.message(a,leave)
 app.message(a,{type:'create',job:'mage',save,oldName:'旧星辰'})
 assert.equal(a.identity.name,'旧星辰')
 app.message(a,leave)
 app.message(a,{type:'create',job:'mage',save,oldName:'其他名'})
 assert.equal(a.identity.name,'旧星辰')
 app.message(a,leave)
 app.message(a,{type:'create',job:'mage',save:randomUUID()})
 assert.match(a.error.text,/原来的主机/)
 assert.equal(a.seat,null)
})
