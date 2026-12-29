// Run only on the server, using the service's environment. No credentials logged.
import {WebSocket} from 'ws'
import https from 'node:https'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const origin=process.env.EPOCH_ORIGIN
const url=new URL(origin)
assert.equal(origin,'https://124.70.65.237:8443')
const api=(path,body,cookie)=>new Promise((resolve,reject)=>{
 const req=https.request({hostname:'127.0.0.1',port:url.port,servername:url.hostname,checkServerIdentity:(_,cert)=>require('node:tls').checkServerIdentity(url.hostname,cert),path:'/epoch/'+path,
  method:body?'POST':'GET',headers:{Host:url.host,Origin:origin,Cookie:cookie||'','Content-Type':'text/plain'}},r=>{
   r.resume();resolve({status:r.statusCode,cookie:r.headers['set-cookie']?.[0]?.split(';')[0]})
  })
 req.on('error',reject);req.end(body)
})
async function run(){
 assert.equal((await api('session')).status,401)
 assert.equal((await api('admit','not-valid')).status,403)
 const {cookie,status}=await api('admit',process.env.EPOCH_INVITE)
 assert.equal(status,204)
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
 act(b,'ready');await wait(()=>a.state.players[1].ready)
 act(a,'start');await wait(()=>b.state.stage==='fight')
 act(a,'keys',{keys:['j']});await wait(()=>b.state.players[0].damage>0)
 for(const ws of list){act(ws,'leave');ws.close()}
 console.log('Private login, static bundle, WSS, party and replicated damage OK')
}
run().catch(e=>{console.error(e.message);process.exit(1)})
