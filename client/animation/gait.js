import {curves} from './curves.js'
// Time comes from distance for steps and the visual clock for breathing.
// Source coordinates are centimetres and degrees, converted in tools/retarget.py.
const {min,max,sin,PI}=Math
function read(track,f){
 const t=(f-Math.floor(f))*track.length,i=Math.floor(t),u=t-i
 const a=track[i],b=track[(i+1)%track.length]
 return a.map((v,k)=>v+u*(b[k]-v))
}
const mix=(a,b,f)=>a+(b-a)*f
export function gait(p,clip,phase,clock,v,feet){
 if(p.citizen||p.block||p.h||p.dash||p.stun||!p.hp)return
 const magic=p.job==='mage'||p.job==='soul',gun=p.job==='tech',rogue=p.job==='shade'
 if(clip==='idle'){
  const track=p.inTown?curves.relax:magic?curves.magic:curves.guarded
  const f=clock/(p.inTown?213:144)
  const q=read(track,f),base=track[0]
  const move=i=>q[i]-base[i],shift=sin(f*PI*1.04)
  v[0]+=shift*1.5+move(0)*.46
  v[1]-=move(1)*.86
  v[2]+=move(2)*.79-shift*1.5
  v[3]+=move(3)*.84;v[4]+=move(4)
  v[6]+=move(5);v[7]+=move(6)
  v[9]+=shift*3+move(7)
  return [move(8)+shift*.8,move(9)*.01,-shift*1.8]
 }
 if(clip!=='run')return
 const walk=p.stroll,track=walk?curves.walk:p.inTown||magic?curves.jog:curves.run
 const jog=track===curves.jog
 // R foot contact begins at the front of the stride. Preserve planted
 // horizontal displacement; ease into imported ankle lift during swing.
 const contact=walk?.56:.38
 function time(f){
  const u=f-Math.floor(f),start=walk?.5:jog?.54:.58,end=walk?1:jog?.725:.77
  return u<contact?mix(start,end,u/contact):mix(end,start+1,(u-contact)/(1-contact))
 }
 const q=read(track,time(phase))
 for(const [i,foot] of feet.entries()){
  const f=(phase+i*.5)%1
  if(f<=contact)continue
  const h=i?read(track,time(phase+.5)):q
  const weight=sin(PI*(f-contact)/(1-contact))
  foot[0]=mix(foot[0],h[11]*(walk?.84:.68),.58*weight)
  foot[1]=mix(foot[1],-max(10,h[10]),weight*.75)
  foot[2]=mix(foot[2],min(100,h[12])*.75,weight*.81)
 }
 v[1]=mix(v[1],(walk?93:94)-q[1],jog?.39:.64)
 v[2]=mix(v[2],q[2]-(walk?4:magic?7:gun?12:rogue?-5:5),.64)
 const weapon=gun?.085:rogue?.28:magic?.33:walk?.87:.65
 v[3]=mix(v[3],q[3]+(walk?0:-15),weapon)
 v[4]=mix(v[4],q[4]+(walk?0:8),weapon)
 if(!gun){
  v[6]=mix(v[6],q[5]+(walk?1:17),.79)
  v[7]=mix(v[7],q[6]-(walk?0:10),.74)
  v[5]+=q[3]*(magic?.19:.4)
 }
 v[9]=mix(v[9],q[7],.89)
 return [q[8]*.46,(q[9]-track[0][9])*.012,q[0]*.85]
}
