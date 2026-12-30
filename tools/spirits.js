// Bake original animated meshes at build time for their small field size.
// Each frame is a full depth-tested pose with its own joints and highlights.
// Run from the project root after 'node tools/media.js pelts inlay'.
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,mkdtempSync,existsSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.SHOTS||'logs/spirits')
mkdirSync(out,{recursive:true})
const server=spawn(process.execPath,['server/main.js'],{env:{...process.env,PORT:'0',EPOCH_ORIGIN:'',WANJIE_SAVES:mkdtempSync(out+'/saves-')},windowsHide:true})
let browser
try{
 const url=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const executablePath=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
 browser=await chromium.launch({headless:true,executablePath})
 const page=await browser.newPage()
 await page.goto(url+'/client/login.html')
 const result=await page.evaluate(async()=>{
  const {canvasMesh,fabrics}=await import('/client/animation/mesh.js')
  const {spur}=await import('/client/animation/wildlife.js')
  await fabrics
  const m=canvasMesh(2)
  const {sin,cos,PI,min,max,abs}=Math,tau=2*PI
  const gold=0xf6bc56,ink=0x21162c,ice=0x2ddff2,pearl=0xfff4cf
  const orbs=[0xff7a2d,ice,0xf475ef,0x04e3b1,0xff8445,ice]
  const W=128,H=96
  const cv=document.createElement('canvas');cv.width=W*16;cv.height=H*12
  const sheet=cv.getContext('2d')
  const proof=document.createElement('canvas');proof.width=W*6;proof.height=H*6
  const review=proof.getContext('2d')
  review.fillStyle='#182c46';review.fillRect(0,0,proof.width,proof.height)
  const layer=document.createElement('canvas');layer.width=W;layer.height=H
  const c=layer.getContext('2d',{willReadFrequently:true})
  c.imageSmoothingQuality='high'
  const fur=(tile,nodes,vertical=false,N=10)=>m.cloth(nodes,tile,N,vertical,.57)
  const thread=(tone,nodes,N=9)=>m.loft(nodes,tone,N)
  function core(tile,x,y,z,rx,ry,rz,n=12){
   const nodes=[]
   for(let i=0;i<=8;i++){
    const a=i*PI/8
    nodes.push([x,y-ry*cos(a),z,max(.02,rx*sin(a)),max(.02,rz*sin(a))])
   }
   fur(tile,nodes,true,n)
  }
  const gem=(x,y,z,r,col,t)=>m.crystal(x,y,z,r,col,t*13)
  const tuft=(x,y,z,a,length,w,tile,turn=0,d=0)=>spur(m,x,y,z,a,length,w,tile,turn,d)
  function paw(x,y,z,u,buck,deer,front,hide,go){
   const t=u*tau,foot=x-11.3*sin(t)*go+(front?13:-9)*buck
   const floor=-5.7-max(0,-cos(t))*(deer?12:9)*go-(front?13:2)*buck
   const elbow=x+(front?-5:6)-6*sin(t-.48)*go+(front?4:-3)*buck
   const hinge=elbow+(front?3:-8)-5*sin(t-.65)*go
   const thick=deer?3:4.2
   const sy=y+(floor-y)*.41,hy=y+(floor-y)*.74
   fur(hide,[[x,y-5,z,.7],[x,y,z,thick*1.4],[elbow,sy,z+1,thick],
    [hinge,hy,z+.7,thick*.67],[foot,floor,z,thick*.55]])
   fur(88,[[hinge,hy-3,z,thick*.73],[hinge,hy,z,thick*.89],[foot,floor,z,thick*.57]])
   thread(gold,[[hinge,hy-3,z,thick*.95],[hinge,hy-1.9,z,thick*.96]])
   core(deer?81:83,foot+1,floor+.66,z,thick*(deer?.98:1.17),2.8,3.02)
  }
  function beast(deer,t,move,hit){
   const coat=deer?86:82,under=83,light=deer?ice:0xfc6421
   const bob=sin(t*2)*move*2.4+hit*2.9+cos(t)*1.29
   const y=(deer?-33:-29)+bob,x=(deer?1:5)+hit*4
   const tilt=hit*6-2*sin(t)
   for(const side of [-1,1])for(const f of [-1,1]){
    const phase=t/tau+(side===1?.5:0)+(f<0?.32:0)
    paw(x+f*14,y+3,side*6.44,phase,hit,deer,f===1,coat,move)
   }
   core(coat,x-2,y,0,deer?23:21,deer?9:10,9.6)
   core(under,x+3,y+4,1,16,6.82,9)
   core(coat,x-15,y-1,0,9.8,10.5,9.6)
   if(deer){
    tuft(x-19,y-2,0,3.98+.25*sin(t),18,4.61,83,-4)
   }else{
    for(let i=-1;i<=1;i++){
     const z=-12+i*9,top=y-14+i*14+6*sin(t+i)-10*hit
     fur(coat,[[x-15,y,z*.36,3],[x-23,y-1,z*.65,6.5],[x-36,y-4+i*5,z,8.45],
      [x-46,top+6,z,8.34],[x-51,top,z,6.24],[x-54,top-5,z,4.62]])
     fur(under,[[x-50,top+1,z,5.71],[x-54,top-5,z,5.36],[x-54,top-12,z,3.84],[x-60+4*i,top-20,z,.08]])
    }
   }
   const X=x+(deer?22:21)+2*hit,Y=y-(deer?18:10)+tilt
   fur(under,[[x+7,y+4,0,5],[x+10,y-1,0,11.5],[x+14,y-6,0,12.27],[X-3,Y,0,7.23]])
   for(let j=0;j<5;j++)tuft(x+12,y-4,6,1.52+j*.33,12+j%2*3,4.6,under,3,j)
   fur(88,[[X-10,Y+11,0,11.4],[X-8,Y+8,0,13.28],[X-6,Y+5,0,12.4]])
   gem(X-8,Y+8,13,3.6,light,t)
   core(coat,X,Y,0,deer?11.41:14,12.83,12.54)
   core(under,X+6,Y+4,0,10,7,10.02)
   core(under,X+12,Y+3,0,8.3,4.2,7.9)
   m.ball(X+19,Y+2,0,2.64,2.23,3.6,ink,9)
   for(const s of [-1,1]){
    const z=s*8.6
    tuft(X-3,Y-6,z,4.19+s*.21+.15*sin(t),deer?14:20,6.38,coat,1.49,s*5.91)
    tuft(X-1,Y-6,z+2,4.2+s*.21+.15*sin(t),deer?10:14,3.27,deer?89:95,1.23,s*5.5)
    for(let i=0;i<3;i++)tuft(X-5,Y-2+i*3,z,2.99-i*.22,13,3.85,i%2?coat:under,1.19,3*s)
    if(deer){
     const q=X-1-5*s,h=Y-9
     thread(gold,[[q,h,z,2.1],[q-1,h-9,z*1.1,2.27],[q-7,h-14,z*1.36,1.77],[q-11,h-24,z*1.53,.2]])
     thread(gold,[[q-4,h-12,z*1.18,1.54],[q+2,h-17,z*1.25,1.4],[q+3,h-23,z*1.36,.06]])
     thread(pearl,[[q-3,h-11,z*1.19,1.25],[q-12,h-11,z*1.46,1.2],[q-16,h-15,z*1.61,.08]])
    }
    const Z=s*10.17
    m.ball(X+6,Y-.61,Z,4,4.39,2.5,ink,11)
    gem(X+6.6,Y,Z+s*1.7,3,light,t)
    thread(ink,[[X+10,Y-2,Z,.34],[X+6,Y-4,Z+s*1.2,1.01],[X+1.3,Y-4.6,Z+s*1.9,.18]])
   }
   gem(X+8,Y-8.1,5.7,2.54,deer?0x7cfff0:gold,t)
  }
  function eagle(t,move,hit){
   const y=-42+2*sin(t-.6),x=9*hit-2
   const pitch=sin(t)*(.72+.23*move)
   for(const s of [-1,1]){
    const spread=s*31,dy=pitch*(s===1?32:25)-14-hit*3
    fur(87,[[x+11,y,0,5],[x+3,y+dy*.34,spread*.77,8],
     [x-7,y+dy*.73,spread,9],[x-17,y+dy,spread*1.18,6.31],[x-23,y+dy,spread*1.33,2.83]])
    for(let i=0;i<8;i++){
     const f=i/7,z=spread*(.47+.82*f),X=x+9-26*f,Y=y+dy*f
     const feather=Y+5-8*f+sin(t-.69)*12*f+hit*(1-f)*7
     const len=25+13*f+7*cos(i*.4)
     fur(i%3===1?83:87,[[X,Y,z,2.44],[X-6,Y+.21,z+3*s,5.67],
      [X-len*.7,(Y+feather)*.5,z+4*s,4.74],[X-len,feather,z+9*s,.06]])
     tuft(X,Y,z,-3.09-.51*f*pitch,15+5*f,3.16,i%2?86:88,-2,s*3)
    }
    for(let i=0;i<3;i++)tuft(x-9,y+6,3*s,2.84+.13*i,34-6*i,4.61,i%2?83:87,3,6*s*i)
   }
   core(87,x,y,0,22,10,12)
   core(83,x+12,y+1,0,12,11,11)
   for(let j=0;j<3;j++)tuft(x+10,y-6,7,3.2+.26*j,18,3.37,j%2?89:83,-.7)
   core(83,x+21,y-5+hit*4,0,11,10.52,10.47)
   fur(91,[[x+26,y-4,0,5.56],[x+33,y-3,0,4.64],[x+38,y-.6,0,3.55],[x+36,y+4,0,.46]])
   gem(x+26,y-5,10.11,3.59,ink,t);gem(x+26,y-5,10.74,2.69,0xec59ff,t)
   thread(gold,[[x+30,y-8,9,.4],[x+25,y-9,11.48,1.26],[x+18,y-12,8,.4]])
   for(let j=0;j<3;j++)tuft(x+4,y+6,4*j,2.11,11,2.21,91,1)
  }
  function boulder(t,move,hit){
   const y=-39+sin(t)*3-hit*4
   const poly=(x,y,z,r,tile,angle)=>{
    const steps=[[-1,.3],[-.65,.88],[.09,1],[.78,.77],[1,.27]]
    fur(tile,steps.map(([a,b])=>[x+angle*a*r,y+a*r,z,r*b,r*b]),true,6)
   }
   for(const s of [-1,1]){
    const x=s*14+sin(t+s)*6*move
    poly(x,y+23,s*7,10.93,81,-.13*s)
    poly(x+3,y+28,s*7,8.6,85,.67)
   }
   poly(0,y,0,19.18,85,.053);poly(3,y-20,0,13.73,80,.13)
   for(const s of [-1,1]){
    const x=s*21+hit*12,Y=y-8+cos(t)*4*s,Z=17*s
    poly(x,Y,Z,12.49,80,-s*.23)
    const punch=hit*(s===1?21:7)
    poly(x+punch,Y+16-punch*.79,Z,13.53,85,s*.26)
    for(let j=0;j<3;j++)poly(x+punch+5*j-3,Y+20-punch*.79,Z+10*s,4.1,81,-.2)
    for(let j=0;j<3;j++)tuft(x+j-3,Y-8,Z,4.04+.37*j,17,4.01,89,-1.7,s*3)
   }
   thread(ink,[[-2,y-21,12,3.1],[13,y-20,12,3.66]])
   thread(0x95ffec,[[-2,y-21,14,.68],[10,y-20,15,1.26],[14,y-20,13,.61]])
   gem(5,y+1,19,7.81,0x00e598,t);gem(8,y-19.8,15.93,1.84,ice,t)
  }
  function engine(drone,t,move,hit){
   const y=drone?-47+sin(t)*3:-34,step=sin(t-.5),r=drone?12:16
   const k=drone?89:88
   if(!drone){
    for(const s of [-1,1])for(const f of [-1,1]){
     const x=f*27,z=s*18
     fur(80,[[0,y+2,0,7],[x*.68,-25,z*.64,7.4],[x,-8,z,4.53]])
     fur(81,[[x,-11,z,6],[x,-5,z,8],[x+f*8,-3,z,4]])
    }
    core(88,0,y+6,0,20,8.6,18)
   }else{
    for(const s of [-1,1]){
     const z=s*14
     for(const f of [-1,1]){
      const x=-8+f*16
      fur(88,[[0,y,z*.51,7],[x,y-8,z,3.42],[x,y-14,z,4.27]])
      const a=t*2.4+s
      thread(0x8beeff,[[x+18*cos(a),y-15,z+18*sin(a),1],[x,y-15,z,3.5],
       [x-18*cos(a),y-15,z-18*sin(a),1.71]])
      gem(x,y-16,z,3,0x67eaff,t)
     }
    }
   }
   const x=1-8*hit
   const gun=(d,h,z,w)=>[x+d,y+h+step*d*.081+hit*d*.106,z,w]
   for(const s of [1,-1]){
    const z=s*6.52,d=drone?32:47
    fur(81,[gun(-13,-5,z,5.6),gun(5,-5,z,7.31),gun(d,-5,z,4.2)])
    fur(88,[gun(d-10,-5,z,6.05),gun(d-4,-5,z,7.06),gun(d,-5,z,5.7)])
    thread(gold,[gun(d-2,-5,z,6.8),gun(d,-5,z,6.84)])
    const j=gun(d+2,-5,z,0)
    gem(...j.slice(0,3),4.85,drone?ice:0xff7a14,t)
   }
   core(80,x-6,y-3,0,r+4,r,r)
   core(k,x-4,y-4,8,r,r*.9,13)
   gem(x-3,y-4,22,drone?7:8,drone?ice:0xf18425,t)
   for(let j=0;j<4;j++){
    const a=t+j*1.57
    gem(x-3+cos(a)*10,y-4+sin(a)*10,20.8,1.64,gold,t)
   }
  }
  const tracks=[]
  const sample=[0,3,9,17,24,28]
  for(let id=0;id<6;id++){
   const stamps=new Set()
   const margin=[W,H,W,H]
   for(let i=0;i<32;i++){
    const t=i<16?i/16*tau:(i%8)*tau/8
    const move=i<16?1:0,hit=i<24?0:[-.27,-.48,-.26,.73,1,.72,.35,.07][i-24]
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H)
    const scale=[.91,.9,.835,.92,1.02,1.05][id]
    c.translate(id===0?68:id===4?56:id===2?69:64,id<2?86:91)
    c.scale(scale,scale)
    m.begin(.27+(.14+.065*move)*sin(t+.5*id)+hit*.11)
    if(id<2)beast(id===1,t,move,hit)
    else if(id===2)eagle(t,move,hit)
    else if(id===3)boulder(t,move,hit)
    else engine(id===5,t,move,hit)
    m.end(c)
    const d=c.getImageData(0,0,W,H).data
    let count=0,hash=0
    for(let j=0;j<d.length;j+=4){
     if(!d[j+3])continue
     count++;hash=Math.imul(hash,33)^d[j]
     const x=j/4%W,y=Math.floor(j/4/W)
     margin[0]=min(margin[0],x);margin[1]=min(margin[1],y)
     margin[2]=min(margin[2],W-x-1);margin[3]=min(margin[3],H-y-1)
    }
    if(count<860)throw Error('Empty pose '+id+'/'+i)
    stamps.add(hash)
    sheet.drawImage(layer,i%16*W,(id*2+(i>>4))*H)
    const k=sample.indexOf(i)
    if(k>=0)review.drawImage(layer,k*W,id*H)
   }
   tracks.push({id,margin,poses:stamps.size})
  }
  return {tracks,proof:proof.toDataURL(),atlas:cv.toDataURL('image/webp',.95)}
 })
 console.log(JSON.stringify(result.tracks))
 writeFileSync(out+'/poses.png',Buffer.from(result.proof.split(',')[1],'base64'))
 if(!process.argv.includes('--review')){
  for(const row of result.tracks){
   assert.ok(Math.min(...row.margin)>=2,'pose touches the atlas gutter')
   assert.ok(row.poses>=24)
  }
  writeFileSync('client/media/spirits.webp',Buffer.from(result.atlas.split(',')[1],'base64'))
 }
}finally{await browser?.close();server.kill()}
