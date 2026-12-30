// Shared headless-browser helpers for the sample previews. CHROME overrides the browser path.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process')
function chrome(){
 if(process.env.CHROME){if(!fs.existsSync(process.env.CHROME))throw Error('CHROME not found: '+process.env.CHROME);return process.env.CHROME}
 return ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/local/bin/google-chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync)
}
async function open(){
 const b=await chromium.launch({executablePath:chrome(),headless:true,args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1250,height:900}}),errors=[]
 p.on('pageerror',e=>{errors.push(String(e));console.log(e)});p.on('console',s=>{if(s.type()==='error')console.log(s.text().slice(-700))})
 await p.goto(require('url').pathToFileURL(path.resolve('Preview.html')).href)
 await p.waitForFunction(()=>window.report,null,{timeout:60000})
 const grab=async args=>Buffer.from((await p.evaluate(a=>window.capture(...a),args)).split(',')[1],'base64')
 const snap=async(f,...args)=>fs.writeFileSync('review/'+f+'.png',await grab(args))
 // frames: array of capture() argument lists. Frames go to a temp dir and are composited on a dark backdrop.
 async function movie(file,frames,w=720,h=540){
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'movie-'))
  try{
   for(let i=0;i<frames.length;i++)fs.writeFileSync(path.join(d,String(i).padStart(4,'0')+'.png'),await grab(frames[i]))
   cp.execFileSync('ffmpeg',['-loglevel','error','-y','-f','lavfi','-i',`color=c=0x1c2a44:s=${w}x${h}:r=30`,'-framerate','30','-i',path.join(d,'%04d.png'),
    '-filter_complex','[0][1]overlay=shortest=1,format=yuv420p','-c:v','libx264','-crf','24','-preset','slow','-threads','2','-movflags','+faststart',file])
  }finally{fs.rmSync(d,{recursive:true,force:true})}
 }
 return {b,p,errors,snap,movie}
}
module.exports={open}
