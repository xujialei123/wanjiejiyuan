const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
let b=await chromium.launch({executablePath:['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync),headless:true,args:['--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1250,height:900}});p.on('pageerror',e=>console.log(e));p.on('console',s=>{if(s.type()==='error')console.log(s.text().slice(-700))})
await p.goto(require('url').pathToFileURL(require('path').resolve('Preview.html')).href)
await p.waitForFunction(()=>window.report);console.log(await p.evaluate(()=>report()))
await p.screenshot({path:'review/ui.png'})
let snap=async(f,...args)=>fs.writeFileSync('review/'+f+'.png',Buffer.from((await p.evaluate(a=>window.capture(...a),args)).split(',')[1],'base64'))
if(process.argv[2]==='movie'){
 for(let i=0;i<120;i++){
  let run=i<48
  await snap('m'+String(i).padStart(3,'0'),run?'Run':'Slash',run?(i%16)/30:((i-48)%36)*1.2/30,run?1.31-.4*i/48:1.12-.53*(i-48)/72,run?.89:.73,1.06,960,640,.06)
 }
}else{
 await snap('face','Bind',0,.22,5,1.695,720,720)
 for(let i=0;i<8;i++)await snap('v'+i,'Bind',0,i*Math.PI/4,1.13,.93,650,1140,0)
 for(let n of ['Run','Slash'])for(let i of (n==='Run'?[0,3,6,9,12,15]:[0,10,14,17,20,23,28,36]))await snap(n+i,n,i/30,n==='Run'?1.25:.72,.73,1.06,600,540)
}
}finally{await b.close()}
})()
