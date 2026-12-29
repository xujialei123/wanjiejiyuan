import {stages} from './game.js'
import {towns,trial,endless,regionFor} from './realms.js'
// progress is the number of main dungeons cleared in sequence.
export const requirement=map=>map===trial?1:map===endless?trial:map
export const destination=n=>n===trial?'夜航堡 · 无尽试炼':towns[regionFor(n)].name+' · '+stages[n].name
export const prerequisite=map=>'先通关「'+stages[requirement(map)-1].name+'」'
export function partyLimit(state){
 return Math.min(...state.players.map(p=>p.progress??0))
}
export function lockReason(state,map){
 const n=partyLimit(state)
 if(n>=requirement(map))return ''
 const who=state.players.length>1?state.players.find(p=>p.progress===n).name+'需':''
 return who+prerequisite(map)
}
