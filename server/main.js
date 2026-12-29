import {origin,permitted,login,admit} from './access.js'
import {WebSocketServer} from 'ws'
import {createServer} from 'node:http'
import {createReadStream,appendFileSync,mkdirSync,statSync} from 'node:fs'
import {extname} from 'node:path'
import {networkInterfaces} from 'node:os'
import {partyService} from './party.js'
import {rules} from '../config/game.js'
const host=!origin&&process.argv.includes('--lan')?'0.0.0.0':'127.0.0.1'
const port=Number(process.env.PORT||18627)
mkdirSync('logs',{recursive:true})
function log(...args){
 const line=new Date().toISOString()+' '+args.join(' ')
 console.log(line);appendFileSync('logs/game.log',line+'\n')
}
process.on('uncaughtExceptionMonitor',e=>appendFileSync('logs/error.log',String(e.stack)+'\n'))
const types={'.webmanifest':'application/manifest+json','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'}
const http=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/health')return res.end('wanjie-0.5.0')
 if(origin&&path==='/admit')return admit(req,res)
 if(!['/client/game.webmanifest','/client/media/app192.png','/client/media/app512.png'].includes(path)&&!permitted(req)){
  if(path==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(login)}
  res.writeHead(401);return res.end()
 }
 if(path==='/session'){res.writeHead(204);return res.end()}
 const file=path==='/'?'client/index.html':path.slice(1)
 const mime=types[extname(file)]
 if(!mime||! /^(client|config|core)\/[a-zA-Z0-9_/-]+\.[a-z]+$/.test(file)||!statSync(file,{throwIfNoEntry:false})?.isFile()){
  res.writeHead(404);res.end();return
 }
 res.writeHead(200,{'Content-Type':mime,'Cache-Control':file.endsWith('.webp')?'private, max-age=2592000, immutable':'no-cache','X-Content-Type-Options':'nosniff'})
 createReadStream(file).on('error',()=>res.destroy()).pipe(res)
})
const party=partyService(log,process.env.WANJIE_SAVES||'saves')
const net=new WebSocketServer({server:http,perMessageDeflate:{threshold:512,clientNoContextTakeover:true,zlibDeflateOptions:{level:2}},maxPayload:2048,path:'/room',verifyClient:info=>permitted(info.req)&&(origin?info.origin===origin:!info.origin||info.origin==='http://'+info.req.headers.host)&&net.clients.size<64})
setInterval(()=>{
 for(const ws of net.clients){
  if(!ws.alive){ws.terminate();continue}
  ws.alive=false;ws.ping()
 }
},15000).unref()
net.on('connection',ws=>{
 ws.alive=true;ws.on('pong',()=>{ws.alive=true})
 let count=0,start=Date.now()
 ws.on('error',e=>log('socket',e.message))
 ws.on('close',()=>party.close(ws))
 ws.on('message',raw=>{
  if(Date.now()-start>1000){count=0;start=Date.now()}
  if(++count>120)return ws.close()
  let msg
  try{msg=JSON.parse(raw.toString())}catch{return ws.close()}
  party.message(ws,msg)
 })
})
let last=performance.now(),acc=0
setInterval(()=>{
 const now=performance.now()
 acc+=Math.min(200,now-last);last=now
 while(acc>=1000/rules.hz){party.step();acc-=1000/rules.hz}
},8)
http.listen(port,host,()=>{
 log('Ready','http://127.0.0.1:'+http.address().port)
 if(host==='0.0.0.0')for(const nic of Object.values(networkInterfaces()).flat())
  if(nic.family==='IPv4'&&!nic.internal)console.log('LAN  http://'+nic.address+':'+port)
})
