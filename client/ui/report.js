import {jobs,routes} from '/config/game.js'
import {ask} from './prompt.js'
// Combat statistics only include the amount removed from a monster's HP.
// Passive gear follow-ups are kept separate from autonomous units.
export function showReport(state,i){
 const p=state.players[i]
 if(!p||!['won','lost'].includes(state.stage))return
 const total=p.damage||0,extra=p.procDamage||0,units=p.petDamage||0
 const ally={soul:'灵兽协击',tech:'装置协击',shade:'陷阱协击',saint:'光域协击'}[p.job]||'召唤协击'
 const parts=[['主动攻击',total-extra-units,'#95dfff'],[ally,units,'#92efc7'],['装备追击',extra,'#ffcb78']]
 const team=state.players.reduce((sum,h)=>sum+(h.damage||0),0)
 const card=document.createElement('div')
 card.className='breakdown'
 const job=routes[p.route]?.name||jobs[p.job].name
 const percent=(n,d)=>d?(n*100/d).toFixed(1)+'%':'0%'
 card.innerHTML='<div class="summary"><span>'+job+'</span><b>'+total+'</b> 总伤害</div>'+
  '<div class="teamShare">队伍占比 '+percent(total,team)+'　　 最高连击 '+(p.best||0)+'</div>'+
  parts.map(([name,value,color])=>'<div class="source" style="--flame:'+color+'"><label>'+name+'</label><b>'+value+'</b><span>'+percent(value,total)+'</span><i style="--rate:'+percent(value,total)+'"></i></div>').join('')+
  '<footer>精准盾反 '+(p.parryCount||0)+'　·　完美闪避 '+(p.evades||0)+(p.route==='nightblade'?'　·　背袭 '+(p.backHits||0):'')+'</footer>'+
  '<small>按怪物实际损失的生命值计算，溢出伤害不计入。</small>'
 return ask(p.name+' · 战斗统计',card,'返回结算',false,true)
}
