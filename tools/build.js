import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs'
function copyFileSync(src,dst){writeFileSync(dst,readFileSync(src))}
mkdirSync('dist/client',{recursive:true})
await build({entryPoints:['server/main.js'],bundle:true,platform:'node',target:'node22',outfile:'dist/server.cjs'})
await build({entryPoints:['client/main.js'],bundle:true,platform:'browser',format:'esm',minify:process.env.PROFILE!=='1',outfile:'dist/client/main.js',
 plugins:[{name:'config',setup(b){b.onResolve({filter:/^\/config\//},({path})=>({path:process.cwd()+path}))}}]})
for(const dir of ['ui','media'])mkdirSync('dist/client/'+dir,{recursive:true})
for(const f of ['index.html','login.html','game.webmanifest','ui/prompt.css','ui/cinema.css','ui/journey.css','ui/codex.css','ui/roster.css','ui/post.css','ui/sets.css','ui/main.css','ui/touch.css','ui/forge.css','ui/star.svg',...readdirSync('client/media').filter(f=>/\.(webp|png|mp3)$/.test(f)).map(f=>'media/'+f)])copyFileSync('client/'+f,'dist/client/'+f)
copyFileSync('node_modules/ws/LICENSE','dist/ws-LICENSE.txt')
copyFileSync('tools/launch.cjs','dist/launch.cjs')
for(const f of ['启动游戏.cmd','局域网开房.cmd'])copyFileSync(f,'dist/'+f)
console.log('Build ready: dist')
