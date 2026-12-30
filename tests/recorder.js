import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Hook before navigation. CDP frames and the game's own audio graph are
// synchronized against the browser's wall clock, no device capture needed.
export async function recorder(page,dir,name){
 const frames=[]
 let offset=0,localAudio
 // Record the local game's original cues and spoken lines through a
 // parallel sound output. No camera, microphone or system capture.
 await page.addInitScript(()=>{
  const native=AudioNode.prototype.connect
  let audio,tape,recorder
  const clips=[],spoken=[]
  AudioNode.prototype.connect=function(node,...args){
   if(node===this.context.destination){
    if(!audio){audio=this.context;tape=audio.createMediaStreamDestination()}
    if(this.context===audio)native.call(this,tape)
   }
   return native.call(this,node,...args)
  }
  window.Audio=class extends window.Audio {
   constructor(...a){
    super(...a)
    spoken.push(this)
    if(audio)audio.createMediaElementSource(this).connect(audio.destination)
   }
  }
  window.spoken=spoken
  window.rolling=async()=>{
   await audio.resume()
   recorder=new MediaRecorder(tape.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000})
   recorder.ondataavailable=e=>clips.push(e.data)
   recorder.start()
   return Date.now()*.001
  }
  window.wrap=async()=>{
   const p=new Promise(y=>recorder.onstop=y)
   recorder.stop()
   await p
   const bytes=new Uint8Array(await new Blob(clips).arrayBuffer())
   let text=''
   for(let i=0;i<bytes.length;i+=16000)text+=String.fromCharCode(...bytes.slice(i,i+16000))
   return btoa(text)
  }
 })
 return async function start(){
 const cdp=await page.context().newCDPSession(page)
 const record=!!process.env.FFMPEG
 if(record){
  cdp.on('Page.screencastFrame',f=>{
   cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})
   const t=f.metadata.timestamp
   if(frames.length&&t-frames.at(-1).time<.015)return
   frames.push({time:t,raw:Buffer.from(f.data,'base64')})
  })
  offset=await page.evaluate(()=>rolling())
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:96,maxWidth:1280,maxHeight:720,everyNthFrame:1})
 }
  return {
   time:()=>frames.length?(frames.at(-1).time-frames[0].time):0,
   async stop(){
 if(record){
  await cdp.send('Page.stopScreencast')
  const track=await page.evaluate(()=>wrap())
  localAudio=dir+'/local.webm'
  writeFileSync(localAudio,Buffer.from(track,'base64'))
  console.log('audio bytes',track.length*.75)
 }
   },
   async encode(){
    if(frames.length){
     const end=frames.at(-1).time-frames[0].time,fps=Number(process.env.REEL_FPS||30)
     console.log(frames.length,'frames',end.toFixed(2),'seconds')
     assert.ok(end>=3&&end<165)
     const skip=frames[0].time-offset
     assert.ok(skip>-.4&&skip<1.6,'audio clock '+skip)
     const enc=spawn(process.env.FFMPEG,['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0',
      '-ss',String(Math.max(0,skip)),'-i',localAudio,'-af','apad','-shortest','-c:a','aac','-b:a','160k','-vf','scale=1280:720:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-threads','4','-crf','17','-movflags','+faststart',dir+'/'+name+'.mp4'],
      {windowsHide:true,stdio:['pipe','ignore','inherit']})
     const done=once(enc,'exit')
     let j=0
     for(let i=0;i/fps<end;i++){
      const t=frames[0].time+i/fps
      while(j+1<frames.length&&frames[j+1].time<=t)j++
      if(!enc.stdin.write(frames[j].raw))await once(enc.stdin,'drain')
     }
     enc.stdin.end();assert.equal((await done)[0],0)
     console.log('PASS encoded')
    }
   }
  }
 }
}
