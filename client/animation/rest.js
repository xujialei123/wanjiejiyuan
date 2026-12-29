// Resting performances are authored as two offset beats. The torso and
// supporting foot take the load before the wrist, eyes and loose costume.
// Durations are in simulation ticks. No combat or hit data is written.
const {sin,cos,PI,max,min}=Math
const stations={
 // delay, weight transfer, lean, lead hand dx/dy/roll, other hand x/y,
 // thorax rotation, forward foot slip and rise, gaze, return roll
 blade:[0,-4,-4.8, 24,-17,-21, 14,-13,-5, 6,2.4,-.085,-9],
 twin:[8,3,4.7,-13,-8,24, 18,-15,6,9,2.3,.07,17],
 mage:[22,4,-3.3, 5,-12,13, 30,-44,7, 4,3.8,.14,-5],
 soul:[7,-3,-5, -12,4,21, 23,-44,6,6,3,.11,-13],
 tech:[0,5,6.8, 9,-21,-21, 6,-22,5, 7,3.7,.095,9],
 shade:[29,6,6.1, 4,-8,27, 16,-12,7, 11,4.7,.068,-19],
 trapper:[17,6,3.6, 14,-9,-14, 16,-14,8, 5,2,.073,11],
 saint:[16,-5,-4, -6,-12,12, 9,-11,6, 6,2,-.067,-18]
}
const ease=u=>.5-.5*cos(PI*max(0,min(1,u)))
const arch=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
export function restAct(p,clock,v,feet,sway,still){
 const stance=stations[p.route]?p.route:p.job,k=stations[stance]
 if(!k||still<=0)return
 const [delay,shift,pitch,x,y,roll,ox,oy,twist,d,h,gaze,recover]=k
 const age=p.restAge??clock+(Number(p.id)||0)%9*16
 const t=age%435-65-delay
 if(t<0||t>205)return
 const load=arch(t,4,47,122,191)*still
 const step=arch(t,9,43,141,184)*still
 const arm=arch(t,21,65,112,177)*still
 const first=arch(t,16,46,99,167)*still
 const late=arch(t,39,79,112,163)*still
 const catchUp=arch(t,132,161,167,197)*still
 const glance=(arch(t,12,48,88,149)-.22*arch(t,136,157,167,193))*still
 const knee=(arch(t,8,22,22,43)+arch(t,141,162,162,184))*still
 v[0]+=shift*load
 v[1]+=1.16*load+1.54*knee
 v[2]+=pitch*load
 v[3]+=x*arm;v[4]+=y*arm
 v[5]+=roll*late+recover*catchUp
 v[6]+=ox*first;v[7]+=oy*first
 v[9]+=twist*first
 feet[1][0]+=d*step;feet[1][1]-=h*knee;feet[1][2]-=13*knee
 sway[0]+=1.81*first-.93*arm;sway[1]+=gaze*glance;sway[2]+=1.94*load
}
// Small moving ornaments sit in the palm in model space. They only appear
// while an open hand is offering its spark in a safe area.
export function palmLight(m,r,p,low){
 if(!r.mage||!p.inTown||r.clip!=='idle'||p.closeUp||p.warden!=null)return
 const t=(p.restAge??r.clock+(Number(p.id)||0)%9*16)%435-65-stations[p.job][0]
 if(t<=46||t>=139)return
 const q=arch(t,46,71,110,139)*(1-(p.salute||0))
 if(q<.02)return
 const [x,y,z]=r.other[2],u=x+4.4,v=y-6-q*(11+2.7*sin(t*.126)),w=z-1.6
 const light=p.job==='mage'?0xd89cff:0x68fbd6
 m.crystal(u,v,w,3.11*q,light,r.clock)
 for(let j=0;j<(low?2:4);j++){
  const a=j*PI*.5+t*.074,k=6.7*q
  m.crystal(u+k*cos(a),v+3.16*sin(a)+k*.65*cos(a),w+k*sin(a),q*(j%2?.61:1.04),j%2?light:0xffe6b3,r.clock)
 }
}
