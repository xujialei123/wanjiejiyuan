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
  for(const path of ['client/main.js','client/ui/forge.css','client/ui/roster.css','client/media/profiles.webp','client/media/observatory.webp',
   'client/ui/post.css','client/ui/sets.css','client/media/brocade.webp','client/media/inlay.webp','client/media/locks.webp','client/media/pelts.webp','client/media/hunters.webp','client/media/aether.webp','client/media/spirits.webp',
   'client/media/atelier.webp','client/media/citizens.webp','client/media/stations.webp','client/media/heraldry.webp','client/media/post0.mp3','client/media/post15.mp3',
   'client/media/reply0.mp3','client/media/reply15.mp3']){
   const response=await p.request.get(publicGame+path)
   assert.equal(response.status(),200)
   const digest=hash(await response.body())
   assert.equal(digest,hash(readFileSync('dist/'+path)))
   console.log('Authenticated browser received verified',path,digest)
  }
 }
}
