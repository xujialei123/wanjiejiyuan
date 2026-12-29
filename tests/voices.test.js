import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {cast} from '../config/cast.js'
import {speech} from '../config/speech.js'
import {jobs} from '../config/game.js'
import {performancePose} from '../client/animation/balance.js'
test('the 84 voice files, production receipts and time-aligned articulation match',()=>{
 const data=JSON.parse(readFileSync(new URL('../docs/voice-manifest.json',import.meta.url)))
 assert.equal(data.length,84)
 for(let i=0;i<16;i++){
  const a=cast['post'+i],b=cast['reply'+i]
  assert.equal(a.who,b.who)
  assert.notEqual(a.words,b.words)
 }
 assert.deepEqual(data.map(x=>x.id).sort(),Object.keys(cast).sort())
 assert.deepEqual(Object.keys(speech).sort(),Object.keys(cast).sort())
 for(const {id,mp3,reference,model,seconds} of data){
  assert.match(model,/^mimo-v2\.5-tts-(voicedesign|voiceclone)$/)
  assert.ok(cast[id].words.length>2)
  if(reference)assert.equal(cast[id].who,cast[reference].who)
  const file=readFileSync(new URL('../client/media/'+id+'.mp3',import.meta.url))
  assert.equal(mp3,createHash('sha256').update(file).digest('hex'),id)
  assert.ok(Math.abs(speech[id].length-seconds*25)<1.02,id)
  assert.match(speech[id],/^[A-Za-z0-9_-]+$/)
  assert.ok(new Set(speech[id]).size>7)
 }
})
test('each spoken gesture eases from and into the job rest pose',()=>{
 for(const id of Object.keys(jobs)){
  let last=0
  for(let n=0;n<=100;n++){
   const k=performancePose(id,n/100)
   assert.ok(k>=0&&k<=1&&Math.abs(k-last)<.06)
   if(n===0||n===100)assert.equal(k,0)
   if(n===50)assert.equal(k,1)
   last=k
  }
 }
})
