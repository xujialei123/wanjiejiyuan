import {echoNumber,echoLock,echoes,nextBeacon} from '/config/reprise.js'
import {stages} from '/config/game.js'
import {towns} from '/config/realms.js'

const number=i=>String(i).padStart(2,'0')
export const partyBeacon=state=>Math.min(...state.players.map(echoNumber))

function lights(count,map){
 return '<div class="lamps" aria-label="已点亮 '+count+' 座灯塔">'+echoes.map((_,i)=>
  '<i class="'+(count>i?'lit ':'')+(i===map?'here':'')+'" title="'+stages[i].name+'"></i>').join('')+'</div>'
}
export function routeCard(state,j,host){
 const n=partyBeacon(state),own=echoNumber(j),here=n>>1===state.area
 const button=host&&n<8?'<button id="followEcho">'+(here?'前往入口':'前往'+towns[n>>1].name)+'</button>':''
 return '<div class="beaconGuide"><div><b>二周目 · 归星回响　'+own+' / 8</b>'+lights(own,n)+
  '<span>'+(n!==own?'队伍进度　':'')+nextBeacon(n)+'</span></div>'+button+'</div>'
}
export function gateCard(state,j,me,host){
 const {map,players,reprise}=state,stage=stages[map],echo=echoes[map]
 const why=echoLock(players,map),own=echoNumber(j),completed=own>map
 const ready=players.filter(q=>q.online&&(q.id===state.host||q.ready)).length
 const log=j.beacons?.[map],best=log?.[players.length>1?'team':'solo']
 const route=map>>1
 const crew=players.map(q=>'<span>'+q.name+(!q.online?' 离线':q.ready||q.id===state.host?' ✓':' …')+'</span>').join('')
 const medal=completed?'已点亮'+(best?' · 最快 '+(best/60).toFixed(1)+' 秒':''):why?'尚未点亮':'首通来信 · '+(echo.gear?'神话装备四选一':'星砂 ×'+echo.dust+' 与矿材 ×'+echo.ore)
 const call=host?(reprise?'进入回响':'进入副本'):me.ready?'取消准备':'准备就绪'
 const image=['harbor','frontier','grove','rift'][route]
 const intro=why||'回到同一座界门，听见另一段航程。'
 const switcher=(id,on,name,disabled)=>'<button id="'+id+'" aria-pressed="'+!!on+'" '+(disabled||!host?'disabled':'')+'>'+name+'</button>'
 return '<div class="beaconGate '+(reprise?'echoing':'')+'"><div class="beaconModes">'+
  switcher('ordinaryGate',!reprise,'普通副本')+switcher('echoGate',reprise,'二周目 · 归星回响',why)+'</div>'+
  '<div class="beaconSky" style="background-image:linear-gradient(94deg,#06142bf7 2%,#07142add 40%,#0a16254d 95%),url(client/media/'+image+'.webp?v=040)">'+
   '<small>'+towns[route].region+'　/　'+(reprise?'灯塔 '+number(map+1)+'　·　'+echo.name:'守关首领')+'</small>'+
   '<h3>'+stage.boss+'</h3><span>'+(reprise?echo.tip:stage.tip)+'</span></div>'+
  '<div class="beaconRoad"><div><b>归星回响　'+own+' / 8</b>'+lights(own,map)+'</div><div><b>'+medal+'</b><span>'+
   (reprise?'每次通关额外获得 '+echo.bonus+' 星砂':intro)+'</span></div></div>'+
  '<div class="beaconCrew"><div>就绪 '+ready+' / '+players.length+'　'+crew+'</div><button class="primary" id="'+(host?'start':'ready')+'">'+call+'</button></div>'+
  '<details><summary>挑战规则与首通奖励</summary><p>三间主室，另有上路紫晶通向宝库。归星回响按八座灯塔依次开启。保留普通进度与装备，切换难度需全队重新就绪。</p>'+
  '<p>金纹锁定落点。跳起、闪避或走出去都能避开。迎向箭头指示的方向，在金环合拢前格挡，可把伤害反射给施术者。先击败或破韧也能打断。</p>'+
  '<p>每关首通可在邮箱收到一封旧航线的来信。每座城的第二座灯塔还会寄来本区神话装备四选一。</p></details></div>'
}
export function resultNote(s,b){
 const game=s.game,record=b?.last?.reprise
 if(s.stage!=='won')return '金环合拢前面向箭头格挡，或走出金纹。'
 const header='回响 · '+echoes[s.map].name+'　全队反射 '+game.returns+' 次'
 if(!record)return header
 const time=(record.mode==='team'?'组队':'单人')+(record.improved?'新纪录 ':'最快 ')+(record.best/60).toFixed(1)+' 秒'
 return header+'<br>'+time+'　·　额外星砂 +'+record.bonus+
  (record.first?'<br>新信已寄达　'+nextBeacon(echoNumber(b.journal)):'')
}
