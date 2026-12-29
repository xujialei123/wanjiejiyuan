// Offline production only. Credentials enter via environment or masked terminal.
import {prologue} from '../config/prologue.js'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
async function secret(){
 if(process.env.MIMO_API_KEY)return process.env.MIMO_API_KEY
 if(!process.stdin.isTTY)throw Error('Missing secure terminal')
 const stdin=process.stdin
 stdin.setRawMode(true);stdin.resume()
 console.log('Ready for masked input')
 return new Promise((ok,fail)=>{
  let value=''
  function read(chunk){
   value+=chunk.toString()
   if(!/[\r\n\x03]/.test(value))return
   stdin.off('data',read);stdin.pause();stdin.setRawMode(false)
   if(value.includes('\x03'))return fail(Error('Cancelled'))
   ok(value.trim())
  }
  stdin.on('data',read)
 })
}
const out=resolve(process.argv[2]||'logs/dialogue')
mkdirSync(out,{recursive:true})
const key=await secret()
if(process.argv.includes('--dry')){console.log('read complete');process.exit(0)}
for(const [i,episode] of prologue.entries())for(const [j,[,content,voice,direction]] of episode.entries()){
 if(process.argv.length>3&&!process.argv.slice(3).includes(i+'-'+j))continue
 const file=out+'/'+i+'-'+j+'.wav'
 if(existsSync(file))continue
 const r=await fetch('https://api.xiaomimimo.com/v1/chat/completions',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(60000),
  headers:{'Content-Type':'application/json','api-key':key},
  body:JSON.stringify({model:'mimo-v2.5-tts',messages:[{role:'user',content:'中文幻想游戏原声，普通话自然表演，干声，无配乐。'+direction},{role:'assistant',content}],audio:{format:'wav',voice}})
 }).catch(e=>{throw Error('MiMo network error '+(e.cause?.code||e.name))})
 const data=await r.json().catch(()=>({}))
 if(!r.ok||!data.choices?.[0]?.message?.audio?.data){
  console.log('MiMo status',r.status,String(data.error?.code||'no audio').slice(0,40))
  process.exit(1)
 }
 const wav=Buffer.from(data.choices[0].message.audio.data,'base64')
 if(wav.toString('ascii',0,4)!=='RIFF'||wav.length<5000)throw Error('unexpected audio container')
 writeFileSync(file,wav);console.log(i,j,wav.length)
}
