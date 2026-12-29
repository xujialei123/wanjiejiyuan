import {randomBytes,createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export const publicGame='https://124.70.65.237:8443/epoch/'
export async function registerQA(p){
 await p.click('#register')
 await p.fill('#name','qa'+randomBytes(8).toString('hex'))
 await p.fill('#password',randomBytes(24).toString('hex'))
 await p.click('#submit')
 await verifyClient(p)
}
export async function verifyClient(p){
 if(process.env.CHECK_CLIENT==='1'){
  await p.waitForSelector('#net.online')
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
  for(const path of ['client/main.js','client/ui/forge.css','client/ui/roster.css','client/media/profiles.webp','client/media/observatory.webp']){
   const response=await p.request.get(publicGame+path)
   assert.equal(response.status(),200)
   const digest=hash(await response.body())
   assert.equal(digest,hash(readFileSync('dist/'+path)))
   console.log('Authenticated browser received verified',path,digest)
  }
 }
}
