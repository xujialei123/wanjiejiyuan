// Compatibility entry point for recording one or more prologue scenes.
import {cast} from '../config/cast.js'
const lines=Object.keys(cast).filter(id=>id.startsWith('line'))
const requested=process.argv.slice(3).map(id=>'line'+id)
if(requested.some(id=>!lines.includes(id)))throw Error('Use chapter-line numbers, e.g. 0-2')
const take=requested.length?requested:lines
const refs=take.map(id=>cast[id].who===4?'line0-0':'hi'+cast[id].who)
process.argv=[...process.argv.slice(0,2),process.argv[2]||'logs/studio',...new Set([...refs,...take])]
await import('./voice-studio.js')
