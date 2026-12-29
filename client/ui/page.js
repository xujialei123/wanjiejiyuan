import {frameSize} from '../animation/framing.js'
import {fillHero} from './characters.js'
import {destination} from '/config/unlocks.js'
import {emblem} from '../animation/treasure.js'
import {materials} from '/config/armory.js'
import {inventory} from './armory.js'
import {port} from './harbor.js'
import {jobs,skills,routes} from '/config/game.js'
import {preview} from '../animation/actors.js'
const page=document.querySelector('#page')
const star='<img src="client/ui/star.svg" alt="">'
const label=s=>'<div class="eyebrow">'+star+s+'</div>'
const button=(id,name,cls='')=>'<button id="'+id+'" class="'+cls+'">'+name+'</button>'
export function scene(id,html=''){
 document.querySelector('main').dataset.scene=id
 page.innerHTML=html
}
export function home(){
 scene('home','<div class="hero"><div class="emblem">'+star+'</div><h1>万界纪元</h1><div class="rule">EPOCH OF REALMS</div>'+
 button('go','开始冒险','primary')+button('join','加入队伍')+'</div><div class="footer">序章　/　星河边境　　 ·　　 ALPHA  0.11.1</div>')
}
export function select(join,job,code){
 const picks=['blade','mage','soul','tech','shade','saint'].map(k=>button(k,'<strong>'+jobs[k].name+'</strong><small>'+jobs[k].style+'</small>',job===k?'chosen':'')).join('')
 let moves=jobs[job].skills.map((id,i)=>'JKL'[i]+' '+skills[id].name).join('　·　')+'<br>'+(jobs[job].tip||(job==='blade'?'挑空追跳，空中斩接坠星斩。':'冰环冻结，灼界引爆。'))
 const mobile=document.body.classList.contains('touch')
 if(mobile)moves=moves.replace(/[JKL] /g,'')
 moves+='　·　'+(mobile?'终结技':'V')+' '+skills[jobs[job].ultimate].name
 scene('select','<div class="sigil"></div><canvas id="portrait" width="'+frameSize.width+'" height="'+frameSize.height+'" aria-label="左右拖动旋转，轻点试招"></canvas><span class="poseHint">左右拖动旋转　·　轻点试招</span><div class="view">'+label('01　/　Explorer')+
 '<h2>选择探索者<span class="replays"><button id="titleVoice" data-voice="start" data-label="开场" aria-label="重听开场" aria-pressed="false">▷ 开场</button><button id="jobVoice" data-voice="'+job+'" data-label="台词" aria-label="重听职业台词" aria-pressed="false">▷ 台词</button></span></h2><div class="picks">'+picks+'</div><div class="nameField"><label for="name">探索者名称 <span id="nameHint"></span></label><button id="useOldName" hidden>沿用本机旧名</button><input id="name" maxlength="10" autocomplete="off" spellcheck="false" placeholder="输入名字，或使用默认名称"></div>'+
 (join?'<label>六位房间号<input id="code" inputmode="numeric" maxlength="6" placeholder="由队长提供"></label>':'')+
 '<div class="moves">'+moves+'</div></div><div class="actions">'+button('back','返回')+
 (join?button('enter','加入房间','primary'):button('practice','练习场')+button('prepare','装备工坊')+button('create','进入星港','primary'))+'</div>')
 fillHero(job)
 if(join)document.querySelector('#code').value=code
 preview(job)
}
function item(gear){return gear.name+'　攻击 +'+gear.atk+'%　生命 +'+gear.life}
export function lobby(state,id){
 const {stage,players,host,code}=state,me=players.find(p=>p.id===id)
 const title=state.map===9&&stage!=='lobby'?'守住 '+state.game.wave+' 波':{lobby:'远征小队',won:'试炼通关',lost:'挑战失败'}[stage]
 let rows=players.map(p=>'<div class="entry"><b>'+(p.id===host?'♛':'✦')+' '+p.name+(p.id===id?' · 我':'')+'</b><small>'+(routes[p.route]?.name||jobs[p.job].name)+
 (stage==='lobby'?'':'　伤害 '+p.damage)+'</small><span>'+(!p.online?'离线':p.id===host?'队长':p.ready?'已就绪':'整备中')+'</span></div>').join('')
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
 '<small>'+(state.exam?(stage==='won'?'转职成功，找星港的朔白领取首次通关专武。':'请先完成指定动作，再击败守关人。'):!journal?.routes.length&&me.cleared?'已获得转职试炼资格，回星港找朔白。':'掉落已入包，回城可交付任务。')+'</small>'
 scene(stage,'<div class="view">'+label('Starfall　/　'+players.length+' of 4')+'<h2>'+title+'</h2><div class="party">'+rows+'</div><p class="gear">当前界器　'+(me.gear?item(me.gear):'未装备')+'</p>'+spoils+'<div class="side">'+info+choices+'</div></div><div class="actions">'+button('leave','退出房间')+button('gearBag','角色 · 包裹')+(id===host?button('town','返回城镇'):'')+
 (id===host?button('start',stage==='lobby'?'开始试炼':'再次出战','primary'):button('ready',me.ready?'取消准备':'准备就绪','primary'))+'</div>')
}
