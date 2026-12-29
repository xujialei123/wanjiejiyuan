import {randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {jobs} from '../config/game.js'
import {maxRoles} from '../config/identity.js'
export const origin=process.env.EPOCH_ORIGIN
if(origin&&new URL(origin).protocol!=='https:')throw Error('HTTPS required')
const derive=promisify(scrypt),lifetime=7*86400
const passwordKey=(password,salt)=>derive(password,salt,32,{N:32768,r:8,p:3,maxmem:48*1024*1024})
export function accounts(folder,displace=()=>{}){
 const enabled=!!origin||process.env.EPOCH_ACCOUNTS==='1'
 if(!enabled)return {enabled,permitted:()=>true,user:()=>null,handle:()=>false,active:()=>true}
 const {DatabaseSync}=process.getBuiltinModule('node:sqlite')
 mkdirSync(folder,{recursive:true})
 const db=new DatabaseSync(join(folder,'accounts.sqlite3'))
 db.exec(`CREATE TABLE IF NOT EXISTS accounts (id INTEGER PRIMARY KEY, name TEXT UNIQUE, salt TEXT, verifier TEXT);
 CREATE TABLE IF NOT EXISTS heroes (account INTEGER, job TEXT, file TEXT UNIQUE, PRIMARY KEY(account,job));`)
 const get=db.prepare('SELECT * FROM accounts WHERE name=?')
 // Keep the 0.11 table readable for rollbacks. Each original file is
 // indexed exactly once, with a different public ID scoped to its owner.
 db.exec(`CREATE TABLE IF NOT EXISTS role_slots (
  role TEXT PRIMARY KEY NOT NULL, account INTEGER NOT NULL, job TEXT NOT NULL,
  file TEXT UNIQUE NOT NULL, request TEXT, UNIQUE(account,request));
  CREATE INDEX IF NOT EXISTS role_owner ON role_slots(account,job);`)
 const own=db.prepare('INSERT INTO role_slots(role,account,job,file,request) VALUES(?,?,?,?,?)')
 const primary=db.prepare('INSERT OR IGNORE INTO heroes(account,job,file) VALUES(?,?,?)')
 const unlisted=db.prepare('SELECT h.account,h.job,h.file FROM heroes h LEFT JOIN role_slots s ON h.file=s.file WHERE s.file IS NULL ORDER BY h.rowid')
 db.exec('BEGIN IMMEDIATE')
 try{
  for(const h of unlisted.all())own.run(randomUUID(),h.account,h.job,h.file,null)
  db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
 const files=db.prepare('SELECT role,job,file,request FROM role_slots WHERE account=? ORDER BY rowid DESC')
 const byRole=db.prepare('SELECT role,job,file FROM role_slots WHERE account=? AND role=?')
 const byRequest=db.prepare('SELECT role,job,file FROM role_slots WHERE account=? AND request=?')
 const lookup=db.prepare('SELECT role,job,file FROM role_slots WHERE account=? AND job=? ORDER BY rowid LIMIT 2')
 const count=db.prepare('SELECT count(*) AS n FROM role_slots WHERE account=?')
 const heroFiles=id=>files.all(id)
 const roleFor=(id,role)=>typeof role==='string'&&role.length===36?byRole.get(id,role):undefined
 const requested=(id,key)=>typeof key==='string'&&key.length<=48?byRequest.get(id,key):undefined
 const matching=(id,job)=>lookup.all(id,job)
 function add(id,job,file,request=null){
  const role=randomUUID()
  own.run(role,id,job,file,request)
  primary.run(id,job,file)
  return {role,file,job}
 }
 // No await inside this transaction. A refused room or failed file write
 // must not consume a slot. Only acknowledge after the commit.
 function createRole(id,job,request,write){
  db.exec('BEGIN IMMEDIATE')
  try{
   if(count.get(id).n>=maxRoles){db.exec('ROLLBACK');return 'full'}
   const result=add(id,job,randomUUID(),request)
   if(!write(result)){db.exec('ROLLBACK');return 'failed'}
   db.exec('COMMIT')
   return result
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const sessions=new Map(),rates=new Map()
 const bearer=req=>req.headers.cookie?.match(/(?:^|; *)wj_account=([a-f0-9]{64})(?:;|$)/)?.[1]
 const active=s=>!!s&&s.expires>Date.now()&&sessions.get(s.token)===s
 function user(req){const s=sessions.get(bearer(req));return active(s)?s:null}
 const permitted=req=>!!user(req)
 let working=0
 function prune(){
  const now=Date.now()
  for(const [k,v] of rates)if(v.until<=now)rates.delete(k)
  for(const [k,v] of sessions)if(v.expires<=now)sessions.delete(k)
 }
 setInterval(prune,60000).unref()
 function oldKeys(legacy){
  const result=[],keys=Array.isArray(legacy)?legacy.slice(0,maxRoles):Object.keys(jobs).map(job=>[job,legacy?.[job]])
  for(let i=0;i<keys.length;i++){
   const pair=keys[i]
   if(!Array.isArray(pair))continue
   const [job,key]=pair
   if(typeof job!=='string'||!Object.hasOwn(jobs,job)||typeof key!=='string'||!/^[a-f0-9-]{36}$/.test(key))continue
   try{
    if(JSON.parse(readFileSync(join(folder,key+'.json'),'utf8')).job===job)result.push([job,key,i])
   }catch{}
  }
  return result
 }
 async function processForm(req,res,path){
  const reply=(status,message,extra={})=>{
   if(res.writableEnded||res.destroyed)return
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
   res.end(JSON.stringify({message,...extra}))
  }
  const cookie=(token,ttl)=>res.setHeader('Set-Cookie','wj_account='+token+'; Path='+(origin?'/epoch/':'/')+'; HttpOnly; SameSite=Strict; Max-Age='+ttl+(origin?'; Secure':''))
  if(path==='/account'){
   const s=user(req)
   return s?reply(200,'',{name:s.name}):reply(401,'请先登录')
  }
  if(req.method!=='POST'||req.headers.origin!==(origin||'http://'+req.headers.host)||req.headers['content-type']?.split(';')[0]!=='application/json')return reply(403,'请从游戏页面操作')
  if(path==='/logout'){
   sessions.delete(bearer(req));cookie('',0);return reply(200,'已退出')
  }
  const ip=origin?req.headers['x-real-ip']||req.socket.remoteAddress:req.socket.remoteAddress
  const now=Date.now(),rate=rates.get(ip)
  const bucket=rate?.until>now?rate:{until:now+60000,tries:0,signups:0}
  rates.set(ip,bucket)
  if(++bucket.tries>20||path==='/register'&&++bucket.signups>5)return reply(429,'尝试过于频繁，请稍后再试')
  let body='',form
  req.setEncoding('utf8')
  for await(const part of req){body+=part;if(body.length>2048)return reply(413,'内容过长')}
  try{form=JSON.parse(body)}catch{return reply(400,'表单无效')}
  const name=typeof form?.name==='string'?form.name.trim().normalize('NFKC').toLowerCase():''
  const password=form?.password
  if(!/^[\p{L}\p{N}_-]{3,24}$/u.test(name)||typeof password!=='string'||[...password].length<10||password.length>128)
   return reply(400,'账号 3–24 位，限文字、数字、下划线或短横线。密码 10–128 位。')
  if(working>=2||sessions.size>=2000)return reply(503,'服务器繁忙，请稍后再试')
  const create=path==='/register'
  let account=get.get(name)
  const salt=!create&&account?account.salt:randomBytes(16).toString('hex')
  working++
  let key
  try{key=await passwordKey(password,salt)}finally{working--}
  if(res.destroyed)return
  const claimed=[],bound=[]
  if(create){
   if(get.get(name))return reply(409,'这个账号已被使用，请登录或更换账号')
   db.exec('BEGIN IMMEDIATE')
   try{
    const id=db.prepare('INSERT INTO accounts(name,salt,verifier) VALUES(?,?,?)').run(name,salt,key.toString('hex')).lastInsertRowid
    for(const [job,file,i] of oldKeys(form.legacy)){
     if(db.prepare('SELECT 1 FROM role_slots WHERE file=?').get(file))continue
     add(id,job,file);claimed.push(job);bound.push(i)
    }
    db.exec('COMMIT');account={name,id}
   }catch(e){db.exec('ROLLBACK');throw e}
  }else if(!account||!timingSafeEqual(key,Buffer.from(account.verifier,'hex')))return reply(401,'账号或密码不正确')
  const token=randomBytes(32).toString('hex')
  // Only a verified login can invalidate an existing device. This section
  // is synchronous so two concurrent logins cannot both keep a live session.
  let replaced=false
  for(const [k,s] of sessions)if(s.id===account.id){
   replaced||=active(s)
   sessions.delete(k)
   displace(s)
  }
  sessions.delete(bearer(req))
  sessions.set(token,{id:account.id,name,token,transfer:!create,replaced,expires:Date.now()+lifetime*1000})
  cookie(token,lifetime)
  reply(200,'登录成功',{claimed,bound,replaced})
 }
 function handle(req,res,path){
  if(!['/account','/register','/login','/logout'].includes(path))return false
  processForm(req,res,path).catch(()=>{if(!res.headersSent&&!res.destroyed){res.writeHead(500);res.end()}})
  return true
 }
 return {enabled,active,user,permitted,handle,heroFiles,roleFor,matching,requested,createRole,close:()=>db.close()}
}
