import {skills} from '/config/game.js'
export const art={}
for(const id of ['vista','blade','mage','enemies','bridge']){
 const img=new Image()
 img.src='/client/art/'+id+'.png'
 art[id]=img
}
// Source rect, pivot x from sheet origin, foot baseline.
const playerFrames={
 blade:[[10,0,470,490,262,459],[515,0,470,490,780,446],[1040,0,480,455,1280,405],
 [8,512,465,510,260,996],[485,520,538,502,732,965],[1030,510,490,514,1260,991]],
 mage:[[10,0,470,490,248,450],[525,0,462,475,782,421],[1032,0,490,408,1285,365],
 [5,520,468,500,240,987],[485,515,539,507,731,982],[1030,440,488,584,1292,986]]
}
const creatures={
 wing:[0,0,596,578,255,484,.226],shell:[623,0,620,560,920,525,.297],
 prism:[0,600,470,640,272,1190,.222],gate:[471,590,783,664,963,1204,.415]
}
function sprite(c,img,[x,y,w,h,px,py],s){
 if(img.naturalWidth)c.drawImage(img,x,y,w,h,(x-px)*s,(y-py)*s,w*s,h*s)
}
export function actor(c,p,time){
 const wave=Math.sin(time*.005+p.x*.03)
 c.save()
 if(p.job){
  c.scale(p.face,1)
  let frame=0
  if(p.dash||p.walk)frame=1
  if(p.h)frame=2
  if(p.cast){
   const {id,t}=p.cast
   frame=t<skills[id].frames[0]?3:id==='rise'||id==='flare'||(id==='slash'&&p.combo===1)?5:4
  }
  if(p.stun)c.rotate(-.25)
  if(frame===1&&!p.dash){c.translate(0,-Math.abs(Math.sin(time*.015))*7);c.rotate(Math.sin(time*.015)*.04)}
  if(p.dash)c.globalAlpha=.6
  if(!p.hp){c.rotate(-1.3);c.globalAlpha=.48}
  sprite(c,art[p.job],playerFrames[p.job][frame],.355+(frame===0?wave*.004:0))
 }else{
  c.scale(-p.face,1)
  const rect=creatures[p.kind]
  if(p.kind!=='shell')c.translate(0,-18+wave*7)
  if(p.break)c.rotate(-.25)
  if(p.warn)c.rotate(.13*(1-p.warn.t/p.warn.total))
  if(p.ice)c.filter='brightness(1.35) hue-rotate(155deg)'
  sprite(c,art.enemies,rect,rect[6])
 }
 c.restore()
}
export async function preview(id){
 await art[id].decode()
 const c=document.querySelector('#portrait')?.getContext('2d')
 if(c){c.clearRect(0,0,580,600);c.save();c.translate(290,520);sprite(c,art[id],playerFrames[id][0],1.13);c.restore()}
}
