import {randomBytes,timingSafeEqual} from 'node:crypto'
const invitation=process.env.EPOCH_INVITE
export const origin=process.env.EPOCH_ORIGIN
if(origin&&(!origin.startsWith('https://')||!invitation||invitation.length<24))throw Error('Missing private HTTPS configuration')
const sessions=new Map()
export function permitted(req){
 if(!origin)return true
 const token=req.headers.cookie?.match(/(?:^|; *)wj_epoch_session=([a-f0-9]{48})(?:;|$)/)?.[1]
 return !!token&&sessions.get(token)>Date.now()
}
export function admit(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method!=='POST'||req.headers.origin!==origin||!req.headers['content-type']?.startsWith('text/plain')){
  res.writeHead(403);res.end();return
 }
 let body=''
 req.setEncoding('utf8')
 req.on('data',s=>{if(body.length<128)body+=s})
 req.on('end',()=>{
  const a=Buffer.from(body),b=Buffer.from(invitation)
  if(a.length!==b.length||!timingSafeEqual(a,b)){res.writeHead(403);res.end();return}
  const key=randomBytes(24).toString('hex')
  for(const [k,v] of sessions)if(v<Date.now())sessions.delete(k)
  if(sessions.size>=500)sessions.delete(sessions.keys().next().value)
  sessions.set(key,Date.now()+7*86400000)
  res.setHeader('Set-Cookie','wj_epoch_session='+key+'; Path=/epoch/; Secure; HttpOnly; SameSite=Strict; Max-Age=604800')
  res.writeHead(204);res.end()
 })
}
export const login=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="manifest" href="client/game.webmanifest" crossorigin="use-credentials">
<meta name="theme-color" content="#07152b"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="apple-touch-icon" href="client/media/app192.png"><title>万界纪元 · 私测</title>
<style>html,body,button,input{touch-action:manipulation}body{margin:0;display:grid;place-items:center;min-height:100dvh;background:radial-gradient(ellipse at top,#193f60,#050e20);color:#fff3dc;font:16px sans-serif}form{width:min(82vw,370px);text-align:center}h1{font:700 56px KaiTi,serif;color:#ffdf9c;margin:18px 0}small{color:#ffda8b;letter-spacing:5px}input,button{box-sizing:border-box;width:100%;padding:14px;font:inherit;border:1px solid #d6bc8b;margin-top:16px;background:#091831;color:white}button{background:#ffdf9c;color:#152642;cursor:pointer}p{color:#ceddf7}</style>
<form><small>✦　星河边境　✦</small><h1>万界纪元</h1><p>请输入私测邀请码</p><input type="password" aria-label="邀请码" placeholder="邀请码" autocomplete="off" required><button>进入星港</button></form>
<script>
const input=document.querySelector('input'),p=document.querySelector('p')
async function enter(){
 try{
  const res=await fetch('admit',{method:'POST',headers:{'Content-Type':'text/plain'},body:input.value.trim()})
  if(res.ok)location.replace('./')
  else p.textContent='邀请码不正确或尝试过于频繁'
 }catch{p.textContent='连接失败，请稍后重试'}
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();enter()}
if(location.hash.length>1){input.value=location.hash.slice(1);history.replaceState(null,'','./');enter()}
</script></html>`
