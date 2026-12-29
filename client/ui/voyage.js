import {voiceButton} from '../audio/dialogue.js'
import {chapters,endings,current} from '/config/voyage.js'
import {towns,residents} from '/config/realms.js'
import {stages} from '/config/game.js'
import {chronicle} from '/config/expedition.js'
const btn=(id,label)=>'<button class="primary" id="'+id+'">'+label+'</button>'
export const chapterName=j=>current(j)?.title||endings[j.voyage.ending][2]
export function callout(j,area,n){
 const q=current(j),v=j.voyage||{chapter:0,phase:0}
 if(!q||v.chapter!==area||q.npc!==n)return ''
 const text=[q.intro,'请去'+chronicle[area][q.well*2]+'听泉。',q.clue,q.end][v.phase]
 const action=v.phase===0?btn('sail','接下委托'):v.phase!==3?btn('voyage','追查线索'):area===3?endings.map((a,i)=>btn('anchor'+i,a[0])).join(' '):btn('anchor','交付 · '+q.dust+' 星砂')
 return '<div class="letter"><b>失时航线　/　'+q.title+'</b><p>'+text+' '+voiceButton('part'+area+'-'+v.phase)+'</p>'+action+'</div>'
}
export function logbook(j,area,host){
 const q=current(j),v=j.voyage||{chapter:0,phase:0},k=v.chapter,n=v.phase
 let html='<div class="thread">'+chapters.map((a,i)=>'<div class="'+(k===i?'now':'')+'">'+(k>i?'✓ ':['一','二','三','四'][i]+' ')+towns[i].name+'</div>').join('')+'</div>'
 if(!q)html+='<div class="letter"><b>终章　·　'+endings[v.ending][2]+'</b><p>'+endings[v.ending][1]+' '+voiceButton('end'+v.ending)+'</p><small>已获得纪念徽记 · '+endings[v.ending][2]+'</small></div>'
 else{
  const actor=residents[q.npc][1],there=k===area
  const go=there?(n===1?btn('trace','前往记忆泉'):n===2?btn('trail','前往入口'):btn('track'+q.npc,'找'+actor)):host?btn('area'+k,'前往'+towns[k].name):'等待队长带队前往'+towns[k].name
  const steps=['和'+actor+'交谈，接下委托','调查'+chronicle[k][q.well*2]+'的记忆泉','进入'+stages[q.map].name+'，在第二间主路下方击打'+q.prop+'两次，再击败首领','回到'+towns[k].name+'找'+actor+'交付']
  html+='<div class="letter"><b>'+q.title+'　·　'+actor+'</b><p>'+(n<2?q.intro:n===2?q.clue:q.rescue)+(n<3?' '+voiceButton('part'+k+'-'+(n<2?0:2)):'')+'</p><small>奖励　'+q.dust+' 星砂　·　'+q.gift+'徽记</small></div><article><div><b>'+steps[n]+'</b></div>'+go+'</article>'
 }
 if(k)html+='<h4>航行记录</h4>'+chapters.slice(0,k).map((a,i)=>'<details><summary>✧ '+a.gift+'　/　'+a.title+'</summary><p>'+a.intro+voiceButton('part'+i+'-0')+'</p><p>'+a.clue+voiceButton('part'+i+'-2')+'</p><p>'+a.end+voiceButton('part'+i+'-3')+'</p></details>').join('')
 return html
}
