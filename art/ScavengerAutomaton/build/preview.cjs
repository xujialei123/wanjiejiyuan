const path=require('path'),fs=require('fs'),base=path.resolve('node_modules')
const js=require('esbuild').buildSync({entryPoints:['build/view.js'],bundle:true,write:false,minify:true,nodePaths:[base]}).outputFiles[0].text
fs.writeFileSync('Preview.html',fs.readFileSync('build/page.html','utf8').replace('__GLB__',fs.readFileSync('ScavengerAutomaton.glb').toString('base64')).replace('__JS__',()=>js))
fs.copyFileSync(base+'/three/LICENSE','Three-LICENSE.txt')
