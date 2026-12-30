import {resultNote} from './beacons.js'
import {destination} from '/config/unlocks.js'
import {emblem} from '../animation/treasure.js'
import {materials} from '/config/armory.js'
import {inventory} from './armory.js'
import {port} from './harbor.js'
import {jobs,routes} from '/config/game.js'
const page=document.querySelector('#page')
const star='<img src="client/ui/star.svg" alt="">'
const label=s=>'<div class="eyebrow">'+star+s+'</div>'
const button=(id,name,cls='')=>'<button id="'+id+'" class="'+cls+'">'+name+'</button>'
export function scene(id,html=''){
 document.querySelector('main').dataset.scene=id
 page.innerHTML=html
}
function item(gear){return gear.name+'　攻击 +'+gear.atk+'%　生命 +'+gear.life}
export function lobby(state,id){
 const {stage,players,host,code}=state,me=players.find(p=>p.id===id)
 const title=state.reprise?(stage==='won'?'灯塔点亮':'回响中断'):state.map===9&&stage!=='lobby'?'守住 '+state.game.wave+' 波':{lobby:'远征小队',won:'试炼通关',lost:'挑战失败'}[stage]
 let rows=players.map((p,i)=>'<button class="entry" id="report'+i+'" title="查看战斗统计" aria-label="查看'+p.name+'的战斗统计"><b>'+(p.id===host?'♛':'✦')+' '+p.name+(p.id===id?' · 我':'')+'</b><small>'+(routes[p.route]?.name||jobs[p.job].name)+
 (stage==='lobby'?'':'　伤害 '+p.damage)+'</small><span>'+(!p.online?'离线':p.id===host?'队长':p.ready?'已就绪':'整备中')+'</span></button>').join('')
 rows+='<div class="empty">＋　等待探索者加入</div>'.repeat(4-players.length)
 const journal=inventory()?.journal
 const loot=inventory(),result=loot?.last
 const drops=result?loot.items.filter(x=>loot.found.includes(x.uid)).sort((a,b)=>b.tier-a.tier):[]
 const spoils=!result?'':'<div class="spoils"><small>本局战利品　'+drops.length+' 件　✦ '+result.dust+' 星砂'+(result.count?'　'+materials[result.material][0]+' ×'+result.count:'')+'</small><div>'+drops.slice(0,7).map(x=>emblem(x,me.job)).join('')+(drops.length>7?' ＋'+(drops.length-7):'')+'</div></div>'
 const choices=journal?.routes.length?'<div class="paths"><small>转职　·　切换后下局生效</small><div>'+['',...journal.routes].map(k=>button('path_'+k,routes[k]?.name||'基础',k===(me.route||'')?'active':'')).join('')+'</div><small>'+(routes[me.route]?.tip||'选择一条路线，解锁 X 技能')+'</small></div>':''
 if(stage==='lobby')return port(scene,state,id,button)
 const info=stage==='lobby'?'<small>房间号</small><div class="number">'+code+'</div><h3>星门试炼</h3><p>击退边境守军，打破折光的护甲。</p><small>可独自出战，或邀请最多三位同伴从同一主机地址加入。</small>':
 '<small>'+(result?.unlocked?'✦ 已解锁　'+destination(result.unlocked):'试炼用时　'+(state.game.tick/60).toFixed(1)+' 秒')+'</small><h3>'+(stage==='lost'?state.map===9?'无尽试炼结束':'未完成挑战':me.reward?'获得界器':'试炼完成')+'</h3>'+
 (me.reward?'<p>'+item(me.reward)+'</p>'+button('equip','穿戴首领奖励'):'<p>'+(stage==='lost'?'离开红色预警区，或在命中前跳起、闪避。':'再次挑战可获得新的界器。')+'</p>')+
 '<small>'+(state.reprise?resultNote(state,loot):result?.unlocked===8?'二周目已开放，回星港的星门入口选择归星回响。':state.exam?(stage==='won'?'转职成功，找星港的朔白领取首次通关专武。':'请先完成指定动作，再击败守关人。'):!journal?.routes.length&&me.cleared?'已获得转职试炼资格，回星港找朔白。':'掉落已入包，回城可交付任务。')+'</small>'
 scene(stage,'<div class="view">'+label('Starfall　/　'+players.length+' of 4')+'<h2>'+title+'</h2><div class="party">'+rows+'</div><p class="gear">当前界器　'+(me.gear?item(me.gear):'未装备')+'</p>'+spoils+'<div class="side">'+info+choices+'</div></div><div class="actions">'+button('leave','退出房间')+button('gearBag','角色 · 包裹')+(id===host?button('town','返回城镇'):'')+
 (id===host?button('start',stage==='lobby'?'开始试炼':state.reprise?'再战回响':'再次出战','primary'):button('ready',me.ready?'取消准备':'准备就绪','primary'))+'</div>')
}
