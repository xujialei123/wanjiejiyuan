// Explicit staging check with a designated QA account. Does not log credentials.
import {checkServerIdentity} from 'node:tls'
import {WebSocket} from 'ws'
import https from 'node:https'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const origin=process.env.EPOCH_ORIGIN
const url=new URL(origin)
assert.equal(origin,'https://124.70.65.237:8443')
const api=(path,body,cookie)=>new Promise((resolve,reject)=>{
 const req=https.request({hostname:'127.0.0.1',port:url.port,servername:url.hostname,checkServerIdentity:(_,cert)=>checkServerIdentity(url.hostname,cert),path:'/epoch/'+path,
  method:body?'POST':'GET',headers:{Host:url.host,Origin:origin,Cookie:cookie||'','Content-Type':'application/json'}},r=>{
   r.resume();resolve({status:r.statusCode,cookie:r.headers['set-cookie']?.[0]?.split(';')[0]})
  })
 req.on('error',reject);req.end(body)
})
async function run(){
 assert.equal((await api('session')).status,401)
 const {EPOCH_QA_NAME:name,EPOCH_QA_PASSWORD:password}=process.env
 if(!name||!password)throw Error('Provide QA credentials in EPOCH_QA_NAME and EPOCH_QA_PASSWORD')
 const {cookie,status}=await api('login',JSON.stringify({name,password}))
 assert.equal(status,200)
 assert.equal((await api('client/main.js',null,cookie)).status,200)
 async function client(){
  const ws=new WebSocket('wss://127.0.0.1:'+url.port+'/epoch/room',{headers:{Host:url.host,Cookie:cookie},origin,servername:url.hostname})
  ws.on('message',raw=>{const m=JSON.parse(raw);if(m.type==='state')ws.state=m})
  await once(ws,'open')
  return ws
 }
 const list=await Promise.all([client(),client()])
 const act=(ws,type,data={})=>ws.send(JSON.stringify({type,...data}))
 async function wait(f){
  for(let n=0;n<100;n++){if(f())return;await new Promise(r=>setTimeout(r,30))}
  throw Error('Timed out waiting for game state')
 }
 const [a,b]=list
 act(a,'create',{job:'mage'});await wait(()=>a.state)
 act(b,'join',{job:'blade',code:a.state.code});await wait(()=>a.state.players.length===2)
 act(a,'walk',{x:155,y:548,face:-1,arrive:true});act(a,'gate',{map:0});await wait(()=>b.state.gate)
 act(b,'ready');await wait(()=>a.state.players[1].ready)
 act(a,'start');await wait(()=>b.state.stage==='fight')
 act(a,'keys',{keys:['j']});await wait(()=>b.state.players[0].damage>0)
 for(const ws of list){act(ws,'leave');ws.close()}
 assert.equal((await api('logout','{}',cookie)).status,200)
 console.log('Account login, static bundle, WSS, party and replicated damage OK')
}
run().catch(e=>{console.error(e.message);process.exit(1)})
