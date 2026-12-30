// node build/test.cjs [movie]   (set CHROME to choose the browser binary)
const {open}=require('../../common/browser.cjs'),assert=require('assert')
;(async()=>{
const {b,p,errors,snap,movie}=await open()
try{
const r=await p.evaluate(()=>report());console.log(r)
assert.deepStrictEqual([...r.clips].sort(),['Attack','Death','Hit','Idle','Move'])
if(process.argv[2]==='movie'){
 const F=[],W=720,H=540,add=(n,len,loops,a,z=1.05)=>{for(let i=0;i<len*loops;i++)F.push([n,(i%len)/30,a,z,.75,W,H,.18])}
 add('Idle',60,1,.7);add('Move',24,3,1.3);add('Attack',48,2,1.0,.95);add('Hit',18,2,.8);add('Death',54,1,.5,.95)
 for(let i=0;i<15;i++)F.push(['Death',53.99/30,.5,.95,.75,W,H,.18])
 await movie('review/ScavengerAutomaton_motion.mp4',F,W,H)
}else{
 for(const m of ['Move','Attack','Hit','Death','Idle']){await p.click(`[data-mode=${m}]`);assert.equal((await p.evaluate(()=>report())).mode,m)}
 await p.waitForTimeout(200);await p.screenshot({path:'review/ui.png'})
 for(const [n,a,e] of [['front',0,0],['side',Math.PI/2,0],['back',Math.PI,0],['angle',.7,.2],['rear',2.4,.25]])await snap(n,'Bind',0,a,1.25,.75,640,560,e)
 const K={Move:[0,6,12,18],Attack:[8,16,20,24,36],Hit:[3],Death:[20,54]}
 for(const n in K)for(const i of K[n])await snap(n+i,n,Math.min(i,53.99)/30,n==='Death'?.5:1.1,1.0,.75,560,480,.15)
}
assert.deepStrictEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
