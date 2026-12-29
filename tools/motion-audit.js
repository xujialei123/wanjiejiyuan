import {jobs,routes,skills} from '../config/game.js'
import {animate} from '../client/animation/rig.js'
export function actions(){
 const all=[]
 for(const [job,cls] of Object.entries(jobs)){
  for(const id of [...cls.skills,cls.ultimate,cls.counter,...(job==='blade'?['stab','plunge']:job==='shade'?['quarrel']:[])])if(id)all.push([job,null,id])
  for(const [route,t] of Object.entries(routes))if(t.job===job){
   for(const id of [t.skill,t.second,t.ultimate,...[0,1,2].map(n=>t.second+'_'+n)])all.push([job,route,id])
  }
 }
 return all
}
export function audit(rate=4){
 const report=[]
 for(const [job,route,id] of actions()){
  const entry={id,job,route},cache={}
  let last
  const p={job,route,face:1,combo:0,hp:1,h:0,inTown:false}
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  for(let i=-6*rate;i<(skills[id].end+8)*rate;i++){
   const t=i/rate
   p.cast=t>=0&&t<skills[id].end?{id,t,ultimate:!!skills[id].ultimate}:null
   const r=animate(p,t+6,cache)
   if(last)for(const [key,val] of Object.entries({
    near:dist(r.arm[1],last.arm[1]),far:dist(r.other[1],last.other[1]),grip:dist(r.arm[2],last.arm[2]),
    neck:dist(r.neck,last.neck),tip:dist(r.tip,last.tip),foot:dist(r.front[2],last.front[2]),yaw:Math.abs(r.yaw-last.yaw),
    twist:Math.abs(r.twist-last.twist),hand:dist(r.other[2],last.other[2]),sweep:Math.abs(r.sweep-last.sweep)
   })){
    if(!Number.isFinite(val))throw Error(id+' '+key+' '+t)
    if(!entry[key]||val>entry[key].delta)entry[key]={delta:val,t}
   }
   last=r
  }
  report.push(entry)
 }
 return report
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('tools/motion-audit.js')){
 const values=audit(Number(process.argv[2]||4))
 for(const k of ['near','far','grip','neck','tip','foot','yaw','twist','hand','sweep']){
  values.sort((a,b)=>b[k].delta-a[k].delta)
  console.log(k,values.slice(0,5).map(x=>x.id+' '+Math.round(x[k].delta*100)/100+' @'+x[k].t).join(' | '))
 }
 console.log(values.length+' combinations')
}
