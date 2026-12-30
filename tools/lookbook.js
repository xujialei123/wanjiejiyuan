// Build an offline fitting room from the two actual game renderers.
// Assets are embedded once. No account, storage or game server is involved.
import {build} from 'esbuild'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {relative,resolve} from 'node:path'
import {cast} from '../config/cast.js'
import {order} from '../config/identity.js'
const previous='c65ceed'
const media={hunters:'hunters',pelts:'pelts',brocade:'brocade',inlay:'inlay',locksAtlas:'locks',fabric:'couture',atelier:'atelier',patches:'heraldry',raiment:'raiment',accents:'accents',angles:'angles',atlas:'faces',masks:'crests',profiles:'profiles',citizens:'citizens'}
const art={},voices={}
const embed=(name,ext='webp')=>'data:'+(ext==='webp'?'image/webp':'audio/mpeg')+';base64,'+readFileSync('client/media/'+name+'.'+ext).toString('base64')
for(const id of [...Object.values(media),'observatory'])art[id]=embed(id)
for(const job of order)voices[job]={audio:embed(job,'mp3'),text:cast[job].words}
async function library(old){
 const code=[
  "export {drawModel} from './client/animation/models.js'",
  "export {animate} from './client/animation/rig.js'",
  "export {turntable} from './client/animation/kinetics.js'",
  "export {trail} from './client/animation/trails.js'",
  "export {fabrics} from './client/animation/mesh.js'",
  "export {faceReady,paintFace} from './client/animation/visage.js'"
 ]
 if(!old)code.push(
  "export {order,pack,design,choices,swatches} from './config/identity.js'",
  "export {skills,jobs,branches,routes} from './config/game.js'",
  "export {expression} from './client/audio/dialogue.js'",
  "export {performancePose,facing} from './client/animation/balance.js'"
 )
 const result=await build({stdin:{contents:code.join('\n'),resolveDir:process.cwd()},bundle:true,format:'iife',globalName:old?'archive':'current',
  platform:'browser',minify:true,write:false,plugins:[{name:'lookbook',setup(b){
   b.onResolve({filter:/^\/config\//},({path})=>({path:resolve('.'+path)}))
   b.onLoad({filter:/\.js$/},args=>{
    const f=relative(process.cwd(),args.path).replaceAll('\\','/')
    if(!/^(client|config)\/[\w./-]+\.js$/.test(f))throw Error('Unexpected dependency '+f)
    if(f==='client/audio/sound.js')return {contents:'export const muted=false'}
    let source=old?execFileSync('git',['show',previous+':'+f],{encoding:'utf8',windowsHide:true}):readFileSync(args.path,'utf8')
    if(f.endsWith('/visage.js')||f.endsWith('/mesh.js')){
     source=source.replace(/^(\w+)\.src=.+$/gm,(_,name)=>{
      if(!media[name])throw Error('Missing image '+name)
      const updated=old?null:{raiment:'brocade',accents:'inlay'}[name]
      return name+'.src=book.art.'+(updated||media[name])
     })
    }
    return {contents:source,resolveDir:resolve(args.path,'..')}
   })
  }}]})
 return result.outputFiles[0].text
}
const source=readFileSync('tools/lookbook.html','utf8')
const prior=await library(true),next=await library(false)
const data='const book='+JSON.stringify({art,voices}).replaceAll('<','\\u003c')+';'
const document=source.replace('/* RENDERERS */',()=>data+'\n'+prior+'\n'+next)
const path=resolve(process.argv[2]||'../万界纪元-0.14.0-角色试衣间.html')
if(!path.endsWith('.html'))throw Error('Choose an HTML destination')
writeFileSync(path,document)
console.log('Standalone fitting room',Buffer.byteLength(document),'bytes')
