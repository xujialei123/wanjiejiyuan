// node build/test.cjs [movie]   (set CHROME to choose the browser binary)
const {open}=require('../../common/browser.cjs'),assert=require('assert')
;(async()=>{
const {b,p,errors,snap,movie}=await open()
try{
const rep=()=>p.evaluate(()=>report())
const r=await rep();console.log(r)
assert.deepStrictEqual([...r.clips].sort(),['Idle','Run','Slash'])
assert.deepStrictEqual([...r.morphs].sort(),['Blink','Determined','Shout','Smile'])
if(process.argv[2]==='movie'){
 const F=[],W=720,H=540
 for(let i=0;i<64;i++)F.push(['Run',(i%16)/30,1.35-.5*i/64,.95,.95,W,H,.06])
 for(let i=0;i<32;i++)F.push(['Run',(i/2)/30,1.57,.95,.95,W,H,.03])
 for(const a of [-.5,.6])for(let i=0;i<45;i++)F.push(['Slash',Math.min(i,43.99)/30,a,.82,1.0,W,H,.12])
 await movie('review/Starblade_motion.mp4',F,W,H)
}else{
 await p.click('[data-expr=Shout]');await p.waitForTimeout(300)
 let s=await rep();assert.equal(s.expr,'Shout');assert.equal(s.weights[s.morphs.indexOf('Shout')],1)
 await p.click('[data-mode=Run]');await p.click('#play');await p.click('[data-expr=Auto]');await p.click('[data-mode=Idle]');await p.waitForTimeout(200)
 await p.screenshot({path:'review/ui.png'})
 await snap('face','Bind',0,.22,5,1.695,720,720,0,'None')
 for(let e of ['None','Blink','Determined','Shout','Smile'])await snap('expr_'+e,'Bind',0,.12,7.5,1.69,360,360,0,e)
 for(let i=0;i<8;i++)await snap('v'+i,'Bind',0,i*Math.PI/4,1.13,.93,650,1140,0)
 for(let n of ['Run','Slash'])for(let i of (n==='Run'?[0,3,6,9,12,15]:[0,10,14,17,20,23,28,36]))await snap(n+i,n,i/30,n==='Run'?1.25:.72,.73,1.06,600,540)
 for(let [n,i,a] of [['Run',3,1.3],['Run',9,1.3],['Slash',17,-.6],['Slash',20,-.6]])await snap('close_'+n+i,n,i/30,a,1.15,1.0,600,600,.1)
}
assert.deepStrictEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
