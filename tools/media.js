// Runtime texture packing. Preserve all original PNG sheets in client/art.
import {spawnSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
mkdirSync('client/media',{recursive:true})
const packs={
 // Encode the penumbra as coverage once, while retaining opaque lit cores.
 aether:['format=rgba,colorkey=0x000000:0.027:0.113,scale=864:864:flags=lanczos',94],
 hunters:['scale=600:800:flags=lanczos',90],pelts:['scale=768:768:flags=lanczos',90],
 brocade:['scale=896:896:flags=lanczos',91],inlay:['scale=832:832:flags=lanczos',92],
 locks:['scale=576:768:flags=lanczos',93],
 accents:['scale=768:768:flags=lanczos',92],
 raiment:['scale=896:896:flags=lanczos',92],
 // Cutout sprites sit on luminous skies and dark walls. Remove faint
 // transparent padding before making mip-sized runtime images.
 stations:["format=rgba,lut=a='clip((val-155)*4,0,255)',scale=1280:640:flags=lanczos",92],
 citizens:['scale=768:384:flags=lanczos',92],
 heraldry:['scale=640:640:flags=lanczos',88],atelier:['scale=768:768:flags=lanczos',87],
 profiles:['scale=576:768:flags=lanczos',90],observatory:['scale=1568:-2:flags=lanczos',86],
 couture:['scale=768:768:flags=lanczos',87],angles:['scale=576:768:flags=lanczos',86],
 overland:['scale=960:960:flags=lanczos',81],soil:['scale=928:928:flags=lanczos',81],
 wilds:['null',87],
 faces:['scale=576:768:flags=lanczos',89],crests:['scale=600:800:flags=lanczos',88],
 items:['scale=768:768:flags=lanczos',88],
 ...Object.fromEntries(['wharf','market','shrine','citadel','sanctum'].map(k=>[k,['scale=1360:680:flags=lanczos',80]])),
 wanderers:['scale=900:900:flags=lanczos',85],nightmares:['scale=900:900:flags=lanczos',85],
 frontier:['null',81],grove:['null',82],rift:['null',82],residents:['scale=890:890:flags=lanczos',82],wardens:['scale=1152:768:flags=lanczos',85],
 inferno:['scale=752:752:flags=lanczos',83],harbor:['null',83],heroes:['null',76],
 blade:['crop=496:496:0:0',88],mage:['crop=496:496:0:0',88],
 bridge:['scale=1540:254:flags=lanczos',80],enemies:['scale=752:752:flags=lanczos',89],
 cover:['scale=1472:-2:flags=lanczos',82],vista:['scale=1360:-2:flags=lanczos',80]
}
for(const [id,[filter,q]] of Object.entries(packs)){
 if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
 const r=spawnSync(process.env.FFMPEG||'ffmpeg',['-v','error','-y','-i','client/art/'+id+'.png','-vf',filter,
  '-frames:v','1','-c:v','libwebp','-quality',String(q),'-compression_level','5','client/media/'+id+'.webp'],
 {windowsHide:true,stdio:'inherit'})
 if(r.status!==0)throw r.error||Error(id+' failed')
}
