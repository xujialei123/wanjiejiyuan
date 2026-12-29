import {jobs,skills,routes,branches} from '/config/game.js'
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
 button('go','开始冒险','primary')+button('join','加入队伍')+'</div><div class="footer">序章　/　星河边境　　 ·　　 ALPHA  0.3.0</div>')
}
export function select(join,job,name,code){
 const picks=Object.entries(jobs).map(([k,j])=>button(k,'<strong>'+j.name+'</strong><small>'+j.style+'</small>',job===k?'chosen':'')).join('')
 let moves=job==='blade'?'J 弧光　 ·　 K 挑星　 ·　 L 裂空斩<br>普攻积攒战意，挑空后突进追斩。':'J 星火　 ·　 K 冰环　 ·　 L 灼界<br>冰环冻结敌人，灼界消耗冰印触发融爆。'
 const mobile=document.body.classList.contains('touch')
 if(mobile)moves=moves.replace(/[JKL] /g,'')
 moves+='　·　'+(mobile?'终结技':'V')+' '+skills[job==='blade'?'eclipse':'supernova'].name
 scene('select','<div class="sigil"></div><canvas id="portrait" width="580" height="600"></canvas><div class="view">'+label('01　/　Explorer')+
 '<h2>选择探索者</h2><div class="picks">'+picks+'</div><label>探索者名称<input id="name" maxlength="10" placeholder="输入名字，或使用默认名称"></label>'+
 (join?'<label>六位房间号<input id="code" inputmode="numeric" maxlength="6" placeholder="由队长提供"></label>':'')+
 '<div class="moves">'+moves+'</div></div><div class="actions">'+button('back','返回')+
 (join?button('enter','加入房间','primary'):button('practice','练习场')+button('create','创建房间')+button('solo','单人出战','primary'))+'</div>')
 document.querySelector('#name').value=name
 if(join)document.querySelector('#code').value=code
 preview(job)
}
function item(gear){return gear.name+'　攻击 +'+gear.atk+'%　生命 +'+gear.life}
export function lobby(state,id){
 const {stage,players,host,code}=state,me=players.find(p=>p.id===id)
 const title={lobby:'远征小队',won:'试炼通关',lost:'挑战失败'}[stage]
 let rows=players.map(p=>'<div class="entry"><b>'+(p.id===host?'♛':'✦')+' '+p.name+(p.id===id?' · 我':'')+'</b><small>'+(routes[p.route]?.name||jobs[p.job].name)+
 (stage==='lobby'?'':'　伤害 '+p.damage)+'</small><span>'+(!p.online?'离线':p.id===host?'队长':p.ready?'已就绪':'整备中')+'</span></div>').join('')
 rows+='<div class="empty">＋　等待探索者加入</div>'.repeat(4-players.length)
 const choices=me.cleared?'<div class="paths"><small>转职　·　切换后下局生效</small><div>'+['',...branches(me.job)].map(k=>button('path_'+k,routes[k]?.name||'基础',k===(me.route||'')?'active':'')).join('')+'</div><small>'+(routes[me.route]?.tip||'选择一条路线，解锁 X 技能')+'</small></div>':''
 const info=stage==='lobby'?'<small>房间号</small><div class="number">'+code+'</div><h3>星门试炼</h3><p>击退边境守军，打破折光的护甲。</p><small>可独自出战，或邀请最多三位同伴从同一主机地址加入。</small>':
 '<small>试炼用时　'+(state.game.tick/60).toFixed(1)+' 秒</small><h3>'+(stage==='lost'?'星门尚未开启':me.reward?'获得界器':'界器已装备')+'</h3>'+
 (me.reward?'<p>'+item(me.reward)+'</p>'+button('equip','替换当前界器'):'<p>'+(stage==='lost'?'离开红色预警区，或在命中前跳起、闪避。':'再次挑战可获得新的界器。')+'</p>')+
 '<small>已装备的界器和转职会自动保存。重开前请先领取本次奖励。</small>'
 scene(stage,'<div class="view">'+label('Starfall　/　'+players.length+' of 4')+'<h2>'+title+'</h2><div class="party">'+rows+'</div><p class="gear">当前界器　'+(me.gear?item(me.gear):'未装备')+'</p><div class="side">'+info+choices+'</div></div><div class="actions">'+button('leave','退出房间')+
 (id===host?button('start',stage==='lobby'?'开始试炼':'再次出战','primary'):button('ready',me.ready?'取消准备':'准备就绪','primary'))+'</div>')
}
