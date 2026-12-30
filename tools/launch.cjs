const {spawn}=require('node:child_process')
const fs=require('node:fs')
const port=process.env.PORT||18627
const url='http://127.0.0.1:'+port
const lan=process.argv.includes('--lan')
async function ready(){
 try{return await (await fetch(url+'/health',{signal:AbortSignal.timeout(600)})).text()==='wanjie-0.15.0'}catch{return false}
}
async function run(){
 if(!await ready()){
  const entry=fs.existsSync('server.cjs')?'server.cjs':'server/main.js'
  const child=spawn(process.execPath,[entry,...(lan?['--lan']:[])],{stdio:'inherit'})
  child.on('exit',code=>process.exit(code??0))
  for(let n=0;n<60&&!await ready();n++)await new Promise(r=>setTimeout(r,150))
  if(!await ready()){console.error('无法启动，请检查端口 '+port);child.kill();return}
  console.log('关闭此窗口会停止服务器。')
 }else console.log('沿用已运行的服务器。切换局域网模式需先关闭原服务。')
 console.log(url)
 spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'}).unref()
}
run()
