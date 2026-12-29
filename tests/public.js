import {randomBytes,createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export const publicGame='https://124.70.65.237:8443/epoch/'
export async function registerQA(p){
 await p.click('#register')
 await p.fill('#name','qa'+randomBytes(8).toString('hex'))
 await p.fill('#password',randomBytes(24).toString('hex'))
 await p.click('#submit')
 if(process.env.CHECK_CLIENT==='1'){
  await p.waitForSelector('#net.online')
  const bundle=await p.request.get(publicGame+'client/main.js')
  assert.equal(bundle.status(),200)
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
  const digest=hash(await bundle.body())
  assert.equal(digest,hash(readFileSync('dist/client/main.js')))
  console.log('Authenticated browser received verified client',digest)
 }
}
